/**
 * Reads tokens.css and measures the contrast pairs the token contract asks for.
 *
 *   node docs/moodboards/peacock-and-lotus/contrast.mjs
 *
 * Exports parseTokens() and measure() for build.mjs.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export function parseTokens() {
  const css = readFileSync(join(here, 'tokens.css'), 'utf8');
  const block = (re) => {
    const m = css.match(re);
    const out = {};
    for (const [, k, v] of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[k] = v.trim();
    return out;
  };
  const normal = block(/:root\s*\{([\s\S]*?)\n\}/);
  const high = { ...normal, ...block(/:root\[data-contrast='high'\]\s*\{([\s\S]*?)\n\}/) };
  return { normal, high };
}

function rgba(value) {
  if (value.startsWith('#')) {
    const n = parseInt(value.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const m = value.match(/rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+))?\)/);
  return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
}
const over = (top, under) => {
  const [r, g, b, a] = rgba(top);
  const [R, G, B] = rgba(under);
  return [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];
};
const lum = ([r, g, b]) => {
  const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export function ratio(a, b) {
  const [x, y] = [lum(rgba(a)), lum(rgba(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const ratioRgb = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const SURFACES = ['--color-surface', '--color-surface-raised', '--color-surface-sunk', '--color-surface-tint'];

/** Each row: { pair, ratio, need, pass, note }. Worst case across the surfaces. */
export function measure(t) {
  const rows = [];
  const worst = (token) => {
    let w = { r: Infinity };
    for (const s of SURFACES) {
      const r = ratio(t[token], t[s]);
      if (r < w.r) w = { r, s };
    }
    return w;
  };
  const text = (token, need, note = '') => {
    const w = worst(token);
    rows.push({ pair: `${token.replace('--color-', '')} on ${w.s.replace('--color-', '')} (worst surface)`, ratio: w.r, need, note });
  };
  text('--color-ink', 7);
  text('--color-ink-muted', 7);
  text('--color-accent-ink', 7);
  rows.push({ pair: 'on-accent on accent-strong', ratio: ratio(t['--color-on-accent'], t['--color-accent-strong']), need: 7 });
  rows.push({ pair: 'on-accent on highlight (badges, stat blocks)', ratio: ratio(t['--color-on-accent'], t['--color-highlight']), need: 4.5, note: 'large or bold text only' });
  rows.push({ pair: 'on-accent on accent (not used for text)', ratio: ratio(t['--color-on-accent'], t['--color-accent']), need: 0, note: 'informative' });
  rows.push({ pair: 'on-accent on nature (chips)', ratio: ratio(t['--color-on-accent'], t['--color-nature']), need: 7 });
  // Scrim: the token over pure white is the hardest photograph it can sit on.
  const scrimOnWhite = over(t['--color-scrim'], '#ffffff');
  rows.push({ pair: 'ink on scrim over a white photograph', ratio: ratioRgb(rgba(t['--color-ink']).slice(0, 3), scrimOnWhite), need: 7 });
  const fill = (token, note) => {
    const w = worst(token);
    rows.push({ pair: `${token.replace('--color-', '')} fill on ${w.s.replace('--color-', '')} (worst surface)`, ratio: w.r, need: 3, note });
  };
  fill('--color-accent', 'non-text');
  fill('--color-accent-strong', 'non-text');
  fill('--color-highlight', 'non-text');
  fill('--color-nature', 'non-text');
  fill('--color-ornament', 'non-text');
  fill('--color-ink-faint', 'decoration');
  fill('--color-line-strong', 'borders');
  rows.push({ pair: 'highlight against accent-strong (hue and lightness apart)', ratio: ratio(t['--color-highlight'], t['--color-accent-strong']), need: 0, note: 'informative' });
  // Map
  rows.push({ pair: 'map-label on map-india', ratio: ratio(t['--map-label'], t['--map-india']), need: 4.5, note: 'labels are 20 px bold with a halo' });
  rows.push({ pair: 'map-label on map-region', ratio: ratio(t['--map-label'], t['--map-region']), need: 0, note: 'always drawn with the halo; see next row' });
  rows.push({ pair: 'map-label on map-label-halo', ratio: ratio(t['--map-label'], t['--map-label-halo']), need: 7 });
  rows.push({ pair: 'map-label on map-ocean', ratio: ratio(t['--map-label'], t['--map-ocean']), need: 7 });
  rows.push({ pair: 'map-label on map-land', ratio: ratio(t['--map-label'], t['--map-land']), need: 7 });
  rows.push({ pair: 'map-pin on map-india', ratio: ratio(t['--map-pin'], t['--map-india']), need: 3, note: 'non-text; pins also carry a dark ring' });
  rows.push({ pair: 'map-pin on map-region', ratio: ratio(t['--map-pin'], t['--map-region']), need: 0, note: 'informative; the dark ring carries the edge' });
  rows.push({ pair: 'map-pin-active on map-india', ratio: ratio(t['--map-pin-active'], t['--map-india']), need: 0, note: 'informative; drawn with a lotus-white ring' });
  rows.push({ pair: 'map-india-outline on map-ocean', ratio: ratio(t['--map-india-outline'], t['--map-ocean']), need: 3, note: 'non-text' });
  rows.push({ pair: 'map-india on map-ocean', ratio: ratio(t['--map-india'], t['--map-ocean']), need: 0, note: 'informative' });
  rows.push({ pair: 'map-india on map-land', ratio: ratio(t['--map-india'], t['--map-land']), need: 0, note: 'informative; the outline separates them' });
  for (const r of rows) r.pass = r.need === 0 ? null : r.ratio >= r.need;
  return rows;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { normal, high } = parseTokens();
  for (const [name, t] of [['normal', normal], ['high contrast', high]]) {
    console.log(`\n${name}`);
    for (const r of measure(t)) {
      const mark = r.pass === null ? '     ' : r.pass ? 'pass ' : 'FAIL ';
      console.log(`${mark}${r.ratio.toFixed(2).padStart(6)}:1  ${r.need ? `(need ${r.need})` : '          '}  ${r.pair}${r.note ? `  [${r.note}]` : ''}`);
    }
  }
}
