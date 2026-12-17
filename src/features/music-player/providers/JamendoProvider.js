import { MusicProvider } from './MusicProvider.js';
import { LocalLibraryProvider } from './LocalLibraryProvider.js';
import { PLAYER_BRAND } from '../constants/branding.js';

/**
 * Optional licensed Jamendo API provider enabled only when VITE_ENABLE_JAMENDO=true
 * and VITE_JAMENDO_CLIENT_ID is supplied via environment configuration.
 */
export class JamendoProvider extends MusicProvider {
  constructor(clientId = PLAYER_BRAND.jamendoClientId) {
    super();
    this.clientId = clientId;
    this.baseUrl = 'https://api.jamendo.com/v3.0';
    this.fallback = new LocalLibraryProvider();
  }

  get name() {
    return 'JamendoProvider';
  }

  isConfigured() {
    return Boolean(this.clientId && this.clientId.trim().length > 0);
  }

  mapTrack(item, idx = 0) {
    return {
      id: `jam-${item.id}`,
      title: item.name || 'Untitled',
      artist: item.artist_name || 'Jamendo Artist',
      artistId: `jam-art-${item.artist_id || '0'}`,
      album: item.album_name || 'Single',
      albumId: `jam-alb-${item.album_id || '0'}`,
      trackNumber: item.position || idx + 1,
      duration: Number(item.duration) || 180,
      genre: item.musicinfo?.tags?.genres?.[0] || 'Independent',
      language: /hindi|bollywood|indian|sufi|bhajan/i.test(`${item.name} ${item.musicinfo?.tags?.genres?.join(' ') || ''}`) ? 'Hindi' : 'Global',
      artwork: item.album_image || item.image || '',
      audioUrl: item.audio || item.audiodownload || '',
      externalUrl: item.shareurl || `https://www.jamendo.com/track/${item.id}`,
      licenseUrl: item.license_ccurl || 'https://creativecommons.org/licenses/',
      source: 'jamendo',
      sourceLabel: 'Jamendo',
      playbackType: 'full',
      badgeText: 'Full',
      licenceNote: item.license_ccurl ? `Creative Commons (${item.license_ccurl})` : 'Creative Commons Licensed (Jamendo)',
      accentColor: '#fa243c',
      addedAt: Date.now()
    };
  }

  async searchViaProxy(query, limit = 20, fetchImpl = null) {
    const fn = fetchImpl || globalThis.fetch.bind(globalThis);
    const res = await fn(`/api/catalogue/jamendo/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    if (!res.ok) throw new Error(`Jamendo proxy error (${res.status})`);
    const json = await res.json();
    const tracks = (json.results || []).map((r, i) => this.mapTrack(r, i));
    return { tracks, artists: [], albums: [], unconfigured: Boolean(json.unconfigured) };
  }

  async fetchApi(endpoint, params = {}) {
    if (!this.isConfigured()) return null;
    const qs = new URLSearchParams({
      client_id: this.clientId,
      format: 'json',
      ...params
    });
    const res = await fetch(`${this.baseUrl}/${endpoint}?${qs.toString()}`, {
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.results || null;
  }

  async getAllTracks() {
    try {
      const results = await this.fetchApi('tracks', { limit: 20, order: 'popularity_total', include: 'musicinfo' });
      if (Array.isArray(results) && results.length > 0) {
        return results.map((r, i) => this.mapTrack(r, i));
      }
    } catch (e) {
      console.warn('Jamendo getAllTracks fallback to local library:', e.message);
    }
    return this.fallback.getAllTracks();
  }

  async getHome() {
    const tracks = await this.getAllTracks();
    const localHome = await this.fallback.getHome();
    return { ...localHome, topPicks: tracks.slice(0, 8) };
  }

  async browse() {
    const tracks = await this.getAllTracks();
    const localBrowse = await this.fallback.browse();
    return { ...localBrowse, charts: tracks.slice(0, 10) };
  }

  async getRadioStations() {
    return this.fallback.getRadioStations();
  }

  async search(query) {
    try {
      const results = await this.fetchApi('tracks', { namesearch: query, limit: 15 });
      if (Array.isArray(results) && results.length > 0) {
        const local = await this.fallback.search(query);
        return {
          ...local,
          tracks: results.map((r, i) => this.mapTrack(r, i))
        };
      }
    } catch (e) {
      console.warn('Jamendo search fallback to local:', e.message);
    }
    return this.fallback.search(query);
  }

  async getArtist(artistId) {
    return this.fallback.getArtist(artistId);
  }

  async getAlbum(albumId) {
    return this.fallback.getAlbum(albumId);
  }

  async getTrackStream(track) {
    return track?.audioUrl || '';
  }

  async getSimilarTracks(track) {
    return this.fallback.getSimilarTracks(track);
  }
}
