import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createTrackRow } from '../components/TrackRow.js';
import { formatTotalDuration } from '../services/timeFormat.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export async function renderAlbumPage(container, albumId) {
  const provider = getMusicProvider();
  const { album, tracks } = await provider.getAlbum(albumId);

  if (!album) {
    container.innerHTML = `<p style="color:var(--mp-text-muted);">Album not found.</p>`;
    return;
  }

  const totalSec = tracks.reduce((sum, t) => sum + (t.duration || 0), 0);
  const allDownloaded = tracks.length > 0 && tracks.every(t => playerStore.isDownloaded(t.id));

  container.innerHTML = `
    <div style="display:flex;gap:28px;align-items:flex-end;flex-wrap:wrap;margin-bottom:28px;">
      <img src="${escapeHtml(album.artwork)}" alt="${escapeHtml(album.title)}" style="width:220px;height:220px;border-radius:18px;object-fit:cover;box-shadow:var(--mp-shadow-lg);" />
      <div style="flex:1;min-width:240px;">
        <h1 class="mp-page-title" style="margin:0 0 6px;">${escapeHtml(album.title)}</h1>
        <button type="button" id="mp-alb-artist-link" style="background:none;border:none;padding:0;color:var(--mp-accent);font-size:1.1rem;font-weight:700;cursor:pointer;margin-bottom:6px;">
          ${escapeHtml(album.artist)}
        </button>
        <div style="font-size:0.84rem;color:var(--mp-text-muted);margin-bottom:12px;">
          ${escapeHtml(album.genre)} · ${escapeHtml(album.year)} · ${tracks.length} songs, ${formatTotalDuration(totalSec)}
        </div>
        ${album.editorialNote ? `<p style="font-size:0.88rem;color:var(--mp-text-secondary);max-width:560px;margin:0 0 16px;">${escapeHtml(album.editorialNote)}</p>` : ''}
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="mp-btn mp-btn-primary" id="mp-alb-play-btn">${iconSvg('play', 16, 'style="fill:currentColor;"')} Play</button>
          <button type="button" class="mp-btn" id="mp-alb-shuffle-btn">${iconSvg('shuffle', 16)} Shuffle</button>
          <button type="button" class="mp-btn" id="mp-alb-dl-btn">${iconSvg(allDownloaded ? 'check' : 'download', 16)} ${allDownloaded ? 'Downloaded' : 'Download Offline'}</button>
        </div>
      </div>
    </div>

    <div class="mp-track-list" id="mp-album-tracks"></div>
  `;

  container.querySelector('#mp-alb-artist-link')?.addEventListener('click', () => {
    playerStore.navigate('artist', album.artistId);
  });
  container.querySelector('#mp-alb-play-btn')?.addEventListener('click', () => {
    if (tracks.length) playerStore.playTrack(tracks[0], tracks);
  });
  container.querySelector('#mp-alb-shuffle-btn')?.addEventListener('click', () => {
    if (tracks.length) {
      if (!playerStore.state.isShuffled) playerStore.toggleShuffle();
      playerStore.playTrack(tracks[0], tracks);
    }
  });
  container.querySelector('#mp-alb-dl-btn')?.addEventListener('click', async () => {
    for (const tr of tracks) {
      if (allDownloaded) await playerStore.removeDownload(tr);
      else await playerStore.downloadTrack(tr);
    }
    renderAlbumPage(container, albumId);
  });

  const listHost = container.querySelector('#mp-album-tracks');
  tracks.forEach((t, i) => listHost.appendChild(createTrackRow(t, i, (tr) => playerStore.playTrack(tr, tracks))));
}
