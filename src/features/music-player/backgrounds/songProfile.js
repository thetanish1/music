import { resolveThemeRule } from './themeRules.js';
import { extractPaletteFromArtwork } from '../services/colorExtractor.js';

const DB_NAME = 'mp_backgrounds_db_v1';
const STORE_NAME = 'cover_colors';
const memoryCache = new Map();

function openColorDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readCachedColor(key) {
  if (memoryCache.has(key)) return memoryCache.get(key);
  const db = await openColorDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        if (req.result) memoryCache.set(key, req.result);
        resolve(req.result || null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeCachedColor(key, value) {
  memoryCache.set(key, value);
  const db = await openColorDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
  } catch {
    // Ignore IDB write restrictions in private sessions
  }
}

/**
 * Extracts dominant cover-art colour in browser via canvas + caches in IndexedDB.
 * @param {import('../types/music.js').Track} track
 * @returns {Promise<string>}
 */
export async function getTrackCoverColor(track) {
  if (!track) return '#fa243c';
  const cacheKey = track.id || track.artwork || track.title;
  const cached = await readCachedColor(cacheKey);
  if (cached) return cached;

  const palette = await extractPaletteFromArtwork(track.artwork, track.accentColor || '#fa243c');
  const chosen = palette?.primary || track.accentColor || '#fa243c';
  await writeCachedColor(cacheKey, chosen);
  return chosen;
}

/**
 * Builds a synchronous theme profile for a track (energy, mood, warmth, brightness, coverColor).
 * @param {import('../types/music.js').Track} track
 * @param {string|null} overrideCoverColor
 */
export function buildSongThemeProfile(track, overrideCoverColor = null) {
  const { key: ruleKey, rule } = resolveThemeRule(track);

  let energy = rule.targetEnergy;
  if (Number.isFinite(Number(track?.bpm)) && Number(track.bpm) > 0) {
    energy = Math.max(0.1, Math.min(1, (Number(track.bpm) - 55) / 105));
  }

  return {
    trackId: track?.id || 'unknown',
    ruleKey,
    preferredTags: rule.preferredTags,
    preferredTime: rule.preferredTime,
    preferredWarmth: rule.preferredWarmth,
    targetBrightness: rule.targetBrightness,
    energy: Number(energy.toFixed(2)),
    isEnergetic: energy >= 0.6,
    mood: track?.mood || ruleKey,
    dominantColor: overrideCoverColor || memoryCache.get(track?.id) || track?.accentColor || '#fa243c'
  };
}
