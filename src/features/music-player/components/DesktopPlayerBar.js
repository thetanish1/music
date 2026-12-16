import { iconSvg, escapeHtml } from './icons.js';
import { playerStore, REPEAT_MODES } from '../store/playerStore.js';
import { formatTime, formatRemainingTime } from '../services/timeFormat.js';
import { mpAudioEngine } from '../services/audioEngine.js';

export function renderDesktopPlayerBar(container) {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    isSidePanelOpen,
    sidePanelTab,
    sleepTimer
  } = playerStore.state;

  const isFav = currentTrack ? playerStore.isFavourite(currentTrack.id) : false;
  const repeatIcon = repeatMode === REPEAT_MODES.ONE ? 'repeat1' : 'repeat';
  const hasRemotePlayback = typeof HTMLMediaElement !== 'undefined' && 'remote' in HTMLMediaElement.prototype;

  container.innerHTML = `
    <div class="mp-bar-left">
      <img class="mp-bar-art" id="mp-bar-art" src="${escapeHtml(currentTrack?.artwork || '')}" alt="${escapeHtml(currentTrack?.title || 'Now Playing')}" />
      <div class="mp-bar-meta">
        <div class="mp-bar-title" id="mp-bar-title">${escapeHtml(currentTrack?.title || 'Select a track')}</div>
        <div class="mp-bar-artist" id="mp-bar-artist">${escapeHtml(currentTrack?.artist || 'Music Library')}</div>
      </div>
      <button type="button" class="mp-icon-btn ${isFav ? 'active' : ''}" id="mp-bar-fav-btn" aria-label="Favourite current track">
        ${iconSvg('heart', 17, isFav ? 'style="fill: currentColor;"' : '')}
      </button>
    </div>

    <div class="mp-bar-center">
      <div class="mp-transport-row">
        <button type="button" class="mp-icon-btn ${isShuffled ? 'active' : ''}" id="mp-bar-shuffle" aria-label="Toggle Shuffle" aria-pressed="${isShuffled}">
          ${iconSvg('shuffle', 16)}
        </button>
        <button type="button" class="mp-icon-btn" id="mp-bar-back10" aria-label="Rewind 10 seconds" title="-10s">
          ${iconSvg('back10', 16)}
        </button>
        <button type="button" class="mp-icon-btn" id="mp-bar-prev" aria-label="Previous Track">
          ${iconSvg('prev', 18)}
        </button>
        <button type="button" class="mp-play-circle" id="mp-bar-play" aria-label="${isPlaying ? 'Pause' : 'Play'}">
          ${iconSvg(isPlaying ? 'pause' : 'play', 18, isPlaying ? '' : 'style="fill: currentColor;"')}
        </button>
        <button type="button" class="mp-icon-btn" id="mp-bar-next" aria-label="Next Track">
          ${iconSvg('next', 18)}
        </button>
        <button type="button" class="mp-icon-btn" id="mp-bar-fwd10" aria-label="Forward 10 seconds" title="+10s">
          ${iconSvg('fwd10', 16)}
        </button>
        <button type="button" class="mp-icon-btn ${repeatMode !== REPEAT_MODES.OFF ? 'active' : ''}" id="mp-bar-repeat" aria-label="Repeat mode: ${repeatMode}">
          ${iconSvg(repeatIcon, 16)}
        </button>
      </div>

      <div class="mp-scrubber-row">
        <span class="mp-time-txt" id="mp-bar-elapsed">${formatTime(currentTime)}</span>
        <input
          type="range"
          class="mp-range"
          id="mp-bar-scrubber"
          min="0"
          max="${Math.max(1, Math.round(duration || 100))}"
          value="${Math.round(currentTime || 0)}"
          aria-label="Seek position"
          aria-valuemin="0"
          aria-valuemax="${Math.max(1, Math.round(duration || 100))}"
          aria-valuenow="${Math.round(currentTime || 0)}"
        />
        <span class="mp-time-txt" id="mp-bar-remaining" style="text-align:right;">${formatRemainingTime(currentTime, duration)}</span>
      </div>
    </div>

    <div class="mp-bar-right">
      ${sleepTimer.mode ? `<span style="font-size:0.72rem;padding:3px 8px;border-radius:999px;background:var(--mp-accent-soft);color:var(--mp-accent);font-weight:700;">${sleepTimer.mode === 'track-end' ? 'End' : formatTime(sleepTimer.remainingSeconds)}</span>` : ''}
      <div class="mp-vol-wrap">
        <button type="button" class="mp-icon-btn" id="mp-bar-mute" aria-label="${isMuted ? 'Unmute' : 'Mute'}">
          ${iconSvg(isMuted ? 'mute' : 'volume', 17)}
        </button>
        <input type="range" class="mp-range" id="mp-bar-volume" min="0" max="100" value="${Math.round((isMuted ? 0 : volume) * 100)}" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((isMuted ? 0 : volume) * 100)}" />
      </div>
      ${hasRemotePlayback ? `<button type="button" class="mp-icon-btn" id="mp-bar-output" aria-label="Audio output device" title="Select output">${iconSvg('cast', 17)}</button>` : ''}
      <button type="button" class="mp-icon-btn ${isSidePanelOpen && sidePanelTab === 'lyrics' ? 'active' : ''}" id="mp-bar-lyrics" aria-label="Toggle Lyrics Panel">
        ${iconSvg('lyrics', 17)}
      </button>
      <button type="button" class="mp-icon-btn ${isSidePanelOpen && sidePanelTab === 'queue' ? 'active' : ''}" id="mp-bar-queue" aria-label="Toggle Queue Panel">
        ${iconSvg('queue', 17)}
      </button>
      <button type="button" class="mp-icon-btn" id="mp-bar-expand" aria-label="Open Fullscreen Now Playing">
        ${iconSvg('fullscreen', 17)}
      </button>
    </div>
  `;

  container.querySelector('#mp-bar-art')?.addEventListener('click', () => playerStore.openNowPlaying('artwork'));
  container.querySelector('#mp-bar-fav-btn')?.addEventListener('click', () => currentTrack && playerStore.toggleFavourite(currentTrack.id));
  container.querySelector('#mp-bar-shuffle')?.addEventListener('click', () => playerStore.toggleShuffle());
  container.querySelector('#mp-bar-back10')?.addEventListener('click', () => playerStore.seekBy(-10));
  container.querySelector('#mp-bar-prev')?.addEventListener('click', () => playerStore.prev());
  container.querySelector('#mp-bar-play')?.addEventListener('click', () => playerStore.togglePlay());
  container.querySelector('#mp-bar-next')?.addEventListener('click', () => playerStore.next());
  container.querySelector('#mp-bar-fwd10')?.addEventListener('click', () => playerStore.seekBy(10));
  container.querySelector('#mp-bar-repeat')?.addEventListener('click', () => playerStore.toggleRepeat());
  container.querySelector('#mp-bar-mute')?.addEventListener('click', () => playerStore.toggleMute());
  container.querySelector('#mp-bar-lyrics')?.addEventListener('click', () => playerStore.toggleSidePanel('lyrics'));
  container.querySelector('#mp-bar-queue')?.addEventListener('click', () => playerStore.toggleSidePanel('queue'));
  container.querySelector('#mp-bar-expand')?.addEventListener('click', () => playerStore.openNowPlaying('artwork'));

  container.querySelector('#mp-bar-scrubber')?.addEventListener('input', (e) => {
    playerStore.seekToSeconds(Number(e.target.value));
  });

  container.querySelector('#mp-bar-volume')?.addEventListener('input', (e) => {
    playerStore.setVolume(Number(e.target.value) / 100);
  });

  container.querySelector('#mp-bar-output')?.addEventListener('click', () => {
    const deck = mpAudioEngine.activeDeck;
    if (deck?.remote?.prompt) {
      deck.remote.prompt().catch(() => {});
    }
  });
}

export function patchDesktopBarTime(container) {
  const { currentTime, duration } = playerStore.state;
  const elapsedEl = container.querySelector('#mp-bar-elapsed');
  const remEl = container.querySelector('#mp-bar-remaining');
  const scrubber = container.querySelector('#mp-bar-scrubber');
  if (elapsedEl) elapsedEl.textContent = formatTime(currentTime);
  if (remEl) remEl.textContent = formatRemainingTime(currentTime, duration);
  if (scrubber) {
    scrubber.max = String(Math.max(1, Math.round(duration || 100)));
    scrubber.value = String(Math.round(currentTime || 0));
    scrubber.setAttribute('aria-valuenow', String(Math.round(currentTime || 0)));
  }
}
