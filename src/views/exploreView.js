// Explore & Trending View Component: Rich Multi-Section + No-Repeat Fresh Recommendations
import {
  CURATED_TRACKS,
  GENRE_CATEGORIES,
  getFreshSuggestions,
  getTracksByCategory,
  normalizeTrackKey
} from '../services/curatedTracks.js';
import { createTrackCard } from '../components/trackCard.js';
import { audioEngine } from '../audio/audioEngine.js';
import { storage } from '../services/storage.js';
import { musicEngine } from '../services/musicEngine.js';

let exploreCleanup = null;

const DISCOVERY_QUERIES = [
  'KK Bollywood Hits',
  'Punjabi Hits Karan Aujla Diljit',
  'Arijit Singh New Hindi Songs',
  'Bollywood Lofi Acoustic',
  '90s Hindi Classics Kumar Sanu',
  'Atif Aslam Romantic Hindi',
  'Shreya Ghoshal Hindi Hits',
  'Mohit Chauhan Bollywood'
];

export function renderExploreView(container) {
  if (typeof exploreCleanup === 'function') {
    exploreCleanup();
    exploreCleanup = null;
  }

  let activeGenre = 'all';
  let isLoadingMore = false;
  let allLoadedTracks = [...CURATED_TRACKS];
  let discoveryQueryIdx = 0;
  let exhaustedRemote = false;

  function render() {
    const trendingTracks = getTracksByCategory('trending');
    const newReleases = getTracksByCategory('new-releases');
    const mostListened = getTracksByCategory('most-listened');
    const mostPlayed = getTracksByCategory('most-played');
    const kkTracks = getTracksByCategory('kk');
    const punjabiTracks = getTracksByCategory('punjabi');
    const romanticTracks = getTracksByCategory('romantic');
    const lofiTracks = getTracksByCategory('lofi');
    const retroTracks = getTracksByCategory('retro');
    const sufiTracks = getTracksByCategory('sufi');
    const allHindiTracks = getTracksByCategory('hindi');

    const initialCurrentTrack = audioEngine.currentTrack || CURATED_TRACKS[0];
    const fallbackImg = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80';
    const initialArt = initialCurrentTrack?.artwork || (initialCurrentTrack?.youtubeId ? `https://i.ytimg.com/vi/${initialCurrentTrack.youtubeId}/hqdefault.jpg` : fallbackImg);

    container.innerHTML = `
      <!-- Hero Banner -->
      <div class="explore-hero">
        <div class="hero-glow-blob"></div>
        <div class="hero-content">
          <div class="hero-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
            <span>Indian, Hindi, KK & Punjabi Spatial Audio</span>
          </div>
          <h1 class="hero-title">Aapke Pasandeeda Hindi & Punjabi Gaane</h1>
          <p class="hero-desc">KK, Arijit Singh, Punjabi Hits, New Releases, Trending aur 90s Evergreen Hindi gaane suniye immersive Spatial Audio me.</p>
          <div class="hero-actions">
            <button class="spatial-btn spatial-btn-primary" id="hero-play-mix-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
              <span>Play Fresh Mix</span>
            </button>
            <button class="spatial-btn" id="hero-open-stage-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
              <span>Now Playing Stage</span>
            </button>
            <button class="spatial-btn" id="hero-fullscreen-btn" title="Toggle Fullscreen Mode">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
              </svg>
              <span id="hero-fs-text">Fullscreen Mode</span>
            </button>
          </div>
        </div>

        <!-- Static Rounded-Square Hero Music Spotlight (Apple Music Style, No Spinning) -->
        <div class="hero-center-spotlight tilt-card" id="hero-spotlight-card" title="Click to open Apple Music Stage">
          <div class="spotlight-disc-wrap">
            <img
              src="${initialArt}"
              alt="Current Track"
              class="spotlight-disc-art"
              id="hero-spotlight-art"
              onerror="this.onerror=null;this.src='${fallbackImg}'"
            />
            <button class="spotlight-play-overlay" id="hero-spotlight-play-btn" aria-label="Play or Pause Current Track" title="Play / Pause">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" id="hero-spotlight-icon">
                ${audioEngine.isPlaying
                  ? '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>'
                  : '<polygon points="5 3 19 12 5 21 5 3"></polygon>'}
              </svg>
            </button>
          </div>
          <div class="spotlight-info">
            <span class="spotlight-badge">NOW STREAMING</span>
            <h3 class="spotlight-title" id="hero-spotlight-title">
              ${escapeHtml(initialCurrentTrack?.title || 'Select Track')}
            </h3>
            <p class="spotlight-artist" id="hero-spotlight-artist">
              ${escapeHtml(initialCurrentTrack?.artist || 'Aura Spatial')}
            </p>
          </div>
        </div>
      </div>

      <!-- Genre Filter Pills -->
      <div class="genre-pills-bar" style="display: flex; gap: 8px; overflow-x: auto; padding: 6px 2px; scrollbar-width: none; flex-shrink: 0;">
        ${GENRE_CATEGORIES.map(g => `
          <button class="spatial-btn genre-pill ${activeGenre === g.id ? 'spatial-btn-primary' : ''}" data-genre="${g.id}" style="flex-shrink: 0;">
            <span>${g.name}</span>
          </button>
        `).join('')}
      </div>

      ${activeGenre === 'all' ? `
        ${renderSectionHtml('trending-grid', 'Trending Songs', 'Sabse zyada trending gaane abhi')}
        ${renderSectionHtml('new-releases-grid', 'New Releases', 'Latest Bollywood & Indie releases')}
        ${renderSectionHtml('most-listened-grid', 'Most Listened Songs', 'Top streamed listener favorites')}
        ${renderSectionHtml('most-played-grid', 'Most Played Songs', 'Non-stop replay chartbusters')}
        ${renderSectionHtml('kk-grid', 'KK Evergreen Hits', 'Remembering the timeless voice of KK')}
        ${renderSectionHtml('punjabi-grid', 'Punjabi Songs & Beats', 'Diljit Dosanjh, Karan Aujla, AP Dhillon')}
        ${renderSectionHtml('romantic-grid', 'Arijit & Romantic Hits', 'Heart-touching romantic melodies')}
        ${renderSectionHtml('lofi-grid', 'Midnight Hindi Lofi & Chill', 'Peaceful acoustic & lofi vibes')}
        ${renderSectionHtml('retro-grid', '90s & 2000s Retro Classics', 'Sunehre daur ke amar nagme')}
        ${renderSectionHtml('sufi-grid', 'Soulful Sufi & Indie Gems', 'Deep poetry and acoustic soul')}
        ${renderSectionHtml('all-hindi-grid', 'All Hindi Songs', `${allHindiTracks.length} curated Hindi tracks`)}

        <!-- Fresh Unplayed Suggestions (No Repeats) -->
        <div style="margin-top: 18px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 20px;">
          <div class="section-header">
            <h2 class="section-title">
              <span>Fresh Suggestions For You</span>
            </h2>
            <span class="section-subtitle">Only new songs not played recently (no repeats)</span>
          </div>
          <div class="track-grid" id="recommendations-grid"></div>
          <div id="infinite-scroll-sentinel" style="text-align: center; padding: 24px 10px; display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--text-tertiary); font-size: 0.85rem;">
            <div class="pulse-indicator" style="width: 8px; height: 8px; background: var(--aura-primary); border-radius: 50%; box-shadow: 0 0 12px var(--aura-glow);"></div>
            <span>Scroll for more fresh suggestions...</span>
          </div>
        </div>
      ` : `
        <div>
          <div class="section-header">
            <h2 class="section-title">
              <span>${GENRE_CATEGORIES.find(g => g.id === activeGenre)?.name || 'Filtered Songs'}</span>
            </h2>
            <span class="section-subtitle">${getTracksByCategory(activeGenre).length} tracks available</span>
          </div>
          <div class="track-grid" id="filtered-category-grid"></div>
        </div>

        <div style="margin-top: 20px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 20px;">
          <div class="section-header">
            <h2 class="section-title">
              <span>Fresh Unplayed Suggestions</span>
            </h2>
            <span class="section-subtitle">Songs you haven't played recently</span>
          </div>
          <div class="track-grid" id="recommendations-grid"></div>
          <div id="infinite-scroll-sentinel" style="text-align: center; padding: 24px 10px; color: var(--text-tertiary); font-size: 0.85rem;">
            <span>Scroll for more fresh suggestions...</span>
          </div>
        </div>
      `}
    `;

    // Populate Grids
    if (activeGenre === 'all') {
      populateGrid('#trending-grid', trendingTracks);
      populateGrid('#new-releases-grid', newReleases);
      populateGrid('#most-listened-grid', mostListened);
      populateGrid('#most-played-grid', mostPlayed);
      populateGrid('#kk-grid', kkTracks);
      populateGrid('#punjabi-grid', punjabiTracks);
      populateGrid('#romantic-grid', romanticTracks);
      populateGrid('#lofi-grid', lofiTracks);
      populateGrid('#retro-grid', retroTracks);
      populateGrid('#sufi-grid', sufiTracks);
      populateGrid('#all-hindi-grid', allHindiTracks);
    } else {
      populateGrid('#filtered-category-grid', getTracksByCategory(activeGenre));
    }

    // Populate initial non-repeating fresh suggestions (excluding currently displayed, queued, or recently played tracks)
    const initialFresh = getFreshSuggestions({
      count: 8,
      excludeTracks: getExcludedTracks(),
      recentHistory: storage.getHistory(),
      category: activeGenre
    });
    allLoadedTracks = deduplicateTracks([...allLoadedTracks, ...initialFresh]);
    populateGrid('#recommendations-grid', initialFresh);

    setupInfiniteScroll();
    setupEventListeners();
  }

  function getExcludedTracks() {
    return [
      ...allLoadedTracks,
      ...audioEngine.queue,
      ...(audioEngine.currentTrack ? [audioEngine.currentTrack] : [])
    ];
  }

  function renderSectionHtml(gridId, title, subtitle) {
    return `
      <div style="margin-top: 10px;">
        <div class="section-header">
          <h2 class="section-title"><span>${title}</span></h2>
          <span class="section-subtitle">${subtitle}</span>
        </div>
        <div class="track-grid" id="${gridId}"></div>
      </div>
    `;
  }

  function populateGrid(selector, tracks) {
    const grid = container.querySelector(selector);
    if (!grid) return;
    tracks.forEach(track => {
      const card = createTrackCard(track, (t) => {
        audioEngine.playTrack(t, tracks);
      });
      grid.appendChild(card);
    });
  }

  async function fetchFreshRemoteTracks(limit = 8) {
    const excludedIds = new Set();
    const excludedKeys = new Set();
    for (const t of [...getExcludedTracks(), ...storage.getHistory()]) {
      if (!t) continue;
      if (t.id) excludedIds.add(t.id);
      const k = normalizeTrackKey(t);
      if (k) excludedKeys.add(k);
    }

    const picked = [];
    while (picked.length < limit && discoveryQueryIdx < DISCOVERY_QUERIES.length) {
      const q = DISCOVERY_QUERIES[discoveryQueryIdx++];
      try {
        const res = await musicEngine.search(q, 'itunes');
        for (const t of res) {
          if (picked.length >= limit) break;
          if (!t.artwork) continue;
          const k = normalizeTrackKey(t);
          if (excludedIds.has(t.id) || excludedKeys.has(k)) continue;
          excludedIds.add(t.id);
          excludedKeys.add(k);
          picked.push(t);
        }
      } catch (e) {
        console.warn('Fresh discovery error:', e);
      }
    }

    if (discoveryQueryIdx >= DISCOVERY_QUERIES.length && picked.length === 0) {
      exhaustedRemote = true;
    }
    return picked;
  }

  function setupInfiniteScroll() {
    const scrollContainer = container.closest('.view-container') || container;
    const sentinel = container.querySelector('#infinite-scroll-sentinel');
    const recGrid = container.querySelector('#recommendations-grid');

    if (!scrollContainer || !recGrid || !sentinel) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isLoadingMore && !exhaustedRemote) {
        loadMoreTracks();
      }
    }, {
      root: scrollContainer,
      rootMargin: '250px'
    });

    observer.observe(sentinel);

    async function loadMoreTracks() {
      isLoadingMore = true;
      sentinel.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
          <span style="display: inline-block; width: 14px; height: 14px; border: 2px solid var(--aura-primary); border-top-color: transparent; border-radius: 50%; animation: spinDisc 0.8s linear infinite;"></span>
          <span>Finding fresh unplayed songs...</span>
        </div>
      `;

      let nextTracks = getFreshSuggestions({
        count: 8,
        excludeTracks: getExcludedTracks(),
        recentHistory: storage.getHistory(),
        category: activeGenre
      });

      if (nextTracks.length === 0) {
        nextTracks = await fetchFreshRemoteTracks(8);
      }

      if (nextTracks.length === 0) {
        isLoadingMore = false;
        sentinel.innerHTML = `<span>You're caught up — no repeated songs will be suggested.</span>`;
        return;
      }

      allLoadedTracks = deduplicateTracks([...allLoadedTracks, ...nextTracks]);

      nextTracks.forEach(track => {
        const card = createTrackCard(track, (t) => {
          audioEngine.playTrack(t, nextTracks);
        });
        card.style.opacity = '0';
        card.style.transform = 'translateY(15px)';
        card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        recGrid.appendChild(card);
        requestAnimationFrame(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        });
      });

      isLoadingMore = false;
      sentinel.innerHTML = `
        <div class="pulse-indicator" style="width: 8px; height: 8px; background: var(--aura-primary); border-radius: 50%; box-shadow: 0 0 12px var(--aura-glow);"></div>
        <span>Scroll down for more unplayed suggestions...</span>
      `;
    }

    scrollContainer.onscroll = () => {
      if (isLoadingMore || exhaustedRemote) return;
      const distanceToBottom = scrollContainer.scrollHeight - scrollContainer.scrollTop - scrollContainer.clientHeight;
      if (distanceToBottom < 300) {
        loadMoreTracks();
      }
    };
  }

  function setupEventListeners() {
    const playMixBtn = container.querySelector('#hero-play-mix-btn');
    if (playMixBtn) {
      playMixBtn.addEventListener('click', () => {
        const recentKeys = new Set(storage.getHistory().map(t => normalizeTrackKey(t)));
        const freshQueue = CURATED_TRACKS.filter(t => !recentKeys.has(normalizeTrackKey(t)));
        const queueToPlay = freshQueue.length > 0 ? freshQueue : CURATED_TRACKS;
        audioEngine.playTrack(queueToPlay[0], queueToPlay);
        window.showToast('Playing Fresh Unplayed Mix');
      });
    }

    const openStageBtn = container.querySelector('#hero-open-stage-btn');
    if (openStageBtn) {
      openStageBtn.addEventListener('click', () => {
        window.switchView('stage');
      });
    }

    const heroFsBtn = container.querySelector('#hero-fullscreen-btn');
    if (heroFsBtn) {
      heroFsBtn.addEventListener('click', () => {
        if (typeof window.toggleFullscreen === 'function') {
          window.toggleFullscreen();
        }
      });
    }

    const spotlightCard = container.querySelector('#hero-spotlight-card');
    if (spotlightCard) {
      spotlightCard.addEventListener('click', (e) => {
        if (e.target.closest('#hero-spotlight-play-btn')) return;
        window.switchView('stage');
      });
    }

    const spotlightPlayBtn = container.querySelector('#hero-spotlight-play-btn');
    if (spotlightPlayBtn) {
      spotlightPlayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!audioEngine.currentTrack && allLoadedTracks.length > 0) {
          audioEngine.playTrack(allLoadedTracks[0], allLoadedTracks);
        } else {
          audioEngine.togglePlay();
        }
      });
    }

    container.querySelectorAll('.genre-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        activeGenre = pill.dataset.genre;
        discoveryQueryIdx = 0;
        exhaustedRemote = false;
        render();
      });
    });
  }

  const onTrackChange = (e) => {
    const t = e.detail?.track;
    if (!t) return;
    const art = container.querySelector('#hero-spotlight-art');
    const title = container.querySelector('#hero-spotlight-title');
    const artist = container.querySelector('#hero-spotlight-artist');
    const fallbackImg = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80';
    const fallback = t.youtubeId ? `https://i.ytimg.com/vi/${t.youtubeId}/hqdefault.jpg` : fallbackImg;
    if (art) {
      art.onerror = () => { art.onerror = null; art.src = fallback; };
      art.src = t.artwork || fallback;
    }
    if (title) title.textContent = t.title;
    if (artist) artist.textContent = t.artist;
  };

  const onStateChange = (e) => {
    const isPlaying = e.detail?.isPlaying;
    const icon = container.querySelector('#hero-spotlight-icon');
    if (icon) {
      icon.innerHTML = isPlaying
        ? '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>'
        : '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
    }
  };

  window.addEventListener('aura:audio-track-change', onTrackChange);
  window.addEventListener('aura:audio-state-change', onStateChange);

  exploreCleanup = () => {
    window.removeEventListener('aura:audio-track-change', onTrackChange);
    window.removeEventListener('aura:audio-state-change', onStateChange);
  };

  render();
}

function deduplicateTracks(list) {
  const seenIds = new Set();
  const seenKeys = new Set();
  const out = [];
  for (const t of list) {
    if (!t) continue;
    const k = normalizeTrackKey(t);
    if (seenIds.has(t.id) || (k && seenKeys.has(k))) continue;
    seenIds.add(t.id);
    if (k) seenKeys.add(k);
    out.push(t);
  }
  return out;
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
