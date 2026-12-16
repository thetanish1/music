import { playerStore } from '../store/playerStore.js';
import { mpAudioEngine } from '../services/audioEngine.js';

export function initMediaSession() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return () => {};
  }

  const syncMetadata = () => {
    const track = playerStore.state.currentTrack;
    if (!track) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork: track.artwork ? [{ src: track.artwork, sizes: '600x600', type: 'image/svg+xml' }] : []
      });
    } catch {
      // Ignore MediaMetadata failure in restricted environments
    }
  };

  const syncPosition = () => {
    const { duration, currentTime, playbackRate } = playerStore.state;
    if (typeof navigator.mediaSession.setPositionState === 'function' && duration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: playbackRate || 1,
          position: Math.min(duration, Math.max(0, currentTime || 0))
        });
      } catch {
        // Ignore invalid bounds
      }
    }
  };

  const actions = [
    ['play', () => mpAudioEngine.play()],
    ['pause', () => mpAudioEngine.pause()],
    ['previoustrack', () => playerStore.prev()],
    ['nexttrack', () => playerStore.next()],
    ['seekbackward', (d) => playerStore.seekBy(-(d?.seekOffset || 10))],
    ['seekforward', (d) => playerStore.seekBy(d?.seekOffset || 10)],
    ['seekto', (d) => { if (typeof d?.seekTime === 'number') playerStore.seekToSeconds(d.seekTime); }]
  ];

  actions.forEach(([action, handler]) => {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
  });

  const unsub = playerStore.subscribe((_, keys) => {
    if (keys.includes('track') || keys.includes('init')) syncMetadata();
    if (keys.includes('playback-state')) {
      try {
        navigator.mediaSession.playbackState = playerStore.state.isPlaying ? 'playing' : 'paused';
      } catch {}
    }
    if (keys.includes('time') || keys.includes('track')) syncPosition();
  });

  syncMetadata();
  return () => {
    unsub();
    actions.forEach(([action]) => {
      try { navigator.mediaSession.setActionHandler(action, null); } catch {}
    });
  };
}
