/**
 * Walks every way out of every beat on the built kiosk and checks that the
 * visitor can return to where they came from.
 *
 * For each beat it presses every control of the stage (not the foot strip),
 * from a fresh load each time, and notes what the press did: another beat, a
 * sheet, a photograph or code enlarged, the map, or nothing. Where a press
 * only selects (a hotspot of the plan, a lamp of a timeline, a chip of the
 * garland) it then presses whatever appeared; where it opens a sheet it
 * presses the rows of the sheet. After every jump to another beat it presses
 * the return control and notes where that lands.
 *
 *   node scripts/nav-crawl.mjs [baseUrl] [out.json]   default http://localhost:4173/ shots/nav-edges.json
 *   ONLY=1.3,4.8 node scripts/nav-crawl.mjs           just these beats
 *
 * Exit code 1 when a jump has no way back to its source.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4173/';
const OUT = process.argv[3] || 'shots/nav-edges.json';
const ONLY = process.env.ONLY?.split(',').filter(Boolean);
/** The return control: the top bar's plate, or (before 2026-11-24) the foot strip's. */
const RETURN = '[data-return], footer button[aria-label^="Back to"]';

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addInitScript(() => sessionStorage.setItem('nd-kiosk-auth', 'true'));
const page = await context.newPage();

const url = (beat) => `${BASE}?${new URLSearchParams({ beat, still: '1', idle: '900,1000' })}`;
async function open(beat) {
  await page.goto(url(beat), { waitUntil: 'load' });
  await page.waitForSelector(`[data-beat="${beat}"]`);
  await page.waitForTimeout(250);
}
/** What is on screen: the beat, and what stands above it. */
const where = () =>
  page.evaluate(() => ({
    beat: document.querySelector('[data-beat]')?.getAttribute('data-beat') ?? null,
    map: !!document.querySelector('[data-map-overlay]'),
    sheet: !!document.querySelector('main [role="dialog"]'),
    enlarged: !!document.querySelector('[data-beat] > [role="dialog"], [data-beat] > * > [role="dialog"]:not(main [role="dialog"])'),
  }));
/** The controls of a region, in order, with a name for each. */
const controls = (scope) =>
  page.evaluate((scope) => {
    const root = document.querySelector(scope);
    if (!root) return [];
    return [...root.querySelectorAll('button')]
      .filter((el) => !el.closest('footer') && !el.disabled && el.getBoundingClientRect().width > 0)
      .map((el) => (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 70));
  }, scope);
async function press(scope, index) {
  await page.evaluate(
    ([scope, index]) => {
      const root = document.querySelector(scope);
      const all = [...root.querySelectorAll('button')].filter((el) => !el.closest('footer') && !el.disabled && el.getBoundingClientRect().width > 0);
      all[index]?.click();
    },
    [scope, index],
  );
  await page.waitForTimeout(450);
}

const edges = [];
/** Records a move and, for a jump, tries the way back. */
async function note(from, via, before, fromSheet) {
  const now = await where();
  if (now.beat !== from) {
    const plate = page.locator(RETURN).first();
    let returnsTo = null;
    let sheetBack = null;
    if (await plate.count()) {
      await plate.click();
      await page.waitForTimeout(450);
      const back = await where();
      returnsTo = back.beat;
      sheetBack = back.sheet;
    }
    edges.push({ from, via, to: now.beat, returnsTo, ...(fromSheet ? { fromSheet: true, sheetReopened: !!sheetBack } : {}) });
    return 'jump';
  }
  if (now.map && !before.map) return edges.push({ from, via, to: 'map' }), 'map';
  if (now.enlarged && !before.enlarged) return edges.push({ from, via, to: 'enlarged' }), 'enlarged';
  if (now.sheet && !before.sheet) return edges.push({ from, via, to: 'sheet' }), 'sheet';
  return 'nothing';
}

await page.goto(`${BASE}?still=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__KIOSK__?.beats?.length > 0);
const beats = (await page.evaluate(() => window.__KIOSK__.beats)).filter((b) => !ONLY || ONLY.includes(b.id));

for (const b of beats) {
  await open(b.id);
  const first = await controls('main');
  for (let i = 0; i < first.length; i += 1) {
    await open(b.id);
    const before = await where();
    await press('main', i);
    const did = await note(b.id, first[i], before, false);
    if (did === 'jump' || did === 'map' || did === 'enlarged') continue;
    // A sheet: its rows and plates. A selection: whatever the press brought up.
    const scope = did === 'sheet' ? 'main [role="dialog"]' : 'main';
    const second = await controls(scope);
    // On a screen of a few controls every other one is tried again (a plate such as "Step inside" keeps its
    // name while what it leads to changes); on a long track of lamps only what the press brought up.
    const few = first.length <= 20;
    const fresh = second
      .map((label, j) => ({ label, j }))
      .filter(({ label, j }) => did === 'sheet' || (few ? !(label === first[i] && j === i) : !first.includes(label)));
    for (const { label, j } of fresh) {
      await open(b.id);
      await press('main', i);
      const mid = await where();
      await press(scope, j);
      const then = await note(b.id, `${first[i]} › ${label}`, mid, did === 'sheet');
      // inside a sheet only the ways out of it are of interest
      if (did === 'sheet' && then !== 'jump' && then !== 'map') edges.pop();
    }
  }
  process.stdout.write(`${b.id} `);
}
await browser.close();

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(edges, null, 1));

const jumps = edges.filter((e) => e.returnsTo !== undefined);
const lost = jumps.filter((e) => e.returnsTo !== e.from);
const shut = jumps.filter((e) => e.fromSheet && e.returnsTo === e.from && !e.sheetReopened);
console.log(`\n\n${edges.length} moves, ${jumps.length} of them jumps to another beat. Written to ${OUT}.`);
const seen = new Set();
for (const e of lost) {
  const key = `${e.from} -> ${e.to}`;
  if (seen.has(key)) continue;
  seen.add(key);
  console.log(`  NO WAY BACK  ${key}  (${e.via})${e.returnsTo ? `: the return plate leads to ${e.returnsTo}` : ': no return plate'}`);
}
for (const e of shut) console.log(`  SHEET CLOSED ${e.from} -> ${e.to}  (${e.via}): back on ${e.from} without its sheet`);
console.log(lost.length || shut.length ? `\nFAIL: ${seen.size} jumps without a way back, ${shut.length} returns without their sheet.` : '\nPASS: every jump can be undone.');
process.exit(lost.length || shut.length ? 1 : 0);
