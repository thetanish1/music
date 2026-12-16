/**
 * Formats seconds as m:ss (e.g. 65 -> "1:05").
 * @param {number} seconds
 * @returns {string}
 */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Formats remaining playback time with a leading minus sign (e.g. "-1:20").
 * @param {number} currentTime
 * @param {number} duration
 * @returns {string}
 */
export function formatRemainingTime(currentTime, duration) {
  if (!Number.isFinite(duration) || duration <= 0) return '-0:00';
  const remaining = Math.max(0, Math.ceil(duration - (currentTime || 0)));
  return `-${formatTime(remaining)}`;
}

/**
 * Formats total duration in human-readable form (e.g. "1 hr 12 min" or "12 min").
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatTotalDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0 min';
  const totalMins = Math.max(1, Math.round(totalSeconds / 60));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) {
    return `${hrs} hr${mins > 0 ? ` ${mins} min` : ''}`;
  }
  return `${totalMins} min`;
}
