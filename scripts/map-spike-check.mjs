/**
 * Drives the real map scene through its harness (?spike=map) and records
 * what it does.
 *
 *   node scripts/map-spike-check.mjs [baseUrl] [outDir]
 *
 * Walks the changes of the map's UX review (docs/reviews/ux-ch5-map-2026-11-19.md)
 * as well as the original behaviours: the home globe and its counters, the
 * kiosk foot strip with "Back to ...", Home and Contrast, India with one disc
 * per state, a chosen state lit, the directory, an off-centre tap, clusters
 * and the co-located pair, label collisions, the zoom limits and the
 * "Nearest light" pill, the panel following the camera and the selection
 * (also during the idle tour), the tour's stop on a co-located centre, every
 * `initialView`, high contrast, a lost WebGL context, reduced motion, 4K and
 * the `?nowebgl=1` fallback. Screenshots go to shots/map/. It fails on any
 * console error, failed request, request that leaves the origin, or broken
 * expectation.
 *
 * This runs in a headless browser on a development machine with a mouse: it
 * proves the code paths and the picture, not the frame rate, glare or the
 * touch feel on the kiosk's own panel and GPU.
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
  if (options.early) await options.early(page);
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
const crumbs = async (page) => (await page.locator('[data-testid="map-crumbs"]').innerText()).replace(/\s+/g, ' ').trim().toUpperCase();
const discs = (page) => debug(page, (d) => d.discs);

/**
 * The label pass's promise: no two drawn labels touch, none is under the panel, the card or the
 * controls, and no word is said twice (a centre called Fiji under a country label FIJI).
 */
async function labelsClean(page, where) {
  const labels = await debug(page, (d) => d.labels);
  const furniture = await page.evaluate(() =>
    [...document.querySelectorAll('[data-map-obstacle]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute('data-testid'), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
    }),
  );
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const clashes = [];
  for (let i = 0; i < labels.length; i += 1) {
    for (let j = i + 1; j < labels.length; j += 1) if (hit(labels[i], labels[j])) clashes.push(`${labels[i].text} / ${labels[j].text}`);
    for (const f of furniture) if (f.x1 - f.x0 > 1 && hit(labels[i], f)) clashes.push(`${labels[i].text} under ${f.name}`);
  }
  const seen = new Map();
  const twice = [];
  for (const l of labels) {
    const key = l.text.toLowerCase();
    if (seen.has(key)) twice.push(l.text);
    seen.set(key, true);
  }
  expect(clashes.length === 0, `${where}: ${labels.length} labels, none touching another or the furniture${clashes.length ? ` (${clashes.join('; ')})` : ''}`);
  expect(twice.length === 0, `${where}: no word on the map twice${twice.length ? ` (${twice.join(', ')})` : ''}`);
}

/** A drag by hand across the map, from (x, y) by (dx, dy). */
async function drag(page, x, y, dx, dy) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 8 });
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await page.mouse.up();
}

/* --- 1. The home globe and the kiosk furniture ------------------------------- */
console.log('\nHome globe, counters, foot strip');
let page = await open('&kiosk=1&return=Namadwaars', {
  // The counters must never state a wrong number: held out of sight until the map has drawn.
  early: async (p) => {
    await p.waitForSelector('[data-testid="map-counters"] dd', { timeout: 20000 });
    const first = await p.locator('[data-testid="map-counters"] dd span').first().evaluate((el) => ({
      text: el.textContent,
      hidden: getComputedStyle(el).visibility === 'hidden',
    }));
    expect(first.hidden || first.text !== '0', `before the map has drawn the counter is hidden or already counting (${first.hidden ? 'hidden' : first.text})`);
  },
});
await page.waitForTimeout(600);
await shot(page, '01-globe-entrance');
await page.waitForTimeout(3600);
await shot(page, '02-globe');
expect((await regime(page)) === 'globe', 'opens on the globe');
expect((await page.locator('[data-testid="map-counters"] dd').first().innerText()) === '56', 'the counter has settled on 56');
{
  const center = await debug(page, (d) => d.center);
  expect(center[0] > 85 && center[0] < 125, `the home globe rests east of India so the Pacific arcs cross the face (lon ${center[0].toFixed(1)})`);
  const arcs = await debug(page, (d) => d.arcs);
  expect(arcs.shown < arcs.total, `arcs whose far end is behind the horizon are hidden (${arcs.shown} of ${arcs.total} shown)`);
  const hint = await box(page, 'map-hint');
  const panel = await box(page, 'map-panel');
  const controls = await box(page, 'map-controls');
  const middle = (panel.x + panel.width + controls.x) / 2;
  expect(Math.abs(hint.x + hint.width / 2 - middle) < 140, `the hint sits at the foot of the free map area (x ${Math.round(hint.x + hint.width / 2)})`);
  const exit = await page.locator('[data-testid="map-exit"]').innerText();
  expect(exit.trim() === 'Back to Namadwaars', `the way back reads "${exit.trim()}" at the far left of the foot strip`);
  const exitBox = await box(page, 'map-exit');
  const foot = await box(page, 'map-foot');
  expect(exitBox.x < 80 && exitBox.y > foot.y, 'and sits where Previous sits on every other screen');
  expect((await page.locator('[data-testid="map-home"]').count()) === 1, 'Home is in the foot strip');
  expect((await page.locator('[data-testid="map-contrast"]').count()) === 1, 'Contrast is in the foot strip');
  expect(controls.x > 1700 && controls.y > 300 && controls.y + controls.height < 800, 'the camera controls stand at the right edge at mid-height');
}
const before = await debug(page, (d) => d.center[0]);
await page.waitForTimeout(1500);
const after = await debug(page, (d) => d.center[0]);
expect(after !== before, `the idle globe turns (${before?.toFixed(2)} -> ${after?.toFixed(2)})`);
await labelsClean(page, 'home globe');
await page.locator('[data-testid="map-home"]').click();
expect((await page.locator('[data-testid="spike-homes"]').textContent()) === '1', 'Home calls onHome');

/* --- 2. India: one disc per state; a state chosen is lit --------------------- */
console.log('\nIndia and its states');
await page.locator('[data-chip="India"]').click();
await page.waitForTimeout(550);
await shot(page, '03-fly-in-unrolling');
await page.waitForTimeout(450);
await shot(page, '04-fly-in-late');
await settle(page, 700);
await shot(page, '05-india');
expect((await regime(page)) === 'flat', 'India is shown on the flat map');
expect((await page.locator('[data-testid="map-count"]').innerText()) === '44 centres', 'the panel counts 44 centres in India');
{
  const atIndia = await discs(page);
  const byState = Object.fromEntries(atIndia.filter((c) => c.region).map((c) => [c.region, c.count]));
  expect(
    atIndia.length === 3 && byState['Tamil Nadu'] === 37 && byState.Karnataka === 6 && byState.Kerala === 1,
    `India shows one disc per state, agreeing with the chips (${atIndia.map((c) => `${c.region ?? '?'} ${c.count}`).join(', ')})`,
  );
  const captions = (await debug(page, (d) => d.labels)).filter((l) => l.kind === 'caption').map((l) => l.text);
  expect(['Tamil Nadu', 'Karnataka', 'Kerala'].every((n) => captions.includes(n)), `each state disc carries its name (${captions.join(', ')})`);
  const chips = await page.locator('[data-testid="map-chips"] button').evaluateAll((els) =>
    els.map((el) => {
      const name = el.querySelector('span:not([class*="absolute"])');
      return { text: name.textContent, whole: name.scrollWidth <= name.clientWidth + 1 && !getComputedStyle(name).textOverflow.includes('ellipsis') };
    }),
  );
  expect(chips.length === 3 && chips.every((c) => c.whole) && chips[0].text === 'Tamil Nadu', `every state chip shows its whole name (${chips.map((c) => c.text).join(', ')})`);
  await labelsClean(page, 'India');
  // A state's disc is the same thing as its chip.
  const karnataka = atIndia.find((c) => c.region === 'Karnataka');
  await page.mouse.click(karnataka.x + 10, karnataka.y + 8);
  await settle(page, 600);
  await shot(page, '06a-karnataka-lit');
  expect((await crumbs(page)).endsWith('KARNATAKA'), `touching the Karnataka disc chooses Karnataka (${await crumbs(page)})`);
  const lit = await debug(page, (d) => ({
    focus: JSON.stringify(d.map.getFilter('state-focus')),
    veil: JSON.stringify(d.map.getFilter('state-veil')),
  }));
  expect(lit.focus.includes('Karnataka') && lit.veil.includes('!='), 'Karnataka is lit with map-region and the rest of India steps back');
  const set = await debug(page, (d, ids) => ids.map((id) => d.lamp(id)), ['madurai', 'ernakulam', 'hubbali']);
  const all = await discs(page);
  const outside = all.filter((c) => !c.states.includes('Karnataka'));
  expect(
    set[2] && !set[2].dim && (set[0]?.dim || set[0]?.clustered) && (set[1]?.dim || set[1]?.clustered) && outside.every((c) => c.dim),
    `lamps and discs outside Karnataka are set aside at 35%; Karnataka’s are not (${outside.filter((c) => !c.dim).length} outside left lit)`,
  );
}
await page.locator('[data-testid="map-crumbs"] button', { hasText: 'India' }).click();
await settle(page);
await page.locator('[data-chip="Tamil Nadu"]').click();
await settle(page, 600);
await shot(page, '06-tamil-nadu-directory');
expect((await page.locator('[data-testid="map-directory"] [data-centre-id]').count()) === 37, 'the directory lists 37 centres in Tamil Nadu');
await labelsClean(page, 'Tamil Nadu');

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
  const plate = (await debug(page, (d) => d.labels)).find((l) => l.kind === 'selected');
  expect(!!plate && plate.text === 'Madurai', 'the selected lamp is named on its plate');
  const cut = (await discs(page)).filter((c) => !c.cut && (c.x < 36 || c.y < 36 || c.x > 1884 || c.y > 1044));
  expect(cut.length === 0, 'no disc is drawn half out of the window');
  await labelsClean(page, 'Madurai selected');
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

/* --- 3. Clusters and co-located centres ------------------------------------- */
console.log('\nClusters and the co-located pair');
{
  const all = await discs(page);
  const big = all.filter((c) => !c.coLocated && !c.dim && !c.region).sort((a, b) => b.count - a.count)[0];
  const zoomBefore = (await camera(page)).zoom;
  await page.mouse.click(big.x + 12, big.y - 10);
  await settle(page);
  await shot(page, '09-cluster-opened');
  const now = await camera(page);
  const later = await discs(page);
  expect(now.zoom > zoomBefore + 0.5, `tapping a cluster of ${big.count} zooms to its members (zoom ${zoomBefore.toFixed(2)} -> ${now.zoom.toFixed(2)})`);
  expect(later.every((c) => c.count < big.count), 'and it breaks into smaller groups');
}
// Senganoor: two centres stored at one point. Bring the pair into view, then tap the disc.
// With geocoded coordinates (roadmap 4.3) a neighbour may also be too close to separate at the zoom
// limit (Sri Chaitanya Kuteeram, about 7 km away): it then shares the ring. What is asserted is the
// behaviour: both Senganoor rows stay in one co-located disc, and the ring holds every member.
if ((await page.locator('[data-testid="map-directory"]').count()) === 0) await page.locator('[data-testid="map-mode"]').click();
await page.locator('[data-centre-id="malaipattu"]').click();
await settle(page);
await page.locator('[data-testid="map-card"] button[aria-label="Close"]').click();
await page.waitForTimeout(400);
{
  let all = await discs(page);
  let pair = all.find((c) => c.key.includes('malaipattu'));
  for (let i = 0; i < 4 && pair && !pair.coLocated; i += 1) {
    await page.mouse.click(pair.x, pair.y);
    await settle(page);
    all = await discs(page);
    pair = all.find((c) => c.key.includes('malaipattu'));
  }
  const senganoors = pair?.key.split('+').filter((id) => id === 'malaipattu' || id === 'kalyanasrinivasa').length ?? 0;
  expect(!!pair && pair.coLocated && senganoors === 2, `the two centres stored at one point (Maharanyam) remain one co-located disc however far in (${pair?.key})`);
  await shot(page, '10-co-located-disc');
  await page.mouse.click(pair.x + 8, pair.y + 6);
  await settle(page);
  const fan = await debug(page, (d) => d.fan);
  await shot(page, '11-fan-out');
  expect(fan.length === pair.count && fan.length >= 2, `tapping it fans all ${pair.count} out as a ring (${fan.length})`);
  const apart = Math.hypot(fan[0].x - fan[1].x, fan[0].y - fan[1].y);
  expect(apart >= 128, `the two are ${Math.round(apart)} px apart: separate 64 px targets`);
  await page.mouse.click(fan[1].x + 10, fan[1].y - 8);
  await settle(page);
  await shot(page, '12-fan-member-selected');
  expect((await cardCentre(page)) === fan[1].id, `tapping a member selects it (${fan[1].id})`);
  const address = await page.locator('[data-testid="map-card-address"]').innerText();
  expect(address.length > 0, `its card shows its own address ("${address}")`);
  await labelsClean(page, 'fan member selected');
  await card(page).getByRole('button', { name: 'Next' }).click();
  await settle(page);
}
// From the directory, a co-located centre opens its ring by itself.
await page.locator('[data-centre-id="kalyanasrinivasa"]').click();
await settle(page);
{
  const fan = await debug(page, (d) => d.fan);
  expect(
    fan.some((f) => f.id === 'malaipattu') && fan.some((f) => f.id === 'kalyanasrinivasa') && (await cardCentre(page)) === 'kalyanasrinivasa',
    `choosing a co-located centre in the directory opens the ring with it selected (${fan.map((f) => f.id).join(', ')})`,
  );
  await shot(page, '13-co-located-from-directory');
  await labelsClean(page, 'co-located centre from the directory');
}

/* --- 4. Countries abroad ----------------------------------------------------- */
console.log('\nCountries abroad');
await page.locator('[data-testid="map-reset"]').click();
await settle(page);
expect((await crumbs(page)) === 'GLOBE', `"Whole globe" resets the breadcrumb (${await crumbs(page)})`);
await page.locator('[data-chip="Fiji"]').click();
await settle(page, 600);
await shot(page, '14-single-centre-country');
expect((await cardCentre(page)) === 'fiji', 'a country with one centre flies to it and opens its card');
expect((await page.locator('[data-testid="map-card-no-address"]').count()) === 1, 'a missing address is said to be missing, not filled in');
await labelsClean(page, 'Fiji');
await page.locator('[data-testid="map-reset"]').click();
await settle(page, 1200);
await page.locator('[data-chip="USA"]').click();
await settle(page);
await shot(page, '16-usa');
await labelsClean(page, 'USA');
{
  // Owner decision: where the panel names the USA, "Atlanta (USA)" is shown as "Atlanta" (src/map/names.ts).
  const words = await page.locator('.map-label').evaluateAll((els) => els.filter((e) => e.dataset.on === 'true').map((e) => e.textContent ?? ''));
  expect(!words.some((w) => w.endsWith('(USA)')), `under USA the map's names drop "(USA)" (${words.join(', ')})`);
  await page.locator('[data-testid="map-mode"]').click();
  const rows = await page.locator('[data-testid="map-directory"] [data-centre-id] .text-body').allInnerTexts();
  expect(rows.length > 0 && rows.includes('Atlanta') && !rows.some((r) => r.includes('(USA)')), `and so do the directory's rows (${rows.join(', ')})`);
  await page.locator('[data-centre-id="atlanta"]').click();
  await settle(page);
  const title = await page.locator('[data-testid="map-card-title"]').innerText();
  expect(title === 'Atlanta', `and the card's title, under the USA breadcrumb ("${title}")`);
  await shot(page, '16b-usa-atlanta');
  await page.locator('[data-testid="map-card"] button[aria-label="Close"]').click();
  await page.waitForTimeout(400);
  if ((await page.locator('[data-testid="map-directory"]').count()) > 0) await page.locator('[data-testid="map-mode"]').click();
}
await page.locator('[data-testid="map-reset"]').click();
await page.waitForTimeout(1500);
await shot(page, '17-return-to-globe-mid-flight');
await settle(page, 1800);
await shot(page, '18-reset-globe');
expect((await regime(page)) === 'globe', 'Whole globe returns to the globe from anywhere');
await page.locator('[data-testid="map-exit"]').click();
expect((await page.locator('[data-testid="spike-exits"]').textContent()) === '1', 'Back calls onExit');

/* --- 5. The camera's bounds, the way back to a light, the panel following ---- */
console.log('\nZoom limits, nearest light, the panel following the camera');
await page.locator('[data-chip="India"]').click();
await settle(page);
{
  for (let i = 0; i < 12; i += 1) {
    if ((await page.locator('[data-testid="map-zoom-in"]').getAttribute('aria-disabled')) === 'true') break;
    await page.locator('[data-testid="map-zoom-in"]').click();
    await settle(page, 150);
  }
  const deep = await camera(page);
  await shot(page, '33-max-zoom');
  expect(deep.zoom <= 9.25, `the camera stops at the fan-out level (zoom ${deep.zoom.toFixed(2)})`);
  expect((await page.locator('[data-testid="map-zoom-in"]').getAttribute('aria-disabled')) === 'true', '+ is disabled and dimmed at the limit');
  const inView = await debug(page, (d) => d.nearest);
  const pill = await page.locator('[data-testid="map-nearest"]').count();
  expect(inView === null || pill === 1, 'at the deepest zoom there is a light in view, or the way back to one');
  expect(!(await crumbs(page)).endsWith('GLOBE'), `the breadcrumb still names where the camera is (${await crumbs(page)})`);
  for (let i = 0; i < 12; i += 1) {
    if ((await page.locator('[data-testid="map-zoom-out"]').getAttribute('aria-disabled')) === 'true') break;
    await page.locator('[data-testid="map-zoom-out"]').click();
    await settle(page, 150);
  }
  await settle(page, 600);
  await shot(page, '34-min-zoom');
  const wide = await camera(page);
  expect(wide.globe && wide.zoom >= 2.5, `the camera pulls back no further than the home globe (zoom ${wide.zoom.toFixed(2)})`);
  expect((await page.locator('[data-testid="map-zoom-out"]').getAttribute('aria-disabled')) === 'true', '− is disabled at the limit');
  expect((await crumbs(page)) === 'GLOBE', `rolling up into the globe resets the breadcrumb (${await crumbs(page)})`);
}
// A drag that leaves no light in the free area offers the way back to the nearest.
await page.locator('[data-chip="India"]').click();
await settle(page);
await drag(page, 900, 500, 900, -150);
await settle(page, 900);
await shot(page, '35-nearest-light');
{
  const pill = page.locator('[data-testid="map-nearest"]');
  expect((await pill.count()) === 1, `with no light in view a "Nearest light" pill appears (${(await pill.count()) ? await pill.innerText() : 'none'})`);
  if (await pill.count()) {
    await pill.click();
    await settle(page, 700);
    expect((await page.locator('[data-testid="map-nearest"]').count()) === 0, 'and touching it brings a light back into view');
    expect((await crumbs(page)).includes('INDIA'), `the breadcrumb names the country the camera came back to (${await crumbs(page)})`);
    await shot(page, '36-nearest-light-followed');
  }
}
// A manual pan out of the chosen state steps the breadcrumb up one level.
await page.locator('[data-chip="Tamil Nadu"]').click();
await settle(page);
await drag(page, 1000, 200, 0, 650);
await settle(page, 600);
await drag(page, 1000, 200, 0, 650);
await settle(page, 900);
expect((await crumbs(page)) === 'GLOBE › INDIA' || (await crumbs(page)).endsWith('INDIA'), `panning out of Tamil Nadu steps the breadcrumb up to India (${await crumbs(page)})`);
await shot(page, '37-panned-out-of-state');
await page.context().close();

/* --- 6. Layer switch (harness-only second layer) ------------------------------ */
console.log('\nLayer switch');
page = await open('&testlayer=1');
await page.locator('[data-chip="India"]').click();
await settle(page, 600);
{
  const atIndia = await discs(page);
  expect(atIndia.length === 3 && atIndia.every((c) => c.region), 'with the layer switch along the top, India is still one disc per state');
}
await page.locator('[data-layer="harness-abroad"]').click();
await settle(page, 1200);
await shot(page, '15-layer-switched');
expect((await card(page).count()) === 0, 'switching layer clears the selection');
expect((await regime(page)) === 'globe', 'and returns to the globe');
await page.context().close();

/* --- 7. A lost WebGL context -------------------------------------------------- */
console.log('\nLost context');
page = await open('');
await page.locator('[data-chip="India"]').click();
await settle(page);
await debug(page, (d) => d.loseContext());
await page.waitForTimeout(250);
await page.waitForSelector('[data-testid="map-scene"][data-ready="true"]', { timeout: 15000 });
await settle(page, 2500);
await shot(page, '19-after-context-loss');
expect((await regime(page)) === 'flat', 'after a lost context the map remounts where the visitor was');
await page.context().close();

/* --- 8. The idle tour ----------------------------------------------------------- */
console.log('\nIdle tour');
page = await open('&maptour=2500');
await page.waitForSelector('[data-testid="map-scene"][data-touring="true"]', { timeout: 15000 });
expect(true, 'the tour starts by itself when untouched');
// The panel changes as each move sets off: early in the flight to India it already says India.
await page.waitForTimeout(900);
expect((await crumbs(page)).endsWith('INDIA'), `the panel names India as the camera sets off (${await crumbs(page)})`);
await page.waitForTimeout(3300);
await shot(page, '20-tour-india');
expect((await page.locator('[data-testid="map-hint"]').innerText()).includes('Touch anywhere'), 'the hint invites a touch');
await page.waitForTimeout(9000);
await shot(page, '21-tour-centre');
{
  const id = await cardCentre(page);
  const lamp = id ? await debug(page, (d, i) => d.lamp(i), id) : null;
  const plate = (await debug(page, (d) => d.labels)).find((l) => l.kind === 'selected');
  expect(!!id && !!lamp && !lamp.clustered && !!plate, `the tour's card points at a lamp that is drawn, ringed and named (${id})`);
  expect((await crumbs(page)).endsWith('TAMIL NADU'), `and the panel names its state (${await crumbs(page)})`);
}
// Touch the bare map: the touch stops the tour and presses nothing.
const zoomAtTouch = (await camera(page)).zoom;
const crumbsBefore = await crumbs(page);
await page.mouse.click(1000, 600);
await page.waitForTimeout(700);
expect((await page.locator('[data-testid="map-scene"]').getAttribute('data-touring')) === 'false', 'a touch stops the tour at once');
const still = await camera(page);
expect(!still.moving && Math.abs(still.zoom - zoomAtTouch) < 0.6, 'the camera stays where it was');
expect((await crumbs(page)) === crumbsBefore, 'and a touch on the bare map presses nothing');
await shot(page, '22-tour-stopped');
await page.context().close();

// A touch on a control during the tour stops the tour and also does what the control does.
page = await open('&maptour=2500');
await page.waitForSelector('[data-testid="map-scene"][data-touring="true"]', { timeout: 15000 });
await page.waitForTimeout(1500);
await page.locator('[data-chip="USA"]').click();
// Read at once: with ?maptour=2500 the tour itself comes back 2.5 s after the last touch.
await page.waitForTimeout(500);
expect(
  (await crumbs(page)).endsWith('USA') && (await page.locator('[data-testid="map-scene"]').getAttribute('data-touring')) === 'false',
  `during the tour, the USA chip stops it and opens the USA (${await crumbs(page)})`,
);
await page.context().close();

// The tour's centre stop on a co-located centre goes the directory's way: the pair fans out.
page = await open('&maptour=2500&tourcentre=kalyanasrinivasa');
await page.waitForSelector('[data-testid="map-scene"][data-touring="true"]', { timeout: 15000 });
{
  // Wait for the stop itself: the camera has arrived on the forced centre.
  let fan = [];
  for (let i = 0; i < 60; i += 1) {
    await page.waitForTimeout(400);
    fan = await debug(page, (d) => d.fan);
    if ((await cardCentre(page)) === 'kalyanasrinivasa' && fan.some((f) => f.id === 'malaipattu') && !(await camera(page)).moving) break;
  }
  await page.waitForTimeout(500);
  await shot(page, '21b-tour-co-located');
  expect(
    (await cardCentre(page)) === 'kalyanasrinivasa' && fan.some((f) => f.id === 'malaipattu'),
    `the tour selecting a co-located centre fans the pair out (${fan.length} in the ring)`,
  );
}
await page.context().close();

page = await open('&maptour=2500');
await page.waitForSelector('[data-testid="map-scene"][data-touring="true"]', { timeout: 15000 });
await page.waitForTimeout(9300 + 2400 + 7600 + 3600 + 3400);
await shot(page, '23-tour-overseas');
{
  const now = await crumbs(page);
  expect(now !== 'GLOBE' && !now.includes('INDIA'), `on its stop abroad the panel names the country (${now})`);
  await labelsClean(page, 'tour abroad');
}
await page.context().close();

/* --- 9. Each initialView -------------------------------------------------------- */
console.log('\ninitialView');
for (const [view, name, check] of [
  ['india', '38-view-india', async (p) => (await crumbs(p)).endsWith('INDIA') && (await discs(p)).filter((c) => c.region).length === 3],
  ['tamil-nadu', '39-view-tamil-nadu', async (p) => (await crumbs(p)).endsWith('TAMIL NADU') && (await p.locator('[data-testid="map-directory"]').count()) === 1],
  ['overseas', '40-view-overseas', async (p) => (await regime(p)) === 'globe' && (await debug(p, (d) => d.arcs.shown)) >= 3],
  ['globe', '41-view-globe', async (p) => (await regime(p)) === 'globe' && (await crumbs(p)) === 'GLOBE'],
]) {
  page = await open(`&view=${view}&return=Where%20the%20Name%20is%20sung`);
  await settle(page, 1800);
  await shot(page, name);
  expect(await check(page), `initialView="${view}" opens as it says (${await crumbs(page)})`);
  await page.context().close();
}

/* --- 10. High contrast reaches the map ------------------------------------------- */
console.log('\nHigh contrast');
page = await open('&kiosk=1');
await page.locator('[data-testid="map-contrast"]').click();
await page.waitForSelector('[data-testid="map-scene"][data-ready="true"]', { timeout: 15000 });
await settle(page, 1500);
await shot(page, '42-hc-globe');
{
  const layers = await debug(page, (d) => ({
    glow: !!d.map.getLayer('india-glow-wide'),
    coast: !!d.map.getLayer('coast'),
    halo: d.map.getPaintProperty('lamp-glow-0', 'circle-opacity'),
  }));
  expect(!layers.glow && layers.coast, 'in high contrast the map draws no glow round India and a coast line of its own');
  const haloNumbers = JSON.stringify(layers.halo).match(/-?\d+(\.\d+)?/g) ?? [];
  expect(haloNumbers.every((n) => Number(n) === 0), `and no lamp halo (${JSON.stringify(layers.halo)})`);
  expect((await page.locator('[data-testid="map-contrast"]').getAttribute('aria-pressed')) === 'true', 'Contrast shows itself pressed');
  const qr = await page.locator('[data-testid="map-qr"] svg path').first().evaluate((el) => getComputedStyle(el).fill);
  const tile = await page.locator('[data-testid="map-qr"] svg path').evaluateAll((els) => els.map((e) => e.getAttribute('fill')));
  expect(!tile.some((f) => /^#fff(fff)?$/i.test(f ?? '')), `the QR tile is not pure white in high contrast (${tile.join(' ')} / ${qr})`);
}
await page.locator('[data-chip="India"]').click();
await settle(page, 600);
await page.locator('[data-chip="Tamil Nadu"]').click();
await settle(page);
await page.locator('[data-centre-id="madurai"]').click();
await settle(page, 600);
await shot(page, '43-hc-selected');
{
  const ring = await page.locator('.map-ring-edge').evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: parseFloat(s.borderTopWidth), color: s.borderTopColor };
  });
  expect(ring.width >= 4.9 && /255, 255, 255/.test(ring.color), `the selection ring is 5 px and white (${ring.width}px ${ring.color})`);
}
await page.locator('[data-testid="map-contrast"]').click();
await page.waitForSelector('[data-testid="map-scene"][data-ready="true"]', { timeout: 15000 });
await settle(page, 800);
expect((await page.evaluate(() => document.documentElement.dataset.contrast ?? '')) === '', 'Contrast turns off again from the map');
expect((await cardCentre(page)) === 'madurai', 'and the visitor keeps their place and selection');
await page.context().close();

/* --- 11. Reduced motion, focus prop, 4K ------------------------------------------ */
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
expect((await crumbs(page)).endsWith('KARNATAKA'), `and the panel names its state (${await crumbs(page)})`);
await labelsClean(page, 'focus centre');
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
expect((await discs(page)).filter((c) => c.region).length === 3, 'and shows the same three state discs');
await page.locator('[data-chip="Tamil Nadu"]').click();
await settle(page);
await page.locator('[data-centre-id="madurai"]').click();
await settle(page, 600);
await shot(page, '27b-4k-selected');
await page.context().close();

/* --- 12. Without WebGL2 ----------------------------------------------------------- */
console.log('\nStatic fallback (?nowebgl=1)');
page = await open('&nowebgl=1');
await page.waitForSelector('[data-testid="map-static"] path', { timeout: 15000 });
await page.waitForTimeout(600);
await shot(page, '28-fallback-world');
expect((await page.locator('canvas').count()) === 0, 'no WebGL canvas is created');
expect((await page.locator('[data-testid="map-counters"] dd').first().innerText()) === '56', 'the still map states its counts outright, with no count-up');
await page.locator('[data-spot^="cluster"]').first().click();
await page.waitForTimeout(700);
await shot(page, '29-fallback-india');
expect((await crumbs(page)).includes('INDIA'), 'a crowded hotspot narrows the view to its country');
await page.locator('[data-chip="Tamil Nadu"]').click();
await page.waitForTimeout(700);
if ((await page.locator('[data-testid="map-directory"]').count()) === 0) await page.locator('[data-testid="map-mode"]').click();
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
