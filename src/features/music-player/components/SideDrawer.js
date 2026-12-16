import { iconSvg, escapeHtml } from './icons.js';
import { playerStore } from '../store/playerStore.js';
import { useQueue } from '../hooks/useQueue.js';
import { useLyrics } from '../hooks/useLyrics.js';

export function renderSideDrawer(container) {
  const { isSidePanelOpen, sidePanelTab, currentTrack } = playerStore.state;
  container.classList.toggle('hidden', !isSidePanelOpen);
  if (!isSidePanelOpen) return;

  container.innerHTML = `
    <div class="mp-drawer-header">
      <div class="mp-segmented" role="tablist">
        <button type="button" class="mp-seg-btn ${sidePanelTab === 'queue' ? 'active' : ''}" data-drawer-tab="queue" role="tab" aria-selected="${sidePanelTab === 'queue'}">Playing Next</button>
        <button type="button" class="mp-seg-btn ${sidePanelTab === 'lyrics' ? 'active' : ''}" data-drawer-tab="lyrics" role="tab" aria-selected="${sidePanelTab === 'lyrics'}">Lyrics</button>
      </div>
      <button type="button" class="mp-icon-btn" id="mp-close-drawer-btn" aria-label="Close panel">
        ${iconSvg('close', 18)}
      </button>
    </div>
    <div class="mp-drawer-body" id="mp-drawer-body"></div>
  `;

  container.querySelectorAll('[data-drawer-tab]').forEach(btn => {
    btn.addEventListener('click', () => playerStore.toggleSidePanel(btn.dataset.drawerTab));
  });
  container.querySelector('#mp-close-drawer-btn')?.addEventListener('click', () => {
    playerStore.state.isSidePanelOpen = false;
    playerStore.emitState(['side-panel']);
  });

  const body = container.querySelector('#mp-drawer-body');
  if (sidePanelTab === 'queue') {
    renderQueueContent(body, currentTrack);
  } else {
    renderLyricsContent(body);
  }
}

export function renderQueueContent(container, currentTrack) {
  const qHook = useQueue();
  const { queueIndex } = playerStore.state;
  const playingNext = qHook.playingNext;
  const upNext = qHook.upNext;
  const history = qHook.history.slice(0, 8);

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <span style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:var(--mp-text-muted);">Now Playing</span>
      <button type="button" class="mp-btn" id="mp-q-clear-btn" style="padding:4px 10px;min-height:28px;font-size:0.75rem;">Clear</button>
    </div>

    ${currentTrack ? `
      <div class="mp-queue-item" style="background:var(--mp-accent-soft);">
        <img src="${escapeHtml(currentTrack.artwork)}" alt="" style="width:40px;height:40px;border-radius:8px;object-fit:cover;" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentTrack.title)}</div>
          <div style="font-size:0.75rem;color:var(--mp-text-muted);">${escapeHtml(currentTrack.artist)}</div>
        </div>
      </div>
    ` : ''}

    ${playingNext.length > 0 ? `
      <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:var(--mp-text-muted);margin:14px 0 8px;">Playing Next</div>
      ${playingNext.map((t, i) => renderQueueItemHtml(t, queueIndex + 1 + i)).join('')}
    ` : ''}

    <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:var(--mp-text-muted);margin:14px 0 8px;">Up Next</div>
    ${upNext.length > 0
      ? upNext.map((t, i) => renderQueueItemHtml(t, queueIndex + 1 + playingNext.length + i)).join('')
      : '<p style="font-size:0.82rem;color:var(--mp-text-muted);">Queue will autoplay similar tracks when finished.</p>'
    }

    ${history.length > 0 ? `
      <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:var(--mp-text-muted);margin:18px 0 8px;">Recently Played</div>
      ${history.map(t => `
        <div class="mp-queue-item" style="opacity:0.75;cursor:pointer;" data-hist-id="${escapeHtml(t.id)}">
          <img src="${escapeHtml(t.artwork)}" alt="" style="width:34px;height:34px;border-radius:6px;object-fit:cover;" />
          <div style="flex:1;min-width:0;">
            <div style="font-size:0.82rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(t.title)}</div>
            <div style="font-size:0.72rem;color:var(--mp-text-muted);">${escapeHtml(t.artist)}</div>
          </div>
        </div>
      `).join('')}
    ` : ''}
  `;

  container.querySelector('#mp-q-clear-btn')?.addEventListener('click', () => qHook.clearUpNext());

  let dragFromIdx = null;
  container.querySelectorAll('.mp-queue-item[data-q-idx]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      qHook.playFromIndex(Number(el.dataset.qIdx));
    });
    el.addEventListener('dragstart', () => { dragFromIdx = Number(el.dataset.qIdx); });
    el.addEventListener('dragover', (e) => e.preventDefault());
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      const toIdx = Number(el.dataset.qIdx);
      if (dragFromIdx !== null && !Number.isNaN(toIdx) && dragFromIdx !== toIdx) {
        qHook.reorder(dragFromIdx, toIdx);
      }
    });
  });

  container.querySelectorAll('.mp-q-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      qHook.remove(Number(btn.dataset.removeIdx));
    });
  });

  container.querySelectorAll('.mp-q-up').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.moveIdx);
      if (idx > queueIndex + 1) qHook.reorder(idx, idx - 1);
    });
  });

  container.querySelectorAll('[data-hist-id]').forEach(el => {
    el.addEventListener('click', () => {
      const tr = playerStore.allTracks.find(x => x.id === el.dataset.histId);
      if (tr) playerStore.playTrack(tr);
    });
  });
}

function renderQueueItemHtml(track, idx) {
  return `
    <div class="mp-queue-item" draggable="true" data-q-idx="${idx}">
      <img src="${escapeHtml(track.artwork)}" alt="" style="width:36px;height:36px;border-radius:6px;object-fit:cover;" />
      <div style="flex:1;min-width:0;cursor:pointer;">
        <div style="font-size:0.84rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(track.title)}</div>
        <div style="font-size:0.74rem;color:var(--mp-text-muted);">${escapeHtml(track.artist)}</div>
      </div>
      <button type="button" class="mp-icon-btn mp-q-up" data-move-idx="${idx}" aria-label="Move up" style="width:28px;height:28px;">${iconSvg('up', 14)}</button>
      <button type="button" class="mp-icon-btn mp-q-remove" data-remove-idx="${idx}" aria-label="Remove from queue" style="width:28px;height:28px;">${iconSvg('close', 14)}</button>
    </div>
  `;
}

function scrollActiveLyricIntoView(container, scrollBox, activeEl) {
  if (!activeEl) return;
  const scroller = scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 4
    ? scrollBox
    : (container && container.scrollHeight > container.clientHeight + 4 ? container : scrollBox);
  if (!scroller) return;

  const scrollerRect = scroller.getBoundingClientRect();
  const elRect = activeEl.getBoundingClientRect();
  const targetTop = Math.max(
    0,
    scroller.scrollTop + (elRect.top - scrollerRect.top) - scroller.clientHeight / 2 + activeEl.clientHeight / 2
  );
  if (typeof scroller.scrollTo === 'function') {
    scroller.scrollTo({ top: targetTop, behavior: 'smooth' });
  } else {
    scroller.scrollTop = targetTop;
  }
}

export function renderLyricsContent(container) {
  const lyrHook = useLyrics();
  const { lyrics, activeIndex } = lyrHook;

  if (lyrics.mode === 'none') {
    container.innerHTML = `
      <div style="text-align:center;padding:48px 16px;opacity:0.75;">
        ${iconSvg('lyrics', 32)}
        <p style="margin-top:12px;font-weight:600;">No lyrics available</p>
        <p style="font-size:0.82rem;opacity:0.7;">This instrumental or sample track does not include lyrics.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="mp-lyrics-box" id="mp-lyrics-scroll">
      <span style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.06em;opacity:0.65;">
        ${lyrics.mode === 'synced' ? 'Time-Synced LRC' : 'Plain Lyrics'}
      </span>
      ${lyrics.lines.map((line, i) => `
        <button type="button" class="mp-lyric-line ${i === activeIndex ? 'active' : ''}" data-lyric-idx="${i}" ${line.time < 0 ? 'disabled style="cursor:default;color:inherit;opacity:0.85;"' : ''}>
          ${escapeHtml(line.text)}
        </button>
      `).join('')}
    </div>
  `;

  container.querySelectorAll('[data-lyric-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.lyricIdx);
      lyrHook.seekToLine(lyrics.lines[idx]);
    });
  });

  const scrollBox = container.querySelector('#mp-lyrics-scroll');
  if (activeIndex >= 0 && scrollBox) {
    const activeEl = scrollBox.querySelector(`[data-lyric-idx="${activeIndex}"]`);
    if (activeEl) {
      scrollActiveLyricIntoView(container, scrollBox, activeEl);
    }
  }
}

export function patchLyricsActiveLine(container) {
  const { activeIndex } = useLyrics();
  const scrollBox = container.querySelector('#mp-lyrics-scroll');
  const lines = container.querySelectorAll('.mp-lyric-line[data-lyric-idx]');
  if (lines.length === 0) return;
  lines.forEach((el, idx) => {
    const active = idx === activeIndex;
    const had = el.classList.contains('active');
    if (active !== had) {
      el.classList.toggle('active', active);
      if (active) {
        scrollActiveLyricIntoView(container, scrollBox, el);
      }
    }
  });
}
