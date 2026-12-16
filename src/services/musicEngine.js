// Music Engine: Full-Length Multi-Source Search (JioSaavn 320kbps + Audius Full Streams + YouTube URL/ID)
import { CURATED_TRACKS } from './curatedTracks.js';

export function isPreviewUrl(url) {
  return typeof url === 'string' && /AudioPreview|itunes\.apple\.com\/.*preview/i.test(url);
}

function decodeHtmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

class MusicEngine {
  constructor() {
    this.cache = new Map();
    this.streamResolutionCache = new Map();
  }

  // Parse YouTube URL or ID
  parseYouTubeInput(input) {
    if (!input) return null;
    input = input.trim();
    
    // Direct 11-char ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
      return input;
    }
    
    // Standard URL: youtube.com/watch?v=ID
    const vMatch = input.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (vMatch) return vMatch[1];
    
    // Short URL: youtu.be/ID
    const shortMatch = input.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return shortMatch[1];

    // Embed URL: youtube.com/embed/ID
    const embedMatch = input.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];

    return null;
  }

  // Search across full-length music platforms (no 30s previews)
  async search(query, engine = 'all') {
    if (!query || !query.trim()) {
      return CURATED_TRACKS;
    }
    query = query.trim();

    // Check if user entered a direct YouTube URL or ID
    const ytId = this.parseYouTubeInput(query);
    if (ytId) {
      return [{
        id: `yt-${ytId}`,
        title: `YouTube Stream (${ytId})`,
        artist: 'YouTube Audio',
        album: 'Spatial YouTube Player',
        duration: 240,
        genre: 'Online Stream',
        artwork: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        youtubeId: ytId,
        source: 'youtube',
        isDirectYoutube: true,
        accentColor: '#ef4444'
      }];
    }

    // Check if user entered a direct audio URL (e.g. MP3, M4A, OGG, WAV)
    if (/^https?:\/\/\S+/i.test(query)) {
      return [{
        id: `direct-${btoa(query).slice(0, 16)}`,
        title: query.split('/').pop()?.split('?')[0] || 'Direct Audio Stream',
        artist: 'Direct Stream',
        album: 'Custom URL',
        duration: 210,
        genre: 'Online Stream',
        artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80',
        streamUrl: query,
        source: 'direct',
        accentColor: '#06b6d4'
      }];
    }

    const normalizedEngine = engine === 'itunes' ? 'saavn' : engine;
    const cacheKey = `${normalizedEngine}:${query.toLowerCase()}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const results = [];

    // Local matches from curated list
    const lowerQuery = query.toLowerCase();
    const localMatches = CURATED_TRACKS.filter(t => 
      t.title.toLowerCase().includes(lowerQuery) || 
      t.artist.toLowerCase().includes(lowerQuery) ||
      (t.genre && t.genre.toLowerCase().includes(lowerQuery))
    );
    results.push(...localMatches);

    // Fetch full-length streams in parallel
    const promises = [];

    if (normalizedEngine === 'all' || normalizedEngine === 'saavn') {
      promises.push(this.searchSaavn(query));
    }

    if (normalizedEngine === 'all' || normalizedEngine === 'audius') {
      promises.push(this.searchAudius(query));
    }

    const fetched = await Promise.allSettled(promises);
    fetched.forEach(res => {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        results.push(...res.value);
      }
    });

    // Deduplicate by ID
    const seen = new Set();
    const unique = [];
    for (const track of results) {
      if (!seen.has(track.id)) {
        seen.add(track.id);
        unique.push(track);
      }
    }

    this.cache.set(cacheKey, unique);
    return unique;
  }

  // JioSaavn Full 320kbps Audio Search (Complete Original Songs, CORS-enabled)
  async searchSaavn(query, limit = 15) {
    try {
      const url = `https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(query)}&limit=${limit}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return [];
      const data = await res.json();
      const items = data?.data?.results;
      if (!Array.isArray(items)) return [];

      return items
        .map(item => {
          const downloads = Array.isArray(item.downloadUrl) ? item.downloadUrl : [];
          const bestDownload = downloads.find(d => d.quality === '320kbps')
            || downloads[downloads.length - 1];
          const streamUrl = bestDownload?.url;
          if (!streamUrl || isPreviewUrl(streamUrl)) return null;

          const images = Array.isArray(item.image) ? item.image : [];
          const bestImage = images.find(img => img.quality === '500x500')
            || images[images.length - 1];

          const primaryArtists = Array.isArray(item.artists?.primary)
            ? item.artists.primary.map(a => decodeHtmlEntities(a.name)).filter(Boolean).join(', ')
            : '';

          return {
            id: `saavn-${item.id}`,
            title: decodeHtmlEntities(item.name || 'Untitled'),
            artist: primaryArtists || decodeHtmlEntities(item.label || 'Unknown Artist'),
            album: decodeHtmlEntities(item.album?.name || 'Single'),
            duration: Number(item.duration) || 210,
            genre: item.language ? `${item.language[0].toUpperCase()}${item.language.slice(1)}` : 'Full Audio',
            artwork: bestImage?.url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&q=80',
            streamUrl,
            source: 'saavn',
            accentColor: '#10b981'
          };
        })
        .filter(Boolean);
    } catch (e) {
      console.warn('Saavn search error:', e.message);
      return [];
    }
  }

  // Audius Free Full Streaming API
  async searchAudius(query) {
    try {
      const url = `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=SPATIAL_AUDIO`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const data = await res.json();
      if (!data?.data) return [];

      return data.data.slice(0, 15).map(item => ({
        id: `audius-${item.id}`,
        title: item.title,
        artist: item.user?.name || 'Audius Artist',
        album: item.genre || 'Electronic',
        duration: item.duration || 180,
        genre: item.genre || 'Free Stream',
        artwork: item.artwork?.['480x480'] || item.artwork?.['150x150'] || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&q=80',
        streamUrl: `https://discoveryprovider.audius.co/v1/tracks/${item.id}/stream?app_name=SPATIAL_AUDIO`,
        source: 'audius',
        accentColor: '#8b5cf6'
      }));
    } catch (e) {
      console.warn('Audius search error:', e.message);
      return [];
    }
  }

  // Resolve full original stream (never 30s preview) for curated/metadata tracks
  async resolveFullStream(track) {
    if (!track) return null;
    if (track.streamUrl && !isPreviewUrl(track.streamUrl)) {
      return {
        streamUrl: track.streamUrl,
        source: track.source || 'saavn',
        duration: track.duration,
        artwork: track.artwork
      };
    }

    const cacheKey = track.id || `${track.title}::${track.artist}`;
    if (this.streamResolutionCache.has(cacheKey)) {
      return this.streamResolutionCache.get(cacheKey);
    }

    const cleanTitle = (track.title || '')
      .replace(/\(.*?\)|\[.*?\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const firstArtist = (track.artist || '')
      .split(/[,&|]/)[0]
      .replace(/\(.*?\)|\[.*?\]/g, '')
      .trim();

    const queryVariants = [];
    if (cleanTitle && firstArtist) queryVariants.push(`${cleanTitle} ${firstArtist}`);
    if (cleanTitle && !queryVariants.includes(cleanTitle)) queryVariants.push(cleanTitle);

    const normalizedTarget = cleanTitle.toLowerCase();

    for (const q of queryVariants) {
      const saavnHits = await this.searchSaavn(q, 5);
      if (saavnHits.length > 0) {
        const best = saavnHits.find(h =>
          h.streamUrl &&
          (h.duration || 0) > 45 &&
          (!normalizedTarget || h.title.toLowerCase().includes(normalizedTarget))
        ) || saavnHits.find(h => h.streamUrl && (h.duration || 0) > 45) || saavnHits[0];

        if (best?.streamUrl) {
          const resolved = {
            streamUrl: best.streamUrl,
            source: 'saavn',
            duration: best.duration || track.duration,
            artwork: track.artwork || best.artwork
          };
          this.streamResolutionCache.set(cacheKey, resolved);
          return resolved;
        }
      }
    }

    if (queryVariants.length > 0) {
      const audiusHits = await this.searchAudius(queryVariants[0]);
      const playable = audiusHits.find(h => h.streamUrl && (h.duration || 0) > 45) || audiusHits[0];
      if (playable?.streamUrl) {
        const resolved = {
          streamUrl: playable.streamUrl,
          source: 'audius',
          duration: playable.duration || track.duration,
          artwork: track.artwork || playable.artwork
        };
        this.streamResolutionCache.set(cacheKey, resolved);
        return resolved;
      }
    }

    return null;
  }
}

export const musicEngine = new MusicEngine();
