// Music Engine: Multi-Source Search (Audius Free Streaming + iTunes Global Catalog + YouTube URL/ID Streamer)
import { CURATED_TRACKS } from './curatedTracks.js';

class MusicEngine {
  constructor() {
    this.cache = new Map();
  }

  // Parse YouTube URL or ID
  parseYouTubeInput(input) {
    if (!input) return null;
    input = input.trim();
    
    // Direct 11-char ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
      return input;
    }
    
    // Standard URL: youtube.com/watch?v=ID
    const vMatch = input.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (vMatch) return vMatch[1];
    
    // Short URL: youtu.be/ID
    const shortMatch = input.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return shortMatch[1];

    // Embed URL: youtube.com/embed/ID
    const embedMatch = input.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];

    return null;
  }

  // Search across platforms
  async search(query, engine = 'all') {
    if (!query || !query.trim()) {
      return CURATED_TRACKS;
    }
    query = query.trim();

    // Check if user entered a direct YouTube URL or ID
    const ytId = this.parseYouTubeInput(query);
    if (ytId) {
      return [{
        id: `yt-${ytId}`,
        title: `YouTube Stream (${ytId})`,
        artist: 'YouTube Audio',
        album: 'Spatial YouTube Player',
        duration: 240,
        genre: 'Online Stream',
        artwork: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        youtubeId: ytId,
        source: 'youtube',
        accentColor: '#ef4444'
      }];
    }

    // Check if user entered a direct audio URL (e.g. MP3, M4A, OGG, WAV)
    if (/^https?:\/\/\S+/i.test(query)) {
      return [{
        id: `direct-${btoa(query).slice(0, 16)}`,
        title: query.split('/').pop()?.split('?')[0] || 'Direct Audio Stream',
        artist: 'Direct Stream',
        album: 'Custom URL',
        duration: 210,
        genre: 'Online Stream',
        artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80',
        streamUrl: query,
        source: 'audius',
        accentColor: '#06b6d4'
      }];
    }

    const cacheKey = `${engine}:${query.toLowerCase()}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const results = [];

    // Local matches from curated list
    const lowerQuery = query.toLowerCase();
    const localMatches = CURATED_TRACKS.filter(t => 
      t.title.toLowerCase().includes(lowerQuery) || 
      t.artist.toLowerCase().includes(lowerQuery) ||
      (t.genre && t.genre.toLowerCase().includes(lowerQuery))
    );
    results.push(...localMatches);

    // Fetch in parallel
    const promises = [];

    if (engine === 'all' || engine === 'audius') {
      promises.push(this.searchAudius(query));
    }

    if (engine === 'all' || engine === 'itunes') {
      promises.push(this.searchITunes(query));
    }

    const fetched = await Promise.allSettled(promises);
    fetched.forEach(res => {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        results.push(...res.value);
      }
    });

    // Deduplicate by ID
    const seen = new Set();
    const unique = [];
    for (const track of results) {
      if (!seen.has(track.id)) {
        seen.add(track.id);
        unique.push(track);
      }
    }

    this.cache.set(cacheKey, unique);
    return unique;
  }

  // Audius Free Streaming API
  async searchAudius(query) {
    try {
      const url = `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=SPATIAL_AUDIO`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const data = await res.json();
      if (!data?.data) return [];

      return data.data.slice(0, 15).map(item => ({
        id: `audius-${item.id}`,
        title: item.title,
        artist: item.user?.name || 'Audius Artist',
        album: item.genre || 'Electronic',
        duration: item.duration || 180,
        genre: item.genre || 'Free Stream',
        artwork: item.artwork?.['480x480'] || item.artwork?.['150x150'] || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&q=80',
        streamUrl: `https://discoveryprovider.audius.co/v1/tracks/${item.id}/stream?app_name=SPATIAL_AUDIO`,
        source: 'audius',
        accentColor: '#8b5cf6'
      }));
    } catch (e) {
      console.warn('Audius search error:', e.message);
      return [];
    }
  }

  // iTunes Global Catalog (Every official song, preview stream + YouTube sync)
  async searchITunes(query) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=15`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const data = await res.json();
      if (!data?.results) return [];

      return data.results.map(item => {
        // Upgrade iTunes artwork from 100x100 to 600x600
        const highResArt = item.artworkUrl100 
          ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg')
          : 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&q=80';

        return {
          id: `itunes-${item.trackId}`,
          title: item.trackName,
          artist: item.artistName,
          album: item.collectionName || 'Single',
          duration: Math.round((item.trackTimeMillis || 180000) / 1000),
          genre: item.primaryGenreName || 'Pop',
          artwork: highResArt,
          streamUrl: item.previewUrl, // 30s preview stream with full Web Audio API support
          searchQuery: `${item.trackName} ${item.artistName}`, // for 1-click full YouTube playback
          source: 'apple',
          accentColor: '#38bdf8'
        };
      });
    } catch (e) {
      console.warn('iTunes search error:', e.message);
      return [];
    }
  }
}

export const musicEngine = new MusicEngine();
