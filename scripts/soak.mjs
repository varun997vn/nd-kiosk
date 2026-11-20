/**
 * Long unattended run of the kiosk in one page session, as on the real
 * kiosk: no reloads. Each cycle starts from the attract loop, walks the whole
 * spine with the Next plate, opens the map and closes it, then waits for the
 * inactivity reset to return to attract. It records JS heap size, DOM node
 * count, console errors, failed and external requests, and how long each
 * cycle took.
 *
 *   node scripts/soak.mjs [baseUrl] [minutes]        default 30 minutes
 *
 * Passes when there were no errors or external requests and the heap at the
 * end is within 25% of the heap after the first cycle (garbage-collected
 * before each reading). The idle thresholds are shortened with ?idle=8,14 so a
 * reset happens every cycle; everything else runs as in production.
 *
 * Waits use locator().waitFor(), never page.waitForSelector(): the latter
 * returns an element handle that DevTools keeps alive, which pins each
 * cycle's whole page tree and looks exactly like a leak in the app.
 *
 * This proves the code path does not leak or wedge in a headless browser. It
 * is not a substitute for a soak on the kiosk PC, its GPU and touch panel.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4173/';
const MINUTES = Number(process.argv[3] || 30);
const OUT = 'shots/soak';
// SOAK_SKIP=map or SOAK_SKIP=walk leaves a part out, to isolate a leak.
const SKIP = new Set((process.env.SOAK_SKIP || '').split(',').filter(Boolean));
mkdirSync(OUT, { recursive: true });

const browser = await launchBrowser({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addInitScript(() => sessionStorage.setItem('nd-kiosk-auth', 'true'));
const page = await context.newPage();

const origin = new URL(BASE).origin;
const errors = [];
const external = new Set();
const failed = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
page.on('requestfailed', (r) => failed.push(r.url()));
page.on('request', (r) => {
  const url = r.url();
  if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) external.add(url);
});

const cdp = await context.newCDPSession(page);
await cdp.send('Performance.enable');
async function sample() {
  await page.evaluate(() => globalThis.gc?.());
  await page.waitForTimeout(300);
  const { metrics } = await cdp.send('Performance.getMetrics');
  const get = (n) => metrics.find((m) => m.name === n)?.value ?? 0;
  return { heapMB: +(get('JSHeapUsedSize') / 1e6).toFixed(1), nodes: get('Nodes'), listeners: get('JSEventListeners') };
}

await page.goto(`${BASE}?idle=8,14`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__KIOSK__?.beats?.length > 0);
const spineLength = await page.evaluate(() => window.__KIOSK__.beats.filter((b) => !b.branchOf).length);

const cta = page.getByRole('button', { name: 'Touch to explore' });
const next = () => page.locator('main footer button').last();
const beatId = () => page.locator('[data-beat]').first().getAttribute('data-beat');

const rows = [];
const started = Date.now();
let cycle = 0;
while ((Date.now() - started) / 60000 < MINUTES) {
  cycle += 1;
  const t0 = Date.now();

  await cta.waitFor({ state: 'visible', timeout: 30000 });
  await cta.click();
  await page.locator('[data-beat]').first().waitFor();

  // Walk the spine. The Next plate on the last beat is "Begin again", so stop before it.
  let walked = SKIP.has('walk') ? spineLength : 1;
  while (walked < spineLength) {
    await next().click();
    await page.waitForTimeout(250);
    walked += 1;
  }
  const last = await beatId();

  // Open the map from the top bar, let the globe settle, then leave it.
  if (!SKIP.has('map')) {
  await page.getByRole('button', { name: 'Map', exact: true }).first().click();
  await page.locator('canvas.maplibregl-canvas').first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(3000);
  await page.getByTestId('map-exit').click();
  await page.waitForTimeout(500);
  }

  // Leave it untouched: the inactivity reset must bring back the attract loop.
  await cta.waitFor({ state: 'visible', timeout: 30000 });

  const m = await sample();
  rows.push({ cycle, seconds: Math.round((Date.now() - t0) / 1000), lastBeat: last, ...m });
  console.log(`cycle ${cycle}: ${rows.at(-1).seconds}s, heap ${m.heapMB} MB, ${m.nodes} nodes, ${m.listeners} listeners, last beat ${last}`);
  if (cycle === 1 || cycle % 10 === 0) await page.screenshot({ path: `${OUT}/cycle-${cycle}.png` });
}

await browser.close();

const first = rows[0];
const end = rows.at(-1);
const growth = first && end ? (end.heapMB - first.heapMB) / first.heapMB : 0;
const report = { base: BASE, minutes: MINUTES, cycles: rows.length, heapGrowth: +(growth * 100).toFixed(1), errors, external: [...external], failed, rows };
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));

console.log(`\n${rows.length} cycles in ${MINUTES} min; heap ${first?.heapMB} -> ${end?.heapMB} MB (${report.heapGrowth}%), nodes ${first?.nodes} -> ${end?.nodes}`);
console.log(`errors: ${errors.length}, failed requests: ${failed.length}, external hosts: ${external.size}`);
for (const e of [...new Set(errors)].slice(0, 10)) console.log(`  ${e}`);
const pass = errors.length === 0 && external.size === 0 && growth <= 0.25;
console.log(pass ? 'PASS' : 'FAIL');
process.exit(pass ? 0 : 1);
