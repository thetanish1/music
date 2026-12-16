import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export async function renderRadioPage(container) {
  const provider = getMusicProvider();
  const stations = await provider.getRadioStations();

  container.innerHTML = `
    <h1 class="mp-page-title">Radio</h1>
    <p style="color:var(--mp-text-muted);margin:-8px 0 24px;">Curated genre stations ready for continuous listening.</p>
    <div class="mp-mix-grid" id="mp-radio-grid">
      ${stations.map(st => `
        <div class="mp-card" style="background:var(--mp-bg-elevated);padding:14px;border-radius:18px;border:1px solid var(--mp-border);" data-station-id="${escapeHtml(st.id)}">
          <div class="mp-art-frame" style="margin-bottom:8px;">
            <img src="${escapeHtml(st.artwork)}" alt="${escapeHtml(st.title)}" />
            <button type="button" class="mp-card-play-fab" style="opacity:1;transform:none;" aria-label="Play ${escapeHtml(st.title)}">
              ${iconSvg('play', 16, 'style="fill:currentColor;"')}
            </button>
          </div>
          <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--mp-accent);">Live Station</div>
          <div class="mp-card-title" style="font-size:1.05rem;">${escapeHtml(st.title)}</div>
          <div class="mp-card-sub">${escapeHtml(st.subtitle)} · ${st.tracks.length} tracks</div>
        </div>
      `).join('')}
    </div>
  `;

  container.querySelectorAll('[data-station-id]').forEach(el => {
    el.addEventListener('click', () => {
      const station = stations.find(s => s.id === el.dataset.stationId);
      if (station?.tracks?.length) {
        playerStore.playTrack(station.tracks[0], station.tracks);
      }
    });
  });
}
