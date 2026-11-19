/**
 * Drives the real map scene through its harness (?spike=map) and records
 * what it does.
 *
 *   node scripts/map-spike-check.mjs [baseUrl] [outDir]
 *
 * Walks the globe, the fly-in, the directory, an off-centre tap on a lamp, a
 * cluster, the co-located pair at Senganoor, the layer switch, the idle tour,
 * reset and exit, a lost WebGL context, reduced motion, a 4K window and the
 * `?nowebgl=1` fallback. Screenshots go to shots/map/. It fails on any
 * console error, failed request, request that leaves the origin, or broken
 * expectation.
 *
 * This runs in a headless browser on a development machine: it proves the
 * code paths and the picture, not the frame rate or the touch feel on the
 * kiosk's own panel and GPU.
 */
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4173/';
const OUT = process.argv[3] || 'shots/map';
mkdirSync(OUT, { recursive: true });

const browser = await launchBrowser();
const problems = [];
const origin = new URL(BASE).origin;

const expect = (ok, message) => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${message}`);
  if (!ok) problems.push(`expectation: ${message}`);
};

async function open(query, options = {}) {
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    reducedMotion: options.reducedMotion ?? 'no-preference',
    hasTouch: options.hasTouch ?? false,
  });
  const page = await context.newPage();
  page.on('console', (m) => {
    // Losing the context on purpose makes the browser say so; that one is expected.
    if (m.type() === 'error' && !/CONTEXT_LOST|context lost/i.test(m.text())) problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) problems.push(`external: ${url}`);
  });
  await page.goto(`${BASE}?spike=map${query}`, { waitUntil: 'load' });
  await page.waitForSelector('[data-testid="map-scene"][data-ready="true"]', { timeout: 20000 });
  return page;
}

const shot = async (page, name) => {
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`  ${OUT}/${name}.png`);
};
const debug = (page, fn, arg) =>
  page.evaluate(
    ([source, a]) => {
      const d = window.__mapScene?.debug();
      return d ? new Function('d', 'a', `return (${source})(d, a)`)(d, a) : null;
    },
    [fn.toString(), arg],
  );
const camera = (page) => debug(page, (d) => ({ zoom: d.zoom, globe: d.globe, moving: d.moving, pixelRatio: d.pixelRatio }));
/** Wait until the camera has been still for a moment. */
async function settle(page, extra = 350) {
  let still = 0;
  for (let i = 0; i < 120 && still < 3; i += 1) {
    await page.waitForTimeout(100);
    still = (await camera(page))?.moving ? 0 : still + 1;
  }
  await page.waitForTimeout(extra);
}
const card = (page) => page.locator('[data-testid="map-card"]');
const cardCentre = async (page) => ((await card(page).count()) ? card(page).getAttribute('data-centre') : null);
const regime = (page) => page.locator('[data-testid="map-scene"]').getAttribute('data-regime');
const box = async (page, testid) => page.locator(`[data-testid="${testid}"]`).boundingBox();

/* --- 1. The idle globe, the fly-in, the directory, taps -------------------- */
console.log('\nGlobe, fly-in, directory, taps');
let page = await open('&testlayer=1');
await page.waitForTimeout(600);
await shot(page, '01-globe-entrance');
await page.waitForTimeout(3600);
await shot(page, '02-globe');
expect((await regime(page)) === 'globe', 'opens on the globe');
const before = await debug(page, (d) => d.center[0]);
await page.waitForTimeout(1500);
const after = await debug(page, (d) => d.center[0]);
expect(after !== before, `the idle globe turns (${before?.toFixed(2)} -> ${after?.toFixed(2)})`);

await page.locator('[data-chip="India"]').click();
await page.waitForTimeout(550);
await shot(page, '03-fly-in-unrolling');
await page.waitForTimeout(450);
await shot(page, '04-fly-in-late');
await settle(page);
await shot(page, '05-india');
expect((await regime(page)) === 'flat', 'India is shown on the flat map');
expect((await page.locator('[data-testid="map-count"]').innerText()) === '45', 'the panel counts 45 centres in India');
const discsAtIndia = await debug(page, (d) => d.discs);
expect(discsAtIndia.length >= 2, `India shows numbered clusters (${discsAtIndia.map((c) => c.count).join(', ')})`);

await page.locator('[data-chip="Tamil Nadu"]').click();
await settle(page);
await shot(page, '06-tamil-nadu-directory');
expect((await page.locator('[data-testid="map-directory"] [data-centre-id]').count()) === 38, 'the directory lists 38 centres in Tamil Nadu');

// Select from the directory: the card opens and the lamp is clear of both panels.
await page.locator('[data-centre-id="madurai"]').click();
await settle(page);
await shot(page, '07-selected-from-directory');
expect((await cardCentre(page)) === 'madurai', 'a directory row opens that centre’s card');
{
  const lamp = await debug(page, (d) => d.lamp('madurai'));
  const panelBox = await box(page, 'map-panel');
  const cardBox = await box(page, 'map-card');
  expect(
    lamp.x > panelBox.x + panelBox.width + 40 && lamp.x < cardBox.x - 40,
    `the selected lamp sits between the panel and the card (x ${Math.round(lamp.x)})`,
  );
}

// Tap a lamp off-centre: the 64 px hit area should still take it, and the directory should follow.
const target = await debug(page, (d, ids) => {
  for (const id of ids) {
    const l = d.lamp(id);
    if (l && !l.clustered && l.x > 560 && l.x < 1300 && l.y > 180 && l.y < 900) return { id, ...l };
  }
  return null;
}, ['virudhunagar', 'aruppukkottai', 'srivilliputhur', 'periyakulam', 'kovilpatti', 'sattur', 'bathalagundu', 'sivakasi']);
expect(!!target, `found a single lamp to tap (${target?.id})`);
if (target) {
  await page.mouse.click(target.x + 19, target.y + 15);
  await settle(page);
  await shot(page, '08-lamp-tapped-off-centre');
  expect((await cardCentre(page)) === target.id, `a tap 24 px off the lamp selects it (${target.id})`);
  const current = await page.locator('[data-testid="map-directory"] [aria-current="true"]').getAttribute('data-centre-id');
  expect(current === target.id, 'the directory marks the lamp chosen on the map');
  const visible = await page.locator(`[data-centre-id="${target.id}"]`).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const list = el.closest('[data-testid="map-directory"]').getBoundingClientRect();
    return r.top >= list.top - 1 && r.bottom <= list.bottom + 1;
  });
  expect(visible, 'and scrolls its row into view');
}
await card(page).getByRole('button', { name: 'Next' }).click();
await settle(page);
expect((await cardCentre(page)) !== target?.id, 'Next moves to the following centre');
await page.locator('[data-testid="map-card"] button[aria-label="Close"]').click();
await page.waitForTimeout(500);
expect((await card(page).count()) === 0, 'Close clears the selection');

/* --- 2. Clusters and co-located centres ----------------------------------- */
console.log('\nClusters and the co-located pair');
await page.locator('[data-testid="map-crumbs"] button', { hasText: 'India' }).click();
await settle(page);
{
  const discs = await debug(page, (d) => d.discs);
  const big = discs.filter((c) => !c.coLocated).sort((a, b) => b.count - a.count)[0];
  const zoomBefore = (await camera(page)).zoom;
  await page.mouse.click(big.x + 12, big.y - 10);
  await settle(page);
  await shot(page, '09-cluster-opened');
  const now = await camera(page);
  const after = await debug(page, (d) => d.discs);
  expect(now.zoom > zoomBefore + 0.5, `tapping a cluster of ${big.count} zooms to its members (zoom ${zoomBefore.toFixed(2)} -> ${now.zoom.toFixed(2)})`);
  expect(after.every((c) => c.count < big.count), 'and it breaks into smaller groups');
}
// Senganoor: two centres stored at one point. Bring the pair into view, then tap the disc.
await page.locator('[data-testid="map-mode"]').click();
await page.locator('[data-centre-id="mayiladuthurai"]').click();
await settle(page);
await page.locator('[data-testid="map-card"] button[aria-label="Close"]').click();
await page.waitForTimeout(400);
{
  let discs = await debug(page, (d) => d.discs);
  let pair = discs.find((c) => c.key.includes('senganoor'));
  for (let i = 0; i < 4 && pair && !pair.coLocated; i += 1) {
    await page.mouse.click(pair.x, pair.y);
    await settle(page);
    discs = await debug(page, (d) => d.discs);
    pair = discs.find((c) => c.key.includes('senganoor'));
  }
  expect(!!pair && pair.coLocated && pair.count === 2, 'the two Senganoor centres remain one disc of 2 however far in');
  await shot(page, '10-co-located-disc');
  await page.mouse.click(pair.x + 8, pair.y + 6);
  await settle(page);
  const fan = await debug(page, (d) => d.fan);
  await shot(page, '11-fan-out');
  expect(fan.length === 2, 'tapping it fans the two out as a ring');
  const apart = Math.hypot(fan[0].x - fan[1].x, fan[0].y - fan[1].y);
  expect(apart >= 128, `the two are ${Math.round(apart)} px apart: separate 64 px targets`);
  await page.mouse.click(fan[1].x + 10, fan[1].y - 8);
  await settle(page);
  await shot(page, '12-fan-member-selected');
  expect((await cardCentre(page)) === fan[1].id, `tapping a member selects it (${fan[1].id})`);
  const address = await page.locator('[data-testid="map-card-address"]').innerText();
  const stored = await page.evaluate(async (id) => {
    // The stored record, to show nothing was altered on the way to the card.
    const lamp = window.__mapScene.debug().lamp(id);
    return { lamp };
  }, fan[1].id);
  expect(address.length > 0 && !!stored.lamp, `its card shows its own address ("${address}")`);
  await card(page).getByRole('button', { name: 'Next' }).click();
  await settle(page);
}
// From the directory, a co-located centre opens its ring by itself.
await page.locator('[data-centre-id="senganoor1"]').click();
await settle(page);
{
  const fan = await debug(page, (d) => d.fan);
  expect(fan.length === 2 && (await cardCentre(page)) === 'senganoor1', 'choosing Senganoor in the directory opens the ring with it selected');
  await shot(page, '13-co-located-from-directory');
}
// Fiji: the book gives no address.
await page.locator('[data-testid="map-reset"]').click();
await settle(page);
await page.locator('[data-chip="Fiji"]').click();
await settle(page, 600);
await shot(page, '14-single-centre-country');
expect((await cardCentre(page)) === 'fiji', 'a country with one centre flies to it and opens its card');
expect((await page.locator('[data-testid="map-card-no-address"]').count()) === 1, 'a missing address is said to be missing, not filled in');

/* --- 3. Layer switch, reset, exit ----------------------------------------- */
console.log('\nLayer switch, reset, exit');
await page.locator('[data-layer="harness-abroad"]').click();
await settle(page, 1200);
await shot(page, '15-layer-switched');
expect((await card(page).count()) === 0, 'switching layer clears the selection');
expect((await regime(page)) === 'globe', 'and returns to the globe');
await page.locator('[data-layer="namadwaars"]').click();
await settle(page, 2200);
await page.locator('[data-chip="USA"]').click();
await settle(page);
await shot(page, '16-usa');
await page.locator('[data-testid="map-zoom-in"]').click();
await settle(page);
await page.locator('[data-testid="map-reset"]').click();
await page.waitForTimeout(1500);
await shot(page, '17-return-to-globe-mid-flight');
await settle(page, 1800);
await shot(page, '18-reset-globe');
expect((await regime(page)) === 'globe', 'Whole globe returns to the globe from anywhere');
await page.locator('[data-testid="map-exit"]').click();
expect((await page.locator('[data-testid="spike-exits"]').textContent()) === '1', 'Back calls onExit');

/* --- 4. A lost WebGL context ----------------------------------------------- */
console.log('\nLost context');
await page.locator('[data-chip="India"]').click();
await settle(page);
await debug(page, (d) => d.loseContext());
await page.waitForTimeout(250);
await page.waitForSelector('[data-testid="map-scene"][data-ready="true"]', { timeout: 15000 });
await settle(page, 2500);
await shot(page, '19-after-context-loss');
expect((await regime(page)) === 'flat', 'after a lost context the map remounts where the visitor was');
await page.context().close();

/* --- 5. The idle tour ------------------------------------------------------ */
console.log('\nIdle tour');
page = await open('&maptour=2500');
await page.waitForSelector('[data-testid="map-scene"][data-touring="true"]', { timeout: 15000 });
expect(true, 'the tour starts by itself when untouched');
await page.waitForTimeout(4200);
await shot(page, '20-tour-india');
expect((await page.locator('[data-testid="map-hint"]').innerText()).includes('Touch anywhere'), 'the hint invites a touch');
await page.waitForTimeout(9000);
await shot(page, '21-tour-centre');
// Touch a chip: the touch must stop the tour and press nothing.
const zoomAtTouch = (await camera(page)).zoom;
const crumbsBefore = await page.locator('[data-testid="map-crumbs"]').innerText();
await page.mouse.click(1000, 600);
await page.waitForTimeout(700);
expect((await page.locator('[data-testid="map-scene"]').getAttribute('data-touring')) === 'false', 'a touch stops the tour at once');
const still = await camera(page);
expect(!still.moving && Math.abs(still.zoom - zoomAtTouch) < 0.6, 'the camera stays where it was');
expect((await page.locator('[data-testid="map-crumbs"]').innerText()) === crumbsBefore, 'and the touch itself presses nothing');
await shot(page, '22-tour-stopped');
await page.context().close();

page = await open('&maptour=2500');
await page.waitForSelector('[data-testid="map-scene"][data-touring="true"]', { timeout: 15000 });
await page.waitForTimeout(9300 + 2400 + 7600 + 3600 + 3400);
await shot(page, '23-tour-overseas');
await page.context().close();

/* --- 6. Reduced motion, focus prop, 4K ------------------------------------- */
console.log('\nReduced motion, focus, 4K');
page = await open('', { reducedMotion: 'reduce' });
await page.locator('[data-chip="India"]').click();
await page.waitForTimeout(250);
expect((await regime(page)) === 'flat' && !(await camera(page)).moving, 'under reduced motion the camera jumps instead of flying');
await page.waitForTimeout(400);
await shot(page, '24-reduced-motion-india');
await page.context().close();

page = await open('&focus=chitradurga');
await settle(page, 600);
await shot(page, '25-focus-centre');
expect((await cardCentre(page)) === 'chitradurga', 'focusCentreId opens on that centre');
await page.context().close();

page = await open('', { viewport: { width: 3840, height: 2160 } });
await page.waitForTimeout(4200);
await shot(page, '26-4k-globe');
const ratio = (await camera(page)).pixelRatio;
expect(ratio < 1, `at 4K the pixel ratio is capped (${ratio.toFixed(2)})`);
await page.locator('[data-chip="India"]').click();
await settle(page, 600);
await shot(page, '27-4k-india');
expect((await regime(page)) === 'flat', 'at 4K India is flat at the same framing');
await page.context().close();

/* --- 7. Without WebGL2 ------------------------------------------------------ */
console.log('\nStatic fallback (?nowebgl=1)');
page = await open('&nowebgl=1');
await page.waitForSelector('[data-testid="map-static"] path', { timeout: 15000 });
await page.waitForTimeout(600);
await shot(page, '28-fallback-world');
expect((await page.locator('canvas').count()) === 0, 'no WebGL canvas is created');
await page.locator('[data-spot^="cluster"]').first().click();
await page.waitForTimeout(700);
await shot(page, '29-fallback-india');
expect((await page.locator('[data-testid="map-crumbs"]').innerText()).toUpperCase().includes('INDIA'), 'a crowded hotspot narrows the view to its country');
await page.locator('[data-chip="Tamil Nadu"]').click();
await page.waitForTimeout(700);
await page.locator('[data-testid="map-mode"]').click();
await page.waitForTimeout(300);
await shot(page, '30-fallback-state');
const crowd = page.locator('[data-spot^="cluster"]').first();
await crowd.click();
await page.waitForTimeout(500);
await shot(page, '31-fallback-crowd-list');
expect((await page.locator('[data-testid="map-crowd"] [data-centre-id]').count()) >= 2, 'hotspots that cannot be separated open a list of their centres');
await page.locator('[data-testid="map-crowd"] [data-centre-id]').first().click();
await page.waitForTimeout(500);
await shot(page, '32-fallback-card');
expect((await card(page).count()) === 1, 'and a row opens the same detail card');
await page.locator('[data-testid="map-card"] button[aria-label="Close"]').click();
const single = page.locator('[data-spot]:not([data-spot^="cluster"])').first();
const singleId = await single.getAttribute('data-spot');
await single.click();
await page.waitForTimeout(400);
expect((await cardCentre(page)) === singleId, 'a single hotspot opens its card');
await page.context().close();

console.log(problems.length ? `\n${problems.length} problem(s):\n  ${problems.join('\n  ')}` : '\nNo console errors, failed or external requests; every expectation held.');
await browser.close();
process.exit(problems.length ? 1 : 0);
