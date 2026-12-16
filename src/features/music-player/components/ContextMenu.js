import { iconSvg } from './icons.js';
import { playerStore } from '../store/playerStore.js';
import { openAddToPlaylistDialog, openTrackInfoDialog } from './ModalManager.js';

let activeMenu = null;

export function closeContextMenu() {
  if (activeMenu) {
    activeMenu.remove();
    activeMenu = null;
  }
}

export function openTrackContextMenu(track, x, y) {
  closeContextMenu();
  if (!track) return;

  const isFav = playerStore.isFavourite(track.id);
  const isDl = playerStore.isDownloaded(track.id);

  const menu = document.createElement('div');
  menu.className = 'mp-context-menu';
  menu.setAttribute('role', 'menu');

  const items = [
    { id: 'play-next', icon: 'queue', label: 'Play Next' },
    { id: 'play-last', icon: 'plus', label: 'Play Last' },
    { id: 'add-pl', icon: 'music', label: 'Add to Playlist...' },
    { id: 'fav', icon: 'heart', label: isFav ? 'Undo Favourite' : 'Favourite' },
    { id: 'go-album', icon: 'disc', label: 'Go to Album' },
    { id: 'go-artist', icon: 'browse', label: 'Go to Artist' },
    { id: 'download', icon: 'download', label: isDl ? 'Remove Download' : 'Download Offline' },
    { id: 'share', icon: 'share', label: 'Share Song' },
    { id: 'info', icon: 'info', label: 'Get Track Info' }
  ];

  menu.innerHTML = items.map(it => `
    <button type="button" class="mp-context-item" role="menuitem" data-action="${it.id}">
      ${iconSvg(it.icon, 16)}
      <span>${it.label}</span>
    </button>
  `).join('');

  const shell = document.querySelector('.mp-shell') || document.body;
  shell.appendChild(menu);
  activeMenu = menu;

  // Keep inside viewport bounds
  const rect = menu.getBoundingClientRect();
  const left = Math.min(window.innerWidth - rect.width - 12, Math.max(12, x));
  const top = Math.min(window.innerHeight - rect.height - 12, Math.max(12, y));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  menu.querySelectorAll('.mp-context-item').forEach(btn => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.action;
      closeContextMenu();

      if (action === 'play-next') playerStore.playNext(track);
      else if (action === 'play-last') playerStore.playLast(track);
      else if (action === 'add-pl') openAddToPlaylistDialog(track);
      else if (action === 'fav') playerStore.toggleFavourite(track.id);
      else if (action === 'go-album' && track.albumId) playerStore.navigate('album', track.albumId);
      else if (action === 'go-artist' && track.artistId) playerStore.navigate('artist', track.artistId);
      else if (action === 'download') {
        if (isDl) await playerStore.removeDownload(track);
        else await playerStore.downloadTrack(track);
      } else if (action === 'share') {
        shareTrack(track);
      } else if (action === 'info') {
        openTrackInfoDialog(track);
      }
    });
  });

  const onOutside = (e) => {
    if (!menu.contains(e.target)) {
      closeContextMenu();
      document.removeEventListener('pointerdown', onOutside);
    }
  };
  setTimeout(() => document.addEventListener('pointerdown', onOutside), 20);
}

export async function shareTrack(track) {
  if (!track) return;
  const shareUrl = `${window.location.origin}/music?track=${encodeURIComponent(track.id)}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: `${track.title} — ${track.artist}`,
        text: `Listen to ${track.title} by ${track.artist}`,
        url: shareUrl
      });
      return;
    } catch {}
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {}
  }
}
