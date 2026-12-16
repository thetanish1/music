import { iconSvg, escapeHtml } from './icons.js';

export function createAlbumCard({ title, subtitle, artwork, onOpen, onPlay }) {
  const card = document.createElement('div');
  card.className = 'mp-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `${title}${subtitle ? ` by ${subtitle}` : ''}`);

  card.innerHTML = `
    <div class="mp-art-frame">
      <img src="${escapeHtml(artwork)}" alt="${escapeHtml(title)}" loading="lazy" decoding="async" />
      ${onPlay ? `<button type="button" class="mp-card-play-fab" aria-label="Play ${escapeHtml(title)}">${iconSvg('play', 16, 'style="fill: currentColor;"')}</button>` : ''}
    </div>
    <div class="mp-card-title">${escapeHtml(title)}</div>
    ${subtitle ? `<div class="mp-card-sub">${escapeHtml(subtitle)}</div>` : ''}
  `;

  card.addEventListener('click', (e) => {
    if (e.target.closest('.mp-card-play-fab')) {
      e.stopPropagation();
      if (typeof onPlay === 'function') onPlay();
      return;
    }
    if (typeof onOpen === 'function') onOpen();
  });

  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest('button')) return;
      e.preventDefault();
      if (typeof onOpen === 'function') onOpen();
    }
  });

  return card;
}
