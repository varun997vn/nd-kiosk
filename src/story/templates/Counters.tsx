/**
 * Template 6, Counters: one to four large numerals that count up once, each
 * with its label. A figure is shown as the book prints it: the qualifier
 * ("about", "around", "more than") comes from the content, and "1.5 lakh" is
 * not rewritten as 150,000.
 */
import { Globe2 } from 'lucide-react';
import { feature, figure, formatNumber, glossOf, glossed, proseOf, t, type Figure } from '../content.ts';
import { useCountUp } from '../motion.ts';
import { useStore } from '../store.tsx';
import { caption as captionRecipe, label as labelRecipe, numeral, panel } from '../../theme/recipes.ts';
import { Body, Stage, slotBox } from '../layout.tsx';
import { BeatHeader, ChipButton, Hero, LinkPlates, PageChip, Plate } from '../ui.tsx';
import { MantraWeave, StandingLamp } from '../../components/motifs/index.ts';
import type { CountersProps } from '../types.ts';

/** A figure on a page: its label may be the stat's short form, with the rest of the printed label kept apart. */
export type PageFigure = Figure & { rest?: string };

/**
 * The figures of a feature's stats, worded as its own prose words them.
 * With `short`, a stat that has a short label (a cut of the same printed
 * words) shows that, and what the cut left off is returned as `rest`.
 */
export function figuresOf(featureId: string, stats?: number[], short = false): PageFigure[] {
  const record = feature(featureId);
  const prose = proseOf(record);
  return (stats ?? record.stats.map((_, i) => i)).flatMap((i) => {
    const stat = record.stats[i];
    if (!stat) return [];
    const fig = figure(stat, prose);
    if (!short || !stat.short) return [fig];
    const rest = fig.label.startsWith(stat.short) ? fig.label.slice(stat.short.length).replace(/^[\s,]+/, '') : '';
    return [{ ...fig, label: stat.short, rest: rest || undefined }];
  });
}

type CounterProps = { fig: PageFigure; size: 'stage' | 'panel'; playKey: string; delay: number; still: boolean; rest: boolean; qualified: boolean };

function Counter({ fig, size, playKey, delay, still, rest, qualified }: CounterProps) {
  const { played } = useStore();
  const counted = useCountUp(fig.value, playKey, played, delay);
  // A figure that is only being re-read (in a Detail sheet) is never seen at a wrong value.
  const shown = still ? fig.value : counted;
  const text = fig.decimals ? shown.toFixed(fig.decimals) : formatNumber(Math.round(shown));
  return (
    <div className="flex min-w-0 flex-col">
      {/* where any figure of the row has a qualifier, each keeps its line, so the numerals share a baseline */}
      {qualified && <p className={`${labelRecipe} ${size === 'stage' ? 'h-8' : 'h-7'}`}>{fig.qualifier ?? ''}</p>}
      <p className={`whitespace-nowrap ${numeral[size]}`}>
        {text}
        {fig.unit && <span className={size === 'stage' ? 'ml-4 text-display-lg' : 'ml-2 text-title'}>{fig.unit}</span>}
      </p>
      <p className={`mt-1 text-ink ${size === 'stage' ? 'text-body-lg' : 'text-body leading-snug'}`}>{glossed(fig.label)}</p>
      {rest && fig.rest && <p className={`mt-0.5 ${captionRecipe}`}>{glossed(fig.rest)}</p>}
      {fig.unit && fig.whole !== undefined && <p className={`mt-0.5 ${captionRecipe}`}>{`${glossOf(fig.unit) ?? fig.unit}: ${formatNumber(fig.whole)}`}</p>}
    </div>
  );
}

type RowProps = {
  figures: PageFigure[];
  size: 'stage' | 'panel';
  playKey: string;
  /** Show the final values at once (a Detail sheet re-reading a page's figures). */
  still?: boolean;
  /** Print what a short label left off as a second, quieter line. */
  rest?: boolean;
};

/** A row of counters on equal columns, at stage or panel size. */
export function Counters({ figures, size, playKey, still = false, rest = false }: RowProps) {
  return (
    <div
      className={`grid items-start ${size === 'stage' ? 'gap-12' : 'gap-gutter'}`}
      style={{ gridTemplateColumns: `repeat(${figures.length}, minmax(0, 1fr))` }}
    >
      {figures.map((fig, i) => (
        <Counter key={fig.label + i} fig={fig} size={size} playKey={`${playKey}:${i}`} delay={i * 0.25} still={still} rest={rest} qualified={figures.some((f) => f.qualifier)} />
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

  const photo = slotBox(5, 6);
  return (
    <Stage className="relative isolate" header={<BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} />}>
      <Body>
        {props.hero ? (
          <div data-ui="photo" className="col-span-5 row-span-6 flex min-h-0 justify-center pt-6">
            <Hero id={props.hero} maxWidth={photo.width - 22} maxHeight={photo.height - 124} gallery={gallery} round={props.heroRound} />
          </div>
        ) : (
          <div className="relative isolate col-span-5 row-span-6 grid place-items-center">
            <MantraWeave fade="pool" strength={0.1} className="[--weave-r:260px]" />
            <StandingLamp height={372} />
          </div>
        )}
        <div className="col-span-7 row-span-6 flex min-w-0 flex-col gap-6">
          {props.standfirst && <p className="max-w-measure text-body-lg text-ink">{glossed(props.standfirst)}</p>}
          <Counters figures={figures} size="stage" playKey={`${beatId}:counters`} />
          {props.plate && (
            <div data-ui="panel" className={`${panel} flex items-center justify-between gap-6 p-card`}>
              <div>
                <p className={labelRecipe}>{glossed(props.plate.label)}</p>
                <p className="font-display text-headline text-ink">{props.plate.value}</p>
              </div>
              {props.plate.page ? <PageChip page={props.plate.page} /> : null}
            </div>
          )}
          {props.chips && (
            <div className="flex flex-wrap gap-3" data-no-swipe>
              {props.chips.map((chip) => (
                <ChipButton key={chip.label} onPress={() => chip.target && follow(chip.target)} count={chip.count}>
                  {chip.label}
                </ChipButton>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-4">
            {props.map && (
              <Plate onPress={() => dispatch({ type: 'openMap' })} icon={<Globe2 size={24} aria-hidden="true" />}>
                {t('action.openMap')}
              </Plate>
            )}
            {!!props.links?.length && (
              <div>
                <p className={`${labelRecipe} mb-2`}>{t('label.seeAlso')}</p>
                <LinkPlates links={props.links} />
              </div>
            )}
          </div>
        </div>
      </Body>
    </Stage>
  );
}
