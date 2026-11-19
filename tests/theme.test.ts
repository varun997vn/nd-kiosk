/**
 * Measures the contrast rules of docs/tokens.md against the values written in
 * src/styles/theme.css, for the normal and the high-contrast sets.
 *
 * Sanctum Lamplight is a dark theme, so the worst case for text is the
 * LIGHTEST surface: every text token is measured against all four surfaces.
 * Do not loosen a threshold to make a palette change pass; change the colour.
 *
 *   THEME_REPORT=1 npx vitest run tests/theme.test.ts   prints the figures
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, lightness, over, parseColour, type Rgba } from '../src/theme/contrast.ts';

const css = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');

function block(opener: string): Record<string, string> {
  const start = css.indexOf(opener);
  if (start < 0) throw new Error(`theme.css has no "${opener}" block`);
  const end = css.indexOf('\n}', start);
  const out: Record<string, string> = {};
  for (const m of css.slice(start, end).matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[m[1]!] = m[2]!.trim();
  return out;
}

const normal = { ...block('@theme static {'), ...block('\n:root {') };
const high = { ...normal, ...block(':root[data-contrast="high"] {') };

const SURFACES = ['surface', 'surface-raised', 'surface-sunk', 'surface-tint'].map((s) => `--color-${s}`);
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

const CONTRACT_COLOURS = [
  'surface', 'surface-raised', 'surface-sunk', 'surface-tint', 'line', 'line-strong', 'ink', 'ink-muted',
  'ink-faint', 'accent', 'accent-strong', 'accent-ink', 'on-accent', 'highlight', 'ornament', 'nature', 'scrim',
].map((n) => `--color-${n}`);
const CONTRACT_MAP = [
  'space', 'ocean', 'land', 'india', 'region', 'border', 'border-minor', 'india-outline', 'label', 'label-halo',
  'pin', 'pin-active', 'pin-glow', 'arc', 'graticule',
].map((n) => `--map-${n}`);
const CONTRACT_OTHER = [
  '--font-display', '--font-body', '--font-accent',
  '--text-display-xl', '--text-display-lg', '--text-headline', '--text-title', '--text-body-lg', '--text-body', '--text-label',
  '--radius-sm', '--radius-md', '--radius-lg', '--radius-xl', '--shadow-1', '--shadow-2', '--shadow-3',
  '--ease-standard', '--ease-emphasis', '--duration-fast', '--duration-base', '--duration-slow',
  '--space-gutter', '--space-edge', '--touch-min', '--nav-height', '--topbar-height',
];

const report: string[] = [];

for (const [name, t] of [['normal', normal], ['high contrast', high]] as const) {
  const c = (k: string): Rgba => {
    const parsed = parseColour(t[k] ?? '');
    if (!parsed) throw new Error(`${k} is missing or is not a plain colour: "${t[k]}"`);
    return parsed;
  };
  const worst = (fg: Rgba, bgs: string[]) =>
    bgs.map((b) => [b, contrast(fg, c(b))] as const).sort((x, y) => x[1] - y[1])[0]!;
  const check = (label: string, value: number, min: number) => {
    report.push(`${name} | ${label} | ${value.toFixed(2)}:1 | ${min}:1 | ${value >= min ? 'pass' : 'FAIL'}`);
    expect(value, `${name}: ${label}`).toBeGreaterThanOrEqual(min);
  };

  describe(`theme tokens, ${name}`, () => {
    it('defines every token in the contract', () => {
      for (const k of [...CONTRACT_COLOURS, ...CONTRACT_MAP, ...CONTRACT_OTHER]) {
        expect(t[k], k).toBeTruthy();
      }
    });

    it('has no type size under 18 px', () => {
      for (const [k, v] of Object.entries(t)) {
        if (/^--text-[a-z]+(-[a-z]+)*$/.test(k)) expect(parseFloat(v), k).toBeGreaterThanOrEqual(18);
      }
      expect(parseFloat(t['--touch-min']!)).toBeGreaterThanOrEqual(64);
    });

    it('keeps text at 7:1 on every surface', () => {
      for (const k of ['--color-ink', '--color-ink-muted', '--color-accent-ink']) {
        for (const s of SURFACES) check(`${k.slice(8)} on ${s.slice(8)}`, contrast(c(k), c(s)), 7);
      }
      check('on-accent on accent-strong', contrast(c('--color-on-accent'), c('--color-accent-strong')), 7);
    });

    it('keeps text at 7:1 on the scrim, even over a white part of a photograph', () => {
      const scrim = over(c('--color-scrim'), WHITE);
      check('ink on scrim over white', contrast(c('--color-ink'), scrim), 7);
      check('accent-ink on scrim over white', contrast(c('--color-accent-ink'), scrim), 7);
    });

    it('keeps large-text accents at 4.5:1 and graphics at 3:1 on the lightest surface', () => {
      for (const k of ['--color-highlight', '--color-nature']) {
        const [s, v] = worst(c(k), SURFACES);
        check(`${k.slice(8)} (large text, icons), worst on ${s.slice(8)}`, v, 4.5);
      }
      for (const k of ['--color-accent', '--color-line-strong', '--color-ornament', '--color-ink-faint']) {
        const [s, v] = worst(c(k), SURFACES);
        check(`${k.slice(8)} (non-text), worst on ${s.slice(8)}`, v, 3);
      }
      // A filled highlight badge carries on-accent text.
      check('on-accent on highlight', contrast(c('--color-on-accent'), c('--color-highlight')), 7);
    });

    it('keeps the map legible', () => {
      for (const bg of ['--map-ocean', '--map-land', '--map-india', '--map-region']) {
        check(`map-label on ${bg.slice(2)} (no halo)`, contrast(c('--map-label'), c(bg)), 4.5);
        check(`map-pin on ${bg.slice(2)}`, contrast(c('--map-pin'), c(bg)), 3);
      }
      check('map-label on map-label-halo', contrast(c('--map-label'), c('--map-label-halo')), 7);
      check('map-pin-active on map-region', contrast(c('--map-pin-active'), c('--map-region')), 3);
      check('map-india-outline on map-ocean', contrast(c('--map-india-outline'), c('--map-ocean')), 3);
      check('map-india-outline on map-land', contrast(c('--map-india-outline'), c('--map-land')), 3);
    });

    it('reports the figures that are informative, not rules', () => {
      const info = (label: string, value: string) => report.push(`${name} | ${label} | ${value} | - | info`);
      info('map-india against map-land (adjacent fills)', `${contrast(c('--map-india'), c('--map-land')).toFixed(2)}:1`);
      info('map-land against map-ocean (adjacent fills)', `${contrast(c('--map-land'), c('--map-ocean')).toFixed(2)}:1`);
      info('L* accent', lightness(c('--color-accent')).toFixed(1));
      info('L* highlight', lightness(c('--color-highlight')).toFixed(1));
      info('highlight against accent', `${contrast(c('--color-highlight'), c('--color-accent')).toFixed(2)}:1`);
    });
  });
}

describe('theme report', () => {
  it('prints when asked', () => {
    if (process.env.THEME_REPORT) console.log(`\n${report.join('\n')}\n`);
    expect(report.length).toBeGreaterThan(0);
  });
});
