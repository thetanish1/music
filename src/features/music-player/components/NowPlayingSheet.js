import { iconSvg, escapeHtml } from './icons.js';
import { playerStore, REPEAT_MODES } from '../store/playerStore.js';
import { formatTime, formatRemainingTime } from '../services/timeFormat.js';
import { mpAudioEngine } from '../services/audioEngine.js';
import { renderLyricsContent, renderQueueContent, patchLyricsActiveLine } from './SideDrawer.js';
import { attachAudioVisualiser } from '../hooks/useAudioGraph.js';
import { openAddToPlaylistDialog, openTrackInfoDialog } from './ModalManager.js';
import { shareTrack } from './ContextMenu.js';

let visualizerCleanup = null;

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
    palette
  } = playerStore.state;

  container.classList.toggle('open', isNowPlayingOpen);
  container.setAttribute('aria-hidden', String(!isNowPlayingOpen));

  if (settings.accentMode === 'artwork' && palette) {
    container.style.setProperty('--mp-np-bg-start', palette.bgStart);
    container.style.setProperty('--mp-np-bg-end', palette.bgEnd);
  }

  if (!isNowPlayingOpen || !currentTrack) return;

  const isFav = playerStore.isFavourite(currentTrack.id);
  const repeatIcon = repeatMode === REPEAT_MODES.ONE ? 'repeat1' : 'repeat';
  const hasRemotePlayback = typeof HTMLMediaElement !== 'undefined' && 'remote' in HTMLMediaElement.prototype;

  container.innerHTML = `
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
            <button type="button" id="mp-np-artist-link" style="background:none;border:none;padding:0;color:rgba(255,255,255,0.75);font-size:0.98rem;cursor:pointer;text-align:left;">
              ${escapeHtml(currentTrack.artist)} — ${escapeHtml(currentTrack.album)}
            </button>
          </div>
          <button type="button" class="mp-icon-btn ${isFav ? 'active' : ''}" id="mp-np-fav-btn" aria-label="Favourite" style="color:${isFav ? '#fa243c' : '#fff'};background:rgba(255,255,255,0.12);">
            ${iconSvg('heart', 19, isFav ? 'style="fill: currentColor;"' : '')}
          </button>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <input type="range" class="mp-range" id="mp-np-scrubber" min="0" max="${Math.max(1, Math.round(duration || 100))}" value="${Math.round(currentTime || 0)}" aria-label="Seek Track" />
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:rgba(255,255,255,0.7);font-variant-numeric:tabular-nums;">
            <span id="mp-np-elapsed">${formatTime(currentTime)}</span>
            <span id="mp-np-remaining">${formatRemainingTime(currentTime, duration)}</span>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 6px;">
          <button type="button" class="mp-icon-btn ${isShuffled ? 'active' : ''}" id="mp-np-shuffle" aria-label="Shuffle" style="color:${isShuffled ? '#fa243c' : 'rgba(255,255,255,0.85)'};">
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
          <button type="button" class="mp-icon-btn ${repeatMode !== REPEAT_MODES.OFF ? 'active' : ''}" id="mp-np-repeat" aria-label="Repeat" style="color:${repeatMode !== REPEAT_MODES.OFF ? '#fa243c' : 'rgba(255,255,255,0.85)'};">
            ${iconSvg(repeatIcon, 20)}
          </button>
        </div>

        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" class="mp-icon-btn" id="mp-np-mute" aria-label="Mute" style="color:rgba(255,255,255,0.8);">
            ${iconSvg(isMuted ? 'mute' : 'volume', 17)}
          </button>
          <input type="range" class="mp-range" id="mp-np-volume" min="0" max="100" value="${Math.round((isMuted ? 0 : volume) * 100)}" aria-label="Volume" />
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <select id="mp-np-sleep-select" aria-label="Sleep Timer" style="padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.12);color:#fff;font-size:0.78rem;">
            <option value="" style="color:#111;">Sleep Timer${sleepTimer.mode ? ` (${sleepTimer.mode})` : ''}</option>
            <option value="15" style="color:#111;">15 minutes</option>
            <option value="30" style="color:#111;">30 minutes</option>
            <option value="45" style="color:#111;">45 minutes</option>
            <option value="60" style="color:#111;">60 minutes</option>
            <option value="track-end" style="color:#111;">End of track</option>
            <option value="off" style="color:#111;">Turn off timer</option>
          </select>
          <button type="button" class="mp-btn" id="mp-np-add-pl" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.2);min-height:32px;padding:4px 12px;font-size:0.78rem;">
            ${iconSvg('plus', 14)} Add to Playlist
          </button>
          <button type="button" class="mp-btn" id="mp-np-vis-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.2);min-height:32px;padding:4px 12px;font-size:0.78rem;">
            ${iconSvg('visualizer', 14)} ${settings.visualizerEnabled ? 'Hide Visualiser' : 'Visualiser'}
          </button>
          ${hasRemotePlayback ? `<button type="button" class="mp-btn" id="mp-np-output-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.2);min-height:32px;padding:4px 12px;font-size:0.78rem;">${iconSvg('cast', 14)} Output</button>` : ''}
        </div>
      </div>

      <div class="mp-np-right">
        ${settings.visualizerEnabled ? `<canvas id="mp-np-visualiser" width="480" height="56" style="width:100%;height:56px;flex-shrink:0;border-radius:12px;background:rgba(0,0,0,0.22);"></canvas>` : ''}
        <div id="mp-np-right-panel" style="flex:1;min-height:0;overflow-y:auto;"></div>
      </div>
    </div>
  `;

  const rightPanel = container.querySelector('#mp-np-right-panel');
  if (nowPlayingTab === 'queue') {
    renderQueueContent(rightPanel, currentTrack);
  } else {
    renderLyricsContent(rightPanel);
  }

  const visCanvas = container.querySelector('#mp-np-visualiser');
  if (visCanvas) {
    visualizerCleanup = attachAudioVisualiser(visCanvas);
  }

  container.querySelector('#mp-np-close-btn')?.addEventListener('click', () => playerStore.closeNowPlaying());
  container.querySelectorAll('[data-np-tab]').forEach(btn => {
    btn.addEventListener('click', () => playerStore.openNowPlaying(btn.dataset.npTab));
  });

  container.querySelector('#mp-np-share-btn')?.addEventListener('click', () => shareTrack(currentTrack));
  container.querySelector('#mp-np-info-btn')?.addEventListener('click', () => openTrackInfoDialog(currentTrack));
  container.querySelector('#mp-np-add-pl')?.addEventListener('click', () => openAddToPlaylistDialog(currentTrack));
  container.querySelector('#mp-np-artist-link')?.addEventListener('click', () => {
    playerStore.closeNowPlaying();
    playerStore.navigate('artist', currentTrack.artistId);
  });
  container.querySelector('#mp-np-fav-btn')?.addEventListener('click', () => playerStore.toggleFavourite(currentTrack.id));
  container.querySelector('#mp-np-shuffle')?.addEventListener('click', () => playerStore.toggleShuffle());
  container.querySelector('#mp-np-prev')?.addEventListener('click', () => playerStore.prev());
  container.querySelector('#mp-np-play')?.addEventListener('click', () => playerStore.togglePlay());
  container.querySelector('#mp-np-next')?.addEventListener('click', () => playerStore.next());
  container.querySelector('#mp-np-repeat')?.addEventListener('click', () => playerStore.toggleRepeat());
  container.querySelector('#mp-np-mute')?.addEventListener('click', () => playerStore.toggleMute());

  container.querySelector('#mp-np-scrubber')?.addEventListener('input', (e) => {
    playerStore.seekToSeconds(Number(e.target.value));
  });
  container.querySelector('#mp-np-volume')?.addEventListener('input', (e) => {
    playerStore.setVolume(Number(e.target.value) / 100);
  });
  container.querySelector('#mp-np-sleep-select')?.addEventListener('change', (e) => {
    const val = e.target.value;
    playerStore.setSleepTimer(val === 'off' ? null : val);
  });
  container.querySelector('#mp-np-vis-btn')?.addEventListener('click', () => {
    playerStore.updateSettings({ visualizerEnabled: !settings.visualizerEnabled });
    renderNowPlayingSheet(container);
  });
  container.querySelector('#mp-np-output-btn')?.addEventListener('click', () => {
    mpAudioEngine.activeDeck?.remote?.prompt?.().catch(() => {});
  });

  // Swipe down on mobile header/grabber to close Now Playing sheet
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
