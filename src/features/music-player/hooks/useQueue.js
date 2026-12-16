import { playerStore } from '../store/playerStore.js';

export function useQueue() {
  return {
    get queue() {
      return playerStore.state.queue;
    },
    get queueIndex() {
      return playerStore.state.queueIndex;
    },
    get playingNext() {
      const { queue, queueIndex, playingNextCount } = playerStore.state;
      return playingNextCount > 0
        ? queue.slice(queueIndex + 1, queueIndex + 1 + playingNextCount)
        : [];
    },
    get upNext() {
      const { queue, queueIndex, playingNextCount } = playerStore.state;
      return queue.slice(queueIndex + 1 + playingNextCount);
    },
    get history() {
      const map = new Map(playerStore.allTracks.map(t => [t.id, t]));
      return playerStore.state.history.map(id => map.get(id)).filter(Boolean);
    },
    playNext: (t) => playerStore.playNext(t),
    playLast: (t) => playerStore.playLast(t),
    playFromIndex: (idx) => playerStore.playFromQueueIndex(idx),
    reorder: (from, to) => playerStore.reorderQueue(from, to),
    remove: (idx) => playerStore.removeFromQueue(idx),
    clearUpNext: () => playerStore.clearUpNext()
  };
}
