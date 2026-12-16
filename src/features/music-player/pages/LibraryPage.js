import { getMusicProvider } from '../providers/providerFactory.js';
import { playerStore } from '../store/playerStore.js';
import { createAlbumCard } from '../components/AlbumCard.js';
import { mountVirtualTrackList } from '../components/VirtualTrackList.js';
import { openCreatePlaylistDialog } from '../components/ModalManager.js';
import { iconSvg, escapeHtml } from '../components/icons.js';

export async function renderLibraryPage(container) {
  const provider = getMusicProvider();
  const [{ albums }, allTracks] = await Promise.all([
    provider.browse(),
    provider.getAllTracks()
  ]);

  // Unique artists from tracks
  const artistMap = new Map();
  for (const t of allTracks) {
    if (!artistMap.has(t.artistId)) {
      artistMap.set(t.artistId, {
        id: t.artistId,
        name: t.artist,
        artwork: t.artwork
      });
    }
  }
  const artists = Array.from(artistMap.values());

  let sortBy = 'title';
  let filterText = '';
  let unmountVirtual = null;

  const render = () => {
    if (typeof unmountVirtual === 'function') {
      unmountVirtual();
      unmountVirtual = null;
    }

    const tab = playerStore.state.libraryTab || 'playlists';
    const playlists = playerStore.state.playlists;
    const favTracks = allTracks.filter(t => playerStore.isFavourite(t.id));
    const dlTracks = allTracks.filter(t => playerStore.isDownloaded(t.id));

    const tabs = [
      ['playlists', 'Playlists'],
      ['artists', 'Artists'],
      ['albums', 'Albums'],
      ['songs', 'Songs'],
      ['downloaded', 'Downloaded & Favourites']
    ];

    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
        <h1 class="mp-page-title" style="margin:0;">Library</h1>
        <button type="button" class="mp-btn mp-btn-primary" id="mp-lib-new-pl">
          ${iconSvg('plus', 16)} New Playlist
        </button>
      </div>

      <div class="mp-segmented" style="margin-bottom:20px;flex-wrap:wrap;" role="tablist">
        ${tabs.map(([id, label]) => `
          <button type="button" class="mp-seg-btn ${tab === id ? 'active' : ''}" data-lib-tab-btn="${id}" role="tab" aria-selected="${tab === id}">${label}</button>
        `).join('')}
      </div>

      <div id="mp-lib-body"></div>
    `;

    container.querySelector('#mp-lib-new-pl')?.addEventListener('click', () => openCreatePlaylistDialog());
    container.querySelectorAll('[data-lib-tab-btn]').forEach(btn => {
      btn.addEventListener('click', () => {
        playerStore.setLibraryTab(btn.dataset.libTabBtn);
        render();
      });
    });

    const body = container.querySelector('#mp-lib-body');

    if (tab === 'playlists') {
      body.innerHTML = `<div class="mp-card-grid" id="mp-lib-pl-grid"></div>`;
      const grid = body.querySelector('#mp-lib-pl-grid');
      ['smart-recent', 'smart-most-played'].forEach(sid => {
        const sp = playerStore.getSmartPlaylist(sid);
        grid.appendChild(createAlbumCard({
          title: sp.title,
          subtitle: `Smart · ${sp.tracks.length} songs`,
          artwork: sp.tracks[0]?.artwork || '',
          onOpen: () => playerStore.navigate('playlist', sid)
        }));
      });
      playlists.forEach(pl => {
        const tracks = playerStore.getPlaylistTracks(pl);
        grid.appendChild(createAlbumCard({
          title: pl.title,
          subtitle: `${tracks.length} song${tracks.length === 1 ? '' : 's'}`,
          artwork: tracks[0]?.artwork || albums[0]?.artwork || '',
          onOpen: () => playerStore.navigate('playlist', pl.id),
          onPlay: () => tracks.length && playerStore.playTrack(tracks[0], tracks)
        }));
      });
      return;
    }

    if (tab === 'artists') {
      body.innerHTML = `<div class="mp-card-grid" id="mp-lib-art-grid"></div>`;
      const grid = body.querySelector('#mp-lib-art-grid');
      artists.forEach(art => {
        grid.appendChild(createAlbumCard({
          title: art.name,
          subtitle: 'Artist',
          artwork: art.artwork,
          onOpen: () => playerStore.navigate('artist', art.id)
        }));
      });
      return;
    }

    if (tab === 'albums') {
      body.innerHTML = `<div class="mp-card-grid" id="mp-lib-alb-grid"></div>`;
      const grid = body.querySelector('#mp-lib-alb-grid');
      albums.forEach(alb => {
        grid.appendChild(createAlbumCard({
          title: alb.title,
          subtitle: `${alb.artist} · ${alb.year}`,
          artwork: alb.artwork,
          onOpen: () => playerStore.navigate('album', alb.id),
          onPlay: async () => {
            const { tracks } = await provider.getAlbum(alb.id);
            if (tracks.length) playerStore.playTrack(tracks[0], tracks);
          }
        }));
      });
      return;
    }

    if (tab === 'downloaded') {
      body.innerHTML = `
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Favourites (${favTracks.length})</h2>
          <div id="mp-lib-fav-list" class="mp-track-list"></div>
        </section>
        <section class="mp-section">
          <h2 class="mp-section-title" style="margin-bottom:12px;">Downloaded Offline (${dlTracks.length})</h2>
          <div id="mp-lib-dl-list" class="mp-track-list"></div>
        </section>
      `;
      const favHost = body.querySelector('#mp-lib-fav-list');
      if (favTracks.length === 0) {
        favHost.innerHTML = `<p style="color:var(--mp-text-muted);font-size:0.86rem;">Tap the heart icon on any song to save it here.</p>`;
      } else {
        mountVirtualTrackList(favHost, favTracks, (tr) => playerStore.playTrack(tr, favTracks));
      }

      const dlHost = body.querySelector('#mp-lib-dl-list');
      if (dlTracks.length === 0) {
        dlHost.innerHTML = `<p style="color:var(--mp-text-muted);font-size:0.86rem;">Use "Download Offline" on any song or album to cache it for offline playback.</p>`;
      } else {
        mountVirtualTrackList(dlHost, dlTracks, (tr) => playerStore.playTrack(tr, dlTracks));
      }
      return;
    }

    // Songs tab with sorting + filtering + virtualized list
    const filtered = allTracks.filter(t => {
      if (!filterText) return true;
      const q = filterText.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.album.toLowerCase().includes(q);
    });

    filtered.sort((a, b) => {
      if (sortBy === 'artist') return a.artist.localeCompare(b.artist);
      if (sortBy === 'album') return a.album.localeCompare(b.album);
      if (sortBy === 'duration') return (a.duration || 0) - (b.duration || 0);
      if (sortBy === 'addedAt') return (b.addedAt || 0) - (a.addedAt || 0);
      return a.title.localeCompare(b.title);
    });

    body.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px;">
        <input id="mp-lib-filter-input" type="search" value="${escapeHtml(filterText)}" placeholder="Filter songs..." aria-label="Filter songs"
          style="flex:1;min-width:180px;padding:8px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-elevated);color:var(--mp-text);" />
        <select id="mp-lib-sort-select" aria-label="Sort songs"
          style="padding:8px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-elevated);color:var(--mp-text);">
          <option value="title" ${sortBy === 'title' ? 'selected' : ''}>Sort: Title</option>
          <option value="artist" ${sortBy === 'artist' ? 'selected' : ''}>Sort: Artist</option>
          <option value="album" ${sortBy === 'album' ? 'selected' : ''}>Sort: Album</option>
          <option value="addedAt" ${sortBy === 'addedAt' ? 'selected' : ''}>Sort: Date Added</option>
          <option value="duration" ${sortBy === 'duration' ? 'selected' : ''}>Sort: Duration</option>
        </select>
      </div>
      <div id="mp-lib-songs-host" class="mp-track-list"></div>
    `;

    const filterInput = body.querySelector('#mp-lib-filter-input');
    filterInput?.addEventListener('input', (e) => {
      filterText = e.target.value;
      const selStart = e.target.selectionStart;
      render();
      const restored = container.querySelector('#mp-lib-filter-input');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(selStart, selStart);
      }
    });

    body.querySelector('#mp-lib-sort-select')?.addEventListener('change', (e) => {
      sortBy = e.target.value;
      render();
    });

    const songsHost = body.querySelector('#mp-lib-songs-host');
    if (filtered.length === 0) {
      songsHost.innerHTML = `<p style="color:var(--mp-text-muted);">No matching songs found.</p>`;
    } else {
      unmountVirtual = mountVirtualTrackList(songsHost, filtered, (tr) => playerStore.playTrack(tr, filtered));
    }
  };

  render();
  return () => {
    if (typeof unmountVirtual === 'function') unmountVirtual();
  };
}
