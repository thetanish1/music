import { iconSvg, escapeHtml } from './icons.js';
import { playerStore, REPEAT_MODES } from '../store/playerStore.js';
import { formatTime, formatRemainingTime } from '../services/timeFormat.js';
import { mpAudioEngine } from '../services/audioEngine.js';
import { renderLyricsContent, renderQueueContent, patchLyricsActiveLine } from './SideDrawer.js';
import { attachAudioVisualiser } from '../hooks/useAudioGraph.js';
import { openAddToPlaylistDialog, openTrackInfoDialog } from './ModalManager.js';
import { shareTrack } from './ContextMenu.js';
import { BackgroundRenderer } from '../backgrounds/BackgroundRenderer.js';
import { buildSongThemeProfile } from '../backgrounds/songProfile.js';

let visualizerCleanup = null;
let npBgRenderer = null;

export function destroyNowPlayingBackground() {
  if (npBgRenderer) {
    npBgRenderer.destroy();
    npBgRenderer = null;
  }
  if (typeof visualizerCleanup === 'function') {
    visualizerCleanup();
    visualizerCleanup = null;
  }
}

export function renderNowPlayingSheet(container) {
  if (typeof visualizerCleanup === 'function') {
    visualizerCleanup();
    visualizerCleanup = null;
  }

  const {
    isNowPlayingOpen,
    nowPlayingTab,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    sleepTimer,
    settings,
    palette,
    queue,
    queueIndex
  } = playerStore.state;

  container.classList.toggle('open', isNowPlayingOpen);
  container.setAttribute('aria-hidden', String(!isNowPlayingOpen));

  if (settings.accentMode === 'artwork' && palette) {
    container.style.setProperty('--mp-np-bg-start', palette.bgStart);
    container.style.setProperty('--mp-np-bg-end', palette.bgEnd);
  }

  // Ensure persistent dual-layer background host and UI host live inside .mp-now-playing
  let bgHost = container.querySelector('#mp-np-bg-host');
  let uiHost = container.querySelector('#mp-np-ui-host');
  if (!bgHost || !uiHost) {
    container.innerHTML = `<div class="mp-np-bg-host" id="mp-np-bg-host"></div><div class="mp-np-ui-host" id="mp-np-ui-host"></div>`;
    bgHost = container.querySelector('#mp-np-bg-host');
    uiHost = container.querySelector('#mp-np-ui-host');
  }

  if (!npBgRenderer) {
    npBgRenderer = new BackgroundRenderer(bgHost, { subtle: false });
  }

  const assignment = currentTrack ? playerStore.getBackgroundAssignment(currentTrack.id) : null;
  const assignedPhoto = assignment?.photo || null;
  const songProf = currentTrack ? buildSongThemeProfile(currentTrack) : null;

  const presentation = npBgRenderer.update({
    photo: assignedPhoto,
    track: currentTrack,
    fallbackArtwork: currentTrack?.artwork || '',
    isPlaying,
    isLyricsActive: nowPlayingTab === 'lyrics' || window.innerWidth >= 1024,
    isEnergeticTrack: Boolean(songProf?.isEnergetic),
    settings: settings.backgrounds || {}
  });

  // Preload next track's background photo so next skip has zero blank flash
  const nextTrack = queue[queueIndex + 1];
  const nextAssign = nextTrack ? playerStore.getBackgroundAssignment(nextTrack.id) : null;
  if (nextAssign?.photo) {
    npBgRenderer.preloadNextPhoto(nextAssign.photo);
  }

  // Tint Now Playing accent from active background palette
  if (presentation?.accentHex && settings.backgrounds?.enabled) {
    container.style.setProperty('--mp-accent', presentation.accentHex);
  } else {
    container.style.removeProperty('--mp-accent');
  }

  if (!isNowPlayingOpen || !currentTrack) return;

  const isFav = playerStore.isFavourite(currentTrack.id);
  const isLocked = Boolean(assignment?.locked);
  const repeatIcon = repeatMode === REPEAT_MODES.ONE ? 'repeat1' : 'repeat';
  const hasRemotePlayback = typeof HTMLMediaElement !== 'undefined' && 'remote' in HTMLMediaElement.prototype;

  uiHost.innerHTML = `
    <div class="mp-np-grabber" id="mp-np-grabber"></div>
    <div class="mp-np-header">
      <button type="button" class="mp-icon-btn" id="mp-np-close-btn" aria-label="Close Now Playing" style="color:#ffffff;">
        ${iconSvg('chevronDown', 24)}
      </button>
      <div class="mp-segmented" style="background:rgba(255,255,255,0.14);">
        <button type="button" class="mp-seg-btn ${nowPlayingTab === 'artwork' ? 'active' : ''}" data-np-tab="artwork" style="${nowPlayingTab === 'artwork' ? 'background:#fff;color:#111;' : 'color:#fff;'}">Now Playing</button>
        <button type="button" class="mp-seg-btn ${nowPlayingTab === 'lyrics' ? 'active' : ''}" data-np-tab="lyrics" style="${nowPlayingTab === 'lyrics' ? 'background:#fff;color:#111;' : 'color:#fff;'}">Lyrics</button>
        <button type="button" class="mp-seg-btn ${nowPlayingTab === 'queue' ? 'active' : ''}" data-np-tab="queue" style="${nowPlayingTab === 'queue' ? 'background:#fff;color:#111;' : 'color:#fff;'}">Queue</button>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <button type="button" class="mp-icon-btn" id="mp-np-share-btn" aria-label="Share Track" style="color:#fff;">${iconSvg('share', 18)}</button>
        <button type="button" class="mp-icon-btn" id="mp-np-info-btn" aria-label="Track Info" style="color:#fff;">${iconSvg('more', 20)}</button>
      </div>
    </div>

    <div class="mp-np-body">
      <div class="mp-np-left">
        <div class="mp-np-art-wrap ${isPlaying ? 'playing' : 'paused'}">
          <img src="${escapeHtml(currentTrack.artwork)}" alt="${escapeHtml(currentTrack.title)}" />
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="min-width:0;flex:1;">
            <div style="font-size:1.3rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentTrack.title)}</div>
            <button type="button" id="mp-np-artist-link" style="background:none;border:none;padding:0;color:rgba(255,255,255,0.8);font-size:0.98rem;cursor:pointer;text-align:left;">
              ${escapeHtml(currentTrack.artist)} — ${escapeHtml(currentTrack.album)}
            </button>
          </div>
          <button type="button" class="mp-icon-btn ${isFav ? 'active' : ''}" id="mp-np-fav-btn" aria-label="Favourite" style="color:${isFav ? 'var(--mp-accent)' : '#fff'};background:rgba(255,255,255,0.14);">
            ${iconSvg('heart', 19, isFav ? 'style="fill: currentColor;"' : '')}
          </button>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <input type="range" class="mp-range" id="mp-np-scrubber" min="0" max="${Math.max(1, Math.round(duration || 100))}" value="${Math.round(currentTime || 0)}" aria-label="Seek Track" />
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:rgba(255,255,255,0.78);font-variant-numeric:tabular-nums;">
            <span id="mp-np-elapsed">${formatTime(currentTime)}</span>
            <span id="mp-np-remaining">${formatRemainingTime(currentTime, duration)}</span>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 6px;">
          <button type="button" class="mp-icon-btn ${isShuffled ? 'active' : ''}" id="mp-np-shuffle" aria-label="Shuffle" style="color:${isShuffled ? 'var(--mp-accent)' : 'rgba(255,255,255,0.88)'};">
            ${iconSvg('shuffle', 20)}
          </button>
          <button type="button" class="mp-icon-btn" id="mp-np-prev" aria-label="Previous" style="color:#fff;">
            ${iconSvg('prev', 28)}
          </button>
          <button type="button" class="mp-play-circle" id="mp-np-play" aria-label="${isPlaying ? 'Pause' : 'Play'}" style="width:62px;height:62px;background:#fff;color:#111;">
            ${iconSvg(isPlaying ? 'pause' : 'play', 28, isPlaying ? '' : 'style="fill: currentColor;"')}
          </button>
          <button type="button" class="mp-icon-btn" id="mp-np-next" aria-label="Next" style="color:#fff;">
            ${iconSvg('next', 28)}
          </button>
          <button type="button" class="mp-icon-btn ${repeatMode !== REPEAT_MODES.OFF ? 'active' : ''}" id="mp-np-repeat" aria-label="Repeat" style="color:${repeatMode !== REPEAT_MODES.OFF ? 'var(--mp-accent)' : 'rgba(255,255,255,0.88)'};">
            ${iconSvg(repeatIcon, 20)}
          </button>
        </div>

        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" class="mp-icon-btn" id="mp-np-mute" aria-label="Mute" style="color:rgba(255,255,255,0.85);">
            ${iconSvg(isMuted ? 'mute' : 'volume', 17)}
          </button>
          <input type="range" class="mp-range" id="mp-np-volume" min="0" max="100" value="${Math.round((isMuted ? 0 : volume) * 100)}" aria-label="Volume" />
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <select id="mp-np-sleep-select" aria-label="Sleep Timer" style="padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.14);color:#fff;font-size:0.78rem;">
            <option value="" style="color:#111;">Sleep Timer${sleepTimer.mode ? ` (${sleepTimer.mode})` : ''}</option>
            <option value="15" style="color:#111;">15 minutes</option>
            <option value="30" style="color:#111;">30 minutes</option>
            <option value="45" style="color:#111;">45 minutes</option>
            <option value="60" style="color:#111;">60 minutes</option>
            <option value="track-end" style="color:#111;">End of track</option>
            <option value="off" style="color:#111;">Turn off timer</option>
          </select>
          ${assignedPhoto ? `
            <button type="button" class="mp-btn" id="mp-np-lock-bg-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.22);min-height:32px;padding:4px 12px;font-size:0.78rem;">
              ${isLocked ? 'Unlock Photo' : 'Lock Photo'}
            </button>
          ` : ''}
          <button type="button" class="mp-btn" id="mp-np-reshuffle-bg-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.22);min-height:32px;padding:4px 12px;font-size:0.78rem;">
            Reshuffle BG
          </button>
          <button type="button" class="mp-btn" id="mp-np-add-pl" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.22);min-height:32px;padding:4px 12px;font-size:0.78rem;">
            ${iconSvg('plus', 14)} Playlist
          </button>
          <button type="button" class="mp-btn" id="mp-np-vis-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.22);min-height:32px;padding:4px 12px;font-size:0.78rem;">
            ${iconSvg('visualizer', 14)} ${settings.visualizerEnabled ? 'Hide Vis' : 'Visualiser'}
          </button>
          ${hasRemotePlayback ? `<button type="button" class="mp-btn" id="mp-np-output-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.22);min-height:32px;padding:4px 12px;font-size:0.78rem;">${iconSvg('cast', 14)} Output</button>` : ''}
        </div>
      </div>

      <div class="mp-np-right">
        ${settings.visualizerEnabled ? `<canvas id="mp-np-visualiser" width="480" height="56" style="width:100%;height:56px;flex-shrink:0;border-radius:12px;background:rgba(0,0,0,0.28);"></canvas>` : ''}
        <div id="mp-np-right-panel" style="flex:1;min-height:0;overflow-y:auto;"></div>
      </div>
    </div>
  `;

  const rightPanel = uiHost.querySelector('#mp-np-right-panel');
  if (nowPlayingTab === 'queue') {
    renderQueueContent(rightPanel, currentTrack);
  } else {
    renderLyricsContent(rightPanel);
  }

  const visCanvas = uiHost.querySelector('#mp-np-visualiser');
  if (visCanvas) {
    visualizerCleanup = attachAudioVisualiser(visCanvas);
  }

  uiHost.querySelector('#mp-np-close-btn')?.addEventListener('click', () => playerStore.closeNowPlaying());
  uiHost.querySelectorAll('[data-np-tab]').forEach(btn => {
    btn.addEventListener('click', () => playerStore.openNowPlaying(btn.dataset.npTab));
  });

  uiHost.querySelector('#mp-np-share-btn')?.addEventListener('click', () => shareTrack(currentTrack));
  uiHost.querySelector('#mp-np-info-btn')?.addEventListener('click', () => openTrackInfoDialog(currentTrack));
  uiHost.querySelector('#mp-np-add-pl')?.addEventListener('click', () => openAddToPlaylistDialog(currentTrack));
  uiHost.querySelector('#mp-np-lock-bg-btn')?.addEventListener('click', () => {
    if (!assignedPhoto) return;
    if (isLocked) playerStore.unlockBackground(currentTrack.id);
    else playerStore.lockBackground(currentTrack.id, assignedPhoto.id);
  });
  uiHost.querySelector('#mp-np-reshuffle-bg-btn')?.addEventListener('click', () => playerStore.reshuffleBackgrounds());
  uiHost.querySelector('#mp-np-artist-link')?.addEventListener('click', () => {
    playerStore.closeNowPlaying();
    playerStore.navigate('artist', currentTrack.artistId);
  });
  uiHost.querySelector('#mp-np-fav-btn')?.addEventListener('click', () => playerStore.toggleFavourite(currentTrack.id));
  uiHost.querySelector('#mp-np-shuffle')?.addEventListener('click', () => playerStore.toggleShuffle());
  uiHost.querySelector('#mp-np-prev')?.addEventListener('click', () => playerStore.prev());
  uiHost.querySelector('#mp-np-play')?.addEventListener('click', () => playerStore.togglePlay());
  uiHost.querySelector('#mp-np-next')?.addEventListener('click', () => playerStore.next());
  uiHost.querySelector('#mp-np-repeat')?.addEventListener('click', () => playerStore.toggleRepeat());
  uiHost.querySelector('#mp-np-mute')?.addEventListener('click', () => playerStore.toggleMute());

  uiHost.querySelector('#mp-np-scrubber')?.addEventListener('input', (e) => {
    playerStore.seekToSeconds(Number(e.target.value));
  });
  uiHost.querySelector('#mp-np-volume')?.addEventListener('input', (e) => {
    playerStore.setVolume(Number(e.target.value) / 100);
  });
  uiHost.querySelector('#mp-np-sleep-select')?.addEventListener('change', (e) => {
    const val = e.target.value;
    playerStore.setSleepTimer(val === 'off' ? null : val);
  });
  uiHost.querySelector('#mp-np-vis-btn')?.addEventListener('click', () => {
    playerStore.updateSettings({ visualizerEnabled: !settings.visualizerEnabled });
    renderNowPlayingSheet(container);
  });
  uiHost.querySelector('#mp-np-output-btn')?.addEventListener('click', () => {
    mpAudioEngine.activeDeck?.remote?.prompt?.().catch(() => {});
  });

  // Swipe down on mobile to close Now Playing sheet
  let swipeStartY = 0;
  container.ontouchstart = (e) => { swipeStartY = e.touches?.[0]?.clientY || 0; };
  container.ontouchend = (e) => {
    const dy = (e.changedTouches?.[0]?.clientY || 0) - swipeStartY;
    if (dy > 90 && container.scrollTop <= 5) {
      playerStore.closeNowPlaying();
    }
  };
}

export function patchNowPlayingTime(container) {
  const { currentTime, duration } = playerStore.state;
  const elapsed = container.querySelector('#mp-np-elapsed');
  const rem = container.querySelector('#mp-np-remaining');
  const scrubber = container.querySelector('#mp-np-scrubber');
  if (elapsed) elapsed.textContent = formatTime(currentTime);
  if (rem) rem.textContent = formatRemainingTime(currentTime, duration);
  if (scrubber) {
    scrubber.max = String(Math.max(1, Math.round(duration || 100)));
    scrubber.value = String(Math.round(currentTime || 0));
  }
  const rightPanel = container.querySelector('#mp-np-right-panel');
  if (rightPanel) patchLyricsActiveLine(rightPanel);
}
