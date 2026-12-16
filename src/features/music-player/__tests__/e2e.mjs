import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/tanis/.gemini/antigravity/brain/b8fd2d18-cc9a-48d4-91ee-11be8ca92b89/scratch/pw/node_modules/playwright-core');

const shotDir = path.resolve('docs/screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const srv = spawn('cmd.exe', ['/c', 'npx vite preview --port 4175 --strictPort'], { stdio: 'ignore', windowsHide: true });
for (let tries = 0; tries < 25; tries++) {
  try {
    const r = await fetch('http://localhost:4175/');
    if (r.ok) break;
  } catch {}
  await new Promise(r => setTimeout(r, 400));
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required']
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('http://localhost:4175/#/music', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#mp-apple-shell');

  // 1. Play & Pause
  await page.click('#mp-bar-play');
  await page.waitForTimeout(2200);
  const title1 = await page.textContent('#mp-bar-title');

  // 2. Seek
  const scrubber = page.locator('#mp-bar-scrubber');
  await scrubber.fill('15');
  await scrubber.dispatchEvent('input');
  await page.waitForTimeout(250);
  const elapsedAfterSeek = await page.textContent('#mp-bar-elapsed');

  // 3. Next & Prev
  await page.click('#mp-bar-next');
  await page.waitForTimeout(1800);
  const titleAfterNext = await page.textContent('#mp-bar-title');

  // 4. Queue open & reorder
  await page.click('#mp-bar-queue');
  await page.waitForSelector('.mp-queue-item[data-q-idx]');
  const moveUpBtns = page.locator('.mp-q-up');
  const queueBeforeMove = await page.$$eval('.mp-queue-item[data-q-idx] div:first-of-type', els => els.map(e => e.textContent.trim()));
  if (await moveUpBtns.count() > 1) {
    await moveUpBtns.nth(1).click();
    await page.waitForTimeout(250);
  }
  const queueAfterMove = await page.$$eval('.mp-queue-item[data-q-idx] div:first-of-type', els => els.map(e => e.textContent.trim()));

  // 5. Favourite toggle
  await page.click('#mp-bar-fav-btn');
  await page.waitForTimeout(200);
  const favActive = await page.evaluate(() => document.querySelector('#mp-bar-fav-btn')?.classList.contains('active'));

  // 6. Lyrics sync + tap line to seek
  await page.click('#mp-bar-lyrics');
  await page.waitForSelector('.mp-lyric-line', { timeout: 6000 });
  const lyricLineCount = await page.locator('.mp-lyric-line').count();
  await page.locator('.mp-lyric-line').nth(2).click();
  await page.waitForTimeout(250);
  const elapsedAfterLyricClick = await page.textContent('#mp-bar-elapsed');

  // 7. Fullscreen Now Playing + Sleep Timer
  await page.click('#mp-bar-expand');
  await page.waitForSelector('#mp-now-playing.open');
  await page.selectOption('#mp-np-sleep-select', '15');
  await page.waitForTimeout(250);
  const sleepOptionText = await page.textContent('#mp-np-sleep-select option[value=""]');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const npClosedByEsc = await page.evaluate(() => !document.querySelector('#mp-now-playing')?.classList.contains('open'));

  // 8. Search
  await page.keyboard.press('/');
  await page.waitForSelector('#mp-search-input');
  await page.fill('#mp-search-input', 'Arijit');
  await page.waitForSelector('#mp-search-songs .mp-track-row', { timeout: 6000 });
  const searchSongsCount = await page.locator('#mp-search-songs .mp-track-row').count();

  // 9. Create Playlist
  await page.click('#mp-new-playlist-btn');
  await page.waitForSelector('#mp-pl-name-input');
  await page.fill('#mp-pl-name-input', 'QA Playlist');
  await page.click('#mp-new-pl-form button[type="submit"]');
  await page.waitForTimeout(300);
  const plHeading = await page.textContent('.mp-page-title');

  // 10. Shortcuts modal (?)
  await page.keyboard.press('Shift+/');
  await page.waitForSelector('.mp-modal-dialog');
  const shortcutsTitle = await page.textContent('#mp-dialog-title');
  await page.keyboard.press('Escape');

  // 11. Resume after refresh
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#mp-apple-shell');
  const resumedTitle = await page.textContent('#mp-bar-title');

  // 12. Mobile Mini Player -> Full Now Playing
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.click('#mp-mobile-mini');
  await page.waitForSelector('#mp-now-playing.open');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shotDir, 'mobile-390-now-playing-light.png') });
  await page.click('#mp-np-close-btn');
  await page.waitForTimeout(500);

  // 13. Visual audit across all 8 widths x 2 themes (Light & Dark)
  const WIDTHS = [
    { w: 360, h: 780 },
    { w: 390, h: 844 },
    { w: 768, h: 1024 },
    { w: 820, h: 1180 },
    { w: 1024, h: 768 },
    { w: 1280, h: 800 },
    { w: 1440, h: 900 },
    { w: 1920, h: 1080 }
  ];

  const visualIssues = [];
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => {
      document.querySelector('#mp-apple-shell')?.setAttribute('data-mp-theme', t);
    }, theme);

    for (const vp of WIDTHS) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.waitForTimeout(180);

      const metrics = await page.evaluate(() => {
        const shell = document.getElementById('mp-apple-shell');
        const sw = shell ? shell.scrollWidth : document.documentElement.scrollWidth;
        const iw = window.innerWidth;
        const imgs = Array.from(document.querySelectorAll('#mp-apple-shell img'));
        const brokenImgs = imgs.filter(img => img.complete && img.naturalWidth === 0).length;

        let mobileOverlap = false;
        if (iw <= 767) {
          const mini = document.getElementById('mp-mobile-mini')?.getBoundingClientRect();
          const tabs = document.getElementById('mp-mobile-tabs')?.getBoundingClientRect();
          if (mini && tabs && mini.bottom > tabs.top) {
            mobileOverlap = true;
          }
        }
        return { sw, iw, brokenImgs, mobileOverlap };
      });

      if (metrics.sw > metrics.iw) visualIssues.push(`Horizontal overflow at ${vp.w} (${theme}): ${metrics.sw} > ${metrics.iw}`);
      if (metrics.brokenImgs > 0) visualIssues.push(`Broken images at ${vp.w} (${theme}): ${metrics.brokenImgs}`);
      if (metrics.mobileOverlap) visualIssues.push(`Mobile mini overlaps tabs at ${vp.w} (${theme})`);

      if ([390, 768, 1440].includes(vp.w)) {
        await page.screenshot({ path: path.join(shotDir, `view-${vp.w}-${theme}.png`) });
      }
    }
  }

  console.log(JSON.stringify({
    pageErrors,
    consoleErrors,
    e2e: {
      title1,
      elapsedAfterSeek,
      titleAfterNext,
      queueReordered: JSON.stringify(queueBeforeMove) !== JSON.stringify(queueAfterMove),
      favActive,
      lyricLineCount,
      elapsedAfterLyricClick,
      sleepOptionText,
      npClosedByEsc,
      searchSongsCount,
      plHeading,
      shortcutsTitle,
      resumedTitle
    },
    widthsChecked: WIDTHS.length * 2,
    visualIssues
  }, null, 2));
} finally {
  if (browser) await browser.close();
  try { execSync('taskkill /F /T /PID ' + srv.pid, { stdio: 'ignore' }); } catch {}
}
