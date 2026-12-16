// Playlist Detail and Manager View
import { storage } from '../services/storage.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderPlaylistView(container, playlistId) {
  const playlists = storage.getPlaylists();
  const playlist = playlists.find(p => p.id === playlistId) || playlists[0];

  if (!playlist) {
    container.innerHTML = `<div style="padding: 40px; text-align: center;">Playlist not found.</div>`;
    return;
  }

  const tracks = playlist.tracks || [];
  const totalSec = tracks.reduce((a, t) => a + (t.duration || 180), 0);
  const totalMin = Math.round(totalSec / 60);

  container.innerHTML = `
    <!-- Playlist Hero Header -->
    <div class="explore-hero tilt-card">
      <div class="hero-glow-blob"></div>
      <div style="display: flex; align-items: center; gap: 20px; z-index: 2; flex-wrap: wrap;">
        <img 
          src="${playlist.cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&q=80'}" 
          alt="${escapeHtml(playlist.title)}" 
          style="width: 140px; height: 140px; border-radius: 20px; object-fit: cover; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6); flex-shrink: 0;"
          onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&q=80'"
        />
        <div>
          <div class="hero-badge">Curated Playlist</div>
          <h1 class="hero-title" style="font-size: 2.2rem; margin-bottom: 6px;">${escapeHtml(playlist.title)}</h1>
          <p class="hero-desc" style="margin-bottom: 16px;">${escapeHtml(playlist.description)} • ${tracks.length} tracks • ${totalMin} min</p>
          <div class="hero-actions">
            <button class="spatial-btn spatial-btn-primary" id="btn-play-playlist" ${tracks.length === 0 ? 'disabled style="opacity:0.5"' : ''}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
              <span>Play All</span>
            </button>
            <button class="spatial-btn" id="btn-delete-playlist" style="color: #f87171; border-color: rgba(248, 113, 113, 0.3);">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
              </svg>
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Track Table -->
    ${tracks.length > 0 ? `
      <div style="background: rgba(255, 255, 255, 0.02); border-radius: var(--glass-radius-lg); border: 1px solid var(--glass-border); padding: 12px 18px; overflow-x: auto;">
        <table class="track-table">
          <thead>
            <tr>
              <th style="width: 45px;">#</th>
              <th>Title</th>
              <th>Artist</th>
              <th>Genre</th>
              <th style="width: 80px; text-align: right;">Time</th>
              <th style="width: 60px; text-align: center;"></th>
            </tr>
          </thead>
          <tbody>
            ${tracks.map((track, i) => `
              <tr class="playlist-track-row" data-track-id="${track.id}">
                <td>${i + 1}</td>
                <td>
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <img src="${track.artwork || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'}" style="width: 38px; height: 38px; border-radius: 6px; object-fit: cover;" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
                    <span style="font-weight: 600; color: #fff;">${escapeHtml(track.title)}</span>
                  </div>
                </td>
                <td>${escapeHtml(track.artist)}</td>
                <td style="color: var(--text-tertiary);">${escapeHtml(track.genre || '-')}</td>
                <td style="text-align: right; font-family: var(--font-mono);">${formatDuration(track.duration)}</td>
                <td style="text-align: center;">
                  <button class="remove-pl-track-btn" data-track-id="${track.id}" aria-label="Remove ${escapeHtml(track.title)} from Playlist" title="Remove from Playlist" style="color: var(--text-tertiary); padding: 6px;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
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
        <div style="font-size: 1.15rem; font-weight: 600; color: #fff; margin-bottom: 6px;">This Playlist is Empty</div>
        <p style="font-size: 0.88rem; color: var(--text-tertiary); margin-bottom: 20px;">
          Find any song on Explore or Search and click the 3 dots to add it here.
        </p>
        <button class="spatial-btn spatial-btn-primary" id="btn-playlist-find-songs">Browse Songs</button>
      </div>
    `}
  `;

  // Row Play click
  container.querySelectorAll('.playlist-track-row').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.remove-pl-track-btn')) return;
      const tId = row.dataset.trackId;
      const target = tracks.find(t => t.id === tId);
      if (target) audioEngine.playTrack(target, tracks);
    });
  });

  // Remove track
  container.querySelectorAll('.remove-pl-track-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tId = btn.dataset.trackId;
      storage.removeTrackFromPlaylist(playlist.id, tId);
      renderPlaylistView(container, playlist.id);
      window.showToast('Removed track from playlist');
    });
  });

  // Play All
  container.querySelector('#btn-play-playlist')?.addEventListener('click', () => {
    if (tracks.length > 0) {
      audioEngine.playTrack(tracks[0], tracks);
      window.showToast(`Playing playlist "${playlist.title}"`);
    }
  });

  // Delete Playlist
  container.querySelector('#btn-delete-playlist')?.addEventListener('click', () => {
    if (confirm(`Are you sure you want to delete playlist "${playlist.title}"?`)) {
      storage.deletePlaylist(playlist.id);
      window.switchView('explore');
      window.showToast('Playlist deleted');
    }
  });

  container.querySelector('#btn-playlist-find-songs')?.addEventListener('click', () => {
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
