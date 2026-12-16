// 3D Canvas Spatial Stage Visualizer Engine
import { spatialAudio } from '../audio/spatialAudio.js';

export const VISUALIZER_MODES = {
  ORB: 'orb',
  WAVES: 'waves',
  SPECTRUM: 'spectrum',
  VORTEX: 'vortex'
};

class Visualizer3D {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.mode = VISUALIZER_MODES.ORB;
    this.animId = null;
    this.isRunning = false;

    // 3D Particle stars
    this.stars = [];
    this.rotationAngle = 0;
  }

  init(canvasElement) {
    if (!canvasElement) return;
    this.canvas = canvasElement;
    this.ctx = this.canvas.getContext('2d');
    this.resize();

    // Create 300 3D stars for vortex/cosmic mode
    this.stars = Array.from({ length: 300 }, () => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1600,
      z: Math.random() * 1000 + 50,
      size: Math.random() * 2 + 1,
      color: Math.random() > 0.5 ? '#38bdf8' : '#c084fc'
    }));

    window.addEventListener('resize', () => this.resize());
    this.start();
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.width = this.canvas.width = rect.width || window.innerWidth;
    this.height = this.canvas.height = rect.height || 600;
  }

  setMode(mode) {
    this.mode = mode;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.render();
  }

  stop() {
    this.isRunning = false;
    if (this.animId) cancelAnimationFrame(this.animId);
  }

  render() {
    if (!this.isRunning) return;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w / 2;
    const cy = h / 2;

    const freqData = spatialAudio.getFrequencyData();
    const waveData = spatialAudio.getWaveformData();
    const bass = spatialAudio.getBassEnergy();

    ctx.clearRect(0, 0, w, h);

    switch (this.mode) {
      case VISUALIZER_MODES.ORB:
        this.renderSpatialOrb(ctx, cx, cy, freqData, bass);
        break;
      case VISUALIZER_MODES.WAVES:
        this.renderNeonWaves(ctx, w, h, cx, cy, waveData, freqData);
        break;
      case VISUALIZER_MODES.SPECTRUM:
        this.renderCyberSpectrum(ctx, w, h, cx, cy, freqData);
        break;
      case VISUALIZER_MODES.VORTEX:
        this.renderCosmicVortex(ctx, cx, cy, bass);
        break;
    }

    this.rotationAngle += 0.01 + bass * 0.02;
    this.animId = requestAnimationFrame(() => this.render());
  }

  // 1. Spatial Orb: 3D harmonic sphere with reactive frequency needles & inner nebula
  renderSpatialOrb(ctx, cx, cy, freq, bass) {
    const baseRadius = 110 + bass * 40;
    const numPoints = 80;

    // Glowing core
    const coreGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseRadius * 1.5);
    coreGrad.addColorStop(0, 'rgba(139, 92, 246, 0.85)');
    coreGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.4)');
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Harmonic displacement circle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.rotationAngle);

    ctx.beginPath();
    for (let i = 0; i < numPoints; i++) {
      const angle = (i / numPoints) * Math.PI * 2;
      const freqIdx = Math.floor((i / numPoints) * (freq.length / 2));
      const val = (freq[freqIdx] || 0) / 255;
      const r = baseRadius + val * 65;

      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 18;
    ctx.stroke();

    // Outer reactive particles
    for (let i = 0; i < numPoints; i += 2) {
      const angle = (i / numPoints) * Math.PI * 2;
      const freqIdx = Math.floor((i / numPoints) * (freq.length / 2));
      const val = (freq[freqIdx] || 0) / 255;
      const r = baseRadius + val * 95;

      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;

      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + val * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 2. Neon Waves: Flowing ribbons across spatial horizon
  renderNeonWaves(ctx, w, h, cx, cy, wave, freq) {
    const numLines = 5;
    for (let j = 0; j < numLines; j++) {
      ctx.beginPath();
      const offset = (j - 2) * 25;
      const yBase = cy + offset;

      for (let i = 0; i < w; i += 6) {
        const waveIdx = Math.floor((i / w) * wave.length);
        const val = ((wave[waveIdx] || 128) - 128) / 128;
        const freqVal = (freq[waveIdx % freq.length] || 0) / 255;
        const y = yBase + (val * 90) + Math.sin(this.rotationAngle * 2 + i * 0.02 + j) * (20 + freqVal * 30);

        if (i === 0) ctx.moveTo(i, y);
        else ctx.lineTo(i, y);
      }

      ctx.strokeStyle = j % 2 === 0 ? 'rgba(56, 189, 248, 0.7)' : 'rgba(168, 85, 247, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.stroke();
    }
  }

  // 3. Cyber Spectrum: Mirrored spatial frequency columns
  renderCyberSpectrum(ctx, w, h, cx, cy, freq) {
    const barCount = 48;
    const barWidth = Math.max(4, (w * 0.7) / barCount - 6);
    const startX = cx - ((barCount * (barWidth + 6)) / 2);

    for (let i = 0; i < barCount; i++) {
      const idx = Math.floor((i / barCount) * (freq.length / 1.5));
      const val = (freq[idx] || 0) / 255;
      const barHeight = Math.max(6, val * (h * 0.45));

      const x = startX + i * (barWidth + 6);
      const y = cy - (barHeight / 2);

      const grad = ctx.createLinearGradient(x, y, x, y + barHeight);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.5, '#8b5cf6');
      grad.addColorStop(1, '#ec4899');

      ctx.fillStyle = grad;
      ctx.shadowColor = '#8b5cf6';
      ctx.shadowBlur = 10;

      // Rounded bar
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 6);
      ctx.fill();

      // Top floating cap
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x, y - 6, barWidth, 3, 2);
      ctx.fill();
    }
  }

  // 4. Cosmic Vortex: 3D Warp Starfield
  renderCosmicVortex(ctx, cx, cy, bass) {
    const speed = 4 + bass * 18;

    this.stars.forEach(star => {
      star.z -= speed;
      if (star.z <= 0) {
        star.z = 1000;
        star.x = (Math.random() - 0.5) * 1600;
        star.y = (Math.random() - 0.5) * 1600;
      }

      const k = 400 / star.z;
      const px = cx + star.x * k;
      const py = cy + star.y * k;

      if (px >= 0 && px <= this.width && py >= 0 && py <= this.height) {
        const size = Math.max(1, (1 - star.z / 1000) * 4);
        const alpha = Math.min(1, (1 - star.z / 1000) * 1.5);

        ctx.fillStyle = star.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      }
    });
  }
}

export const visualizer3D = new Visualizer3D();
