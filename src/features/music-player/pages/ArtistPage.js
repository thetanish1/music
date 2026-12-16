import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createTrackRow } from '../components/TrackRow.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export async function renderArtistPage(container, artistId) {
  const provider = getMusicProvider();
  const { artist, topTracks, albums } = await provider.getArtist(artistId);

  if (!artist) {
    container.innerHTML = `<p style="color:var(--mp-text-muted);">Artist not found.</p>`;
    return;
  }

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;margin-bottom:28px;">
      <img src="${escapeHtml(artist.artwork)}" alt="${escapeHtml(artist.name)}" style="width:168px;height:168px;border-radius:999px;object-fit:cover;box-shadow:var(--mp-shadow-lg);" />
      <div style="flex:1;min-width:220px;">
        <span style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:var(--mp-accent);letter-spacing:0.06em;">${escapeHtml(artist.genre)}</span>
        <h1 class="mp-page-title" style="margin:4px 0 8px;">${escapeHtml(artist.name)}</h1>
        <p style="color:var(--mp-text-secondary);font-size:0.92rem;max-width:580px;margin:0 0 16px;">${escapeHtml(artist.bio)}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="mp-btn mp-btn-primary" id="mp-art-play-btn">${iconSvg('play', 16, 'style="fill:currentColor;"')} Play Top Songs</button>
          <button type="button" class="mp-btn" id="mp-art-shuffle-btn">${iconSvg('shuffle', 16)} Shuffle</button>
        </div>
      </div>
    </div>

    <section class="mp-section">
      <h2 class="mp-section-title" style="margin-bottom:12px;">Top Songs</h2>
      <div class="mp-track-list" id="mp-artist-tracks"></div>
    </section>

    <section class="mp-section">
      <h2 class="mp-section-title" style="margin-bottom:12px;">Albums</h2>
      <div class="mp-card-grid" id="mp-artist-albums"></div>
    </section>
  `;

  container.querySelector('#mp-art-play-btn')?.addEventListener('click', () => {
    if (topTracks.length) playerStore.playTrack(topTracks[0], topTracks);
  });
  container.querySelector('#mp-art-shuffle-btn')?.addEventListener('click', () => {
    if (topTracks.length) {
      if (!playerStore.state.isShuffled) playerStore.toggleShuffle();
      playerStore.playTrack(topTracks[0], topTracks);
    }
  });

  const tracksHost = container.querySelector('#mp-artist-tracks');
  topTracks.forEach((t, i) => tracksHost.appendChild(createTrackRow(t, i, (tr) => playerStore.playTrack(tr, topTracks))));

  const albGrid = container.querySelector('#mp-artist-albums');
  albums.forEach(alb => albGrid.appendChild(createAlbumCard({
    title: alb.title,
    subtitle: alb.year,
    artwork: alb.artwork,
    onOpen: () => playerStore.navigate('album', alb.id)
  })));
}
