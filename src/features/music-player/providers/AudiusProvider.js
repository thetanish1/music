import { MusicProvider } from './MusicProvider.js';

export class AudiusProvider extends MusicProvider {
  constructor({ appName = 'AuraMusicCatalogue', fetchImpl = null } = {}) {
    super();
    this.appName = appName;
    this.fetchImpl = fetchImpl;
  }

  get name() {
    return 'AudiusProvider';
  }

  _fetch(url) {
    const fn = this.fetchImpl || globalThis.fetch.bind(globalThis);
    return fn(url);
  }

  mapTrack(item) {
    const id = String(item.id || '');
    const art = item.artwork?.['480x480'] || item.artwork?.['150x150'] || item.user?.profile_picture?.['480x480'] || '';
    const permalink = item.permalink ? `https://audius.co${item.permalink}` : 'https://audius.co';
    return {
      id: `audius-${id}`,
      audiusId: id,
      title: item.title || 'Untitled',
      artist: item.user?.name || item.user?.handle || 'Audius Artist',
      artistId: `art-audius-${item.user?.id || 'unknown'}`,
      album: item.genre || 'Audius Independent',
      albumId: `alb-audius-${id}`,
      duration: Math.round(Number(item.duration || 180)),
      genre: item.genre || 'Indie',
      language: /hindi|bollywood|desi|punjabi|sufi/i.test(`${item.title} ${item.tags || ''}`) ? 'Hindi' : 'Global',
      year: item.release_date ? String(item.release_date).slice(0, 4) : '',
      artwork: art,
      audioUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(id)}/stream?app_name=${encodeURIComponent(this.appName)}`,
      externalUrl: permalink,
      source: 'audius',
      sourceLabel: 'Audius',
      playbackType: 'full',
      badgeText: 'Full',
      licenceNote: item.license || 'Audius Open Music License (API-accessible stream)',
      playCount: Number(item.play_count || 0),
      tags: ['indie', String(item.genre || '').toLowerCase()].filter(Boolean)
    };
  }

  async search(query, { limit = 20 } = {}) {
    const q = String(query || '').trim();
    const res = await this._fetch(`/api/catalogue/audius/search?q=${encodeURIComponent(q)}&limit=${limit}`);
    if (!res.ok) throw new Error(`Audius search failed (${res.status})`);
    const json = await res.json();
    const tracks = (json.data || []).map(item => this.mapTrack(item));
    return { tracks, artists: [], albums: [] };
  }

  async getAllTracks() { return []; }
  async getHome() { return { madeForYou: [], topPicks: [], newReleases: [] }; }
  async browse() { return { genres: [], newReleases: [], charts: [], albums: [] }; }
}
