/**
 * Screenshots every screen of the kiosk at its native 1920x1080: the attract
 * loop, every spine beat, every branch page, and one of each overlay.
 *
 * The app has no URLs of its own, but `?beat=<id>` opens directly on a beat
 * and the app publishes its beat list on `window.__KIOSK__.beats`, so the
 * walk follows the journey definition instead of a hand-kept list. `?still=1`
 * holds every sequence in its final state so a capture is never mid-animation.
 * Auth is pre-seeded rather than typed on the keypad.
 *
 *   node scripts/shots.mjs [baseUrl] [outDir]
 *   CONTRAST=high node scripts/shots.mjs ...     the high-contrast set
 *   ONLY=2.4,gokulam node scripts/shots.mjs ...  just these beats
 */
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:5173/';
const OUT = process.argv[3] || 'shots';
const CONTRAST = process.env.CONTRAST === 'high';
const ONLY = process.env.ONLY?.split(',').filter(Boolean);

mkdirSync(OUT, { recursive: true });

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addInitScript(() => sessionStorage.setItem('nd-kiosk-auth', 'true'));

const page = await context.newPage();
const failures = [];
const errors = [];
page.on('requestfailed', (r) => failures.push(r.url()));
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

const query = (params) => {
  const q = new URLSearchParams({ still: '1', ...(CONTRAST ? { contrast: 'high' } : {}), ...params });
  return `${BASE}?${q}`;
};
const suffix = CONTRAST ? '-hc' : '';
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');

async function shot(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  const file = `${OUT}/${name}${suffix}.png`;
  await page.screenshot({ path: file });
  console.log(file);
}

// The attract loop, then the beat list the app itself publishes.
await page.goto(query({}), { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__KIOSK__?.beats?.length > 0);
const beats = await page.evaluate(() => window.__KIOSK__.beats);
if (!ONLY) await shot('00-attract');

let n = 0;
for (const beat of beats) {
  n += 1;
  if (ONLY && !ONLY.includes(beat.id)) continue;
  await page.goto(query({ beat: beat.id }), { waitUntil: 'networkidle' });
  await page.waitForSelector(`[data-beat="${beat.id}"]`);
  const name = `${String(n).padStart(2, '0')}-${beat.branchOf ? 'branch' : 'beat'}-${slug(beat.id)}-${beat.template.toLowerCase()}`;
  await shot(name);

  // One of each overlay, where the journey first offers it.
  if (!ONLY && beat.id === '2.4') {
    await page.getByRole('button', { name: 'Read the story' }).click();
    await shot(`${name}--detail-sheet`);
    await page.getByRole('button', { name: 'Close' }).last().click();
    await page.getByRole('button', { name: 'Enlarge the photograph' }).first().click();
    await shot(`${name}--lightbox`);
  }
  if (!ONLY && beat.id === '4.3') {
    await page.locator('ol button').first().click();
    await shot(`${name}--patasala-sheet`);
  }
  if (!ONLY && beat.id === '5.3') {
    await page.locator('main ul button').first().click();
    await shot(`${name}--centre-sheet`);
    await page.getByRole('button', { name: 'See on the map' }).click();
    await page.waitForSelector('[data-map-overlay]');
    await page.waitForTimeout(1500);
    await shot(`${name}--map`);
  }
  if (!ONLY && beat.id === '7.5') {
    await page.locator('[data-qr]').first().click();
    await shot(`${name}--qr-enlarged`);
  }
}

if (errors.length) {
  console.error('\nPAGE ERRORS:');
  [...new Set(errors)].forEach((e) => console.error('  ' + e));
}
if (failures.length) {
  console.error('\nFAILED REQUESTS:');
  failures.forEach((u) => console.error('  ' + u));
} else {
  console.log('\nNo failed requests.');
}

await browser.close();
process.exit(errors.length || failures.length ? 1 : 0);
