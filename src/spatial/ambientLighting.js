// Spatial Ambient Lighting Engine: Organic fluid orbs that pulse and adapt to track colors & bass beats
import { spatialAudio } from '../audio/spatialAudio.js';

class AmbientLightingEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.orbs = [];
    this.activeColors = [
      { r: 139, g: 92, b: 246 },  // Purple
      { r: 6, g: 182, b: 212 },   // Cyan
      { r: 236, g: 72, b: 153 }   // Pink
    ];
    this.targetColors = [...this.activeColors];
    this.animId = null;
    this.isRunning = false;
  }

  init(canvasId = 'ambient-canvas') {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Create 4 floating spatial orbs
    this.orbs = [
      { x: 0.25, y: 0.3, radius: 260, vx: 0.0004, vy: 0.0003, colorIdx: 0, phase: 0 },
      { x: 0.75, y: 0.4, radius: 320, vx: -0.0003, vy: 0.0004, colorIdx: 1, phase: 2 },
      { x: 0.5, y: 0.75, radius: 280, vx: 0.0005, vy: -0.0003, colorIdx: 2, phase: 4 },
      { x: 0.8, y: 0.85, radius: 240, vx: -0.0004, vy: -0.0004, colorIdx: 0, phase: 1 }
    ];

    this.start();

    // Listen to theme changes
    window.addEventListener('aura:theme-changed', (e) => {
      this.handleThemeColors(e.detail.theme);
    });

    // Listen to track changes
    window.addEventListener('aura:audio-track-change', (e) => {
      if (e.detail?.track?.accentColor) {
        this.setCustomAccent(e.detail.track.accentColor);
      }
    });
  }

  resize() {
    if (!this.canvas) return;
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
  }

  setCustomAccent(hexColor) {
    const rgb = this.hexToRgb(hexColor);
    if (rgb) {
      this.targetColors[0] = rgb;
      this.targetColors[1] = {
        r: Math.min(255, rgb.r + 30),
        g: Math.max(0, rgb.g - 40),
        b: Math.min(255, rgb.b + 50)
      };
    }
  }

  handleThemeColors(themeName) {
    switch (themeName) {
      case 'theme-cyberpunk':
        this.targetColors = [
          { r: 236, g: 72, b: 153 },
          { r: 6, g: 182, b: 212 },
          { r: 234, g: 179, b: 8 }
        ];
        break;
      case 'theme-zen':
        this.targetColors = [
          { r: 16, g: 185, b: 129 },
          { r: 6, g: 182, b: 212 },
          { r: 52, g: 211, b: 153 }
        ];
        break;
      case 'theme-sunset':
        this.targetColors = [
          { r: 249, g: 115, b: 22 },
          { r: 236, g: 72, b: 153 },
          { r: 139, g: 92, b: 246 }
        ];
        break;
      case 'theme-nebula':
      default:
        this.targetColors = [
          { r: 139, g: 92, b: 246 },
          { r: 6, g: 182, b: 212 },
          { r: 236, g: 72, b: 153 }
        ];
        break;
    }
  }

  hexToRgb(hex) {
    const res = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return res ? {
      r: parseInt(res[1], 16),
      g: parseInt(res[2], 16),
      b: parseInt(res[3], 16)
    } : null;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.render();
  }

  render() {
    if (!this.isRunning) return;

    // Smooth color interpolation
    for (let i = 0; i < 3; i++) {
      this.activeColors[i].r += (this.targetColors[i].r - this.activeColors[i].r) * 0.04;
      this.activeColors[i].g += (this.targetColors[i].g - this.activeColors[i].g) * 0.04;
      this.activeColors[i].b += (this.targetColors[i].b - this.activeColors[i].b) * 0.04;
    }

    // Audio reactive bass factor
    const bass = spatialAudio.getBassEnergy();
    const bassScale = 1.0 + (bass * 0.65);

    this.ctx.clearRect(0, 0, this.width, this.height);

    // Render spatial orbs
    this.orbs.forEach(orb => {
      orb.phase += 0.015;
      orb.x += orb.vx + Math.sin(orb.phase) * 0.0003;
      orb.y += orb.vy + Math.cos(orb.phase) * 0.0003;

      if (orb.x < 0.1 || orb.x > 0.9) orb.vx *= -1;
      if (orb.y < 0.1 || orb.y > 0.9) orb.vy *= -1;

      const px = orb.x * this.width;
      const py = orb.y * this.height;
      const currentRadius = orb.radius * bassScale;

      const c = this.activeColors[orb.colorIdx];
      const grad = this.ctx.createRadialGradient(px, py, 10, px, py, currentRadius);
      grad.addColorStop(0, `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, 0.45)`);
      grad.addColorStop(0.5, `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, 0.15)`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(px, py, currentRadius, 0, Math.PI * 2);
      this.ctx.fill();
    });

    this.animId = requestAnimationFrame(() => this.render());
  }

  stop() {
    this.isRunning = false;
    if (this.animId) cancelAnimationFrame(this.animId);
  }
}

export const ambientLighting = new AmbientLightingEngine();
