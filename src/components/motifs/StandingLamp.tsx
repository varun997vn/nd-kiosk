/**
 * Chapter-opening ornament: the kuthuvilakku, the standing brass lamp that is
 * lit first at any beginning.
 *
 * Drawn from the object: a hamsa on the finial, the five-wick oil dish with
 * its pinched spouts, a turned stem (collar, vase, disc, bulb) and a bell
 * foot on a stepped base. Three flames face the viewer and two smaller ones
 * burn on the far wicks. Rings of light stand behind the dish.
 *
 * One per chapter opening, large (240 px or taller), beside the title and
 * never behind it. It is the only ornament on that screen. Do not shrink it
 * into an icon: under about 140 px the turned stem closes up; use FlameMark.
 */
import { useId } from 'react';
import { FlameShape } from './Flame.tsx';

type Props = {
  /** Height in px. The drawing is 240 x 372. */
  height?: number;
  /** Rings and glow behind the dish. Turn off on a busy ground. */
  rings?: boolean;
  /** Let the rings breathe (opacity only; stops under reduced motion). */
  breathe?: boolean;
  className?: string;
};

export function StandingLamp({ height = 372, rings = true, breathe = true, className = '' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const glow = `lamp-glow-${uid}`;
  const brass = `lamp-brass-${uid}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 372"
      width={(height * 240) / 372}
      height={height}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <radialGradient id={glow} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--color-accent)" stopOpacity={0.5} />
          <stop offset="0.45" stopColor="var(--color-accent)" stopOpacity={0.15} />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity={0} />
        </radialGradient>
        {/* turned brass: dark at the edges, a band of light left of centre */}
        <linearGradient id={brass} gradientUnits="userSpaceOnUse" x1={60} y1={0} x2={180} y2={0}>
          <stop offset="0" style={{ stopColor: 'var(--color-surface-raised)' }} />
          <stop
            offset="0.42"
            style={{ stopColor: 'color-mix(in srgb, var(--color-accent) 46%, var(--color-surface-raised))' }}
          />
          <stop
            offset="0.6"
            style={{ stopColor: 'color-mix(in srgb, var(--color-accent) 22%, var(--color-surface-raised))' }}
          />
          <stop offset="1" style={{ stopColor: 'var(--color-surface-raised)' }} />
        </linearGradient>
      </defs>

      {rings && (
        <g className={breathe ? 'motif-lamp-rings' : undefined}>
          <circle cx={120} cy={112} r={118} fill={`url(#${glow})`} style={{ opacity: 'var(--glow-opacity)' }} />
          <g fill="none" stroke="var(--color-ornament)" opacity={0.8}>
            <circle cx={120} cy={112} r={66} strokeWidth={3} strokeDasharray="1.5 9" strokeLinecap="round" />
            <circle cx={120} cy={112} r={88} strokeWidth={1.4} />
            <circle cx={120} cy={112} r={106} strokeWidth={3} strokeDasharray="1.5 12" strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* far wicks: two smaller flames seen over the back rim of the dish */}
      <FlameShape x={91} y={121} scale={0.62} lean={-4} />
      <FlameShape x={149} y={121} scale={0.62} lean={4} />

      <g
        fill={`url(#${brass})`}
        stroke="var(--color-accent)"
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* hamsa finial, facing left: breast, curved neck, beak, back, raised tail */}
        <path d="M106 80C100 74 101 65 107 60C111 57 112 52 109.5 49L103 50.5L107 44.5C112 41 119 44 119 51C119 57 115 60 118 64.5C124 66 129 63 132 57C134 51 139 45 148 42C148 50 146 58 141 67C137 76 130 81 121 81Z" />
        {/* finial stalk: bead, baluster, seat */}
        <ellipse cx={120} cy={85} rx={7} ry={3.2} />
        <path d="M116.5 88h7c0 5 4 7 4 12c0 4-3 5-3 9v9h-9v-9c0-4-3-5-3-9c0-5 4-7 4-12Z" />
        {/* stem below the dish, drawn first so the dish sits on it */}
        <path d="M112 142h16l-2.5 12h-11Z" />
        <ellipse cx={120} cy={157} rx={17} ry={5} />
        {/* vase (kumbha) */}
        <path d="M113.5 162C113 171 101 176 101 191C101 205 113 209 114.5 218h11C127 209 139 205 139 191C139 176 127 171 126.5 162Z" />
        {/* disc */}
        <ellipse cx={120} cy={223} rx={22} ry={5.5} />
        {/* lower bulb and its ring */}
        <path d="M114 228.5C106 235 106 251 113 259h14C134 251 134 235 126 228.5Z" />
        <ellipse cx={120} cy={263} rx={14.5} ry={4.5} />
        {/* bell foot */}
        <path d="M110.5 267.5h19C131 287 160 296 180 312H60C80 296 109 287 110.5 267.5Z" />
        {/* stepped base */}
        <path d="M54 312h132l6 12H48Z" />
        <rect x={40} y={324} width={160} height={12} rx={2.5} />
        {/* oil dish: shallow bowl, the rim drawn out to a spout at each side */}
        <path d="M49 114C56 120 62 121 70 121H170C178 121 184 120 191 114C190 128 172 142 120 142C68 142 50 128 49 114Z" />
      </g>

      {/* engraved detail: hairlines only, in antique gold */}
      <g fill="none" stroke="var(--color-ornament)" strokeWidth={1.2} strokeLinecap="round">
        {/* second line of the rim */}
        <path d="M64 127C86 133 154 133 176 127" />
        {/* girdle on the vase */}
        <path d="M102.5 187C112 191 128 191 137.5 187M102.5 194C112 198 128 198 137.5 194" />
        {/* lotus petals on the bell foot */}
        <path d="M120 284C114 292 108 300 92 308M120 284C126 292 132 300 148 308M120 284V308M105 289C100 297 88 303 74 308M135 289C140 297 152 303 166 308" />
        {/* hamsa: wing */}
        <path d="M123 71C128 73 133 71 137 65M121 76C127 78 133 76 138 70" />
      </g>
      {/* the front spout, and a row of beads on the base */}
      <g fill="none" stroke="var(--color-accent)" strokeLinecap="round">
        <path d="M110 121C112 129 128 129 130 121" strokeWidth={2.4} />
        <path d="M60 318h120" strokeDasharray="0.1 8" strokeWidth={2.6} />
      </g>
      {/* hamsa: eye */}
      <circle cx={111.5} cy={48.5} r={1.3} fill="var(--color-accent)" />

      {/* near wicks: left spout, right spout, and the front spout before the stalk */}
      <FlameShape x={51} y={115} scale={0.92} lean={-7} />
      <FlameShape x={189} y={115} scale={0.92} lean={7} />
      <FlameShape x={120} y={123} scale={1.05} />
    </svg>
  );
}
