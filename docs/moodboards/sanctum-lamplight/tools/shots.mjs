/**
 * Captures the moodboard: screen.png and map.png at 1920x1080, board.png full page.
 *
 *   node docs/moodboards/sanctum-lamplight/tools/shots.mjs [screen|map|board ...]
 */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from '../../../../scripts/lib/browser.mjs';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jobs = {
  screen: { file: 'screen.html', png: 'screen.png', fullPage: false },
  map: { file: 'map.html', png: 'map.png', fullPage: false },
  board: { file: 'index.html', png: 'board.png', fullPage: true },
  'screen-hc': { file: 'screen.html', png: 'screen-high-contrast.png', fullPage: false, contrast: true },
};
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ['screen', 'screen-hc', 'map', 'board'];

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const requests = [];
page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) requests.push(r.url()); });
page.on('requestfailed', (r) => console.log('FAILED', r.url()));
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
for (const name of wanted) {
  const job = jobs[name];
  await page.goto(pathToFileURL(join(dir, job.file)).href);
  if (job.contrast) await page.evaluate(() => document.documentElement.setAttribute('data-contrast', 'high'));
  await page.evaluate(() => document.fonts.ready);
  const info = await page.evaluate(() => ({
    fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`),
    overflowX: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
    small: [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 18).length,
  }));
  await page.screenshot({ path: join(dir, job.png), fullPage: job.fullPage });
  console.log(name, JSON.stringify(info));
}
if (requests.length) console.log('NETWORK REQUESTS:', requests);
await browser.close();
