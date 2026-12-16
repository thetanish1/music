// Search View Component: Dynamic multi-engine search for any song
import { musicEngine } from '../services/musicEngine.js';
import { createTrackCard } from '../components/trackCard.js';
import { audioEngine } from '../audio/audioEngine.js';

export function renderSearchView(container, initialQuery = '', initialEngine = 'all') {
  container.innerHTML = `
    <div>
      <div class="section-header">
        <h2 class="section-title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
          <span id="search-view-title">Khojiye Hindi Gaane (Search Music)</span>
        </h2>
        <span class="section-subtitle" id="search-status-subtitle">Millions of Bollywood, Hindi Lofi & Indian tracks free</span>
      </div>

      <!-- Quick Search Suggestion Chips -->
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 24px;">
        <span style="font-size: 0.8rem; color: var(--text-tertiary); align-self: center;">Popular Searches:</span>
        ${['Arijit Singh', 'Hindi Lofi', '90s Bollywood', 'Atif Aslam', 'Shreya Ghoshal', 'Desi Party', 'KK Songs', 'Diljit Dosanjh', 'Mohit Chauhan', 'Lata Mangeshkar'].map(tag => `
          <button class="spatial-btn search-chip" data-query="${tag}" style="padding: 6px 14px; font-size: 0.8rem;">
            ${tag}
          </button>
        `).join('')}
      </div>

      <!-- Results Grid -->
      <div id="search-results-grid" class="track-grid"></div>

      <!-- Empty / Loading State -->
      <div id="search-state-message" style="display: none; text-align: center; padding: 60px 20px; color: var(--text-tertiary);"></div>
    </div>
  `;

  const resultsGrid = container.querySelector('#search-results-grid');
  const stateMessage = container.querySelector('#search-state-message');
  const title = container.querySelector('#search-view-title');
  const subtitle = container.querySelector('#search-status-subtitle');

  // Trigger search
  async function performSearch(query, engine = 'all') {
    if (!query) {
      title.textContent = 'Search Online Music';
      subtitle.textContent = 'Type in the top bar or pick a suggestion below';
      resultsGrid.innerHTML = '';
      stateMessage.style.display = 'none';
      return;
    }

    title.textContent = `Results for "${query}"`;
    subtitle.textContent = 'Searching global streaming networks...';
    stateMessage.style.display = 'block';
    stateMessage.innerHTML = `
      <div style="font-size: 1.1rem; color: var(--text-secondary); margin-bottom: 8px;">Searching online libraries...</div>
      <div style="font-size: 0.85rem; color: var(--text-tertiary);">Contacting Full HD Audio, Audius and YouTube streaming nodes</div>
    `;
    resultsGrid.innerHTML = '';

    const results = await musicEngine.search(query, engine);

    if (results.length === 0) {
      subtitle.textContent = '0 songs found';
      stateMessage.innerHTML = `
        <div style="font-size: 1.2rem; color: #fff; margin-bottom: 8px;">No exact matches found</div>
        <p style="font-size: 0.88rem; color: var(--text-tertiary); max-width: 400px; margin: 0 auto 16px auto;">
          Try searching for artist names or paste a direct YouTube music URL or video ID.
        </p>
        <button class="spatial-btn spatial-btn-primary" id="btn-search-paste-link">Paste YouTube Link</button>
      `;
      stateMessage.querySelector('#btn-search-paste-link')?.addEventListener('click', () => {
        window.openDirectUrlModal();
      });
      return;
    }

    stateMessage.style.display = 'none';
    subtitle.textContent = `${results.length} songs available to stream`;

    results.forEach(track => {
      const card = createTrackCard(track, (t) => {
        audioEngine.playTrack(t, results);
      });
      resultsGrid.appendChild(card);
    });
  }

  // Quick suggestion chips
  container.querySelectorAll('.search-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const q = chip.dataset.query;
      const topInput = document.getElementById('global-search-input');
      if (topInput) topInput.value = q;
      performSearch(q);
    });
  });

  if (initialQuery) {
    performSearch(initialQuery, initialEngine);
  }
}
