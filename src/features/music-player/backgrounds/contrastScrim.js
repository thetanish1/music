import { hexToRgb, getContrastRatio } from '../services/colorExtractor.js';

const WHITE = { r: 255, g: 255, b: 255 };

/**
 * Computes darkened scrim opacity, gradient backdrop, blur strength, and WCAG AA contrast ratio
 * for rendering readable white foreground text/controls over any background photo.
 */
export function calculateContrastPresentation(photo, options = {}) {
  const {
    isPlaying = true,
    isLyricsActive = false,
    userBlur = 0,
    intensity = 85
  } = options;

  const brightness = photo?.brightness ?? 0.45;
  const busyness = photo?.busyness ?? 0.35;
  const palette = Array.isArray(photo?.palette) && photo.palette.length > 0
    ? photo.palette
    : [photo?.dominantColor || '#26262a'];

  // Find brightest palette swatch so contrast guarantee holds even over highlights
  let brightestRgb = hexToRgb(palette[0]);
  let maxLum = -1;
  for (const hex of palette) {
    const rgb = hexToRgb(hex);
    const l = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
    if (l > maxLum) {
      maxLum = l;
      brightestRgb = rgb;
    }
  }

  const targetContrast = isLyricsActive ? 6.2 : 4.7; // Exceeds WCAG AA (4.5:1)
  let scrimAlpha = 0.28 + brightness * 0.32 + busyness * 0.18;
  if (!isPlaying) scrimAlpha += 0.12;
  if (isLyricsActive) scrimAlpha += 0.16;
  scrimAlpha = Math.max(0.26, Math.min(0.84, scrimAlpha));

  // Verify contrast mathematically; raise scrimAlpha until WCAG AA passes against brightest sample
  const blendOverBlack = (rgb, alpha) => ({
    r: rgb.r * (1 - alpha),
    g: rgb.g * (1 - alpha),
    b: rgb.b * (1 - alpha)
  });

  while (getContrastRatio(blendOverBlack(brightestRgb, scrimAlpha), WHITE) < targetContrast && scrimAlpha < 0.9) {
    scrimAlpha = Number((scrimAlpha + 0.04).toFixed(3));
  }

  const effectiveBg = blendOverBlack(brightestRgb, scrimAlpha);
  const verifiedContrast = Number(getContrastRatio(effectiveBg, WHITE).toFixed(2));

  // Blur scales with busyness + user preference + lyrics legibility
  const autoBlur = Math.round(busyness * 14) + (isLyricsActive ? 8 : 0);
  const blurPx = Math.max(0, Math.min(32, autoBlur + (Number(userBlur) || 0)));

  // Accent tint: pick a saturated swatch and ensure comfortable luminance on dark scrim
  let accentHex = photo?.dominantColor || '#fa243c';
  for (const hex of palette) {
    const rgb = hexToRgb(hex);
    const maxC = Math.max(rgb.r, rgb.g, rgb.b);
    const minC = Math.min(rgb.r, rgb.g, rgb.b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    if (sat > 0.35 && getContrastRatio(rgb, { r: 24, g: 24, b: 28 }) >= 3.2) {
      accentHex = hex;
      break;
    }
  }
  // Ensure accent stays vibrant/readable if photo palette is very dark
  const accRgb = hexToRgb(accentHex);
  if (getContrastRatio(accRgb, { r: 20, g: 20, b: 24 }) < 3.0) {
    accentHex = '#fa2d48';
  }

  const imageOpacity = Math.max(0.05, Math.min(1, (Number(intensity) || 85) / 100));

  return {
    scrimAlpha: Number(scrimAlpha.toFixed(3)),
    scrimGradient: `linear-gradient(180deg, rgba(10,12,18,${(scrimAlpha * 0.72).toFixed(2)}) 0%, rgba(10,12,18,${scrimAlpha.toFixed(2)}) 55%, rgba(8,10,14,${Math.min(0.92, scrimAlpha + 0.14).toFixed(2)}) 100%)`,
    blurPx,
    imageOpacity,
    accentHex,
    verifiedContrast
  };
}
