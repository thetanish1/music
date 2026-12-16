import { playerStore } from '../store/playerStore.js';
import { createTrackRow } from '../components/TrackRow.js';
import { formatTotalDuration } from '../services/timeFormat.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export function renderPlaylistPage(container, playlistId) {
  const isSmart = String(playlistId).startsWith('smart-');
  const pl = isSmart
    ? playerStore.getSmartPlaylist(playlistId)
    : playerStore.state.playlists.find(p => p.id === playlistId);

  if (!pl) {
    container.innerHTML = `<p style="color:var(--mp-text-muted);">Playlist not found.</p>`;
    return;
  }

  const tracks = isSmart ? pl.tracks : playerStore.getPlaylistTracks(pl);
  const totalSec = tracks.reduce((s, t) => s + (t.duration || 0), 0);
  const collageArts = tracks.slice(0, 4).map(t => t.artwork).filter(Boolean);

  container.innerHTML = `
    <div style="display:flex;gap:28px;align-items:flex-end;flex-wrap:wrap;margin-bottom:28px;">
      <div style="width:210px;height:210px;border-radius:18px;overflow:hidden;background:var(--mp-bg-elevated);box-shadow:var(--mp-shadow-lg);display:grid;${collageArts.length >= 4 ? 'grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;' : ''}">
        ${collageArts.length >= 4
          ? collageArts.map(src => `<img src="${escapeHtml(src)}" alt="" style="width:100%;height:100%;object-fit:cover;" />`).join('')
          : collageArts[0]
            ? `<img src="${escapeHtml(collageArts[0])}" alt="" style="width:100%;height:100%;object-fit:cover;" />`
            : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--mp-text-muted);">${iconSvg('music', 56)}</div>`
        }
      </div>

      <div style="flex:1;min-width:240px;">
        <span style="font-size:0.76rem;font-weight:700;text-transform:uppercase;color:var(--mp-accent);letter-spacing:0.06em;">
          ${isSmart ? 'Smart Playlist' : 'Playlist'}
        </span>
        <h1 class="mp-page-title" style="margin:4px 0 8px;">${escapeHtml(pl.title)}</h1>
        ${pl.description ? `<p style="color:var(--mp-text-secondary);font-size:0.9rem;margin:0 0 8px;">${escapeHtml(pl.description)}</p>` : ''}
        <div style="font-size:0.84rem;color:var(--mp-text-muted);margin-bottom:16px;">
          ${tracks.length} song${tracks.length === 1 ? '' : 's'} · ${formatTotalDuration(totalSec)}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="mp-btn mp-btn-primary" id="mp-pl-play-btn">${iconSvg('play', 16, 'style="fill:currentColor;"')} Play</button>
          <button type="button" class="mp-btn" id="mp-pl-shuffle-btn">${iconSvg('shuffle', 16)} Shuffle</button>
          ${!isSmart ? `
            <button type="button" class="mp-btn" id="mp-pl-rename-btn">Rename</button>
            <button type="button" class="mp-btn" id="mp-pl-dup-btn">${iconSvg('copy', 15)} Duplicate</button>
            <button type="button" class="mp-btn" id="mp-pl-del-btn" style="color:var(--mp-accent);">${iconSvg('trash', 15)} Delete</button>
          ` : ''}
        </div>
      </div>
    </div>

    <div class="mp-track-list" id="mp-playlist-tracks"></div>
  `;

  container.querySelector('#mp-pl-play-btn')?.addEventListener('click', () => {
    if (tracks.length) playerStore.playTrack(tracks[0], tracks);
  });
  container.querySelector('#mp-pl-shuffle-btn')?.addEventListener('click', () => {
    if (tracks.length) {
      if (!playerStore.state.isShuffled) playerStore.toggleShuffle();
      playerStore.playTrack(tracks[0], tracks);
    }
  });

  if (!isSmart) {
    container.querySelector('#mp-pl-rename-btn')?.addEventListener('click', () => {
      const nextName = window.prompt('Rename playlist:', pl.title);
      if (nextName && nextName.trim()) {
        playerStore.renamePlaylist(pl.id, nextName.trim());
        renderPlaylistPage(container, pl.id);
      }
    });
    container.querySelector('#mp-pl-dup-btn')?.addEventListener('click', () => {
      const copy = playerStore.duplicatePlaylist(pl.id);
      if (copy) playerStore.navigate('playlist', copy.id);
    });
    container.querySelector('#mp-pl-del-btn')?.addEventListener('click', () => {
      playerStore.deletePlaylist(pl.id);
    });
  }

  const listHost = container.querySelector('#mp-playlist-tracks');
  if (tracks.length === 0) {
    listHost.innerHTML = `<p style="color:var(--mp-text-muted);">No songs yet. Use the "+" or "..." menu on any song to add tracks here.</p>`;
    return;
  }

  let dragIdx = null;
  tracks.forEach((t, i) => {
    const extraHtml = !isSmart
      ? `
        <button type="button" class="mp-icon-btn mp-pl-move-up" data-idx="${i}" aria-label="Move up" title="Move up">${iconSvg('up', 14)}</button>
        <button type="button" class="mp-icon-btn mp-pl-remove" data-track-id="${escapeHtml(t.id)}" aria-label="Remove from playlist" title="Remove">${iconSvg('trash', 14)}</button>
      `
      : '';
    const row = createTrackRow(t, i, (tr) => playerStore.playTrack(tr, tracks), { extraActionsHtml: extraHtml });
    if (!isSmart) {
      row.draggable = true;
      row.addEventListener('dragstart', () => { dragIdx = i; });
      row.addEventListener('dragover', (e) => e.preventDefault());
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        if (dragIdx !== null && dragIdx !== i) {
          playerStore.reorderPlaylistTracks(pl.id, dragIdx, i);
          renderPlaylistPage(container, pl.id);
        }
      });
      row.querySelector('.mp-pl-move-up')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (i > 0) {
          playerStore.reorderPlaylistTracks(pl.id, i, i - 1);
          renderPlaylistPage(container, pl.id);
        }
      });
      row.querySelector('.mp-pl-remove')?.addEventListener('click', (e) => {
        e.stopPropagation();
        playerStore.removeTrackFromPlaylist(pl.id, t.id);
        renderPlaylistPage(container, pl.id);
      });
    }
    listHost.appendChild(row);
  });
}
