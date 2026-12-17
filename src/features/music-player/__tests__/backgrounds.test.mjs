import test from 'node:test';
import assert from 'node:assert/strict';

import manifest from '../data/backgrounds.manifest.json' with { type: 'json' };
import catalogue from '../data/catalogue.json' with { type: 'json' };
import { assignBackgrounds, scoreSongPhotoPair } from '../backgrounds/assignBackgrounds.js';
import { calculateContrastPresentation } from '../backgrounds/contrastScrim.js';
import { buildSongThemeProfile } from '../backgrounds/songProfile.js';

function makePhoto(id, overrides = {}) {
  return {
    id,
    fileName: `${id}.jpg`,
    excluded: false,
    tags: ['calm', 'warm', 'sunset'],
    genreHints: ['lofi'],
    timeOfDay: 'sunset',
    brightness: 0.5,
    contrast: 0.4,
    busyness: 0.25,
    warmth: 'warm',
    dominantColor: '#f59e0b',
    palette: ['#f59e0b', '#7c2d12', '#fde68a', '#1c1917', '#ffffff'],
    lqip: 'data:image/webp;base64,UklGR',
    variants: { webp: { '640': `music-player/backgrounds/${id}-640.webp` } },
    ...overrides
  };
}

test('manifest processed all user photos with 4 WebP variants, LQIP, and 5-colour palette', () => {
  assert.equal(manifest.count, manifest.photos.length);
  assert.ok(manifest.count >= 17);
  assert.equal(manifest.skippedCount, 0);
  for (const p of manifest.photos) {
    assert.ok(p.lqip.startsWith('data:image/webp;base64,'));
    assert.equal(p.palette.length, 5);
    assert.ok(p.variants?.webp?.['640']);
    assert.ok(p.variants?.webp?.['1080']);
    assert.ok(p.variants?.webp?.['1920']);
    assert.ok(p.variants?.webp?.['2560']);
  }
});

test('scoring ranks matching theme & colour higher than mismatched photo', () => {
  const calmTrack = { id: 't1', title: 'Rain Lofi', genre: 'Lo-Fi', mood: 'lofi', accentColor: '#f59e0b' };
  const profile = buildSongThemeProfile(calmTrack, '#f59e0b');
  const warmCalm = makePhoto('p-calm', { tags: ['calm', 'warm', 'dreamy', 'sunset'], genreHints: ['lofi'], timeOfDay: 'sunset' });
  const harshNight = makePhoto('p-harsh', {
    tags: ['energetic', 'dark'],
    genreHints: ['rock'],
    timeOfDay: 'night',
    warmth: 'cool',
    brightness: 0.2,
    dominantColor: '#0ea5e9',
    palette: ['#0ea5e9', '#000000', '#1e293b', '#38bdf8', '#0284c7']
  });
  assert.ok(scoreSongPhotoPair(profile, warmCalm).score > scoreSongPhotoPair(profile, harshNight).score);
});

test('seeded shuffle is deterministic and varies across seeds', () => {
  const tracks = catalogue.tracks;
  const photos = manifest.photos;
  const r1 = assignBackgrounds(tracks, photos, 12345);
  const r2 = assignBackgrounds(tracks, photos, 12345);
  const r3 = assignBackgrounds(tracks, photos, 99999);

  const ids1 = tracks.map(t => r1.assignments.get(t.id)?.photo?.id);
  const ids2 = tracks.map(t => r2.assignments.get(t.id)?.photo?.id);
  const ids3 = tracks.map(t => r3.assignments.get(t.id)?.photo?.id);

  assert.deepEqual(ids1, ids2);
  assert.notDeepEqual(ids1, ids3);
});

test('no adjacent duplicates and least-recently-used uses every photo before repeating', () => {
  const tracks = catalogue.tracks; // 16 tracks
  const photos = manifest.photos; // 11 photos
  const { assignments, stats } = assignBackgrounds(tracks, photos, 2026);

  assert.equal(stats.uniquePhotosUsed, Math.min(tracks.length, photos.length), 'Should use unique photos without repeating until exhausted');
  const seq = tracks.map(t => assignments.get(t.id)?.photo?.id);
  for (let i = 1; i < seq.length; i++) {
    assert.notEqual(seq[i], seq[i - 1], `Adjacent duplicate at index ${i}`);
  }
});

test('more photos than songs leaves excess unused; zero photos falls back to cover gradient', () => {
  const twoTracks = [{ id: 'a', title: 'Song A' }, { id: 'b', title: 'Song B', genre: '', artwork: '' }];
  const fivePhotos = ['p1', 'p2', 'p3', 'p4', 'p5'].map(id => makePhoto(id));
  const resMore = assignBackgrounds(twoTracks, fivePhotos, 7);
  assert.equal(resMore.stats.uniquePhotosUsed, 2);
  assert.equal(resMore.stats.repeats, 0);

  const resZero = assignBackgrounds(twoTracks, [], 7);
  assert.equal(resZero.assignments.get('a').fallbackToCoverGradient, true);
  assert.equal(resZero.assignments.get('a').photo, null);

  const resOne = assignBackgrounds(twoTracks, [fivePhotos[0]], 7);
  assert.equal(resOne.assignments.get('a').photo.id, 'p1');
  assert.equal(resOne.assignments.get('b').photo.id, 'p1');
});

test('manual lock overrides seed shuffle and theme scoring', () => {
  const tracks = catalogue.tracks.slice(0, 5);
  const targetPhoto = manifest.photos[manifest.photos.length - 1];
  const { assignments } = assignBackgrounds(tracks, manifest.photos, 111, {
    lockedPairings: { [tracks[0].id]: targetPhoto.id }
  });
  assert.equal(assignments.get(tracks[0].id).photo.id, targetPhoto.id);
  assert.equal(assignments.get(tracks[0].id).locked, true);
});

test('handles 1200+ photos cleanly within fast budget', () => {
  const tracks = catalogue.tracks;
  const manyPhotos = [];
  for (let i = 0; i < 1200; i++) {
    manyPhotos.push(makePhoto(`huge-${i}`));
  }
  const start = performance.now();
  const { assignments, stats } = assignBackgrounds(tracks, manyPhotos, 55);
  const elapsed = performance.now() - start;
  assert.equal(stats.totalTracks, 16);
  assert.equal(assignments.size, 16);
  assert.ok(elapsed < 500, `Expected < 500ms, took ${elapsed.toFixed(1)}ms`);
});

test('contrastScrim guarantees WCAG AA >= 4.5:1 even on pure white bright busy photo', () => {
  const blindingWhite = makePhoto('bright-white', {
    brightness: 0.98,
    busyness: 0.9,
    dominantColor: '#ffffff',
    palette: ['#ffffff', '#fefefe', '#f5f5f5', '#eaeaea', '#fafafa']
  });
  const normalPres = calculateContrastPresentation(blindingWhite, { isPlaying: true, isLyricsActive: false });
  assert.ok(normalPres.verifiedContrast >= 4.5, `Expected >= 4.5 contrast, got ${normalPres.verifiedContrast}`);

  const lyricsPres = calculateContrastPresentation(blindingWhite, { isPlaying: true, isLyricsActive: true });
  assert.ok(lyricsPres.verifiedContrast >= 6.0, `Expected >= 6.0 contrast in lyrics mode, got ${lyricsPres.verifiedContrast}`);
  assert.ok(lyricsPres.blurPx > normalPres.blurPx);
});
