import test from 'node:test';
import assert from 'node:assert/strict';

import {
  REPEAT_MODES,
  computeNextTransition,
  computePrevTransition,
  fisherYatesShuffle,
  reorderArray
} from '../store/queueUtils.js';
import { parseLrc, getActiveLineIndex, resolveTrackLyrics } from '../services/lrcParser.js';
import { formatTime, formatRemainingTime, formatTotalDuration } from '../services/timeFormat.js';
import { PlayerPersistence } from '../services/persistence.js';
import { MusicProvider } from '../providers/MusicProvider.js';
import { LocalLibraryProvider } from '../providers/LocalLibraryProvider.js';
import { JamendoProvider } from '../providers/JamendoProvider.js';

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
  removeItem(k) { this.map.delete(k); }
}

test('queueUtils: prev restarts track when > 3s in and goes previous when <= 3s', () => {
  assert.deepEqual(
    computePrevTransition({ queueLength: 5, queueIndex: 2, currentTime: 8.5 }),
    { type: 'restart', index: 2 }
  );
  assert.deepEqual(
    computePrevTransition({ queueLength: 5, queueIndex: 2, currentTime: 1.5 }),
    { type: 'play', index: 1 }
  );
  assert.deepEqual(
    computePrevTransition({ queueLength: 5, queueIndex: 0, currentTime: 1.0, repeatMode: REPEAT_MODES.ALL }),
    { type: 'play', index: 4 }
  );
});

test('queueUtils: next handles OFF, ALL, ONE, and no-repeat shuffle', () => {
  assert.equal(computeNextTransition({ queueLength: 4, queueIndex: 3, repeatMode: REPEAT_MODES.OFF }).type, 'autoplay');
  assert.deepEqual(
    computeNextTransition({ queueLength: 4, queueIndex: 3, repeatMode: REPEAT_MODES.ALL }),
    { type: 'play', index: 0, resetPlayed: false }
  );
  assert.deepEqual(
    computeNextTransition({ queueLength: 4, queueIndex: 2, repeatMode: REPEAT_MODES.ONE }),
    { type: 'repeat-one', index: 2, resetPlayed: false }
  );

  // Shuffle visits every remaining unplayed index before repeating
  const played = new Set([0, 1, 2]);
  const res = computeNextTransition({
    queueLength: 4,
    queueIndex: 2,
    repeatMode: REPEAT_MODES.ALL,
    isShuffled: true,
    playedIndices: played
  });
  assert.equal(res.type, 'play');
  assert.equal(res.index, 3);
  assert.equal(res.resetPlayed, false);

  const arr = ['a', 'b', 'c', 'd'];
  assert.deepEqual(reorderArray(arr, 0, 2), ['b', 'c', 'a', 'd']);
  assert.equal(fisherYatesShuffle(arr).length, 4);
});

test('lrcParser: parses timestamps, resolves active index, and handles plain/none states', () => {
  const sample = '[00:10.50] Second line\n[00:02.00][00:20.00] Chorus line';
  const parsed = parseLrc(sample);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].time, 2);
  assert.equal(parsed[1].time, 10.5);
  assert.equal(parsed[2].time, 20);
  assert.equal(getActiveLineIndex(parsed, 11), 1);

  assert.equal(resolveTrackLyrics({ lrcLyrics: sample }).mode, 'synced');
  assert.equal(resolveTrackLyrics({ plainLyrics: 'Line 1\nLine 2' }).mode, 'plain');
  assert.equal(resolveTrackLyrics({}).mode, 'none');
});

test('timeFormat: formats elapsed, remaining, and total album durations', () => {
  assert.equal(formatTime(65), '1:05');
  assert.equal(formatTime(-1), '0:00');
  assert.equal(formatRemainingTime(10, 90), '-1:20');
  assert.equal(formatTotalDuration(4500), '1 hr 15 min');
});

test('PlayerPersistence: persists scoped playback, playlists, favourites, and handles corrupt data', () => {
  const mem = new MemoryStorage();
  const store = new PlayerPersistence(mem, 'test_mp');
  store.setUserScope('user-42');
  store.saveFavourites(['trk-01']);
  store.savePlayback({ currentTrackId: 'trk-02', position: 19.5, queueIds: ['trk-01', 'trk-02'], queueIndex: 1 });

  const loaded = store.loadAll();
  assert.deepEqual(loaded.favourites, ['trk-01']);
  assert.equal(loaded.playback.currentTrackId, 'trk-02');
  assert.equal(loaded.playback.position, 19.5);

  mem.setItem('test_mp:user-42:settings', '{bad-json');
  assert.equal(store.loadAll().settings.theme, 'system');

  store.clearAllCacheAndHistory();
  assert.equal(store.loadAll().playback.currentTrackId, null);
});

test('MusicProvider contract, LocalLibraryProvider catalogue, and JamendoProvider fallback', async () => {
  const abstract = new MusicProvider();
  await assert.rejects(() => abstract.getHome(), /must be implemented/);

  const local = new LocalLibraryProvider();
  const tracks = await local.getAllTracks();
  assert.ok(tracks.length >= 16);

  const home = await local.getHome();
  assert.ok(home.madeForYou.length >= 3);
  assert.ok((await local.getRadioStations()).length >= 4);
  assert.ok((await local.search('Kira')).tracks.length >= 3);
  assert.ok((await local.getArtist('art-kira-vance')).albums.length >= 1);
  assert.ok((await local.getAlbum('alb-midnight-echoes')).tracks.length >= 3);

  const jamendo = new JamendoProvider('');
  assert.equal(jamendo.isConfigured(), false);
  assert.equal((await jamendo.search('Luna')).tracks.length > 0, true);
});
