import { playerStore } from '../store/playerStore.js';
import { getActiveLineIndex } from '../services/lrcParser.js';

export function useLyrics() {
  return {
    get lyrics() {
      return playerStore.state.lyrics;
    },
    get activeIndex() {
      const { lyrics, currentTime } = playerStore.state;
      if (lyrics.mode !== 'synced') return -1;
      return getActiveLineIndex(lyrics.lines, currentTime);
    },
    seekToLine: (line) => {
      if (line && typeof line.time === 'number' && line.time >= 0) {
        playerStore.seekToSeconds(line.time);
      }
    }
  };
}
