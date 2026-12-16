const CACHE_NAME = 'mp-offline-tracks-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (
    !url.includes('/music-player/audio/') &&
    !url.includes('/music-player/covers/') &&
    !url.includes('/music-player/backgrounds/')
  ) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const res = await fetch(event.request);
        return res;
      } catch (err) {
        return new Response('', { status: 503, statusText: 'Offline' });
      }
    })
  );
});
