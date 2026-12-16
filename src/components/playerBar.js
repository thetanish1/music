// Spatial Player Dock Component: Full controls, scrubber, volume, 8D audio, and sidecar triggers
import { audioEngine, REPEAT_MODES } from '../audio/audioEngine.js';
import { spatialAudio } from '../audio/spatialAudio.js';
import { storage } from '../services/storage.js';

export function renderPlayerBar(container, onToggleSidecarTab) {
  container.innerHTML = `
    <!-- Left Track Metadata -->
    <div class="player-track-info" id="player-track-info">
      <div class="player-artwork-wrap" id="player-art-btn" title="Open Spatial Stage">
        <img 
          src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80" 
          alt="Current Artwork" 
          class="player-artwork" 
          id="player-dock-art"
        />
        <div class="player-artwork-glow" id="player-dock-art-glow"></div>
      </div>
      <div class="player-meta">
        <div class="player-title" id="player-dock-title">Select a song to play</div>
        <div class="player-artist" id="player-dock-artist">Aura Spatial Sound</div>
        <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
          <span class="player-badge" id="player-dock-source" style="display: none;"></span>
        </div>
      </div>
      <button class="player-like-btn" id="player-dock-like-btn" aria-label="Like Track" title="Like Track">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
        </svg>
      </button>
    </div>

    <!-- Center Playback Controls & Scrubber -->
    <div class="player-controls-container">
      <div class="player-button-row">
        <!-- Shuffle -->
        <button class="spatial-icon-btn" id="ctrl-shuffle-btn" aria-label="Toggle Shuffle" title="Toggle Shuffle">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="16 3 21 3 21 8"></polyline>
            <line x1="4" y1="20" x2="21" y2="3"></line>
            <polyline points="21 16 21 21 16 21"></polyline>
            <line x1="15" y1="15" x2="21" y2="21"></line>
            <line x1="4" y1="4" x2="9" y2="9"></line>
          </svg>
        </button>

        <!-- Previous -->
        <button class="spatial-icon-btn" id="ctrl-prev-btn" aria-label="Previous Track" title="Previous Track">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="19 20 9 12 19 4 19 20"></polygon>
            <line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" stroke-width="2.5"></line>
          </svg>
        </button>

        <!-- Play / Pause -->
        <button class="play-pause-btn" id="ctrl-play-pause-btn" aria-label="Play or Pause" title="Play / Pause">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" id="play-pause-icon">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
        </button>

        <!-- Next -->
        <button class="spatial-icon-btn" id="ctrl-next-btn" aria-label="Next Track" title="Next Track">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 4 15 12 5 20 5 4"></polygon>
            <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" stroke-width="2.5"></line>
          </svg>
        </button>

        <!-- Repeat -->
        <button class="spatial-icon-btn active" id="ctrl-repeat-btn" aria-label="Toggle Repeat Mode" title="Toggle Repeat Mode">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="repeat-icon">
            <polyline points="17 1 21 5 17 9"></polyline>
            <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
            <polyline points="7 23 3 19 7 15"></polyline>
            <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
          </svg>
        </button>
      </div>

      <!-- Scrubber -->
      <div class="player-scrubber-row">
        <span class="scrubber-time" id="scrubber-curr-time">0:00</span>
        <div class="scrubber-track-wrap" id="scrubber-wrap">
          <div class="scrubber-track">
            <div class="scrubber-progress" id="scrubber-progress"></div>
            <div class="scrubber-thumb" id="scrubber-thumb"></div>
          </div>
        </div>
        <span class="scrubber-time" id="scrubber-dur-time">0:00</span>
      </div>
    </div>

    <!-- Right Actions & Volume -->
    <div class="player-actions-container">
      <!-- 8D Binaural Spatial Audio Toggle -->
      <button class="spatial-toggle-btn" id="spatial-8d-btn" title="Toggle 8D Binaural Spatial Orbit">
        <span class="pulse-indicator" id="orbit-indicator" style="display: none;"></span>
        <span>8D Audio</span>
      </button>

      <!-- Volume -->
      <div class="volume-control-wrap">
        <button class="spatial-icon-btn" id="volume-mute-btn" aria-label="Mute or Unmute" style="width: 32px; height: 32px;" title="Mute / Unmute">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="volume-icon">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
          </svg>
        </button>
        <div class="volume-slider-track" id="volume-slider">
          <div class="volume-slider-fill" id="volume-fill"></div>
        </div>
      </div>

      <!-- Sidecar Toggles -->
      <div style="display: flex; gap: 6px;">
        <button class="spatial-icon-btn" id="btn-toggle-lyrics" aria-label="Show Lyrics" title="Show Lyrics">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
            <line x1="12" y1="19" x2="12" y2="22"></line>
          </svg>
        </button>

        <button class="spatial-icon-btn" id="btn-toggle-queue" aria-label="Show Queue" title="Show Queue">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="8" y1="6" x2="21" y2="6"></line>
            <line x1="8" y1="12" x2="21" y2="12"></line>
            <line x1="8" y1="18" x2="21" y2="18"></line>
            <line x1="3" y1="6" x2="3.01" y2="6"></line>
            <line x1="3" y1="12" x2="3.01" y2="12"></line>
            <line x1="3" y1="18" x2="3.01" y2="18"></line>
          </svg>
        </button>

        <button class="spatial-icon-btn" id="btn-toggle-eq" aria-label="Audio Equalizer & Reverb Room" title="Audio Equalizer & Reverb Room">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="4" y1="21" x2="4" y2="14"></line>
            <line x1="4" y1="10" x2="4" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12" y2="3"></line>
            <line x1="20" y1="21" x2="20" y2="16"></line>
            <line x1="20" y1="12" x2="20" y2="3"></line>
            <line x1="1" y1="14" x2="7" y2="14"></line>
            <line x1="9" y1="8" x2="15" y2="8"></line>
            <line x1="17" y1="16" x2="23" y2="16"></line>
          </svg>
        </button>
      </div>
    </div>
  `;

  // Elements
  const playPauseBtn = container.querySelector('#ctrl-play-pause-btn');
  const playPauseIcon = container.querySelector('#play-pause-icon');
  const prevBtn = container.querySelector('#ctrl-prev-btn');
  const nextBtn = container.querySelector('#ctrl-next-btn');
  const shuffleBtn = container.querySelector('#ctrl-shuffle-btn');
  const repeatBtn = container.querySelector('#ctrl-repeat-btn');
  const scrubberWrap = container.querySelector('#scrubber-wrap');
  const scrubberProgress = container.querySelector('#scrubber-progress');
  const scrubberThumb = container.querySelector('#scrubber-thumb');
  const currTimeLabel = container.querySelector('#scrubber-curr-time');
  const durTimeLabel = container.querySelector('#scrubber-dur-time');
  const likeBtn = container.querySelector('#player-dock-like-btn');
  const volumeSlider = container.querySelector('#volume-slider');
  const volumeFill = container.querySelector('#volume-fill');
  const muteBtn = container.querySelector('#volume-mute-btn');
  const spatial8dBtn = container.querySelector('#spatial-8d-btn');
  const orbitIndicator = container.querySelector('#orbit-indicator');

  // Control Events
  playPauseBtn.addEventListener('click', () => audioEngine.togglePlay());
  prevBtn.addEventListener('click', () => audioEngine.prev());
  nextBtn.addEventListener('click', () => audioEngine.next());

  shuffleBtn.addEventListener('click', () => {
    const active = audioEngine.toggleShuffle();
    shuffleBtn.classList.toggle('active', active);
    window.showToast(active ? 'Shuffle Enabled' : 'Shuffle Disabled');
  });

  repeatBtn.addEventListener('click', () => {
    const mode = audioEngine.toggleRepeat();
    repeatBtn.classList.toggle('active', mode !== REPEAT_MODES.NONE);
    window.showToast(`Repeat: ${mode.toUpperCase()}`);
  });

  // Scrubber Seeking
  let isSeeking = false;
  scrubberWrap.addEventListener('mousedown', (e) => {
    isSeeking = true;
    updateSeekFromEvent(e);
  });

  window.addEventListener('mousemove', (e) => {
    if (isSeeking) updateSeekFromEvent(e);
  });

  window.addEventListener('mouseup', () => {
    isSeeking = false;
  });

  function updateSeekFromEvent(e) {
    const rect = scrubberWrap.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    scrubberProgress.style.width = `${pos * 100}%`;
    scrubberThumb.style.left = `${pos * 100}%`;
    audioEngine.seek(pos);
  }

  // Volume Slider
  let isVolumeDragging = false;
  volumeSlider.addEventListener('mousedown', (e) => {
    isVolumeDragging = true;
    updateVolumeFromEvent(e);
  });

  window.addEventListener('mousemove', (e) => {
    if (isVolumeDragging) updateVolumeFromEvent(e);
  });

  window.addEventListener('mouseup', () => {
    isVolumeDragging = false;
  });

  function updateVolumeFromEvent(e) {
    const rect = volumeSlider.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    volumeFill.style.width = `${pos * 100}%`;
    audioEngine.setVolume(pos);
  }

  muteBtn.addEventListener('click', () => audioEngine.toggleMute());

  // 8D Audio Toggle
  spatial8dBtn.addEventListener('click', () => {
    const active = spatialAudio.toggle8DAudio(!spatialAudio.orbitActive);
    spatial8dBtn.classList.toggle('active', active);
    orbitIndicator.style.display = active ? 'inline-block' : 'none';
    window.showToast(active ? '✨ 8D Binaural Orbit Active' : '8D Audio Disabled');
  });

  // Like Button
  likeBtn.addEventListener('click', () => {
    if (!audioEngine.currentTrack) return;
    const liked = storage.toggleLike(audioEngine.currentTrack);
    likeBtn.classList.toggle('liked', liked);
    const svg = likeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
    window.showToast(liked ? 'Added to Liked Songs' : 'Removed from Liked Songs');
  });

  // Track Artwork Click -> Spatial Stage View
  container.querySelector('#player-art-btn').addEventListener('click', () => {
    window.switchView('stage');
  });

  // Sidecar Trigger Buttons
  container.querySelector('#btn-toggle-lyrics').addEventListener('click', () => {
    if (typeof onToggleSidecarTab === 'function') onToggleSidecarTab('lyrics');
  });

  container.querySelector('#btn-toggle-queue').addEventListener('click', () => {
    if (typeof onToggleSidecarTab === 'function') onToggleSidecarTab('queue');
  });

  container.querySelector('#btn-toggle-eq').addEventListener('click', () => {
    if (typeof onToggleSidecarTab === 'function') onToggleSidecarTab('fx');
  });

  // Listen to Audio Engine Events
  window.addEventListener('aura:audio-track-change', (e) => {
    const track = e.detail?.track;
    if (!track) return;

    container.querySelector('#player-dock-title').textContent = track.title;
    container.querySelector('#player-dock-artist').textContent = track.artist;
    const ytId = track.youtubeId || (track.id && track.id.startsWith('yt-') ? track.id.replace('yt-', '') : '');
    const fallbackArt = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : (track.artwork || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80');
    const artImg = container.querySelector('#player-dock-art');
    if (artImg) {
      artImg.onerror = () => { artImg.src = fallbackArt; };
      artImg.src = track.artwork || fallbackArt;
    }
    const glow = container.querySelector('#player-dock-art-glow');
    if (glow) glow.style.background = `url(${track.artwork || fallbackArt})`;

    const updateSourceAndDuration = (t) => {
      const sourceBadge = container.querySelector('#player-dock-source');
      if (sourceBadge) {
        const sourceLabels = {
          audius: 'Audius Full',
          saavn: '320kbps Full',
          direct: 'Direct Stream',
          youtube: 'YouTube Full'
        };
        sourceBadge.textContent = sourceLabels[t.source] || 'Full Audio';
        sourceBadge.style.display = 'inline-flex';
      }
      durTimeLabel.textContent = formatTime(t.duration || 0);
    };
    updateSourceAndDuration(track);

    scrubberProgress.style.width = '0%';
    scrubberThumb.style.left = '0%';
    currTimeLabel.textContent = '0:00';

    const isLiked = storage.isLiked(track.id);
    likeBtn.classList.toggle('liked', isLiked);
    const svg = likeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', isLiked ? 'currentColor' : 'none');
  });

  window.addEventListener('aura:audio-source-change', (e) => {
    const track = e.detail?.track;
    if (!track) return;
    const sourceBadge = container.querySelector('#player-dock-source');
    if (sourceBadge) {
      const sourceLabels = {
        audius: 'Audius Full',
        saavn: '320kbps Full',
        direct: 'Direct Stream',
        youtube: 'YouTube Full'
      };
      sourceBadge.textContent = sourceLabels[track.source] || 'Full Audio';
      sourceBadge.style.display = 'inline-flex';
    }
    if (track.duration) {
      durTimeLabel.textContent = formatTime(track.duration);
    }
  });

  window.addEventListener('aura:audio-state-change', (e) => {
    const isPlaying = e.detail?.isPlaying;
    playPauseIcon.innerHTML = isPlaying
      ? `<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>`
      : `<polygon points="5 3 19 12 5 21 5 3"></polygon>`;
  });

  window.addEventListener('aura:audio-time-update', (e) => {
    if (isSeeking) return;
    const { currentTime, duration, progress } = e.detail;
    scrubberProgress.style.width = `${progress}%`;
    scrubberThumb.style.left = `${progress}%`;
    currTimeLabel.textContent = formatTime(currentTime);
    durTimeLabel.textContent = formatTime(duration);
  });

  window.addEventListener('aura:audio-volume-change', (e) => {
    const { volume, isMuted } = e.detail;
    volumeFill.style.width = `${(isMuted ? 0 : volume) * 100}%`;
  });

  window.addEventListener('aura:audio-shuffle-change', (e) => {
    shuffleBtn.classList.toggle('active', !!e.detail?.isShuffled);
  });

  window.addEventListener('aura:audio-repeat-change', (e) => {
    repeatBtn.classList.toggle('active', e.detail?.mode !== REPEAT_MODES.NONE);
  });

  window.addEventListener('aura:liked-changed', () => {
    if (!audioEngine.currentTrack) return;
    const liked = storage.isLiked(audioEngine.currentTrack.id);
    likeBtn.classList.toggle('liked', liked);
    const svg = likeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
  });
}

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
