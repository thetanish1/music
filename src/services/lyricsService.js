// Dynamic Synced Lyrics Service using LRCLIB (CORS-enabled LRC & plain lyrics)
class LyricsService {
  constructor() {
    this.cache = new Map();
  }

  cleanTitle(title = '') {
    return String(title)
      .replace(/\(.*?\)|\[.*?\]/g, '')
      .replace(/\s*[-–—]\s*(From|Lyrical|Official|Full|Audio|Video|Remix).*$/i, '')
      .trim();
  }

  cleanArtist(artist = '') {
    return String(artist)
      .split(',')[0]
      .replace(/feat\.|ft\./gi, '')
      .trim();
  }

  parseLrc(lrcText) {
    if (!lrcText) return [];
    const lines = [];
    const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

    for (const rawLine of lrcText.split(/\r?\n/)) {
      const match = rawLine.match(regex);
      if (!match) continue;
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const msStr = (match[3] || '0').padEnd(3, '0').slice(0, 3);
      const time = mins * 60 + secs + parseInt(msStr, 10) / 1000;
      const text = match[4].trim();
      if (text) {
        lines.push({ time, text });
      }
    }

    return lines.sort((a, b) => a.time - b.time);
  }

  plainToTimedLines(plainText, durationSec = 210) {
    if (!plainText) return [];
    const rawLines = plainText
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) return [];

    const usableDuration = Math.max(30, (durationSec || 210) - 10);
    const step = usableDuration / rawLines.length;
    return rawLines.map((text, idx) => ({
      time: Math.round(idx * step),
      text
    }));
  }

  async getLyricsForTrack(track) {
    if (!track) return { lines: [], isSynced: false };

    const cacheKey = track.id || `${track.title}::${track.artist}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const title = this.cleanTitle(track.title);
    const artist = this.cleanArtist(track.artist);

    const queries = [
      `${title} ${artist}`.trim(),
      title
    ].filter(Boolean);

    for (const q of queries) {
      try {
        const url = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) continue;
        const items = await res.json();
        if (!Array.isArray(items) || items.length === 0) continue;

        const withSynced = items.find(i => i.syncedLyrics && i.syncedLyrics.trim());
        if (withSynced) {
          const parsed = this.parseLrc(withSynced.syncedLyrics);
          if (parsed.length > 0) {
            const result = { lines: parsed, isSynced: true };
            this.cache.set(cacheKey, result);
            return result;
          }
        }

        const withPlain = items.find(i => i.plainLyrics && i.plainLyrics.trim());
        if (withPlain) {
          const parsed = this.plainToTimedLines(withPlain.plainLyrics, track.duration);
          if (parsed.length > 0) {
            const result = { lines: parsed, isSynced: false };
            this.cache.set(cacheKey, result);
            return result;
          }
        }
      } catch (e) {
        console.warn('Lyrics lookup note:', e.message);
      }
    }

    const fallback = {
      lines: [
        { time: 0, text: track.title || 'Now Playing' },
        { time: 4, text: track.artist || 'Aura Spatial Audio' },
        { time: 10, text: 'Synced lyrics are not available for this track yet.' }
      ],
      isSynced: false
    };
    this.cache.set(cacheKey, fallback);
    return fallback;
  }
}

export const lyricsService = new LyricsService();
