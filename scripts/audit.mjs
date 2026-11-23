/**
 * Automated checks that matter for a public kiosk and are easy to regress:
 * text contrast, touch-target size, minimum type size, and — most importantly —
 * that the whole app still works with the network cut.
 *
 *   node scripts/audit.mjs [baseUrl]
 *
 * Contrast is measured the way a dark theme needs it. The theme (Sanctum
 * Lamplight) builds its surfaces from translucent washes, gradients of lamp
 * light and scrims over photographs, so the background of a piece of text is
 * rarely one opaque colour on one ancestor. For every text node the audit
 * composites every layer between the text and the first opaque colour, takes
 * the strongest stop of any gradient on the way (a pool of light makes the
 * ground lighter, which is the worst case for cream text), and for text over
 * a photograph assumes the picture is pure white or pure black behind the
 * scrim, whichever is worse. The token values themselves are measured against
 * all four surfaces by tests/theme.test.ts.
 */
import { launchBrowser } from './lib/browser.mjs';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';

const BASE = process.argv[2] || 'http://localhost:5173/';

const MIN_TOUCH = 64;
const MIN_FONT = 18;
const MIN_CONTRAST_BODY = 7;
const MIN_CONTRAST_LARGE = 4.5;
const LARGE_PX = 24;
/** The layout standard: the values of the `--spacing-*` tokens in src/styles/theme.css. */
const STANDARD = { edge: 48, top: 32, bottom: 16, band: 100, pads: [24, 16], radius: 8, control: 72, row: 72 };

function srgbToLinear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]) {
  return (
    0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
  );
}

function contrast(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

/** Parses a computed colour: rgb(), rgba() or the color(srgb ...) that color-mix() computes to. */
function parseColour(str) {
  let m = str.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { rgb: p.slice(0, 3), a: p[3] ?? 1 };
  }
  m = str.match(/^color\(srgb ([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
    return { rgb: p.slice(0, 3).map((v) => v * 255), a: p[3] ?? 1 };
  }
  return null;
}

const over = (top, under) => top.rgb.map((c, i) => c * top.a + under[i] * (1 - top.a));

/** The strongest colour stop in a computed gradient, or null. */
function strongestStop(image) {
  const stops = (image.match(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g) || []).map(parseColour).filter(Boolean);
  return stops.sort((x, y) => y.a - x.a)[0] ?? null;
}

/**
 * The worst-case background behind a piece of text, from its layers (nearest
 * first). Returns { bg } or { skip } or { problem }.
 */
function effectiveBackground(layers, onPhoto, fg) {
  const stack = []; // nearest first
  let base = null;
  for (const layer of layers) {
    const gradient = layer.image.includes('gradient(') ? strongestStop(layer.image) : null;
    if (gradient && gradient.a > 0.02) stack.push(gradient);
    const colour = parseColour(layer.color);
    if (colour && colour.a >= 0.999) {
      base = colour.rgb;
      break;
    }
    if (colour && colour.a > 0.02) stack.push(colour);
  }
  const composite = (under) => stack.reduceRight((acc, layer) => over(layer, acc), under);
  if (onPhoto) {
    if (stack.length === 0) return { problem: 'text on a photograph with no scrim' };
    // The picture behind the scrim could be anything: take the worse of white and black.
    const candidates = [composite([255, 255, 255]), composite([0, 0, 0])];
    return { bg: candidates.sort((x, y) => contrast(fg, x) - contrast(fg, y))[0] };
  }
  if (!base) return { skip: true };
  return { bg: composite(base) };
}

const browser = await launchBrowser();
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
});
await context.addInitScript(() =>
  sessionStorage.setItem('nd-kiosk-auth', 'true')
);

const page = await context.newPage();

const problems = [];

async function auditCurrent(label) {
  const found = await page.evaluate(
    ({ MIN_TOUCH, MIN_FONT }) => {
      const out = { small: [], tiny: [], text: [] };

      for (const el of document.querySelectorAll('button, [role="button"], a')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.width < MIN_TOUCH || r.height < MIN_TOUCH) {
          out.small.push({
            tag: el.tagName,
            text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 40),
            w: Math.round(r.width),
            h: Math.round(r.height),
          });
        }
      }

      // Walk visible text nodes, sampling the effective background by climbing
      // to the first ancestor with a non-transparent background-color.
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      let node;
      while ((node = walker.nextNode())) {
        const text = node.textContent.trim();
        if (!text) continue;
        const el = node.parentElement;
        if (!el || seen.has(el)) continue;
        seen.add(el);

        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;

        const cs = getComputedStyle(el);
        const size = parseFloat(cs.fontSize);
        if (size < MIN_FONT) {
          out.tiny.push({ text: text.slice(0, 40), size: Math.round(size) });
        }

        // Every layer between the text and the page, nearest first: its
        // colour and its background-image (a gradient or a picture).
        const layers = [];
        let onPhoto = false;
        let pastFrame = false;
        for (let p = el; p; p = p.parentElement) {
          const pcs = getComputedStyle(p);
          layers.push({ color: pcs.backgroundColor, image: pcs.backgroundImage || 'none' });
          // Text is on a picture only when an ancestor paints one behind it.
          if (p.tagName === 'NAV') pastFrame = true;
          if (!pastFrame && pcs.backgroundImage.includes('url(')) onPhoto = true;
        }
        // New screens show pictures as <img> through <Media>, with the caption
        // laid over them: look at what is actually painted under the text.
        const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const self = under.indexOf(el);
        for (const below of under.slice(self < 0 ? 0 : self + 1)) {
          if (below.contains(el)) {
            const c = getComputedStyle(below).backgroundColor;
            const alpha = c.startsWith('rgba') || c.includes('/') ? parseFloat(c.split(/[,/]/).pop()) : 1;
            if (alpha >= 0.999) break; // an opaque ancestor hides anything further down
            continue;
          }
          if (['IMG', 'VIDEO', 'CANVAS', 'PICTURE'].includes(below.tagName)) onPhoto = true;
          break;
        }

        out.text.push({
          text: text.slice(0, 40),
          size: Math.round(size),
          fg: cs.color,
          layers,
          onPhoto,
        });
      }
      return out;
    },
    { MIN_TOUCH, MIN_FONT }
  );

  for (const s of found.small) {
    problems.push(`${label}: touch target ${s.w}x${s.h} — "${s.text}"`);
  }
  for (const t of found.tiny) {
    problems.push(`${label}: ${t.size}px text — "${t.text}"`);
  }
  for (const t of found.text) {
    const fg = parseColour(t.fg);
    if (!fg || fg.a < 0.95) continue;
    const result = effectiveBackground(t.layers, t.onPhoto, fg.rgb);
    if (result.skip) continue;
    if (result.problem) {
      problems.push(`${label}: ${result.problem} — "${t.text}"`);
      continue;
    }
    const ratio = contrast(fg.rgb, result.bg);
    const need = t.size >= LARGE_PX ? MIN_CONTRAST_LARGE : MIN_CONTRAST_BODY;
    if (ratio < need) {
      problems.push(
        `${label}: contrast ${ratio.toFixed(1)}:1 (need ${need}) at ${t.size}px — "${t.text}"`
      );
    }
  }
}

const query = (params = {}) => `${BASE}?${new URLSearchParams({ still: '1', ...params })}`;

// The theme specimen: the theme's own components, in both token sets.
for (const [label, q] of [
  ['specimen/tokens', '?spike=theme'],
  ['specimen/components', '?spike=theme&sheet=components'],
  ['specimen/tokens (high contrast)', '?spike=theme&contrast=high'],
  ['specimen/components (high contrast)', '?spike=theme&sheet=components&contrast=high'],
]) {
  await page.goto(BASE + q, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await auditCurrent(label);
}

// The journey. The app has no URLs of its own, but `?beat=<id>` opens directly
// on a beat and the app publishes its beat list, so the walk follows the
// journey definition: the attract loop, every spine beat and branch page, one
// of each overlay, and then all of it again in high contrast.
await page.goto(query(), { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__KIOSK__?.beats?.length > 0);
const beats = await page.evaluate(() => window.__KIOSK__.beats);
console.log(`\n--- journey: ${beats.length} beats (${beats.filter((b) => !b.branchOf).length} on the spine) ---`);
let screens = 0;

for (const contrastMode of [null, 'high']) {
  const extra = contrastMode ? { contrast: contrastMode } : {};
  const tag = contrastMode ? ' (high contrast)' : '';
  const settle = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    screens += 1;
  };

  await page.goto(query(extra), { waitUntil: 'networkidle' });
  await settle();
  await auditCurrent(`attract${tag}`);

  for (const beat of beats) {
    await page.goto(query({ beat: beat.id, ...extra }), { waitUntil: 'networkidle' });
    await page.waitForSelector(`[data-beat="${beat.id}"]`);
    await settle();
    const label = `${beat.id} ${beat.template}${tag}`;
    await auditCurrent(label);

    // Nothing may spill out of the stage: a beat that overflows is cut off on the panel.
    const spill = await page.evaluate(() => {
      const stage = document.querySelector('main');
      if (!stage) return null;
      const box = stage.getBoundingClientRect();
      const foot = stage.querySelector('footer')?.getBoundingClientRect();
      const out = [];
      for (const el of stage.querySelectorAll('h1, h2, p, button, li, figure, section, aside')) {
        if (el.closest('footer')) continue;
        const scroller = el.closest('.overflow-y-auto, .overflow-x-auto');
        if (scroller && scroller !== el) continue; // inside a well that scrolls by design
        const r = el.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1) continue; // nothing drawn (a screen-reader heading)
        const limit = foot ? foot.top : box.bottom;
        if (r.bottom > limit + 2 || r.right > box.right + 2 || r.left < box.left - 2 || r.top < box.top - 2) {
          const text = (el.innerText || el.getAttribute('aria-label') || '').slice(0, 30);
          out.push(`${el.tagName.toLowerCase()} "${text}" (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`);
        }
      }
      return out.slice(0, 3);
    });
    for (const s of spill ?? []) problems.push(`${label}: outside the stage: ${s}`);

    // The layout standard (docs/DESIGN.md, "Layout standard"): one frame, one header band, padded
    // containers of standard sizes, controls of one height. Measured, not read from the source.
    const drift = await page.evaluate((S) => {
      const main = document.querySelector('main');
      if (!main) return [];
      const out = [];
      const px = (v) => Math.round(parseFloat(v) || 0);
      const near = (a, b) => Math.abs(a - b) <= 1;
      const box = main.getBoundingClientRect();
      const say = (el) => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 30);

      const stage = main.querySelector('[data-ui="stage"]');
      if (stage) {
        const cs = getComputedStyle(stage);
        const inset = [px(cs.paddingLeft), px(cs.paddingTop), px(cs.paddingRight), px(cs.paddingBottom)];
        if (inset.join() !== [S.edge, S.top, S.edge, S.bottom].join()) out.push(`stage inset is ${inset.join('/')}, not ${S.edge}/${S.top}/${S.edge}/${S.bottom}`);
        const header = stage.querySelector('[data-ui="header"]');
        if (!header) out.push('a content page without the header band');
        else {
          const band = header.firstElementChild.getBoundingClientRect();
          if (!near(band.left, box.left + S.edge) || !near(band.top, box.top + S.top)) out.push(`header band at ${Math.round(band.left - box.left)},${Math.round(band.top - box.top)}, not ${S.edge},${S.top}`);
          if (!near(band.height, S.band)) out.push(`header band is ${Math.round(band.height)} px tall, not ${S.band}`);
          const h1 = header.querySelector('h1')?.getBoundingClientRect();
          if (h1 && (h1.top < band.top - 2 || !near(h1.left, band.left))) out.push('the title does not fit the header band');
          const whole = header.getBoundingClientRect();
          for (const p of header.querySelectorAll('p')) {
            const r = p.getBoundingClientRect();
            if (r.height > 1 && (r.bottom > whole.bottom + 2 || r.top < whole.top - 2)) out.push(`header text outside its band: "${say(p)}"`);
          }
        }
      }

      for (const el of main.querySelectorAll('[data-ui="text"]')) {
        const r = el.getBoundingClientRect();
        for (const child of el.querySelectorAll('p, button')) {
          const c = child.getBoundingClientRect();
          if (c.height > 1 && c.bottom > r.bottom + 14) {
            out.push(`the text beside the photograph overruns its rows at "${say(child)}"`);
            break;
          }
        }
      }

      for (const el of main.querySelectorAll('[data-ui="panel"], [data-ui="card"], [data-ui="tile"]')) {
        if (el.closest('footer')) continue;
        const kind = el.dataset.ui;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (r.width <= 1) continue;
        if (kind === 'panel' && !S.pads.includes(px(cs.paddingLeft))) out.push(`panel "${say(el)}" is padded ${px(cs.paddingLeft)} px, not one of ${S.pads.join(', ')}`);
        if (px(cs.borderTopLeftRadius) !== S.radius) out.push(`${kind} "${say(el)}" has a ${px(cs.borderTopLeftRadius)} px radius, not ${S.radius}`);
        // what a container holds stays inside it: its size is the standard's, not its content's
        if (el.closest('.overflow-y-auto, .overflow-x-auto')) continue;
        for (const child of el.querySelectorAll('p, span, li, h2, button')) {
          if (child.children.length > 0 || !child.textContent.trim()) continue;
          const c = child.getBoundingClientRect();
          if (c.height <= 1 || getComputedStyle(child).position === 'absolute') continue;
          if (c.bottom > r.bottom + 2 || c.right > r.right + 2) {
            out.push(`${kind} "${say(el)}" is overrun by "${say(child)}"`);
            break;
          }
        }
      }

      for (const el of document.querySelectorAll('button.min-h-control, span.min-h-control')) {
        const r = el.getBoundingClientRect();
        if (r.width > 1 && r.height < S.control - 1) out.push(`plate "${say(el)}" is ${Math.round(r.height)} px tall, not ${S.control}`);
      }
      for (const el of document.querySelectorAll('button.h-control')) {
        const r = el.getBoundingClientRect();
        if (r.width > 1 && (!near(r.height, S.control) || !near(r.width, S.control))) out.push(`icon button "${say(el)}" is ${Math.round(r.width)}x${Math.round(r.height)}, not ${S.control}`);
      }
      for (const el of main.querySelectorAll('[data-ui="row"]')) {
        const r = el.getBoundingClientRect();
        if (r.width > 1 && r.height < S.row - 1) out.push(`row "${say(el)}" is ${Math.round(r.height)} px tall, under ${S.row}`);
      }
      return [...new Set(out)].slice(0, 6);
    }, STANDARD);
    for (const d of drift) problems.push(`${label}: layout standard: ${d}`);

    if (beat.id === '2.4') {
      await page.getByRole('button', { name: 'Read the story' }).click();
      await settle();
      await auditCurrent(`${label} + detail sheet`);
      await page.getByRole('button', { name: 'Close' }).last().click();
      await page.getByRole('button', { name: 'Enlarge the photograph' }).first().click();
      await settle();
      await auditCurrent(`${label} + lightbox`);
    }
    if (beat.id === '1.3') {
      await page.getByRole('button', { name: 'Where it is chanted' }).click();
      await settle();
      await auditCurrent(`${label} + rows sheet`);
    }
    if (beat.id === '4.3') {
      await page.locator('main ol button').first().click();
      await settle();
      await auditCurrent(`${label} + patasala sheet`);
    }
    if (beat.id === '5.3') {
      await page.locator('main ul button').first().click();
      await settle();
      await auditCurrent(`${label} + centre sheet`);
    }
    if (beat.id === '7.5') {
      await page.locator('[data-qr]').first().click();
      await settle();
      await auditCurrent(`${label} + enlarged code`);
    }
  }
}
console.log(`audited ${screens} screens`);

// The QR codes must actually decode, and to the address content holds. A code
// that silently stops encoding looks identical in a screenshot to one that
// works.
console.log('\n--- QR codes ---');
const decodeAll = async (where) => {
  let count = 0;
  for (const plate of await page.locator('[data-qr]').all()) {
    const expected = await plate.getAttribute('data-qr');
    const png = PNG.sync.read(await plate.screenshot());
    const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    if (!result) problems.push(`QR (${where}): the code for ${expected} did not decode`);
    else if (result.data !== expected) problems.push(`QR (${where}): decoded ${result.data}, expected ${expected}`);
    else {
      count += 1;
      console.log(`  ${where}: ${result.data}`);
    }
  }
  return count;
};
let decoded = 0;
for (const id of ['7.2', '7.3', '7.4', '7.5']) {
  await page.goto(query({ beat: id }), { waitUntil: 'networkidle' });
  await page.waitForSelector(`[data-beat="${id}"]`);
  await page.waitForTimeout(300);
  decoded += await decodeAll(id);
}
await page.goto(query({ beat: '7.5', contrast: 'high' }), { waitUntil: 'networkidle' });
await page.waitForSelector('[data-beat="7.5"]');
await page.waitForTimeout(300);
decoded += await decodeAll('7.5, high contrast');
if (decoded < 7) problems.push(`QR: only ${decoded} codes decoded; the wall alone has seven`);

// The contrast control must re-theme the page, and say so to assistive tech.
console.log('\n--- contrast toggle ---');
await page.goto(query({ beat: '2.4' }), { waitUntil: 'networkidle' });
const contrastButton = page.getByRole('button', { name: 'Contrast' });
const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
await contrastButton.click();
await page.waitForTimeout(400);
const after = await page.evaluate(() => ({
  bg: getComputedStyle(document.body).backgroundColor,
  attr: document.documentElement.dataset.contrast,
}));
console.log(`  ${before} -> ${after.bg} (data-contrast="${after.attr}")`);
if (after.bg === before) problems.push('contrast: toggling did not change the theme');
if (after.attr !== 'high') problems.push('contrast: data-contrast was not set');
if ((await contrastButton.getAttribute('aria-pressed')) !== 'true') problems.push('contrast: aria-pressed did not flip');

// Navigation: the first touch opens 1.1; Next walks the whole spine and ends
// on "Begin again"; the rail reaches any chapter in one touch; the map opens
// above the frame, outside the scaled canvas.
console.log('\n--- navigation ---');
await page.goto(query(), { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Touch to explore' }).click();
await page.waitForSelector('[data-beat="1.1"]');
const spineIds = beats.filter((b) => !b.branchOf).map((b) => b.id);
const walked = [];
for (let i = 0; i < spineIds.length; i++) {
  walked.push(await page.locator('[data-beat]').first().getAttribute('data-beat'));
  await page.locator('main footer button').last().click();
  await page.waitForTimeout(120);
}
const walkedAll = walked.join() === spineIds.join();
console.log(`  Next walked ${walked.length} of ${spineIds.length} spine beats in order: ${walkedAll}`);
if (!walkedAll) problems.push(`navigation: Next did not walk the spine in order (got ${walked.join(' ')})`);
if ((await page.locator('[data-beat]').first().getAttribute('data-beat')) !== spineIds[0]) {
  problems.push('navigation: "Begin again" did not return to the first beat');
}
await page.locator('nav[aria-label] li button').nth(4).click();
await page.waitForTimeout(200);
const afterRail = await page.locator('[data-beat]').first().getAttribute('data-beat');
console.log(`  the rail's fifth row leads to ${afterRail}`);
if (afterRail !== '5.1') problems.push(`navigation: the rail's fifth row led to ${afterRail}, not 5.1`);
await page.getByRole('button', { name: 'Map', exact: true }).click();
await page.waitForSelector('[data-map-overlay]');
const outsideCanvas = await page.evaluate(() => document.querySelector('[data-map-overlay]')?.parentElement === document.body);
console.log(`  map overlay mounted on <body>, outside the scaled canvas: ${outsideCanvas}`);
if (!outsideCanvas) problems.push('map: the overlay is not mounted outside the scaled canvas');

// Offline: everything must still render from the bundle.
//
// Blocking only external hosts rather than using setOffline, since the app is
// being served over localhost: cutting the whole network would just fail the
// page load and prove nothing.
console.log('\n--- offline check ---');
const origin = new URL(BASE).origin;
const blocked = [];
await context.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  blocked.push(url);
  return route.abort();
});
const offlineFailures = [];
page.on('requestfailed', (r) => {
  if (!r.url().startsWith(origin)) return; // an intentionally blocked host
  offlineFailures.push(r.url());
});
for (const id of ['1.1', '2.4', '3.2', '4.4', '5.1', '7.5']) {
  await page.goto(query({ beat: id }), { waitUntil: 'load' });
  await page.waitForSelector(`[data-beat="${id}"]`);
  await page.waitForTimeout(500);
}
await page.getByRole('button', { name: 'Map', exact: true }).click();
await page.waitForSelector('[data-map-overlay]');
await page.waitForTimeout(2500);

const offlineOk = await page.evaluate(() => {
  // The first family of each theme font must really be loaded, not a fallback.
  const first = (token) => getComputedStyle(document.documentElement).getPropertyValue(token).split(',')[0].trim().replace(/["']/g, '');
  const wanted = [first('--font-display'), first('--font-body')];
  const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
  const broken = [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.currentSrc);
  return { heading: getComputedStyle(document.querySelector('h1')).fontFamily, missingFonts: wanted.filter((f) => !loaded.includes(f)), broken };
});
console.log(`heading font offline:    ${offlineOk.heading}`);
console.log(`external hosts requested:  ${blocked.length ? blocked.join(', ') : 'none'}`);
offlineFailures.forEach((u) => problems.push(`offline: failed request ${u}`));
offlineOk.broken.forEach((u) => problems.push(`offline: image did not load ${u}`));
if (blocked.length) problems.push(`offline: app reached for external hosts: ${[...new Set(blocked)].join(', ')}`);
for (const family of offlineOk.missingFonts) problems.push(`offline: ${family} did not load`);

console.log('\n--- results ---');
if (problems.length === 0) {
  console.log('PASS: no issues found.');
} else {
  console.log(`${problems.length} issue(s):`);
  problems.forEach((p) => console.log('  ' + p));
}

await browser.close();
process.exit(problems.length ? 1 : 0);
