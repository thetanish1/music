import { MusicProvider } from './MusicProvider.js';
import catalogue from '../data/catalogue.json' with { type: 'json' };

function resolvePublicAsset(relPath) {
  if (!relPath) return '';
  if (/^https?:\/\/|^data:|^blob:/i.test(relPath)) return relPath;
  const cleaned = relPath.replace(/^\/+/, '');
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  if (base === './' || base === '/') {
    if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
      return `${window.location.origin}/${cleaned}`;
    }
    return `/${cleaned}`;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleaned}`;
}

export class LocalLibraryProvider extends MusicProvider {
  constructor(customCatalogue = catalogue) {
    super();
    this.raw = customCatalogue;
    this.artists = (customCatalogue.artists || []).map(a => ({
      ...a,
      artwork: resolvePublicAsset(a.artwork)
    }));
    this.albums = (customCatalogue.albums || []).map(alb => ({
      ...alb,
      artwork: resolvePublicAsset(alb.artwork)
    }));
    this.tracks = (customCatalogue.tracks || []).map((t, idx) => ({
      ...t,
      artwork: resolvePublicAsset(t.artwork),
      audioUrl: resolvePublicAsset(t.audioUrl),
      addedAt: t.addedAt || Date.now() - (idx * 86400000)
    }));
    this.genres = customCatalogue.genres || [];
    this.radioStations = (customCatalogue.radioStations || []).map(st => ({
      ...st,
      artwork: resolvePublicAsset(st.artwork)
    }));
  }

  get name() {
    return 'LocalLibraryProvider';
  }

  async getAllTracks() {
    return this.tracks;
  }

  async getHome() {
    const mixes = [
      {
        id: 'mix-chill',
        title: 'Chill Mix',
        subtitle: 'Aarav Mehta, Noah Sterling, Solaris Collective',
        artwork: this.albums[2]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#10b981',
        tracks: this.tracks.filter(t => ['Indie Acoustic', 'Lo-Fi & Soul', 'Ambient & Spatial'].includes(t.genre))
      },
      {
        id: 'mix-energy',
        title: 'Midnight Energy',
        subtitle: 'Kira Vance, Luna Chen & Analog Beats',
        artwork: this.albums[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#fa243c',
        tracks: this.tracks.filter(t => ['Electronic Pop', 'Synthwave'].includes(t.genre))
      },
      {
        id: 'mix-focus',
        title: 'Pure Focus',
        subtitle: 'Elena Rostova, Solaris Collective',
        artwork: this.albums[5]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#6366f1',
        tracks: this.tracks.filter(t => ['Modern Classical', 'Ambient & Spatial'].includes(t.genre))
      }
    ];

    return {
      madeForYou: mixes,
      topPicks: this.tracks.slice(0, 8),
      newReleases: this.albums
    };
  }

  async browse() {
    return {
      genres: this.genres,
      newReleases: this.albums.slice().reverse(),
      charts: this.tracks.slice(0, 10),
      albums: this.albums
    };
  }

  async getRadioStations() {
    return this.radioStations.map(st => ({
      ...st,
      tracks: (st.trackIds || []).map(id => this.tracks.find(t => t.id === id)).filter(Boolean)
    }));
  }

  async search(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) {
      return { tracks: [], artists: [], albums: [] };
    }
    return {
      tracks: this.tracks.filter(
        t =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.genre.toLowerCase().includes(q)
      ),
      artists: this.artists.filter(
        a => a.name.toLowerCase().includes(q) || a.genre.toLowerCase().includes(q)
      ),
      albums: this.albums.filter(
        alb => alb.title.toLowerCase().includes(q) || alb.artist.toLowerCase().includes(q) || alb.genre.toLowerCase().includes(q)
      )
    };
  }

  async getArtist(artistId) {
    const artist = this.artists.find(a => a.id === artistId) || null;
    const topTracks = this.tracks.filter(t => t.artistId === artistId);
    const albums = this.albums.filter(a => a.artistId === artistId);
    return { artist, topTracks, albums };
  }

  async getAlbum(albumId) {
    const album = this.albums.find(a => a.id === albumId) || null;
    const tracks = this.tracks
      .filter(t => t.albumId === albumId)
      .sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0));
    return { album, tracks };
  }

  async getTrackStream(track) {
    return track?.audioUrl || '';
  }

  async getSimilarTracks(track) {
    if (!track) return this.tracks.slice(0, 5);
    const sameGenre = this.tracks.filter(t => t.id !== track.id && t.genre === track.genre);
    const others = this.tracks.filter(t => t.id !== track.id && t.genre !== track.genre);
    return [...sameGenre, ...others].slice(0, 6);
  }
}
