import { AppleCatalogProvider } from './AppleCatalogProvider.js';
import { AudiusProvider } from './AudiusProvider.js';
import { JamendoProvider } from './JamendoProvider.js';
import { YouTubeEmbedProvider } from './YouTubeEmbedProvider.js';

export function normalizeTextPart(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeForDedupe(track) {
  const title = normalizeTextPart(track?.title);
  const primaryArtist = normalizeTextPart(String(track?.artist || '').split(/[,&]/)[0]);
  const durBucket = track?.duration ? Math.round(Number(track.duration) / 15) : 0;
  return `${title}::${primaryArtist}::${durBucket}`;
}

export function getPlaybackRank(track, { musicKitAuthorized = false } = {}) {
  const type = track?.playbackType || (track?.audioUrl ? 'full' : 'external');
  if (track?.source === 'apple' && musicKitAuthorized) return 3;
  if (type === 'full' || type === 'musickit') return 3;
  if (type === 'preview') return 2;
  if (type === 'youtube') return 1;
  return 0;
}

export function getTrackPlaybackBadge(track, { musicKitAuthorized = false } = {}) {
  if (!track) return { text: 'Preview 30s', kind: 'preview' };
  if (track.source === 'youtube' || track.playbackType === 'youtube' || track.youtubeVideoId) {
    return { text: 'Watch on YouTube', kind: 'youtube' };
  }
  if (track.source === 'apple') {
    if (musicKitAuthorized) return { text: 'Full', kind: 'full' };
    if (track.audioUrl || track.playbackType === 'preview') return { text: 'Preview 30s', kind: 'preview' };
    return { text: 'Open in Apple Music', kind: 'external' };
  }
  if (track.playbackType === 'preview') {
    return { text: 'Preview 30s', kind: 'preview' };
  }
  if (track.playbackType === 'external' || !track.audioUrl) {
    return { text: 'Open in Apple Music', kind: 'external' };
  }
  return { text: 'Full', kind: 'full' };
}

export function matchesEra(yearVal, era) {
  if (!era || era === 'all') return true;
  const y = Number(yearVal);
  if (!y || Number.isNaN(y)) return era === 'all';
  if (era === '60s-80s') return y >= 1960 && y <= 1989;
  if (era === '90s') return y >= 1990 && y <= 1999;
  if (era === '2000s') return y >= 2000 && y <= 2009;
  if (era === '2010s') return y >= 2010 && y <= 2019;
  if (era === '2020s') return y >= 2020;
  return true;
}

export function dedupeAndRankTracks(tracks, {
  query = '',
  filters = {},
  sortBy = 'relevance',
  musicKitAuthorized = false
} = {}) {
  const q = normalizeTextPart(query);
  const lang = String(filters.language || 'all').toLowerCase();
  const genre = String(filters.genre || 'all').toLowerCase();
  const mood = String(filters.mood || 'all').toLowerCase();
  const source = String(filters.source || 'all').toLowerCase();
  const era = String(filters.era || 'all');

  const filtered = (tracks || []).filter(t => {
    if (!t) return false;
    if (source !== 'all' && String(t.source || 'local').toLowerCase() !== source) return false;
    if (lang !== 'all') {
      const tLang = String(t.language || 'Hindi').toLowerCase();
      const hay = `${tLang} ${(t.tags || []).join(' ')} ${t.genre || ''}`.toLowerCase();
      if (!hay.includes(lang)) return false;
    }
    if (genre !== 'all') {
      const hay = `${t.genre || ''} ${(t.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(genre)) return false;
    }
    if (mood !== 'all') {
      const hay = `${t.mood || ''} ${(t.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(mood)) return false;
    }
    if (!matchesEra(t.year, era)) return false;
    return true;
  });

  const bestByKey = new Map();
  for (const t of filtered) {
    const key = normalizeForDedupe(t);
    const existing = bestByKey.get(key);
    const rank = getPlaybackRank(t, { musicKitAuthorized });
    if (!existing || rank > getPlaybackRank(existing, { musicKitAuthorized })) {
      bestByKey.set(key, t);
    }
  }

  const deduped = Array.from(bestByKey.values());
  const scoreTrack = (t) => {
    const pbRank = getPlaybackRank(t, { musicKitAuthorized }) * 100;
    const titleNorm = normalizeTextPart(t.title);
    const artistNorm = normalizeTextPart(t.artist);
    let rel = 0;
    if (q) {
      if (titleNorm === q) rel += 60;
      else if (titleNorm.includes(q)) rel += 40;
      if (artistNorm.includes(q)) rel += 30;
    }
    return pbRank + rel;
  };

  deduped.sort((a, b) => {
    if (sortBy === 'newest') {
      return Number(b.year || 0) - Number(a.year || 0) || scoreTrack(b) - scoreTrack(a);
    }
    if (sortBy === 'popularity') {
      return Number(b.playCount || 0) - Number(a.playCount || 0) || scoreTrack(b) - scoreTrack(a);
    }
    return scoreTrack(b) - scoreTrack(a);
  });

  return deduped;
}

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    })
  ]);
}

export class CatalogueRouter {
  constructor({
    localProvider = null,
    appleProvider = new AppleCatalogProvider(),
    jamendoProvider = new JamendoProvider(),
    audiusProvider = new AudiusProvider(),
    youtubeProvider = new YouTubeEmbedProvider(),
    timeoutMs = 6500
  } = {}) {
    this.localProvider = localProvider;
    this.appleProvider = appleProvider;
    this.jamendoProvider = jamendoProvider;
    this.audiusProvider = audiusProvider;
    this.youtubeProvider = youtubeProvider;
    this.timeoutMs = timeoutMs;
  }

  async searchUnified(query, {
    enabledProviders = { local: true, apple: true, jamendo: true, audius: true, youtube: false },
    filters = {},
    sortBy = 'relevance',
    musicKitAuthorized = false
  } = {}) {
    const q = String(query || '').trim();
    const tasks = [];

    if (enabledProviders.local && this.localProvider) {
      tasks.push(['local', withTimeout(this.localProvider.search(q), this.timeoutMs, 'LocalLibrary')]);
    }
    if (enabledProviders.apple && this.appleProvider && q) {
      tasks.push(['apple', withTimeout(this.appleProvider.search(q, { country: 'IN', limit: 25 }), this.timeoutMs, 'AppleCatalog')]);
    }
    if (enabledProviders.jamendo && this.jamendoProvider && q) {
      tasks.push(['jamendo', withTimeout(this.jamendoProvider.searchViaProxy(q, 15), this.timeoutMs, 'Jamendo')]);
    }
    if (enabledProviders.audius && this.audiusProvider && q) {
      tasks.push(['audius', withTimeout(this.audiusProvider.search(q, { limit: 15 }), this.timeoutMs, 'Audius')]);
    }
    if (enabledProviders.youtube && this.youtubeProvider && q) {
      tasks.push(['youtube', withTimeout(this.youtubeProvider.search(q, { limit: 6 }), this.timeoutMs, 'YouTube')]);
    }

    const settled = await Promise.allSettled(tasks.map(([, p]) => p));
    const allTracks = [];
    const allArtists = [];
    const allAlbums = [];
    const providerStates = {};
    let partial = false;

    settled.forEach((res, idx) => {
      const name = tasks[idx][0];
      if (res.status === 'fulfilled') {
        const val = res.value || {};
        const tracks = val.tracks || [];
        allTracks.push(...tracks);
        if (val.artists) allArtists.push(...val.artists);
        if (val.albums) allAlbums.push(...val.albums);
        providerStates[name] = {
          ok: true,
          count: tracks.length,
          unconfigured: Boolean(val.unconfigured)
        };
      } else {
        partial = true;
        providerStates[name] = {
          ok: false,
          count: 0,
          error: res.reason?.message || 'Provider unavailable'
        };
      }
    });

    const rankedTracks = dedupeAndRankTracks(allTracks, {
      query: q,
      filters,
      sortBy,
      musicKitAuthorized
    });

    return {
      tracks: rankedTracks,
      artists: allArtists,
      albums: allAlbums,
      providerStates,
      partial
    };
  }
}
