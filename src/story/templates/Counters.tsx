/**
 * Template 6, Counters: one to four large numerals that count up once, each
 * with its label. A figure is shown as the book prints it: the qualifier
 * ("about", "around", "more than") comes from the content, and "1.5 lakh" is
 * not rewritten as 150,000.
 */
import { Globe2 } from 'lucide-react';
import { feature, figure, formatNumber, proseOf, t, type Figure } from '../content.ts';
import { useCountUp } from '../motion.ts';
import { useStore } from '../store.tsx';
import { label as labelRecipe, panel } from '../../theme/recipes.ts';
import { BeatHeader, ChipButton, Hero, LinkPlates, PageChip, Plate } from '../ui.tsx';
import { MantraWeave, StandingLamp } from '../../components/motifs/index.ts';
import type { CountersProps } from '../types.ts';

/** The figures of a feature's stats, worded as its own prose words them. */
export function figuresOf(featureId: string, stats?: number[]): Figure[] {
  const record = feature(featureId);
  const prose = proseOf(record);
  return (stats ?? record.stats.map((_, i) => i)).flatMap((i) => (record.stats[i] ? [figure(record.stats[i], prose)] : []));
}

const NUMERAL = {
  stage: 'text-[length:calc(var(--text-display-xl)*1.9)] leading-none',
  panel: 'text-display-lg',
} as const;

function Counter({ fig, size, playKey, delay }: { fig: Figure; size: 'stage' | 'panel'; playKey: string; delay: number }) {
  const { played } = useStore();
  const shown = useCountUp(fig.value, playKey, played, delay);
  const text = fig.decimals ? shown.toFixed(fig.decimals) : formatNumber(Math.round(shown));
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* the qualifier keeps its line even when absent, so numerals share a baseline */}
      <p className={`${labelRecipe} ${size === 'stage' ? 'h-8' : 'h-7'}`}>{fig.qualifier ?? ''}</p>
      <p className={`font-display font-[560] whitespace-nowrap text-accent-ink [font-feature-settings:'lnum','tnum'] ${NUMERAL[size]}`}>
        {text}
        {fig.unit && <span className={size === 'stage' ? 'ml-4 text-display-lg' : 'ml-2 text-title'}>{fig.unit}</span>}
      </p>
      <p className={`mt-1 text-ink ${size === 'stage' ? 'text-body-lg' : 'text-body leading-snug'}`}>{fig.label}</p>
    </div>
  );
}

type RowProps = { figures: Figure[]; size: 'stage' | 'panel'; playKey: string };

/** A row of counters, at stage or panel size. */
export function Counters({ figures, size, playKey }: RowProps) {
  return (
    <div className={`flex items-start ${size === 'stage' ? 'gap-16' : 'gap-8'}`}>
      {figures.map((fig, i) => (
        <Counter key={fig.label} fig={fig} size={size} playKey={`${playKey}:${i}`} delay={i * 0.25} />
      ))}
    </div>
  );
}

/** Counters as a whole beat (4.7, 6.6, and the first stop of chapter 5). */
export function CountersBeat({ props, beatId }: { props: CountersProps; beatId: string }) {
  const { follow, dispatch } = useStore();
  const figures: Figure[] = props.feature
    ? figuresOf(props.feature, props.stats)
    : (props.derived ?? []).map((d) => ({ value: d.value, decimals: 0, label: d.label, page: 0 }));
  const gallery = props.feature ? feature(props.feature).media : undefined;

  return (
    <div className="relative isolate flex h-full items-center gap-16 px-12 py-10">
      {props.hero ? (
        <Hero id={props.hero} maxWidth={560} maxHeight={640} gallery={gallery} />
      ) : (
        <div className="relative isolate grid h-full w-[300px] shrink-0 place-items-center">
          <MantraWeave fade="pool" strength={0.1} className="[--weave-r:260px]" />
          <StandingLamp height={372} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-8">
        <BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={props.standfirst} />
        <Counters figures={figures} size="stage" playKey={`${beatId}:counters`} />
        {props.plate && (
          <div className={`${panel} flex items-center justify-between gap-6 px-8 py-5`}>
            <div>
              <p className={labelRecipe}>{props.plate.label}</p>
              <p className="font-display text-headline text-ink">{props.plate.value}</p>
            </div>
            {props.plate.page ? <PageChip page={props.plate.page} /> : null}
          </div>
        )}
        {props.chips && (
          <div className="flex flex-wrap gap-3" data-no-swipe>
            {props.chips.map((chip) => (
              <ChipButton key={chip.label} onPress={() => chip.target && follow(chip.target)}>
                {chip.label}
                {chip.count !== undefined && <span className="font-display text-ink [font-feature-settings:'lnum','tnum']">{chip.count}</span>}
              </ChipButton>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-4">
          {props.map && (
            <Plate onPress={() => dispatch({ type: 'openMap' })} icon={<Globe2 size={26} aria-hidden="true" />}>
              {t('action.openMap')}
            </Plate>
          )}
          <LinkPlates links={props.links} />
        </div>
      </div>
    </div>
  );
}
