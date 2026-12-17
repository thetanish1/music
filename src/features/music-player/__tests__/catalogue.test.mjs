import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeAndRankTracks,
  getTrackPlaybackBadge,
  CatalogueRouter
} from '../providers/CatalogueRouter.js';
import {
  TTLCache,
  SlidingRateLimiter,
  extractYouTubeVideoId,
  createCatalogueProxy
} from '../server/catalogueProxy.js';

test('dedupeAndRankTracks deduplicates matching songs and ranks full > preview > youtube', () => {
  const tracks = [
    { id: 'yt-1', title: 'Kesariya (From "Brahmastra")', artist: 'Arijit Singh', duration: 268, source: 'youtube', playbackType: 'youtube', language: 'Hindi', year: '2022' },
    { id: 'app-1', title: 'Kesariya', artist: 'Arijit Singh, Pritam', duration: 268, source: 'apple', playbackType: 'preview', audioUrl: 'https://preview.example/k.m4a', language: 'Hindi', year: '2022' },
    { id: 'aud-1', title: 'Kesariya', artist: 'Arijit Singh', duration: 268, source: 'audius', playbackType: 'full', audioUrl: 'https://audius.example/k.mp3', language: 'Hindi', year: '2022' },
    { id: 'app-2', title: 'Tum Hi Ho', artist: 'Arijit Singh', duration: 262, source: 'apple', playbackType: 'preview', audioUrl: 'https://preview.example/t.m4a', language: 'Hindi', year: '2013' }
  ];

  const ranked = dedupeAndRankTracks(tracks, { query: 'kesariya' });
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].id, 'aud-1');
  assert.equal(ranked[1].id, 'app-2');
});

test('getTrackPlaybackBadge returns honest badges for every source and MusicKit state', () => {
  assert.equal(getTrackPlaybackBadge({ source: 'jamendo', audioUrl: 'x.mp3', playbackType: 'full' }).text, 'Full');
  assert.equal(getTrackPlaybackBadge({ source: 'apple', audioUrl: 'p.m4a', playbackType: 'preview' }).text, 'Preview 30s');
  assert.equal(getTrackPlaybackBadge({ source: 'apple', audioUrl: 'p.m4a', playbackType: 'preview' }, { musicKitAuthorized: true }).text, 'Full');
  assert.equal(getTrackPlaybackBadge({ source: 'apple', audioUrl: '', playbackType: 'external' }).text, 'Open in Apple Music');
  assert.equal(getTrackPlaybackBadge({ source: 'youtube', youtubeVideoId: 'BddP6PYo2gs', playbackType: 'youtube' }).text, 'Watch on YouTube');
});

test('CatalogueRouter merges mocked providers and returns partial results if one fails', async () => {
  const router = new CatalogueRouter({
    localProvider: { search: async () => ({ tracks: [{ id: 'loc-1', title: 'Kesariya', artist: 'Arijit Singh', duration: 268, source: 'local', playbackType: 'full', audioUrl: '/a.wav' }] }) },
    appleProvider: { search: async () => ({ tracks: [{ id: 'app-1', title: 'Tum Hi Ho', artist: 'Arijit Singh', duration: 260, source: 'apple', playbackType: 'preview', audioUrl: 'https://p.m4a' }] }) },
    jamendoProvider: { searchViaProxy: async () => { throw new Error('Jamendo timeout'); } },
    audiusProvider: { search: async () => ({ tracks: [] }) },
    youtubeProvider: { search: async () => ({ tracks: [] }) }
  });

  const res = await router.searchUnified('arijit', {
    enabledProviders: { local: true, apple: true, jamendo: true, audius: true, youtube: false }
  });

  assert.equal(res.partial, true);
  assert.equal(res.providerStates.jamendo.ok, false);
  assert.equal(res.providerStates.apple.ok, true);
  assert.equal(res.tracks.length, 2);
});

test('TTLCache respects expiry and clear()', () => {
  const cache = new TTLCache(10);
  cache.set('k1', { a: 1 }, 1000, 100);
  assert.deepEqual(cache.get('k1', 500), { a: 1 });
  assert.equal(cache.get('k1', 1200), null);
  cache.set('k2', { b: 2 }, 5000, 100);
  cache.clear();
  assert.equal(cache.size, 0);
});

test('SlidingRateLimiter enforces window cap and recovers', () => {
  const limiter = new SlidingRateLimiter({ maxRequests: 2, windowMs: 1000 });
  assert.equal(limiter.allow(100).allowed, true);
  assert.equal(limiter.allow(200).allowed, true);
  assert.equal(limiter.allow(300).allowed, false);
  assert.equal(limiter.allow(1200).allowed, true);
});

test('extractYouTubeVideoId and createCatalogueProxy handle YouTube resolve & status without leaking secrets', async () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=BddP6PYo2gs'), 'BddP6PYo2gs');
  assert.equal(extractYouTubeVideoId('https://youtu.be/BddP6PYo2gs'), 'BddP6PYo2gs');

  const proxy = createCatalogueProxy({
    env: { JAMENDO_CLIENT_ID: 'secret-jamendo-id', YOUTUBE_API_KEY: 'secret-yt-key' },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ title: 'Kesariya Official', author_name: 'Sony Music India' })
    })
  });

  const statusRes = await proxy.handleRequest('/api/catalogue/status', new URLSearchParams());
  assert.equal(statusRes.status, 200);
  const statusJson = JSON.stringify(statusRes.body);
  assert.equal(statusJson.includes('secret-jamendo-id'), false);
  assert.equal(statusJson.includes('secret-yt-key'), false);

  const ytRes = await proxy.handleRequest('/api/catalogue/youtube/resolve', new URLSearchParams({ url: 'https://youtu.be/BddP6PYo2gs' }));
  assert.equal(ytRes.status, 200);
  assert.equal(ytRes.body.videoId, 'BddP6PYo2gs');
});
