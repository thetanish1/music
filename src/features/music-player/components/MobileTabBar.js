import { iconSvg } from './icons.js';
import { playerStore } from '../store/playerStore.js';

const MAIN_TABS = [
  { route: 'listen-now', label: 'Home', icon: 'listen' },
  { route: 'browse', label: 'New', icon: 'browse' },
  { route: 'radio', label: 'Radio', icon: 'radio' },
  { route: 'library', label: 'Library', icon: 'library' }
];

export function renderMobileTabBar(container) {
  const { route } = playerStore.state;
  const activeRoute = ['artist', 'album', 'playlist'].includes(route) ? 'library' : route;

  container.innerHTML = `
    <div class="mp-mobile-tab-pill" role="tablist" aria-label="Primary Tabs">
      ${MAIN_TABS.map(t => `
        <button type="button" class="mp-tab-btn ${activeRoute === t.route ? 'active' : ''}" data-mp-tab="${t.route}" aria-label="${t.label}">
          ${iconSvg(t.icon, 20)}
          <span>${t.label}</span>
        </button>
      `).join('')}
    </div>
    <button type="button" class="mp-tab-search-circle ${activeRoute === 'search' ? 'active' : ''}" data-mp-tab="search" aria-label="Search">
      ${iconSvg('search', 21)}
    </button>
  `;

  container.querySelectorAll('[data-mp-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      playerStore.navigate(btn.dataset.mpTab);
    });
  });
}
