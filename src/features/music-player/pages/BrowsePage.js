import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { createTrackRow } from '../components/TrackRow.js';
import { escapeHtml } from '../components/icons.js';

export async function renderBrowsePage(container) {
  const provider = getMusicProvider();
  const { genres, newReleases, charts } = await provider.browse();

  let selectedIndustry = null;
  let industryTracks = charts;

  const loadIndustry = async (industryId) => {
    selectedIndustry = industryId;
    if (!industryId) {
      industryTracks = charts;
      renderContent();
      return;
    }
    if (typeof provider.getIndustryTracks === 'function') {
      industryTracks = await provider.getIndustryTracks(industryId);
    } else {
      industryTracks = charts.filter(t => t.genre === industryId);
    }
    renderContent();
  };

  const renderContent = () => {
    const selectedLabel = genres.find(g => g.id === selectedIndustry)?.name || 'Top Industry Charts';

    container.innerHTML = `
      <h1 class="mp-page-title">Browse</h1>

      <section class="mp-section">
        <div class="mp-section-header">
          <h2 class="mp-section-title">Music Industries &amp; Genres</h2>
          ${selectedIndustry ? `<button type="button" class="mp-btn" id="mp-browse-clear-genre">All Industries</button>` : ''}
        </div>
        <div class="mp-genre-grid">
          ${genres.map(g => `
            <button type="button" class="mp-genre-tile" data-genre="${escapeHtml(g.id)}" style="background:linear-gradient(135deg, ${escapeHtml(g.color)}, #18181b);${selectedIndustry === g.id ? 'outline:3px solid var(--mp-text);outline-offset:2px;' : ''}">
              <span>${escapeHtml(g.name)}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="mp-section">
        <div class="mp-section-header">
          <h2 class="mp-section-title">${escapeHtml(selectedLabel)} (${industryTracks.length})</h2>
        </div>
        <div class="mp-track-list" id="mp-browse-charts"></div>
      </section>

      <section class="mp-section">
        <div class="mp-section-header">
          <h2 class="mp-section-title">New Releases &amp; Albums</h2>
        </div>
        <div class="mp-card-grid" id="mp-browse-releases"></div>
      </section>
    `;

    container.querySelector('#mp-browse-clear-genre')?.addEventListener('click', () => loadIndustry(null));

    container.querySelectorAll('[data-genre]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.genre === selectedIndustry ? null : btn.dataset.genre;
        loadIndustry(next);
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
    if (industryTracks.length === 0) {
      chartsHost.innerHTML = `<p style="color:var(--mp-text-muted);">No tracks found for this industry yet.</p>`;
    } else {
      industryTracks.forEach((t, i) => {
        chartsHost.appendChild(createTrackRow(t, i, (tr) => playerStore.playTrack(tr, industryTracks)));
      });
    }
  };

  renderContent();
}
