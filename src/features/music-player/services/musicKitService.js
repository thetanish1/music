class MusicKitService {
  constructor() {
    this.configured = false;
    this.authorized = false;
    this.instance = null;
    this.scriptLoaded = false;
  }

  async init() {
    if (this.instance) return { configured: this.configured, authorized: this.authorized };
    try {
      const res = await fetch('/api/catalogue/apple/token');
      if (!res.ok) return { configured: false, authorized: false };
      const data = await res.json();
      if (!data.configured || !data.developerToken) {
        this.configured = false;
        return { configured: false, authorized: false };
      }

      await this.loadScript();
      if (!window.MusicKit) return { configured: false, authorized: false };

      this.instance = await window.MusicKit.configure({
        developerToken: data.developerToken,
        app: { name: 'Aura Music', build: '1.0.0' }
      });
      this.configured = true;
      this.authorized = Boolean(this.instance.isAuthorized);
      return { configured: true, authorized: this.authorized };
    } catch {
      return { configured: false, authorized: false };
    }
  }

  loadScript() {
    if (this.scriptLoaded || window.MusicKit) {
      this.scriptLoaded = true;
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
      s.async = true;
      s.onload = () => {
        this.scriptLoaded = true;
        resolve();
      };
      s.onerror = () => reject(new Error('Failed to load MusicKit JS'));
      document.head.appendChild(s);
    });
  }

  async authorize() {
    const state = await this.init();
    if (!state.configured || !this.instance) {
      return { ok: false, reason: 'Apple MusicKit Developer Token is not configured on the server.' };
    }
    try {
      await this.instance.authorize();
      this.authorized = Boolean(this.instance.isAuthorized);
      return { ok: this.authorized };
    } catch (err) {
      return { ok: false, reason: err?.message || 'Apple Music sign-in cancelled.' };
    }
  }

  async signOut() {
    if (this.instance && typeof this.instance.unauthorize === 'function') {
      await this.instance.unauthorize();
    }
    this.authorized = false;
  }

  async playSong(appleId) {
    if (!this.instance || !this.authorized) return false;
    await this.instance.setQueue({ song: String(appleId) });
    await this.instance.play();
    return true;
  }

  async play() {
    if (this.instance && this.authorized) await this.instance.play();
  }

  pause() {
    if (this.instance) this.instance.pause();
  }

  async seekTo(sec) {
    if (this.instance && typeof this.instance.seekToTime === 'function') {
      await this.instance.seekToTime(sec);
    }
  }
}

export const musicKitService = new MusicKitService();
