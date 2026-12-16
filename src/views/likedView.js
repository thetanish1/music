// Liked Songs View Component
import { storage } from '../services/storage.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderLikedView(container) {
  const likedSongs = storage.getLikedSongs();

  const totalDurationSec = likedSongs.reduce((acc, t) => acc + (t.duration || 180), 0);
  const totalMin = Math.round(totalDurationSec / 60);

  container.innerHTML = `
    <!-- Liked Hero Header -->
    <div class="explore-hero tilt-card" style="background: linear-gradient(135deg, rgba(88, 28, 135, 0.7) 0%, rgba(15, 23, 42, 0.6) 100%);">
      <div class="hero-glow-blob" style="background: radial-gradient(circle, #ef4444 0%, transparent 70%);"></div>
      <div style="display: flex; align-items: center; gap: 20px; z-index: 2; flex-wrap: wrap;">
        <div style="width: 140px; height: 140px; border-radius: 20px; background: linear-gradient(135deg, #ef4444 0%, #ec4899 100%); display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 30px rgba(239, 68, 68, 0.4); flex-shrink: 0;">
          <svg width="68" height="68" viewBox="0 0 24 24" fill="#ffffff">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
          </svg>
        </div>
        <div>
          <div class="hero-badge" style="color: #fca5a5; border-color: rgba(239, 68, 68, 0.3);">Private Collection</div>
          <h1 class="hero-title" style="font-size: 2.2rem; margin-bottom: 6px;">Liked Songs</h1>
          <p class="hero-desc" style="margin-bottom: 16px;">${likedSongs.length} tracks • approx. ${totalMin} minutes of saved favorites</p>
          <div class="hero-actions">
            <button class="spatial-btn spatial-btn-primary" id="btn-play-all-liked" ${likedSongs.length === 0 ? 'disabled style="opacity:0.5"' : ''}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
              <span>Play All</span>
            </button>
            <button class="spatial-btn" id="btn-shuffle-liked" ${likedSongs.length === 0 ? 'disabled style="opacity:0.5"' : ''}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="16 3 21 3 21 8"></polyline>
                <line x1="4" y1="20" x2="21" y2="3"></line>
                <polyline points="21 16 21 21 16 21"></polyline>
                <line x1="15" y1="15" x2="21" y2="21"></line>
              </svg>
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Tracks Table -->
    ${likedSongs.length > 0 ? `
      <div style="background: rgba(255, 255, 255, 0.02); border-radius: var(--glass-radius-lg); border: 1px solid var(--glass-border); padding: 12px 18px; overflow-x: auto;">
        <table class="track-table">
          <thead>
            <tr>
              <th style="width: 45px;">#</th>
              <th>Title</th>
              <th>Artist</th>
              <th>Album</th>
              <th style="width: 80px; text-align: right;">Time</th>
              <th style="width: 90px; text-align: center;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${likedSongs.map((track, i) => `
              <tr class="liked-row" data-track-id="${track.id}">
                <td>${i + 1}</td>
                <td>
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <img src="${track.artwork || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'}" style="width: 38px; height: 38px; border-radius: 6px; object-fit: cover;" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
                    <span style="font-weight: 600; color: #fff;">${escapeHtml(track.title)}</span>
                  </div>
                </td>
                <td>${escapeHtml(track.artist)}</td>
                <td style="color: var(--text-tertiary);">${escapeHtml(track.album || '-')}</td>
                <td style="text-align: right; font-family: var(--font-mono);">${formatDuration(track.duration)}</td>
                <td style="text-align: center;">
                  <button class="row-unlike-btn" aria-label="Remove ${escapeHtml(track.title)} from Liked" title="Remove from Liked" data-track-id="${track.id}" style="color: #ef4444; padding: 6px;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
                    </svg>
                  </button>
                  <button class="row-add-pl-btn" aria-label="Add ${escapeHtml(track.title)} to Playlist" title="Add to Playlist" data-track-id="${track.id}" style="color: var(--text-tertiary); padding: 6px;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="1"></circle>
                      <circle cx="19" cy="12" r="1"></circle>
                      <circle cx="5" cy="12" r="1"></circle>
                    </svg>
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : `
      <div style="text-align: center; padding: 60px 20px; color: var(--text-secondary);">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color: var(--text-tertiary); margin-bottom: 14px;">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
        </svg>
        <div style="font-size: 1.15rem; font-weight: 600; color: #fff; margin-bottom: 6px;">No Liked Songs Yet</div>
        <p style="font-size: 0.88rem; color: var(--text-tertiary); margin-bottom: 20px;">
          Click the heart icon on any song while listening or browsing to save it to your library.
        </p>
        <button class="spatial-btn spatial-btn-primary" id="btn-explore-liked-empty">Explore Trending Songs</button>
      </div>
    `}
  `;

  // Row Play click
  container.querySelectorAll('.liked-row').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.row-unlike-btn') || e.target.closest('.row-add-pl-btn')) return;
      const tId = row.dataset.trackId;
      const target = likedSongs.find(t => t.id === tId);
      if (target) audioEngine.playTrack(target, likedSongs);
    });
  });

  // Unlike click
  container.querySelectorAll('.row-unlike-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tId = btn.dataset.trackId;
      const target = likedSongs.find(t => t.id === tId);
      if (target) {
        storage.toggleLike(target);
        renderLikedView(container);
        window.showToast(`Removed "${target.title}" from Liked`);
      }
    });
  });

  // Add to Playlist
  container.querySelectorAll('.row-add-pl-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tId = btn.dataset.trackId;
      const target = likedSongs.find(t => t.id === tId);
      if (target) window.openAddToPlaylistModal(target);
    });
  });

  // Play All
  container.querySelector('#btn-play-all-liked')?.addEventListener('click', () => {
    if (likedSongs.length > 0) {
      audioEngine.playTrack(likedSongs[0], likedSongs);
      window.showToast('Playing all Liked Songs');
    }
  });

  // Shuffle
  container.querySelector('#btn-shuffle-liked')?.addEventListener('click', () => {
    if (likedSongs.length > 0) {
      audioEngine.isShuffled = true;
      const randomIdx = Math.floor(Math.random() * likedSongs.length);
      audioEngine.playTrack(likedSongs[randomIdx], likedSongs);
      window.showToast('Shuffling Liked Songs');
    }
  });

  container.querySelector('#btn-explore-liked-empty')?.addEventListener('click', () => {
    window.switchView('explore');
  });
}

function formatDuration(sec) {
  if (!sec) return '3:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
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
