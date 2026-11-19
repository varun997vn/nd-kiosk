/**
 * Measures the contrast rules of docs/tokens.md against tokens.css.
 *
 *   node docs/moodboards/sanctum-lamplight/tools/contrast.mjs
 *
 * Prints a Markdown table per token set and exits non-zero on any failure.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, '..', 'tokens.css'), 'utf8');

function block(selector) {
  const start = css.indexOf(selector + ' {');
  const end = css.indexOf('\n}', start);
  const out = {};
  for (const m of css.slice(start, end).matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

function parse(value) {
  if (value.startsWith('#')) {
    const n = parseInt(value.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const m = value.match(/rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)/);
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] ? +m[4] : 1 };
}
const over = (top, under) => ({
  r: top.r * top.a + under.r * (1 - top.a),
  g: top.g * top.a + under.g * (1 - top.a),
  b: top.b * top.a + under.b * (1 - top.a),
  a: 1,
});
const lum = ({ r, g, b }) => {
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

let failed = false;
function report(name, t) {
  const c = (k) => parse(t[k]);
  const surfaces = ['--color-surface', '--color-surface-raised', '--color-surface-sunk', '--color-surface-tint'];
  const rows = [];
  const worst = (fg, bgs) => bgs.map((b) => [b, ratio(fg, c(b))]).sort((x, y) => x[1] - y[1])[0];
  const add = (label, value, min, against) => {
    const ok = value >= min;
    if (!ok) failed = true;
    rows.push(`| ${label} | ${against} | ${value.toFixed(2)}:1 | ${min}:1 | ${ok ? 'pass' : 'FAIL'} |`);
  };
  for (const k of ['--color-ink', '--color-ink-muted', '--color-accent-ink']) {
    for (const s of surfaces) add(`\`${k.slice(8)}\``, ratio(c(k), c(s)), 7, `\`${s.slice(8)}\``);
  }
  add('`on-accent`', ratio(c('--color-on-accent'), c('--color-accent-strong')), 7, '`accent-strong`');
  // Scrim: worst case is the scrim laid over pure white in a photograph.
  const white = { r: 255, g: 255, b: 255, a: 1 };
  add('`ink` on scrim over a white photo', ratio(c('--color-ink'), over(c('--color-scrim'), white)), 7, '`scrim` over #fff');
  add('`accent-ink` on scrim over a white photo', ratio(c('--color-accent-ink'), over(c('--color-scrim'), white)), 7, '`scrim` over #fff');
  // Large text and non-text figures (informative; 4.5 for large text, 3 for graphics).
  for (const k of ['--color-highlight', '--color-nature']) {
    const [s, v] = worst(c(k), surfaces);
    add(`\`${k.slice(8)}\` (large text, icons)`, v, 4.5, `worst: \`${s.slice(8)}\``);
  }
  for (const k of ['--color-accent', '--color-line-strong', '--color-ornament', '--color-ink-faint']) {
    const [s, v] = worst(c(k), surfaces);
    add(`\`${k.slice(8)}\` (non-text)`, v, 3, `worst: \`${s.slice(8)}\``);
  }
  // Map
  for (const bg of ['--map-ocean', '--map-land', '--map-india', '--map-region']) {
    add('`map-label` on its halo', ratio(c('--map-label'), c('--map-label-halo')), 7, '`map-label-halo`');
    rows.pop();
    add(`\`map-label\``, ratio(c('--map-label'), c(bg)), 4.5, `\`${bg.slice(2)}\` (no halo)`);
  }
  add('`map-label`', ratio(c('--map-label'), c('--map-label-halo')), 7, '`map-label-halo`');
  for (const bg of ['--map-ocean', '--map-land', '--map-india', '--map-region']) {
    add('`map-pin` (non-text)', ratio(c('--map-pin'), c(bg)), 3, `\`${bg.slice(2)}\``);
  }
  add('`map-pin-active` (non-text)', ratio(c('--map-pin-active'), c('--map-region')), 3, '`map-region`');
  add('`map-india-outline` (non-text)', ratio(c('--map-india-outline'), c('--map-ocean')), 3, '`map-ocean`');
  add('`map-india` against `map-land`', ratio(c('--map-india'), c('--map-land')), 1.3, 'adjacent fill');
  add('`map-land` against `map-ocean`', ratio(c('--map-land'), c('--map-ocean')), 1.3, 'adjacent fill');
  console.log(`\n### ${name}\n\n| Token | Against | Measured | Rule | |\n|---|---|---|---|---|\n${rows.join('\n')}`);
}

const normal = block(':root');
report('Normal', normal);
report('High contrast', { ...normal, ...block(":root[data-contrast='high']") });
process.exit(failed ? 1 : 0);
