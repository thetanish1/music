const OFFLINE_CACHE_NAME = 'mp-offline-tracks-v1';

class OfflineCacheService {
  constructor() {
    this.swRegistered = false;
  }

  async ensureServiceWorker() {
    if (this.swRegistered || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return false;
    }
    try {
      const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
      const swUrl = base === './' || base === '/'
        ? '/music-player/music-player-sw.js'
        : `${base.replace(/\/$/, '')}/music-player/music-player-sw.js`;
      await navigator.serviceWorker.register(swUrl);
      this.swRegistered = true;
      return true;
    } catch {
      return false;
    }
  }

  async downloadTrack(track, onProgress = null) {
    if (!track || typeof caches === 'undefined') return false;
    await this.ensureServiceWorker();
    const cache = await caches.open(OFFLINE_CACHE_NAME);

    const urls = [track.audioUrl, track.artwork].filter(Boolean);
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      try {
        const res = await fetch(url);
        if (res.ok) {
          await cache.put(url, res.clone());
        }
      } catch (e) {
        console.warn('Offline cache error:', url, e.message);
        return false;
      }
      if (typeof onProgress === 'function') {
        onProgress(Math.round(((i + 1) / urls.length) * 100));
      }
    }
    return true;
  }

  async removeTrack(track) {
    if (!track || typeof caches === 'undefined') return;
    try {
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      if (track.audioUrl) await cache.delete(track.audioUrl);
    } catch {
      // Ignore cache delete failure
    }
  }

  async cacheBackgroundVariant(url, maxBgEntries = 16) {
    if (!url || typeof caches === 'undefined') return false;
    try {
      await this.ensureServiceWorker();
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      const existing = await cache.match(url);
      if (existing) return true;

      const res = await fetch(url);
      if (!res.ok) return false;
      await cache.put(url, res.clone());

      // Cap stored background variants cleanly
      const allReq = await cache.keys();
      const bgKeys = allReq.filter(r => r.url.includes('/music-player/backgrounds/'));
      while (bgKeys.length > maxBgEntries) {
        const oldest = bgKeys.shift();
        await cache.delete(oldest);
      }
      return true;
    } catch {
      return false;
    }
  }

  async clearAll() {
    if (typeof caches === 'undefined') return;
    try {
      await caches.delete(OFFLINE_CACHE_NAME);
    } catch {
      // Ignore
    }
  }

  async getStorageStats() {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const { usage = 0, quota = 0 } = await navigator.storage.estimate();
        return {
          usageMB: Number((usage / (1024 * 1024)).toFixed(2)),
          quotaMB: Number((quota / (1024 * 1024)).toFixed(0))
        };
      } catch {
        // Fallback below
      }
    }
    return { usageMB: 0, quotaMB: 0 };
  }
}

export const offlineCache = new OfflineCacheService();
