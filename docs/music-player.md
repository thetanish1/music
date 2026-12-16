# Music Player Module (`src/features/music-player`)

An Apple Music-inspired, responsive 3-layout audio player integrated cleanly as a standalone feature module at route `#/music` (`/music`).

---

## Architecture

- **`providers/`**: Clean `MusicProvider` interface decoupling all UI/store code from audio sources.
  - `LocalLibraryProvider`: Reads `data/catalogue.json` (16 tracks, 6 albums, 6 artists, 4 radio stations, synced `.lrc` & plain lyrics) serving assets from `public/music-player/`.
  - `JamendoProvider`: Optional licensed streaming provider behind `VITE_ENABLE_JAMENDO=true` and `VITE_JAMENDO_CLIENT_ID`.
- **`services/audioEngine.js`**: Singleton `DualDeckAudioEngine` managing a pair of HTML `<audio>` decks for gapless preloading and `0-12s` crossfade, connected through a single Web Audio `AudioContext` (`DynamicsCompressorNode` normalisation, 10-band EQ, `AnalyserNode` visualiser).
- **`store/playerStore.js` & `queueUtils.js`**: Unidirectional store managing Playing Next vs Up Next, no-repeat shuffle, repeat modes, smart playlists (`Recently Added`, `Most Played`), custom playlist CRUD, favourites, and persisted playback recovery across refreshes.
- **`hooks/`**: Focused bindings (`usePlayer`, `useQueue`, `useMediaSession`, `useLyrics`, `useAudioGraph`).
- **`pages/`**: Code-split views (`ListenNowPage`, `BrowsePage`, `RadioPage`, `LibraryPage`, `SearchPage`, `ArtistPage`, `AlbumPage`, `PlaylistPage`, `SettingsPage`).
- **`services/offlineCache.js` + `public/music-player/music-player-sw.js`**: Offline track caching via Service Worker + Cache Storage with live storage indicator.

---

## How to Add Your Own Tracks

1. Place audio files (`.mp3`, `.m4a`, `.ogg`, or `.wav`) inside `public/music-player/audio/` and cover art inside `public/music-player/covers/`.
2. Add track metadata entries in `src/features/music-player/data/catalogue.json` (`id`, `title`, `artist`, `artistId`, `album`, `albumId`, `duration`, `genre`, `artwork`, `audioUrl`, and optional `lrcLyrics`).
3. Ensure matching `albumId` / `artistId` records exist in `albums` and `artists`.

---

## Plugging In a Real Backend or Jamendo

- **Custom Backend**: Extend `MusicProvider` (`src/features/music-player/providers/MusicProvider.js`), implement all methods, and return your adapter from `getMusicProvider()` in `providerFactory.js` (or inject via `setMusicProvider()`).
- **Jamendo**: Copy `.env.example` to `.env`, set `VITE_ENABLE_JAMENDO=true`, and set `VITE_JAMENDO_CLIENT_ID=<your_key>`. Never commit secrets.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `Left` / `Right` | Seek -5s / +5s |
| `Shift + Left` / `Right` | Previous / Next Track |
| `Up` / `Down` | Volume Up / Down |
| `M` | Mute / Unmute |
| `S` | Toggle Shuffle |
| `R` | Cycle Repeat (`off` -> `all` -> `one`) |
| `L` | Toggle Lyrics |
| `Q` | Toggle Queue |
| `F` | Toggle Fullscreen Now Playing |
| `/` | Focus Search |
| `Esc` | Close Active Sheet / Modal |
| `?` | Show Keyboard Shortcuts Help |

---

## Known Limitations

- **AirPlay / Hardware Cast**: True proprietary AirPlay is Apple/Safari-only. Non-Apple browsers use the standard W3C Remote Playback API (`audio.remote.prompt()`) when exposed by the browser, and hide the output button cleanly otherwise.
- **Jamendo & Offline Search**: Sample offline caching and zero-config playback operate on the local catalogue; Jamendo requires internet connectivity and a valid client ID.
