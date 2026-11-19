/**
 * Divider: the agal vilakku, the small clay bowl lamp, between two strings
 * of beads whose rules fade out like light along a wall.
 *
 * Use under a chapter or page title and between major sections. `align`
 * "start" drops the leading rule so the lamp sits at the left margin under a
 * left-aligned heading. Line work is `ornament`; only the flame is brass.
 */
import { FlameShape } from './Flame.tsx';

type LampRuleProps = {
  align?: 'center' | 'start';
  className?: string;
};

export function LampRule({ align = 'center', className = '' }: LampRuleProps) {
  const line = 'h-[2px] flex-1';
  return (
    <div aria-hidden="true" className={`flex items-center gap-[18px] text-ornament ${className}`}>
      {align === 'center' && (
        <span className={line} style={{ background: 'linear-gradient(to left, currentColor, transparent)' }} />
      )}
      <svg viewBox="0 0 144 40" width={144} height={40} className="shrink-0">
        <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          {/* bead strings */}
          <path d="M0 24H26M118 24h26" />
          {/* bowl: a rolled lip, a shallow belly, a small foot */}
          <path d="M48 21.500H96" />
          <path d="M50.500 21.500C52 30 60 35 72 35s20-5 21.500-13.500" fill="var(--color-surface)" />
          <path d="M65 37.500h14" />
          {/* the pinched spouts of an agal, one each side */}
          <path d="M48 21.500l-4.500-2.200M96 21.500l4.500-2.200" />
        </g>
        <g fill="currentColor">
          <circle cx={33} cy={24} r={2.6} />
          <circle cx={111} cy={24} r={2.6} />
          <path d="M12 19.500l4.500 4.500-4.500 4.500L7.500 24zM132 19.500l4.500 4.500-4.500 4.500-4.500-4.500z" />
        </g>
        <FlameShape x={72} y={22.500} scale={0.72} />
      </svg>
      <span className={line} style={{ background: 'linear-gradient(to right, currentColor, transparent)' }} />
    </div>
  );
}
