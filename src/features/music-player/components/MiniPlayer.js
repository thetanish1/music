import { iconSvg, escapeHtml } from './icons.js';
import { playerStore } from '../store/playerStore.js';

export function renderMiniPlayer(container) {
  const { currentTrack, isPlaying } = playerStore.state;

  if (!currentTrack) {
    container.style.display = 'none';
    return;
  }
  container.style.display = '';

  container.innerHTML = `
    <img src="${escapeHtml(currentTrack.artwork)}" alt="${escapeHtml(currentTrack.title)}" style="width:44px;height:44px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
    <div style="flex:1;min-width:0;">
      <div style="font-size:0.88rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentTrack.title)}</div>
      <div style="font-size:0.76rem;color:var(--mp-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentTrack.artist)}</div>
    </div>
    <button type="button" class="mp-icon-btn" id="mp-mini-play-btn" aria-label="${isPlaying ? 'Pause' : 'Play'}">
      ${iconSvg(isPlaying ? 'pause' : 'play', 20, isPlaying ? '' : 'style="fill: currentColor;"')}
    </button>
    <button type="button" class="mp-icon-btn" id="mp-mini-next-btn" aria-label="Next Track">
      ${iconSvg('next', 20)}
    </button>
  `;

  container.querySelector('#mp-mini-play-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    playerStore.togglePlay();
  });

  container.querySelector('#mp-mini-next-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    playerStore.next();
  });

  // Tap to expand full Now Playing sheet + Swipe gestures (left/right prev/next, up open sheet)
  let startX = 0;
  let startY = 0;
  let swiped = false;

  container.ontouchstart = (e) => {
    const t = e.touches?.[0];
    if (!t) return;
    startX = t.clientX;
    startY = t.clientY;
    swiped = false;
  };

  container.ontouchend = (e) => {
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      swiped = true;
      if (dx < 0) playerStore.next();
      else playerStore.prev();
    } else if (dy < -42 && Math.abs(dy) > Math.abs(dx)) {
      swiped = true;
      playerStore.openNowPlaying('artwork');
    }
  };

  container.onclick = (e) => {
    if (swiped || e.target.closest('button')) return;
    playerStore.openNowPlaying('artwork');
  };
}
