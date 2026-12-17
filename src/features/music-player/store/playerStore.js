import { getMusicProvider } from '../providers/providerFactory.js';
import { CatalogueRouter } from '../providers/CatalogueRouter.js';
import { YouTubeEmbedProvider } from '../providers/YouTubeEmbedProvider.js';
import { mpAudioEngine } from '../services/audioEngine.js';
import { musicKitService } from '../services/musicKitService.js';
import { youtubeEmbedService } from '../services/youtubeEmbedService.js';
import { playerPersistence, DEFAULT_SETTINGS, EQ_PRESETS } from '../services/persistence.js';
import { offlineCache } from '../services/offlineCache.js';
import { resolveTrackLyrics } from '../services/lrcParser.js';
import { lyricsService } from '../../../services/lyricsService.js';
import { extractPaletteFromArtwork } from '../services/colorExtractor.js';
import backgroundsManifest from '../data/backgrounds.manifest.json' with { type: 'json' };
import { assignBackgrounds } from '../backgrounds/assignBackgrounds.js';
import { getTrackCoverColor } from '../backgrounds/songProfile.js';
import { getPhotoVariantUrl } from '../backgrounds/BackgroundRenderer.js';
import {
  REPEAT_MODES,
  computeNextTransition,
  computePrevTransition,
  reorderArray
} from './queueUtils.js';

export { REPEAT_MODES };

class MusicPlayerStore extends EventTarget {
  constructor() {
    super();
    this.initialized = false;
    this.allTracks = [];
    this.listenersBound = false;
    this.playedIndices = new Set();

    this.state = {
      route: 'listen-now',
      routeParam: null,
      libraryTab: 'playlists',
      loading: true,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,

      currentTrack: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      progress: 0,
      volume: 0.85,
      isMuted: false,
      repeatMode: REPEAT_MODES.OFF,
      isShuffled: false,
      playbackRate: 1.0,
      sleepTimer: { remainingSeconds: 0, mode: null },
      errorBanner: null,
      autoplayBlocked: false,
      activeEngine: 'audio', // 'audio' | 'youtube' | 'musickit'
      musicKitConfigured: false,
      musicKitAuthorized: false,
      previewEndedPrompt: null,
      enabledProviders: {
        local: true,
        apple: true,
        jamendo: true,
        audius: true,
        youtube: true
      },

      queue: [],
      queueIndex: -1,
      playingNextCount: 0,
      history: [],
      playCounts: {},
      favourites: [],
      playlists: [],
      recentSearches: [],
      downloadedIds: [],
      downloadProgress: {},

      lyrics: { mode: 'none', lines: [] },
      palette: { primary: '#fa243c', bgStart: '#2a0910', bgEnd: '#12070d' },
      settings: { ...DEFAULT_SETTINGS },

      backgroundPhotos: Array.isArray(backgroundsManifest?.photos) ? backgroundsManifest.photos : [],
      bgSeed: 202612,
      lockedBackgrounds: {},
      coverColors: {},
      backgroundAssignments: new Map(),

      isNowPlayingOpen: false,
      nowPlayingTab: 'artwork', // 'artwork' | 'lyrics' | 'queue'
      isSidePanelOpen: false,
      sidePanelTab: 'queue', // 'queue' | 'lyrics'
      sidebarCollapsed: false,
      sidebarWidth: 248
    };
  }

  emitState(keys = ['state']) {
    this.dispatchEvent(new CustomEvent('change', { detail: { keys, state: this.state } }));
  }

  subscribe(callback) {
    const handler = (e) => callback(this.state, e.detail?.keys || []);
    this.addEventListener('change', handler);
    return () => this.removeEventListener('change', handler);
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    this.bindEngineEvents();

    const provider = getMusicProvider();
    const tracks = await provider.getAllTracks();
    this.allTracks = tracks;

    const saved = playerPersistence.loadAll();
    this.state.settings = saved.settings;
    this.state.favourites = saved.favourites;
    this.state.history = saved.history;
    this.state.playCounts = saved.playCounts;
    this.state.recentSearches = saved.recentSearches;
    this.state.downloadedIds = saved.downloadedIds;
    this.state.bgSeed = saved.bgSeed || 202612;
    this.state.lockedBackgrounds = saved.lockedBackgrounds || {};
    this.recomputeBackgrounds();
    this.warmCoverColors(tracks);
    this.state.volume = saved.playback.volume ?? 0.85;
    this.state.isMuted = Boolean(saved.playback.muted);
    this.state.isShuffled = Boolean(saved.playback.shuffle);
    this.state.repeatMode = saved.playback.repeat || REPEAT_MODES.OFF;
    this.state.playbackRate = saved.settings.playbackRate || 1.0;
    this.state.playingNextCount = Array.isArray(saved.playback.manualQueueIds)
      ? saved.playback.manualQueueIds.length
      : 0;

    const curatedPlaylists = typeof provider.getCuratedPlaylists === 'function'
      ? provider.getCuratedPlaylists(Date.now())
      : [];

    if (Array.isArray(saved.playlists) && saved.playlists.length > 0) {
      const existingIds = new Set(saved.playlists.map(p => p.id));
      const missingCurated = curatedPlaylists.filter(p => !existingIds.has(p.id));
      this.state.playlists = missingCurated.length > 0
        ? [...saved.playlists, ...missingCurated]
        : saved.playlists;
      if (missingCurated.length > 0) {
        playerPersistence.savePlaylists(this.state.playlists);
      }
    } else if (curatedPlaylists.length > 0) {
      this.state.playlists = curatedPlaylists;
      playerPersistence.savePlaylists(this.state.playlists);
    } else {
      const now = Date.now();
      this.state.playlists = [
        {
          id: 'pl-late-night',
          title: 'Trending & Romance',
          description: 'Top Hindi romantic & trending hits.',
          trackIds: tracks.slice(0, 6).map(t => t.id),
          createdAt: now,
          updatedAt: now
        },
        {
          id: 'pl-kk-punjabi',
          title: 'KK & Punjabi Hits',
          description: 'Evergreen KK melodies and Punjabi beats.',
          trackIds: tracks.filter(t => ['KK Evergreen', 'Punjabi'].includes(t.genre)).slice(0, 8).map(t => t.id),
          createdAt: now,
          updatedAt: now
        }
      ];
      playerPersistence.savePlaylists(this.state.playlists);
    }

    mpAudioEngine.setVolume(this.state.volume);
    if (this.state.isMuted) mpAudioEngine.toggleMute();
    mpAudioEngine.setPlaybackRate(this.state.playbackRate);
    mpAudioEngine.setCrossfade(this.state.settings.crossfadeSeconds);
    mpAudioEngine.setNormalisation(this.state.settings.normalisation);
    mpAudioEngine.setEqBands(this.state.settings.eqBands);

    // Restore saved queue + position without unsolicited autoplay
    const trackMap = new Map(tracks.map(t => [t.id, t]));
    const restoredQueue = (saved.playback.queueIds || []).map(id => trackMap.get(id)).filter(Boolean);
    if (restoredQueue.length > 0) {
      this.state.queue = restoredQueue;
      this.state.queueIndex = Math.max(0, Math.min(restoredQueue.length - 1, saved.playback.queueIndex || 0));
      const resumedTrack = trackMap.get(saved.playback.currentTrackId) || restoredQueue[this.state.queueIndex];
      if (resumedTrack) {
        this.state.currentTrack = resumedTrack;
        this.state.currentTime = saved.playback.position || 0;
        this.state.duration = resumedTrack.duration || 0;
        this.state.progress = this.state.duration > 0 ? (this.state.currentTime / this.state.duration) * 100 : 0;
        this.state.lyrics = resolveTrackLyrics(resumedTrack);
        this.loadDynamicLyrics(resumedTrack);
        this.ensureTrackStream(resumedTrack);
        await mpAudioEngine.loadAndPlay(resumedTrack, {
          startPosition: this.state.currentTime,
          autoplay: false
        });
        this.updateArtworkPalette(resumedTrack);
      }
    } else if (tracks.length > 0) {
      this.state.queue = tracks.slice(0, 12);
      this.state.queueIndex = 0;
      this.state.currentTrack = this.state.queue[0];
      this.state.duration = this.state.currentTrack.duration || 0;
      this.state.lyrics = resolveTrackLyrics(this.state.currentTrack);
      this.loadDynamicLyrics(this.state.currentTrack);
      this.ensureTrackStream(this.state.currentTrack);
      await mpAudioEngine.loadAndPlay(this.state.currentTrack, { autoplay: false });
      this.updateArtworkPalette(this.state.currentTrack);
    }

    this.state.loading = false;
    this.preloadNextTrack();
    this.emitState(['init']);
  }

  bindEngineEvents() {
    if (this.listenersBound) return;
    this.listenersBound = true;

    mpAudioEngine.addEventListener('track-change', (e) => {
      const track = e.detail?.track;
      if (!track) return;
      this.state.currentTrack = track;
      this.state.duration = track.duration || 0;
      this.state.lyrics = resolveTrackLyrics(track);
      this.loadDynamicLyrics(track);
      this.state.autoplayBlocked = false;
      this.state.errorBanner = null;
      this.updateArtworkPalette(track);
      this.preloadNextTrack();
      this.persistPlaybackSnapshot();
      this.emitState(['track', 'lyrics', 'queue']);
    });

    mpAudioEngine.addEventListener('state-change', (e) => {
      this.state.isPlaying = Boolean(e.detail?.isPlaying);
      if (this.state.isPlaying) this.state.autoplayBlocked = false;
      this.emitState(['playback-state']);
    });

    mpAudioEngine.addEventListener('time-update', (e) => {
      const { currentTime, duration, progress } = e.detail || {};
      this.state.currentTime = currentTime || 0;
      this.state.duration = duration || this.state.duration;
      this.state.progress = progress || 0;
      const now = Date.now();
      if (!this._lastSavedTs || now - this._lastSavedTs >= 1000) {
        this._lastSavedTs = now;
        this.persistPlaybackSnapshot();
      }
      this.emitState(['time']);
    });

    mpAudioEngine.addEventListener('volume-change', (e) => {
      this.state.volume = e.detail?.volume ?? this.state.volume;
      this.state.isMuted = Boolean(e.detail?.isMuted);
      this.persistPlaybackSnapshot();
      this.emitState(['volume']);
    });

    mpAudioEngine.addEventListener('rate-change', (e) => {
      this.state.playbackRate = e.detail?.playbackRate ?? 1.0;
      this.emitState(['settings']);
    });

    mpAudioEngine.addEventListener('sleep-timer', (e) => {
      this.state.sleepTimer = {
        remainingSeconds: e.detail?.remainingSeconds || 0,
        mode: e.detail?.mode || null
      };
      this.emitState(['sleep']);
    });

    mpAudioEngine.addEventListener('crossfade-trigger', () => {
      this.next({ useCrossfade: true });
    });

    mpAudioEngine.addEventListener('ended', () => {
      if (this.state.currentTrack?.playbackType === 'preview' && !this.state.musicKitAuthorized) {
        this.state.isPlaying = false;
        this.state.previewEndedPrompt = {
          track: this.state.currentTrack,
          message: '30-second preview ended. Sign in to Apple Music for the full song or open in Apple Music.'
        };
        this.emitState(['playback-state', 'preview-end']);
        return;
      }
      this.next({ useCrossfade: false });
    });

    mpAudioEngine.addEventListener('error', (e) => {
      this.state.errorBanner = e.detail?.message || 'Playback error occurred.';
      this.emitState(['error']);
      setTimeout(() => {
        if (this.state.queue.length > 1) {
          this.next();
        }
      }, 600);
    });

    mpAudioEngine.addEventListener('autoplay-blocked', () => {
      this.state.autoplayBlocked = true;
      this.emitState(['autoplay']);
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.state.isOnline = true;
        this.emitState(['network']);
      });
      window.addEventListener('offline', () => {
        this.state.isOnline = false;
        this.emitState(['network']);
      });
    }
  }

  async updateArtworkPalette(track) {
    if (!track) return;
    const palette = await extractPaletteFromArtwork(track.artwork, track.accentColor || '#fa243c');
    this.state.palette = palette;
    this.emitState(['palette']);
  }

  persistPlaybackSnapshot() {
    playerPersistence.savePlayback({
      currentTrackId: this.state.currentTrack?.id || null,
      position: this.state.currentTime || 0,
      queueIds: this.state.queue.map(t => t.id),
      queueIndex: this.state.queueIndex,
      manualQueueIds: [],
      volume: this.state.volume,
      muted: this.state.isMuted,
      shuffle: this.state.isShuffled,
      repeat: this.state.repeatMode
    });
  }

  recordPlayStats(track) {
    if (!track) return;
    const history = [track.id, ...this.state.history.filter(id => id !== track.id)].slice(0, 60);
    const counts = {
      ...this.state.playCounts,
      [track.id]: (this.state.playCounts[track.id] || 0) + 1
    };
    this.state.history = history;
    this.state.playCounts = counts;
    playerPersistence.saveHistory(history);
    playerPersistence.savePlayCounts(counts);
  }

  async ensureTrackStream(track) {
    if (!track) return '';
    if (track.audioUrl) return track.audioUrl;
    const url = await getMusicProvider().getTrackStream(track);
    if (url) track.audioUrl = url;
    return url || '';
  }

  async loadDynamicLyrics(track) {
    if (!track || track.lrcLyrics || track.plainLyrics) return;
    try {
      const res = await lyricsService.getLyricsForTrack(track);
      if (this.state.currentTrack?.id !== track.id) return;
      if (res?.lines?.length > 0 && !(res.lines.length === 3 && res.lines[2].text.includes('not available'))) {
        this.state.lyrics = {
          mode: res.isSynced ? 'synced' : 'plain',
          lines: res.lines
        };
        this.emitState(['lyrics']);
      }
    } catch {
      // Non-fatal fallback
    }
  }

  preloadNextTrack() {
    const nextIdx = this.state.queueIndex + 1;
    if (nextIdx >= 0 && nextIdx < this.state.queue.length) {
      const nextTrack = this.state.queue[nextIdx];
      this.ensureTrackStream(nextTrack).then(() => {
        mpAudioEngine.preloadNext(nextTrack);
      });
      this.cacheNextBackgroundOffline();
    }
  }

  navigate(route, routeParam = null) {
    this.state.route = route;
    this.state.routeParam = routeParam;
    this.emitState(['route']);
  }

  setLibraryTab(tab) {
    this.state.libraryTab = tab;
    this.emitState(['library-tab']);
  }

  async playTrack(track, newQueue = null, { useCrossfade = false } = {}) {
    if (!track) return;
    const resolvedUrl = await this.ensureTrackStream(track);
    const trackToPlay = resolvedUrl ? { ...track, audioUrl: resolvedUrl } : track;

    // Register searched/live tracks so queue/history/backgrounds know them
    const knowList = [...(Array.isArray(newQueue) ? newQueue : []), trackToPlay];
    const existingIds = new Set(this.allTracks.map(t => t.id));
    let added = false;
    for (const item of knowList) {
      if (item && !existingIds.has(item.id)) {
        this.allTracks.push(item);
        existingIds.add(item.id);
        added = true;
      }
    }
    if (added) this.recomputeBackgrounds();

    if (Array.isArray(newQueue) && newQueue.length > 0) {
      const seen = new Set();
      this.state.queue = newQueue.filter(t => t && !seen.has(t.id) && seen.add(t.id));
      this.state.queueIndex = Math.max(0, this.state.queue.findIndex(t => t.id === trackToPlay.id));
      this.playedIndices = new Set([this.state.queueIndex]);
      this.state.playingNextCount = 0;
    } else {
      const idx = this.state.queue.findIndex(t => t.id === trackToPlay.id);
      if (idx === -1) {
        this.state.queue = [...this.state.queue, trackToPlay];
        this.state.queueIndex = this.state.queue.length - 1;
      } else {
        this.state.queueIndex = idx;
      }
      this.playedIndices.add(this.state.queueIndex);
    }

    this.recordPlayStats(trackToPlay);

    // Auto-pop up lyrics drawer on tablet/desktop when playing a track
    const changed = [];
    if (typeof window !== 'undefined' && window.innerWidth >= 768 && !this.state.isNowPlayingOpen) {
      if (!this.state.isSidePanelOpen || this.state.sidePanelTab !== 'lyrics') {
        this.state.isSidePanelOpen = true;
        this.state.sidePanelTab = 'lyrics';
        changed.push('side-panel');
      }
    }

    await this.playWithAppropriateEngine(trackToPlay, { autoplay: true, useCrossfade });
    this.emitState(['queue', 'history', ...changed]);

    const remaining = this.state.queue.length - 1 - this.state.queueIndex;
    if (!Array.isArray(newQueue) || newQueue.length === 0 || remaining < 3) {
      this.enrichRelatedUpNext(trackToPlay);
    }
  }

  async enrichRelatedUpNext(track) {
    if (!track) return;
    this._enrichTargetId = track.id;
    try {
      const existingIds = new Set(this.state.queue.map(t => t.id));
      const similar = await getMusicProvider().getSimilarTracks(track, existingIds);
      if (this._enrichTargetId !== track.id || this.state.currentTrack?.id !== track.id) return;

      const currentQueueIds = new Set(this.state.queue.map(t => t.id));
      const fresh = similar.filter(t => t && !currentQueueIds.has(t.id));
      if (fresh.length === 0) return;

      const knownIds = new Set(this.allTracks.map(t => t.id));
      let added = false;
      for (const item of fresh) {
        if (!knownIds.has(item.id)) {
          this.allTracks.push(item);
          knownIds.add(item.id);
          added = true;
        }
      }
      if (added) this.recomputeBackgrounds();

      this.state.queue = [...this.state.queue, ...fresh];
      this.preloadNextTrack();
      this.emitState(['queue']);
    } catch {
      // Ignore network/search errors when enriching up-next suggestions
    }
  }

  async playFromQueueIndex(index) {
    if (index < 0 || index >= this.state.queue.length) return;
    this.state.queueIndex = index;
    if (index <= this.state.queueIndex) {
      this.state.playingNextCount = Math.max(0, this.state.playingNextCount - 1);
    }
    this.playedIndices.add(index);
    const track = this.state.queue[index];
    await this.ensureTrackStream(track);
    this.recordPlayStats(track);
    await this.playWithAppropriateEngine(track, { autoplay: true });
    this.emitState(['queue', 'history']);
  }

  async playWithAppropriateEngine(track, { autoplay = true, useCrossfade = false, startPosition = 0 } = {}) {
    if (!track) return;
    this.state.previewEndedPrompt = null;

    if (track.source === 'youtube' || track.playbackType === 'youtube' || track.youtubeVideoId) {
      mpAudioEngine.pause();
      musicKitService.pause();
      this.state.activeEngine = 'youtube';
      this.state.currentTrack = track;
      this.state.duration = track.duration || 240;
      this.state.currentTime = 0;
      this.state.progress = 0;
      this.state.lyrics = resolveTrackLyrics(track);
      this.updateArtworkPalette(track);
      this.emitState(['track', 'lyrics', 'queue', 'engine']);

      const videoId = track.youtubeVideoId || String(track.id || '').replace(/^yt-/, '');
      await youtubeEmbedService.loadAndPlay(videoId, {
        onPlayState: (playing) => {
          this.state.isPlaying = playing;
          this.emitState(['playback-state']);
        },
        onTime: (cur, dur) => {
          this.state.currentTime = cur;
          if (dur > 0) this.state.duration = dur;
          this.state.progress = this.state.duration > 0 ? (cur / this.state.duration) * 100 : 0;
          this.emitState(['time']);
        },
        onEnded: () => this.next({ useCrossfade: false }),
        onError: (msg) => {
          this.state.errorBanner = msg;
          this.emitState(['error']);
        }
      });
      return;
    }

    youtubeEmbedService.pause();
    youtubeEmbedService.hideDock();

    if (track.source === 'apple' && this.state.musicKitAuthorized && track.appleId) {
      mpAudioEngine.pause();
      this.state.activeEngine = 'musickit';
      this.state.currentTrack = track;
      this.state.duration = track.duration || 0;
      this.state.lyrics = resolveTrackLyrics(track);
      this.updateArtworkPalette(track);
      this.emitState(['track', 'lyrics', 'queue', 'engine']);
      const ok = await musicKitService.playSong(track.appleId);
      if (ok) {
        this.state.isPlaying = true;
        this.emitState(['playback-state']);
        return;
      }
    }

    musicKitService.pause();
    this.state.activeEngine = 'audio';
    await mpAudioEngine.loadAndPlay(track, { autoplay, useCrossfade, startPosition });
  }

  getCatalogueRouter() {
    if (!this._catalogueRouter) {
      this._catalogueRouter = new CatalogueRouter({ localProvider: getMusicProvider() });
    }
    return this._catalogueRouter;
  }

  async signInAppleMusic() {
    const res = await musicKitService.authorize();
    this.state.musicKitConfigured = musicKitService.configured;
    this.state.musicKitAuthorized = musicKitService.authorized;
    if (!res.ok) {
      this.state.errorBanner = res.reason || 'Apple Music sign-in requires server MusicKit credentials.';
      this.emitState(['error', 'musickit']);
    } else {
      this.state.previewEndedPrompt = null;
      this.emitState(['musickit', 'preview-end']);
    }
    return res;
  }

  async signOutAppleMusic() {
    await musicKitService.signOut();
    this.state.musicKitAuthorized = false;
    this.emitState(['musickit']);
  }

  setProviderEnabled(name, enabled) {
    this.state.enabledProviders = {
      ...this.state.enabledProviders,
      [name]: Boolean(enabled)
    };
    this.emitState(['providers']);
  }

  dismissPreviewPrompt() {
    this.state.previewEndedPrompt = null;
    this.emitState(['preview-end']);
  }

  async resolveYouTubeLink(rawUrl) {
    const yt = new YouTubeEmbedProvider();
    const track = await yt.resolveLink(rawUrl);
    await this.playTrack(track);
    return track;
  }

  addLocalTrack({ title, artist, album = 'Local Upload', language = 'Hindi', artwork = '', audioUrl, lrc = '', licenceNote }) {
    if (!title || !artist || !audioUrl || !licenceNote) {
      throw new Error('Title, artist, audio file/URL, and licence note are required.');
    }
    const track = {
      id: `local-admin-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      artistId: `art-local-${artist.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      album: album.trim() || 'Local Upload',
      albumId: `alb-local-${Date.now()}`,
      duration: 180,
      language,
      genre: language,
      artwork,
      audioUrl,
      lrc,
      licenceNote: licenceNote.trim(),
      source: 'local',
      sourceLabel: 'Local Library',
      playbackType: 'full',
      badgeText: 'Full',
      addedAt: Date.now(),
      tags: [language.toLowerCase(), 'local']
    };
    this.allTracks = [track, ...this.allTracks];
    this.recomputeBackgrounds();
    this.emitState(['library']);
    return track;
  }

  async togglePlay() {
    if (this.state.activeEngine === 'youtube') {
      if (this.state.isPlaying) youtubeEmbedService.pause();
      else youtubeEmbedService.play();
      return;
    }
    if (this.state.activeEngine === 'musickit') {
      if (this.state.isPlaying) musicKitService.pause();
      else await musicKitService.play();
      return;
    }
    if (!this.state.currentTrack && this.allTracks.length > 0) {
      this.playTrack(this.allTracks[0], this.allTracks);
      return;
    }
    if (this.state.currentTrack && (!this.state.currentTrack.audioUrl || !mpAudioEngine.activeDeck?.src)) {
      await this.ensureTrackStream(this.state.currentTrack);
      await this.playWithAppropriateEngine(this.state.currentTrack, {
        startPosition: this.state.currentTime,
        autoplay: true
      });
      return;
    }
    mpAudioEngine.togglePlay();
  }

  async next({ useCrossfade = false } = {}) {
    const res = computeNextTransition({
      queueLength: this.state.queue.length,
      queueIndex: this.state.queueIndex,
      repeatMode: this.state.repeatMode,
      isShuffled: this.state.isShuffled,
      playedIndices: this.playedIndices
    });

    if (res.resetPlayed) {
      this.playedIndices.clear();
    }

    if (res.type === 'repeat-one' && this.state.currentTrack) {
      mpAudioEngine.seekToSeconds(0);
      mpAudioEngine.play();
      return;
    }

    if (res.type === 'play' && this.state.queue[res.index]) {
      this.state.queueIndex = res.index;
      this.state.playingNextCount = Math.max(0, this.state.playingNextCount - 1);
      this.playedIndices.add(res.index);
      const track = this.state.queue[res.index];
      await this.ensureTrackStream(track);
      this.recordPlayStats(track);
      await mpAudioEngine.loadAndPlay(track, { autoplay: true, useCrossfade });
      this.emitState(['queue', 'history']);
      return;
    }

    if (res.type === 'autoplay') {
      const existingIds = new Set(this.state.queue.map(t => t.id));
      const similar = await getMusicProvider().getSimilarTracks(this.state.currentTrack, existingIds);
      const fresh = similar.filter(t => !existingIds.has(t.id));
      if (fresh.length > 0) {
        const knownIds = new Set(this.allTracks.map(t => t.id));
        let added = false;
        for (const item of fresh) {
          if (!knownIds.has(item.id)) {
            this.allTracks.push(item);
            knownIds.add(item.id);
            added = true;
          }
        }
        if (added) this.recomputeBackgrounds();

        this.state.queue = [...this.state.queue, ...fresh];
        this.state.queueIndex += 1;
        this.playedIndices.add(this.state.queueIndex);
        const track = this.state.queue[this.state.queueIndex];
        await this.ensureTrackStream(track);
        this.recordPlayStats(track);
        await mpAudioEngine.loadAndPlay(track, { autoplay: true, useCrossfade });
        this.emitState(['queue', 'history']);
        return;
      }
      mpAudioEngine.pause();
    }
  }

  async prev() {
    const res = computePrevTransition({
      queueLength: this.state.queue.length,
      queueIndex: this.state.queueIndex,
      currentTime: mpAudioEngine.getCurrentTime(),
      repeatMode: this.state.repeatMode
    });

    if (res.type === 'restart') {
      mpAudioEngine.seekToSeconds(0);
      return;
    }

    if (res.type === 'play' && this.state.queue[res.index]) {
      this.state.queueIndex = res.index;
      const track = this.state.queue[res.index];
      await this.ensureTrackStream(track);
      this.recordPlayStats(track);
      await mpAudioEngine.loadAndPlay(track, { autoplay: true });
      this.emitState(['queue', 'history']);
    }
  }

  seekPercent(percent) {
    const clamped = Math.max(0, Math.min(1, Number(percent) || 0));
    const dur = mpAudioEngine.getDuration();
    mpAudioEngine.seekToSeconds(dur * clamped);
  }

  seekToSeconds(sec) {
    if (this.state.activeEngine === 'youtube') {
      youtubeEmbedService.seekTo(sec);
      return;
    }
    if (this.state.activeEngine === 'musickit') {
      musicKitService.seekTo(sec);
      return;
    }
    mpAudioEngine.seekToSeconds(sec);
  }

  seekBy(delta) {
    mpAudioEngine.seekBy(delta);
  }

  setVolume(val) {
    mpAudioEngine.setVolume(val);
  }

  toggleMute() {
    mpAudioEngine.toggleMute();
  }

  toggleShuffle() {
    this.state.isShuffled = !this.state.isShuffled;
    this.playedIndices = new Set(this.state.queueIndex >= 0 ? [this.state.queueIndex] : []);
    this.persistPlaybackSnapshot();
    this.emitState(['shuffle']);
    return this.state.isShuffled;
  }

  toggleRepeat() {
    const order = [REPEAT_MODES.OFF, REPEAT_MODES.ALL, REPEAT_MODES.ONE];
    const nextIdx = (order.indexOf(this.state.repeatMode) + 1) % order.length;
    this.state.repeatMode = order[nextIdx];
    this.persistPlaybackSnapshot();
    this.emitState(['repeat']);
    return this.state.repeatMode;
  }

  playNext(track) {
    if (!track) return;
    const filtered = this.state.queue.filter(t => t.id !== track.id);
    const insertIdx = Math.max(0, this.state.queueIndex + 1);
    filtered.splice(insertIdx, 0, track);
    this.state.queue = filtered;
    this.state.playingNextCount += 1;
    this.persistPlaybackSnapshot();
    this.preloadNextTrack();
    this.emitState(['queue']);
  }

  playLast(track) {
    if (!track) return;
    if (this.state.queue.some(t => t.id === track.id)) return;
    this.state.queue = [...this.state.queue, track];
    this.persistPlaybackSnapshot();
    this.preloadNextTrack();
    this.emitState(['queue']);
  }

  reorderQueue(fromIdx, toIdx) {
    if (fromIdx === this.state.queueIndex || toIdx === this.state.queueIndex) return;
    const currentId = this.state.currentTrack?.id;
    this.state.queue = reorderArray(this.state.queue, fromIdx, toIdx);
    if (currentId) {
      this.state.queueIndex = this.state.queue.findIndex(t => t.id === currentId);
    }
    this.persistPlaybackSnapshot();
    this.preloadNextTrack();
    this.emitState(['queue']);
  }

  removeFromQueue(index) {
    if (index < 0 || index >= this.state.queue.length || index === this.state.queueIndex) return;
    const nextQ = [...this.state.queue];
    nextQ.splice(index, 1);
    if (index < this.state.queueIndex) this.state.queueIndex -= 1;
    this.state.queue = nextQ;
    this.persistPlaybackSnapshot();
    this.emitState(['queue']);
  }

  clearUpNext() {
    const cur = this.state.currentTrack;
    this.state.queue = cur ? [cur] : [];
    this.state.queueIndex = cur ? 0 : -1;
    this.state.playingNextCount = 0;
    this.persistPlaybackSnapshot();
    this.emitState(['queue']);
  }

  // Favourites
  isFavourite(trackId) {
    return this.state.favourites.includes(trackId);
  }

  toggleFavourite(trackId) {
    if (!trackId) return false;
    const exists = this.state.favourites.includes(trackId);
    this.state.favourites = exists
      ? this.state.favourites.filter(id => id !== trackId)
      : [trackId, ...this.state.favourites];
    playerPersistence.saveFavourites(this.state.favourites);
    this.emitState(['favourites']);
    return !exists;
  }

  // Playlists CRUD
  createPlaylist(title, description = '', trackIds = []) {
    const now = Date.now();
    const pl = {
      id: `pl-${now}`,
      title: String(title || 'New Playlist').trim(),
      description: String(description || '').trim(),
      trackIds: [...new Set(trackIds)],
      createdAt: now,
      updatedAt: now
    };
    this.state.playlists = [pl, ...this.state.playlists];
    playerPersistence.savePlaylists(this.state.playlists);
    this.emitState(['playlists']);
    return pl;
  }

  renamePlaylist(playlistId, title, description) {
    this.state.playlists = this.state.playlists.map(pl =>
      pl.id === playlistId
        ? { ...pl, title: String(title || pl.title).trim(), description: description ?? pl.description, updatedAt: Date.now() }
        : pl
    );
    playerPersistence.savePlaylists(this.state.playlists);
    this.emitState(['playlists']);
  }

  duplicatePlaylist(playlistId) {
    const src = this.state.playlists.find(p => p.id === playlistId);
    if (!src) return null;
    return this.createPlaylist(`${src.title} Copy`, src.description, src.trackIds);
  }

  deletePlaylist(playlistId) {
    this.state.playlists = this.state.playlists.filter(p => p.id !== playlistId);
    playerPersistence.savePlaylists(this.state.playlists);
    if (this.state.route === 'playlist' && this.state.routeParam === playlistId) {
      this.navigate('library');
    }
    this.emitState(['playlists']);
  }

  addTrackToPlaylist(playlistId, trackId) {
    this.state.playlists = this.state.playlists.map(pl => {
      if (pl.id !== playlistId || pl.trackIds.includes(trackId)) return pl;
      return { ...pl, trackIds: [...pl.trackIds, trackId], updatedAt: Date.now() };
    });
    playerPersistence.savePlaylists(this.state.playlists);
    this.emitState(['playlists']);
  }

  removeTrackFromPlaylist(playlistId, trackId) {
    this.state.playlists = this.state.playlists.map(pl => {
      if (pl.id !== playlistId) return pl;
      return { ...pl, trackIds: pl.trackIds.filter(id => id !== trackId), updatedAt: Date.now() };
    });
    playerPersistence.savePlaylists(this.state.playlists);
    this.emitState(['playlists']);
  }

  reorderPlaylistTracks(playlistId, fromIdx, toIdx) {
    this.state.playlists = this.state.playlists.map(pl => {
      if (pl.id !== playlistId) return pl;
      return { ...pl, trackIds: reorderArray(pl.trackIds, fromIdx, toIdx), updatedAt: Date.now() };
    });
    playerPersistence.savePlaylists(this.state.playlists);
    this.emitState(['playlists']);
  }

  getPlaylistTracks(playlist) {
    const map = new Map(this.allTracks.map(t => [t.id, t]));
    return (playlist?.trackIds || []).map(id => map.get(id)).filter(Boolean);
  }

  getSmartPlaylist(smartId) {
    if (smartId === 'smart-recent') {
      return {
        id: 'smart-recent',
        title: 'Recently Added',
        description: 'Latest additions sorted by date added.',
        isSmart: true,
        tracks: [...this.allTracks].sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)).slice(0, 10)
      };
    }
    return {
      id: 'smart-most-played',
      title: 'Most Played',
      description: 'Your most replayed tracks.',
      isSmart: true,
      tracks: [...this.allTracks].sort((a, b) => (this.state.playCounts[b.id] || 0) - (this.state.playCounts[a.id] || 0)).slice(0, 10)
    };
  }

  // Offline Download
  isDownloaded(trackId) {
    return this.state.downloadedIds.includes(trackId);
  }

  async downloadTrack(track) {
    if (!track) return false;
    this.state.downloadProgress = { ...this.state.downloadProgress, [track.id]: 15 };
    this.emitState(['downloads']);
    const ok = await offlineCache.downloadTrack(track, (pct) => {
      this.state.downloadProgress = { ...this.state.downloadProgress, [track.id]: pct };
      this.emitState(['downloads']);
    });
    const nextProgress = { ...this.state.downloadProgress };
    delete nextProgress[track.id];
    this.state.downloadProgress = nextProgress;
    if (ok && !this.state.downloadedIds.includes(track.id)) {
      this.state.downloadedIds = [...this.state.downloadedIds, track.id];
      playerPersistence.saveDownloadedIds(this.state.downloadedIds);
    }
    this.emitState(['downloads']);
    return ok;
  }

  async removeDownload(track) {
    if (!track) return;
    await offlineCache.removeTrack(track);
    this.state.downloadedIds = this.state.downloadedIds.filter(id => id !== track.id);
    playerPersistence.saveDownloadedIds(this.state.downloadedIds);
    this.emitState(['downloads']);
  }

  addRecentSearch(query) {
    const clean = String(query || '').trim();
    if (!clean) return;
    this.state.recentSearches = [clean, ...this.state.recentSearches.filter(q => q.toLowerCase() !== clean.toLowerCase())].slice(0, 10);
    playerPersistence.saveRecentSearches(this.state.recentSearches);
    this.emitState(['searches']);
  }

  clearRecentSearches() {
    this.state.recentSearches = [];
    playerPersistence.saveRecentSearches([]);
    this.emitState(['searches']);
  }

  updateSettings(partial) {
    const next = { ...this.state.settings, ...partial };
    if (partial.eqPreset && EQ_PRESETS[partial.eqPreset] && !partial.eqBands) {
      next.eqBands = [...EQ_PRESETS[partial.eqPreset]];
    }
    this.state.settings = next;
    playerPersistence.saveSettings(next);

    if ('crossfadeSeconds' in partial) mpAudioEngine.setCrossfade(next.crossfadeSeconds);
    if ('normalisation' in partial) mpAudioEngine.setNormalisation(next.normalisation);
    if ('eqBands' in partial || 'eqPreset' in partial) mpAudioEngine.setEqBands(next.eqBands);
    if ('playbackRate' in partial) mpAudioEngine.setPlaybackRate(next.playbackRate);

    this.emitState(['settings']);
  }

  async clearCacheAndHistory() {
    playerPersistence.clearAllCacheAndHistory();
    await offlineCache.clearAll();
    this.state.history = [];
    this.state.playCounts = {};
    this.state.recentSearches = [];
    this.state.downloadedIds = [];
    this.emitState(['history', 'searches', 'downloads']);
  }

  async warmCoverColors(tracks) {
    const subset = (tracks || []).slice(0, 12);
    const updated = { ...this.state.coverColors };
    let changed = false;
    await Promise.allSettled(
      subset.map(async (t) => {
        const col = await getTrackCoverColor(t);
        if (col && updated[t.id] !== col) {
          updated[t.id] = col;
          changed = true;
        }
      })
    );
    if (changed) {
      this.state.coverColors = updated;
      this.recomputeBackgrounds();
      this.emitState(['backgrounds']);
    }
  }

  recomputeBackgrounds() {
    const queueIds = new Set(this.state.queue.map(t => t.id));
    const orderedTracks = [
      ...this.state.queue,
      ...this.allTracks.filter(t => !queueIds.has(t.id))
    ];
    const { assignments } = assignBackgrounds(
      orderedTracks,
      this.state.backgroundPhotos,
      this.state.bgSeed,
      {
        lockedPairings: this.state.lockedBackgrounds,
        pureRandom: !this.state.settings.backgrounds?.matchTheme,
        coverColors: this.state.coverColors
      }
    );
    this.state.backgroundAssignments = assignments;
  }

  getBackgroundAssignment(trackId) {
    if (!trackId) return null;
    return this.state.backgroundAssignments.get(trackId) || null;
  }

  reshuffleBackgrounds() {
    this.state.bgSeed = Math.floor(Math.random() * 900000000) + 100000;
    playerPersistence.saveBackgroundState(this.state.bgSeed, this.state.lockedBackgrounds);
    this.recomputeBackgrounds();
    this.emitState(['backgrounds']);
  }

  lockBackground(trackId, photoId) {
    if (!trackId || !photoId) return;
    this.state.lockedBackgrounds = { ...this.state.lockedBackgrounds, [trackId]: photoId };
    playerPersistence.saveBackgroundState(this.state.bgSeed, this.state.lockedBackgrounds);
    this.recomputeBackgrounds();
    this.emitState(['backgrounds']);
  }

  unlockBackground(trackId) {
    if (!trackId) return;
    const next = { ...this.state.lockedBackgrounds };
    delete next[trackId];
    this.state.lockedBackgrounds = next;
    playerPersistence.saveBackgroundState(this.state.bgSeed, this.state.lockedBackgrounds);
    this.recomputeBackgrounds();
    this.emitState(['backgrounds']);
  }

  resetBackgroundPairings() {
    this.state.lockedBackgrounds = {};
    this.state.bgSeed = 202612;
    playerPersistence.saveBackgroundState(this.state.bgSeed, this.state.lockedBackgrounds);
    this.recomputeBackgrounds();
    this.emitState(['backgrounds']);
  }

  updateBackgroundSettings(partial) {
    const prev = this.state.settings.backgrounds || {};
    const nextBg = { ...prev, ...partial };
    this.updateSettings({ backgrounds: nextBg });
    if ('matchTheme' in partial) {
      this.recomputeBackgrounds();
    }
    this.emitState(['backgrounds', 'settings']);
  }

  cacheNextBackgroundOffline() {
    const nextIdx = this.state.queueIndex + 1;
    const nextTrack = this.state.queue[nextIdx];
    const nextAssignment = nextTrack ? this.getBackgroundAssignment(nextTrack.id) : null;
    if (nextAssignment?.photo && typeof window !== 'undefined') {
      const url = getPhotoVariantUrl(nextAssignment.photo, window.innerWidth, window.devicePixelRatio);
      offlineCache.cacheBackgroundVariant(url);
    }
  }

  setSleepTimer(val) {
    mpAudioEngine.setSleepTimer(val);
  }

  openNowPlaying(tab = 'artwork') {
    this.state.isNowPlayingOpen = true;
    this.state.nowPlayingTab = tab;
    this.emitState(['now-playing']);
  }

  closeNowPlaying() {
    this.state.isNowPlayingOpen = false;
    this.emitState(['now-playing']);
  }

  toggleSidePanel(tab = null) {
    if (tab && this.state.isSidePanelOpen && this.state.sidePanelTab === tab) {
      this.state.isSidePanelOpen = false;
    } else {
      this.state.isSidePanelOpen = tab ? true : !this.state.isSidePanelOpen;
      if (tab) this.state.sidePanelTab = tab;
    }
    this.emitState(['side-panel']);
  }

  toggleSidebarCollapsed() {
    this.state.sidebarCollapsed = !this.state.sidebarCollapsed;
    this.emitState(['sidebar']);
  }

  setSidebarWidth(width) {
    this.state.sidebarWidth = Math.max(200, Math.min(340, Number(width) || 248));
    this.emitState(['sidebar']);
  }

  dismissError() {
    this.state.errorBanner = null;
    this.emitState(['error']);
  }
}

export const playerStore = new MusicPlayerStore();
