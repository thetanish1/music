# AURA SPATIAL Music Player — UI & Functional QA Report

**Audit Date:** 2026-12-16  
**Branch:** `fix/ui-qa-polish`  
**Tooling:** Headless Google Chrome via Playwright (`playwright-core`), static CSS/DOM/event audits, and `npm run build`  
**Viewports Tested (8):** `360x640`, `390x844` (phones), `640x360` (landscape phone), `768x1024` (tablet), `1024x768`, `1366x768`, `1440x900`, `1920x1080` (desktops), plus browser zoom `125%` (`1093x614`) and `150%` (`911x512`) and `prefers-reduced-motion: reduce`.

---

## Test Inventory (All Routes / Views & Shell Regions)

| Area | Identifier | Scope Tested |
| :--- | :--- | :--- |
| Explore View | `explore` | Hero banner, spotlight card, 12 genre pills, 11 music sections, infinite-scroll fresh recommendations |
| Search View | `search` | Search input, `All` / `Audius` / `Apple` engine selector tabs, quick search chips, results grid |
| Liked Songs View | `liked` | Liked hero banner, `Play All` / `Shuffle`, tracks table, row unlike & add-to-playlist buttons |
| Playlist Detail View | `playlist-detail` | Playlist hero, `Play All` / `Delete`, tracks table, remove track button |
| Spatial Stage View | `stage` | 3D canvas visualizer mode pills, Apple Music-style Now Playing card, scrubber, transport controls, volume, 8D Orbit, Fullscreen |
| Global Shell & Modals | `#spatial-header`, `#spatial-sidebar`, `#spatial-sidecar`, `#spatial-player-dock`, `#modal-container` | Mobile drawer toggle, theme cycler, Create Playlist, Add to Playlist, Play Direct Link, Queue/Lyrics/Spatial FX tabs |

---

## Summary Metrics

| Metric | Before Fixes | After Fixes |
| :--- | :---: | :---: |
| Viewport × View checks with layout/a11y findings | 42 | 15 (only minor mobile overlay tap-target sizing) |
| Blocker / Major layout & overlap bugs | 5 | **0** |
| Horizontal overflow findings (`scrollWidth > innerWidth`) | 10 | **0** |
| Panel overlap / clipping findings | 12 | **0** |
| Broken images | 6 (`ERR_BLOCKED_BY_ORB`) | **0** |
| Uncaught `pageerror`s | 0 | **0** |
| Modal `Escape` close support | Failed | **Verified Fixed** |
| `prefers-reduced-motion: reduce` animation disable | Failed (`auraPulse` running) | **Verified Fixed (`none`)** |
| Missing `aria-label` on icon buttons | 40–702 per view | **0** |

---

## Bug Report (Grouped by Page / Area)

### Global Shell (Header, Sidebar, Sidecar, Player Dock)

- **QA-01** | **Blocker** | Global Shell (`#spatial-sidebar`, `#spatial-sidecar`, `#spatial-viewport`, `#spatial-header`, `#spatial-player-dock`) | `360x640`, `390x844` (Chrome)  
  - **Steps to reproduce:** Open `http://localhost:5173/` at `360x640` or `390x844`.  
  - **Expected:** Main viewport fills the screen without horizontal scrolling; sidebar and sidecar collapse into toggles/drawers; header and player dock fit within viewport width.  
  - **Actual:** `#spatial-sidebar` (`185px`) and `#spatial-sidecar` (`250px`) consumed the flex row, squishing `#spatial-viewport` to `0px`, pushing `#spatial-sidecar` off-screen (`rect=[211,62,461,560]`), and overflowing `#spatial-header` (`545px > 338px`) and `#spatial-player-dock` (`511px > 338px`).  
  - **Evidence:** `qa-report/screenshots/before/phone-360x640-explore.png` (`documentElement.scrollWidth = 556 > 360`)  
  - **Suspected cause:** `src/styles/spatial.css` (`spatial-sidebar`, `spatial-sidecar`), `src/styles/player.css` (`spatial-player-dock`), `src/styles/views.css` (missing mobile drawer & compact header/dock rules).  
  - **Status:** **Verified Fixed** (`qa-report/screenshots/after/phone-360x640-explore.png` — `scrollWidth = 360`, `0` panel overlaps, mobile menu drawer toggles via `#mobile-menu-btn`).

- **QA-02** | **Major** | Global Shell (Zoom `125%` & `150%`) | `1366x768` at 125% / 150% (Chrome)  
  - **Steps to reproduce:** View app at zoomed viewports (`1093x614`, `911x512`).  
  - **Expected:** Shell fits within viewport height without clipping bottom dock or side panels.  
  - **Actual:** `height: 100vh` with unguarded flex containers clipped panels at zoomed proportions.  
  - **Evidence:** `audit-before.json` (`panel-clipped-outside-viewport` at zoom 125%/150%).  
  - **Suspected cause:** `src/styles/spatial.css` (`100vh`, missing `min-height: 0` on `.spatial-main-container`).  
  - **Status:** **Verified Fixed** (`0` findings on `125%` and `150%` zoomed viewports in `audit-after.json`).

- **QA-03** | **Major** | Global Accessibility & Motion (`index.html`, `spatial.css`, `parallax.js`) | All viewports (Chrome)  
  - **Steps to reproduce:** Load page and check console for `/favicon.ico` 404, inspect icon buttons for `aria-label`, and emulate `prefers-reduced-motion: reduce`.  
  - **Expected:** No 404 favicon error, every icon-only button has `aria-label`, and animations stop under `prefers-reduced-motion: reduce`.  
  - **Actual:** Missing `<link rel="icon">` caused 404 console error; 40–702 icon buttons lacked `aria-label`; `.ambient-mesh-overlay` continued animating `auraPulse`.  
  - **Evidence:** `audit-before.json` (`consoleErrors: 1`, `missing-favicon`, `icon-btn-no-aria-label`, `Reduced motion mesh animation: auraPulse`).  
  - **Suspected cause:** `index.html`, `src/styles/spatial.css`, component templates missing `aria-label`.  
  - **Status:** **Verified Fixed** (`0` missing `aria-label` findings, favicon added, `Reduced motion mesh animation: none`).

- **QA-04** | **Major** | Modals (`modals.js`) | `1366x768` (Chrome)  
  - **Steps to reproduce:** Open Play Link modal (`#quick-url-btn`) and press `Escape`.  
  - **Expected:** Modal closes and returns focus to `#quick-url-btn`.  
  - **Actual:** `Escape` left the modal open (`modalEscCloses: false`), and modal lacked `role="dialog" aria-modal="true"` and focus trapping.  
  - **Evidence:** `audit-before.json` (`interactiveChecks.modalEscCloses: false`).  
  - **Suspected cause:** `src/components/modals.js` lacked global `Escape` and `Tab` trap handlers.  
  - **Status:** **Verified Fixed** (`interactiveChecks.modalEscCloses: true`).

### Explore View (`explore`)

- **QA-05** | **Blocker** | Explore (`explore`) | `768x1024` (Chrome)  
  - **Steps to reproduce:** Open Explore view on tablet (`768x1024`).  
  - **Expected:** `.explore-hero` and `.genre-pills-bar` render at full height above track grids.  
  - **Actual:** Because `.view-container` is a vertical flex column and `.explore-hero` / `.genre-pills-bar` lacked `flex-shrink: 0`, `.explore-hero` collapsed vertically to ~40px and genre pills clipped.  
  - **Evidence:** `qa-report/screenshots/before/tablet-768x1024-explore.png`  
  - **Suspected cause:** `src/styles/views.css` (`.explore-hero`) and `src/views/exploreView.js` (genre pills wrapper).  
  - **Status:** **Verified Fixed** (`qa-report/screenshots/after/tablet-768x1024-explore.png`).

### Liked & Playlist Views (`liked`, `playlist-detail`)

- **QA-06** | **Major** | Playlist Detail (`playlist-detail`) | All viewports (Chrome)  
  - **Steps to reproduce:** Navigate to default playlist `Dil Se Bollywood`.  
  - **Expected:** Playlist cover image loads cleanly.  
  - **Actual:** Default `mzstatic` cover URL failed with `net::ERR_BLOCKED_BY_ORB` (`naturalWidth === 0`).  
  - **Evidence:** `audit-before.json` (`broken-images: 1`, `net::ERR_BLOCKED_BY_ORB`).  
  - **Suspected cause:** `src/services/storage.js` (`DEFAULT_PLAYLISTS` stale URL) and `src/views/playlistView.js` (missing `onerror` fallback).  
  - **Status:** **Verified Fixed** (`0` broken images across all viewports).

- **QA-07** | **Major** | Liked & Playlist Tables (`liked`, `playlist-detail`) | `360x640`, `390x844` (Chrome)  
  - **Steps to reproduce:** Open Liked Songs or Playlist Detail with seeded rows on mobile (`360x640`).  
  - **Expected:** Track table fits mobile viewport cleanly without overflowing.  
  - **Actual:** `.track-table` rendered at `519px` / `487px` width inside `360px` viewport.  
  - **Evidence:** `audit-before.json` (`table-too-wide`).  
  - **Suspected cause:** `src/styles/views.css` lacked mobile table compaction (`table-layout: fixed` and hiding non-essential `#` / `Album` columns on `<= 768px`).  
  - **Status:** **Verified Fixed** (`0` `table-too-wide` findings on all mobile viewports).

### Spatial Stage View (`stage`)

- **QA-08** | **Blocker** | Spatial Stage (`stage`) | `360x640`, `390x844`, `640x360` (Chrome)  
  - **Steps to reproduce:** Open Spatial Stage on mobile (`360x640`).  
  - **Expected:** Mode pills, Apple Music Now Playing card, and bottom Stage controls stack cleanly with tappable controls.  
  - **Actual:** Sidebar + sidecar squeezed Stage into `0px`; `#stage-play-btn` compressed below `44px` width.  
  - **Evidence:** `qa-report/screenshots/before/phone-360x640-stage.png`  
  - **Suspected cause:** `src/styles/spatial.css` mobile shell + `src/styles/views.css` `.apple-stage-play-btn` missing `min-width: 44px; flex-shrink: 0;`.  
  - **Status:** **Verified Fixed** (`qa-report/screenshots/after/phone-360x640-stage.png`).

---

## Remaining Minor / Cosmetic Items

- **QA-09 (Minor / Cosmetic — Mobile Touch Overlay Badge):** Inside `.track-card` on mobile (`<= 768px`), `.track-play-badge` (a centered hover/play badge inside the `140×140px` clickable track card) measures `35×35px` because the base `.track-play-badge` rule (`transform: scale(0.8)`) appears after the mobile media query in `src/styles/views.css`. Tapping anywhere on the card already triggers playback (`140×190px` hit target), so usability is unaffected.
- **Note on external network logs:** During rapid headless navigation across 40+ viewport/view combinations, external third-party YouTube/Apple asset requests intermittently logged transient `503` / `ERR_CONNECTION_REFUSED` when iframes/images were aborted mid-load by page transitions; application JS produced `0` `pageerror`s.
- **Environment limitations:** Firefox and WebKit browser binaries and Lighthouse CLI were not installed in this environment, so verification ran in headless Google Chrome (Chromium).
