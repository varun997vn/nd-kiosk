/**
 * The numbers of the layout standard (docs/DESIGN.md, "Layout standard"), for
 * the few places script needs them: a photograph is given its box before it
 * is drawn. They are the `--spacing-*` tokens of src/styles/theme.css, and
 * tests/ui-standard.test.ts fails if the two part. No React here, so tests
 * and tooling can read them.
 */

export const STAGE = {
  width: 1572,
  height: 900,
  edge: 48,
  top: 32,
  bottom: 16,
  gutter: 24,
  band: 100,
  lede: 82,
  columns: 12,
  rows: 6,
} as const;

export type Span = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12;
/** A third, a half, two thirds or the whole of the body. */
export type Rows = 1 | 2 | 3 | 4 | 5 | 6;

/** The size in px of a slot of the body, with or without a standfirst under the band. */
export function slotBox(span: Span, rows: Rows, lede = false) {
  const width = STAGE.width - 2 * STAGE.edge;
  const body = STAGE.height - STAGE.top - STAGE.bottom - STAGE.band - (lede ? STAGE.lede : 0) - STAGE.gutter;
  const column = (width - (STAGE.columns - 1) * STAGE.gutter) / STAGE.columns;
  const track = (body - (STAGE.rows - 1) * STAGE.gutter) / STAGE.rows;
  return {
    width: Math.round(span * column + (span - 1) * STAGE.gutter),
    height: Math.floor(rows * track + (rows - 1) * STAGE.gutter),
  };
}

