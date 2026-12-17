import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { createTrackRow } from '../components/TrackRow.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

const SEARCH_CATEGORIES = [
  { id: 'dj-mixes', title: 'DJ Mixes', query: 'party', color: '#0ea567', artwork: 'https://i.ytimg.com/vi/qFkNATtc3mc/hqdefault.jpg' },
  { id: 'bollywood', title: 'Bollywood', query: 'hindi', color: '#d92648', artwork: 'https://i.ytimg.com/vi/BddP6PYo2gs/hqdefault.jpg' },
  { id: 'punjabi', title: 'Punjabi', query: 'punjabi', color: '#c48d59', artwork: 'https://i.ytimg.com/vi/cWMxCE2HTag/hqdefault.jpg' },
  { id: 'hits', title: 'Hits', query: 'trending', color: '#eab308', artwork: 'https://i.ytimg.com/vi/4NRXx6U8ABQ/hqdefault.jpg' },
  { id: 'pop', title: 'Pop', query: 'pop', color: '#ec4899', artwork: 'https://i.ytimg.com/vi/TUVcZfQe-Kw/hqdefault.jpg' },
  { id: 'hip-hop', title: 'Hip-Hop', query: 'hip-hop', color: '#4f7cff', artwork: 'https://i.ytimg.com/vi/VNs_cCtdbPc/hqdefault.jpg' },
  { id: 'south-indian', title: 'South Indian', query: 'south-indian', color: '#e68a2e', artwork: 'https://i.ytimg.com/vi/OsU0CGZoV8E/hqdefault.jpg' },
  { id: 'indie-lofi', title: 'Indie & Lo-Fi', query: 'lofi', color: '#059669', artwork: 'https://i.ytimg.com/vi/gJLVTKhTnog/hqdefault.jpg' },
  { id: 'retro', title: '90s Retro', query: 'retro', color: '#dc2626', artwork: 'https://i.ytimg.com/vi/bRUzf7LgjLM/hqdefault.jpg' },
  { id: 'kk', title: 'KK Forever', query: 'kk', color: '#7c3aed', artwork: 'https://i.ytimg.com/vi/bdS6OoH1W2A/hqdefault.jpg' },
  { id: 'sufi', title: 'Sufi & Soul', query: 'sufi', color: '#0891b2', artwork: 'https://i.ytimg.com/vi/T94PHkuydcw/hqdefault.jpg' },
  { id: 'workout', title: 'Workout', query: 'workout', color: '#e11d48', artwork: 'https://i.ytimg.com/vi/kXYiU_JCYtU/hqdefault.jpg' }
];

export async function renderSearchPage(container, initialQuery = '') {
  const provider = getMusicProvider();
  const router = playerStore.getCatalogueRouter();
  const allTracks = await provider.getAllTracks();
  let query = String(initialQuery || '');
  let debounceTimer = null;
  let filters = { language: 'all', era: 'all', genre: 'all', mood: 'all', source: 'all' };
  let sortBy = 'relevance';

  const triggerQuery = (val) => {
    const inp = container.querySelector('#mp-search-input');
    if (inp) inp.value = val;
    runSearch(val);
  };

  const runSearch = async (q) => {
    query = q;
    const resultsHost = container.querySelector('#mp-search-results');
    if (!resultsHost) return;

    const trimmed = q.trim();
    if (!trimmed) {
      const recents = playerStore.state.recentSearches || [];
      const historyTracks = (playerStore.state.history || [])
        .map(id => allTracks.find(t => t.id === id))
        .filter(Boolean);

      resultsHost.innerHTML = `
        <section class="mp-section">
          <div class="mp-section-header">
            <h2 class="mp-section-title">Recently Searched</h2>
            ${recents.length > 0 ? `<button type="button" class="mp-link-btn" id="mp-clear-recents">Clear</button>` : ''}
          </div>
          ${recents.length > 0 ? `
            <div class="mp-recent-grid">
              ${recents.map((r, idx) => {
                const matched = allTracks.find(t =>
                  t.title.toLowerCase().includes(r.toLowerCase()) ||
                  t.artist.toLowerCase().includes(r.toLowerCase())
                ) || historyTracks[idx] || allTracks[idx % Math.max(1, allTracks.length)];
                return `
                  <button type="button" class="mp-recent-card mp-recent-chip" data-q="${escapeHtml(r)}">
                    <img src="${escapeHtml(matched?.artwork || '')}" alt="" loading="lazy" />
                    <div class="mp-recent-meta">
                      <div class="mp-recent-title">${escapeHtml(r)}</div>
                      <div class="mp-recent-sub">${escapeHtml(matched ? `${matched.album || 'Single'} · ${matched.artist}` : 'Recent search')}</div>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          ` : `
            <p style="color:var(--mp-text-muted);font-size:0.9rem;margin:0;">Search for songs, artists, albums, genres, or your playlists.</p>
          `}
        </section>

        <section class="mp-section">
          <div class="mp-section-header">
            <h2 class="mp-section-title">Browse Categories</h2>
          </div>
          <div class="mp-search-cat-grid">
            ${SEARCH_CATEGORIES.map(cat => `
              <button type="button" class="mp-search-cat-card" data-cat-query="${escapeHtml(cat.query)}" style="--cat-color:${escapeHtml(cat.color)};">
                <img class="mp-search-cat-art" src="${escapeHtml(cat.artwork)}" alt="" loading="lazy" />
                <div class="mp-search-cat-tint"></div>
                <span class="mp-search-cat-label">${escapeHtml(cat.title)}</span>
              </button>
            `).join('')}
          </div>
        </section>
      `;

      resultsHost.querySelector('#mp-clear-recents')?.addEventListener('click', () => {
        playerStore.clearRecentSearches();
        runSearch('');
      });
      resultsHost.querySelectorAll('.mp-recent-chip').forEach(btn => {
        btn.addEventListener('click', () => triggerQuery(btn.dataset.q));
      });
      resultsHost.querySelectorAll('.mp-search-cat-card').forEach(btn => {
        btn.addEventListener('click', () => triggerQuery(btn.dataset.catQuery));
      });
      return;
    }

    const unified = await router.searchUnified(trimmed, {
      enabledProviders: playerStore.state.enabledProviders,
      filters,
      sortBy,
      musicKitAuthorized: playerStore.state.musicKitAuthorized
    });
    const localRes = await provider.search(trimmed);
    const tracks = unified.tracks;
    const artists = unified.artists.length > 0 ? unified.artists : localRes.artists;
    const albums = unified.albums.length > 0 ? unified.albums : localRes.albums;
    const matchedPlaylists = playerStore.state.playlists.filter(p => p.title.toLowerCase().includes(trimmed.toLowerCase()));

    if (tracks.length === 0 && artists.length === 0 && albums.length === 0 && matchedPlaylists.length === 0) {
      resultsHost.innerHTML = `
        <div style="text-align:center;padding:54px 16px;color:var(--mp-text-muted);">
          ${iconSvg('search', 36)}
          <h3 style="margin:12px 0 4px;color:var(--mp-text);">No Results for "${escapeHtml(trimmed)}"</h3>
          <p style="font-size:0.88rem;">Check the spelling or try searching for another artist or genre.</p>
        </div>
      `;
      return;
    }

    // Build Top Results (up to 6 cards: top artist, top playlist, top songs)
    const topItems = [];
    if (artists[0]) {
      topItems.push({
        kind: 'artist',
        id: artists[0].id,
        title: artists[0].name,
        sub: 'Artist',
        artwork: artists[0].artwork,
        circle: true
      });
    }
    if (matchedPlaylists[0]) {
      const plTracks = playerStore.getPlaylistTracks(matchedPlaylists[0]);
      topItems.push({
        kind: 'playlist',
        id: matchedPlaylists[0].id,
        title: matchedPlaylists[0].title,
        sub: `Playlist · ${plTracks.length} songs`,
        artwork: plTracks[0]?.artwork || '',
        circle: false
      });
    }
    for (const t of tracks.slice(0, Math.max(0, 6 - topItems.length))) {
      topItems.push({
        kind: 'track',
        track: t,
        title: t.title,
        sub: `Song · ${t.artist}`,
        artwork: t.artwork,
        circle: false
      });
    }

    resultsHost.innerHTML = `
      ${unified.partial ? `
        <div class="mp-partial-banner" role="status">
          Some catalogue providers were unavailable; showing results from responding sources.
        </div>
      ` : ''}
      ${topItems.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:14px;">Top Results &rsaquo;</h2>
          <div class="mp-top-results-grid" id="mp-search-top-results">
            ${topItems.map((item, idx) => `
              <button type="button" class="mp-top-result-card" data-top-idx="${idx}">
                <img class="${item.circle ? 'mp-top-art-circle' : 'mp-top-art-square'}" src="${escapeHtml(item.artwork)}" alt="" loading="lazy" />
                <div class="mp-top-meta">
                  <div class="mp-top-title">${escapeHtml(item.title)}</div>
                  <div class="mp-top-sub">${escapeHtml(item.sub)}</div>
                </div>
              </button>
            `).join('')}
          </div>
        </section>
      ` : ''}

      ${artists.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:14px;">Artists &rsaquo; (${artists.length})</h2>
          <div class="mp-artist-circle-row" id="mp-search-artists">
            ${artists.slice(0, 12).map(a => `
              <button type="button" class="mp-artist-circle-card" data-art-id="${escapeHtml(a.id)}">
                <img src="${escapeHtml(a.artwork)}" alt="${escapeHtml(a.name)}" loading="lazy" />
                <span>${escapeHtml(a.name)}</span>
              </button>
            `).join('')}
          </div>
        </section>
      ` : ''}

      ${tracks.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Songs (${tracks.length})</h2>
          <div class="mp-track-list" id="mp-search-songs"></div>
        </section>
      ` : ''}

      ${albums.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Albums (${albums.length})</h2>
          <div class="mp-card-grid" id="mp-search-albums"></div>
        </section>
      ` : ''}

      ${matchedPlaylists.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Playlists (${matchedPlaylists.length})</h2>
          <div class="mp-card-grid" id="mp-search-playlists"></div>
        </section>
      ` : ''}
    `;

    resultsHost.querySelectorAll('.mp-top-result-card').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = topItems[Number(btn.dataset.topIdx)];
        if (!item) return;
        playerStore.addRecentSearch(trimmed);
        if (item.kind === 'artist') playerStore.navigate('artist', item.id);
        else if (item.kind === 'playlist') playerStore.navigate('playlist', item.id);
        else if (item.kind === 'track') playerStore.playTrack(item.track, tracks);
      });
    });

    resultsHost.querySelectorAll('.mp-artist-circle-card').forEach(btn => {
      btn.addEventListener('click', () => {
        playerStore.addRecentSearch(trimmed);
        playerStore.navigate('artist', btn.dataset.artId);
      });
    });

    const songHost = resultsHost.querySelector('#mp-search-songs');
    if (songHost) {
      tracks.forEach((t, i) => {
        songHost.appendChild(createTrackRow(t, i, (tr) => {
          playerStore.addRecentSearch(trimmed);
          playerStore.playTrack(tr, tracks);
        }));
      });
    }

    const albHost = resultsHost.querySelector('#mp-search-albums');
    if (albHost) {
      albums.forEach(alb => albHost.appendChild(createAlbumCard({
        title: alb.title,
        subtitle: alb.artist,
        artwork: alb.artwork,
        onOpen: () => playerStore.navigate('album', alb.id)
      })));
    }

    const plHost = resultsHost.querySelector('#mp-search-playlists');
    if (plHost) {
      matchedPlaylists.forEach(pl => {
        const plTracks = playerStore.getPlaylistTracks(pl);
        plHost.appendChild(createAlbumCard({
          title: pl.title,
          subtitle: `${plTracks.length} songs`,
          artwork: plTracks[0]?.artwork || '',
          onOpen: () => playerStore.navigate('playlist', pl.id)
        }));
      });
    }
  };

  container.innerHTML = `
    <div class="mp-search-bar-wrap" style="flex-direction:column;align-items:center;gap:12px;">
      <div class="mp-search-pill">
        <span class="mp-search-pill-icon">${iconSvg('search', 17)}</span>
        <input
          id="mp-search-input"
          type="search"
          value="${escapeHtml(query)}"
          placeholder="Search Hindi, Bollywood, Artists, Songs..."
          aria-label="Search library"
        />
      </div>
      <div class="mp-search-tools-row">
        <select id="mp-filter-lang" aria-label="Filter by language" class="mp-filter-select">
          <option value="all">All Languages</option>
          <option value="hindi">Hindi</option>
          <option value="punjabi">Punjabi</option>
          <option value="english">English</option>
        </select>
        <select id="mp-filter-era" aria-label="Filter by era" class="mp-filter-select">
          <option value="all">All Eras</option>
          <option value="60s-80s">60s–80s</option>
          <option value="90s">90s</option>
          <option value="2000s">2000s</option>
          <option value="2010s">2010s</option>
          <option value="2020s">2020s</option>
        </select>
        <select id="mp-filter-genre" aria-label="Filter by genre" class="mp-filter-select">
          <option value="all">All Genres</option>
          <option value="bollywood">Bollywood</option>
          <option value="romantic">Romantic</option>
          <option value="party">Party</option>
          <option value="sad">Sad</option>
          <option value="devotional">Devotional</option>
          <option value="ghazal">Ghazal</option>
          <option value="indie">Indie</option>
          <option value="lofi">Lo-Fi</option>
        </select>
        <select id="mp-filter-source" aria-label="Filter by source" class="mp-filter-select">
          <option value="all">All Sources</option>
          <option value="local">Local Library</option>
          <option value="apple">Apple Music</option>
          <option value="jamendo">Jamendo</option>
          <option value="audius">Audius</option>
          <option value="youtube">YouTube</option>
        </select>
        <select id="mp-sort-by" aria-label="Sort results" class="mp-filter-select">
          <option value="relevance">Sort: Relevance</option>
          <option value="newest">Sort: Newest</option>
          <option value="popularity">Sort: Popularity</option>
        </select>
        <button type="button" class="mp-btn" id="mp-apple-signin-btn">
          ${playerStore.state.musicKitAuthorized ? 'Apple Music Signed In' : 'Sign in with Apple Music for full songs'}
        </button>
      </div>
      <div class="mp-yt-paste-row">
        <input id="mp-yt-link-input" type="url" placeholder="Paste a YouTube link (official embed, 0 quota)" aria-label="Paste a YouTube link" />
        <button type="button" class="mp-btn mp-btn-primary" id="mp-yt-link-btn">Watch Embed</button>
      </div>
    </div>
    <div id="mp-search-results"></div>
  `;

  const bindFilter = (id, key) => {
    container.querySelector(id)?.addEventListener('change', (e) => {
      filters[key] = e.target.value;
      if (query.trim()) runSearch(query);
    });
  };
  bindFilter('#mp-filter-lang', 'language');
  bindFilter('#mp-filter-era', 'era');
  bindFilter('#mp-filter-genre', 'genre');
  bindFilter('#mp-filter-source', 'source');
  container.querySelector('#mp-sort-by')?.addEventListener('change', (e) => {
    sortBy = e.target.value;
    if (query.trim()) runSearch(query);
  });
  container.querySelector('#mp-apple-signin-btn')?.addEventListener('click', () => {
    playerStore.signInAppleMusic();
  });
  container.querySelector('#mp-yt-link-btn')?.addEventListener('click', async () => {
    const inp = container.querySelector('#mp-yt-link-input');
    const val = inp?.value?.trim();
    if (!val) return;
    try {
      await playerStore.resolveYouTubeLink(val);
    } catch (err) {
      playerStore.state.errorBanner = err.message;
      playerStore.emitState(['error']);
    }
  });

  const input = container.querySelector('#mp-search-input');
  input?.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(e.target.value), 160);
  });
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      playerStore.addRecentSearch(input.value.trim());
      runSearch(input.value);
    }
  });

  await runSearch(query);
}
