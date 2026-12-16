# Photo Backgrounds System (`src/features/music-player`)

A theme-matched, responsive, accessible photo background engine built for the music player module at `#/music`.

---

## Licensing & Ownership Note

All photos processed by this system belong solely to you. Never commit, upload, or distribute photos you do not own or hold a valid license to use. Image analysis runs 100% locally at build time (`scripts/build-backgrounds.mjs`) and in the browser.

---

## How to Add or Update Photos

1. Drop your `.jpg`, `.jpeg`, `.png`, `.webp`, or `.avif` photos into `src/features/music-player/data/backgrounds/`.
2. Run:
   ```sh
   npm run backgrounds
   ```
   This processes any new or modified photos (via SHA-256 hash idempotency), writes optimised responsive WebP variants (`640`, `1080`, `1920`, `2560` wide) plus base64 LQIP blur placeholders into `public/music-player/backgrounds/`, extracts a 5-colour palette, computes brightness/warmth/saturation/contrast/busyness, auto-tags mood and time-of-day (`day` / `sunset` / `night`), and updates `src/features/music-player/data/backgrounds.manifest.json`.

---

## Editing Captions, Tags, & Exclusions (`backgrounds.tags.json`)

Edit `src/features/music-player/data/backgrounds.tags.json` under `overrides`:

```json
{
  "overrides": {
    "my-photo.jpg": {
      "caption": "Rainy Evening Walk",
      "genreHints": ["lofi", "romantic"],
      "tags": ["calm", "sunset"],
      "exclude": false
    }
  }
}
```
Re-run `npm run backgrounds` to merge changes into the manifest.

---

## Editing Song-to-Photo Theme Rules (`themeRules.js`)

Edit `src/features/music-player/backgrounds/themeRules.js` to customize which photo attributes (`preferredTags`, `preferredTime`, `preferredWarmth`, `targetBrightness`, `targetEnergy`) match each genre or mood (`lofi`, `chill`, `acoustic`, `rock`, `edm`, `romantic`, `sad`, `classical`, `devotional`, etc.).

---

## Locking Photos, Reshuffling, & Visual Tuning

- **Lock Photo to Song**: Open **Now Playing -> Lock Photo** or **Song Info (`...`) -> Lock this photo to song** to pin a photo permanently across reshuffles and restarts.
- **Reshuffle Backgrounds**: Click **Reshuffle BG** inside Now Playing or **Settings -> Photo Backgrounds -> Reshuffle** to generate a new deterministic seed.
- **Settings Controls**: Enable/disable backgrounds, toggle subtle background behind the main library & mini player, switch between theme-matched shuffle and pure random, enable Beat/Bass Music Reactive mode (off by default on calm songs), toggle Ken Burns pan/zoom or Static background, and adjust **Intensity (0–100%)** and **Extra Blur (0–24px)**.
