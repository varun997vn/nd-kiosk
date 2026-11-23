/**
 * The layout standard every content page is built on (docs/DESIGN.md,
 * "Layout standard"). A template does not set its own margins or sizes: it
 * puts a header in the band and slots on the grid.
 *
 *   stage    1572 x 900, inset 48 / 32 / 48 / 16  ->  content 1476 x 852
 *   band     100 px: kicker line, title line. With a standfirst, 82 px more.
 *   body     the rest, 24 px under the band: 12 columns x 6 rows, 24 px gaps
 *   slot     a column span x a row span. Its size never follows its content:
 *            content starts at the top and a short one leaves quiet space.
 *
 * The numbers here are the ones in src/styles/theme.css (`--spacing-*`);
 * tests/ui-standard.test.ts fails if the two part. They are needed in script
 * only to give a photograph its box before it is drawn.
 */
import type { CSSProperties, ReactNode } from 'react';
import { card, panel } from '../theme/recipes.ts';
import { type Rows, type Span } from './stage.ts';
import { Rise } from './ui.tsx';

export { STAGE, slotBox, type Rows, type Span } from './stage.ts';

export const SPAN_CLASS: Record<Span, string> = {
  2: 'col-span-2',
  3: 'col-span-3',
  4: 'col-span-4',
  5: 'col-span-5',
  6: 'col-span-6',
  7: 'col-span-7',
  8: 'col-span-8',
  9: 'col-span-9',
  12: 'col-span-12',
};
export const ROW_CLASS: Record<Rows, string> = {
  1: 'row-span-1',
  2: 'row-span-2',
  3: 'row-span-3',
  4: 'row-span-4',
  5: 'row-span-5',
  6: 'row-span-6',
};

/** The frame of a content page: the standard inset, the header band, then the body. */
export function Stage({ header, children, className = '' }: { header: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div data-ui="stage" className={`flex h-full flex-col px-edge pt-stage-top pb-stage-bottom ${className}`}>
      {header}
      {children}
    </div>
  );
}

/** The body grid: 12 columns by 6 rows under the header band. */
export function Body({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-ui="body" className={`mt-gutter grid min-h-0 flex-1 grid-cols-12 grid-rows-6 gap-gutter ${className}`}>
      {children}
    </div>
  );
}

type SlotProps = {
  /** Left off inside a `Column`, which is one column wide. */
  span?: Span;
  rows: Rows;
  /** `panel`: lit from above, padded. `card`: a brass edge, padded by its own body. `bare`: no surface, only the place on the grid. */
  kind?: 'panel' | 'card' | 'bare';
  /** Order of the entrance, as for `Rise`. */
  index?: number;
  /** Names a bare slot for the audit (`text`). */
  ui?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
};

/** A place on the body grid, of one of the standard sizes, whatever it holds. */
export function Slot({ span, rows, kind = 'panel', index = 0, ui, className = '', style, children }: SlotProps) {
  const surface = kind === 'panel' ? `${panel} p-card` : kind === 'card' ? card : '';
  return (
    <Rise index={index} className={`min-h-0 min-w-0 ${span ? SPAN_CLASS[span] : ''} ${ROW_CLASS[rows]} ${surface} ${className}`} style={style} ui={kind === 'bare' ? ui : kind}>
      {children}
    </Rise>
  );
}

/** A column of the body that keeps the body's rows, so what stands in it is on the same steps. */
export function Column({ span, children, className = '' }: { span: Span; children: ReactNode; className?: string }) {
  return <div className={`row-span-6 grid min-h-0 min-w-0 grid-cols-1 grid-rows-subgrid ${SPAN_CLASS[span]} ${className}`}>{children}</div>;
}

/** A part of a `Column`: so many of its rows. */
export function Rowspan({ rows, children, className = '' }: { rows: Rows; children: ReactNode; className?: string }) {
  return <div className={`min-h-0 min-w-0 ${ROW_CLASS[rows]} ${className}`}>{children}</div>;
}
