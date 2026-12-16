import { iconSvg, escapeHtml } from './icons.js';
import { PLAYER_BRAND } from '../constants/branding.js';
import { playerStore } from '../store/playerStore.js';
import { openCreatePlaylistDialog } from './ModalManager.js';

export function renderSidebarNav(container, onExitToAura) {
  const { route, routeParam, playlists, sidebarCollapsed } = playerStore.state;

  container.innerHTML = `
    <div class="mp-sidebar-brand">
      <div class="mp-brand-mark">
        <span class="mp-brand-badge">${iconSvg('music', 16)}</span>
        <span class="mp-brand-title-text">${escapeHtml(PLAYER_BRAND.appName)}</span>
      </div>
      <button type="button" class="mp-icon-btn" id="mp-collapse-sidebar-btn" aria-label="Collapse or expand sidebar" title="Toggle sidebar">
        ${iconSvg('sidebar', 18)}
      </button>
    </div>

    <div class="mp-sidebar-search">
      ${iconSvg('search', 15)}
      <input id="mp-sidebar-search-input" type="search" placeholder="Search" aria-label="Search music library" value="" />
    </div>

    <div class="mp-nav-list" role="navigation" aria-label="Apple Music Navigation">
      <button type="button" class="mp-nav-item ${route === 'listen-now' ? 'active' : ''}" data-route="listen-now">
        ${iconSvg('listen', 18)} <span class="mp-nav-label">Listen Now</span>
      </button>
      <button type="button" class="mp-nav-item ${route === 'browse' ? 'active' : ''}" data-route="browse">
        ${iconSvg('browse', 18)} <span class="mp-nav-label">Browse</span>
      </button>
      <button type="button" class="mp-nav-item ${route === 'radio' ? 'active' : ''}" data-route="radio">
        ${iconSvg('radio', 18)} <span class="mp-nav-label">Radio</span>
      </button>
    </div>

    <div class="mp-nav-group-label">Library</div>
    <div class="mp-nav-list">
      <button type="button" class="mp-nav-item ${route === 'library' && playerStore.state.libraryTab === 'playlists' ? 'active' : ''}" data-lib-tab="playlists">
        ${iconSvg('library', 18)} <span class="mp-nav-label">Recently Added</span>
      </button>
      <button type="button" class="mp-nav-item ${route === 'library' && playerStore.state.libraryTab === 'artists' ? 'active' : ''}" data-lib-tab="artists">
        ${iconSvg('disc', 18)} <span class="mp-nav-label">Artists</span>
      </button>
      <button type="button" class="mp-nav-item ${route === 'library' && playerStore.state.libraryTab === 'albums' ? 'active' : ''}" data-lib-tab="albums">
        ${iconSvg('browse', 18)} <span class="mp-nav-label">Albums</span>
      </button>
      <button type="button" class="mp-nav-item ${route === 'library' && playerStore.state.libraryTab === 'songs' ? 'active' : ''}" data-lib-tab="songs">
        ${iconSvg('music', 18)} <span class="mp-nav-label">Songs</span>
      </button>
      <button type="button" class="mp-nav-item ${route === 'library' && playerStore.state.libraryTab === 'downloaded' ? 'active' : ''}" data-lib-tab="downloaded">
        ${iconSvg('download', 18)} <span class="mp-nav-label">Downloaded &amp; Favourites</span>
      </button>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 10px 0;">
      <span class="mp-nav-group-label" style="padding:0;">Playlists</span>
      <button type="button" class="mp-icon-btn mp-brand-title-text" id="mp-new-playlist-btn" aria-label="Create New Playlist" style="width:28px;height:28px;">
        ${iconSvg('plus', 15)}
      </button>
    </div>

    <div class="mp-nav-list" style="flex:1;min-height:0;overflow-y:auto;">
      ${playlists.map(pl => `
        <button type="button" class="mp-nav-item ${route === 'playlist' && routeParam === pl.id ? 'active' : ''}" data-pl-id="${escapeHtml(pl.id)}">
          ${iconSvg('queue', 17)} <span class="mp-nav-label">${escapeHtml(pl.title)}</span>
        </button>
      `).join('')}
    </div>

    <div style="border-top:1px solid var(--mp-border);padding-top:10px;display:flex;flex-direction:column;gap:4px;">
      <button type="button" class="mp-nav-item ${route === 'settings' ? 'active' : ''}" data-route="settings">
        ${iconSvg('settings', 18)} <span class="mp-nav-label">Settings</span>
      </button>
      <button type="button" class="mp-nav-item" id="mp-exit-aura-btn">
        ${iconSvg('chevronLeft', 18)} <span class="mp-nav-label">Back to Aura</span>
      </button>
    </div>

    <div class="mp-sidebar-resizer" id="mp-sidebar-resizer" title="Drag to resize sidebar"></div>
  `;

  container.querySelectorAll('[data-route]').forEach(btn => {
    btn.addEventListener('click', () => playerStore.navigate(btn.dataset.route));
  });

  container.querySelectorAll('[data-lib-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      playerStore.setLibraryTab(btn.dataset.libTab);
      playerStore.navigate('library');
    });
  });

  container.querySelectorAll('[data-pl-id]').forEach(btn => {
    btn.addEventListener('click', () => playerStore.navigate('playlist', btn.dataset.plId));
  });

  container.querySelector('#mp-new-playlist-btn')?.addEventListener('click', () => {
    openCreatePlaylistDialog();
  });

  container.querySelector('#mp-collapse-sidebar-btn')?.addEventListener('click', () => {
    const shell = document.querySelector('.mp-shell');
    if (window.innerWidth >= 768 && window.innerWidth < 1200) {
      shell?.classList.toggle('mp-sidebar-expanded-tablet');
    } else {
      playerStore.toggleSidebarCollapsed();
    }
  });

  const searchInput = container.querySelector('#mp-sidebar-search-input');
  let timer;
  searchInput?.addEventListener('input', (e) => {
    clearTimeout(timer);
    const val = e.target.value;
    timer = setTimeout(() => {
      playerStore.navigate('search', val);
    }, 220);
  });
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      playerStore.addRecentSearch(e.target.value);
      playerStore.navigate('search', e.target.value);
    }
  });

  container.querySelector('#mp-exit-aura-btn')?.addEventListener('click', () => {
    if (typeof onExitToAura === 'function') onExitToAura();
  });

  // Desktop draggable resizer
  const resizer = container.querySelector('#mp-sidebar-resizer');
  if (resizer) {
    let dragging = false;
    resizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      dragging = true;
    });
    const onMove = (e) => {
      if (!dragging) return;
      playerStore.setSidebarWidth(e.clientX);
    };
    const onUp = () => { dragging = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }
}
