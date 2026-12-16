// Spatial Sidebar Navigation Dock
import { storage } from '../services/storage.js';

let sidebarState = { container: null, onNavigate: null, activeView: 'explore' };
let sidebarListenersBound = false;

function bindSidebarGlobalListeners() {
  if (sidebarListenersBound) return;
  sidebarListenersBound = true;

  window.addEventListener('aura:liked-changed', (e) => {
    const badge = sidebarState.container?.querySelector('#liked-count-badge');
    if (badge && e.detail?.list) {
      badge.textContent = e.detail.list.length;
    }
  });

  window.addEventListener('aura:playlists-changed', () => {
    if (sidebarState.container) {
      renderSidebar(sidebarState.container, sidebarState.onNavigate, sidebarState.activeView);
    }
  });
}

export function renderSidebar(container, onNavigate, activeView = 'explore') {
  sidebarState = { container, onNavigate, activeView };
  bindSidebarGlobalListeners();
  const likedCount = storage.getLikedSongs().length;
  const playlists = storage.getPlaylists();

  container.innerHTML = `
    <!-- Main Menu -->
    <div class="sidebar-nav">
      <div class="sidebar-heading">Menu</div>
      <div class="nav-item ${activeView === 'explore' ? 'active' : ''}" data-view="explore">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
        </svg>
        <span>Explore</span>
      </div>

      <div class="nav-item ${activeView === 'search' ? 'active' : ''}" data-view="search">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.3-4.3"></path>
        </svg>
        <span>Search</span>
      </div>

      <div class="nav-item ${activeView === 'liked' ? 'active' : ''}" data-view="liked">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #ef4444;">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
        </svg>
        <span style="flex: 1;">Liked Songs</span>
        <span class="brand-pill" id="liked-count-badge" style="margin-left: auto;">${likedCount}</span>
      </div>

      <div class="nav-item ${activeView === 'stage' ? 'active' : ''}" data-view="stage">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--accent-cyan);">
          <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
          <polyline points="2 17 12 22 22 17"></polyline>
          <polyline points="2 12 12 17 22 12"></polyline>
        </svg>
        <span>Spatial Stage</span>
      </div>

      <div class="nav-item ${activeView === 'music' ? 'active' : ''}" data-view="music">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #fa243c;">
          <path d="M9 18V5l12-2v13"></path>
          <circle cx="6" cy="18" r="3"></circle>
          <circle cx="18" cy="16" r="3"></circle>
        </svg>
        <span>Apple Music (/music)</span>
      </div>
    </div>

    <!-- Playlists Section -->
    <div style="display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0;">
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 0 12px;">
        <span class="sidebar-heading" style="padding: 0;">Playlists</span>
        <button class="spatial-icon-btn" id="create-playlist-btn" aria-label="Create New Playlist" style="width: 28px; height: 28px;" title="Create New Playlist">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      </div>

      <div class="playlist-quick-list" id="sidebar-playlist-list">
        ${playlists.map(pl => `
          <div class="nav-item ${activeView === `pl-${pl.id}` ? 'active' : ''}" data-playlist-id="${pl.id}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--text-tertiary);">
              <path d="M21 15V6"></path>
              <path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"></path>
              <path d="M12 12H3"></path>
              <path d="M16 6H3"></path>
              <path d="M12 18H3"></path>
            </svg>
            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(pl.title)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Attach navigation listeners
  container.querySelectorAll('.nav-item[data-view]').forEach(item => {
    item.addEventListener('click', () => {
      const view = item.dataset.view;
      if (typeof onNavigate === 'function') onNavigate(view);
    });
  });

  // Attach playlist navigation listeners
  container.querySelectorAll('.nav-item[data-playlist-id]').forEach(item => {
    item.addEventListener('click', () => {
      const plId = item.dataset.playlistId;
      if (typeof onNavigate === 'function') onNavigate('playlist-detail', plId);
    });
  });

  // Create playlist
  const createBtn = container.querySelector('#create-playlist-btn');
  if (createBtn) {
    createBtn.addEventListener('click', () => {
      window.openCreatePlaylistModal();
    });
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
