import { iconSvg, escapeHtml } from './icons.js';
import { formatTime } from '../services/timeFormat.js';
import { playerStore } from '../store/playerStore.js';
import { openTrackContextMenu } from './ContextMenu.js';
import { getTrackPlaybackBadge } from '../providers/CatalogueRouter.js';

/**
 * Renders a track row DOM element with play click, heart toggle, right-click & long-press menu.
 */
export function createTrackRow(track, index, onPlay, { extraActionsHtml = '' } = {}) {
  const isPlaying = playerStore.state.currentTrack?.id === track.id;
  const isFav = playerStore.isFavourite(track.id);
  const isDl = playerStore.isDownloaded(track.id);
  const badge = getTrackPlaybackBadge(track, { musicKitAuthorized: playerStore.state.musicKitAuthorized });
  const sourceLabel = track.sourceLabel || (track.source ? track.source : 'Local');

  const row = document.createElement('div');
  row.className = `mp-track-row${isPlaying ? ' playing' : ''}`;
  row.dataset.trackId = track.id;
  row.tabIndex = 0;
  row.setAttribute('role', 'button');
  row.setAttribute('aria-label', `Play ${track.title} by ${track.artist}`);

  row.innerHTML = `
    <span class="mp-row-idx">${index + 1}</span>
    <img class="mp-row-art" src="${escapeHtml(track.artwork)}" alt="${escapeHtml(track.album)}" loading="lazy" decoding="async" />
    <div class="mp-row-main">
      <div class="mp-row-title">${escapeHtml(track.title)}</div>
      <div class="mp-row-artist">
        <span>${escapeHtml(track.artist)}</span>
        <span class="mp-badge mp-badge-${escapeHtml(badge.kind)}" data-playback-badge="${escapeHtml(badge.kind)}">${escapeHtml(badge.text)}</span>
        <span class="mp-badge mp-badge-source">${escapeHtml(sourceLabel)}</span>
      </div>
    </div>
    <div class="mp-row-album">${escapeHtml(track.album)}</div>
    <div class="mp-row-dur">${formatTime(track.duration)}</div>
    <div class="mp-row-actions">
      ${isDl ? `<span title="Downloaded Offline" style="color: var(--mp-accent); display:inline-flex;">${iconSvg('check', 14)}</span>` : ''}
      <button type="button" class="mp-icon-btn mp-row-fav ${isFav ? 'active' : ''}" aria-label="Favourite ${escapeHtml(track.title)}">
        ${iconSvg('heart', 16, isFav ? 'style="fill: currentColor;"' : '')}
      </button>
      ${extraActionsHtml}
      <button type="button" class="mp-icon-btn mp-row-more" aria-label="More options for ${escapeHtml(track.title)}">
        ${iconSvg('more', 16)}
      </button>
    </div>
  `;

  row.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    if (typeof onPlay === 'function') onPlay(track, index);
  });

  row.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest('button')) return;
      e.preventDefault();
      if (typeof onPlay === 'function') onPlay(track, index);
    }
  });

  row.querySelector('.mp-row-fav')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const active = playerStore.toggleFavourite(track.id);
    const btn = e.currentTarget;
    btn.classList.toggle('active', active);
    btn.innerHTML = iconSvg('heart', 16, active ? 'style="fill: currentColor;"' : '');
  });

  const openMenuAt = (x, y) => openTrackContextMenu(track, x, y);

  row.querySelector('.mp-row-more')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    openMenuAt(r.right, r.bottom + 6);
  });

  row.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    openMenuAt(e.clientX, e.clientY);
  });

  // Mobile long-press context menu
  let pressTimer = null;
  row.addEventListener('touchstart', (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    pressTimer = setTimeout(() => {
      openMenuAt(touch.clientX, touch.clientY);
    }, 520);
  }, { passive: true });
  row.addEventListener('touchend', () => clearTimeout(pressTimer), { passive: true });
  row.addEventListener('touchmove', () => clearTimeout(pressTimer), { passive: true });

  return row;
}
