/**
 * Parses standard LRC lyric strings into sorted timestamped lines.
 * Supports [mm:ss], [mm:ss.xx], [mm:ss.xxx], and multiple timestamps per line.
 * @param {string} lrcText
 * @returns {import('../types/music.js').LrcLine[]}
 */
export function parseLrc(lrcText) {
  if (!lrcText || typeof lrcText !== 'string') return [];
  const results = [];
  const tagRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const timestamps = [];
    let match;
    tagRegex.lastIndex = 0;

    while ((match = tagRegex.exec(rawLine)) !== null) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const ms = parseInt((match[3] || '0').padEnd(3, '0').slice(0, 3), 10);
      timestamps.push(mins * 60 + secs + ms / 1000);
    }

    if (timestamps.length === 0) continue;
    const text = rawLine.replace(tagRegex, '').trim();
    if (!text) continue;

    for (const time of timestamps) {
      results.push({ time, text });
    }
  }

  return results.sort((a, b) => a.time - b.time);
}

/**
 * Finds the active lyric line index for the given playback position.
 * @param {import('../types/music.js').LrcLine[]} lines
 * @param {number} currentTime
 * @returns {number}
 */
export function getActiveLineIndex(lines, currentTime) {
  if (!Array.isArray(lines) || lines.length === 0) return -1;
  const pos = Number(currentTime) || 0;
  let active = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= pos + 0.25) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

/**
 * Builds structured LyricsData from a Track object (synced LRC -> plain fallback -> none).
 * @param {import('../types/music.js').Track|null} track
 * @returns {import('../types/music.js').LyricsData}
 */
export function resolveTrackLyrics(track) {
  if (!track) return { mode: 'none', lines: [] };

  if (track.lrcLyrics) {
    const synced = parseLrc(track.lrcLyrics);
    if (synced.length > 0) {
      return { mode: 'synced', lines: synced };
    }
  }

  if (track.plainLyrics && typeof track.plainLyrics === 'string') {
    const plainLines = track.plainLyrics
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (plainLines.length > 0) {
      return {
        mode: 'plain',
        lines: plainLines.map(text => ({ time: -1, text }))
      };
    }
  }

  return { mode: 'none', lines: [] };
}
