import { playerStore } from '../store/playerStore.js';
import { EQ_FREQUENCIES, EQ_PRESETS } from '../services/persistence.js';
import { offlineCache } from '../services/offlineCache.js';

export async function renderSettingsPage(container) {
  const s = playerStore.state.settings;
  const stats = await offlineCache.getStorageStats();

  container.innerHTML = `
    <h1 class="mp-page-title">Settings</h1>

    <div style="display:flex;flex-direction:column;gap:24px;max-width:680px;">
      <section style="padding:18px;border-radius:16px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border);display:flex;flex-direction:column;gap:14px;">
        <h2 style="margin:0;font-size:1.05rem;">Appearance &amp; Motion</h2>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span>Theme</span>
          <select id="mp-set-theme" aria-label="Theme" style="padding:7px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-card);color:var(--mp-text);">
            <option value="system" ${s.theme === 'system' ? 'selected' : ''}>Match System</option>
            <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light</option>
            <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark</option>
          </select>
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span>Now Playing Accent Color</span>
          <select id="mp-set-accent" aria-label="Accent mode" style="padding:7px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-card);color:var(--mp-text);">
            <option value="artwork" ${s.accentMode === 'artwork' ? 'selected' : ''}>Dynamic Artwork Colors</option>
            <option value="brand" ${s.accentMode === 'brand' ? 'selected' : ''}>Classic Accent</option>
          </select>
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span>Language</span>
          <select id="mp-set-lang" aria-label="Language" style="padding:7px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-card);color:var(--mp-text);">
            <option value="en" ${s.language === 'en' ? 'selected' : ''}>English</option>
            <option value="hi" ${s.language === 'hi' ? 'selected' : ''}>Hindi / Hinglish</option>
          </select>
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Reduce Motion</span>
          <input type="checkbox" id="mp-set-motion" ${s.reduceMotion ? 'checked' : ''} />
        </label>
      </section>

      <section style="padding:18px;border-radius:16px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border);display:flex;flex-direction:column;gap:14px;">
        <h2 style="margin:0;font-size:1.05rem;">Playback &amp; Audio Quality</h2>

        <label style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;">
            <span>Crossfade Songs</span>
            <strong id="mp-set-xfade-val">${s.crossfadeSeconds}s</strong>
          </div>
          <input type="range" id="mp-set-xfade" class="mp-range" min="0" max="12" step="1" value="${s.crossfadeSeconds}" />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Sound Check (Volume Normalisation)</span>
          <input type="checkbox" id="mp-set-norm" ${s.normalisation ? 'checked' : ''} />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span>Playback Speed</span>
          <select id="mp-set-speed" aria-label="Playback Speed" style="padding:7px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-card);color:var(--mp-text);">
            ${[0.75, 1, 1.25, 1.5, 2].map(r => `<option value="${r}" ${Number(s.playbackRate) === r ? 'selected' : ''}>${r}x</option>`).join('')}
          </select>
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span>Streaming &amp; Download Quality</span>
          <select id="mp-set-quality" aria-label="Audio Quality" style="padding:7px 12px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-card);color:var(--mp-text);">
            <option value="lossless" ${s.quality === 'lossless' ? 'selected' : ''}>Lossless (WAV / ALAC)</option>
            <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High Efficiency (256kbps)</option>
            <option value="data-saver" ${s.quality === 'data-saver' ? 'selected' : ''}>Data Saver</option>
          </select>
        </label>
      </section>

      <section style="padding:18px;border-radius:16px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <h2 style="margin:0;font-size:1.05rem;">10-Band Equalizer</h2>
          <select id="mp-set-eq-preset" aria-label="EQ Preset" style="padding:6px 10px;border-radius:10px;border:1px solid var(--mp-border-strong);background:var(--mp-bg-card);color:var(--mp-text);">
            ${Object.keys(EQ_PRESETS).map(k => `<option value="${k}" ${s.eqPreset === k ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}
          </select>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(120px, 1fr));gap:10px;">
          ${EQ_FREQUENCIES.map((freq, idx) => `
            <label style="display:flex;flex-direction:column;gap:4px;font-size:0.78rem;">
              <span>${freq >= 1000 ? `${freq / 1000}kHz` : `${freq}Hz`} (${s.eqBands[idx] > 0 ? '+' : ''}${s.eqBands[idx]}dB)</span>
              <input type="range" class="mp-range mp-eq-band" data-band-idx="${idx}" min="-12" max="12" step="1" value="${s.eqBands[idx]}" />
            </label>
          `).join('')}
        </div>
      </section>

      <section style="padding:18px;border-radius:16px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2 style="margin:0;font-size:1.05rem;">Photo Backgrounds (${playerStore.state.backgroundPhotos.length} photos)</h2>
          <div style="display:flex;gap:8px;">
            <button type="button" class="mp-btn" id="mp-bg-reshuffle-btn">Reshuffle</button>
            <button type="button" class="mp-btn" id="mp-bg-reset-btn">Reset Pairings</button>
          </div>
        </div>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Enable Photo Backgrounds</span>
          <input type="checkbox" id="mp-bg-enabled" ${s.backgrounds?.enabled ? 'checked' : ''} />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Show subtle photo behind Main Library</span>
          <input type="checkbox" id="mp-bg-main" ${s.backgrounds?.showInMainView ? 'checked' : ''} />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Match photo to song theme (on) vs Pure random</span>
          <input type="checkbox" id="mp-bg-match" ${s.backgrounds?.matchTheme ? 'checked' : ''} />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Music reactive pulse (energetic tracks)</span>
          <input type="checkbox" id="mp-bg-reactive" ${s.backgrounds?.musicReactive ? 'checked' : ''} />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Ken Burns gentle zoom/pan</span>
          <input type="checkbox" id="mp-bg-kb" ${s.backgrounds?.kenBurns ? 'checked' : ''} />
        </label>

        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Static background (no motion)</span>
          <input type="checkbox" id="mp-bg-static" ${s.backgrounds?.staticBackground ? 'checked' : ''} />
        </label>

        <label style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;">
            <span>Background Intensity</span>
            <strong id="mp-bg-int-val">${s.backgrounds?.intensity ?? 85}%</strong>
          </div>
          <input type="range" id="mp-bg-intensity" class="mp-range" min="0" max="100" step="5" value="${s.backgrounds?.intensity ?? 85}" />
        </label>

        <label style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;">
            <span>Extra Background Blur</span>
            <strong id="mp-bg-blur-val">${s.backgrounds?.blur ?? 4}px</strong>
          </div>
          <input type="range" id="mp-bg-blur" class="mp-range" min="0" max="24" step="1" value="${s.backgrounds?.blur ?? 4}" />
        </label>
      </section>

      <section style="padding:18px;border-radius:16px;background:var(--mp-bg-elevated);border:1px solid var(--mp-border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <h2 style="margin:0 0 4px;font-size:1.05rem;">Offline Storage &amp; History</h2>
          <div style="font-size:0.84rem;color:var(--mp-text-muted);">
            Downloaded tracks: ${playerStore.state.downloadedIds.length} · Storage used: ${stats.usageMB} MB
          </div>
        </div>
        <button type="button" class="mp-btn" id="mp-set-clear-btn" style="color:var(--mp-accent);">Clear Cache &amp; History</button>
      </section>
    </div>
  `;

  container.querySelector('#mp-set-theme')?.addEventListener('change', (e) => playerStore.updateSettings({ theme: e.target.value }));
  container.querySelector('#mp-set-accent')?.addEventListener('change', (e) => playerStore.updateSettings({ accentMode: e.target.value }));
  container.querySelector('#mp-set-lang')?.addEventListener('change', (e) => playerStore.updateSettings({ language: e.target.value }));
  container.querySelector('#mp-set-motion')?.addEventListener('change', (e) => playerStore.updateSettings({ reduceMotion: e.target.checked }));
  container.querySelector('#mp-set-norm')?.addEventListener('change', (e) => playerStore.updateSettings({ normalisation: e.target.checked }));
  container.querySelector('#mp-set-speed')?.addEventListener('change', (e) => playerStore.updateSettings({ playbackRate: Number(e.target.value) }));
  container.querySelector('#mp-set-quality')?.addEventListener('change', (e) => playerStore.updateSettings({ quality: e.target.value }));

  container.querySelector('#mp-set-xfade')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    const label = container.querySelector('#mp-set-xfade-val');
    if (label) label.textContent = `${val}s`;
    playerStore.updateSettings({ crossfadeSeconds: val });
  });

  container.querySelector('#mp-set-eq-preset')?.addEventListener('change', (e) => {
    playerStore.updateSettings({ eqPreset: e.target.value });
    renderSettingsPage(container);
  });

  container.querySelectorAll('.mp-eq-band').forEach(slider => {
    slider.addEventListener('input', (e) => {
      const idx = Number(slider.dataset.bandIdx);
      const nextBands = [...playerStore.state.settings.eqBands];
      nextBands[idx] = Number(e.target.value);
      playerStore.updateSettings({ eqBands: nextBands, eqPreset: 'custom' });
    });
  });

  container.querySelector('#mp-bg-reshuffle-btn')?.addEventListener('click', () => playerStore.reshuffleBackgrounds());
  container.querySelector('#mp-bg-reset-btn')?.addEventListener('click', () => playerStore.resetBackgroundPairings());
  container.querySelector('#mp-bg-enabled')?.addEventListener('change', (e) => playerStore.updateBackgroundSettings({ enabled: e.target.checked }));
  container.querySelector('#mp-bg-main')?.addEventListener('change', (e) => playerStore.updateBackgroundSettings({ showInMainView: e.target.checked }));
  container.querySelector('#mp-bg-match')?.addEventListener('change', (e) => playerStore.updateBackgroundSettings({ matchTheme: e.target.checked }));
  container.querySelector('#mp-bg-reactive')?.addEventListener('change', (e) => playerStore.updateBackgroundSettings({ musicReactive: e.target.checked }));
  container.querySelector('#mp-bg-kb')?.addEventListener('change', (e) => playerStore.updateBackgroundSettings({ kenBurns: e.target.checked }));
  container.querySelector('#mp-bg-static')?.addEventListener('change', (e) => playerStore.updateBackgroundSettings({ staticBackground: e.target.checked }));
  container.querySelector('#mp-bg-intensity')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    const lbl = container.querySelector('#mp-bg-int-val');
    if (lbl) lbl.textContent = `${val}%`;
    playerStore.updateBackgroundSettings({ intensity: val });
  });
  container.querySelector('#mp-bg-blur')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    const lbl = container.querySelector('#mp-bg-blur-val');
    if (lbl) lbl.textContent = `${val}px`;
    playerStore.updateBackgroundSettings({ blur: val });
  });

  container.querySelector('#mp-set-clear-btn')?.addEventListener('click', async () => {
    await playerStore.clearCacheAndHistory();
    renderSettingsPage(container);
  });
}
