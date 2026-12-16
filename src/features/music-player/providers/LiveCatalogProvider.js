import { MusicProvider } from './MusicProvider.js';
import { CURATED_TRACKS, getFreshSuggestions, getTracksByCategory, normalizeTrackKey } from '../../../services/curatedTracks.js';
import { musicEngine } from '../../../services/musicEngine.js';
import { EXPANDED_LIBRARY_TRACKS, CURATED_PLAYLIST_DEFS } from '../data/expandedLibrary.js';

function slugId(prefix, text) {
  return `${prefix}-${String(text || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

const MULTI_INDUSTRY_TRACKS = [
  // South Indian (Tamil / Telugu / Malayalam / Kannada)
  {
    id: 'ind-south-naatu-naatu',
    title: 'Naatu Naatu',
    artist: 'Rahul Sipligunj, Kaala Bhairava, M.M. Keeravani',
    album: 'RRR',
    duration: 214,
    genre: 'South Indian',
    tags: ['south-indian', 'telugu', 'trending', 'energetic'],
    artwork: 'https://i.ytimg.com/vi/OsU0CGZoV8E/hqdefault.jpg',
    accentColor: '#f59e0b'
  },
  {
    id: 'ind-south-arabic-kuthu',
    title: 'Arabic Kuthu (Halamithi Habibo)',
    artist: 'Anirudh Ravichander, Jonita Gandhi',
    album: 'Beast',
    duration: 280,
    genre: 'South Indian',
    tags: ['south-indian', 'tamil', 'trending', 'party'],
    artwork: 'https://i.ytimg.com/vi/KUN5Uf9mObQ/hqdefault.jpg',
    accentColor: '#ec4899'
  },
  {
    id: 'ind-south-kaavaalaa',
    title: 'Kaavaalaa',
    artist: 'Anirudh Ravichander, Shilpa Rao',
    album: 'Jailer',
    duration: 190,
    genre: 'South Indian',
    tags: ['south-indian', 'tamil', 'trending', 'party'],
    artwork: 'https://i.ytimg.com/vi/l8zlKap1JEo/hqdefault.jpg',
    accentColor: '#fa243c'
  },
  {
    id: 'ind-south-rowdy-baby',
    title: 'Rowdy Baby',
    artist: 'Dhanush, Dhee, Yuvan Shankar Raja',
    album: 'Maari 2',
    duration: 284,
    genre: 'South Indian',
    tags: ['south-indian', 'tamil', 'most-played'],
    artwork: 'https://i.ytimg.com/vi/x6Q7c9RyMzk/hqdefault.jpg',
    accentColor: '#f97316'
  },
  {
    id: 'ind-south-srivalli',
    title: 'Srivalli',
    artist: 'Sid Sriram, Devi Sri Prasad',
    album: 'Pushpa',
    duration: 221,
    genre: 'South Indian',
    tags: ['south-indian', 'telugu', 'romantic'],
    artwork: 'https://i.ytimg.com/vi/hcMzwMrr1tE/hqdefault.jpg',
    accentColor: '#10b981'
  },
  {
    id: 'ind-south-illuminati',
    title: 'Illuminati',
    artist: 'Sushin Shyam, Dabzee',
    album: 'Aavesham',
    duration: 212,
    genre: 'South Indian',
    tags: ['south-indian', 'malayalam', 'trending', 'energetic'],
    artwork: 'https://i.ytimg.com/vi/tOM-nWPcR4U/hqdefault.jpg',
    accentColor: '#8b5cf6'
  },
  {
    id: 'ind-south-aasa-kooda',
    title: 'Aasa Kooda',
    artist: 'Sai Abhyankkar',
    album: 'Single',
    duration: 215,
    genre: 'South Indian',
    tags: ['south-indian', 'tamil', 'trending', 'romantic'],
    artwork: 'https://i.ytimg.com/vi/a3Ue-LN5B9U/hqdefault.jpg',
    accentColor: '#06b6d4'
  },

  // English / Global Pop & Hip-Hop
  {
    id: 'ind-eng-blinding-lights',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    album: 'After Hours',
    duration: 200,
    genre: 'English Pop',
    tags: ['english', 'global', 'trending', 'synthwave'],
    artwork: 'https://i.ytimg.com/vi/4NRXx6U8ABQ/hqdefault.jpg',
    accentColor: '#fa243c'
  },
  {
    id: 'ind-eng-starboy',
    title: 'Starboy',
    artist: 'The Weeknd, Daft Punk',
    album: 'Starboy',
    duration: 230,
    genre: 'English Pop',
    tags: ['english', 'global', 'most-played'],
    artwork: 'https://i.ytimg.com/vi/34Na4j8AVgA/hqdefault.jpg',
    accentColor: '#ec4899'
  },
  {
    id: 'ind-eng-shape-of-you',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    album: 'Divide',
    duration: 234,
    genre: 'English Pop',
    tags: ['english', 'global', 'most-listened'],
    artwork: 'https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg',
    accentColor: '#0ea5e9'
  },
  {
    id: 'ind-eng-die-with-a-smile',
    title: 'Die With A Smile',
    artist: 'Lady Gaga, Bruno Mars',
    album: 'Single',
    duration: 251,
    genre: 'English Pop',
    tags: ['english', 'global', 'trending', 'romantic'],
    artwork: 'https://i.ytimg.com/vi/kPa7bsKwL-c/hqdefault.jpg',
    accentColor: '#f59e0b'
  },
  {
    id: 'ind-eng-believer',
    title: 'Believer',
    artist: 'Imagine Dragons',
    album: 'Evolve',
    duration: 204,
    genre: 'English Rock',
    tags: ['english', 'global', 'rock', 'energetic'],
    artwork: 'https://i.ytimg.com/vi/7wtfhZwyrcc/hqdefault.jpg',
    accentColor: '#6366f1'
  },
  {
    id: 'ind-eng-night-changes',
    title: 'Night Changes',
    artist: 'One Direction',
    album: 'FOUR',
    duration: 226,
    genre: 'English Pop',
    tags: ['english', 'global', 'romantic', 'lofi'],
    artwork: 'https://i.ytimg.com/vi/syFZfO_wfMQ/hqdefault.jpg',
    accentColor: '#10b981'
  },

  // Devotional & Sufi Classics
  {
    id: 'ind-dev-namo-namo',
    title: 'Namo Namo',
    artist: 'Amit Trivedi',
    album: 'Kedarnath',
    duration: 328,
    genre: 'Devotional',
    tags: ['devotional', 'hindi', 'calm'],
    artwork: 'https://i.ytimg.com/vi/dx4Teh-nv3A/hqdefault.jpg',
    accentColor: '#f59e0b'
  },
  {
    id: 'ind-dev-teri-deewani',
    title: 'Teri Deewani',
    artist: 'Kailash Kher',
    album: 'Kailasa',
    duration: 325,
    genre: 'Sufi',
    tags: ['sufi', 'devotional', 'hindi'],
    artwork: 'https://i.ytimg.com/vi/zZasH6qkn8M/hqdefault.jpg',
    accentColor: '#f97316'
  },
  {
    id: 'ind-dev-afreen',
    title: 'Afreen Afreen',
    artist: 'Rahat Fateh Ali Khan, Momina Mustehsan',
    album: 'Coke Studio',
    duration: 405,
    genre: 'Sufi',
    tags: ['sufi', 'hindi', 'most-listened'],
    artwork: 'https://i.ytimg.com/vi/kw4tT7SCmaY/hqdefault.jpg',
    accentColor: '#8b5cf6'
  }
];

const INDUSTRY_SEARCH_QUERIES = {
  bollywood: 'Bollywood Top Hindi Hits Arijit Singh',
  punjabi: 'Latest Punjabi Hits Diljit Dosanjh Karan Aujla',
  'south-indian': 'Tamil Telugu Malayalam Hit Songs Anirudh',
  english: 'Top English Pop Global Hits',
  'indie-lofi': 'Hindi Indie Lofi Anuv Jain',
  devotional: 'Hindi Devotional Bhajan Sufi Hits',
  retro: '90s Bollywood Evergreen Classics Kumar Sanu'
};

export class LiveCatalogProvider extends MusicProvider {
  constructor() {
    super();
    const rawTracks = [
      ...CURATED_TRACKS,
      ...MULTI_INDUSTRY_TRACKS,
      ...EXPANDED_LIBRARY_TRACKS,
      ...getFreshSuggestions({ count: 60 })
    ];
    const seenIds = new Set();
    const seenKeys = new Set();

    this.tracks = [];
    this.industryCache = new Map();
    const artistsMap = new Map();
    const albumsMap = new Map();

    rawTracks.forEach((raw, idx) => {
      const k = normalizeTrackKey(raw);
      if (seenKeys.has(k)) return;
      seenKeys.add(k);
      this.ingestTrack(raw, idx, seenIds, artistsMap, albumsMap);
    });

    this.artists = Array.from(artistsMap.values());
    this.albums = Array.from(albumsMap.values());
  }

  ingestTrack(raw, idx, seenIds, artistsMap, albumsMap) {
    if (!raw || seenIds.has(raw.id)) return null;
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

    if (artistsMap && !artistsMap.has(artistId)) {
      artistsMap.set(artistId, {
        id: artistId,
        name: primaryArtist,
        artwork: track.artwork,
        genre: track.genre || 'Music',
        accentColor: track.accentColor || '#fa243c',
        bio: `Listen to top hits, trending tracks, and curated mixes by ${primaryArtist}.`
      });
    }

    if (albumsMap && !albumsMap.has(albumId)) {
      albumsMap.set(albumId, {
        id: albumId,
        title: albumTitle,
        artist: primaryArtist,
        artistId,
        artwork: track.artwork,
        genre: track.genre || 'Music',
        year: '2025',
        accentColor: track.accentColor || '#fa243c',
        editorialNote: `Curated release featuring ${track.title} and full-length playback.`
      });
    }
    return track;
  }

  get name() {
    return 'LiveCatalogProvider';
  }

  mapCategoryTracks(catId) {
    const matched = getTracksByCategory(catId);
    const ids = new Set(matched.map(m => m.id));
    return this.tracks.filter(t =>
      ids.has(t.id) ||
      (t.tags && t.tags.includes(catId)) ||
      (t.genre && t.genre.toLowerCase().includes(catId.toLowerCase()))
    );
  }

  async getAllTracks() {
    return this.tracks;
  }

  async getIndustryTracks(industryId) {
    if (!industryId || industryId === 'all') return this.tracks;

    if (this.industryCache.has(industryId)) {
      return this.industryCache.get(industryId);
    }

    const local = this.tracks.filter(t => {
      const tags = (t.tags || []).join(' ').toLowerCase();
      const g = (t.genre || '').toLowerCase();
      if (industryId === 'bollywood') return g.includes('arijit') || g.includes('kk') || tags.includes('hindi');
      if (industryId === 'punjabi') return g.includes('punjabi') || tags.includes('punjabi');
      if (industryId === 'south-indian') return g.includes('south') || tags.includes('south-indian') || tags.includes('tamil') || tags.includes('telugu') || tags.includes('malayalam');
      if (industryId === 'english') return g.includes('english') || tags.includes('english') || tags.includes('global');
      if (industryId === 'indie-lofi') return g.includes('lofi') || g.includes('indie') || tags.includes('lofi');
      if (industryId === 'devotional') return g.includes('devotional') || g.includes('sufi') || tags.includes('devotional') || tags.includes('sufi');
      if (industryId === 'retro') return g.includes('90s') || tags.includes('retro');
      return g.includes(industryId.toLowerCase()) || tags.includes(industryId.toLowerCase());
    });

    const query = INDUSTRY_SEARCH_QUERIES[industryId];
    let remote = [];
    if (query) {
      remote = await musicEngine.searchSaavn(query, 12);
    }

    const seenKeys = new Set();
    const combined = [];
    for (const item of [...local, ...remote]) {
      const k = normalizeTrackKey(item);
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);
      combined.push(this.normalizeExternalTrack(item, industryId));
    }

    this.industryCache.set(industryId, combined);
    return combined;
  }

  normalizeExternalTrack(item, fallbackGenre = 'Music') {
    const primaryArtist = String(item.artist || 'Unknown Artist').split(',')[0].trim();
    return {
      ...item,
      artistId: item.artistId || slugId('art', primaryArtist),
      album: item.album || 'Single',
      albumId: item.albumId || slugId('alb', item.album || item.title),
      genre: item.genre || fallbackGenre,
      audioUrl: item.audioUrl || item.streamUrl || '',
      addedAt: item.addedAt || Date.now()
    };
  }

  getCuratedPlaylists(now = Date.now()) {
    return CURATED_PLAYLIST_DEFS.map(def => ({
      id: def.id,
      title: def.title,
      description: def.description,
      trackIds: def.selectIds(this.tracks),
      isCurated: true,
      createdAt: now,
      updatedAt: now
    })).filter(pl => pl.trackIds.length > 0);
  }

  async getHome() {
    const kkTracks = this.mapCategoryTracks('kk');
    const punjabiTracks = this.mapCategoryTracks('punjabi');
    const trendingTracks = this.mapCategoryTracks('trending');
    const southTracks = this.mapCategoryTracks('south-indian');
    const englishTracks = this.mapCategoryTracks('english');
    const lofiTracks = this.mapCategoryTracks('lofi');
    const devotionalTracks = this.tracks.filter(t => ['Devotional', 'Sufi'].includes(t.genre));

    const mixes = [
      {
        id: 'mix-trending',
        title: 'Bollywood & Trending',
        subtitle: 'Arijit Singh, Pritam, Shreya Ghoshal & Chartbusters',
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
        id: 'mix-south',
        title: 'South Indian Hits',
        subtitle: 'Anirudh, A.R. Rahman, DSP, Malayalam & Telugu',
        artwork: southTracks[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#06b6d4',
        tracks: southTracks
      },
      {
        id: 'mix-english',
        title: 'English & Global Pop',
        subtitle: 'The Weeknd, Ed Sheeran, Bruno Mars, Imagine Dragons',
        artwork: englishTracks[0]?.artwork || this.tracks[0]?.artwork,
        accentColor: '#8b5cf6',
        tracks: englishTracks
      },
      {
        id: 'mix-devotional',
        title: 'Sufi & Devotional Soul',
        subtitle: 'Kailash Kher, Rahat Fateh Ali Khan, Amit Trivedi',
        artwork: devotionalTracks[0]?.artwork || lofiTracks[0]?.artwork,
        accentColor: '#f97316',
        tracks: [...devotionalTracks, ...lofiTracks]
      }
    ].filter(m => m.tracks.length > 0);

    return {
      madeForYou: mixes,
      topPicks: this.tracks.slice(0, 24),
      newReleases: this.albums.slice(0, 24)
    };
  }

  async browse() {
    const genres = [
      { id: 'bollywood', name: 'Bollywood & Hindi', color: '#fa243c' },
      { id: 'punjabi', name: 'Punjabi Industry', color: '#10b981' },
      { id: 'south-indian', name: 'South Indian (Tamil/Telugu/ML)', color: '#06b6d4' },
      { id: 'english', name: 'English & Global', color: '#8b5cf6' },
      { id: 'indie-lofi', name: 'Indie & Hindi Lofi', color: '#6366f1' },
      { id: 'devotional', name: 'Sufi & Devotional', color: '#f59e0b' },
      { id: 'retro', name: '90s Evergreen Retro', color: '#ec4899' }
    ];

    return {
      genres,
      newReleases: this.albums.slice(0, 14),
      charts: this.mapCategoryTracks('most-played').length > 0
        ? this.mapCategoryTracks('most-played')
        : this.tracks.slice(0, 14),
      albums: this.albums
    };
  }

  async getRadioStations() {
    return [
      {
        id: 'rad-hindi-hits',
        title: 'Bollywood Hits Radio',
        subtitle: 'Non-stop Trending & Most Played Hindi',
        genre: 'Bollywood',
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
        id: 'rad-south',
        title: 'South Hits Radio',
        subtitle: 'Tamil, Telugu & Malayalam chartbusters',
        genre: 'South Indian',
        artwork: this.mapCategoryTracks('south-indian')[0]?.artwork || '',
        accentColor: '#06b6d4',
        tracks: this.mapCategoryTracks('south-indian')
      },
      {
        id: 'rad-english',
        title: 'Global Pop Radio',
        subtitle: 'Top English pop, synthwave & rock',
        genre: 'English Pop',
        artwork: this.mapCategoryTracks('english')[0]?.artwork || '',
        accentColor: '#8b5cf6',
        tracks: this.mapCategoryTracks('english')
      }
    ].filter(s => s.tracks.length > 0);
  }

  async search(query) {
    const q = String(query || '').trim();
    if (!q) return { tracks: [], artists: [], albums: [] };

    const lower = q.toLowerCase();
    const localArtists = this.artists.filter(a => a.name.toLowerCase().includes(lower));
    const localAlbums = this.albums.filter(alb => alb.title.toLowerCase().includes(lower) || alb.artist.toLowerCase().includes(lower));

    const liveRaw = await musicEngine.search(q, 'all');
    const seen = new Set();
    const tracks = [];

    for (const item of liveRaw) {
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      const existing = this.tracks.find(t => t.id === item.id);
      tracks.push(existing || this.normalizeExternalTrack(item));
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

  /**
   * Strong industry- & artist-aware similarity engine for Up Next suggestions.
   */
  async getSimilarTracks(track, excludeIds = new Set()) {
    if (!track) return this.tracks.slice(0, 8);

    const targetArtists = String(track.artist || '')
      .toLowerCase()
      .split(/[,&|]/)
      .map(s => s.trim())
      .filter(Boolean);
    const primaryArtist = targetArtists[0] || '';
    const targetGenre = String(track.genre || '').toLowerCase();
    const targetTags = new Set((track.tags || []).map(t => String(t).toLowerCase()));
    const targetKey = normalizeTrackKey(track);

    // Fetch live related candidates from same artist & same industry/genre
    const queries = [];
    if (primaryArtist) queries.push(primaryArtist);
    if (targetGenre && targetGenre !== 'full audio' && targetGenre !== 'online stream') {
      queries.push(`${targetGenre} hit songs`);
    }

    const liveBatches = await Promise.allSettled(
      queries.slice(0, 2).map(q => musicEngine.searchSaavn(q, 10))
    );

    const pool = [...this.tracks];
    for (const batch of liveBatches) {
      if (batch.status === 'fulfilled' && Array.isArray(batch.value)) {
        for (const item of batch.value) {
          pool.push(this.normalizeExternalTrack(item, track.genre));
        }
      }
    }

    const scored = [];
    const seenKeys = new Set([targetKey]);

    for (const cand of pool) {
      if (!cand || cand.id === track.id || excludeIds.has(cand.id)) continue;
      const ck = normalizeTrackKey(cand);
      if (!ck || seenKeys.has(ck)) continue;
      seenKeys.add(ck);

      let score = 0;
      const candArtists = String(cand.artist || '').toLowerCase();
      if (targetArtists.some(a => a && candArtists.includes(a))) {
        score += 45;
      }

      const candGenre = String(cand.genre || '').toLowerCase();
      if (targetGenre && candGenre && (candGenre === targetGenre || candGenre.includes(targetGenre) || targetGenre.includes(candGenre))) {
        score += 32;
      }

      const candTags = (cand.tags || []).map(t => String(t).toLowerCase());
      const sharedTags = candTags.filter(t => targetTags.has(t)).length;
      score += Math.min(20, sharedTags * 7);

      if (cand.audioUrl) score += 5;

      scored.push({ track: cand, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 8).map(s => s.track);
  }
}
