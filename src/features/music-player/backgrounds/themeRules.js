/**
 * Editable mapping from track genre / mood keywords to preferred background photo tags.
 */
export const THEME_RULES = {
  lofi: {
    preferredTags: ['calm', 'warm', 'dreamy', 'sunset', 'soft'],
    preferredTime: ['sunset', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.48,
    targetEnergy: 0.3
  },
  chill: {
    preferredTags: ['calm', 'warm', 'dreamy', 'sunset', 'bright'],
    preferredTime: ['sunset', 'day'],
    preferredWarmth: 'warm',
    targetBrightness: 0.55,
    targetEnergy: 0.32
  },
  acoustic: {
    preferredTags: ['calm', 'warm', 'dreamy', 'day', 'sunset'],
    preferredTime: ['day', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.62,
    targetEnergy: 0.38
  },
  'indie acoustic': {
    preferredTags: ['calm', 'warm', 'dreamy', 'bright', 'day'],
    preferredTime: ['day', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.6,
    targetEnergy: 0.42
  },
  romantic: {
    preferredTags: ['warm', 'sunset', 'dreamy', 'soft', 'romantic'],
    preferredTime: ['sunset', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.52,
    targetEnergy: 0.45
  },
  sad: {
    preferredTags: ['dark', 'moody', 'cool', 'night'],
    preferredTime: ['night'],
    preferredWarmth: 'cool',
    targetBrightness: 0.28,
    targetEnergy: 0.25
  },
  slow: {
    preferredTags: ['dark', 'moody', 'cool', 'calm', 'dreamy'],
    preferredTime: ['night', 'sunset'],
    preferredWarmth: 'cool',
    targetBrightness: 0.34,
    targetEnergy: 0.25
  },
  rock: {
    preferredTags: ['energetic', 'vibrant', 'night', 'moody'],
    preferredTime: ['night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.38,
    targetEnergy: 0.85
  },
  edm: {
    preferredTags: ['energetic', 'vibrant', 'night', 'bright'],
    preferredTime: ['night'],
    preferredWarmth: 'cool',
    targetBrightness: 0.44,
    targetEnergy: 0.9
  },
  'hip-hop': {
    preferredTags: ['energetic', 'vibrant', 'night', 'dark'],
    preferredTime: ['night'],
    preferredWarmth: 'neutral',
    targetBrightness: 0.35,
    targetEnergy: 0.8
  },
  'electronic pop': {
    preferredTags: ['vibrant', 'energetic', 'night', 'dreamy'],
    preferredTime: ['night', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.46,
    targetEnergy: 0.72
  },
  synthwave: {
    preferredTags: ['vibrant', 'night', 'energetic', 'sunset', 'warm'],
    preferredTime: ['night', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.42,
    targetEnergy: 0.75
  },
  ambient: {
    preferredTags: ['dreamy', 'calm', 'cool', 'bright'],
    preferredTime: ['day', 'night'],
    preferredWarmth: 'cool',
    targetBrightness: 0.5,
    targetEnergy: 0.22
  },
  devotional: {
    preferredTags: ['warm', 'bright', 'calm', 'sunset'],
    preferredTime: ['day', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.65,
    targetEnergy: 0.3
  },
  classical: {
    preferredTags: ['warm', 'bright', 'calm', 'dreamy'],
    preferredTime: ['day', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.58,
    targetEnergy: 0.26
  },
  'arijit & romantic': {
    preferredTags: ['warm', 'sunset', 'dreamy', 'romantic'],
    preferredTime: ['sunset', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.5,
    targetEnergy: 0.45
  },
  'kk evergreen': {
    preferredTags: ['warm', 'calm', 'sunset', 'dreamy'],
    preferredTime: ['sunset', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.5,
    targetEnergy: 0.5
  },
  punjabi: {
    preferredTags: ['energetic', 'vibrant', 'night', 'warm'],
    preferredTime: ['night', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.44,
    targetEnergy: 0.85
  },
  'hindi lofi': {
    preferredTags: ['calm', 'warm', 'dreamy', 'sunset', 'night'],
    preferredTime: ['sunset', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.42,
    targetEnergy: 0.3
  },
  sufi: {
    preferredTags: ['calm', 'warm', 'dreamy', 'night'],
    preferredTime: ['night', 'sunset'],
    preferredWarmth: 'warm',
    targetBrightness: 0.45,
    targetEnergy: 0.38
  },
  trending: {
    preferredTags: ['vibrant', 'energetic', 'sunset', 'warm'],
    preferredTime: ['sunset', 'night'],
    preferredWarmth: 'warm',
    targetBrightness: 0.5,
    targetEnergy: 0.72
  },
  default: {
    preferredTags: ['calm', 'warm', 'dreamy'],
    preferredTime: ['sunset', 'day'],
    preferredWarmth: 'neutral',
    targetBrightness: 0.52,
    targetEnergy: 0.5
  }
};

/**
 * Resolves the matching theme rule for a given track (by mood, then genre, then fallback).
 * @param {{ genre?: string, mood?: string }} track
 */
export function resolveThemeRule(track) {
  const moodKey = String(track?.mood || '').trim().toLowerCase();
  if (moodKey && THEME_RULES[moodKey]) {
    return { key: moodKey, rule: THEME_RULES[moodKey] };
  }

  const genreRaw = String(track?.genre || '').trim().toLowerCase();
  if (genreRaw && THEME_RULES[genreRaw]) {
    return { key: genreRaw, rule: THEME_RULES[genreRaw] };
  }

  for (const [k, rule] of Object.entries(THEME_RULES)) {
    if (k === 'default') continue;
    if ((genreRaw && genreRaw.includes(k)) || (moodKey && moodKey.includes(k))) {
      return { key: k, rule };
    }
  }

  return { key: 'default', rule: THEME_RULES.default };
}
