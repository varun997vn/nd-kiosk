/**
 * Texture: the Mahamantra woven in offset rows, after the book's divider
 * pages (for example page 74).
 *
 * It fills its nearest positioned ancestor and sits behind that ancestor's
 * content. THE RULE: it never runs behind copy. A reader must not have to
 * pick a sentence out of the holy name, and the name must not be used as
 * wallpaper under a paragraph. So every use states where it fades away:
 *
 *   <div className="relative isolate">
 *     <MantraWeave fade="to-top" />      // the empty foot of a rail
 *     ...
 *   </div>
 *
 * `fade` names the direction in which the weave dies out; pass `mask` for a
 * custom CSS mask-image when the text block is somewhere else. Use it in the
 * empty foot of a rail, the margin beside a chapter opening, behind the
 * standing lamp. It is switched off in high contrast (--texture-opacity).
 */
import { useId } from 'react';
import { MAHAMANTRA_ROW } from './mahamantra.ts';

const FADES = {
  /** Strongest at the bottom, gone by 55% of the way up. */
  'to-top': 'linear-gradient(to top, #000 0%, transparent 55%)',
  'to-bottom': 'linear-gradient(to bottom, #000 0%, transparent 55%)',
  'to-left': 'linear-gradient(to left, #000 0%, transparent 60%)',
  'to-right': 'linear-gradient(to right, #000 0%, transparent 60%)',
  /** A pool around a point, for behind the lamp: set --weave-x, --weave-y and --weave-r (its radius). */
  pool: 'radial-gradient(circle var(--weave-r, 320px) at var(--weave-x, 50%) var(--weave-y, 50%), #000 0%, transparent 100%)',
} as const;

type Props = {
  /** Where the weave fades to nothing. Required, so no use is unmasked by accident. */
  fade: keyof typeof FADES | 'none';
  /** A CSS mask-image, when none of the named fades clears the text. */
  mask?: string;
  /** Peak strength before the mask, 0 to 1. Keep at or under 0.1. */
  strength?: number;
  className?: string;
};

const ROW_WIDTH = 1760;
const ROW_HEIGHT = 84;

export function MantraWeave({ fade, mask, strength = 0.075, className = '' }: Props) {
  const id = `weave-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const image = mask ?? (fade === 'none' ? undefined : FADES[fade]);
  const row = (x: number, y: number) => (
    <text x={x} y={y} textLength={ROW_WIDTH - 40} lengthAdjust="spacing">
      {MAHAMANTRA_ROW}
    </text>
  );
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${className}`}
      style={{ opacity: 'var(--texture-opacity)', maskImage: image, WebkitMaskImage: image }}
    >
      <defs>
        <pattern id={id} width={ROW_WIDTH} height={ROW_HEIGHT} patternUnits="userSpaceOnUse">
          <g
            fill="var(--color-accent)"
            style={{ fontFamily: 'var(--font-accent)', fontWeight: 600, fontSize: 21, letterSpacing: '0.14em' }}
          >
            {row(20, 28)}
            {/* the second row is offset by half, so the names interlock like a weave */}
            {row(20 - ROW_WIDTH / 2, 70)}
            {row(20 + ROW_WIDTH / 2, 70)}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} opacity={strength} />
    </svg>
  );
}
