/**
 * The layout standard (docs/DESIGN.md, "Layout standard"), held in the source.
 *
 * A page is consistent because it has no sizes of its own: it takes the frame,
 * the header band and the slots of src/story/layout.tsx and the recipes of
 * src/theme/recipes.ts. This test fails when a template writes a pixel size,
 * a margin or a type size by hand, and when the numbers layout.tsx computes
 * with part from the tokens in theme.css. scripts/audit.mjs measures the same
 * standard on the rendered pages.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { STAGE, slotBox } from '../src/story/stage.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path: string) => readFileSync(join(root, path), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(`${dir}/${entry.name}`) : entry.name.endsWith('.tsx') ? [`${dir}/${entry.name}`] : [],
  );
}

/** Where a size is the geometry of a drawing, not the layout of a page. */
const DRAWN = [
  'src/story/templates/Timeline.tsx', // the year band, the unit charts, the scrubber
  'src/story/templates/Plan.tsx', // the ashram plan and its markers
  'src/story/templates/FestivalGarland.tsx', // the thread and its beads
  'src/story/templates/MapPicture.tsx', // the still of the map
];

const SOURCES = [...walk('src/story'), 'src/map/MapScene.tsx'].filter((file) => !DRAWN.includes(file));

/** A class that sets a size by hand instead of taking a token or a step of the scale. */
const BY_HAND: [name: string, pattern: RegExp][] = [
  ['a width or height in px', /(?<![\w-])(?:min-|max-)?(?:w|h|size)-\[\d[\d.]*px\]/g],
  ['a padding, margin or gap in px', /(?<![\w-])-?(?:p|m)[xytblrse]?-\[\d[\d.]*px\]|(?<![\w-])gap(?:-[xy])?-\[\d[\d.]*px\]/g],
  ['a type size written out', /(?<![\w-])text-\[(?:\d|length:)[^\]]*\]/g],
  ['a line height in px', /(?<![\w-])leading-\[\d[\d.]*px\]/g],
  ['a radius written out', /(?<![\w-])rounded(?:-[a-z]{1,2})?-\[[^\]]*\]/g],
  ['a literal colour', /(?<![\w-])(?:bg|text|border|outline|fill|stroke)-\[#[0-9a-fA-F]{3,8}\]/g],
];

describe('layout standard: tokens', () => {
  const css = read('src/styles/theme.css');
  const token = (name: string) => {
    const found = css.match(new RegExp(`--spacing-${name}:\\s*(\\d+)px`));
    if (!found) throw new Error(`theme.css has no --spacing-${name}`);
    return Number(found[1]);
  };

  it('layout.tsx computes with the numbers theme.css declares', () => {
    expect(STAGE.edge).toBe(token('edge'));
    expect(STAGE.gutter).toBe(token('gutter'));
    expect(STAGE.top).toBe(token('stage-top'));
    expect(STAGE.bottom).toBe(token('stage-bottom'));
    expect(STAGE.band).toBe(token('band'));
    expect(STAGE.lede).toBe(token('lede'));
    expect(STAGE.width).toBe(1920 - token('rail'));
    expect(STAGE.height).toBe(1080 - token('topbar') - token('nav'));
  });

  it('the body is twelve whole columns', () => {
    const column = (STAGE.width - 2 * STAGE.edge - 11 * STAGE.gutter) / 12;
    expect(Number.isInteger(column)).toBe(true);
    expect(slotBox(12, 6).width).toBe(STAGE.width - 2 * STAGE.edge);
    expect(slotBox(6, 6).width * 2 + STAGE.gutter).toBe(slotBox(12, 6).width);
  });

  it('every control clears the touch minimum', () => {
    for (const name of ['control', 'row', 'door']) expect(token(name), name).toBeGreaterThanOrEqual(64);
  });
});

describe('layout standard: source', () => {
  it('no page writes a size by hand', () => {
    const found: string[] = [];
    for (const file of SOURCES) {
      const lines = read(file).split('\n');
      lines.forEach((line, i) => {
        for (const [name, pattern] of BY_HAND) {
          for (const hit of line.matchAll(pattern)) found.push(`${file}:${i + 1}  ${name}: ${hit[0]}`);
        }
      });
    }
    expect(found, `\n${found.join('\n')}\n`).toEqual([]);
  });

  it('every content template stands on the standard frame', () => {
    // The three poster screens (Opener, Doors, Statement) keep their own compositions.
    const framed = ['Place', 'Index', 'MapStop', 'Gallery', 'Trusts', 'Publication', 'QRWall', 'Timeline', 'Counters', 'Plan', 'DayDial', 'FestivalGarland'];
    for (const name of framed) {
      const source = read(`src/story/templates/${name}.tsx`);
      expect(source, `${name} uses <Stage>`).toMatch(/<Stage[\s>]/);
      expect(source, `${name} uses <BeatHeader>`).toMatch(/<BeatHeader[\s>]/);
      expect(source, `${name} sets no inset of its own`).not.toMatch(/"flex h-full[^"]*\bp[xy]-\d/);
    }
  });

  it('one recipe for each control: no page rebuilds a button, a chip or an enlarge mark', () => {
    for (const file of SOURCES.filter((f) => f.includes('/templates/'))) {
      const source = read(file);
      expect(source, `${file} resizes an icon button`).not.toMatch(/buttonIcon\}[^`]*[hw]-\[/);
      expect(source, `${file} draws its own enlarge mark`).not.toMatch(/rounded-full border-2 border-line-strong bg-surface-(?:raised|sunk)[^"`]*"\s*>\s*<Maximize2/);
    }
  });
});
