import crypto from 'crypto';

export class TTLCache {
  constructor(maxEntries = 300) {
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  get(key, now = Date.now()) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (now > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs = 600000, now = Date.now()) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: now + ttlMs });
  }

  clear() {
    this.store.clear();
  }

  get size() {
    return this.store.size;
  }
}

export class SlidingRateLimiter {
  constructor({ maxRequests = 20, windowMs = 60000 } = {}) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.hits = [];
  }

  allow(now = Date.now()) {
    const cutoff = now - this.windowMs;
    while (this.hits.length > 0 && this.hits[0] <= cutoff) {
      this.hits.shift();
    }
    if (this.hits.length >= this.maxRequests) {
      return { allowed: false, remaining: 0, retryAfterMs: Math.max(100, this.hits[0] + this.windowMs - now) };
    }
    this.hits.push(now);
    return { allowed: true, remaining: this.maxRequests - this.hits.length, retryAfterMs: 0 };
  }
}

export async function fetchWithBackoff(url, options = {}, { retries = 2, baseDelayMs = 250, fetchImpl = fetch } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchImpl(url, options);
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status}`);
      } else {
        const text = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ''}`);
      }
    } catch (err) {
      lastErr = err;
    }
    if (attempt < retries) {
      await new Promise(r => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
    }
  }
  throw lastErr || new Error('Upstream request failed');
}

export function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function signAppleDeveloperToken({ teamId, keyId, privateKeyPem, ttlSeconds = 3600 * 24 * 30 }) {
  if (!teamId || !keyId || !privateKeyPem) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'ES256', kid: keyId }));
  const payload = base64UrlEncode(JSON.stringify({
    iss: teamId,
    iat: nowSec,
    exp: nowSec + Math.min(ttlSeconds, 15777000)
  }));
  const signingInput = `${header}.${payload}`;
  const pem = privateKeyPem.replace(/\\n/g, '\n');
  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: pem,
    dsaEncoding: 'ieee-p1363'
  });
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

export function extractYouTubeVideoId(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) return input;
  try {
    const u = new URL(input);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex(p => p === 'embed' || p === 'shorts');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function createCatalogueProxy({ env = process.env, fetchImpl = fetch } = {}) {
  const cache = new TTLCache(400);
  const limiters = {
    apple: new SlidingRateLimiter({ maxRequests: 18, windowMs: 60000 }),
    jamendo: new SlidingRateLimiter({ maxRequests: 40, windowMs: 60000 }),
    audius: new SlidingRateLimiter({ maxRequests: 8, windowMs: 1000 }),
    youtube: new SlidingRateLimiter({ maxRequests: 10, windowMs: 60000 })
  };

  const quota = {
    youtubeDailyUnitsUsed: 0,
    youtubeDailyLimit: 10000,
    youtubeLastResetDay: new Date().toISOString().slice(0, 10),
    lastErrors: {}
  };

  function resetDailyQuotaIfNeeded() {
    const today = new Date().toISOString().slice(0, 10);
    if (quota.youtubeLastResetDay !== today) {
      quota.youtubeDailyUnitsUsed = 0;
      quota.youtubeLastResetDay = today;
    }
  }

  function getStatus() {
    resetDailyQuotaIfNeeded();
    return {
      cacheEntries: cache.size,
      providers: {
        apple: { configured: true, musicKitConfigured: Boolean(env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY), lastError: quota.lastErrors.apple || null },
        jamendo: { configured: Boolean(env.JAMENDO_CLIENT_ID), lastError: quota.lastErrors.jamendo || null },
        audius: { configured: true, apiKeyPresent: Boolean(env.AUDIUS_API_KEY), lastError: quota.lastErrors.audius || null },
        youtube: {
          configured: Boolean(env.YOUTUBE_API_KEY),
          dailyUnitsUsed: quota.youtubeDailyUnitsUsed,
          dailyLimit: quota.youtubeDailyLimit,
          lastError: quota.lastErrors.youtube || null
        }
      }
    };
  }

  async function handleRequest(pathname, searchParams, method = 'GET') {
    const cleanPath = String(pathname || '').replace(/^\/api\/catalogue/, '');

    if (cleanPath === '/status') {
      return { status: 200, body: getStatus() };
    }

    if (cleanPath === '/cache/clear' && method === 'POST') {
      cache.clear();
      return { status: 200, body: { cleared: true } };
    }

    if (cleanPath === '/apple/token') {
      const token = signAppleDeveloperToken({
        teamId: env.APPLE_TEAM_ID,
        keyId: env.APPLE_KEY_ID,
        privateKeyPem: env.APPLE_PRIVATE_KEY
      });
      return {
        status: 200,
        body: token
          ? { configured: true, developerToken: token }
          : { configured: false, reason: 'APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_PRIVATE_KEY are not set on the server.' }
      };
    }

    if (cleanPath === '/apple/search') {
      const term = String(searchParams.get('term') || '').trim();
      if (!term) return { status: 400, body: { error: 'Missing term parameter' } };
      const country = String(searchParams.get('country') || 'IN').toUpperCase();
      const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 25)));
      const offset = Math.max(0, Number(searchParams.get('offset') || 0));
      const cacheKey = `apple:search:${country}:${limit}:${offset}:${term.toLowerCase()}`;
      const cached = cache.get(cacheKey);
      if (cached) return { status: 200, body: { ...cached, cached: true } };

      const gate = limiters.apple.allow();
      if (!gate.allowed) return { status: 429, body: { error: 'Apple Search rate limit reached', retryAfterMs: gate.retryAfterMs } };

      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${encodeURIComponent(country)}&media=music&entity=song&limit=${limit}&offset=${offset}`;
        const res = await fetchWithBackoff(url, {}, { fetchImpl });
        const data = await res.json();
        quota.lastErrors.apple = null;
        cache.set(cacheKey, data, 10 * 60 * 1000);
        return { status: 200, body: data };
      } catch (err) {
        quota.lastErrors.apple = err.message;
        return { status: 502, body: { error: err.message } };
      }
    }

    if (cleanPath === '/apple/lookup') {
      const id = String(searchParams.get('id') || '').trim();
      if (!id) return { status: 400, body: { error: 'Missing id parameter' } };
      const country = String(searchParams.get('country') || 'IN').toUpperCase();
      const cacheKey = `apple:lookup:${country}:${id}`;
      const cached = cache.get(cacheKey);
      if (cached) return { status: 200, body: { ...cached, cached: true } };

      const gate = limiters.apple.allow();
      if (!gate.allowed) return { status: 429, body: { error: 'Apple Lookup rate limit reached', retryAfterMs: gate.retryAfterMs } };

      try {
        const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&country=${encodeURIComponent(country)}&entity=song`;
        const res = await fetchWithBackoff(url, {}, { fetchImpl });
        const data = await res.json();
        quota.lastErrors.apple = null;
        cache.set(cacheKey, data, 10 * 60 * 1000);
        return { status: 200, body: data };
      } catch (err) {
        quota.lastErrors.apple = err.message;
        return { status: 502, body: { error: err.message } };
      }
    }

    if (cleanPath === '/jamendo/search') {
      const clientId = env.JAMENDO_CLIENT_ID;
      if (!clientId) {
        return { status: 200, body: { results: [], unconfigured: true, message: 'JAMENDO_CLIENT_ID is not configured on the server.' } };
      }
      const q = String(searchParams.get('q') || '').trim();
      const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20)));
      const offset = Math.max(0, Number(searchParams.get('offset') || 0));
      const cacheKey = `jamendo:search:${limit}:${offset}:${q.toLowerCase()}`;
      const cached = cache.get(cacheKey);
      if (cached) return { status: 200, body: { ...cached, cached: true } };

      const gate = limiters.jamendo.allow();
      if (!gate.allowed) return { status: 429, body: { error: 'Jamendo rate limit reached', retryAfterMs: gate.retryAfterMs } };

      try {
        const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(clientId)}&format=json&limit=${limit}&offset=${offset}&include=musicinfo+licenses&audioformat=mp32&search=${encodeURIComponent(q)}`;
        const res = await fetchWithBackoff(url, {}, { fetchImpl });
        const data = await res.json();
        quota.lastErrors.jamendo = null;
        cache.set(cacheKey, data, 10 * 60 * 1000);
        return { status: 200, body: data };
      } catch (err) {
        quota.lastErrors.jamendo = err.message;
        return { status: 502, body: { error: err.message } };
      }
    }

    if (cleanPath === '/audius/search') {
      const q = String(searchParams.get('q') || '').trim();
      const limit = Math.min(30, Math.max(1, Number(searchParams.get('limit') || 20)));
      const appName = env.AUDIUS_APP_NAME || 'AuraMusicCatalogue';
      const cacheKey = `audius:search:${limit}:${q.toLowerCase()}`;
      const cached = cache.get(cacheKey);
      if (cached) return { status: 200, body: { ...cached, cached: true } };

      const gate = limiters.audius.allow();
      if (!gate.allowed) return { status: 429, body: { error: 'Audius rate limit reached', retryAfterMs: gate.retryAfterMs } };

      try {
        const endpoint = q
          ? `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=${limit}&app_name=${encodeURIComponent(appName)}`
          : `https://api.audius.co/v1/tracks/trending?limit=${limit}&app_name=${encodeURIComponent(appName)}`;
        const headers = env.AUDIUS_API_KEY ? { 'x-api-key': env.AUDIUS_API_KEY } : {};
        const res = await fetchWithBackoff(endpoint, { headers }, { fetchImpl });
        const data = await res.json();
        quota.lastErrors.audius = null;
        cache.set(cacheKey, data, 5 * 60 * 1000);
        return { status: 200, body: data };
      } catch (err) {
        quota.lastErrors.audius = err.message;
        return { status: 502, body: { error: err.message } };
      }
    }

    if (cleanPath === '/youtube/resolve') {
      const rawUrl = String(searchParams.get('url') || '').trim();
      const videoId = extractYouTubeVideoId(rawUrl);
      if (!videoId) return { status: 400, body: { error: 'Invalid YouTube URL or video ID' } };

      const cacheKey = `yt:resolve:${videoId}`;
      const cached = cache.get(cacheKey);
      if (cached) return { status: 200, body: { ...cached, cached: true } };

      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
        const res = await fetchWithBackoff(oembedUrl, {}, { fetchImpl });
        const meta = await res.json();
        const payload = {
          videoId,
          title: meta.title || `YouTube Video (${videoId})`,
          artist: meta.author_name || 'YouTube Creator',
          artwork: meta.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          externalUrl: `https://www.youtube.com/watch?v=${videoId}`
        };
        quota.lastErrors.youtube = null;
        cache.set(cacheKey, payload, 15 * 60 * 1000);
        return { status: 200, body: payload };
      } catch (err) {
        quota.lastErrors.youtube = err.message;
        return { status: 502, body: { error: err.message } };
      }
    }

    if (cleanPath === '/youtube/search') {
      resetDailyQuotaIfNeeded();
      const apiKey = env.YOUTUBE_API_KEY;
      if (!apiKey) {
        return { status: 200, body: { items: [], unconfigured: true, message: 'YOUTUBE_API_KEY not configured. Use "Paste a YouTube link" to play official embeds with zero quota.' } };
      }
      const q = String(searchParams.get('q') || '').trim();
      if (!q) return { status: 400, body: { error: 'Missing q parameter' } };
      const limit = Math.min(10, Math.max(1, Number(searchParams.get('limit') || 6)));
      const cacheKey = `yt:search:${limit}:${q.toLowerCase()}`;
      const cached = cache.get(cacheKey);
      if (cached) return { status: 200, body: { ...cached, cached: true } };

      if (quota.youtubeDailyUnitsUsed + 100 > quota.youtubeDailyLimit) {
        return { status: 429, body: { error: 'YouTube daily search quota reached (100 units/call). Use Paste a YouTube Link instead.' } };
      }
      const gate = limiters.youtube.allow();
      if (!gate.allowed) return { status: 429, body: { error: 'YouTube search rate limit reached', retryAfterMs: gate.retryAfterMs } };

      try {
        quota.youtubeDailyUnitsUsed += 100;
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=${limit}&q=${encodeURIComponent(q)}&key=${encodeURIComponent(apiKey)}`;
        const res = await fetchWithBackoff(url, {}, { fetchImpl });
        const data = await res.json();
        quota.lastErrors.youtube = null;
        cache.set(cacheKey, data, 15 * 60 * 1000);
        return { status: 200, body: data };
      } catch (err) {
        quota.lastErrors.youtube = err.message;
        return { status: 502, body: { error: err.message } };
      }
    }

    return { status: 404, body: { error: 'Not found' } };
  }

  return {
    cache,
    limiters,
    quota,
    getStatus,
    handleRequest
  };
}
