import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/tanis/.gemini/antigravity/brain/b8fd2d18-cc9a-48d4-91ee-11be8ca92b89/scratch/pw/node_modules/playwright-core');

const shotDir = path.resolve('docs/screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const srv = spawn('cmd.exe', ['/c', 'npx vite preview --port 4177 --strictPort'], { stdio: 'ignore', windowsHide: true });
for (let tries = 0; tries < 25; tries++) {
  try {
    const r = await fetch('http://localhost:4177/api/catalogue/status');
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
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto('http://localhost:4177/#/music', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#mp-apple-shell');

  // 1. Navigate to Search via sidebar search input
  await page.click('#mp-sidebar-search-input');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#mp-search-input');

  // 2. Search "arijit" -> hits local + live Apple iTunes Search + Audius via server proxy
  await page.fill('#mp-search-input', 'arijit');
  await page.waitForSelector('#mp-search-songs .mp-track-row', { timeout: 10000 });
  await page.waitForTimeout(1500);

  const songCount = await page.locator('#mp-search-songs .mp-track-row').count();
  const fullBadges = await page.locator('#mp-search-songs [data-playback-badge="full"]').count();
  const previewBadges = await page.locator('#mp-search-songs [data-playback-badge="preview"]').count();
  await page.screenshot({ path: path.join(shotDir, 'catalogue-search-arijit.png') });

  // 3. Test Paste a YouTube Link -> visible >= 200x200 dock
  await page.fill('#mp-yt-link-input', 'https://www.youtube.com/watch?v=BddP6PYo2gs');
  await page.click('#mp-yt-link-btn');
  await page.waitForSelector('#mp-yt-visible-dock:not(.hidden)', { timeout: 8000 });
  const ytBox = await page.locator('#mp-yt-visible-dock').boundingBox();
  await page.screenshot({ path: path.join(shotDir, 'catalogue-youtube-dock.png') });

  // 4. Test Settings Admin & Attribution + Local Track upload
  await page.click('#mp-settings-top-btn');
  await page.waitForSelector('#mp-admin-quota-status');
  await page.waitForTimeout(500);
  const quotaText = await page.textContent('#mp-admin-quota-status');

  // 5. Responsive horizontal-scroll check (390, 768, 1440)
  const overflowIssues = [];
  for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    if (scrollW > w) overflowIssues.push({ w, scrollW });
  }

  console.log(JSON.stringify({
    pageErrors,
    songCount,
    fullBadges,
    previewBadges,
    ytDockSize: ytBox ? { width: ytBox.width, height: ytBox.height } : null,
    quotaText,
    overflowIssues
  }, null, 2));
} finally {
  if (browser) await browser.close();
  try { srv.kill('SIGKILL'); } catch {}
}
