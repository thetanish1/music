export const REPEAT_MODES = {
  OFF: 'off',
  ALL: 'all',
  ONE: 'one'
};

/**
 * Fisher-Yates shuffle without mutating input array.
 * @template T
 * @param {T[]} list
 * @returns {T[]}
 */
export function fisherYatesShuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Reorders items cleanly for drag-to-reorder.
 * @template T
 * @param {T[]} list
 * @param {number} fromIndex
 * @param {number} toIndex
 * @returns {T[]}
 */
export function reorderArray(list, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Determines the next index or autoplay action when advancing tracks.
 * True shuffle avoids repeating any track until the entire queue is exhausted.
 */
export function computeNextTransition({
  queueLength,
  queueIndex,
  repeatMode = REPEAT_MODES.OFF,
  isShuffled = false,
  playedIndices = new Set()
}) {
  if (queueLength <= 0) return { type: 'stop', index: -1, resetPlayed: false };

  if (repeatMode === REPEAT_MODES.ONE) {
    return { type: 'repeat-one', index: queueIndex, resetPlayed: false };
  }

  if (isShuffled) {
    const unplayed = [];
    for (let i = 0; i < queueLength; i++) {
      if (i !== queueIndex && !playedIndices.has(i)) {
        unplayed.push(i);
      }
    }
    if (unplayed.length > 0) {
      const picked = unplayed[Math.floor(Math.random() * unplayed.length)];
      return { type: 'play', index: picked, resetPlayed: false };
    }
    // Exhausted whole queue
    if (repeatMode === REPEAT_MODES.ALL && queueLength > 1) {
      const candidates = [];
      for (let i = 0; i < queueLength; i++) {
        if (i !== queueIndex) candidates.push(i);
      }
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      return { type: 'play', index: picked, resetPlayed: true };
    }
    if (repeatMode === REPEAT_MODES.ALL && queueLength === 1) {
      return { type: 'play', index: 0, resetPlayed: true };
    }
    return { type: 'autoplay', index: -1, resetPlayed: true };
  }

  if (queueIndex < queueLength - 1) {
    return { type: 'play', index: queueIndex + 1, resetPlayed: false };
  }

  if (repeatMode === REPEAT_MODES.ALL) {
    return { type: 'play', index: 0, resetPlayed: false };
  }

  return { type: 'autoplay', index: -1, resetPlayed: false };
}

/**
 * Apple Music previous-track rule: restart current song if > 3 seconds elapsed.
 */
export function computePrevTransition({ queueLength, queueIndex, currentTime, repeatMode = REPEAT_MODES.OFF }) {
  if (queueLength <= 0) return { type: 'stop', index: -1 };
  if (currentTime > 3) {
    return { type: 'restart', index: queueIndex };
  }
  if (queueIndex > 0) {
    return { type: 'play', index: queueIndex - 1 };
  }
  if (repeatMode === REPEAT_MODES.ALL) {
    return { type: 'play', index: queueLength - 1 };
  }
  return { type: 'restart', index: 0 };
}
