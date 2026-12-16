import { EQ_FREQUENCIES } from './persistence.js';

/**
 * Singleton dual-deck HTMLAudioElement engine (no UI dependencies).
 * Provides gapless preloading, 0-12s crossfades, 10-band Web Audio EQ,
 * normalisation, AnalyserNode for visualiser, and sleep timer support.
 */
export class DualDeckAudioEngine extends EventTarget {
  constructor() {
    super();
    this.decks = [this.createDeck(), this.createDeck()];
    this.activeDeckIndex = 0;

    this.audioCtx = null;
    this.deckSources = [null, null];
    this.deckGains = [null, null];
    this.compressor = null;
    this.eqFilters = [];
    this.analyser = null;
    this.masterGain = null;
    this.graphInitialized = false;

    this.currentTrack = null;
    this.preloadedTrackId = null;
    this.isPlaying = false;
    this.volume = 0.85;
    this.isMuted = false;
    this.playbackRate = 1.0;
    this.crossfadeSeconds = 0;
    this.normalisation = true;
    this.eqBands = new Array(10).fill(0);

    this.crossfadeTriggeredForTrackId = null;
    this.lastTimeEmit = 0;
    this.sleepTimerId = null;
    this.sleepEndTimestamp = null;
    this.sleepOnTrackEnd = false;
    this.retryCount = 0;
    this.destroyed = false;

    this.bindDeckEvents(0);
    this.bindDeckEvents(1);
  }

  createDeck() {
    if (typeof Audio === 'undefined') {
      return {
        src: '',
        currentTime: 0,
        duration: 0,
        volume: 0.85,
        muted: false,
        playbackRate: 1,
        preload: 'auto',
        paused: true,
        addEventListener: () => {},
        removeEventListener: () => {},
        play: async () => {},
        pause: () => {},
        load: () => {}
      };
    }
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    return audio;
  }

  get activeDeck() {
    return this.decks[this.activeDeckIndex];
  }

  get inactiveDeckIndex() {
    return this.activeDeckIndex === 0 ? 1 : 0;
  }

  get inactiveDeck() {
    return this.decks[this.inactiveDeckIndex];
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  initAudioGraph() {
    if (this.graphInitialized || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.audioCtx = new AudioCtx();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

      this.compressor = this.audioCtx.createDynamicsCompressor();
      this.applyNormalisationNodes();

      const filterTypes = EQ_FREQUENCIES.map((_, idx) =>
        idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking'
      );
      this.eqFilters = EQ_FREQUENCIES.map((freq, idx) => {
        const filter = this.audioCtx.createBiquadFilter();
        filter.type = filterTypes[idx];
        filter.frequency.value = freq;
        filter.Q.value = 1.2;
        filter.gain.value = this.eqBands[idx] || 0;
        return filter;
      });

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;

      for (let i = 0; i < 2; i++) {
        this.deckSources[i] = this.audioCtx.createMediaElementSource(this.decks[i]);
        this.deckGains[i] = this.audioCtx.createGain();
        this.deckGains[i].gain.value = i === this.activeDeckIndex ? 1 : 0;
        this.deckSources[i].connect(this.deckGains[i]);
        this.deckGains[i].connect(this.compressor);
      }

      let chain = this.compressor;
      for (const eq of this.eqFilters) {
        chain.connect(eq);
        chain = eq;
      }
      chain.connect(this.analyser);
      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.audioCtx.destination);

      this.graphInitialized = true;
    } catch (e) {
      console.warn('Web Audio EQ graph fallback to direct HTMLAudio output:', e.message);
    }
  }

  applyNormalisationNodes() {
    if (!this.compressor || !this.audioCtx) return;
    if (this.normalisation) {
      this.compressor.threshold.setValueAtTime(-18, this.audioCtx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.audioCtx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.audioCtx.currentTime);
      this.compressor.attack.setValueAtTime(0.01, this.audioCtx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.audioCtx.currentTime);
    } else {
      this.compressor.threshold.setValueAtTime(0, this.audioCtx.currentTime);
      this.compressor.ratio.setValueAtTime(1, this.audioCtx.currentTime);
    }
  }

  bindDeckEvents(deckIdx) {
    const el = this.decks[deckIdx];

    el.addEventListener('play', () => {
      if (deckIdx !== this.activeDeckIndex) return;
      this.isPlaying = true;
      this.emit('state-change', { isPlaying: true });
    });

    el.addEventListener('pause', () => {
      if (deckIdx !== this.activeDeckIndex) return;
      this.isPlaying = false;
      this.emit('state-change', { isPlaying: false });
    });

    el.addEventListener('timeupdate', () => {
      if (deckIdx !== this.activeDeckIndex) return;
      const now = performance.now();
      const duration = Number.isFinite(el.duration) && el.duration > 0
        ? el.duration
        : (this.currentTrack?.duration || 0);
      const currentTime = el.currentTime || 0;

      // Crossfade lead trigger
      if (
        this.crossfadeSeconds > 0 &&
        duration > this.crossfadeSeconds + 1 &&
        currentTime >= duration - this.crossfadeSeconds &&
        this.crossfadeTriggeredForTrackId !== this.currentTrack?.id
      ) {
        this.crossfadeTriggeredForTrackId = this.currentTrack?.id;
        this.emit('crossfade-trigger', { track: this.currentTrack });
      }

      if (now - this.lastTimeEmit >= 200) {
        this.lastTimeEmit = now;
        this.emit('time-update', {
          currentTime,
          duration,
          progress: duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
        });
      }
    });

    el.addEventListener('ended', () => {
      if (deckIdx !== this.activeDeckIndex) return;
      if (this.sleepOnTrackEnd) {
        this.sleepOnTrackEnd = false;
        this.pause();
        this.emit('sleep-timer', { remainingSeconds: 0, mode: null });
        return;
      }
      this.emit('ended', { track: this.currentTrack });
    });

    el.addEventListener('error', () => {
      if (deckIdx !== this.activeDeckIndex || !this.currentTrack) return;
      if (this.retryCount < 1) {
        this.retryCount++;
        const src = el.src;
        el.src = src;
        el.load();
        el.play().catch(() => {
          this.emit('error', {
            track: this.currentTrack,
            message: `Unable to load "${this.currentTrack?.title}". Skipping to next track.`
          });
        });
      } else {
        this.emit('error', {
          track: this.currentTrack,
          message: `Playback failed for "${this.currentTrack?.title}". Skipping to next.`
        });
      }
    });
  }

  /**
   * Preload next track into inactive deck for gapless transition or instant crossfade.
   */
  preloadNext(nextTrack) {
    if (!nextTrack?.audioUrl || nextTrack.id === this.preloadedTrackId) return;
    this.preloadedTrackId = nextTrack.id;
    const deck = this.inactiveDeck;
    if (deck.src !== nextTrack.audioUrl) {
      deck.src = nextTrack.audioUrl;
      deck.load();
    }
  }

  async loadAndPlay(track, { startPosition = 0, autoplay = true, useCrossfade = false } = {}) {
    if (!track) return;
    this.initAudioGraph();
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const prevDeckIdx = this.activeDeckIndex;
    const shouldCrossfade = useCrossfade && this.crossfadeSeconds > 0 && this.isPlaying;

    if (shouldCrossfade) {
      this.activeDeckIndex = this.inactiveDeckIndex;
    }

    const targetDeck = this.activeDeck;
    const prevDeck = this.decks[prevDeckIdx];
    this.currentTrack = track;
    this.retryCount = 0;
    this.crossfadeTriggeredForTrackId = null;

    if (targetDeck.src !== (track.audioUrl || '') && track.audioUrl) {
      targetDeck.src = track.audioUrl;
      targetDeck.load();
    }
    targetDeck.playbackRate = this.playbackRate;
    if (track.audioUrl) {
      targetDeck.currentTime = startPosition > 0 ? startPosition : 0;
    }

    if (!this.graphInitialized) {
      targetDeck.volume = this.isMuted ? 0 : this.volume;
    } else if (!shouldCrossfade) {
      const now = this.audioCtx.currentTime;
      this.deckGains[this.activeDeckIndex].gain.cancelScheduledValues(now);
      this.deckGains[this.activeDeckIndex].gain.setValueAtTime(1, now);
      if (this.activeDeckIndex !== prevDeckIdx) {
        this.deckGains[prevDeckIdx].gain.setValueAtTime(0, now);
        try { prevDeck.pause(); } catch {}
      }
    }

    this.emit('track-change', { track });

    if (autoplay) {
      if (!track.audioUrl) {
        this.isPlaying = false;
        this.emit('state-change', { isPlaying: false });
        this.emit('error', { track, message: `Stream unavailable for "${track.title}".` });
        return;
      }
      try {
        await targetDeck.play();
        if (shouldCrossfade && this.graphInitialized) {
          const now = this.audioCtx.currentTime;
          const dur = Math.max(0.5, this.crossfadeSeconds);
          this.deckGains[prevDeckIdx].gain.cancelScheduledValues(now);
          this.deckGains[prevDeckIdx].gain.setValueAtTime(1, now);
          this.deckGains[prevDeckIdx].gain.linearRampToValueAtTime(0, now + dur);

          this.deckGains[this.activeDeckIndex].gain.cancelScheduledValues(now);
          this.deckGains[this.activeDeckIndex].gain.setValueAtTime(0, now);
          this.deckGains[this.activeDeckIndex].gain.linearRampToValueAtTime(1, now + dur);

          setTimeout(() => {
            if (prevDeckIdx !== this.activeDeckIndex) {
              try { prevDeck.pause(); } catch {}
            }
          }, dur * 1000 + 80);
        } else if (prevDeckIdx !== this.activeDeckIndex) {
          try { prevDeck.pause(); } catch {}
        }
      } catch (err) {
        this.isPlaying = false;
        this.emit('state-change', { isPlaying: false });
        if (err?.name === 'NotAllowedError') {
          this.emit('autoplay-blocked', { track });
        } else if (err?.name !== 'AbortError') {
          this.emit('error', { track, message: `Could not start "${track.title}".` });
        }
      }
    } else {
      this.isPlaying = false;
      this.emit('state-change', { isPlaying: false });
      this.emit('time-update', {
        currentTime: startPosition,
        duration: track.duration || 0,
        progress: track.duration > 0 ? (startPosition / track.duration) * 100 : 0
      });
    }
  }

  async play() {
    this.initAudioGraph();
    if (this.audioCtx?.state === 'suspended') {
      await this.audioCtx.resume().catch(() => {});
    }
    try {
      await this.activeDeck.play();
    } catch (err) {
      if (err?.name === 'NotAllowedError') {
        this.emit('autoplay-blocked', { track: this.currentTrack });
      }
    }
  }

  pause() {
    try { this.decks[0].pause(); } catch {}
    try { this.decks[1].pause(); } catch {}
    this.isPlaying = false;
    this.emit('state-change', { isPlaying: false });
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  seekToSeconds(seconds) {
    const deck = this.activeDeck;
    const dur = Number.isFinite(deck.duration) && deck.duration > 0
      ? deck.duration
      : (this.currentTrack?.duration || 0);
    const clamped = Math.max(0, Math.min(dur || seconds, seconds));
    deck.currentTime = clamped;
    this.emit('time-update', {
      currentTime: clamped,
      duration: dur,
      progress: dur > 0 ? (clamped / dur) * 100 : 0
    });
  }

  seekBy(deltaSeconds) {
    this.seekToSeconds((this.activeDeck.currentTime || 0) + deltaSeconds);
  }

  getCurrentTime() {
    return this.activeDeck?.currentTime || 0;
  }

  getDuration() {
    const d = this.activeDeck?.duration;
    return Number.isFinite(d) && d > 0 ? d : (this.currentTrack?.duration || 0);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    this.isMuted = this.volume === 0;
    if (this.graphInitialized && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.audioCtx.currentTime, 0.02);
    } else {
      this.decks.forEach(d => { d.volume = this.volume; });
    }
    this.emit('volume-change', { volume: this.volume, isMuted: this.isMuted });
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    const target = this.isMuted ? 0 : this.volume;
    if (this.graphInitialized && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(target, this.audioCtx.currentTime, 0.02);
    } else {
      this.decks.forEach(d => { d.volume = target; });
    }
    this.emit('volume-change', { volume: this.volume, isMuted: this.isMuted });
  }

  setPlaybackRate(rate) {
    this.playbackRate = Math.max(0.5, Math.min(2, Number(rate) || 1));
    this.decks.forEach(d => { d.playbackRate = this.playbackRate; });
    this.emit('rate-change', { playbackRate: this.playbackRate });
  }

  setCrossfade(seconds) {
    this.crossfadeSeconds = Math.max(0, Math.min(12, Number(seconds) || 0));
  }

  setNormalisation(enabled) {
    this.normalisation = Boolean(enabled);
    this.applyNormalisationNodes();
  }

  setEqBands(bands) {
    if (!Array.isArray(bands)) return;
    this.eqBands = bands.slice(0, 10);
    if (this.graphInitialized) {
      this.eqFilters.forEach((filter, idx) => {
        filter.gain.setTargetAtTime(this.eqBands[idx] || 0, this.audioCtx.currentTime, 0.03);
      });
    }
  }

  getFrequencyData(targetArray) {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(targetArray);
    return true;
  }

  setSleepTimer(minutesOrEnd) {
    this.clearSleepTimer();
    if (!minutesOrEnd) {
      this.emit('sleep-timer', { remainingSeconds: 0, mode: null });
      return;
    }

    if (minutesOrEnd === 'track-end') {
      this.sleepOnTrackEnd = true;
      this.emit('sleep-timer', { remainingSeconds: -1, mode: 'track-end' });
      return;
    }

    const mins = Number(minutesOrEnd);
    if (!Number.isFinite(mins) || mins <= 0) return;
    this.sleepEndTimestamp = Date.now() + mins * 60 * 1000;
    this.emit('sleep-timer', { remainingSeconds: mins * 60, mode: `${mins}m` });

    this.sleepTimerId = setInterval(() => {
      const remSec = Math.max(0, Math.ceil((this.sleepEndTimestamp - Date.now()) / 1000));
      if (remSec <= 0) {
        this.clearSleepTimer();
        this.pause();
        this.emit('sleep-timer', { remainingSeconds: 0, mode: null });
      } else {
        this.emit('sleep-timer', { remainingSeconds: remSec, mode: `${mins}m` });
      }
    }, 1000);
  }

  clearSleepTimer() {
    if (this.sleepTimerId) {
      clearInterval(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    this.sleepEndTimestamp = null;
    this.sleepOnTrackEnd = false;
  }

  destroy() {
    this.destroyed = true;
    this.clearSleepTimer();
    this.pause();
    this.decks.forEach(d => {
      try { d.src = ''; } catch {}
    });
    if (this.audioCtx && typeof this.audioCtx.close === 'function') {
      this.audioCtx.close().catch(() => {});
    }
  }
}

export const mpAudioEngine = new DualDeckAudioEngine();
