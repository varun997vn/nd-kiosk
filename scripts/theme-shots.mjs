/**
 * Screenshots the theme specimen (?spike=theme), the map spike and the legacy
 * home screen at 1920x1080, in the normal and high-contrast sets, and reports
 * any console error, failed request or request to another host.
 *
 *   npm run build && npm run preview -- --port 4174 --strictPort
 *   node scripts/theme-shots.mjs [baseUrl] [outDir]
 */
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4174/';
const OUT = process.argv[3] || 'shots/theme';
mkdirSync(OUT, { recursive: true });

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addInitScript(() => sessionStorage.setItem('nd-kiosk-auth', 'true'));

const problems = [];
const origin = new URL(BASE).origin;

async function open(query) {
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`${query}: console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${query}: page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`${query}: failed request ${r.url()}`));
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      problems.push(`${query}: external request ${url}`);
    }
  });
  await page.goto(BASE + query, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

for (const [name, query] of [
  ['specimen-tokens', '?spike=theme'],
  ['specimen-components', '?spike=theme&sheet=components'],
  ['specimen-tokens-hc', '?spike=theme&contrast=high'],
  ['specimen-components-hc', '?spike=theme&sheet=components&contrast=high'],
]) {
  const page = await open(query);
  await page.waitForTimeout(600);
  // The specimen must fit its sheet: anything that overflows the window is a layout fault.
  const overflow = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('main *')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && (r.bottom > 1080.5 || r.right > 1920.5)) {
        out.push(`${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).slice(0, 40)} to ${Math.round(r.right)},${Math.round(r.bottom)}`);
      }
    }
    return out.slice(0, 6);
  });
  overflow.forEach((o) => problems.push(`${name}: overflows the canvas: ${o}`));
  const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`));
  console.log(`${name}: fonts loaded: ${fonts.join(', ')}`);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await page.close();
}

// The motifs again at twice the size, to judge the drawing itself.
{
  const zoom = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await zoom.newPage();
  await page.goto(BASE + '?spike=theme', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.locator('main section').nth(2).screenshot({ path: `${OUT}/motifs-2x.png` });
  await zoom.close();
}

{
  const page = await open('?spike=map');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${OUT}/map-globe.png` });
  await page.locator('button:has-text("India")').first().click();
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${OUT}/map-india.png` });
  await page.close();
}

{
  const page = await open('');
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/legacy-attract.png` });
  await page.locator('[aria-label="Touch to explore"]').click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/legacy-home.png` });
  await page.close();
}

await browser.close();
if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  problems.forEach((p) => console.log('  ' + p));
  process.exit(1);
}
console.log('No console errors, failed requests or external requests.');
