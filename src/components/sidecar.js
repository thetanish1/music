// Spatial Sidecar Component (Tabs: Queue, Dynamic Time-Synced Lyrics, Spatial FX & Equalizer)
import { audioEngine } from '../audio/audioEngine.js';
import { spatialAudio } from '../audio/spatialAudio.js';
import { lyricsService } from '../services/lyricsService.js';

let activeSidecarTab = 'queue';
let sidecarContainerRef = null;
let loadedLyricsTrackId = null;
let loadedLyricsData = { lines: [], isSynced: false };
let activeLyricIndex = -1;
let lastKnownDuration = 0;

// Register global listeners once so re-rendering sidecar never duplicates listeners
let listenersBound = false;
function bindGlobalSidecarListeners() {
  if (listenersBound) return;
  listenersBound = true;

  window.addEventListener('aura:audio-track-change', () => {
    if (!sidecarContainerRef) return;
    const contentEl = sidecarContainerRef.querySelector('#sidecar-content');
    if (!contentEl) return;
    if (activeSidecarTab === 'queue') {
      renderQueueTab(contentEl);
    } else if (activeSidecarTab === 'lyrics') {
      renderLyricsTab(contentEl);
    }
  });

  window.addEventListener('aura:audio-queue-change', () => {
    if (!sidecarContainerRef) return;
    const contentEl = sidecarContainerRef.querySelector('#sidecar-content');
    if (contentEl && activeSidecarTab === 'queue') {
      renderQueueTab(contentEl);
    }
  });

  window.addEventListener('aura:audio-time-update', (e) => {
    if (!sidecarContainerRef || activeSidecarTab !== 'lyrics') return;
    const { currentTime, duration } = e.detail || {};
    if (duration) lastKnownDuration = duration;
    syncLyricsHighlight(currentTime || 0);
  });
}

export function renderSidecar(container, activeTab = 'queue') {
  sidecarContainerRef = container;
  activeSidecarTab = activeTab;
  bindGlobalSidecarListeners();

  container.innerHTML = `
    <!-- Header with Tabs -->
    <div class="sidecar-header">
      <div class="sidecar-tabs">
        <button class="sidecar-tab-btn ${activeTab === 'queue' ? 'active' : ''}" data-tab="queue">Queue</button>
        <button class="sidecar-tab-btn ${activeTab === 'lyrics' ? 'active' : ''}" data-tab="lyrics">Lyrics</button>
        <button class="sidecar-tab-btn ${activeTab === 'fx' ? 'active' : ''}" data-tab="fx">Spatial FX</button>
      </div>
      <button class="spatial-icon-btn" id="close-sidecar-btn" aria-label="Hide Sidecar Panel" style="width: 28px; height: 28px;" title="Hide Panel">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <!-- Dynamic Content Area -->
    <div class="sidecar-content" id="sidecar-content"></div>
  `;

  // Close Sidecar
  container.querySelector('#close-sidecar-btn').addEventListener('click', () => {
    container.classList.add('hidden');
  });

  // Tab switching
  container.querySelectorAll('.sidecar-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSidecarTab = btn.dataset.tab;
      container.querySelectorAll('.sidecar-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTabContent(container.querySelector('#sidecar-content'), activeSidecarTab);
    });
  });

  renderTabContent(container.querySelector('#sidecar-content'), activeTab);
}

function renderTabContent(contentEl, tab) {
  if (tab === 'queue') {
    renderQueueTab(contentEl);
  } else if (tab === 'lyrics') {
    renderLyricsTab(contentEl);
  } else if (tab === 'fx') {
    renderFxTab(contentEl);
  }
}

// 1. Queue Tab (Apple Music style: previous songs sit above scroll fold, scroll up to reveal)
function renderQueueTab(contentEl) {
  const current = audioEngine.currentTrack;
  const queue = audioEngine.queue;
  const currentIndex = audioEngine.queueIndex;
  const prevTracks = currentIndex > 0 ? queue.slice(0, currentIndex) : [];
  const nextTracks = queue.slice(currentIndex + 1);

  contentEl.style.overflowY = 'hidden';
  contentEl.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;">
      <span style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--text-tertiary);">
        ${prevTracks.length > 0 ? `Scroll up for History (${prevTracks.length})` : 'Playing Queue'}
      </span>
      <button class="spatial-btn" id="btn-clear-queue" style="padding: 4px 10px; font-size: 0.72rem;">Clear</button>
    </div>

    <div id="queue-scroll-list" style="position: relative; flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 2px;">
      ${prevTracks.length > 0 ? `
        <div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); margin-top: 2px;">
          Previously Played (${prevTracks.length})
        </div>
        ${prevTracks.map((track, i) => `
          <div class="queue-item queue-prev-item" data-queue-idx="${i}" style="display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.025); opacity: 0.72; cursor: pointer; transition: background 0.2s ease, opacity 0.2s ease;">
            <img src="${track.artwork}" style="width: 34px; height: 34px; border-radius: 6px; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: 0.8rem; font-weight: 500; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(track.title)}</div>
              <div style="font-size: 0.7rem; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(track.artist)}</div>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div id="queue-now-playing-anchor" style="padding-top: 4px;">
        <div style="font-size: 0.74rem; font-weight: 700; text-transform: uppercase; color: var(--text-tertiary); margin-bottom: 6px;">Now Playing</div>
        ${current ? `
          <div style="display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 12px; background: rgba(139, 92, 246, 0.15); border: 1px solid rgba(139, 92, 246, 0.3);">
            <img src="${current.artwork}" style="width: 42px; height: 42px; border-radius: 8px; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: 0.85rem; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(current.title)}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(current.artist)}</div>
            </div>
          </div>
        ` : '<div style="font-size: 0.8rem; color: var(--text-tertiary);">No track playing</div>'}
      </div>

      <div style="font-size: 0.74rem; font-weight: 700; text-transform: uppercase; color: var(--text-tertiary); margin-top: 8px;">
        Playing Next (${nextTracks.length})
      </div>

      ${nextTracks.map((track, i) => `
        <div class="queue-item" data-queue-idx="${currentIndex + 1 + i}" style="display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); cursor: pointer; transition: background 0.2s ease;">
          <img src="${track.artwork}" style="width: 36px; height: 36px; border-radius: 6px; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 0.82rem; font-weight: 500; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(track.title)}</div>
            <div style="font-size: 0.72rem; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(track.artist)}</div>
          </div>
          <button class="remove-queue-btn" data-remove-idx="${currentIndex + 1 + i}" aria-label="Remove ${escapeHtml(track.title)} from queue" style="color: var(--text-tertiary); cursor: pointer; padding: 4px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      `).join('') || '<div style="font-size: 0.78rem; color: var(--text-muted); text-align: center; padding: 20px 0;">Queue is empty. Select tracks to play next!</div>'}
    </div>
  `;

  // Auto-scroll past previous songs so only Now Playing + Playing Next are visible until user scrolls up
  const scrollList = contentEl.querySelector('#queue-scroll-list');
  const nowAnchor = contentEl.querySelector('#queue-now-playing-anchor');
  if (scrollList && nowAnchor) {
    const alignToNowPlaying = () => {
      scrollList.scrollTop = nowAnchor.offsetTop;
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(alignToNowPlaying);
    } else {
      alignToNowPlaying();
    }
  }

  contentEl.querySelector('#btn-clear-queue')?.addEventListener('click', () => {
    audioEngine.clearQueue();
    renderQueueTab(contentEl);
  });

  contentEl.querySelectorAll('.queue-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.remove-queue-btn')) return;
      const idx = parseInt(item.dataset.queueIdx, 10);
      if (!isNaN(idx) && audioEngine.queue[idx]) {
        audioEngine.queueIndex = idx;
        audioEngine.playTrack(audioEngine.queue[idx]);
      }
    });
  });

  contentEl.querySelectorAll('.remove-queue-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.removeIdx, 10);
      audioEngine.removeFromQueue(idx);
      renderQueueTab(contentEl);
    });
  });
}

// 2. Dynamic Time-Synced Lyrics Tab
async function renderLyricsTab(contentEl) {
  const current = audioEngine.currentTrack;
  activeLyricIndex = -1;

  if (!current) {
    contentEl.innerHTML = `
      <div style="text-align: center; padding: 40px 12px; color: var(--text-tertiary); font-size: 0.85rem;">
        Play any song to view live synced lyrics.
      </div>
    `;
    return;
  }

  const trackId = current.id;
  loadedLyricsTrackId = trackId;

  contentEl.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
      <div style="min-width: 0;">
        <div style="font-size: 0.82rem; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
          ${escapeHtml(current.title)}
        </div>
        <div style="font-size: 0.72rem; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
          ${escapeHtml(current.artist)}
        </div>
      </div>
      <span class="source-tag" id="lyrics-sync-badge">Loading</span>
    </div>
    <div class="lyrics-container" id="lyrics-scroll-box">
      <div style="color: var(--text-tertiary); font-size: 0.85rem; padding: 20px 4px;">
        Fetching synced lyrics for "${escapeHtml(current.title)}"...
      </div>
    </div>
  `;

  const data = await lyricsService.getLyricsForTrack(current);

  // Bail if user switched track or tab while fetching
  if (loadedLyricsTrackId !== trackId || activeSidecarTab !== 'lyrics') return;

  loadedLyricsData = data;
  const badge = contentEl.querySelector('#lyrics-sync-badge');
  const box = contentEl.querySelector('#lyrics-scroll-box');
  if (!box) return;

  if (badge) {
    badge.textContent = data.isSynced ? 'LIVE SYNC' : 'LYRICS';
  }

  box.innerHTML = data.lines.map((line, idx) => `
    <div class="lyric-line ${idx === 0 ? 'active' : ''}" data-idx="${idx}" data-time="${line.time}">
      ${escapeHtml(line.text)}
    </div>
  `).join('');

  box.querySelectorAll('.lyric-line').forEach(lineEl => {
    lineEl.addEventListener('click', () => {
      const time = parseFloat(lineEl.dataset.time);
      const totalDur = lastKnownDuration || current.duration || 210;
      if (!isNaN(time) && totalDur > 0) {
        audioEngine.seek(Math.min(1, Math.max(0, time / totalDur)));
      }
    });
  });

  // Immediately sync to current playback position
  syncLyricsHighlight(getCurrentPlaybackTime());
}

function getCurrentPlaybackTime() {
  if (audioEngine.activePlayerType === 'html5') {
    return audioEngine.getActiveHtml5Element()?.currentTime || 0;
  }
  if (audioEngine.activePlayerType === 'youtube' && audioEngine.ytPlayer && audioEngine.isYtReady) {
    try {
      return audioEngine.ytPlayer.getCurrentTime() || 0;
    } catch (e) {
      return 0;
    }
  }
  return 0;
}

function syncLyricsHighlight(currentTime) {
  const lines = loadedLyricsData?.lines;
  if (!lines || lines.length === 0 || !sidecarContainerRef) return;

  let nextIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= currentTime + 0.35) {
      nextIdx = i;
    } else {
      break;
    }
  }

  if (nextIdx === activeLyricIndex) return;
  activeLyricIndex = nextIdx;

  const box = sidecarContainerRef.querySelector('#lyrics-scroll-box');
  if (!box) return;

  const lineEls = box.querySelectorAll('.lyric-line');
  lineEls.forEach((el, idx) => {
    el.classList.toggle('active', idx === activeLyricIndex);
  });

  const activeEl = lineEls[activeLyricIndex];
  if (activeEl) {
    activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

// 3. Spatial FX & Equalizer Tab
function renderFxTab(contentEl) {
  contentEl.innerHTML = `
    <!-- Spatial Virtual Room Selector -->
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">Acoustic Environment</span>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <button class="spatial-btn room-btn ${spatialAudio.activeRoom === 'hall' ? 'spatial-btn-primary' : ''}" data-room="hall">Concert Hall</button>
        <button class="spatial-btn room-btn ${spatialAudio.activeRoom === 'cathedral' ? 'spatial-btn-primary' : ''}" data-room="cathedral">Cathedral</button>
        <button class="spatial-btn room-btn ${spatialAudio.activeRoom === 'studio' ? 'spatial-btn-primary' : ''}" data-room="studio">Spatial Studio</button>
        <button class="spatial-btn room-btn ${spatialAudio.activeRoom === 'club' ? 'spatial-btn-primary' : ''}" data-room="club">Club Arena</button>
      </div>
      <button class="spatial-btn room-btn ${spatialAudio.activeRoom === 'void' ? 'spatial-btn-primary' : ''}" data-room="void" style="width: 100%;">Direct Acoustic (Dry)</button>
    </div>

    <!-- Bass Booster -->
    <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.8rem; font-weight: 600; color: #fff;">Sub-Bass Boost</span>
        <span class="eq-value" id="bass-boost-val">+3 dB</span>
      </div>
      <input type="range" class="eq-slider" id="bass-boost-slider" min="0" max="15" step="1" value="3" />
    </div>

    <!-- 5-Band Graphic Equalizer -->
    <div class="eq-container" style="margin-top: 10px;">
      <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">5-Band Graphic EQ</span>

      <div class="eq-band-row">
        <span class="eq-band-label">60 Hz</span>
        <input type="range" class="eq-slider band-slider" data-band="0" min="-12" max="12" step="1" value="0" />
        <span class="eq-value band-val">0dB</span>
      </div>

      <div class="eq-band-row">
        <span class="eq-band-label">250 Hz</span>
        <input type="range" class="eq-slider band-slider" data-band="1" min="-12" max="12" step="1" value="0" />
        <span class="eq-value band-val">0dB</span>
      </div>

      <div class="eq-band-row">
        <span class="eq-band-label">1 kHz</span>
        <input type="range" class="eq-slider band-slider" data-band="2" min="-12" max="12" step="1" value="0" />
        <span class="eq-value band-val">0dB</span>
      </div>

      <div class="eq-band-row">
        <span class="eq-band-label">4 kHz</span>
        <input type="range" class="eq-slider band-slider" data-band="3" min="-12" max="12" step="1" value="0" />
        <span class="eq-value band-val">0dB</span>
      </div>

      <div class="eq-band-row">
        <span class="eq-band-label">12 kHz</span>
        <input type="range" class="eq-slider band-slider" data-band="4" min="-12" max="12" step="1" value="0" />
        <span class="eq-value band-val">0dB</span>
      </div>
    </div>
  `;

  // Room buttons
  contentEl.querySelectorAll('.room-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      contentEl.querySelectorAll('.room-btn').forEach(b => b.classList.remove('spatial-btn-primary'));
      btn.classList.add('spatial-btn-primary');
      const room = btn.dataset.room;
      spatialAudio.createRoomImpulse(room);
      window.showToast(`Acoustic Environment: ${room.toUpperCase()}`);
    });
  });

  // Bass boost
  const bassSlider = contentEl.querySelector('#bass-boost-slider');
  const bassVal = contentEl.querySelector('#bass-boost-val');
  bassSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    bassVal.textContent = `+${val} dB`;
    spatialAudio.setBassBoost(val);
  });

  // EQ Band sliders
  contentEl.querySelectorAll('.band-slider').forEach(slider => {
    slider.addEventListener('input', (e) => {
      const bandIdx = parseInt(slider.dataset.band, 10);
      const val = parseInt(e.target.value, 10);
      const row = slider.closest('.eq-band-row');
      if (row) row.querySelector('.band-val').textContent = `${val > 0 ? '+' : ''}${val}dB`;
      spatialAudio.setBandGain(bandIdx, val);
    });
  });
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
