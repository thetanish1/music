// Main Application Entrypoint for AURA SPATIAL Music Player
import './styles/variables.css';
import './styles/spatial.css';
import './styles/player.css';
import './styles/views.css';

import { storage } from './services/storage.js';
import { CURATED_TRACKS, getFreshSuggestions } from './services/curatedTracks.js';
import { audioEngine } from './audio/audioEngine.js';
import { ambientLighting } from './spatial/ambientLighting.js';
import { spatialParallax } from './spatial/parallax.js';
import { renderHeader } from './components/header.js';
import { renderSidebar } from './components/sidebar.js';
import { renderPlayerBar } from './components/playerBar.js';
import { renderSidecar } from './components/sidecar.js';
import { setupModalHelpers } from './components/modals.js';

import { renderExploreView } from './views/exploreView.js';
import { renderSearchView } from './views/searchView.js';
import { renderLikedView } from './views/likedView.js';
import { renderPlaylistView } from './views/playlistView.js';
import { renderStageView } from './views/stageView.js';

// Global Toast Notification Helper
window.showToast = function(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'spatial-toast';
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--accent-cyan); flex-shrink: 0;">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="12" y1="16" x2="12" y2="12"></line>
      <line x1="12" y1="8" x2="12.01" y2="8"></line>
    </svg>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 3200);
};

// Global Fullscreen Toggle Helper
window.toggleFullscreen = function() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(err => {
      console.warn('Fullscreen error:', err);
      window.showToast('Fullscreen blocked or unavailable');
    });
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }
};

document.addEventListener('fullscreenchange', () => {
  const isFs = !!document.fullscreenElement;
  const headerFsText = document.getElementById('header-fs-text');
  const heroFsText = document.getElementById('hero-fs-text');
  if (headerFsText) headerFsText.textContent = isFs ? 'Exit Full' : 'Fullscreen';
  if (heroFsText) heroFsText.textContent = isFs ? 'Exit Fullscreen' : 'Fullscreen Mode';
  window.showToast(isFs ? '⛶ Entered Fullscreen Mode' : 'Exited Fullscreen Mode');
});

// Application State
let currentActiveView = 'explore';
let currentPlaylistId = null;
let unmountMusicModule = null;

// View Switcher
window.switchView = async function(viewName, data = null) {
  currentActiveView = viewName;

  if (viewName === 'music') {
    if (typeof unmountMusicModule === 'function') return;
    audioEngine.pauseHtml5?.();
    try { audioEngine.ytPlayer?.pauseVideo?.(); } catch {}
    let host = document.getElementById('mp-module-root');
    if (!host) {
      host = document.createElement('div');
      host.id = 'mp-module-root';
      document.body.appendChild(host);
    }
    const { mountMusicPlayer } = await import('./features/music-player/index.js');
    if (window.location.hash !== '#/music') {
      window.history.replaceState(null, '', '#/music');
    }
    unmountMusicModule = await mountMusicPlayer(host, {
      onExit: () => {
        window.history.replaceState(null, '', '#/');
        window.switchView('explore');
      }
    });
    return;
  }

  if (typeof unmountMusicModule === 'function') {
    unmountMusicModule();
    unmountMusicModule = null;
    document.getElementById('mp-module-root')?.remove();
  }

  const viewContainer = document.getElementById('view-container');
  const sidebarContainer = document.getElementById('spatial-sidebar');

  if (viewName === 'explore') {
    renderExploreView(viewContainer);
  } else if (viewName === 'search') {
    const query = typeof data === 'object' && data !== null ? (data.query || '') : (data || '');
    const engine = typeof data === 'object' && data !== null ? (data.engine || 'all') : 'all';
    renderSearchView(viewContainer, query, engine);
  } else if (viewName === 'liked') {
    renderLikedView(viewContainer);
  } else if (viewName === 'stage') {
    renderStageView(viewContainer);
  } else if (viewName === 'playlist-detail') {
    currentPlaylistId = data;
    renderPlaylistView(viewContainer, data);
  }

  // Update active sidebar item & close mobile drawer
  sidebarContainer?.classList.remove('mobile-open');
  renderSidebar(sidebarContainer, (v, plId) => {
    window.switchView(v, plId);
  }, viewName === 'playlist-detail' ? `pl-${data}` : viewName);

  // Scroll to top of viewport
  viewContainer.scrollTop = 0;
};

// Bootstrap App
function initApp() {
  // 1. Restore Theme
  const savedTheme = storage.getTheme();
  document.body.className = `spatial-root ${savedTheme}`;

  // 2. Start Ambient Lighting & 3D Parallax
  ambientLighting.init('ambient-canvas');
  spatialParallax.init();

  // 3. Setup Modals
  setupModalHelpers();

  // 4. Containers
  const headerContainer = document.getElementById('spatial-header');
  const sidebarContainer = document.getElementById('spatial-sidebar');
  const sidecarContainer = document.getElementById('spatial-sidecar');
  const playerDockContainer = document.getElementById('spatial-player-dock');

  // 5. Render Header
  renderHeader(headerContainer, (query, engine) => {
    window.switchView('search', { query, engine });
  });

  // 6. Render Sidebar
  renderSidebar(sidebarContainer, (view, data) => {
    window.switchView(view, data);
  }, currentActiveView);

  // 7. Render Player Dock
  renderPlayerBar(playerDockContainer, (tab) => {
    sidecarContainer.classList.remove('hidden');
    renderSidecar(sidecarContainer, tab);
  });

  // 8. Render Sidecar (auto-collapse on tablet/mobile so viewport isn't crowded)
  renderSidecar(sidecarContainer, 'queue');
  const compactMedia = window.matchMedia('(max-width: 1080px)');
  if (compactMedia.matches) {
    sidecarContainer.classList.add('hidden');
  }
  compactMedia.addEventListener?.('change', (ev) => {
    sidecarContainer.classList.toggle('hidden', ev.matches);
  });

  // 9. Initial View
  const wantsMusicRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname.endsWith('/music') || window.location.hash.startsWith('#/music'));
  window.switchView(wantsMusicRoute ? 'music' : 'explore');
  window.addEventListener('hashchange', () => {
    if (window.location.hash.startsWith('#/music') && currentActiveView !== 'music') {
      window.switchView('music');
    }
  });

  // 10. Load Initial Queue (preferring fresh tracks not played recently) & Preload First Track
  const freshInitialQueue = getFreshSuggestions({
    count: 25,
    recentHistory: storage.getHistory()
  });
  const initialQueue = freshInitialQueue.length > 0 ? freshInitialQueue : CURATED_TRACKS;
  audioEngine.setQueue(initialQueue, initialQueue[0]);
  audioEngine.preloadTrack(initialQueue[0]);

  // Minimize toggle for floating YouTube mini-player
  const ytHost = document.getElementById('youtube-stream-host');
  const ytMinBtn = document.getElementById('yt-host-minimize-btn');
  if (ytHost && ytMinBtn) {
    ytMinBtn.addEventListener('click', () => {
      ytHost.classList.toggle('minimized');
    });
  }

  // 11. Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    // Ignore when new Music module is active or typing in inputs
    if (document.getElementById('mp-apple-shell')) return;
    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (e.code === 'Space') {
      e.preventDefault();
      audioEngine.togglePlay();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      if (e.shiftKey) audioEngine.next();
      else audioEngine.seekBy(5);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      if (e.shiftKey) audioEngine.prev();
      else audioEngine.seekBy(-5);
    } else if (e.code === 'KeyM') {
      audioEngine.toggleMute();
    } else if (e.code === 'KeyL') {
      if (audioEngine.currentTrack) {
        storage.toggleLike(audioEngine.currentTrack);
      }
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      window.toggleFullscreen();
    }
  });

  // Apple Intelligence AI gradient glow on Aura play/pause
  const auraAiGlow = document.createElement('div');
  auraAiGlow.id = 'aura-ai-edge-glow';
  auraAiGlow.className = 'aura-ai-edge-glow';
  auraAiGlow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(auraAiGlow);
  let auraPulseTimer = null;

  window.addEventListener('aura:audio-state-change', (e) => {
    const playing = Boolean(e.detail?.isPlaying);
    const dock = document.querySelector('.spatial-player-dock');
    auraAiGlow.classList.toggle('is-playing', playing);
    auraAiGlow.classList.remove('is-pulse');
    void auraAiGlow.offsetWidth;
    auraAiGlow.classList.add('is-pulse');
    if (dock) {
      dock.classList.toggle('ai-active', playing);
      dock.classList.remove('ai-pulse');
      void dock.offsetWidth;
      dock.classList.add('ai-pulse');
    }
    clearTimeout(auraPulseTimer);
    auraPulseTimer = setTimeout(() => {
      auraAiGlow.classList.remove('is-pulse');
      dock?.classList.remove('ai-pulse');
    }, 1350);
  });

  console.log('🌌 AURA SPATIAL Music Player ready.');
}

// Start
document.addEventListener('DOMContentLoaded', initApp);
