/**
 * Template 7, DayDial: a 24-hour band, midnight to midnight, with one bar per
 * timing. Hours come from content as printed; src/story/hours.ts turns them
 * into clock spans. A timing that is not clock time ("As per schedule") is a
 * dotted row with its printed text and no bar. Nothing here says a thing is
 * "open now".
 */
import { motion } from 'framer-motion';
import { dateParts, glossedEach, t, type DatedEvent, type Timing } from '../content.ts';
import { parseHours } from '../hours.ts';
import { motionTokens, STILL } from '../motion.ts';
import { useStore } from '../store.tsx';
import { numeral } from '../../theme/recipes.ts';
import { Body, Slot, Stage } from '../layout.tsx';
import { BeatHeader } from '../ui.tsx';
import { feature } from '../content.ts';
import type { DayDialProps } from '../types.ts';

const DAY = 24 * 60;
const TICKS: [at: number, key: string][] = [
  [0, 'dial.midnight'],
  [6 * 60, 'dial.sixAm'],
  [12 * 60, 'dial.noon'],
  [18 * 60, 'dial.sixPm'],
  [DAY, 'dial.midnight'],
];

type Props = {
  timings: readonly Timing[];
  size: 'stage' | 'panel';
  /** A date numeral beside the dial: the day something began. */
  since?: { label: string; event: DatedEvent };
  /** Per-visit key so the bars grow once. */
  playKey: string;
};

export function DayDial({ timings, size, since, playKey }: Props) {
  const { played } = useStore();
  const m = motionTokens();
  const animate = !STILL && !played.has(playKey);
  const stage = size === 'stage';
  const date = since && dateParts(since.event.date);
  const labels = glossedEach(timings.map((timing) => timing.label));

  return (
    <div className={`flex min-h-0 items-stretch ${stage ? 'gap-14' : 'gap-8'}`}>
      {since && date && (
        <div className={`flex shrink-0 flex-col justify-center border-r border-line ${stage ? 'w-80 pr-12' : 'w-56 pr-card'}`}>
          <p className="text-body text-ink-muted">{since.label}</p>
          <p className={stage ? numeral.large : numeral.panel}>
            {date.year}
          </p>
          {date.month && <p className="font-display text-title text-ink">{[date.day, date.month].filter(Boolean).join(' ')}</p>}
        </div>
      )}
      <div className="@container flex min-w-0 flex-1 flex-col justify-center">
        <div className={`flex flex-col ${stage ? 'gap-7' : 'gap-4'}`}>
          {timings.map((timing, row) => {
            const spans = parseHours(timing.hours);
            return (
              <div key={timing.label + timing.hours}>
                <p className={`flex flex-wrap items-baseline gap-x-4 ${stage ? 'text-body-lg' : 'text-body'}`}>
                  <span className="font-semibold text-ink">{labels[row]}</span>
                  <span className="font-semibold text-accent-ink">{timing.hours}</span>
                </p>
                {spans ? (
                  <div className={`relative mt-1.5 rounded-full bg-surface-sunk shadow-1 ${stage ? 'h-5' : 'h-3.5'}`}>
                    {spans.map((span) => (
                      <motion.span
                        key={span.start}
                        // every bar is brass: the kumkum colour means "selected" and nothing here is
                        className="absolute inset-y-0 origin-left rounded-full bg-accent"
                        style={{ left: `${(span.start / DAY) * 100}%`, width: `${((span.end - span.start) / DAY) * 100}%` }}
                        initial={animate ? { scaleX: 0 } : false}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: m.slow, ease: m.emphasis, delay: animate ? m.base + row * m.fast : 0 }}
                        onAnimationComplete={() => played.add(playKey)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={`mt-1.5 flex items-center ${stage ? 'h-5' : 'h-3.5'}`}>
                    <div className="w-full border-t-2 border-dotted border-line-strong" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* the band's scale */}
        <div className="relative mt-4 h-10 border-t border-line-strong" aria-hidden="true">
          {TICKS.map(([at, key], i) => (
            <span
              key={at}
              className="absolute top-0 flex flex-col text-caption leading-none text-ink-muted"
              style={{
                left: `${(at / DAY) * 100}%`,
                transform: i === 0 ? undefined : i === TICKS.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
                alignItems: i === 0 ? 'flex-start' : i === TICKS.length - 1 ? 'flex-end' : 'center',
              }}
            >
              <span className="mb-1.5 block h-2 w-px bg-line-strong" />
              {/* a narrow band keeps every tick and names midnight and noon */}
              <span className={i % 2 === 1 ? '@max-md:hidden' : ''}>{t(key)}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The dial as a whole beat. */
export function DayDialBeat({ props, beatId }: { props: DayDialProps; beatId: string }) {
  const record = feature(props.feature);
  return (
    <Stage header={<BeatHeader headline={props.headline} standfirst={props.standfirst} />}>
      <Body>
        <Slot span={12} rows={4} className="flex flex-col justify-center">
          <DayDial timings={record.timings} size="stage" playKey={`${beatId}:dial`} />
        </Slot>
      </Body>
    </Stage>
  );
}
