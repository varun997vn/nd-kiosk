/**
 * Screenshots the boards: screen.png and map.png at 1920x1080, board.png full page.
 * Also checks, in the browser, that the display face really has the transliteration
 * diacritics (a glyph that falls back to another font measures differently).
 *
 *   node docs/moodboards/daylight-manuscript/capture.mjs [screen] [map] [board]
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from '../../../scripts/lib/browser.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const want = process.argv.slice(2);
const jobs = [
  { name: 'screen', file: 'screen.html', fullPage: false },
  { name: 'map', file: 'map.html', fullPage: false },
  { name: 'board', file: 'index.html', fullPage: true },
  { name: 'screen-high-contrast', file: 'screen.html', fullPage: false, contrast: 'high' },
].filter((job) => (want.length ? want.includes(job.name) : true) && existsSync(join(here, job.file)));

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
page.on('requestfailed', (r) => console.log('request failed:', r.url()));

for (const job of jobs) {
  await page.goto(pathToFileURL(join(here, job.file)).href);
  if (job.contrast) await page.evaluate((c) => document.documentElement.setAttribute('data-contrast', c), job.contrast);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const report = await page.evaluate(() => {
    const overflow = [...document.querySelectorAll('body *')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible')
      .map((el) => el.className || el.tagName)
      .slice(0, 5);
    const small = [...document.querySelectorAll('body *')]
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 18)
      .map((el) => `${el.tagName}.${el.className}: ${getComputedStyle(el).fontSize}`)
      .slice(0, 8);
    const page = { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight };
    return { overflow, small, page };
  });
  console.log(job.name, JSON.stringify(report));
  await page.screenshot({ path: join(here, `${job.name}.png`), fullPage: job.fullPage });
}

// Diacritics: each must be drawn by the named face, not by a fallback.
await page.goto(pathToFileURL(join(here, existsSync(join(here, 'index.html')) ? 'index.html' : 'screen.html')).href);
await page.evaluate(() => document.fonts.ready);
const missing = await page.evaluate(async () => {
  const need = [...'āīūṛṝḷṅñṭḍṇśṣḥṁṃĀĪŪŚṢṬḌṆ'];
  const out = {};
  for (const [family, style] of [['Cormorant Garamond', 'normal'], ['Cormorant Garamond', 'italic'], ['Noto Serif', 'normal']]) {
    await document.fonts.load(`${style} 600 40px "${family}"`, need.join(''));
    const ctx = document.createElement('canvas').getContext('2d');
    const width = (ch, fallback) => {
      ctx.font = `${style} 600 40px "${family}", ${fallback}`;
      return ctx.measureText(ch.repeat(8)).width;
    };
    out[`${family} ${style}`] = need.filter((ch) => width(ch, 'monospace') !== width(ch, 'fantasy') || width(ch, 'monospace') !== width(ch, 'cursive'));
  }
  return out;
});
console.log('diacritics missing:', JSON.stringify(missing));
await browser.close();
