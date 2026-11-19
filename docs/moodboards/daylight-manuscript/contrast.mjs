/**
 * Reads tokens.css and measures the contrast pairs the token contract cares about.
 *
 *   node docs/moodboards/daylight-manuscript/contrast.mjs
 *
 * Exports `tokens()` and `report()` so build.mjs can print the same figures on the board.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export function tokens() {
  const css = readFileSync(join(here, 'tokens.css'), 'utf8');
  const block = (selector) => {
    const start = css.indexOf(selector + ' {');
    const body = css.slice(start, css.indexOf('\n}', start));
    return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  };
  const normal = block(':root');
  const high = { ...normal, ...block(":root[data-contrast='high']") };
  return { normal, high };
}

function rgba(value) {
  if (value.startsWith('#')) {
    const n = parseInt(value.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const m = value.match(/rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)/);
  return [+m[1], +m[2], +m[3], +m[4]];
}
const over = (top, bottom) => {
  const [r, g, b, a] = rgba(top);
  const [R, G, B] = rgba(bottom);
  return [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1];
};
const lum = ([r, g, b]) => {
  const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export function ratio(a, b) {
  const [x, y] = [lum(Array.isArray(a) ? a : rgba(a)), lum(Array.isArray(b) ? b : rgba(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const SURFACES = ['--color-surface', '--color-surface-raised', '--color-surface-sunk', '--color-surface-tint'];

/** Each row: what is measured, the worst ratio found, the threshold, and whether it is a rule or information. */
export function report(t) {
  const worst = (fg, bgs) =>
    bgs.map((bg) => ({ bg, r: ratio(t[fg], t[bg]) })).sort((a, b) => a.r - b.r)[0];
  const rows = [];
  for (const fg of ['--color-ink', '--color-ink-muted', '--color-accent-ink']) {
    const w = worst(fg, SURFACES);
    rows.push({ pair: `${fg} on its worst surface (${w.bg})`, ratio: w.r, min: 7, rule: true });
  }
  rows.push({ pair: '--color-on-accent on --color-accent-strong', ratio: ratio(t['--color-on-accent'], t['--color-accent-strong']), min: 7, rule: true });
  // The scrim sits over photographs: the worst case is a white photograph behind it.
  const scrimOnWhite = over(t['--color-scrim'], '#ffffff');
  rows.push({ pair: '--color-on-accent on --color-scrim over a white photograph', ratio: ratio(t['--color-on-accent'], scrimOnWhite), min: 7, rule: true });
  rows.push({ pair: '--map-label on --map-india', ratio: ratio(t['--map-label'], t['--map-india']), min: 7, rule: true });
  rows.push({ pair: '--map-label on --map-region', ratio: ratio(t['--map-label'], t['--map-region']), min: 7, rule: true });
  rows.push({ pair: '--map-label on --map-ocean', ratio: ratio(t['--map-label'], t['--map-ocean']), min: 7, rule: true });
  rows.push({ pair: '--map-label on --map-land', ratio: ratio(t['--map-label'], t['--map-land']), min: 7, rule: true });
  rows.push({ pair: '--color-on-accent on --color-highlight (badge numerals, 24px+)', ratio: ratio(t['--color-on-accent'], t['--color-highlight']), min: 4.5, rule: true });
  rows.push({ pair: '--color-on-accent on --map-pin-active (selected pin glyph)', ratio: ratio(t['--color-on-accent'], t['--map-pin-active']), min: 4.5, rule: true });
  rows.push({ pair: '--color-ink on --map-pin-glow (cluster count, 24px+)', ratio: ratio(t['--color-ink'], t['--map-pin-glow']), min: 4.5, rule: true });
  // Non-text graphics: 3:1 against what they sit on.
  rows.push({ pair: '--map-pin on --map-india (graphic)', ratio: ratio(t['--map-pin'], t['--map-india']), min: 3, rule: true });
  rows.push({ pair: '--map-pin-active on --map-region (graphic)', ratio: ratio(t['--map-pin-active'], t['--map-region']), min: 3, rule: true });
  rows.push({ pair: '--map-india-outline on --map-ocean (graphic)', ratio: ratio(t['--map-india-outline'], t['--map-ocean']), min: 3, rule: true });
  rows.push({ pair: '--color-line-strong on --color-surface (framing rule)', ratio: ratio(t['--color-line-strong'], t['--color-surface']), min: 0, rule: false });
  rows.push({ pair: '--color-ink-faint on --color-surface-sunk (decoration only)', ratio: ratio(t['--color-ink-faint'], t['--color-surface-sunk']), min: 0, rule: false });
  rows.push({ pair: '--color-accent on --color-surface (fill, never text)', ratio: ratio(t['--color-accent'], t['--color-surface']), min: 0, rule: false });
  rows.push({ pair: '--color-ornament on --color-surface (line work, never text)', ratio: ratio(t['--color-ornament'], t['--color-surface']), min: 0, rule: false });
  rows.push({ pair: '--color-highlight against --color-accent (distinct in lightness)', ratio: ratio(t['--color-highlight'], t['--color-accent']), min: 0, rule: false });
  return rows;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const t = tokens();
  let failed = 0;
  for (const [name, set] of Object.entries(t)) {
    console.log(`\n${name}`);
    for (const row of report(set)) {
      const ok = !row.rule || row.ratio >= row.min;
      if (!ok) failed += 1;
      console.log(`${ok ? '  ok ' : ' FAIL'} ${row.ratio.toFixed(2).padStart(6)}:1  ${row.rule ? `(min ${row.min})` : '(info)  '}  ${row.pair}`);
    }
  }
  process.exitCode = failed ? 1 : 0;
}
