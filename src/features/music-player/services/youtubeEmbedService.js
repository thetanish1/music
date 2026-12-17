class YouTubeEmbedService {
  constructor() {
    this.player = null;
    this.apiReady = false;
    this.currentVideoId = null;
    this.pollTimer = null;
    this.callbacks = {};
    this.boundVisHandler = null;
  }

  ensureApiLoaded() {
    if (window.YT && window.YT.Player) {
      this.apiReady = true;
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-yt-iframe-api="1"]');
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') prevReady();
        this.apiReady = true;
        resolve();
      };
      if (!existing) {
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.dataset.ytIframeApi = '1';
        s.onerror = () => reject(new Error('Could not load YouTube IFrame API'));
        document.head.appendChild(s);
      }
    });
  }

  ensureHostVisible() {
    let dock = document.getElementById('mp-yt-visible-dock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'mp-yt-visible-dock';
      dock.className = 'mp-yt-visible-dock';
      dock.innerHTML = `
        <div class="mp-yt-dock-header">
          <span>YouTube Official Player</span>
          <button type="button" id="mp-yt-dock-close" aria-label="Close YouTube Player">&times;</button>
        </div>
        <div id="mp-yt-player-frame" style="width:320px;height:200px;min-width:200px;min-height:200px;"></div>
      `;
      const shell = document.getElementById('mp-apple-shell') || document.body;
      shell.appendChild(dock);

      dock.querySelector('#mp-yt-dock-close')?.addEventListener('click', () => {
        this.pause();
        this.hideDock();
        this.callbacks.onClose?.();
      });
    }
    dock.classList.remove('hidden');

    if (!this.boundVisHandler) {
      // YouTube ToS: no background audio-only playback when tab is hidden
      this.boundVisHandler = () => {
        if (document.hidden && this.player && typeof this.player.pauseVideo === 'function') {
          this.player.pauseVideo();
        }
      };
      document.addEventListener('visibilitychange', this.boundVisHandler);
    }
    return dock;
  }

  hideDock() {
    const dock = document.getElementById('mp-yt-visible-dock');
    if (dock) dock.classList.add('hidden');
    clearInterval(this.pollTimer);
  }

  async loadAndPlay(videoId, callbacks = {}) {
    this.callbacks = callbacks;
    this.currentVideoId = videoId;
    this.ensureHostVisible();
    await this.ensureApiLoaded();

    if (this.player && typeof this.player.loadVideoById === 'function') {
      this.player.loadVideoById(videoId);
      this.startProgressPoll();
      return;
    }

    await new Promise((resolve) => {
      this.player = new window.YT.Player('mp-yt-player-frame', {
        width: '320',
        height: '200',
        videoId,
        playerVars: { autoplay: 1, modestbranding: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: (e) => {
            e.target.playVideo();
            this.startProgressPoll();
            resolve();
          },
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.PLAYING) {
              this.callbacks.onPlayState?.(true);
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              this.callbacks.onPlayState?.(false);
            } else if (e.data === window.YT.PlayerState.ENDED) {
              this.callbacks.onEnded?.();
            }
          },
          onError: () => {
            this.callbacks.onError?.('YouTube video could not be played in embed.');
          }
        }
      });
    });
  }

  startProgressPoll() {
    clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (!this.player || typeof this.player.getCurrentTime !== 'function') return;
      const cur = Number(this.player.getCurrentTime() || 0);
      const dur = Number(this.player.getDuration() || 0);
      this.callbacks.onTime?.(cur, dur);
    }, 500);
  }

  play() {
    this.player?.playVideo?.();
  }

  pause() {
    this.player?.pauseVideo?.();
  }

  seekTo(sec) {
    this.player?.seekTo?.(sec, true);
  }

  setVolume(vol01) {
    this.player?.setVolume?.(Math.round(vol01 * 100));
  }
}

export const youtubeEmbedService = new YouTubeEmbedService();
