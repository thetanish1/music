import { iconSvg, escapeHtml } from './icons.js';
import { playerStore } from '../store/playerStore.js';
import { formatTime } from '../services/timeFormat.js';
import { calculateContrastPresentation } from '../backgrounds/contrastScrim.js';

let modalOverlay = null;
let previousFocusedEl = null;

export function closeDialog() {
  if (modalOverlay) {
    modalOverlay.remove();
    modalOverlay = null;
    if (previousFocusedEl && typeof previousFocusedEl.focus === 'function') {
      previousFocusedEl.focus();
    }
    previousFocusedEl = null;
  }
}

function showDialog(title, contentHtml, onMount = null) {
  closeDialog();
  previousFocusedEl = document.activeElement;

  const backdrop = document.createElement('div');
  backdrop.className = 'mp-modal-backdrop';
  backdrop.innerHTML = `
    <div class="mp-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="mp-dialog-title">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;">
        <h2 id="mp-dialog-title" style="margin:0;font-size:1.15rem;font-weight:700;">${escapeHtml(title)}</h2>
        <button type="button" class="mp-icon-btn mp-dialog-close" aria-label="Close dialog">${iconSvg('close', 18)}</button>
      </div>
      <div class="mp-dialog-body">${contentHtml}</div>
    </div>
  `;

  const host = document.querySelector('.mp-shell') || document.body;
  host.appendChild(backdrop);
  modalOverlay = backdrop;

  backdrop.querySelector('.mp-dialog-close')?.addEventListener('click', closeDialog);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeDialog();
  });

  const onKey = (e) => {
    if (!modalOverlay) {
      document.removeEventListener('keydown', onKey);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeDialog();
      document.removeEventListener('keydown', onKey);
    }
  };
  document.addEventListener('keydown', onKey);

  if (typeof onMount === 'function') onMount(backdrop);
}

export function openCreatePlaylistDialog(initialTrack = null) {
  showDialog(
    'New Playlist',
    `
      <form id="mp-new-pl-form" style="display:flex;flex-direction:column;gap:12px;">
        <label style="display:flex;flex-direction:column;gap:6px;font-size:0.85rem;font-weight:600;">
          Playlist Name
          <input id="mp-pl-name-input" type="text" required placeholder="e.g. Weekend Roadtrip"
            style="padding:10px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-elevated);color:var(--mp-text);" />
        </label>
        <label style="display:flex;flex-direction:column;gap:6px;font-size:0.85rem;font-weight:600;">
          Description
          <input id="mp-pl-desc-input" type="text" placeholder="Optional note"
            style="padding:10px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-elevated);color:var(--mp-text);" />
        </label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="mp-btn mp-dialog-cancel">Cancel</button>
          <button type="submit" class="mp-btn mp-btn-primary">Create</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector('.mp-dialog-cancel')?.addEventListener('click', closeDialog);
      const input = root.querySelector('#mp-pl-name-input');
      input?.focus();
      root.querySelector('#mp-new-pl-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = input.value.trim();
        if (!title) return;
        const desc = root.querySelector('#mp-pl-desc-input')?.value.trim() || '';
        const pl = playerStore.createPlaylist(title, desc, initialTrack ? [initialTrack.id] : []);
        closeDialog();
        playerStore.navigate('playlist', pl.id);
      });
    }
  );
}

export function openAddToPlaylistDialog(track) {
  if (!track) return;
  const pls = playerStore.state.playlists;
  showDialog(
    'Add to Playlist',
    `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${pls.map(pl => `
          <button type="button" class="mp-btn mp-pick-pl" data-pl-id="${escapeHtml(pl.id)}" style="justify-content:space-between;width:100%;border-radius:12px;">
            <span>${escapeHtml(pl.title)}</span>
            <span style="font-size:0.75rem;color:var(--mp-text-muted);">${pl.trackIds.length} songs</span>
          </button>
        `).join('')}
        <button type="button" class="mp-btn mp-btn-primary mp-pick-new-pl" style="margin-top:8px;width:100%;">
          ${iconSvg('plus', 16)} <span>New Playlist</span>
        </button>
      </div>
    `,
    (root) => {
      root.querySelectorAll('.mp-pick-pl').forEach(btn => {
        btn.addEventListener('click', () => {
          playerStore.addTrackToPlaylist(btn.dataset.plId, track.id);
          closeDialog();
        });
      });
      root.querySelector('.mp-pick-new-pl')?.addEventListener('click', () => {
        openCreatePlaylistDialog(track);
      });
    }
  );
}

export function openTrackInfoDialog(track) {
  if (!track) return;
  const assign = playerStore.getBackgroundAssignment(track.id);
  const photo = assign?.photo;
  const pres = photo ? calculateContrastPresentation(photo) : null;

  showDialog(
    'Song Info',
    `
      <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px;">
        <img src="${escapeHtml(track.artwork)}" alt="" style="width:72px;height:72px;border-radius:12px;object-fit:cover;" />
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:1rem;">${escapeHtml(track.title)}</div>
          <div style="color:var(--mp-text-secondary);font-size:0.88rem;">${escapeHtml(track.artist)}</div>
        </div>
      </div>
      <dl style="display:grid;grid-template-columns:110px 1fr;gap:8px 12px;font-size:0.85rem;margin:0 0 16px;">
        <dt style="color:var(--mp-text-muted);">Album</dt><dd style="margin:0;">${escapeHtml(track.album)}</dd>
        <dt style="color:var(--mp-text-muted);">Genre</dt><dd style="margin:0;">${escapeHtml(track.genre)}</dd>
        <dt style="color:var(--mp-text-muted);">Year</dt><dd style="margin:0;">${escapeHtml(track.year || '2025')}</dd>
        <dt style="color:var(--mp-text-muted);">Duration</dt><dd style="margin:0;">${formatTime(track.duration)}</dd>
        <dt style="color:var(--mp-text-muted);">Lyrics</dt><dd style="margin:0;">${track.lrcLyrics ? 'Time-synced LRC' : (track.plainLyrics ? 'Plain text' : 'Instrumental / None')}</dd>
      </dl>

      <div style="padding:12px;border-radius:12px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border);">
        <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--mp-accent);margin-bottom:6px;">Now Showing Background</div>
        ${photo ? `
          <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(photo.caption)}</div>
          <div style="font-size:0.78rem;color:var(--mp-text-muted);margin:2px 0 8px;">${escapeHtml(photo.fileName)} · Contrast ${pres?.verifiedContrast}:1 (WCAG AA)</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            ${photo.tags.map(t => `<span style="font-size:0.72rem;padding:2px 8px;border-radius:999px;background:var(--mp-surface-hover);">${escapeHtml(t)}</span>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="mp-btn mp-info-lock-bg">${assign.locked ? 'Unlock Photo' : 'Lock this photo to song'}</button>
            <button type="button" class="mp-btn mp-info-reshuffle-bg">Reshuffle backgrounds</button>
          </div>
        ` : `<div style="font-size:0.84rem;color:var(--mp-text-muted);">Cover-art gradient backdrop</div>`}
      </div>
    `,
    (root) => {
      root.querySelector('.mp-info-lock-bg')?.addEventListener('click', () => {
        if (!photo) return;
        if (assign.locked) playerStore.unlockBackground(track.id);
        else playerStore.lockBackground(track.id, photo.id);
        openTrackInfoDialog(track);
      });
      root.querySelector('.mp-info-reshuffle-bg')?.addEventListener('click', () => {
        playerStore.reshuffleBackgrounds();
        openTrackInfoDialog(track);
      });
    }
  );
}

export function openShortcutsDialog() {
  const rows = [
    ['Space', 'Play / Pause'],
    ['Left / Right', 'Seek -5s / +5s'],
    ['Shift + Left / Right', 'Previous / Next Track'],
    ['Up / Down', 'Volume Up / Down'],
    ['M', 'Mute / Unmute'],
    ['S', 'Toggle Shuffle'],
    ['R', 'Cycle Repeat (Off / All / One)'],
    ['L', 'Open Lyrics'],
    ['Q', 'Open Queue'],
    ['F', 'Open Full-Screen Now Playing'],
    ['/', 'Focus Search'],
    ['Esc', 'Close Now Playing / Modal'],
    ['?', 'Show This Shortcuts Guide']
  ];

  showDialog(
    'Keyboard Shortcuts',
    `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${rows.map(([key, label]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--mp-border);">
            <span style="font-size:0.86rem;color:var(--mp-text-secondary);">${label}</span>
            <kbd style="padding:3px 8px;border-radius:6px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border-strong);font-family:var(--mp-font-mono);font-size:0.78rem;">${key}</kbd>
          </div>
        `).join('')}
      </div>
    `
  );
}
