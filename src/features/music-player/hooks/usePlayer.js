import { playerStore } from '../store/playerStore.js';

export function usePlayer() {
  return {
    get state() {
      return playerStore.state;
    },
    subscribe: (cb) => playerStore.subscribe(cb),
    playTrack: (track, queue, opts) => playerStore.playTrack(track, queue, opts),
    togglePlay: () => playerStore.togglePlay(),
    next: (opts) => playerStore.next(opts),
    prev: () => playerStore.prev(),
    seekPercent: (p) => playerStore.seekPercent(p),
    seekToSeconds: (s) => playerStore.seekToSeconds(s),
    seekBy: (d) => playerStore.seekBy(d),
    setVolume: (v) => playerStore.setVolume(v),
    toggleMute: () => playerStore.toggleMute(),
    toggleShuffle: () => playerStore.toggleShuffle(),
    toggleRepeat: () => playerStore.toggleRepeat(),
    toggleFavourite: (id) => playerStore.toggleFavourite(id),
    setSleepTimer: (v) => playerStore.setSleepTimer(v),
    openNowPlaying: (tab) => playerStore.openNowPlaying(tab),
    closeNowPlaying: () => playerStore.closeNowPlaying()
  };
}
