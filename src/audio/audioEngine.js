// Master Audio Controller: Manages HTML5 Audio & YouTube Player, Queue, and Playback States
import { spatialAudio } from './spatialAudio.js';
import { storage } from '../services/storage.js';
import { musicEngine } from '../services/musicEngine.js';
import { getFreshSuggestions, normalizeTrackKey } from '../services/curatedTracks.js';

export const REPEAT_MODES = {
  NONE: 'none',
  ALL: 'all',
  ONE: 'one'
};

class AudioEngine {
  constructor() {
    this.audioElement = new Audio();
    this.audioElement.crossOrigin = 'anonymous';
    this.audioElement.preload = 'auto';

    // Secondary audio element without crossOrigin for external MP3 URLs lacking CORS headers
    this.fallbackAudioElement = new Audio();
    this.fallbackAudioElement.preload = 'auto';
    this.useFallbackHtml5 = false;

    this.ytPlayer = null;
    this.isYtReady = false;
    this.pendingYtTrack = null;
    this.ytWatchdogTimer = null;
    this.ytApiWaitTimer = null;
    this.ytTimer = null;
    this.activePlayerType = 'html5'; // 'html5' or 'youtube'

    this.currentTrack = null;
    this.queue = [];
    this.queueIndex = -1;
    this.history = [];

    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.85;
    this.repeatMode = REPEAT_MODES.ALL;
    this.isShuffled = false;
    this.playbackRate = 1.0;
    this.playbackAttemptId = 0;

    this.setupAudioListeners(this.audioElement, false);
    this.setupAudioListeners(this.fallbackAudioElement, true);
    this.setupYouTubePlayer();
  }

  getActiveHtml5Element() {
    return this.useFallbackHtml5 ? this.fallbackAudioElement : this.audioElement;
  }

  pauseHtml5() {
    try { this.audioElement.pause(); } catch (e) { }
    try { this.fallbackAudioElement.pause(); } catch (e) { }
  }

  clearYtTimers() {
    if (this.ytWatchdogTimer) {
      clearTimeout(this.ytWatchdogTimer);
      this.ytWatchdogTimer = null;
    }
    if (this.ytApiWaitTimer) {
      clearTimeout(this.ytApiWaitTimer);
      this.ytApiWaitTimer = null;
    }
  }

  setYouTubeHostVisible(visible) {
    const ytHost = document.getElementById('youtube-stream-host');
    if (!ytHost) return;
    ytHost.classList.toggle('visible', !!visible);
  }

  setupAudioListeners(el, isFallbackEl) {
    el.addEventListener('play', () => {
      if (this.activePlayerType !== 'html5') return;
      if (isFallbackEl !== this.useFallbackHtml5) return;
      this.isPlaying = true;
      if (!isFallbackEl) spatialAudio.resume();
      this.emit('state-change', { isPlaying: true });
    });

    el.addEventListener('pause', () => {
      if (this.activePlayerType !== 'html5') return;
      if (isFallbackEl !== this.useFallbackHtml5) return;
      this.isPlaying = false;
      this.emit('state-change', { isPlaying: false });
    });

    el.addEventListener('timeupdate', () => {
      if (this.activePlayerType === 'html5' && isFallbackEl === this.useFallbackHtml5) {
        this.emit('time-update', {
          currentTime: el.currentTime,
          duration: el.duration || 0,
          progress: el.duration ? (el.currentTime / el.duration) * 100 : 0
        });
      }
    });

    el.addEventListener('ended', () => {
      if (this.activePlayerType === 'html5' && isFallbackEl === this.useFallbackHtml5) {
        this.handleTrackEnded();
      }
    });

    el.addEventListener('error', (e) => {
      if (this.activePlayerType !== 'html5' || isFallbackEl !== this.useFallbackHtml5) return;
      const src = el.currentSrc || el.src;
      if (!src) return;

      console.warn('HTML5 audio playback error:', e);

      // If primary CORS-enabled element failed, try non-CORS element once for direct MP3 URLs
      if (!isFallbackEl && this.currentTrack?.streamUrl) {
        this.useFallbackHtml5 = true;
        this.fallbackAudioElement.src = this.currentTrack.streamUrl;
        this.fallbackAudioElement.volume = this.isMuted ? 0 : this.volume;
        this.fallbackAudioElement.playbackRate = this.playbackRate;
        this.fallbackAudioElement.play().catch(() => {
          if (this.currentTrack?.youtubeId) {
            this.playYouTubeTrack(this.currentTrack);
          }
        });
        return;
      }

      if (this.currentTrack && this.currentTrack.youtubeId) {
        this.playYouTubeTrack(this.currentTrack);
      } else if (this.currentTrack) {
        this.fallbackToAudioStream(this.currentTrack, 'Stream error');
      }
    });
  }

  setupYouTubePlayer() {
    const initYT = () => {
      if (this.ytPlayer || !window.YT || !window.YT.Player) return;

      const mount = document.getElementById('yt-player-mount');
      if (mount && !document.getElementById('yt-player-container')) {
        mount.innerHTML = '<div id="yt-player-container"></div>';
      }
      if (!document.getElementById('yt-player-container')) return;

      try {
        this.ytPlayer = new window.YT.Player('yt-player-container', {
          height: '100%',
          width: '100%',
          playerVars: {
            autoplay: 1,
            controls: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin
          },
          events: {
            onReady: () => {
              this.isYtReady = true;
              try {
                this.ytPlayer.setVolume(this.isMuted ? 0 : this.volume * 100);
              } catch (e) { }

              if (this.pendingYtTrack) {
                const pending = this.pendingYtTrack;
                this.pendingYtTrack = null;
                this.playYouTubeTrack(pending);
              }
            },
            onStateChange: (event) => {
              if (this.activePlayerType !== 'youtube') return;
              if (event.data === window.YT.PlayerState.PLAYING) {
                this.clearYtTimers();
                this.isPlaying = true;
                this.emit('state-change', { isPlaying: true });
                this.startYtProgressTimer();
              } else if (event.data === window.YT.PlayerState.BUFFERING) {
                this.clearYtTimers();
              } else if (event.data === window.YT.PlayerState.PAUSED) {
                this.isPlaying = false;
                this.emit('state-change', { isPlaying: false });
              } else if (event.data === window.YT.PlayerState.ENDED) {
                this.clearYtTimers();
                this.handleTrackEnded();
              }
            },
            onError: (event) => {
              if (this.activePlayerType !== 'youtube') return;
              this.clearYtTimers();
              console.warn(`YouTube player error (${event?.data}) for "${this.currentTrack?.title}"`);
              if (this.currentTrack) {
                this.fallbackToAudioStream(this.currentTrack, `YouTube error ${event?.data}`);
              }
            }
          }
        });
      } catch (err) {
        console.warn('YouTube player setup note:', err);
      }
    };

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') {
        try { prevCallback(); } catch (e) { }
      }
      initYT();
    };

    if (window.YT && window.YT.Player) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initYT, { once: true });
      } else {
        initYT();
      }
    } else {
      // Poll briefly in case iframe_api finished before module callback registration
      let checks = 0;
      const poll = setInterval(() => {
        checks++;
        if (window.YT && window.YT.Player) {
          clearInterval(poll);
          initYT();
        } else if (checks > 25) {
          clearInterval(poll);
        }
      }, 200);
    }
  }

  startYtProgressTimer() {
    if (this.ytTimer) clearInterval(this.ytTimer);
    this.ytTimer = setInterval(() => {
      if (this.activePlayerType === 'youtube' && this.ytPlayer && this.isPlaying) {
        try {
          const current = this.ytPlayer.getCurrentTime() || 0;
          const dur = this.ytPlayer.getDuration() || this.currentTrack?.duration || 0;
          this.emit('time-update', {
            currentTime: current,
            duration: dur,
            progress: dur > 0 ? (current / dur) * 100 : 0
          });
        } catch (e) { }
      }
    }, 400);
  }

  // Preload initial track metadata into UI without autoplaying
  preloadTrack(track) {
    if (!track || this.currentTrack) return;
    this.currentTrack = track;
    this.emit('track-change', { track });
  }

  // Load and play track
  async playTrack(track, newQueue = null) {
    if (!track) return;

    const attemptId = ++this.playbackAttemptId;
    this.clearYtTimers();

    if (newQueue) {
      this.setQueue(newQueue, track);
    } else if (!this.queue.some(t => t.id === track.id)) {
      this.queue.push(track);
      this.queueIndex = this.queue.length - 1;
    } else {
      this.queueIndex = this.queue.findIndex(t => t.id === track.id);
    }

    this.currentTrack = track;
    storage.addToHistory(track);
    this.emit('track-change', { track });

    // Initialize Web Audio DSP on user play gesture
    if (!spatialAudio.initialized) {
      spatialAudio.init(this.audioElement);
    }
    spatialAudio.resume();

    // Determine playback route
    if (track.streamUrl) {
      this.playHtml5Track(track);
    } else if (track.youtubeId || track.source === 'youtube') {
      this.playYouTubeTrack(track, attemptId);
    } else if (track._cachedStreamUrl) {
      this.playHtml5Track({
        ...track,
        streamUrl: track._cachedStreamUrl,
        source: track._cachedSource || 'apple'
      });
    } else {
      await this.fallbackToAudioStream(track, '', attemptId);
    }
  }

  playHtml5Track(track) {
    this.activePlayerType = 'html5';
    this.clearYtTimers();
    this.pendingYtTrack = null;
    this.setYouTubeHostVisible(false);

    if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.pauseVideo === 'function') {
      try { this.ytPlayer.pauseVideo(); } catch (e) { }
    }

    this.pauseHtml5();
    this.useFallbackHtml5 = false;

    const el = this.audioElement;
    el.src = track.streamUrl;
    el.volume = this.isMuted ? 0 : this.volume;
    el.playbackRate = this.playbackRate;

    spatialAudio.resume();
    el.play().catch(err => {
      console.warn('Direct stream play error, trying fallback audio element:', err);
      this.useFallbackHtml5 = true;
      this.fallbackAudioElement.src = track.streamUrl;
      this.fallbackAudioElement.volume = this.isMuted ? 0 : this.volume;
      this.fallbackAudioElement.playbackRate = this.playbackRate;
      this.fallbackAudioElement.play().catch(err2 => {
        console.warn('Fallback HTML5 audio play failed:', err2);
      });
    });
  }

  playYouTubeTrack(track, attemptId = this.playbackAttemptId) {
    this.activePlayerType = 'youtube';
    this.pauseHtml5();
    this.setYouTubeHostVisible(true);

    const ytId = track.youtubeId || (track.id && track.id.startsWith('yt-') ? track.id.replace('yt-', '') : null);
    if (!ytId) {
      this.fallbackToAudioStream(track, 'Missing YouTube ID', attemptId);
      return;
    }

    if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.loadVideoById === 'function') {
      this.pendingYtTrack = null;
      try {
        this.ytPlayer.loadVideoById({ videoId: ytId, startSeconds: 0 });
        this.ytPlayer.setVolume(this.isMuted ? 0 : this.volume * 100);
        if (this.playbackRate !== 1.0 && typeof this.ytPlayer.setPlaybackRate === 'function') {
          this.ytPlayer.setPlaybackRate(this.playbackRate);
        }
        this.ytPlayer.playVideo();
      } catch (e) {
        console.warn('YouTube loadVideoById error:', e);
        this.fallbackToAudioStream(track, 'YouTube load error', attemptId);
        return;
      }

      // Watchdog: retry playVideo() if unstarted, without prematurely cutting over to a 30s preview while buffering
      this.ytWatchdogTimer = setTimeout(() => {
        if (attemptId !== this.playbackAttemptId || this.activePlayerType !== 'youtube') return;
        try {
          const state = typeof this.ytPlayer.getPlayerState === 'function' ? this.ytPlayer.getPlayerState() : -1;
          if (state !== window.YT.PlayerState.PLAYING && state !== window.YT.PlayerState.BUFFERING) {
            this.ytPlayer.playVideo();
          }
        } catch (e) {}
      }, 3000);
    } else {
      // YT API still loading — queue track for onReady, and fallback only if YT API itself is blocked/unavailable
      this.pendingYtTrack = track;
      this.ytApiWaitTimer = setTimeout(() => {
        if (attemptId !== this.playbackAttemptId || this.activePlayerType !== 'youtube') return;
        if (!this.isYtReady) {
          this.pendingYtTrack = null;
          this.fallbackToAudioStream(track, 'YouTube player unavailable', attemptId);
        }
      }, 7000);
    }
  }

  async fallbackToAudioStream(track, reason = '', attemptId = this.playbackAttemptId) {
    if (!track || attemptId !== this.playbackAttemptId) return;

    const cachedOrStaticUrl = track._cachedStreamUrl || track.fallbackStreamUrl;
    if (cachedOrStaticUrl) {
      this.playHtml5Track({
        ...track,
        streamUrl: cachedOrStaticUrl,
        source: track._cachedSource || 'apple'
      });
      return;
    }

    const query = track.searchQuery || `${track.title} ${track.artist}`.replace(/\(.*?\)/g, '').trim();

    try {
      let candidates = await musicEngine.searchITunes(query);
      if (!candidates || candidates.length === 0) {
        candidates = await musicEngine.searchAudius(query);
      }

      if (attemptId !== this.playbackAttemptId) return;

      const playable = candidates?.find(c => c.streamUrl);
      if (playable) {
        track._cachedStreamUrl = playable.streamUrl;
        track._cachedSource = playable.source;

        const streamTrack = {
          ...track,
          streamUrl: playable.streamUrl,
          source: playable.source,
          artwork: track.artwork || playable.artwork
        };

        this.currentTrack = streamTrack;
        this.emit('track-change', { track: streamTrack });

        if (reason && typeof window.showToast === 'function') {
          const label = playable.source === 'apple' ? 'Apple Music Preview' : 'Audius Stream';
          window.showToast(`Switched to ${label} for "${track.title}"`);
        }

        this.playHtml5Track(streamTrack);
        return;
      }
    } catch (e) {
      console.warn('Audio stream fallback lookup failed:', e);
    }

    if (attemptId !== this.playbackAttemptId) return;

    this.isPlaying = false;
    this.emit('state-change', { isPlaying: false });
    if (typeof window.showToast === 'function') {
      window.showToast(`Could not stream "${track.title}". Try another track.`);
    }
  }

  togglePlay() {
    if (!this.currentTrack) {
      if (this.queue.length > 0) {
        this.playTrack(this.queue[0]);
      }
      return;
    }

    if (this.activePlayerType === 'html5') {
      const el = this.getActiveHtml5Element();
      if (!el.src) {
        this.playTrack(this.currentTrack);
        return;
      }
      if (this.isPlaying) {
        el.pause();
      } else {
        if (!this.useFallbackHtml5) spatialAudio.resume();
        el.play().catch(err => console.warn('Resume play failed:', err));
      }
    } else if (this.activePlayerType === 'youtube') {
      if (!this.ytPlayer || !this.isYtReady) {
        this.playTrack(this.currentTrack);
        return;
      }
      if (this.isPlaying) {
        this.ytPlayer.pauseVideo();
      } else {
        this.ytPlayer.playVideo();
      }
    }
  }

  seek(percent) {
    if (percent < 0) percent = 0;
    if (percent > 1) percent = 1;

    if (this.activePlayerType === 'html5') {
      const el = this.getActiveHtml5Element();
      if (el.duration) {
        el.currentTime = el.duration * percent;
      }
    } else if (this.activePlayerType === 'youtube' && this.ytPlayer && this.isYtReady) {
      const dur = this.ytPlayer.getDuration() || 0;
      if (dur > 0) {
        this.ytPlayer.seekTo(dur * percent, true);
      }
    }
  }

  seekBy(deltaSeconds) {
    if (this.activePlayerType === 'html5') {
      const el = this.getActiveHtml5Element();
      if (el.duration) {
        this.seek(Math.max(0, el.currentTime + deltaSeconds) / el.duration);
      }
    } else if (this.activePlayerType === 'youtube' && this.ytPlayer && this.isYtReady) {
      const cur = typeof this.ytPlayer.getCurrentTime === 'function' ? this.ytPlayer.getCurrentTime() : 0;
      const dur = typeof this.ytPlayer.getDuration === 'function' ? this.ytPlayer.getDuration() : 0;
      if (dur > 0) {
        this.seek(Math.max(0, cur + deltaSeconds) / dur);
      }
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this.isMuted = this.volume === 0;

    this.audioElement.volume = this.volume;
    this.fallbackAudioElement.volume = this.volume;
    if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.setVolume === 'function') {
      this.ytPlayer.setVolume(this.volume * 100);
    }

    this.emit('volume-change', { volume: this.volume, isMuted: this.isMuted });
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    const targetVol = this.isMuted ? 0 : this.volume;
    this.audioElement.volume = targetVol;
    this.fallbackAudioElement.volume = targetVol;
    if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.setVolume === 'function') {
      this.ytPlayer.setVolume(targetVol * 100);
    }
    this.emit('volume-change', { volume: this.volume, isMuted: this.isMuted });
  }

  next() {
    if (this.queue.length === 0) return;

    const recentKeys = new Set(storage.getHistory().map(t => normalizeTrackKey(t)));

    if (this.isShuffled) {
      const unplayedIndices = [];
      const fallbackIndices = [];
      for (let i = 0; i < this.queue.length; i++) {
        if (i === this.queueIndex) continue;
        const k = normalizeTrackKey(this.queue[i]);
        if (!recentKeys.has(k)) unplayedIndices.push(i);
        else fallbackIndices.push(i);
      }
      const pool = unplayedIndices.length > 0 ? unplayedIndices : fallbackIndices;
      if (pool.length > 0) {
        const nextIdx = pool[Math.floor(Math.random() * pool.length)];
        this.queueIndex = nextIdx;
        this.playTrack(this.queue[nextIdx]);
        return;
      }
    }

    if (this.queueIndex < this.queue.length - 1) {
      this.queueIndex++;
      this.playTrack(this.queue[this.queueIndex]);
      return;
    }

    // Queue ended: suggest fresh unplayed tracks (never repeat recently played songs)
    const fresh = getFreshSuggestions({
      count: 6,
      excludeTracks: [...this.queue, ...(this.currentTrack ? [this.currentTrack] : [])],
      recentHistory: storage.getHistory()
    });

    if (fresh.length > 0) {
      this.queue.push(...fresh);
      this.queueIndex++;
      this.emit('queue-change', { queue: this.queue, index: this.queueIndex });
      this.playTrack(this.queue[this.queueIndex]);
    } else if (this.repeatMode === REPEAT_MODES.ALL) {
      this.queueIndex = 0;
      this.playTrack(this.queue[0]);
    }
  }

  prev() {
    if (this.queue.length === 0) return;

    const current = this.activePlayerType === 'html5'
      ? this.getActiveHtml5Element().currentTime
      : (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.getCurrentTime === 'function' ? this.ytPlayer.getCurrentTime() : 0);

    if (current > 3) {
      this.seek(0);
      return;
    }

    if (this.queueIndex > 0) {
      this.queueIndex--;
      this.playTrack(this.queue[this.queueIndex]);
    } else if (this.repeatMode === REPEAT_MODES.ALL) {
      this.queueIndex = this.queue.length - 1;
      this.playTrack(this.queue[this.queueIndex]);
    }
  }

  handleTrackEnded() {
    if (this.repeatMode === REPEAT_MODES.ONE) {
      this.seek(0);
      if (this.activePlayerType === 'html5') {
        this.getActiveHtml5Element().play();
      } else if (this.ytPlayer && this.isYtReady) {
        this.ytPlayer.playVideo();
      }
    } else {
      this.next();
    }
  }

  toggleRepeat() {
    if (this.repeatMode === REPEAT_MODES.NONE) this.repeatMode = REPEAT_MODES.ALL;
    else if (this.repeatMode === REPEAT_MODES.ALL) this.repeatMode = REPEAT_MODES.ONE;
    else this.repeatMode = REPEAT_MODES.NONE;

    this.emit('repeat-change', { mode: this.repeatMode });
    return this.repeatMode;
  }

  toggleShuffle() {
    this.isShuffled = !this.isShuffled;
    this.emit('shuffle-change', { isShuffled: this.isShuffled });
    return this.isShuffled;
  }

  setPlaybackRate(rate) {
    this.playbackRate = rate;
    this.audioElement.playbackRate = rate;
    this.fallbackAudioElement.playbackRate = rate;
    if (this.ytPlayer && this.isYtReady && typeof this.ytPlayer.setPlaybackRate === 'function') {
      this.ytPlayer.setPlaybackRate(rate);
    }
    this.emit('rate-change', { rate });
  }

  setQueue(tracks, startTrack = null) {
    const seenIds = new Set();
    const seenKeys = new Set();
    const unique = [];

    for (const t of tracks) {
      if (!t) continue;
      const k = normalizeTrackKey(t);
      if (seenIds.has(t.id) || (k && seenKeys.has(k))) continue;
      seenIds.add(t.id);
      if (k) seenKeys.add(k);
      unique.push(t);
    }

    this.queue = unique;
    if (startTrack) {
      this.queueIndex = this.queue.findIndex(
        t => t.id === startTrack.id || normalizeTrackKey(t) === normalizeTrackKey(startTrack)
      );
      if (this.queueIndex === -1) this.queueIndex = 0;
    } else {
      this.queueIndex = 0;
    }
    this.emit('queue-change', { queue: this.queue, index: this.queueIndex });
  }

  addToQueue(track) {
    if (!track) return;
    const key = normalizeTrackKey(track);
    const exists = this.queue.some(
      t => t.id === track.id || (key && normalizeTrackKey(t) === key)
    );
    if (exists) return;
    this.queue.push(track);
    this.emit('queue-change', { queue: this.queue, index: this.queueIndex });
  }

  removeFromQueue(index) {
    if (index >= 0 && index < this.queue.length) {
      this.queue.splice(index, 1);
      if (index < this.queueIndex) this.queueIndex--;
      this.emit('queue-change', { queue: this.queue, index: this.queueIndex });
    }
  }

  clearQueue() {
    this.queue = this.currentTrack ? [this.currentTrack] : [];
    this.queueIndex = 0;
    this.emit('queue-change', { queue: this.queue, index: 0 });
  }

  // Event Dispatcher
  emit(eventName, detail) {
    window.dispatchEvent(new CustomEvent(`aura:audio-${eventName}`, { detail }));
  }
}

export const audioEngine = new AudioEngine();
