// Spatial Header Component
import { storage } from '../services/storage.js';

export function renderHeader(container, onSearch, onSelectTheme) {
  container.innerHTML = `
    <!-- Mobile Sidebar Drawer Toggle -->
    <button class="spatial-icon-btn mobile-menu-btn" id="mobile-menu-btn" aria-label="Toggle Navigation Menu" title="Menu">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
      </svg>
    </button>

    <!-- Brand -->
    <div class="header-brand" id="brand-home-btn" title="Back to Explore">
      <div class="brand-icon">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M9 18V5l12-2v13"></path>
          <circle cx="6" cy="18" r="3"></circle>
          <circle cx="18" cy="16" r="3"></circle>
        </svg>
      </div>
      <div style="display: flex; align-items: baseline; gap: 8px;">
        <span class="brand-text">AURA</span>
        <span class="brand-pill">SPATIAL</span>
      </div>
    </div>

    <!-- Global Universal Search Bar -->
    <div class="header-search-wrap">
      <div class="search-input-box">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--text-tertiary);">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.3-4.3"></path>
        </svg>
        <input 
          type="text" 
          id="global-search-input" 
          aria-label="Search songs, artists, albums, or paste YouTube link"
          placeholder="Search any song, artist, album, or paste YouTube link..." 
          autocomplete="off"
        />
        <div class="search-engine-selector">
          <button class="engine-tab active" data-engine="all" title="Universal Full-Song Search">All</button>
          <button class="engine-tab" data-engine="saavn" title="Full 320kbps Hindi, Punjabi & Global Streams">Full HD</button>
          <button class="engine-tab" data-engine="audius" title="Audius Free Full Audio Streams">Audius</button>
        </div>
      </div>
    </div>

    <!-- Header Right Actions -->
    <div class="header-actions">
      <!-- Quick Play YouTube / Direct URL -->
      <button class="spatial-btn" id="quick-url-btn" aria-label="Stream any YouTube or Audio Link" title="Stream any YouTube or Audio Link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
        </svg>
        <span>Play Link</span>
      </button>

      <!-- Spatial Theme Selector -->
      <div class="theme-dropdown">
        <button class="spatial-icon-btn" id="theme-btn" aria-label="Change Spatial Environment Theme" title="Change Spatial Environment Theme">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="4"></circle>
            <path d="M12 2v2"></path>
            <path d="M12 20v2"></path>
            <path d="m4.93 4.93 1.41 1.41"></path>
            <path d="m17.66 17.66 1.41 1.41"></path>
            <path d="M2 12h2"></path>
            <path d="M20 12h2"></path>
            <path d="m6.34 17.66-1.41 1.41"></path>
            <path d="m19.07 4.93-1.41 1.41"></path>
          </svg>
        </button>
      </div>

      <!-- Fullscreen Toggle Button -->
      <button class="spatial-btn" id="header-fullscreen-btn" aria-label="Toggle Fullscreen Mode" title="Toggle Fullscreen Mode (F)">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="header-fs-icon">
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
        </svg>
        <span id="header-fs-text">Fullscreen</span>
      </button>

      <!-- Switch to Apple Music Player -->
      <button class="spatial-btn" id="nav-apple-music-btn" aria-label="Switch to Apple Music Player" title="Open Apple Music Player (/music)" style="background: linear-gradient(135deg, #fa243c, #d61f38); border-color: rgba(250, 36, 60, 0.55); color: #fff;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 18V5l12-2v13"></path>
          <circle cx="6" cy="18" r="3"></circle>
          <circle cx="18" cy="16" r="3"></circle>
        </svg>
        <span>Apple Music</span>
      </button>

      <!-- Spatial Soundstage Toggle -->
      <button class="spatial-icon-btn" id="nav-stage-quick-btn" aria-label="Open 3D Spatial Stage" title="Open 3D Spatial Stage">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
          <polyline points="3.29 7 12 12 20.71 7"></polyline>
          <line x1="12" y1="22" x2="12" y2="12"></line>
        </svg>
      </button>
    </div>
  `;

  const searchInput = container.querySelector('#global-search-input');
  const engineTabs = container.querySelectorAll('.engine-tab');
  let currentEngine = 'all';

  engineTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      engineTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentEngine = tab.dataset.engine;
      if (searchInput.value.trim() && typeof onSearch === 'function') {
        onSearch(searchInput.value.trim(), currentEngine);
      }
    });
  });

  let debounceTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (typeof onSearch === 'function') {
        onSearch(e.target.value.trim(), currentEngine);
      }
    }, 350);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(debounceTimer);
      if (typeof onSearch === 'function') {
        onSearch(e.target.value.trim(), currentEngine);
      }
    }
  });

  // Quick Play URL modal
  container.querySelector('#quick-url-btn').addEventListener('click', () => {
    window.openDirectUrlModal();
  });

  // Theme Selector Toggle Cycle
  const themes = ['theme-nebula', 'theme-cyberpunk', 'theme-zen', 'theme-sunset', 'theme-vision-white'];
  let currentThemeIdx = themes.indexOf(storage.getTheme());
  if (currentThemeIdx === -1) currentThemeIdx = 0;

  container.querySelector('#theme-btn').addEventListener('click', () => {
    currentThemeIdx = (currentThemeIdx + 1) % themes.length;
    const selected = themes[currentThemeIdx];
    storage.setTheme(selected);
    const names = {
      'theme-nebula': '🌌 Cosmic Nebula',
      'theme-cyberpunk': '🌆 Cyberpunk Neon',
      'theme-zen': '🌿 Emerald Zen',
      'theme-sunset': '🌅 Sunset Horizon',
      'theme-vision-white': '🪟 Vision Glass'
    };
    window.showToast(`Environment: ${names[selected]}`);
  });

  // Fullscreen Button
  const fsBtn = container.querySelector('#header-fullscreen-btn');
  if (fsBtn) {
    fsBtn.addEventListener('click', () => {
      if (typeof window.toggleFullscreen === 'function') {
        window.toggleFullscreen();
      }
    });
  }

  container.querySelector('#brand-home-btn').addEventListener('click', () => {
    window.switchView('explore');
  });

  container.querySelector('#nav-apple-music-btn')?.addEventListener('click', () => {
    window.switchView('music');
  });

  container.querySelector('#nav-stage-quick-btn').addEventListener('click', () => {
    window.switchView('stage');
  });

  const mobileMenuBtn = container.querySelector('#mobile-menu-btn');
  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
      const sb = document.getElementById('spatial-sidebar');
      if (sb) sb.classList.toggle('mobile-open');
    });
  }
}
