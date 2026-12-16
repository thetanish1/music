import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { createTrackRow } from '../components/TrackRow.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export async function renderSearchPage(container, initialQuery = '') {
  const provider = getMusicProvider();
  let query = String(initialQuery || '');
  let debounceTimer = null;

  const runSearch = async (q) => {
    query = q;
    const resultsHost = container.querySelector('#mp-search-results');
    if (!resultsHost) return;

    const trimmed = q.trim();
    if (!trimmed) {
      const recents = playerStore.state.recentSearches;
      resultsHost.innerHTML = `
        <section class="mp-section">
          <div class="mp-section-header">
            <h2 class="mp-section-title">Recent Searches</h2>
            ${recents.length > 0 ? `<button type="button" class="mp-btn" id="mp-clear-recents">Clear</button>` : ''}
          </div>
          ${recents.length > 0
            ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">${recents.map(r => `<button type="button" class="mp-btn mp-recent-chip" data-q="${escapeHtml(r)}">${escapeHtml(r)}</button>`).join('')}</div>`
            : `<p style="color:var(--mp-text-muted);font-size:0.9rem;">Search for songs, artists, albums, genres, or your playlists.</p>`
          }
        </section>
      `;
      resultsHost.querySelector('#mp-clear-recents')?.addEventListener('click', () => {
        playerStore.clearRecentSearches();
        runSearch('');
      });
      resultsHost.querySelectorAll('.mp-recent-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const inp = container.querySelector('#mp-search-input');
          if (inp) inp.value = btn.dataset.q;
          runSearch(btn.dataset.q);
        });
      });
      return;
    }

    const { tracks, artists, albums } = await provider.search(trimmed);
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

    resultsHost.innerHTML = `
      ${tracks.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Songs (${tracks.length})</h2>
          <div class="mp-track-list" id="mp-search-songs"></div>
        </section>
      ` : ''}
      ${artists.length > 0 ? `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Artists (${artists.length})</h2>
          <div class="mp-card-grid" id="mp-search-artists"></div>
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

    const songHost = resultsHost.querySelector('#mp-search-songs');
    if (songHost) {
      tracks.forEach((t, i) => {
        songHost.appendChild(createTrackRow(t, i, (tr) => {
          playerStore.addRecentSearch(trimmed);
          playerStore.playTrack(tr, tracks);
        }));
      });
    }

    const artHost = resultsHost.querySelector('#mp-search-artists');
    if (artHost) {
      artists.forEach(a => artHost.appendChild(createAlbumCard({
        title: a.name,
        subtitle: a.genre,
        artwork: a.artwork,
        onOpen: () => playerStore.navigate('artist', a.id)
      })));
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
    <h1 class="mp-page-title">Search</h1>
    <div style="position:relative;margin-bottom:24px;max-width:560px;">
      <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mp-text-muted);display:flex;">${iconSvg('search', 18)}</span>
      <input
        id="mp-search-input"
        type="search"
        value="${escapeHtml(query)}"
        placeholder="Artists, Songs, Lyrics, and More"
        aria-label="Search library"
        style="width:100%;padding:12px 14px 12px 42px;border-radius:12px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-elevated);color:var(--mp-text);font-size:0.98rem;"
      />
    </div>
    <div id="mp-search-results"></div>
  `;

  const input = container.querySelector('#mp-search-input');
  input?.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(e.target.value), 180);
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      playerStore.addRecentSearch(input.value);
      runSearch(input.value);
    } else if (e.key === 'ArrowDown') {
      const firstRow = container.querySelector('#mp-search-results .mp-track-row, #mp-search-results .mp-card');
      firstRow?.focus();
    }
  });

  await runSearch(query);
}
