import { MusicProvider } from './MusicProvider.js';

export class YouTubeEmbedProvider extends MusicProvider {
  constructor({ fetchImpl = null } = {}) {
    super();
    this.fetchImpl = fetchImpl;
  }

  get name() {
    return 'YouTubeEmbedProvider';
  }

  _fetch(url) {
    const fn = this.fetchImpl || globalThis.fetch.bind(globalThis);
    return fn(url);
  }

  mapSearchItem(item) {
    const videoId = item.id?.videoId || item.videoId || '';
    const snippet = item.snippet || {};
    const thumb = snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    return {
      id: `yt-${videoId}`,
      youtubeVideoId: videoId,
      title: snippet.title || item.title || 'YouTube Video',
      artist: snippet.channelTitle || item.artist || 'YouTube Creator',
      artistId: `art-yt-${snippet.channelId || 'creator'}`,
      album: 'YouTube Official Embed',
      albumId: `alb-yt-${videoId}`,
      duration: 240,
      genre: 'Bollywood',
      language: 'Hindi',
      year: snippet.publishedAt ? String(snippet.publishedAt).slice(0, 4) : '',
      artwork: thumb,
      audioUrl: '',
      externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      source: 'youtube',
      sourceLabel: 'YouTube',
      playbackType: 'youtube',
      badgeText: 'Watch on YouTube',
      licenceNote: 'Played via official visible YouTube IFrame Player API (>=200x200). No audio extraction or background play.',
      tags: ['youtube', 'hindi']
    };
  }

  async resolveLink(rawUrl) {
    const res = await this._fetch(`/api/catalogue/youtube/resolve?url=${encodeURIComponent(rawUrl)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Could not resolve YouTube link (${res.status})`);
    return {
      id: `yt-${data.videoId}`,
      youtubeVideoId: data.videoId,
      title: data.title,
      artist: data.artist,
      artistId: `art-yt-${data.videoId}`,
      album: 'YouTube Official Embed',
      albumId: `alb-yt-${data.videoId}`,
      duration: 240,
      genre: 'YouTube',
      language: 'Hindi',
      artwork: data.artwork,
      audioUrl: '',
      externalUrl: data.externalUrl,
      source: 'youtube',
      sourceLabel: 'YouTube',
      playbackType: 'youtube',
      badgeText: 'Watch on YouTube',
      licenceNote: 'Played via official visible YouTube IFrame Player API (>=200x200).',
      tags: ['youtube']
    };
  }

  async search(query, { limit = 6 } = {}) {
    const q = String(query || '').trim();
    if (!q) return { tracks: [], artists: [], albums: [] };
    const res = await this._fetch(`/api/catalogue/youtube/search?q=${encodeURIComponent(q)}&limit=${limit}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `YouTube search failed (${res.status})`);
    }
    const data = await res.json();
    const tracks = (data.items || [])
      .filter(i => i.id?.videoId || i.videoId)
      .map(i => this.mapSearchItem(i));
    return { tracks, artists: [], albums: [] };
  }

  async getAllTracks() { return []; }
  async getHome() { return { madeForYou: [], topPicks: [], newReleases: [] }; }
  async browse() { return { genres: [], newReleases: [], charts: [], albums: [] }; }
}
