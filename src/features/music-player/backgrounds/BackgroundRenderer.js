import { calculateContrastPresentation } from './contrastScrim.js';
import { mpAudioEngine } from '../services/audioEngine.js';

export function resolvePublicBgUrl(relPath) {
  if (!relPath) return '';
  if (/^https?:\/\/|^data:|^blob:/i.test(relPath)) return relPath;
  const cleaned = relPath.replace(/^\/+/, '');
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  if (base === './' || base === '/') {
    if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
      return `${window.location.origin}/${cleaned}`;
    }
    return `/${cleaned}`;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleaned}`;
}

/**
 * Selects optimal responsive variant width for current viewport width * devicePixelRatio.
 */
export function selectVariantWidth(viewportWidth = 1280, dpr = 1) {
  const effective = Math.max(320, Number(viewportWidth) || 1280) * Math.min(2, Number(dpr) || 1);
  if (effective <= 760) return '640';
  if (effective <= 1280) return '1080';
  if (effective <= 2048) return '1920';
  return '2560';
}

export function getPhotoVariantUrl(photo, viewportWidth = 1280, dpr = 1) {
  if (!photo?.variants) return '';
  const sizeKey = selectVariantWidth(viewportWidth, dpr);
  const webp = photo.variants.webp || {};
  const rel = webp[sizeKey] || webp['1080'] || webp['640'] || Object.values(webp)[0] || '';
  return resolvePublicBgUrl(rel);
}

/**
 * GPU-friendly dual-layer background renderer:
 * - Stacked Layer A & B crossfade cleanly (no blank flash)
 * - Shows LQIP blur-up immediately while responsive variant decodes off-main-thread
 * - Caps decoded image cache to 3 entries (previous, current, next) to prevent memory growth
 * - Randomised edge-safe Ken Burns pan/zoom (transform only) + optional music-reactive pulse
 */
export class BackgroundRenderer {
  constructor(hostEl, { subtle = false } = {}) {
    this.hostEl = hostEl;
    this.subtle = subtle;
    this.activeLayerIdx = 0;
    this.currentPhotoId = null;
    this.currentTrackId = null;
    this.decodedCache = new Map(); // Keep max 3 decoded Image/URL records
    this.maxCacheSize = 3;
    this.rafId = null;
    this.destroyed = false;
    this.bins = new Uint8Array(32);

    this.state = {
      photo: null,
      track: null,
      fallbackArtwork: '',
      isPlaying: false,
      isLyricsActive: false,
      isEnergeticTrack: false,
      settings: {
        enabled: true,
        musicReactive: false,
        kenBurns: true,
        staticBackground: false,
        intensity: 85,
        blur: 4
      }
    };

    const emptyGif = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    this.root = document.createElement('div');
    this.root.className = `mp-bg-stage${subtle ? ' mp-bg-subtle' : ''}`;
    this.root.setAttribute('aria-hidden', 'true');
    this.root.innerHTML = `
      <div class="mp-bg-layer active" data-layer="0"><img class="mp-bg-img" src="${emptyGif}" alt="" decoding="async" /></div>
      <div class="mp-bg-layer" data-layer="1"><img class="mp-bg-img" src="${emptyGif}" alt="" decoding="async" /></div>
      <div class="mp-bg-blur-layer"></div>
      <div class="mp-bg-scrim-layer"></div>
    `;

    this.layers = [
      this.root.querySelector('[data-layer="0"]'),
      this.root.querySelector('[data-layer="1"]')
    ];
    this.imgs = this.layers.map(l => l.querySelector('img'));
    this.blurLayer = this.root.querySelector('.mp-bg-blur-layer');
    this.scrimLayer = this.root.querySelector('.mp-bg-scrim-layer');

    if (this.hostEl) {
      this.hostEl.appendChild(this.root);
    }

    this.onVisChange = () => {
      if (document.hidden) this.stopReactiveLoop();
      else this.syncReactiveLoop();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisChange);
    }
  }

  prefersReducedMotion() {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;
  }

  /**
   * Decodes image off main thread and bounds cache to max 3 photos (prev/current/next).
   */
  preloadUrl(url) {
    if (!url || typeof Image === 'undefined') return Promise.resolve();
    if (this.decodedCache.has(url)) {
      const existing = this.decodedCache.get(url);
      this.decodedCache.delete(url);
      this.decodedCache.set(url, existing);
      return existing.promise;
    }

    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    const promise = (typeof img.decode === 'function' ? img.decode() : Promise.resolve())
      .catch(() => {})
      .then(() => img);

    this.decodedCache.set(url, { img, promise });
    while (this.decodedCache.size > this.maxCacheSize) {
      const oldestKey = this.decodedCache.keys().next().value;
      const old = this.decodedCache.get(oldestKey);
      if (old?.img) old.img.src = '';
      this.decodedCache.delete(oldestKey);
    }
    return promise;
  }

  preloadNextPhoto(nextPhoto) {
    if (!nextPhoto) return;
    const url = getPhotoVariantUrl(
      nextPhoto,
      typeof window !== 'undefined' ? window.innerWidth : 1280,
      typeof window !== 'undefined' ? window.devicePixelRatio : 1
    );
    this.preloadUrl(url);
  }

  getKenBurnsStyle(trackId) {
    let hash = 0;
    const str = String(trackId || 'default');
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    const dirX = (hash % 2 === 0 ? 1 : -1) * 2.2;
    const dirY = ((hash >> 2) % 2 === 0 ? 1 : -1) * 2.0;
    return { dirX, dirY };
  }

  update(nextState = {}) {
    if (this.destroyed) return;

    const prevPhotoId = this.currentPhotoId;
    const prevTrackId = this.currentTrackId;

    this.state = {
      ...this.state,
      ...nextState,
      settings: {
        ...this.state.settings,
        ...(nextState.settings || {})
      }
    };

    const { photo, track, fallbackArtwork, isPlaying, isLyricsActive, settings } = this.state;

    if (!settings.enabled) {
      this.root.style.display = 'none';
      this.stopReactiveLoop();
      return null;
    }
    this.root.style.display = '';

    // Scrim, blur, contrast & tinted accent calculation
    const presentation = photo
      ? calculateContrastPresentation(photo, {
          isPlaying,
          isLyricsActive,
          userBlur: settings.blur,
          intensity: this.subtle ? Math.min(35, settings.intensity * 0.4) : settings.intensity
        })
      : {
          scrimAlpha: isLyricsActive ? 0.68 : 0.48,
          scrimGradient: 'linear-gradient(180deg, rgba(16,12,20,0.45), rgba(10,8,14,0.72))',
          blurPx: this.subtle ? 18 : Math.max(14, Number(settings.blur) || 14),
          imageOpacity: this.subtle ? 0.28 : (Number(settings.intensity) || 85) / 100,
          accentHex: track?.accentColor || '#fa2d48',
          verifiedContrast: 7.0
        };

    const targetBlur = this.subtle ? Math.max(14, presentation.blurPx) : presentation.blurPx;
    this.blurLayer.style.backdropFilter = targetBlur > 0 ? `blur(${targetBlur}px)` : 'none';
    this.blurLayer.style.webkitBackdropFilter = targetBlur > 0 ? `blur(${targetBlur}px)` : 'none';
    this.scrimLayer.style.background = presentation.scrimGradient;

    const newPhotoId = photo?.id || (fallbackArtwork ? `fallback:${fallbackArtwork}` : 'none');
    const newTrackId = track?.id || 'none';

    if (newPhotoId !== prevPhotoId || newTrackId !== prevTrackId) {
      this.currentPhotoId = newPhotoId;
      this.currentTrackId = newTrackId;
      this.transitionToImage(photo, fallbackArtwork, presentation.imageOpacity, track?.id);
    } else {
      const activeLayer = this.layers[this.activeLayerIdx];
      if (activeLayer) activeLayer.style.opacity = String(presentation.imageOpacity);
    }

    this.applyMotionState();
    this.syncReactiveLoop();
    return presentation;
  }

  transitionToImage(photo, fallbackArtwork, targetOpacity, trackId) {
    const nextIdx = this.activeLayerIdx === 0 ? 1 : 0;
    const prevLayer = this.layers[this.activeLayerIdx];
    const nextLayer = this.layers[nextIdx];
    const nextImg = this.imgs[nextIdx];

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
    const fullUrl = photo ? getPhotoVariantUrl(photo, vw, dpr) : resolvePublicBgUrl(fallbackArtwork);
    const lqipUrl = photo?.lqip || '';

    // Show LQIP immediately on incoming layer (prevents any blank flash)
    if (lqipUrl) {
      nextImg.src = lqipUrl;
    }

    const { dirX, dirY } = this.getKenBurnsStyle(trackId);
    nextLayer.style.setProperty('--mp-kb-x', `${dirX}%`);
    nextLayer.style.setProperty('--mp-kb-y', `${dirY}%`);

    this.preloadUrl(fullUrl).then(() => {
      if (this.destroyed || this.currentTrackId !== (trackId || 'none')) return;
      if (fullUrl) nextImg.src = fullUrl;
      nextLayer.classList.add('active');
      nextLayer.style.opacity = String(targetOpacity);
      prevLayer.classList.remove('active');
      prevLayer.style.opacity = '0';
      this.activeLayerIdx = nextIdx;
    });

    // Crossfade immediately with LQIP while high-res decodes in parallel
    nextLayer.classList.add('active');
    nextLayer.style.opacity = String(targetOpacity);
    prevLayer.classList.remove('active');
    prevLayer.style.opacity = '0';
    this.activeLayerIdx = nextIdx;
  }

  applyMotionState() {
    const reduced = this.prefersReducedMotion();
    const { kenBurns, staticBackground } = this.state.settings;
    const enableKb = !this.subtle && kenBurns && !staticBackground && !reduced && this.state.isPlaying;
    this.root.classList.toggle('mp-kb-active', enableKb);
    this.root.classList.toggle('mp-reduced', reduced || staticBackground);
  }

  syncReactiveLoop() {
    const reduced = this.prefersReducedMotion();
    const { musicReactive, staticBackground, enabled } = this.state.settings;
    const shouldRun =
      enabled &&
      !this.subtle &&
      musicReactive &&
      !staticBackground &&
      !reduced &&
      this.state.isPlaying &&
      this.state.isEnergeticTrack &&
      !(typeof document !== 'undefined' && document.hidden);

    if (shouldRun && !this.rafId) {
      const tick = () => {
        if (this.destroyed || (typeof document !== 'undefined' && document.hidden)) {
          this.stopReactiveLoop();
          return;
        }
        let bass = 0;
        if (mpAudioEngine.getFrequencyData(this.bins)) {
          let sum = 0;
          for (let i = 0; i < 6; i++) sum += this.bins[i];
          bass = sum / (6 * 255);
        }
        const scale = 1 + bass * 0.025;
        const bright = 1 + bass * 0.14;
        this.root.style.transform = `scale(${scale.toFixed(4)})`;
        this.root.style.filter = `brightness(${bright.toFixed(3)})`;
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    } else if (!shouldRun) {
      this.stopReactiveLoop();
    }
  }

  stopReactiveLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.root.style.transform = '';
    this.root.style.filter = '';
  }

  destroy() {
    this.destroyed = true;
    this.stopReactiveLoop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisChange);
    }
    for (const rec of this.decodedCache.values()) {
      if (rec?.img) rec.img.src = '';
    }
    this.decodedCache.clear();
    this.root.remove();
  }
}
