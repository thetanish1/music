# Legal Hindi & Bollywood Music Catalogue Architecture

**Compliance Review Date:** 2026-12-17  
**Scope:** `src/features/music-player/` unified search, multi-provider routing, server-side proxy, and compliant playback.

---

## 1. Official Provider Terms & Compliance Summary

Before implementing each provider, the official documentation and terms were reviewed:

### 1.1 AppleCatalogProvider (iTunes Search API + MusicKit JS)
- **Official Docs & Terms:**
  - iTunes Search API: <https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/index.html>
  - Apple Music API & MusicKit JS: <https://developer.apple.com/documentation/musickitjs>
  - Apple Legal / Promotional Media Terms: <https://www.apple.com/legal/internet-services/itunes/us/terms.html>
- **What is allowed today:**
  - **iTunes Search / Lookup API (`itunes.apple.com/search`, `/lookup`)**: Free, no API key or developer account required. Returns metadata (title, artist, album, artwork, release year, genre, duration, trackViewUrl) and an official `previewUrl` (30-second `.m4a` promotional clip).
  - **Rate Limit:** ~20 requests per minute per IP (HTTP 429 if exceeded).
  - **Metadata & Preview Rules:** `previewUrl` must be streamed only for promotional use (never downloaded, looped, stitched, or re-hosted), with clear attribution and a link back to Apple Music (`trackViewUrl`).
  - **Full-length playback (`MusicKit JS`):** Requires a paid **Apple Developer Program account** (`Team ID`, `Key ID`, and a private `.p8` MusicKit key) to sign an ES256 Developer JWT on the **server**. Full songs play **only** when the listener signs in with their own active Apple Music subscription via MusicKit JS (`music.authorize()`). Without sign-in or a developer token, the player falls back to the official 30-second preview or external Apple Music link.
- **Env Vars:** `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (PEM `.p8` contents, server-only).

### 1.2 JamendoProvider
- **Official Docs & Terms:**
  - Jamendo Developer Docs: <https://developer.jamendo.com/v3.0/docs>
  - Jamendo API Terms of Use: <https://developer.jamendo.com/v3.0/terms-of-use>
- **What is allowed today:**
  - Full-length streaming of independent music published under **Creative Commons (CC)** licenses (`ccsa`, `ccnd`, `ccnc`, etc.).
  - **Rate Limit & Pagination:** Up to 200 items per request; apps exceeding 500,000 requests/month must contact `api@jamendo.com`. Error code `6` indicates rate limiting.
  - **Attribution & License Rules:** Must credit the artist/creator, credit Jamendo as the provider, link back to the track's Jamendo page (`shareurl`), and display the Creative Commons license URL (`license_ccurl`).
  - **Required Account:** Free Jamendo Developer app (`client_id`).
- **Env Vars:** `JAMENDO_CLIENT_ID` (server-only).

### 1.3 AudiusProvider
- **Official Docs & Terms:**
  - Audius API Docs: <https://docs.audius.org/developers/api/>
  - Audius API Terms & Open Music License: <https://audius.co/legal/api-terms>
- **What is allowed today:**
  - Full-length streaming of independent/open-licensed tracks (`https://api.audius.co/v1`) governed by the Audius **Open Music License (OML)** or Creative Commons, respecting artist visibility and access settings.
  - **Rate Limit:** Free tier allows **10 requests/second** and **500,000 requests/month**; read-only endpoints work without an API key, though registering an app key (`AUDIUS_API_KEY`) is recommended for production tracking.
  - **Attribution Rules:** Must display track/artist attribution, license/source badge, and link back to the track on `audius.co`.
- **Env Vars:** `AUDIUS_API_KEY` (optional, server-only), `AUDIUS_APP_NAME` (defaults to `AuraMusicCatalogue`).

### 1.4 YouTubeEmbedProvider
- **Official Docs & Terms:**
  - YouTube IFrame Player API: <https://developers.google.com/youtube/iframe_api_reference>
  - YouTube API Services Terms of Service: <https://developers.google.com/youtube/terms/api-services-terms-of-service>
  - YouTube Data API v3 Quota: <https://developers.google.com/youtube/v3/getting-started#quota>
- **What is allowed today:**
  - Official embedded playback via `https://www.youtube.com/iframe_api` **only**.
  - **Playback & UI Rules:**
    - Embedded player **must remain visible** at **>= 200x200 px** (recommended 480x270) with **no overlapping elements**.
    - **No audio-only mode**, **no background playback** (pauses if hidden/minimized), **no downloading**, **no audio extraction**, and **no stream caching**.
  - **Quota & Search Rules:** `search.list` costs **100 quota units** per call (default project quota is 10,000 units/day, meaning ~100 searches/day). Therefore, searches run **only on the server** with short-TTL metadata caching, strict rate limiting, and a primary **"Paste a YouTube link"** entry (which resolves via `oEmbed` or `videos.list` at 1 unit).
- **Env Vars:** `YOUTUBE_API_KEY` (server-only).

### 1.5 LocalLibraryProvider
- **Scope:** Royalty-free/CC0 sample tracks + admin-uploaded tracks owned or licensed by the organisation.
- **Required Fields:** Title, artist, album, language, cover, optional LRC lyrics, and a **required licence note**. Stored in local persistence / IndexedDB (`localStorage` / `PlayerPersistence`).

---

## 2. Environment Variables (`.env.example`)

Never put API keys or `.p8` private keys in browser code (`VITE_*`). All provider calls go through `/api/catalogue/*`:

```env
# Apple MusicKit (Paid Apple Developer Account required for full-length MusicKit playback)
APPLE_TEAM_ID=
APPLE_KEY_ID=
APPLE_PRIVATE_KEY=

# Jamendo (Free developer account at developer.jamendo.com)
JAMENDO_CLIENT_ID=

# Audius (Optional free API key / app name)
AUDIUS_API_KEY=
AUDIUS_APP_NAME=AuraMusicCatalogue

# YouTube Data API v3 (Google Cloud Console; search.list = 100 units/call)
YOUTUBE_API_KEY=
```

---

## 3. Quotas & Caching Policy

| Provider | Rate Limit | Cache TTL (Metadata Only) | Audio Caching |
| :--- | :--- | :--- | :--- |
| Apple iTunes Search | ~20 req/min | 10 min | **Never** (stream preview only) |
| Jamendo v3.0 | 500k/mo soft cap | 10 min | Optional CC offline cache |
| Audius v1 | 10 req/s, 500k/mo | 5 min | Stream only |
| YouTube Data API v3 | 10,000 units/day (`search.list` = 100) | 15 min | **Never** (official IFrame only) |

---

## 4. How to Add a New Legal Provider

1. Create `src/features/music-player/providers/<Name>Provider.js` extending `MusicProvider`.
2. Add a server proxy route in `src/features/music-player/server/catalogueProxy.js` with rate limiting and metadata-only TTL caching.
3. Register the provider in `src/features/music-player/providers/CatalogueRouter.js` with its `sourceBadge` and `playbackType` (`full` | `preview` | `youtube`).
4. Add attribution and license links to the Credits / About modal (`ModalManager.js` / `SettingsPage.js`).
