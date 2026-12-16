import { createTrackRow } from './TrackRow.js';

/**
 * Lightweight windowed virtual list for long track tables.
 * Uses fixed 58px row height so scroll height is deterministic without layout thrash.
 */
export function mountVirtualTrackList(container, tracks, onPlay, { rowHeight = 58, overscan = 6 } = {}) {
  container.innerHTML = '';
  if (!Array.isArray(tracks) || tracks.length === 0) return () => {};

  // For small sets (<= 30 rows) render directly without spacer overhead
  if (tracks.length <= 30) {
    const frag = document.createDocumentFragment();
    tracks.forEach((t, i) => frag.appendChild(createTrackRow(t, i, onPlay)));
    container.appendChild(frag);
    return () => {};
  }

  const totalHeight = tracks.length * rowHeight;
  const host = document.createElement('div');
  host.style.position = 'relative';
  host.style.height = `${totalHeight}px`;

  const sliceHost = document.createElement('div');
  sliceHost.style.position = 'absolute';
  sliceHost.style.left = '0';
  sliceHost.style.right = '0';
  host.appendChild(sliceHost);
  container.appendChild(host);

  const scrollParent = container.closest('.mp-scroll-view') || container;
  let lastRange = '';

  const renderWindow = () => {
    const scrollTop = scrollParent.scrollTop || 0;
    const viewportH = scrollParent.clientHeight || 600;
    const listTop = host.offsetTop || 0;
    const relTop = Math.max(0, scrollTop - listTop);

    const startIdx = Math.max(0, Math.floor(relTop / rowHeight) - overscan);
    const visibleCount = Math.ceil(viewportH / rowHeight) + overscan * 2;
    const endIdx = Math.min(tracks.length, startIdx + visibleCount);

    const key = `${startIdx}:${endIdx}`;
    if (key === lastRange) return;
    lastRange = key;

    sliceHost.style.transform = `translateY(${startIdx * rowHeight}px)`;
    const frag = document.createDocumentFragment();
    for (let i = startIdx; i < endIdx; i++) {
      frag.appendChild(createTrackRow(tracks[i], i, onPlay));
    }
    sliceHost.innerHTML = '';
    sliceHost.appendChild(frag);
  };

  renderWindow();
  scrollParent.addEventListener('scroll', renderWindow, { passive: true });
  return () => scrollParent.removeEventListener('scroll', renderWindow);
}
