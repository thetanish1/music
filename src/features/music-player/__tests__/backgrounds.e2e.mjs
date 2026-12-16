import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/tanis/.gemini/antigravity/brain/b8fd2d18-cc9a-48d4-91ee-11be8ca92b89/scratch/pw/node_modules/playwright-core');

const shotDir = path.resolve('docs/screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const srv = spawn('cmd.exe', ['/c', 'npx vite preview --port 4176 --strictPort'], { stdio: 'ignore', windowsHide: true });
for (let tries = 0; tries < 25; tries++) {
  try {
    const r = await fetch('http://localhost:4176/');
    if (r.ok) break;
  } catch {}
  await new Promise(r => setTimeout(r, 400));
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });

  await page.goto('http://localhost:4176/#/music', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#mp-apple-shell');

  // Open Fullscreen Now Playing and step through 6 distinct songs capturing screenshots
  await page.click('#mp-bar-expand');
  await page.waitForSelector('#mp-now-playing.open');
  await page.waitForTimeout(550);

  const songPairs = [];
  for (let i = 1; i <= 6; i++) {
    await page.waitForTimeout(900); // wait for crossfade & decode
    const info = await page.evaluate(() => {
      const title = document.querySelector('#mp-np-ui-host')?.innerText?.split('\n')?.find(l => l.trim().length > 0) || '';
      const activeImg = document.querySelector('#mp-np-bg-host .mp-bg-layer.active img');
      const scrim = document.querySelector('#mp-np-bg-host .mp-bg-scrim-layer');
      const rect = activeImg?.getBoundingClientRect();
      const parentRect = document.querySelector('#mp-np-bg-host')?.getBoundingClientRect();
      const noEdgeReveal = rect && parentRect
        ? rect.left <= parentRect.left + 1 && rect.right >= parentRect.right - 1 && rect.top <= parentRect.top + 1 && rect.bottom >= parentRect.bottom - 1
        : false;
      return {
        trackTitle: document.querySelector('#mp-np-artist-link')?.previousElementSibling?.textContent?.trim(),
        imgSrc: activeImg?.getAttribute('src') || '',
        imgComplete: activeImg?.complete && activeImg?.naturalWidth > 0,
        scrimBg: scrim?.style?.background || '',
        noEdgeReveal
      };
    });
    songPairs.push(info);
    await page.screenshot({ path: path.join(shotDir, `bg-song-${i}.png`) });
    if (i < 6) await page.click('#mp-np-next');
  }

  // Test Lock Photo & Song Info Now Showing
  await page.click('#mp-np-info-btn');
  await page.waitForSelector('.mp-modal-dialog');
  const nowShowingText = await page.textContent('.mp-dialog-body');
  await page.keyboard.press('Escape');

  // Visual checks at 360, 390, 768, 1024, 1280, 1440, 1920 in light & dark mode
  const WIDTHS = [
    { w: 360, h: 780 },
    { w: 390, h: 844 },
    { w: 768, h: 1024 },
    { w: 1024, h: 768 },
    { w: 1280, h: 800 },
    { w: 1440, h: 900 },
    { w: 1920, h: 1080 }
  ];
  const visualErrors = [];

  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.querySelector('#mp-apple-shell')?.setAttribute('data-mp-theme', t), theme);
    for (const vp of WIDTHS) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.waitForTimeout(160);
      const check = await page.evaluate(() => {
        const sw = document.getElementById('mp-now-playing')?.scrollWidth || 0;
        const iw = window.innerWidth;
        const activeLayer = document.querySelector('#mp-np-bg-host .mp-bg-layer.active');
        const activeOpacity = parseFloat(getComputedStyle(activeLayer).opacity || '0');
        return { overflow: sw > iw, activeOpacity };
      });
      if (check.overflow) visualErrors.push(`Overflow on Now Playing at ${vp.w} (${theme})`);
      if (check.activeOpacity < 0.05) visualErrors.push(`Invisible background at ${vp.w} (${theme})`);
    }
  }

  // 50-skip performance & memory leak test
  await page.setViewportSize({ width: 1280, height: 800 });
  const perfBefore = await page.evaluate(() => ({
    usedJSHeapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
    bgLayerCount: document.querySelectorAll('#mp-np-bg-host .mp-bg-layer').length
  }));

  const skipStart = performance.now();
  for (let s = 0; s < 50; s++) {
    await page.click('#mp-np-next');
    await page.waitForTimeout(35);
  }
  const skipElapsedMs = Math.round(performance.now() - skipStart);
  await page.waitForTimeout(400);

  const perfAfter = await page.evaluate(() => ({
    usedJSHeapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
    bgLayerCount: document.querySelectorAll('#mp-np-bg-host .mp-bg-layer').length
  }));

  console.log(JSON.stringify({
    pageErrors,
    consoleErrors,
    uniquePhotosIn6Songs: new Set(songPairs.map(p => p.imgSrc)).size,
    allComplete: songPairs.every(p => p.imgComplete),
    allNoEdgeReveal: songPairs.every(p => p.noEdgeReveal),
    hasNowShowingCredit: nowShowingText.includes('Now Showing Background'),
    widthsChecked: WIDTHS.length * 2,
    visualErrors,
    skip50: {
      elapsedMs: skipElapsedMs,
      perfBefore,
      perfAfter
    },
    songPairs
  }, null, 2));
} finally {
  if (browser) await browser.close();
  try { execSync('taskkill /F /T /PID ' + srv.pid, { stdio: 'ignore' }); } catch {}
}
