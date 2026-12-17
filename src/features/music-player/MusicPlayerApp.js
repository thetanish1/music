import './styles/tokens.css';
import './styles/music-player.css';

import { playerStore } from './store/playerStore.js';
import { mpAudioEngine } from './services/audioEngine.js';
import { initMediaSession } from './hooks/useMediaSession.js';
import { renderSidebarNav } from './components/SidebarNav.js';
import { renderMobileTabBar } from './components/MobileTabBar.js';
import { renderMiniPlayer } from './components/MiniPlayer.js';
import { renderDesktopPlayerBar, patchDesktopBarTime } from './components/DesktopPlayerBar.js';
import { renderSideDrawer, patchLyricsActiveLine } from './components/SideDrawer.js';
import { renderNowPlayingSheet, patchNowPlayingTime, destroyNowPlayingBackground } from './components/NowPlayingSheet.js';
import { BackgroundRenderer } from './backgrounds/BackgroundRenderer.js';
import { openShortcutsDialog, closeDialog } from './components/ModalManager.js';
import { closeContextMenu } from './components/ContextMenu.js';
import { iconSvg } from './components/icons.js';

const ROUTE_LOADERS = {
  'listen-now': () => import('./pages/ListenNowPage.js').then(m => m.renderListenNowPage),
  browse: () => import('./pages/BrowsePage.js').then(m => m.renderBrowsePage),
  radio: () => import('./pages/RadioPage.js').then(m => m.renderRadioPage),
  library: () => import('./pages/LibraryPage.js').then(m => m.renderLibraryPage),
  search: () => import('./pages/SearchPage.js').then(m => m.renderSearchPage),
  artist: () => import('./pages/ArtistPage.js').then(m => m.renderArtistPage),
  album: () => import('./pages/AlbumPage.js').then(m => m.renderAlbumPage),
  playlist: () => import('./pages/PlaylistPage.js').then(m => m.renderPlaylistPage),
  settings: () => import('./pages/SettingsPage.js').then(m => m.renderSettingsPage)
};

export async function mountMusicPlayer(hostElement, { onExit } = {}) {
  if (!hostElement) return () => {};

  const shell = document.createElement('div');
  shell.className = 'mp-shell';
  shell.id = 'mp-apple-shell';
  shell.innerHTML = `
    <div id="mp-live-region" class="mp-sr-only" aria-live="polite" aria-atomic="true"></div>
    <div class="mp-ai-edge-glow" id="mp-ai-edge-glow" aria-hidden="true"></div>
    <aside class="mp-sidebar" id="mp-sidebar"></aside>
    <main class="mp-main">
      <div class="mp-main-bg-host" id="mp-main-bg-host"></div>
      <div id="mp-banner-host"></div>
      <header class="mp-topbar">
        <div class="mp-topbar-left">
          <button type="button" class="mp-icon-btn" id="mp-back-btn" aria-label="Go Back">${iconSvg('chevronLeft', 20)}</button>
          <span id="mp-topbar-title" style="font-weight:700;font-size:0.98rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Listen Now</span>
        </div>
        <div class="mp-topbar-right">
          <button type="button" class="mp-btn" id="mp-switch-aura-btn" aria-label="Back to Aura Player" title="Switch back to Aura Spatial Player" style="padding: 5px 12px; min-height: 34px; font-size: 0.78rem;">
            ${iconSvg('chevronLeft', 15)} <span>Back to Aura</span>
          </button>
          <button type="button" class="mp-icon-btn" id="mp-theme-toggle-btn" aria-label="Toggle Light or Dark Theme" title="Toggle Theme"></button>
          <button type="button" class="mp-icon-btn" id="mp-help-btn" aria-label="Keyboard Shortcuts" title="Keyboard Shortcuts (?)">${iconSvg('help', 18)}</button>
          <button type="button" class="mp-icon-btn" id="mp-settings-top-btn" aria-label="Settings" title="Settings">${iconSvg('settings', 18)}</button>
        </div>
      </header>
      <div class="mp-scroll-view" id="mp-scroll-view" tabindex="-1"></div>
    </main>
    <aside class="mp-side-drawer hidden" id="mp-side-drawer"></aside>
    <footer class="mp-desktop-bar" id="mp-desktop-bar"></footer>
    <div class="mp-mobile-mini" id="mp-mobile-mini" role="region" aria-label="Mini Player"></div>
    <nav class="mp-mobile-tabs" id="mp-mobile-tabs" aria-label="Primary Tabs"></nav>
    <section class="mp-now-playing" id="mp-now-playing" aria-label="Now Playing" aria-hidden="true"></section>
  `;

  hostElement.innerHTML = '';
  hostElement.appendChild(shell);

  const sidebarEl = shell.querySelector('#mp-sidebar');
  const scrollViewEl = shell.querySelector('#mp-scroll-view');
  const bannerHostEl = shell.querySelector('#mp-banner-host');
  const drawerEl = shell.querySelector('#mp-side-drawer');
  const desktopBarEl = shell.querySelector('#mp-desktop-bar');
  const mobileMiniEl = shell.querySelector('#mp-mobile-mini');
  const mobileTabsEl = shell.querySelector('#mp-mobile-tabs');
  const nowPlayingEl = shell.querySelector('#mp-now-playing');
  const mainBgHostEl = shell.querySelector('#mp-main-bg-host');
  const mainBgRenderer = new BackgroundRenderer(mainBgHostEl, { subtle: true });
  const themeBtnEl = shell.querySelector('#mp-theme-toggle-btn');
  const liveRegionEl = shell.querySelector('#mp-live-region');

  const routeHistory = [];
  let lastRenderedRouteKey = '';
  let pageCleanup = null;

  const mediaQueryDark = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  const resolveEffectiveTheme = () => {
    const pref = playerStore.state.settings.theme;
    if (pref === 'light' || pref === 'dark') return pref;
    return mediaQueryDark?.matches ? 'dark' : 'light';
  };

  const syncShellChrome = () => {
    const effTheme = resolveEffectiveTheme();
    shell.setAttribute('data-mp-theme', effTheme);
    shell.classList.toggle('mp-reduce-motion', Boolean(playerStore.state.settings.reduceMotion));
    shell.classList.toggle('mp-sidebar-collapsed', Boolean(playerStore.state.sidebarCollapsed));
    shell.style.setProperty('--mp-sidebar-w', `${playerStore.state.sidebarWidth}px`);
    if (themeBtnEl) {
      themeBtnEl.innerHTML = iconSvg(effTheme === 'dark' ? 'sun' : 'moon', 18);
    }

    // Dynamic accent override when artwork or active photo palette mode is active
    const curAssign = playerStore.state.currentTrack
      ? playerStore.getBackgroundAssignment(playerStore.state.currentTrack.id)
      : null;
    const bgSettings = playerStore.state.settings.backgrounds || {};
    const subtleActive = Boolean(bgSettings.enabled && bgSettings.showInMainView);
    if (subtleActive) {
      const pres = mainBgRenderer.update({
        photo: curAssign?.photo || null,
        track: playerStore.state.currentTrack,
        fallbackArtwork: playerStore.state.currentTrack?.artwork || '',
        isPlaying: playerStore.state.isPlaying,
        isLyricsActive: false,
        settings: { ...bgSettings, staticBackground: true }
      });
      if (pres?.accentHex) shell.style.setProperty('--mp-accent', pres.accentHex);
    } else {
      mainBgRenderer.update({ settings: { enabled: false } });
      const customAccent = playerStore.state.settings.accentMode === 'artwork' && playerStore.state.palette?.primary
        ? playerStore.state.palette.primary
        : null;
      if (customAccent) {
        shell.style.setProperty('--mp-accent', customAccent);
      } else {
        shell.style.removeProperty('--mp-accent');
      }
    }
  };

  const renderBanners = () => {
    const { isOnline, errorBanner, autoplayBlocked, previewEndedPrompt } = playerStore.state;
    const html = [];
    if (!isOnline) {
      html.push(`<div class="mp-offline-banner" role="status"><span>You are offline. Downloaded tracks remain playable from local cache.</span></div>`);
    }
    if (errorBanner) {
      html.push(`<div class="mp-error-banner" role="alert"><span>${errorBanner}</span><button type="button" class="mp-icon-btn" id="mp-dismiss-err" aria-label="Dismiss error" style="color:#fff;">${iconSvg('close', 16)}</button></div>`);
    }
    if (autoplayBlocked) {
      html.push(`<div class="mp-offline-banner" role="status"><span>Browser paused automatic playback. Tap Play to start listening.</span></div>`);
    }
    if (previewEndedPrompt) {
      const extUrl = previewEndedPrompt.track?.externalUrl || 'https://music.apple.com/in';
      html.push(`
        <div class="mp-preview-banner" id="mp-preview-end-banner" role="status">
          <span>${previewEndedPrompt.message}</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="mp-btn mp-btn-primary" id="mp-preview-signin-btn">Sign in to Apple Music</button>
            <a class="mp-btn" href="${extUrl}" target="_blank" rel="noopener noreferrer">Open in Apple Music</a>
            <button type="button" class="mp-icon-btn" id="mp-preview-dismiss-btn" aria-label="Dismiss">${iconSvg('close', 16)}</button>
          </div>
        </div>
      `);
    }
    bannerHostEl.innerHTML = html.join('');
    bannerHostEl.querySelector('#mp-dismiss-err')?.addEventListener('click', () => playerStore.dismissError());
    bannerHostEl.querySelector('#mp-preview-signin-btn')?.addEventListener('click', () => playerStore.signInAppleMusic());
    bannerHostEl.querySelector('#mp-preview-dismiss-btn')?.addEventListener('click', () => playerStore.dismissPreviewPrompt());
  };

  const renderCurrentRoute = async () => {
    const { route, routeParam } = playerStore.state;
    const key = `${route}:${routeParam ?? ''}`;
    if (key === lastRenderedRouteKey) return;
    lastRenderedRouteKey = key;

    if (routeHistory[routeHistory.length - 1]?.route !== route || routeHistory[routeHistory.length - 1]?.routeParam !== routeParam) {
      routeHistory.push({ route, routeParam });
    }

    if (typeof pageCleanup === 'function') {
      pageCleanup();
      pageCleanup = null;
    }

    const titles = {
      'listen-now': 'Listen Now',
      browse: 'Browse',
      radio: 'Radio',
      library: 'Library',
      search: 'Search',
      artist: 'Artist',
      album: 'Album',
      playlist: 'Playlist',
      settings: 'Settings'
    };
    const topTitle = shell.querySelector('#mp-topbar-title');
    if (topTitle) topTitle.textContent = titles[route] || 'Music';

    const loader = ROUTE_LOADERS[route] || ROUTE_LOADERS['listen-now'];
    const renderFn = await loader();
    pageCleanup = await renderFn(scrollViewEl, routeParam);
    scrollViewEl.scrollTop = 0;
  };

  await playerStore.init();
  syncShellChrome();
  renderBanners();
  renderSidebarNav(sidebarEl, onExit);
  renderMobileTabBar(mobileTabsEl);
  renderMiniPlayer(mobileMiniEl);
  renderDesktopPlayerBar(desktopBarEl);
  renderSideDrawer(drawerEl);
  renderNowPlayingSheet(nowPlayingEl);
  await renderCurrentRoute();

  const cleanupMediaSession = initMediaSession();

  const onThemeChange = () => syncShellChrome();
  mediaQueryDark?.addEventListener?.('change', onThemeChange);

  shell.querySelector('#mp-back-btn')?.addEventListener('click', () => {
    if (routeHistory.length > 1) {
      routeHistory.pop();
      const prev = routeHistory.pop();
      playerStore.navigate(prev.route, prev.routeParam);
    } else if (typeof onExit === 'function') {
      onExit();
    }
  });

  shell.querySelector('#mp-switch-aura-btn')?.addEventListener('click', () => {
    if (typeof onExit === 'function') onExit();
  });

  themeBtnEl?.addEventListener('click', () => {
    const cur = resolveEffectiveTheme();
    playerStore.updateSettings({ theme: cur === 'dark' ? 'light' : 'dark' });
  });
  shell.querySelector('#mp-help-btn')?.addEventListener('click', () => openShortcutsDialog());
  shell.querySelector('#mp-settings-top-btn')?.addEventListener('click', () => playerStore.navigate('settings'));

  const unsub = playerStore.subscribe((state, keys) => {
    // High-frequency time updates only patch numeric labels/sliders/lyrics highlight
    if (keys.length === 1 && keys[0] === 'time') {
      patchDesktopBarTime(desktopBarEl);
      patchNowPlayingTime(nowPlayingEl);
      if (state.isSidePanelOpen && state.sidePanelTab === 'lyrics') {
        patchLyricsActiveLine(drawerEl);
      }
      return;
    }

    syncShellChrome();
    renderBanners();

    if (keys.includes('playback-state')) {
      const aiGlow = shell.querySelector('#mp-ai-edge-glow');
      if (aiGlow) {
        aiGlow.classList.toggle('is-playing', Boolean(state.isPlaying));
        aiGlow.classList.remove('is-pulse');
        void aiGlow.offsetWidth;
        aiGlow.classList.add('is-pulse');
        clearTimeout(aiGlow._pulseTimer);
        aiGlow._pulseTimer = setTimeout(() => aiGlow.classList.remove('is-pulse'), 1350);
      }
      desktopBarEl?.classList.toggle('mp-ai-active', Boolean(state.isPlaying));
      desktopBarEl?.classList.remove('mp-ai-pulse');
      void desktopBarEl?.offsetWidth;
      desktopBarEl?.classList.add('mp-ai-pulse');
      clearTimeout(desktopBarEl?._pulseTimer);
      if (desktopBarEl) {
        desktopBarEl._pulseTimer = setTimeout(() => desktopBarEl.classList.remove('mp-ai-pulse'), 1350);
      }
    }

    if (keys.includes('track') && state.currentTrack && liveRegionEl) {
      liveRegionEl.textContent = `Now playing: ${state.currentTrack.title} by ${state.currentTrack.artist}`;
    }

    if (keys.some(k => ['route', 'library-tab', 'playlists', 'sidebar'].includes(k))) {
      renderSidebarNav(sidebarEl, onExit);
      renderMobileTabBar(mobileTabsEl);
    }

    if (keys.includes('route')) {
      renderCurrentRoute();
    }

    if (keys.some(k => ['track', 'playback-state', 'volume', 'shuffle', 'repeat', 'sleep', 'favourites', 'side-panel'].includes(k))) {
      renderDesktopPlayerBar(desktopBarEl);
      renderMiniPlayer(mobileMiniEl);
    }

    if (keys.some(k => ['side-panel', 'queue', 'track', 'lyrics', 'history'].includes(k))) {
      renderSideDrawer(drawerEl);
    }

    if (keys.some(k => ['now-playing', 'track', 'playback-state', 'lyrics', 'queue', 'favourites', 'shuffle', 'repeat', 'volume', 'sleep', 'palette', 'settings', 'backgrounds'].includes(k))) {
      renderNowPlayingSheet(nowPlayingEl);
    }
  });

  // Global Keyboard Shortcuts while Music Player is active
  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }

    if (e.key === '?' || (e.shiftKey && e.key === '/')) {
      e.preventDefault();
      openShortcutsDialog();
    } else if (e.key === 'Escape') {
      closeContextMenu();
      if (document.querySelector('.mp-modal-backdrop')) {
        closeDialog();
      } else if (playerStore.state.isNowPlayingOpen) {
        playerStore.closeNowPlaying();
      }
    } else if (e.code === 'Space') {
      e.preventDefault();
      playerStore.togglePlay();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      if (e.shiftKey) playerStore.next();
      else playerStore.seekBy(5);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      if (e.shiftKey) playerStore.prev();
      else playerStore.seekBy(-5);
    } else if (e.code === 'ArrowUp') {
      e.preventDefault();
      playerStore.setVolume(playerStore.state.volume + 0.08);
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      playerStore.setVolume(playerStore.state.volume - 0.08);
    } else if (e.key === 'm' || e.key === 'M') {
      playerStore.toggleMute();
    } else if (e.key === 's' || e.key === 'S') {
      playerStore.toggleShuffle();
    } else if (e.key === 'r' || e.key === 'R') {
      playerStore.toggleRepeat();
    } else if (e.key === 'l' || e.key === 'L') {
      if (window.innerWidth < 768) playerStore.openNowPlaying('lyrics');
      else playerStore.toggleSidePanel('lyrics');
    } else if (e.key === 'q' || e.key === 'Q') {
      if (window.innerWidth < 768) playerStore.openNowPlaying('queue');
      else playerStore.toggleSidePanel('queue');
    } else if (e.key === 'f' || e.key === 'F') {
      if (playerStore.state.isNowPlayingOpen) playerStore.closeNowPlaying();
      else playerStore.openNowPlaying('artwork');
    } else if (e.key === '/') {
      e.preventDefault();
      playerStore.navigate('search');
      setTimeout(() => shell.querySelector('#mp-search-input')?.focus(), 80);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return () => {
    unsub();
    cleanupMediaSession();
    mediaQueryDark?.removeEventListener?.('change', onThemeChange);
    window.removeEventListener('keydown', onKeyDown);
    if (typeof pageCleanup === 'function') pageCleanup();
    destroyNowPlayingBackground();
    mainBgRenderer.destroy();
    closeContextMenu();
    closeDialog();
    mpAudioEngine.pause();
    shell.remove();
  };
}
