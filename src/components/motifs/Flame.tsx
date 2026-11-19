/**
 * Heading mark: one lamp flame.
 *
 * Stands before a heading, a kicker or the book's name, and is the lit bead
 * on a timeline. One per heading; it is punctuation, not decoration to
 * scatter. The body is `accent`, the hot core is `ink`.
 */
import type { CSSProperties } from 'react';

/** Flame outline and core on a 24 x 32 grid, shared by every lamp motif. */
export const FLAME_BODY =
  'M12.6 1C12.2 6.2 15 9 17.6 12.4C19.7 15.2 21 18 21 21.4C21 26.6 17 30.6 12 30.6C7 30.6 3 26.6 3 21.4C3 17.4 5.2 14.6 7.6 11.6C9.9 8.7 12 6 12.6 1Z';
export const FLAME_CORE =
  'M12.1 15.4C12.3 18.2 16 19.8 16 23.4C16 25.8 14.2 27.6 12 27.6C9.8 27.6 8 25.8 8 23.4C8 20.6 10.9 19 12.1 15.4Z';

type FlameShapeProps = {
  /** Position of the flame's foot (bottom centre), in the parent SVG's units. */
  x: number;
  y: number;
  scale?: number;
  /** Lean, in degrees: flames on outer wicks lean a little outwards. */
  lean?: number;
};

/** A flame for use inside another SVG, placed by its foot. */
export function FlameShape({ x, y, scale = 1, lean = 0 }: FlameShapeProps) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${scale}) translate(-12 -30.6)`}>
      <path d={FLAME_BODY} fill="var(--color-accent)" />
      <path d={FLAME_CORE} fill="var(--color-ink)" />
    </g>
  );
}

type FlameMarkProps = {
  /** Height in px. 24 beside a title, 30 beside a headline. */
  size?: number;
  className?: string;
  style?: CSSProperties;
};

export function FlameMark({ size = 24, className = '', style }: FlameMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 32"
      width={(size * 24) / 32}
      height={size}
      className={`shrink-0 ${className}`}
      style={style}
    >
      <path d={FLAME_BODY} fill="var(--color-accent)" />
      <path d={FLAME_CORE} fill="var(--color-ink)" />
    </svg>
  );
}
