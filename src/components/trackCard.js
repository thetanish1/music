// Reusable Track Card Component with 3D Parallax and Action Menu
import { storage } from '../services/storage.js';

export function createTrackCard(track, onPlay, onAddPlaylist = null) {
  const card = document.createElement('div');
  card.className = 'track-card tilt-card';
  card.dataset.trackId = track.id;

  const isLiked = storage.isLiked(track.id);

  const durationMin = track.duration 
    ? `${Math.floor(track.duration / 60)}:${String(Math.floor(track.duration % 60)).padStart(2, '0')}`
    : '--:--';

  const sourceLabels = {
    audius: 'Audius Full',
    saavn: 'Full Audio',
    direct: 'Direct Stream',
    youtube: 'Full Track'
  };
  const sourceBadge = sourceLabels[track.source] || 'Full Track';

  const ytId = track.youtubeId || (track.id && track.id.startsWith('yt-') ? track.id.replace('yt-', '') : '');
  const fallbackYt = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80';
  const artworkUrl = track.artwork || fallbackYt;

  card.innerHTML = `
    <div class="track-card-thumb-wrap">
      <img 
        src="${artworkUrl}" 
        alt="${escapeHtml(track.title)}" 
        class="track-card-thumb" 
        loading="lazy" 
        onerror="if(this.dataset.fallback!=='1'){this.dataset.fallback='1';this.src='${fallbackYt}';}else{this.onerror=null;this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80';}"
      />
      <div class="track-card-overlay">
        <button class="track-play-badge" aria-label="Play ${escapeHtml(track.title)}" title="Play Track">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
        </button>
      </div>
    </div>
    <div class="tilt-content" style="min-width: 0; display: flex; flex-direction: column; gap: 4px;">
      <div class="track-card-title" title="${escapeHtml(track.title)}">${escapeHtml(track.title)}</div>
      <div class="track-card-artist" title="${escapeHtml(track.artist)}">${escapeHtml(track.artist)}</div>
      <div class="track-card-footer">
        <span class="source-tag">${sourceBadge}</span>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-family: var(--font-mono); font-size: 0.7rem; color: var(--text-tertiary);">${durationMin}</span>
          <button class="card-like-btn ${isLiked ? 'liked' : ''}" aria-label="Like ${escapeHtml(track.title)}" title="Like Track" style="color: ${isLiked ? '#ef4444' : 'var(--text-tertiary)'}; cursor: pointer;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
            </svg>
          </button>
          <button class="card-more-btn" aria-label="Add ${escapeHtml(track.title)} to playlist" title="Add to Playlist" style="color: var(--text-tertiary); cursor: pointer;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="1"></circle>
              <circle cx="19" cy="12" r="1"></circle>
              <circle cx="5" cy="12" r="1"></circle>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `;

  // Play Click
  card.addEventListener('click', (e) => {
    if (e.target.closest('.card-like-btn') || e.target.closest('.card-more-btn')) return;
    if (typeof onPlay === 'function') onPlay(track);
  });

  // Like Click
  const likeBtn = card.querySelector('.card-like-btn');
  likeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const liked = storage.toggleLike(track);
    likeBtn.classList.toggle('liked', liked);
    likeBtn.style.color = liked ? '#ef4444' : 'var(--text-tertiary)';
    const svg = likeBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
    window.showToast(liked ? `Added "${track.title}" to Liked Songs` : `Removed "${track.title}" from Liked`);
  });

  // Add to Playlist Click
  const moreBtn = card.querySelector('.card-more-btn');
  moreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof onAddPlaylist === 'function') {
      onAddPlaylist(track);
    } else {
      window.openAddToPlaylistModal(track);
    }
  });

  return card;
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
