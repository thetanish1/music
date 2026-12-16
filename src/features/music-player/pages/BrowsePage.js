import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { createTrackRow } from '../components/TrackRow.js';
import { escapeHtml } from '../components/icons.js';

export async function renderBrowsePage(container) {
  const provider = getMusicProvider();
  const { genres, newReleases, charts } = await provider.browse();

  let selectedGenre = null;

  const renderContent = () => {
    const filteredCharts = selectedGenre
      ? charts.filter(t => t.genre === selectedGenre)
      : charts;

    container.innerHTML = `
      <h1 class="mp-page-title">Browse</h1>

      <section class="mp-section">
        <div class="mp-section-header">
          <h2 class="mp-section-title">Genres &amp; Moods</h2>
          ${selectedGenre ? `<button type="button" class="mp-btn" id="mp-browse-clear-genre">All Genres</button>` : ''}
        </div>
        <div class="mp-genre-grid">
          ${genres.map(g => `
            <button type="button" class="mp-genre-tile" data-genre="${escapeHtml(g.id)}" style="background:linear-gradient(135deg, ${escapeHtml(g.color)}, #18181b);${selectedGenre === g.id ? 'outline:3px solid var(--mp-text);outline-offset:2px;' : ''}">
              <span>${escapeHtml(g.name)}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="mp-section">
        <div class="mp-section-header">
          <h2 class="mp-section-title">New Releases</h2>
        </div>
        <div class="mp-card-grid" id="mp-browse-releases"></div>
      </section>

      <section class="mp-section">
        <div class="mp-section-header">
          <h2 class="mp-section-title">${selectedGenre ? `${escapeHtml(selectedGenre)} Charts` : 'Top Charts'}</h2>
        </div>
        <div class="mp-track-list" id="mp-browse-charts"></div>
      </section>
    `;

    container.querySelector('#mp-browse-clear-genre')?.addEventListener('click', () => {
      selectedGenre = null;
      renderContent();
    });

    container.querySelectorAll('[data-genre]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedGenre = btn.dataset.genre === selectedGenre ? null : btn.dataset.genre;
        renderContent();
      });
    });

    const relGrid = container.querySelector('#mp-browse-releases');
    newReleases.forEach(alb => {
      relGrid.appendChild(createAlbumCard({
        title: alb.title,
        subtitle: alb.artist,
        artwork: alb.artwork,
        onOpen: () => playerStore.navigate('album', alb.id),
        onPlay: async () => {
          const { tracks } = await provider.getAlbum(alb.id);
          if (tracks.length) playerStore.playTrack(tracks[0], tracks);
        }
      }));
    });

    const chartsHost = container.querySelector('#mp-browse-charts');
    if (filteredCharts.length === 0) {
      chartsHost.innerHTML = `<p style="color:var(--mp-text-muted);">No chart tracks in this category yet.</p>`;
    } else {
      filteredCharts.forEach((t, i) => {
        chartsHost.appendChild(createTrackRow(t, i, (tr) => playerStore.playTrack(tr, filteredCharts)));
      });
    }
  };

  renderContent();
}
