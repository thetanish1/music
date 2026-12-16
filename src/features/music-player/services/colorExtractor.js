/**
 * Extracts dominant accent colors from album artwork and guarantees WCAG AA text contrast.
 */

function srgbToLinear(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(r, g, b) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function getContrastRatio(rgb1, rgb2) {
  const l1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b);
  const l2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function hexToRgb(hex) {
  const clean = String(hex || '#fa243c').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255
  };
}

function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

/**
 * Ensures dark gradient backdrop stays dark enough for white foreground text (>= 4.5:1 WCAG AA).
 */
export function ensureDarkBackdropColor(rgb) {
  const white = { r: 255, g: 255, b: 255 };
  let adjusted = { ...rgb };
  for (let i = 0; i < 8; i++) {
    if (getContrastRatio(adjusted, white) >= 7.0) break;
    adjusted = {
      r: adjusted.r * 0.72,
      g: adjusted.g * 0.72,
      b: adjusted.b * 0.72
    };
  }
  return rgbToHex(adjusted);
}

const colorCache = new Map();

/**
 * @param {string} artworkUrl
 * @param {string} fallbackHex
 * @returns {Promise<{ primary: string, bgStart: string, bgEnd: string }>}
 */
export async function extractPaletteFromArtwork(artworkUrl, fallbackHex = '#fa243c') {
  const key = `${artworkUrl}::${fallbackHex}`;
  if (colorCache.has(key)) return colorCache.get(key);

  const fallbackRgb = hexToRgb(fallbackHex);
  const defaultPalette = {
    primary: fallbackHex,
    bgStart: ensureDarkBackdropColor(fallbackRgb),
    bgEnd: ensureDarkBackdropColor({ r: fallbackRgb.r * 0.45, g: fallbackRgb.g * 0.45, b: fallbackRgb.b * 0.65 })
  };

  if (typeof document === 'undefined' || !artworkUrl) {
    colorCache.set(key, defaultPalette);
    return defaultPalette;
  }

  try {
    const palette = await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(defaultPalette), 1500);

      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 24;
          canvas.height = 24;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let rSum = 0, gSum = 0, bSum = 0, count = 0;
          let rSec = 0, gSec = 0, bSec = 0, secCount = 0;

          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 128) continue;
            const r = data[i], g = data[i + 1], b = data[i + 2];
            if (i < data.length / 2) {
              rSum += r; gSum += g; bSum += b; count++;
            } else {
              rSec += r; gSec += g; bSec += b; secCount++;
            }
          }

          if (count === 0) return resolve(defaultPalette);
          const c1 = { r: rSum / count, g: gSum / count, b: bSum / count };
          const c2 = secCount > 0 ? { r: rSec / secCount, g: gSec / secCount, b: bSec / secCount } : c1;
          resolve({
            primary: fallbackHex,
            bgStart: ensureDarkBackdropColor(c1),
            bgEnd: ensureDarkBackdropColor(c2)
          });
        } catch {
          resolve(defaultPalette);
        }
      };

      img.onerror = () => {
        clearTimeout(timer);
        resolve(defaultPalette);
      };

      img.src = artworkUrl;
    });

    colorCache.set(key, palette);
    return palette;
  } catch {
    colorCache.set(key, defaultPalette);
    return defaultPalette;
  }
}
