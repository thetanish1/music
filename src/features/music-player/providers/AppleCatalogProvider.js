import { MusicProvider } from './MusicProvider.js';

export class AppleCatalogProvider extends MusicProvider {
  constructor({ country = 'IN', fetchImpl = null } = {}) {
    super();
    this.country = country;
    this.fetchImpl = fetchImpl;
  }

  get name() {
    return 'AppleCatalogProvider';
  }

  _fetch(url) {
    const fn = this.fetchImpl || globalThis.fetch.bind(globalThis);
    return fn(url);
  }

  async checkMusicKitStatus() {
    try {
      const res = await this._fetch('/api/catalogue/apple/token');
      if (!res.ok) return { configured: false };
      return await res.json();
    } catch {
      return { configured: false };
    }
  }

  mapItem(item) {
    const appleId = String(item.trackId || item.collectionId || '');
    const artwork = String(item.artworkUrl100 || item.artworkUrl60 || '')
      .replace('100x100bb', '600x600bb')
      .replace('60x60bb', '600x600bb');
    const year = item.releaseDate ? String(item.releaseDate).slice(0, 4) : '';
    const hasPreview = Boolean(item.previewUrl);

    return {
      id: `apple-${appleId}`,
      appleId,
      title: item.trackName || item.collectionName || 'Untitled',
      artist: item.artistName || 'Various Artists',
      artistId: `art-apple-${item.artistId || 'unknown'}`,
      album: item.collectionName || 'Single',
      albumId: `alb-apple-${item.collectionId || appleId}`,
      duration: Math.round((item.trackTimeMillis || 30000) / 1000),
      genre: item.primaryGenreName || 'Bollywood',
      language: 'Hindi',
      year,
      artwork,
      audioUrl: item.previewUrl || '',
      externalUrl: item.trackViewUrl || item.collectionViewUrl || 'https://music.apple.com/in',
      source: 'apple',
      sourceLabel: 'Apple Music',
      playbackType: hasPreview ? 'preview' : 'external',
      badgeText: hasPreview ? 'Preview 30s' : 'Open in Apple Music',
      licenceNote: 'Official Apple iTunes 30-second promotional preview; full track requires Apple Music.',
      tags: ['hindi', 'bollywood', String(item.primaryGenreName || '').toLowerCase()].filter(Boolean)
    };
  }

  async search(query, { limit = 25, offset = 0, country = this.country } = {}) {
    const term = String(query || '').trim();
    if (!term) return { tracks: [], artists: [], albums: [] };
    const url = `/api/catalogue/apple/search?term=${encodeURIComponent(term)}&country=${encodeURIComponent(country)}&limit=${limit}&offset=${offset}`;
    const res = await this._fetch(url);
    if (!res.ok) throw new Error(`Apple search failed (${res.status})`);
    const data = await res.json();
    const tracks = (data.results || [])
      .filter(r => r.wrapperType === 'track' || r.kind === 'song')
      .map(r => this.mapItem(r));

    const artistMap = new Map();
    const albumMap = new Map();
    for (const t of tracks) {
      if (!artistMap.has(t.artistId)) {
        artistMap.set(t.artistId, { id: t.artistId, name: t.artist, artwork: t.artwork, genre: t.genre });
      }
      if (!albumMap.has(t.albumId)) {
        albumMap.set(t.albumId, { id: t.albumId, title: t.album, artist: t.artist, artwork: t.artwork, genre: t.genre });
      }
    }

    return {
      tracks,
      artists: Array.from(artistMap.values()),
      albums: Array.from(albumMap.values())
    };
  }

  async lookup(id, country = this.country) {
    const cleanId = String(id || '').replace(/^apple-/, '');
    const res = await this._fetch(`/api/catalogue/apple/lookup?id=${encodeURIComponent(cleanId)}&country=${encodeURIComponent(country)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const item = (data.results || []).find(r => r.wrapperType === 'track' || r.kind === 'song');
    return item ? this.mapItem(item) : null;
  }

  async getAllTracks() { return []; }
  async getHome() { return { madeForYou: [], topPicks: [], newReleases: [] }; }
  async browse() { return { genres: [], newReleases: [], charts: [], albums: [] }; }
}
