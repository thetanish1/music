// Persistent Storage Service for Liked Songs, Playlists, and App Settings

const STORAGE_KEYS = {
  LIKED: 'aura_liked_songs_v1',
  PLAYLISTS: 'aura_playlists_v1',
  HISTORY: 'aura_history_v1',
  SETTINGS: 'aura_settings_v1',
  ACTIVE_THEME: 'aura_theme_v1'
};

const DEFAULT_PLAYLISTS = [
  {
    id: 'pl-bollywood-romance',
    title: 'Dil Se Bollywood',
    description: 'Arijit Singh, Mohit Chauhan aur dil ko chhoo lene wale gaane.',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/23/ee/bb23eeed-0c35-4f1d-2b11-485622777ae4/8902894353007_cover.jpg/600x600bb.jpg',
    createdAt: Date.now(),
    tracks: []
  },
  {
    id: 'pl-hindi-lofi',
    title: 'Midnight Hindi Lofi',
    description: 'Acoustic Bollywood, slow & reverbed peaceful Hindi beats.',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/62/d6/74/62d67432-0670-631f-db6a-d4bac3adae4b/8902894353328_cover.jpg/600x600bb.jpg',
    createdAt: Date.now(),
    tracks: []
  },
  {
    id: 'pl-90s-nostalgia',
    title: '90s Evergreen Bollywood',
    description: 'Kumar Sanu, Udit Narayan, Alka Yagnik aur sunehre daur ke nagme.',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music62/v4/46/58/97/465897ed-fe10-e218-4cac-02c69ca36ad0/191773207717.jpg/600x600bb.jpg',
    createdAt: Date.now(),
    tracks: []
  }
];

const BROKEN_COVERS = new Set([
  'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/4b/81/fc/4b81fcb4-e409-cf36-7c65-4fa799ca906e/8902894361545.jpg/600x600bb.jpg',
  'https://is1-ssl.mzstatic.com/image/thumb/Music/v4/c4/88/3b/c4883b2e-07a8-348d-ce7f-f14d8c728fe0/8902894350327.jpg/600x600bb.jpg',
  'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/ee/18/d5/ee18d530-5895-c266-4171-ec57e3f8bebb/886444857416.jpg/600x600bb.jpg'
]);

function sanitizeStoredTrack(track) {
  if (!track || typeof track !== 'object') return track;
  const cleaned = { ...track };
  delete cleaned.fallbackStreamUrl;
  if (typeof cleaned.streamUrl === 'string' && /AudioPreview|itunes\.apple\.com\/.*preview/i.test(cleaned.streamUrl)) {
    delete cleaned.streamUrl;
    if (cleaned.source === 'apple') {
      cleaned.source = cleaned.youtubeId ? 'youtube' : 'saavn';
    }
  }
  return cleaned;
}

export const storage = {
  // Liked Songs
  getLikedSongs() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LIKED);
      const parsed = data ? JSON.parse(data) : [];
      return Array.isArray(parsed) ? parsed.map(sanitizeStoredTrack) : [];
    } catch (e) {
      console.warn('Storage read failed', e);
      return [];
    }
  },

  isLiked(trackId) {
    const list = this.getLikedSongs();
    return list.some(t => t.id === trackId);
  },

  toggleLike(track) {
    let list = this.getLikedSongs();
    const exists = list.some(t => t.id === track.id);
    if (exists) {
      list = list.filter(t => t.id !== track.id);
    } else {
      list.unshift({
        ...track,
        likedAt: Date.now()
      });
    }
    localStorage.setItem(STORAGE_KEYS.LIKED, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('aura:liked-changed', { detail: { list, track, isLiked: !exists } }));
    return !exists;
  },

  // Playlists
  getPlaylists() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PLAYLISTS);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(DEFAULT_PLAYLISTS));
        return DEFAULT_PLAYLISTS;
      }
      const parsed = JSON.parse(data);
      let healed = false;
      const fixed = parsed.map((pl, idx) => {
        const needsCoverFix = !pl.cover || BROKEN_COVERS.has(pl.cover);
        if (needsCoverFix) healed = true;
        return {
          ...pl,
          ...(needsCoverFix ? { cover: DEFAULT_PLAYLISTS[idx % DEFAULT_PLAYLISTS.length].cover } : {}),
          tracks: Array.isArray(pl.tracks) ? pl.tracks.map(sanitizeStoredTrack) : []
        };
      });
      if (healed) {
        localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(fixed));
      }
      return fixed;
    } catch (e) {
      return DEFAULT_PLAYLISTS;
    }
  },

  savePlaylists(playlists) {
    localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
    window.dispatchEvent(new CustomEvent('aura:playlists-changed', { detail: { playlists } }));
  },

  createPlaylist(title, description = '', cover = '') {
    const playlists = this.getPlaylists();
    const newPl = {
      id: 'pl-' + Date.now(),
      title: title || 'New Playlist',
      description: description || 'Created in Aura Spatial',
      cover: cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&q=80',
      createdAt: Date.now(),
      tracks: []
    };
    playlists.push(newPl);
    this.savePlaylists(playlists);
    return newPl;
  },

  addTrackToPlaylist(playlistId, track) {
    const playlists = this.getPlaylists();
    const target = playlists.find(p => p.id === playlistId);
    if (target) {
      if (!target.tracks.some(t => t.id === track.id)) {
        target.tracks.push(track);
        this.savePlaylists(playlists);
        return true;
      }
    }
    return false;
  },

  removeTrackFromPlaylist(playlistId, trackId) {
    const playlists = this.getPlaylists();
    const target = playlists.find(p => p.id === playlistId);
    if (target) {
      target.tracks = target.tracks.filter(t => t.id !== trackId);
      this.savePlaylists(playlists);
      return true;
    }
    return false;
  },

  deletePlaylist(playlistId) {
    let playlists = this.getPlaylists();
    playlists = playlists.filter(p => p.id !== playlistId);
    this.savePlaylists(playlists);
  },

  // History
  getHistory() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
      const parsed = data ? JSON.parse(data) : [];
      return Array.isArray(parsed) ? parsed.map(sanitizeStoredTrack) : [];
    } catch (e) {
      return [];
    }
  },

  addToHistory(track) {
    let list = this.getHistory();
    list = list.filter(t => t.id !== track.id);
    list.unshift({ ...sanitizeStoredTrack(track), playedAt: Date.now() });
    if (list.length > 50) list = list.slice(0, 50);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list));
  },

  // Settings & Themes
  getTheme() {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_THEME) || 'theme-nebula';
  },

  setTheme(themeName) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_THEME, themeName);
    document.body.className = `spatial-root ${themeName}`;
    window.dispatchEvent(new CustomEvent('aura:theme-changed', { detail: { theme: themeName } }));
  }
};
