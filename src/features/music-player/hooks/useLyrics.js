import { playerStore } from '../store/playerStore.js';
import { getActiveLineIndex } from '../services/lrcParser.js';

export function useLyrics() {
  return {
    get lyrics() {
      return playerStore.state.lyrics;
    },
    get activeIndex() {
      const { lyrics, currentTime, duration } = playerStore.state;
      if (!lyrics?.lines?.length) return -1;
      if (lyrics.mode === 'synced') {
        return getActiveLineIndex(lyrics.lines, currentTime);
      }
      if (lyrics.mode === 'plain' && duration > 0) {
        const ratio = Math.max(0, Math.min(0.999, (currentTime || 0) / duration));
        return Math.floor(ratio * lyrics.lines.length);
      }
      return -1;
    },
    seekToLine: (line) => {
      if (line && typeof line.time === 'number' && line.time >= 0) {
        playerStore.seekToSeconds(line.time);
      }
    }
  };
}
