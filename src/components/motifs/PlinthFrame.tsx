/**
 * Frame: the stepped plinth of a temple base turned into four corners.
 *
 * Each corner is a doubled moulding that steps in once towards the box (the
 * courses of a plinth, seen in section), closes each arm with a bead, and
 * carries a lotus bud on its outer angle, pointing away from the picture.
 *
 * The whole drawing lies OUTSIDE the box it frames: the box's own corner is
 * at 24,24 on the 60-unit grid and nothing is drawn beyond it. So the frame
 * can stand around a photograph without ever touching the picture. It needs
 * clear space of 0.4 x `size` on every side.
 *
 * Use on the one framed object of a screen: the hero photograph, a QR tile,
 * a pull quote. Never put two framed objects side by side.
 */
import type { ReactNode } from 'react';

/** Where the framed box's corner sits on the corner's 60-unit grid. */
const BOX_CORNER = 24 / 60;

type CornerProps = { size?: number; className?: string };

/** One corner, drawn for the top left; the frame mirrors it for the others. */
export function PlinthCorner({ size = 60, className = '' }: CornerProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 60" width={size} height={size} className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="miter">
        {/* outer course: heavy brass, stepping in once at the corner */}
        <path d="M5 54V32h7V12h20V5h22" stroke="var(--color-accent)" strokeWidth={2.6} />
        {/* inner course: a hairline close to the box, with its own small step */}
        <path d="M17 54V38h2.5V19.5H38V17h16" stroke="var(--color-ornament)" strokeWidth={1.3} />
      </g>
      {/* beads closing each arm */}
      <g fill="var(--color-accent)">
        <circle cx={5} cy={58.2} r={1.8} />
        <circle cx={58.2} cy={5} r={1.8} />
      </g>
      <g fill="var(--color-ornament)">
        <circle cx={17} cy={58} r={1.2} />
        <circle cx={58} cy={17} r={1.2} />
      </g>
      {/* lotus bud on the outer angle, opening away from the picture */}
      <g transform="translate(9.2 9.2) rotate(-45)">
        <path
          d="M0 4C-4.2 2.4-6.6-1.4-6.4-5.6C-4-4.8-2.2-3.4-1.2-1.4Z M0 4C4.2 2.4 6.6-1.4 6.4-5.6C4-4.8 2.2-3.4 1.2-1.4Z"
          fill="var(--color-ornament)"
        />
        <path d="M0 4.6C-3.2 1.4-3.2-5 0-10.6C3.2-5 3.2 1.4 0 4.6Z" fill="var(--color-accent)" />
      </g>
    </svg>
  );
}

type FrameProps = {
  children: ReactNode;
  /** Corner size in px. 60 for a hero, 44 for a card-sized object. */
  size?: number;
  className?: string;
};

export function PlinthFrame({ children, size = 60, className = '' }: FrameProps) {
  const out = -Math.round(size * BOX_CORNER);
  const corners = [
    { key: 'tl', style: { top: out, left: out } },
    { key: 'tr', style: { top: out, right: out, transform: 'scaleX(-1)' } },
    { key: 'bl', style: { bottom: out, left: out, transform: 'scaleY(-1)' } },
    { key: 'br', style: { bottom: out, right: out, transform: 'scale(-1)' } },
  ];
  return (
    <div className={`relative ${className}`}>
      {children}
      {corners.map((c) => (
        <span key={c.key} aria-hidden="true" className="pointer-events-none absolute block" style={c.style}>
          <PlinthCorner size={size} className="block" />
        </span>
      ))}
    </div>
  );
}
