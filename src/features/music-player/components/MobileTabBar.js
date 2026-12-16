import { iconSvg } from './icons.js';
import { playerStore } from '../store/playerStore.js';

const TABS = [
  { route: 'listen-now', label: 'Listen Now', icon: 'listen' },
  { route: 'browse', label: 'Browse', icon: 'browse' },
  { route: 'radio', label: 'Radio', icon: 'radio' },
  { route: 'library', label: 'Library', icon: 'library' },
  { route: 'search', label: 'Search', icon: 'search' }
];

export function renderMobileTabBar(container) {
  const { route } = playerStore.state;
  const activeRoute = ['artist', 'album', 'playlist'].includes(route) ? 'library' : route;

  container.innerHTML = TABS.map(t => `
    <button type="button" class="mp-tab-btn ${activeRoute === t.route ? 'active' : ''}" data-mp-tab="${t.route}" aria-label="${t.label}">
      ${iconSvg(t.icon, 20)}
      <span>${t.label}</span>
    </button>
  `).join('');

  container.querySelectorAll('[data-mp-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      playerStore.navigate(btn.dataset.mpTab);
    });
  });
}
