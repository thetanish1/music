import { buildSongThemeProfile } from './songProfile.js';
import { hexToRgb } from '../services/colorExtractor.js';

/**
 * Deterministic seeded PRNG (Mulberry32).
 * @param {number} seed
 */
export function createSeededRng(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgbDistanceNorm(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const dist = Math.sqrt(
    Math.pow(a.r - b.r, 2) +
    Math.pow(a.g - b.g, 2) +
    Math.pow(a.b - b.b, 2)
  );
  return Math.min(1, dist / 441.67);
}

/**
 * Scores a single (song profile, photo) compatibility in [0..100] with transparent reason breakdown.
 */
export function scoreSongPhotoPair(profile, photo) {
  const reasons = [];
  let score = 0;

  const photoTags = new Set([
    ...(Array.isArray(photo.tags) ? photo.tags : []),
    ...(Array.isArray(photo.genreHints) ? photo.genreHints : []),
    photo.mood,
    photo.timeOfDay
  ].filter(Boolean).map(t => String(t).toLowerCase()));

  // 1. Tag overlap with themeRules (up to 45 pts)
  let tagMatches = 0;
  for (const tag of profile.preferredTags || []) {
    if (photoTags.has(tag.toLowerCase())) tagMatches++;
  }
  if (photoTags.has(String(profile.ruleKey || '').toLowerCase())) {
    tagMatches += 1.5;
  }
  const tagScore = Math.min(45, tagMatches * 11);
  score += tagScore;
  if (tagMatches > 0) reasons.push(`tag match (${tagMatches})`);

  // 2. Time-of-day match (up to 15 pts)
  if ((profile.preferredTime || []).includes(photo.timeOfDay)) {
    score += 15;
    reasons.push(`time:${photo.timeOfDay}`);
  }

  // 3. Cover-art palette closeness (up to 20 pts)
  const photoPalette = Array.isArray(photo.palette) && photo.palette.length > 0
    ? photo.palette
    : [photo.dominantColor || '#444444'];
  let bestDist = 1;
  for (const hex of photoPalette) {
    const d = rgbDistanceNorm(profile.dominantColor, hex);
    if (d < bestDist) bestDist = d;
  }
  const colorScore = Math.round((1 - bestDist) * 20);
  score += colorScore;
  if (colorScore >= 12) reasons.push('cover colour harmony');

  // 4. Brightness & warmth & energy compatibility (up to 20 pts)
  const brightDiff = Math.abs((photo.brightness ?? 0.5) - (profile.targetBrightness ?? 0.5));
  const brightScore = Math.max(0, Math.round((1 - brightDiff * 1.6) * 10));
  score += brightScore;

  if (profile.preferredWarmth && photo.warmth === profile.preferredWarmth) {
    score += 5;
    reasons.push(`warmth:${photo.warmth}`);
  }

  const photoEnergy = ((photo.contrast ?? 0.4) * 0.55) + ((photo.busyness ?? 0.3) * 0.45);
  const energyScore = Math.max(0, Math.round((1 - Math.abs(photoEnergy - (profile.energy ?? 0.5))) * 5));
  score += energyScore;

  return {
    score: Math.max(0, Math.min(100, score)),
    reasons
  };
}

/**
 * Pure deterministic assignment engine ("one photo per song, shuffled, matching"):
 * - Honours manual lockedPairings first
 * - Avoids adjacent duplicate photos in track order whenever >= 2 eligible photos exist
 * - Uses every photo before repeating (round-robin least-recently-used)
 * - Leaves excess photos unused when photos.length > tracks.length
 * - Scales smoothly to 1000+ photos by scanning eligible pools efficiently
 *
 * @param {import('../types/music.js').Track[]} tracks
 * @param {Object[]} photos
 * @param {number} [seed=1]
 * @param {Object} [options]
 */
export function assignBackgrounds(tracks = [], photos = [], seed = 1, options = {}) {
  const {
    lockedPairings = {},
    pureRandom = false,
    coverColors = {}
  } = options;

  const eligible = (photos || []).filter(p => p && !p.excluded);
  const assignments = new Map();

  if (!Array.isArray(tracks) || tracks.length === 0) {
    return {
      assignments,
      seed,
      stats: { totalTracks: 0, eligiblePhotos: eligible.length, uniquePhotosUsed: 0, repeats: 0 }
    };
  }

  if (eligible.length === 0) {
    for (const track of tracks) {
      assignments.set(track.id, {
        trackId: track.id,
        photo: null,
        score: 0,
        reasons: ['no-photos-fallback-cover-gradient'],
        locked: false,
        fallbackToCoverGradient: true
      });
    }
    return {
      assignments,
      seed,
      stats: { totalTracks: tracks.length, eligiblePhotos: 0, uniquePhotosUsed: 0, repeats: 0 }
    };
  }

  const rng = createSeededRng(seed);
  const photoById = new Map(eligible.map(p => [p.id, p]));
  const useCount = new Map(eligible.map(p => [p.id, 0]));
  const lastUsedStep = new Map(eligible.map(p => [p.id, -1]));

  let prevPhotoId = null;

  for (let idx = 0; idx < tracks.length; idx++) {
    const track = tracks[idx];
    const profile = buildSongThemeProfile(track, coverColors[track.id] || null);

    // Manual lock always wins
    const lockedId = lockedPairings?.[track.id];
    if (lockedId && photoById.has(lockedId)) {
      const lockedPhoto = photoById.get(lockedId);
      const { score, reasons } = scoreSongPhotoPair(profile, lockedPhoto);
      useCount.set(lockedPhoto.id, (useCount.get(lockedPhoto.id) || 0) + 1);
      lastUsedStep.set(lockedPhoto.id, idx);
      prevPhotoId = lockedPhoto.id;
      assignments.set(track.id, {
        trackId: track.id,
        photo: lockedPhoto,
        score,
        reasons: ['manual-lock', ...reasons],
        locked: true,
        fallbackToCoverGradient: false
      });
      continue;
    }

    // Filter out adjacent photo if > 1 eligible photos exist
    const nonAdjacentPool = eligible.length > 1
      ? eligible.filter(p => p.id !== prevPhotoId)
      : eligible;

    // Enforce least-recently-used rotation so all photos are used before any repeat
    let minUses = Infinity;
    for (const p of nonAdjacentPool) {
      const c = useCount.get(p.id) || 0;
      if (c < minUses) minUses = c;
    }

    const lruCandidates = nonAdjacentPool.filter(p => (useCount.get(p.id) || 0) === minUses);
    // Prefer oldest step within same minUses tier for fair round-robin
    lruCandidates.sort((a, b) => (lastUsedStep.get(a.id) ?? -1) - (lastUsedStep.get(b.id) ?? -1));

    let chosen;
    let chosenScore = 0;
    let chosenReasons = ['pure-random-shuffle'];

    if (pureRandom) {
      const pickIdx = Math.floor(rng() * lruCandidates.length);
      chosen = lruCandidates[pickIdx];
    } else {
      // Score all LRU candidates (fast linear scan; if > 250 photos pre-sample deterministically)
      const evalPool = lruCandidates.length > 250
        ? lruCandidates.filter((_, i) => i % Math.ceil(lruCandidates.length / 250) === 0)
        : lruCandidates;

      const scored = evalPool.map(photo => {
        const res = scoreSongPhotoPair(profile, photo);
        return { photo, score: res.score, reasons: res.reasons, tieBreak: rng() };
      });
      scored.sort((a, b) => (b.score - a.score) || (a.tieBreak - b.tieBreak));

      const topK = Math.min(3, scored.length);
      const selected = scored[Math.floor(rng() * topK)];
      chosen = selected.photo;
      chosenScore = selected.score;
      chosenReasons = selected.reasons;
    }

    useCount.set(chosen.id, (useCount.get(chosen.id) || 0) + 1);
    lastUsedStep.set(chosen.id, idx);
    prevPhotoId = chosen.id;

    assignments.set(track.id, {
      trackId: track.id,
      photo: chosen,
      score: chosenScore,
      reasons: chosenReasons,
      locked: false,
      fallbackToCoverGradient: false
    });
  }

  let uniquePhotosUsed = 0;
  let repeats = 0;
  for (const count of useCount.values()) {
    if (count > 0) uniquePhotosUsed++;
    if (count > 1) repeats += count - 1;
  }

  return {
    assignments,
    seed,
    stats: {
      totalTracks: tracks.length,
      eligiblePhotos: eligible.length,
      uniquePhotosUsed,
      repeats
    }
  };
}
