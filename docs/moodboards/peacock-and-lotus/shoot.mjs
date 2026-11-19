/**
 * Captures screen.png, map.png (1920x1080) and board.png (full page) from the built pages.
 *
 *   node docs/moodboards/peacock-and-lotus/shoot.mjs [screen|map|board ...]
 *
 * Also checks that both faces carry the transliteration diacritics and that
 * nothing on the two fixed screens overflows the 1920x1080 canvas.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from '../../../scripts/lib/browser.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const want = process.argv.slice(2);
const jobs = [
  { name: 'screen', file: 'screen.html', fullPage: false },
  { name: 'map', file: 'map.html', fullPage: false },
  { name: 'screen-high-contrast', file: 'screen.html', fullPage: false, high: true },
  { name: 'board', file: 'index.html', fullPage: true },
].filter((j) => want.length === 0 || want.includes(j.name));

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const requests = [];
page.on('request', (r) => {
  if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) requests.push(r.url());
});

for (const job of jobs) {
  await page.goto(pathToFileURL(join(here, job.file)).href);
  if (job.high) await page.evaluate(() => document.documentElement.setAttribute('data-contrast', 'high'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  if (!job.fullPage) {
    const report = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('svg') && el.tagName !== 'svg') continue;
        if (el.closest('.sprite')) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const cs = getComputedStyle(el);
        const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (text && parseFloat(cs.fontSize) < 18) out.push(`small text ${cs.fontSize}: ${el.textContent.trim().slice(0, 40)}`);
        if (text && (r.right > 1920 - 40 || r.bottom > 1080 - 40 || r.left < 0)) out.push(`near edge: ${el.textContent.trim().slice(0, 40)} ${Math.round(r.right)},${Math.round(r.bottom)}`);
        if (text && el.scrollWidth > el.clientWidth + 1 && cs.display !== 'inline') out.push(`overflow-x: ${el.textContent.trim().slice(0, 40)}`);
      }
      for (const el of document.querySelectorAll('.btn, .rail__item, .rail__tool, .seg div, .edge, .sheet__close, .door__zoom, .card__go')) {
        const r = el.getBoundingClientRect();
        if (r.width < 64 || r.height < 64) out.push(`touch target ${Math.round(r.width)}x${Math.round(r.height)}: ${el.className}`);
      }
      return out;
    });
    console.log(job.name, report.length ? report : 'layout checks pass');
  } else {
    const missing = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d');
      const miss = {};
      for (const fam of ['Young Serif', 'Anek Latin']) {
        miss[fam] = [];
        for (const ch of 'āīūṛṇśṣṭḍṃḥñṅĀĪŪŚṢ') {
          const w = ['monospace', 'cursive', 'fantasy'].map((fb) => {
            c.font = `40px "${fam}", ${fb}`;
            return c.measureText(ch).width;
          });
          if (!(w[0] === w[1] && w[1] === w[2])) miss[fam].push(ch);
        }
      }
      return miss;
    });
    console.log('diacritics missing:', JSON.stringify(missing));
  }
  await page.screenshot({ path: join(here, `${job.name}.png`), fullPage: job.fullPage });
  console.log('wrote', `${job.name}.png`);
}
console.log('network requests:', requests.length ? requests : 'none');
await browser.close();
