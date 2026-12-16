// Modal Dialogs: Create Playlist, Add to Playlist, Paste Direct YouTube / Stream URL
import { storage } from '../services/storage.js';
import { audioEngine } from '../audio/audioEngine.js';
import { musicEngine } from '../services/musicEngine.js';

export function setupModalHelpers() {
  const modalContainer = document.getElementById('modal-container');
  let lastFocusedElement = null;

  // Close helper
  function closeModal() {
    modalContainer.innerHTML = '';
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      try { lastFocusedElement.focus(); } catch (e) {}
    }
    lastFocusedElement = null;
  }

  function bindModalAccessibility() {
    lastFocusedElement = document.activeElement;
    const card = modalContainer.querySelector('.modal-card');
    if (card) {
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-modal', 'true');
    }
  }

  // Global Escape & focus trap for open modals
  window.addEventListener('keydown', (e) => {
    if (!modalContainer || !modalContainer.firstElementChild) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [...modalContainer.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter(el => !el.disabled && el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // 1. Create Playlist Modal
  window.openCreatePlaylistModal = function() {
    modalContainer.innerHTML = `
      <div class="modal-overlay" id="modal-bg">
        <div class="modal-card">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <h3 style="font-size: 1.25rem; font-weight: 700; color: #fff;">Create Playlist</h3>
            <button class="spatial-icon-btn" id="modal-close-btn" aria-label="Close modal" style="width: 32px; height: 32px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div style="display: flex; flex-direction: column; gap: 14px;">
            <div>
              <label style="display: block; font-size: 0.78rem; text-transform: uppercase; color: var(--text-tertiary); margin-bottom: 6px;">Playlist Name</label>
              <input type="text" id="new-pl-title" placeholder="e.g. Late Night Spatial Mix" style="width: 100%; padding: 12px 16px; border-radius: 12px; background: rgba(255, 255, 255, 0.08); border: 1px solid var(--glass-border); color: #fff; font-size: 0.95rem; outline: none;" />
            </div>

            <div>
              <label style="display: block; font-size: 0.78rem; text-transform: uppercase; color: var(--text-tertiary); margin-bottom: 6px;">Description (Optional)</label>
              <input type="text" id="new-pl-desc" placeholder="e.g. My favorite chill & study beats" style="width: 100%; padding: 12px 16px; border-radius: 12px; background: rgba(255, 255, 255, 0.08); border: 1px solid var(--glass-border); color: #fff; font-size: 0.95rem; outline: none;" />
            </div>

            <div>
              <label style="display: block; font-size: 0.78rem; text-transform: uppercase; color: var(--text-tertiary); margin-bottom: 6px;">Cover Image URL (Optional)</label>
              <input type="text" id="new-pl-cover" placeholder="https://..." style="width: 100%; padding: 12px 16px; border-radius: 12px; background: rgba(255, 255, 255, 0.08); border: 1px solid var(--glass-border); color: #fff; font-size: 0.95rem; outline: none;" />
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
            <button class="spatial-btn" id="modal-cancel-btn">Cancel</button>
            <button class="spatial-btn spatial-btn-primary" id="modal-submit-create-pl">Create Playlist</button>
          </div>
        </div>
      </div>
    `;

    const closeBtn = modalContainer.querySelector('#modal-close-btn');
    const cancelBtn = modalContainer.querySelector('#modal-cancel-btn');
    const submitBtn = modalContainer.querySelector('#modal-submit-create-pl');
    const titleInput = modalContainer.querySelector('#new-pl-title');
    const descInput = modalContainer.querySelector('#new-pl-desc');
    const coverInput = modalContainer.querySelector('#new-pl-cover');

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    modalContainer.querySelector('#modal-bg').addEventListener('click', (e) => {
      if (e.target.id === 'modal-bg') closeModal();
    });

    submitBtn.addEventListener('click', () => {
      const title = titleInput.value.trim();
      if (!title) {
        titleInput.style.borderColor = '#ef4444';
        return;
      }
      storage.createPlaylist(title, descInput.value.trim(), coverInput.value.trim());
      closeModal();
      window.showToast(`Playlist "${title}" created`);
    });

    bindModalAccessibility();
    setTimeout(() => titleInput.focus(), 50);
  };

  // 2. Add to Playlist Modal
  window.openAddToPlaylistModal = function(track) {
    const playlists = storage.getPlaylists();

    modalContainer.innerHTML = `
      <div class="modal-overlay" id="modal-bg">
        <div class="modal-card">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <h3 style="font-size: 1.25rem; font-weight: 700; color: #fff;">Add to Playlist</h3>
            <button class="spatial-icon-btn" id="modal-close-btn" aria-label="Close modal" style="width: 32px; height: 32px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div style="display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 12px; background: rgba(255, 255, 255, 0.05);">
            <img src="${track.artwork || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'}" style="width: 44px; height: 44px; border-radius: 8px; object-fit: cover;" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(track.title)}</div>
              <div style="font-size: 0.8rem; color: var(--text-secondary);">${escapeHtml(track.artist)}</div>
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; max-height: 240px; overflow-y: auto;">
            ${playlists.map(pl => `
              <div class="modal-pl-option" data-pl-id="${pl.id}" style="display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); cursor: pointer; transition: background 0.2s ease;">
                <img src="${pl.cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'}" style="width: 36px; height: 36px; border-radius: 8px; object-fit: cover;" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80'" />
                <div style="flex: 1; min-width: 0;">
                  <div style="font-size: 0.9rem; font-weight: 600; color: #fff;">${escapeHtml(pl.title)}</div>
                  <div style="font-size: 0.75rem; color: var(--text-tertiary);">${pl.tracks?.length || 0} tracks</div>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--text-tertiary);">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </div>
            `).join('')}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px;">
            <button class="spatial-btn" id="modal-new-pl-inline" style="font-size: 0.8rem;">+ New Playlist</button>
            <button class="spatial-btn" id="modal-cancel-btn">Close</button>
          </div>
        </div>
      </div>
    `;

    modalContainer.querySelector('#modal-close-btn').addEventListener('click', closeModal);
    modalContainer.querySelector('#modal-cancel-btn').addEventListener('click', closeModal);
    modalContainer.querySelector('#modal-bg').addEventListener('click', (e) => {
      if (e.target.id === 'modal-bg') closeModal();
    });

    modalContainer.querySelectorAll('.modal-pl-option').forEach(opt => {
      opt.addEventListener('click', () => {
        const plId = opt.dataset.plId;
        const added = storage.addTrackToPlaylist(plId, track);
        const pl = playlists.find(p => p.id === plId);
        closeModal();
        if (added) {
          window.showToast(`Added to "${pl.title}"`);
        } else {
          window.showToast(`Already in "${pl.title}"`);
        }
      });
    });

    bindModalAccessibility();
    modalContainer.querySelector('#modal-new-pl-inline').addEventListener('click', () => {
      closeModal();
      window.openCreatePlaylistModal();
    });
  };

  // 3. Play Direct YouTube / Audio Link Modal
  window.openDirectUrlModal = function() {
    modalContainer.innerHTML = `
      <div class="modal-overlay" id="modal-bg">
        <div class="modal-card">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <h3 style="font-size: 1.25rem; font-weight: 700; color: #fff;">Play Any Song or Link</h3>
            <button class="spatial-icon-btn" id="modal-close-btn" aria-label="Close modal" style="width: 32px; height: 32px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5;">
            Paste any YouTube URL, video ID, or direct MP3 audio link to stream it right away in Spatial UI for free!
          </p>

          <div style="display: flex; flex-direction: column; gap: 8px;">
            <input 
              type="text" 
              id="direct-url-input" 
              placeholder="e.g. https://www.youtube.com/watch?v=... or song name" 
              style="width: 100%; padding: 12px 16px; border-radius: 12px; background: rgba(255, 255, 255, 0.08); border: 1px solid var(--glass-border); color: #fff; font-size: 0.95rem; outline: none;" 
            />
          </div>

          <!-- Quick presets -->
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <span style="font-size: 0.72rem; text-transform: uppercase; color: var(--text-tertiary);">Quick Stream Links:</span>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button class="spatial-btn quick-stream-chip" data-val="BddP6PYo2gs" style="padding: 4px 10px; font-size: 0.75rem;">Kesariya (Arijit Singh)</button>
              <button class="spatial-btn quick-stream-chip" data-val="g0eO74UmRBs" style="padding: 4px 10px; font-size: 0.75rem;">Kal Ho Naa Ho</button>
              <button class="spatial-btn quick-stream-chip" data-val="IJq0yyWug1k" style="padding: 4px 10px; font-size: 0.75rem;">Tum Hi Ho (Aashiqui 2)</button>
              <button class="spatial-btn quick-stream-chip" data-val="P8PWN1OmZOA" style="padding: 4px 10px; font-size: 0.75rem;">Tu Jaane Na</button>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px;">
            <button class="spatial-btn" id="modal-cancel-btn">Cancel</button>
            <button class="spatial-btn spatial-btn-primary" id="modal-submit-play-url">Stream Now</button>
          </div>
        </div>
      </div>
    `;

    const closeBtn = modalContainer.querySelector('#modal-close-btn');
    const cancelBtn = modalContainer.querySelector('#modal-cancel-btn');
    const submitBtn = modalContainer.querySelector('#modal-submit-play-url');
    const urlInput = modalContainer.querySelector('#direct-url-input');

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    modalContainer.querySelector('#modal-bg').addEventListener('click', (e) => {
      if (e.target.id === 'modal-bg') closeModal();
    });

    modalContainer.querySelectorAll('.quick-stream-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        urlInput.value = chip.dataset.val;
      });
    });

    submitBtn.addEventListener('click', async () => {
      const val = urlInput.value.trim();
      if (!val) return;
      closeModal();
      window.showToast('Loading stream...');
      const results = await musicEngine.search(val);
      if (results && results.length > 0) {
        audioEngine.playTrack(results[0], results);
      }
    });

    bindModalAccessibility();
    setTimeout(() => urlInput.focus(), 50);
  };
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
