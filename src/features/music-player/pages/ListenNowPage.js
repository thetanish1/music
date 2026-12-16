import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { createTrackRow } from '../components/TrackRow.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export async function renderListenNowPage(container) {
  container.innerHTML = `<h1 class="mp-page-title">Listen Now</h1><div class="mp-card-grid">${new Array(4).fill(0).map(() => '<div style="aspect-ratio:1/1;border-radius:16px;background:var(--mp-bg-elevated);"></div>').join('')}</div>`;

  const provider = getMusicProvider();
  const { madeForYou, topPicks, newReleases } = await provider.getHome();
  const allTracks = playerStore.allTracks;
  const trackMap = new Map(allTracks.map(t => [t.id, t]));
  const recentTracks = playerStore.state.history.map(id => trackMap.get(id)).filter(Boolean);

  container.innerHTML = `
    <h1 class="mp-page-title">Listen Now</h1>

    <section class="mp-section">
      <div class="mp-section-header">
        <h2 class="mp-section-title">Top Picks For You</h2>
      </div>
      <div class="mp-mix-grid" id="mp-made-for-you"></div>
    </section>

    <section class="mp-section">
      <div class="mp-section-header">
        <h2 class="mp-section-title">Recently Played</h2>
      </div>
      ${recentTracks.length > 0
        ? `<div class="mp-track-list" id="mp-recent-list"></div>`
        : `<p style="color:var(--mp-text-muted);font-size:0.9rem;">Play any song or mix to build your listening history.</p>`
      }
    </section>

    <section class="mp-section">
      <div class="mp-section-header">
        <h2 class="mp-section-title">Smart Mixes &amp; Albums</h2>
      </div>
      <div class="mp-card-grid" id="mp-home-albums"></div>
    </section>

    <section class="mp-section">
      <div class="mp-section-header">
        <h2 class="mp-section-title">Featured Songs</h2>
        <button type="button" class="mp-btn mp-btn-primary" id="mp-home-play-all">
          ${iconSvg('play', 16, 'style="fill:currentColor;"')} Play All
        </button>
      </div>
      <div class="mp-track-list" id="mp-home-tracks"></div>
    </section>
  `;

  const mfyGrid = container.querySelector('#mp-made-for-you');
  madeForYou.forEach(mix => {
    const card = createAlbumCard({
      title: mix.title,
      subtitle: mix.subtitle,
      artwork: mix.artwork,
      onOpen: () => mix.tracks?.length && playerStore.playTrack(mix.tracks[0], mix.tracks),
      onPlay: () => mix.tracks?.length && playerStore.playTrack(mix.tracks[0], mix.tracks)
    });
    mfyGrid.appendChild(card);
  });

  const recentHost = container.querySelector('#mp-recent-list');
  if (recentHost) {
    recentTracks.slice(0, 5).forEach((t, i) => {
      recentHost.appendChild(createTrackRow(t, i, (tr) => playerStore.playTrack(tr, recentTracks)));
    });
  }

  const albumGrid = container.querySelector('#mp-home-albums');
  // Smart playlists cards
  ['smart-recent', 'smart-most-played'].forEach(smartId => {
    const sp = playerStore.getSmartPlaylist(smartId);
    const cover = sp.tracks[0]?.artwork || '';
    albumGrid.appendChild(createAlbumCard({
      title: sp.title,
      subtitle: `Smart Playlist · ${sp.tracks.length} tracks`,
      artwork: cover,
      onOpen: () => playerStore.navigate('playlist', smartId),
      onPlay: () => sp.tracks.length && playerStore.playTrack(sp.tracks[0], sp.tracks)
    }));
  });

  newReleases.forEach(alb => {
    albumGrid.appendChild(createAlbumCard({
      title: alb.title,
      subtitle: `${alb.artist} · ${escapeHtml(alb.year)}`,
      artwork: alb.artwork,
      onOpen: () => playerStore.navigate('album', alb.id),
      onPlay: async () => {
        const { tracks } = await provider.getAlbum(alb.id);
        if (tracks.length) playerStore.playTrack(tracks[0], tracks);
      }
    }));
  });

  const tracksHost = container.querySelector('#mp-home-tracks');
  topPicks.forEach((t, i) => {
    tracksHost.appendChild(createTrackRow(t, i, (tr) => playerStore.playTrack(tr, topPicks)));
  });

  container.querySelector('#mp-home-play-all')?.addEventListener('click', () => {
    if (topPicks.length) playerStore.playTrack(topPicks[0], topPicks);
  });
}
