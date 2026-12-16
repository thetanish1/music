import { MusicProvider } from './MusicProvider.js';
import { CURATED_TRACKS, getFreshSuggestions, getTracksByCategory } from '../../../services/curatedTracks.js';
import { musicEngine } from '../../../services/musicEngine.js';

function slugId(prefix, text) {
  return `${prefix}-${String(text || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

export class LiveCatalogProvider extends MusicProvider {
  constructor() {
    super();
    const rawTracks = [...CURATED_TRACKS, ...getFreshSuggestions({ count: 30 })];
    const seenIds = new Set();

    this.tracks = [];
    const artistsMap = new Map();
    const albumsMap = new Map();

    rawTracks.forEach((raw, idx) => {
      if (!raw || seenIds.has(raw.id)) return;
      seenIds.add(raw.id);

      const primaryArtist = String(raw.artist || 'Various Artists').split(',')[0].trim();
      const artistId = slugId('art', primaryArtist);
      const albumTitle = raw.album || 'Single';
      const albumId = slugId('alb', albumTitle);

      const track = {
        ...raw,
        artistId,
        album: albumTitle,
        albumId,
        audioUrl: raw.streamUrl || '',
        addedAt: raw.addedAt || Date.now() - idx * 3600000
      };
      this.tracks.push(track);

      if (!artistsMap.has(artistId)) {
        artistsMap.set(artistId, {
          id: artistId,
          name: primaryArtist,
          artwork: track.artwork,
          genre: track.genre || 'Hindi & Indian Music',
          accentColor: track.accentColor || '#fa243c',
          bio: `Listen to top hits, trending tracks, and curated mixes by ${primaryArtist}.`
        });
      }

      if (!albumsMap.has(albumId)) {
        albumsMap.set(albumId, {
          id: albumId,
          title: albumTitle,
          artist: primaryArtist,
          artistId,
          artwork: track.artwork,
          genre: track.genre || 'Bollywood',
          year: '2025',
          accentColor: track.accentColor || '#fa243c',
          editorialNote: `Curated release featuring ${track.title} and full-length spatial playback.`
        });
      }
    });

    this.artists = Array.from(artistsMap.values());
    this.albums = Array.from(albumsMap.values());
  }

  get name() {
    return 'LiveCatalogProvider';
  }

  mapCategoryTracks(catId) {
    const matched = getTracksByCategory(catId);
    const ids = new Set(matched.map(m => m.id));
    return this.tracks.filter(t => ids.has(t.id));
  }

  async getAllTracks() {
    return this.tracks;
  }

  async getHome() {
    const kkTracks = this.mapCategoryTracks('kk');
    const punjabiTracks = this.mapCategoryTracks('punjabi');
    const trendingTracks = this.mapCategoryTracks('trending');
    const romanticTracks = this.mapCategoryTracks('romantic');
    const lofiTracks = this.mapCategoryTracks('lofi');
    const retroTracks = this.mapCategoryTracks('retro');

    const mixes = [
      {
        id: 'mix-trending',
        title: 'Trending Now',
        subtitle: 'Arijit Singh, Karan Aujla, Top Hindi Hits',
        artwork: trendingTracks[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#fa243c',
        tracks: trendingTracks
      },
      {
        id: 'mix-kk',
        title: 'KK Evergreen Hits',
        subtitle: 'Pal, Tu Hi Meri Shab Hai, Khuda Jaane, Zara Sa',
        artwork: kkTracks[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#f59e0b',
        tracks: kkTracks
      },
      {
        id: 'mix-punjabi',
        title: 'Punjabi Beats & Flow',
        subtitle: 'Diljit Dosanjh, Karan Aujla, Sidhu Moose Wala',
        artwork: punjabiTracks[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#10b981',
        tracks: punjabiTracks
      },
      {
        id: 'mix-lofi',
        title: 'Midnight Hindi Lofi',
        subtitle: 'Peaceful Acoustic & Slowed Melodies',
        artwork: lofiTracks[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#6366f1',
        tracks: lofiTracks
      }
    ].filter(m => m.tracks.length > 0);

    return {
      madeForYou: mixes,
      topPicks: this.tracks.slice(0, 12),
      newReleases: this.albums.slice(0, 12),
      romanticTracks,
      retroTracks
    };
  }

  async browse() {
    const genres = [
      { id: 'Trending', name: 'Trending Songs', color: '#fa243c' },
      { id: 'KK Evergreen', name: 'KK Evergreen', color: '#f59e0b' },
      { id: 'Punjabi', name: 'Punjabi Songs', color: '#10b981' },
      { id: 'Arijit & Romantic', name: 'Arijit & Romantic', color: '#ec4899' },
      { id: 'Hindi Lofi', name: 'Hindi Lofi', color: '#6366f1' },
      { id: '90s', name: '90s Retro Hits', color: '#0ea5e9' }
    ];

    return {
      genres,
      newReleases: this.albums.slice(0, 14),
      charts: this.mapCategoryTracks('most-played').length > 0
        ? this.mapCategoryTracks('most-played')
        : this.tracks.slice(0, 12),
      albums: this.albums
    };
  }

  async getRadioStations() {
    return [
      {
        id: 'rad-hindi-hits',
        title: 'Hindi Hits Radio',
        subtitle: 'Non-stop Trending & Most Played Bollywood',
        genre: 'Trending',
        artwork: this.tracks[0]?.artwork || '',
        accentColor: '#fa243c',
        tracks: this.mapCategoryTracks('trending')
      },
      {
        id: 'rad-kk',
        title: 'KK Forever Radio',
        subtitle: 'Timeless classics by Krishnakumar Kunnath',
        genre: 'KK Evergreen',
        artwork: this.mapCategoryTracks('kk')[0]?.artwork || '',
        accentColor: '#f59e0b',
        tracks: this.mapCategoryTracks('kk')
      },
      {
        id: 'rad-punjabi',
        title: 'Punjabi Club Radio',
        subtitle: 'High-energy Punjabi hits & bass',
        genre: 'Punjabi',
        artwork: this.mapCategoryTracks('punjabi')[0]?.artwork || '',
        accentColor: '#10b981',
        tracks: this.mapCategoryTracks('punjabi')
      },
      {
        id: 'rad-lofi',
        title: 'Midnight Lofi Radio',
        subtitle: 'Chill Hindi acoustic & dreamy nights',
        genre: 'Hindi Lofi',
        artwork: this.mapCategoryTracks('lofi')[0]?.artwork || '',
        accentColor: '#6366f1',
        tracks: this.mapCategoryTracks('lofi')
      }
    ].filter(s => s.tracks.length > 0);
  }

  async search(query) {
    const q = String(query || '').trim();
    if (!q) return { tracks: [], artists: [], albums: [] };

    const lower = q.toLowerCase();
    const localArtists = this.artists.filter(a => a.name.toLowerCase().includes(lower));
    const localAlbums = this.albums.filter(alb => alb.title.toLowerCase().includes(lower) || alb.artist.toLowerCase().includes(lower));

    // Fetch live full-length tracks (JioSaavn 320kbps + Audius + local curated matches)
    const liveRaw = await musicEngine.search(q, 'all');
    const seen = new Set();
    const tracks = [];

    for (const item of liveRaw) {
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      const existing = this.tracks.find(t => t.id === item.id);
      if (existing) {
        tracks.push(existing);
      } else {
        const primaryArtist = String(item.artist || 'Unknown Artist').split(',')[0].trim();
        tracks.push({
          ...item,
          artistId: slugId('art', primaryArtist),
          album: item.album || 'Single',
          albumId: slugId('alb', item.album || item.title),
          audioUrl: item.streamUrl || '',
          addedAt: Date.now()
        });
      }
    }

    return { tracks, artists: localArtists, albums: localAlbums };
  }

  async getArtist(artistId) {
    const artist = this.artists.find(a => a.id === artistId) || null;
    const topTracks = this.tracks.filter(t => t.artistId === artistId);
    const albums = this.albums.filter(a => a.artistId === artistId);
    return { artist, topTracks, albums };
  }

  async getAlbum(albumId) {
    const album = this.albums.find(a => a.id === albumId) || null;
    const tracks = this.tracks.filter(t => t.albumId === albumId);
    return { album, tracks };
  }

  async getTrackStream(track) {
    if (!track) return '';
    if (track.audioUrl) return track.audioUrl;
    if (track.streamUrl) {
      track.audioUrl = track.streamUrl;
      return track.streamUrl;
    }

    const resolved = await musicEngine.resolveFullStream(track);
    if (resolved?.streamUrl) {
      track.audioUrl = resolved.streamUrl;
      track.duration = resolved.duration || track.duration;
      return resolved.streamUrl;
    }
    return '';
  }

  async getSimilarTracks(track) {
    if (!track) return this.tracks.slice(0, 6);
    const sameGenre = this.tracks.filter(t => t.id !== track.id && t.genre === track.genre);
    const others = this.tracks.filter(t => t.id !== track.id && t.genre !== track.genre);
    return [...sameGenre, ...others].slice(0, 8);
  }
}
