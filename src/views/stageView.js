// Spatial Stage: Immersive 3D Canvas Visualizer & Apple Music-Style Floating Now Playing Card
import { visualizer3D, VISUALIZER_MODES } from '../spatial/visualizer3d.js';
import { audioEngine, REPEAT_MODES } from '../audio/audioEngine.js';
import { spatialAudio } from '../audio/spatialAudio.js';
import { storage } from '../services/storage.js';
import backgroundsManifest from '../features/music-player/data/backgrounds.manifest.json' with { type: 'json' };

function resolveStageBlurBg(track, fallbackArt) {
  const photos = backgroundsManifest?.photos;
  if (Array.isArray(photos) && photos.length > 0 && track?.id) {
    let hash = 0;
    const str = String(track.id);
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    const photo = photos[Math.abs(hash) % photos.length];
    const rel = photo?.variants?.webp?.['1080'] || photo?.variants?.webp?.['640'];
    if (rel) return `./${String(rel).replace(/^\/+/, '')}`;
  }
  return track?.artwork || fallbackArt;
}

let stageCleanup = null;

export function renderStageView(container) {
  if (typeof stageCleanup === 'function') {
    stageCleanup();
    stageCleanup = null;
  }

  const current = audioEngine.currentTrack || audioEngine.queue[0] || null;
  const fallbackImg = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80';
  const initialArt = current?.artwork || (current?.youtubeId ? `https://i.ytimg.com/vi/${current.youtubeId}/hqdefault.jpg` : fallbackImg);
  const initialSubtitle = current
    ? `${current.artist}${current.album ? ` — ${current.album}` : ''}`
    : 'Aura Spatial Audio';
  const isLiked = current ? storage.isLiked(current.id) : false;

  const initialBlurBg = resolveStageBlurBg(current, initialArt);

  container.innerHTML = `
    <div class="spatial-stage-wrap">
      <!-- Blurred Song Background Layer -->
      <div class="stage-blur-bg-layer" id="stage-blur-bg" style="background-image: url('${initialBlurBg}');"></div>
      <div class="stage-blur-scrim"></div>

      <!-- 3D Canvas Host -->
      <canvas id="stage-visualizer-canvas"></canvas>

      <!-- Top Spatial Mode Selector -->
      <div class="stage-top-selector">
        <button class="spatial-btn stage-mode-btn active" data-mode="${VISUALIZER_MODES.ORB}">Spatial Orb</button>
        <button class="spatial-btn stage-mode-btn" data-mode="${VISUALIZER_MODES.WAVES}">Neon Waves</button>
        <button class="spatial-btn stage-mode-btn" data-mode="${VISUALIZER_MODES.SPECTRUM}">Spectrum</button>
        <button class="spatial-btn stage-mode-btn" data-mode="${VISUALIZER_MODES.VORTEX}">Cosmic Vortex</button>
      </div>

      <!-- Floating Apple Music-Style Now Playing Card -->
      <div class="stage-center-anchor">
        <div class="stage-music-card">
          <!-- Static Rounded-Square Album Artwork (no rotation) -->
          <div class="apple-stage-artwork-wrap">
            <img
              src="${initialArt}"
              alt="Stage Artwork"
              id="stage-center-art"
              class="apple-stage-artwork"
              onerror="this.onerror=null;this.src='${fallbackImg}'"
            />
          </div>

          <!-- Title, Artist/Album & Quick Actions -->
          <div class="apple-stage-meta-row">
            <div style="min-width: 0; flex: 1;">
              <h2 id="stage-center-title" style="font-size: 1.05rem; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 2px;">
                ${current ? escapeHtml(current.title) : 'Aura Spatial Audio'}
              </h2>
              <p id="stage-center-artist" style="font-size: 0.82rem; color: rgba(255, 255, 255, 0.65); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${escapeHtml(initialSubtitle)}
              </p>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
              <button class="apple-stage-icon-pill ${isLiked ? 'liked' : ''}" id="stage-like-btn" aria-label="Favorite Track" title="Favorite Track">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
              </button>
              <button class="apple-stage-icon-pill" id="stage-more-btn" aria-label="Add to Playlist" title="Add to Playlist">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <circle cx="12" cy="12" r="1"></circle>
                  <circle cx="19" cy="12" r="1"></circle>
                  <circle cx="5" cy="12" r="1"></circle>
                </svg>
              </button>
            </div>
          </div>

          <!-- Scrubber Bar -->
          <div class="apple-stage-scrubber">
            <div class="apple-stage-bar-track" id="stage-scrubber-wrap">
              <div class="apple-stage-bar-fill" id="stage-scrubber-fill"></div>
              <div class="apple-stage-bar-thumb" id="stage-scrubber-thumb"></div>
            </div>
            <div class="apple-stage-times">
              <span id="stage-curr-time">0:00</span>
              <span id="stage-rem-time">-${formatTime(current?.duration || 0)}</span>
            </div>
          </div>

          <!-- Transport Controls -->
          <div class="apple-stage-controls">
            <button class="apple-stage-ctrl-btn ${audioEngine.isShuffled ? 'active' : ''}" id="stage-shuffle-btn" aria-label="Toggle Shuffle" title="Shuffle">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="16 3 21 3 21 8"></polyline>
                <line x1="4" y1="20" x2="21" y2="3"></line>
                <polyline points="21 16 21 21 16 21"></polyline>
                <line x1="15" y1="15" x2="21" y2="21"></line>
                <line x1="4" y1="4" x2="9" y2="9"></line>
              </svg>
            </button>

            <button class="apple-stage-ctrl-btn" id="stage-prev-btn" aria-label="Previous Track" title="Previous">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="11 19 2 12 11 5 11 19"></polygon>
                <polygon points="22 19 13 12 22 5 22 19"></polygon>
              </svg>
            </button>

            <button class="apple-stage-play-btn" id="stage-play-btn" aria-label="Play or Pause" title="Play/Pause">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" id="stage-play-icon">
                ${audioEngine.isPlaying
                  ? '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>'
                  : '<polygon points="5 3 19 12 5 21 5 3"></polygon>'}
              </svg>
            </button>

            <button class="apple-stage-ctrl-btn" id="stage-next-btn" aria-label="Next Track" title="Next">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="13 19 22 12 13 5 13 19"></polygon>
                <polygon points="2 19 11 12 2 5 2 19"></polygon>
              </svg>
            </button>

            <button class="apple-stage-ctrl-btn ${audioEngine.repeatMode !== REPEAT_MODES.NONE ? 'active' : ''}" id="stage-repeat-btn" aria-label="Toggle Repeat" title="Repeat">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="17 1 21 5 17 9"></polyline>
                <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                <polyline points="7 23 3 19 7 15"></polyline>
                <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
              </svg>
            </button>
          </div>

          <!-- Volume Row -->
          <div class="apple-stage-volume">
            <button id="stage-mute-btn" aria-label="Mute or Unmute" title="Mute / Unmute" style="color: inherit; display: flex;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              </svg>
            </button>
            <div class="apple-stage-bar-track" id="stage-vol-wrap" style="flex: 1;">
              <div class="apple-stage-bar-fill" id="stage-vol-fill" style="width: ${(audioEngine.isMuted ? 0 : audioEngine.volume) * 100}%;"></div>
              <div class="apple-stage-bar-thumb" id="stage-vol-thumb" style="left: ${(audioEngine.isMuted ? 0 : audioEngine.volume) * 100}%;"></div>
            </div>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"></polygon>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
            </svg>
          </div>
        </div>
      </div>

      <!-- Bottom Stage Action Bar -->
      <div class="stage-overlay-controls">
        <button class="spatial-btn ${spatialAudio.orbitActive ? 'spatial-btn-primary' : ''}" id="stage-8d-toggle">
          <span>8D Binaural Orbit</span>
        </button>
        <button class="spatial-btn" id="stage-fullscreen-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 3 21 3 21 9"></polyline>
            <polyline points="9 21 3 21 3 15"></polyline>
            <line x1="21" y1="3" x2="14" y2="10"></line>
            <line x1="3" y1="21" x2="10" y2="14"></line>
          </svg>
          <span>Fullscreen</span>
        </button>
      </div>
    </div>
  `;

  // Initialize Canvas
  const canvas = container.querySelector('#stage-visualizer-canvas');
  visualizer3D.init(canvas);

  // Mode buttons
  container.querySelectorAll('.stage-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.stage-mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      visualizer3D.setMode(btn.dataset.mode);
    });
  });

  // Elements
  const stagePlayBtn = container.querySelector('#stage-play-btn');
  const stagePlayIcon = container.querySelector('#stage-play-icon');
  const stagePrevBtn = container.querySelector('#stage-prev-btn');
  const stageNextBtn = container.querySelector('#stage-next-btn');
  const stageShuffleBtn = container.querySelector('#stage-shuffle-btn');
  const stageRepeatBtn = container.querySelector('#stage-repeat-btn');
  const stageLikeBtn = container.querySelector('#stage-like-btn');
  const stageMoreBtn = container.querySelector('#stage-more-btn');
  const stage8dBtn = container.querySelector('#stage-8d-toggle');
  const fullscreenBtn = container.querySelector('#stage-fullscreen-btn');
  const scrubberWrap = container.querySelector('#stage-scrubber-wrap');
  const scrubberFill = container.querySelector('#stage-scrubber-fill');
  const scrubberThumb = container.querySelector('#stage-scrubber-thumb');
  const currTimeEl = container.querySelector('#stage-curr-time');
  const remTimeEl = container.querySelector('#stage-rem-time');
  const volWrap = container.querySelector('#stage-vol-wrap');
  const volFill = container.querySelector('#stage-vol-fill');
  const volThumb = container.querySelector('#stage-vol-thumb');
  const muteBtn = container.querySelector('#stage-mute-btn');

  stagePlayBtn.addEventListener('click', () => audioEngine.togglePlay());
  stagePrevBtn.addEventListener('click', () => audioEngine.prev());
  stageNextBtn.addEventListener('click', () => audioEngine.next());

  stageShuffleBtn.addEventListener('click', () => {
    const active = audioEngine.toggleShuffle();
    stageShuffleBtn.classList.toggle('active', active);
    window.showToast(active ? 'Shuffle Enabled' : 'Shuffle Disabled');
  });

  stageRepeatBtn.addEventListener('click', () => {
    const mode = audioEngine.toggleRepeat();
    stageRepeatBtn.classList.toggle('active', mode !== REPEAT_MODES.NONE);
    window.showToast(`Repeat: ${mode.toUpperCase()}`);
  });

  stageLikeBtn.addEventListener('click', () => {
    const track = audioEngine.currentTrack;
    if (!track) return;
    const liked = storage.toggleLike(track);
    stageLikeBtn.classList.toggle('liked', liked);
    const svg = stageLikeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
    window.showToast(liked ? 'Added to Liked Songs' : 'Removed from Liked Songs');
  });

  stageMoreBtn.addEventListener('click', () => {
    const track = audioEngine.currentTrack;
    if (track && typeof window.openAddToPlaylistModal === 'function') {
      window.openAddToPlaylistModal(track);
    }
  });

  muteBtn.addEventListener('click', () => audioEngine.toggleMute());

  // Scrubber interaction
  let isSeeking = false;
  const applySeek = (e) => {
    const rect = scrubberWrap.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    scrubberFill.style.width = `${pos * 100}%`;
    scrubberThumb.style.left = `${pos * 100}%`;
    audioEngine.seek(pos);
  };
  scrubberWrap.addEventListener('mousedown', (e) => {
    isSeeking = true;
    applySeek(e);
  });

  // Volume interaction
  let isVolDragging = false;
  const applyVolume = (e) => {
    const rect = volWrap.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    volFill.style.width = `${pos * 100}%`;
    volThumb.style.left = `${pos * 100}%`;
    audioEngine.setVolume(pos);
  };
  volWrap.addEventListener('mousedown', (e) => {
    isVolDragging = true;
    applyVolume(e);
  });

  const onMouseMove = (e) => {
    if (isSeeking) applySeek(e);
    if (isVolDragging) applyVolume(e);
  };
  const onMouseUp = () => {
    isSeeking = false;
    isVolDragging = false;
  };
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  stage8dBtn.addEventListener('click', () => {
    const active = spatialAudio.toggle8DAudio(!spatialAudio.orbitActive);
    stage8dBtn.classList.toggle('spatial-btn-primary', active);
    window.showToast(active ? '8D Orbit Active' : '8D Audio Disabled');
  });

  fullscreenBtn.addEventListener('click', () => {
    const stage = container.querySelector('.spatial-stage-wrap');
    if (!document.fullscreenElement) {
      stage.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Audio state listeners
  const onTrackChange = (e) => {
    const t = e.detail?.track;
    if (!t) return;
    const art = container.querySelector('#stage-center-art');
    const blurBg = container.querySelector('#stage-blur-bg');
    const title = container.querySelector('#stage-center-title');
    const artist = container.querySelector('#stage-center-artist');
    const ytFallback = t.youtubeId ? `https://i.ytimg.com/vi/${t.youtubeId}/hqdefault.jpg` : fallbackImg;

    if (blurBg) {
      blurBg.style.backgroundImage = `url('${resolveStageBlurBg(t, ytFallback)}')`;
    }

    if (art) {
      art.onerror = () => { art.onerror = null; art.src = ytFallback; };
      art.src = t.artwork || ytFallback;
    }
    if (title) title.textContent = t.title;
    if (artist) artist.textContent = `${t.artist}${t.album ? ` — ${t.album}` : ''}`;

    const liked = storage.isLiked(t.id);
    stageLikeBtn.classList.toggle('liked', liked);
    const svg = stageLikeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');

    scrubberFill.style.width = '0%';
    scrubberThumb.style.left = '0%';
    currTimeEl.textContent = '0:00';
    remTimeEl.textContent = `-${formatTime(t.duration || 0)}`;
  };

  const onStateChange = (e) => {
    const playing = e.detail?.isPlaying;
    if (stagePlayIcon) {
      stagePlayIcon.innerHTML = playing
        ? `<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>`
        : `<polygon points="5 3 19 12 5 21 5 3"></polygon>`;
    }
  };

  const onTimeUpdate = (e) => {
    if (isSeeking) return;
    const { currentTime, duration, progress } = e.detail || {};
    scrubberFill.style.width = `${progress || 0}%`;
    scrubberThumb.style.left = `${progress || 0}%`;
    currTimeEl.textContent = formatTime(currentTime || 0);
    const rem = Math.max(0, (duration || 0) - (currentTime || 0));
    remTimeEl.textContent = `-${formatTime(rem)}`;
  };

  const onVolumeChange = (e) => {
    const { volume, isMuted } = e.detail || {};
    const pct = (isMuted ? 0 : (volume ?? 0)) * 100;
    volFill.style.width = `${pct}%`;
    volThumb.style.left = `${pct}%`;
  };

  const onLikedChanged = () => {
    const t = audioEngine.currentTrack;
    if (!t) return;
    const liked = storage.isLiked(t.id);
    stageLikeBtn.classList.toggle('liked', liked);
    const svg = stageLikeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
  };

  const onShuffleChange = (e) => {
    stageShuffleBtn.classList.toggle('active', !!e.detail?.isShuffled);
  };

  const onRepeatChange = (e) => {
    stageRepeatBtn.classList.toggle('active', e.detail?.mode !== REPEAT_MODES.NONE);
  };

  window.addEventListener('aura:audio-track-change', onTrackChange);
  window.addEventListener('aura:audio-state-change', onStateChange);
  window.addEventListener('aura:audio-time-update', onTimeUpdate);
  window.addEventListener('aura:audio-volume-change', onVolumeChange);
  window.addEventListener('aura:liked-changed', onLikedChanged);
  window.addEventListener('aura:audio-shuffle-change', onShuffleChange);
  window.addEventListener('aura:audio-repeat-change', onRepeatChange);

  stageCleanup = () => {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('aura:audio-track-change', onTrackChange);
    window.removeEventListener('aura:audio-state-change', onStateChange);
    window.removeEventListener('aura:audio-time-update', onTimeUpdate);
    window.removeEventListener('aura:audio-volume-change', onVolumeChange);
    window.removeEventListener('aura:liked-changed', onLikedChanged);
    window.removeEventListener('aura:audio-shuffle-change', onShuffleChange);
    window.removeEventListener('aura:audio-repeat-change', onRepeatChange);
  };
}

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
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
