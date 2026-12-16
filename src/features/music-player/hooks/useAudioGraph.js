import { mpAudioEngine } from '../services/audioEngine.js';
import { playerStore } from '../store/playerStore.js';

/**
 * Drives a responsive canvas waveform/bar visualiser from AnalyserNode.
 * Automatically pauses when the browser tab becomes hidden or when reduced motion is active.
 */
export function attachAudioVisualiser(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  const bins = new Uint8Array(64);
  let rafId = null;
  let running = true;

  const drawFrame = () => {
    if (!running) return;
    rafId = requestAnimationFrame(drawFrame);

    if (document.hidden || !playerStore.state.settings.visualizerEnabled) {
      return;
    }

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const hasLive = mpAudioEngine.getFrequencyData(bins);
    const barCount = 32;
    const gap = 4;
    const barWidth = Math.max(2, (w - (barCount - 1) * gap) / barCount);
    const accent = playerStore.state.palette?.primary || '#fa243c';

    ctx.fillStyle = accent;
    for (let i = 0; i < barCount; i++) {
      let val = hasLive ? bins[i] / 255 : 0;
      if (!hasLive && playerStore.state.isPlaying) {
        // Gentle fallback meter if browser restricts analyser on muted/headless output
        val = 0.25 + 0.35 * Math.abs(Math.sin(performance.now() * 0.004 + i * 0.4));
      } else if (!playerStore.state.isPlaying) {
        val = 0.08;
      }
      const barH = Math.max(4, val * (h - 6));
      const x = i * (barWidth + gap);
      const y = h - barH;
      ctx.globalAlpha = 0.4 + val * 0.55;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, barH, 3);
      } else {
        ctx.rect(x, y, barWidth, barH);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  drawFrame();

  const onVisChange = () => {
    if (!document.hidden && running && !rafId) {
      drawFrame();
    }
  };
  document.addEventListener('visibilitychange', onVisChange);

  return () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    document.removeEventListener('visibilitychange', onVisChange);
  };
}
