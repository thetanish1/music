import { PLAYER_BRAND } from '../constants/branding.js';

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export const EQ_PRESETS = {
  flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bass: [7, 6, 5, 3, 1, 0, 0, 1, 2, 2],
  vocal: [-2, -1, 0, 2, 4, 5, 4, 3, 1, 0],
  electronic: [5, 4, 2, 0, -1, 1, 2, 4, 5, 6],
  acoustic: [3, 2, 1, 1, 2, 1, 2, 3, 3, 2],
  latenight: [4, 3, 1, 0, 0, 1, 2, 1, -1, -2]
};

export const DEFAULT_SETTINGS = {
  theme: 'system', // 'system' | 'light' | 'dark'
  accentMode: 'artwork', // 'artwork' | 'brand'
  crossfadeSeconds: 0,
  normalisation: true,
  eqPreset: 'flat',
  eqBands: [...EQ_PRESETS.flat],
  playbackRate: 1.0,
  quality: 'lossless', // 'high' | 'lossless' | 'data-saver'
  language: PLAYER_BRAND.defaultLanguage,
  reduceMotion: false,
  visualizerEnabled: true,
  backgrounds: {
    enabled: true,
    showInMainView: false,
    matchTheme: true,
    musicReactive: false,
    kenBurns: true,
    staticBackground: false,
    intensity: 85,
    blur: 4
  }
};

/**
 * Storage adapter keeping persisted playback, playlists, favourites, and history
 * scoped cleanly (supports optional authUserId without altering auth modules).
 */
export class PlayerPersistence {
  constructor(storage = null, prefix = PLAYER_BRAND.storagePrefix) {
    this.storage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    this.prefix = prefix;
    this.userId = 'local';
  }

  setUserScope(userId) {
    this.userId = userId || 'local';
  }

  getKey(name) {
    return `${this.prefix}:${this.userId}:${name}`;
  }

  read(name, fallback) {
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(this.getKey(name));
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  write(name, value) {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.getKey(name), JSON.stringify(value));
    } catch (e) {
      console.warn('Player persistence write warning:', e.message);
    }
  }

  loadAll() {
    const savedSettings = this.read('settings', {});
    return {
      settings: {
        ...DEFAULT_SETTINGS,
        ...savedSettings,
        backgrounds: {
          ...DEFAULT_SETTINGS.backgrounds,
          ...(savedSettings?.backgrounds || {})
        },
        eqBands: Array.isArray(savedSettings?.eqBands) && savedSettings.eqBands.length === 10
          ? savedSettings.eqBands
          : [...DEFAULT_SETTINGS.eqBands]
      },
      bgSeed: this.read('bgSeed', 202612),
      lockedBackgrounds: this.read('lockedBackgrounds', {}),
      playback: this.read('playback', {
        currentTrackId: null,
        position: 0,
        queueIds: [],
        queueIndex: -1,
        manualQueueIds: [],
        volume: 0.85,
        muted: false,
        shuffle: false,
        repeat: 'off'
      }),
      favourites: this.read('favourites', []),
      playlists: this.read('playlists', null),
      history: this.read('history', []),
      playCounts: this.read('playCounts', {}),
      recentSearches: this.read('recentSearches', []),
      downloadedIds: this.read('downloadedIds', [])
    };
  }

  saveSettings(settings) {
    this.write('settings', settings);
  }

  savePlayback(playback) {
    this.write('playback', playback);
  }

  saveFavourites(favourites) {
    this.write('favourites', favourites);
  }

  savePlaylists(playlists) {
    this.write('playlists', playlists);
  }

  saveHistory(history) {
    this.write('history', history.slice(0, 60));
  }

  savePlayCounts(counts) {
    this.write('playCounts', counts);
  }

  saveRecentSearches(searches) {
    this.write('recentSearches', searches.slice(0, 12));
  }

  saveDownloadedIds(ids) {
    this.write('downloadedIds', ids);
  }

  saveBackgroundState(bgSeed, lockedBackgrounds) {
    this.write('bgSeed', bgSeed);
    this.write('lockedBackgrounds', lockedBackgrounds || {});
  }

  clearAllCacheAndHistory() {
    if (!this.storage) return;
    const keys = ['playback', 'history', 'playCounts', 'recentSearches', 'downloadedIds'];
    for (const k of keys) {
      try {
        this.storage.removeItem(this.getKey(k));
      } catch {
        // Ignore storage errors
      }
    }
  }
}

export const playerPersistence = new PlayerPersistence();
