/**
 * Template 4, Index: a set of things to touch that lead to places or open a
 * Detail sheet. Three layouts: `grid` (picture cards), `columns` (two to six
 * cards that stand side by side) and `plan` (hotspots on the drawn ashram
 * plan, in Plan.tsx).
 *
 * Brass means touch: a card that leads somewhere has a brass edge and a
 * chevron, and says where it leads; a card that is only read has neither.
 */
import { ChevronRight } from 'lucide-react';
import { FlameMark, LampRule } from '../../components/motifs/index.ts';
import { Niche } from '../../components/motifs/NichePlaceholder.tsx';
import { Media } from '../../components/ui/Media.tsx';
import { card, label as labelRecipe, panel } from '../../theme/recipes.ts';
import { glossed, t } from '../content.ts';
import { useStore } from '../store.tsx';
import { BeatHeader, ChipButton, LinkPlates, Rise } from '../ui.tsx';
import { PlanIndex } from './Plan.tsx';
import type { IndexItem, IndexProps } from '../types.ts';

/* --- grid ---------------------------------------------------------------------- */

/** The picture of a card: one fixed height for the whole grid, whatever the title beneath it runs to. */
const CARD_PICTURE = { width: 300, height: 240 };

/** A card of the grid: a button when it opens something, plain when it is only read. */
function GridCard({ item, onPress, children }: { item: IndexItem; onPress: (target: NonNullable<IndexItem['target']>) => void; children: React.ReactNode }) {
  if (!item.target) return <div className={`${card} w-full text-left`}>{children}</div>;
  return (
    <button
      type="button"
      onClick={() => onPress(item.target!)}
      className={`${card} w-full text-left transition-[transform,background-color,border-color] duration-fast ease-standard active:scale-[0.98] active:border-accent active:bg-surface-tint`}
    >
      {children}
    </button>
  );
}

function Grid({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const items = props.items;
  const columns = items.length > 10 ? 6 : items.length > 8 ? 5 : 4;
  const rows = Math.ceil(items.length / columns);
  // A grid one card short of full has a hole in its last row: the standfirst stands there as a quiet tile.
  const tile = props.standfirst && items.length % columns === columns - 1 ? props.standfirst : undefined;

  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-4">
      <BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={tile ? undefined : props.standfirst} count={props.count} />
      {props.bracket && (
        // The heading the book groups the first cards under, as a rule over them.
        <div className="mt-4 grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} aria-hidden="true">
          <p
            className={`${labelRecipe} flex items-center gap-3 rounded-t-sm border-x border-t-2 border-line-strong px-4 pt-2 leading-tight`}
            style={{ gridColumn: `span ${props.bracket.span}` }}
          >
            <FlameMark size={20} />
            {props.bracket.label}
          </p>
        </div>
      )}
      <div
        className={`grid min-h-0 flex-1 gap-4 ${props.bracket ? 'mt-2' : 'mt-6'}`}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
      >
        {items.map((item, i) => (
          <Rise key={item.id} index={i} className="flex min-h-0">
            <GridCard item={item} onPress={follow}>
              {item.media ? (
                <Media
                  id={item.media}
                  displayWidth={CARD_PICTURE.width}
                  displayHeight={CARD_PICTURE.height}
                  className="min-h-0 w-full flex-1 border-b-2 border-accent"
                />
              ) : (
                // no slot is declared for this card yet: the same unlit niche as its neighbours, without words
                <span className="niche-ground grid min-h-0 w-full flex-1 place-items-center overflow-hidden border-b-2 border-accent">
                  <Niche height={120} />
                </span>
              )}
              <span className={`relative flex shrink-0 flex-col py-3 pr-9 pl-4 ${columns > 5 ? 'h-[150px]' : 'h-[138px]'}`}>
                <span className="font-display text-body leading-tight font-[560] text-ink">{item.title}</span>
                {item.subtitle && <span className="mt-1 text-[length:var(--text-label)] leading-snug text-ink-muted">{item.subtitle}</span>}
                {item.figure && <span className="mt-1 text-[length:var(--text-label)] leading-snug font-semibold text-accent-ink">{glossed(item.figure, 1)}</span>}
                {/* the sign that the card opens, where every other card of the kiosk carries it */}
                {item.target && <ChevronRight size={28} className="absolute right-3 bottom-3 text-accent-ink" aria-hidden="true" />}
              </span>
            </GridCard>
          </Rise>
        ))}
        {tile && (
          <Rise index={items.length} className="flex min-h-0 items-center px-4">
            <p className="text-body-lg text-ink-muted">{glossed(tile)}</p>
          </Rise>
        )}
      </div>
    </div>
  );
}

/* --- columns ------------------------------------------------------------------- */

/** The picture at the head of a column card. */
const COLUMN_PICTURE = { many: 150, few: 232 };

function ColumnBody({ item, many }: { item: IndexItem; many: boolean }) {
  return (
    <>
      {item.keyPhrase && item.stats?.length ? (
        // beside a figure the key phrase is only a label ("Chapter 4"), so one numeral leads the card
        <span className={labelRecipe}>{item.keyPhrase}</span>
      ) : item.keyPhrase && (
        // one size for every key phrase of a set, so the cards line up
        <span className="font-display text-display-lg leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{item.keyPhrase}</span>
      )}
      {item.showTitle !== false && (
        <span className={`font-display leading-tight font-[560] text-ink ${many ? 'text-title' : 'text-headline'}`}>{item.title}</span>
      )}
      {item.stats && item.stats.length > 0 && (
        // the derived figure is the hero of the card: a large numeral over its noun
        <span className="flex gap-5">
          {item.stats.map((stat) => (
            <span key={stat.label} className="flex min-w-0 flex-col">
              <span className="font-display text-display-lg leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{stat.value}</span>
              <span className="mt-1 text-body leading-tight text-ink">{stat.label}</span>
            </span>
          ))}
        </span>
      )}
      {item.body && <span className={`text-ink ${many ? 'text-body leading-snug' : 'text-body-lg'}`}>{glossed(item.body)}</span>}
      {item.list && (
        // two columns that flow, so a long entry does not open a gap beside a short one
        <span className="block columns-2 gap-x-8">
          {item.list.map((entry) => (
            <span key={entry} className="mb-2.5 flex break-inside-avoid gap-3 text-body leading-snug text-ink">
              <span aria-hidden="true" className="mt-[11px] h-2 w-2 shrink-0 rounded-full bg-accent" />
              {glossed(entry, 1)}
            </span>
          ))}
        </span>
      )}
    </>
  );
}

function Columns({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const many = props.items.length > 4;
  const pictured = props.items.some((item) => item.media);
  const pictureHeight = many ? COLUMN_PICTURE.many : COLUMN_PICTURE.few;
  const columns = { gridTemplateColumns: `repeat(${props.items.length}, minmax(0, 1fr))` };

  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-5">
      <BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={props.standfirst} count={props.count} />
      {!props.lamps && <LampRule align="start" className="mt-4 max-w-[520px]" />}
      {/* the cards are as tall as their content and stand together at the middle of the stage */}
      <div className="flex min-h-0 flex-1 flex-col justify-center">
        {props.lamps && (
          // a line of lamps on one thread, one above each card: ornament, not controls
          <div className="relative mb-3 grid gap-5" style={columns} aria-hidden="true">
            <span className="absolute top-1/2 right-0 left-0 border-t-2 border-ornament" />
            {props.items.map((item) => (
              <span key={item.id} className="relative mx-auto grid h-9 w-9 place-items-center rounded-full bg-surface">
                <FlameMark size={26} />
              </span>
            ))}
          </div>
        )}
        <div className="grid gap-5" style={columns}>
          {props.items.map((item, i) => {
            const pad = many ? 'px-4 py-5' : 'px-8 py-7';
            const picture = pictured && (
              <span className="block w-full shrink-0" style={{ height: pictureHeight }}>
                {item.media ? (
                  <Media id={item.media} displayWidth={many ? 240 : 360} displayHeight={pictureHeight} className="h-full w-full border-b-2 border-accent" />
                ) : (
                  <span className="niche-ground grid h-full w-full place-items-center overflow-hidden border-b-2 border-accent">
                    <Niche height={Math.round(pictureHeight * 0.55)} />
                  </span>
                )}
              </span>
            );
            const body = (
              <span className={`flex min-h-0 flex-1 flex-col gap-3 ${pad}`}>
                <ColumnBody item={item} many={many} />
                {item.chips && item.chips.length > 0 && (
                  <span className="mt-auto flex flex-col gap-2.5 pt-3">
                    <span className={labelRecipe}>{t('label.seeAtWork')}</span>
                    <span className="flex flex-wrap gap-2.5">
                      {item.chips.map((chip) => (
                        <ChipButton key={chip.label} onPress={() => chip.target && follow(chip.target)}>
                          {chip.label}
                        </ChipButton>
                      ))}
                    </span>
                  </span>
                )}
                {item.target && (
                  <span className="mt-auto flex items-center justify-end gap-2 pt-2 text-accent-ink">
                    {item.leadsTo && <span className="text-body leading-tight font-semibold">{item.leadsTo}</span>}
                    <ChevronRight size={30} className="shrink-0" aria-hidden="true" />
                  </span>
                )}
              </span>
            );
            const shell = `${pictured ? card : panel} flex w-full flex-col text-left`;
            return (
              <Rise key={item.id} index={i * 2} className="flex">
                {item.target && !item.chips ? (
                  <button
                    type="button"
                    onClick={() => follow(item.target!)}
                    className={`${shell} border-line-strong transition-[transform,background-color,border-color] duration-fast ease-standard active:scale-[0.99] active:border-accent active:bg-surface-tint`}
                  >
                    {picture}
                    {body}
                  </button>
                ) : (
                  // only read: a quiet edge, flat on the stage, no chevron
                  <div className={`${shell} ${props.items.some((other) => other.target) ? 'border-line! bg-surface! shadow-none!' : pictured ? 'border-line' : ''}`}>
                    {picture}
                    {body}
                  </div>
                )}
              </Rise>
            );
          })}
        </div>
      </div>
      <LinkPlates links={props.links} className="mt-4" />
    </div>
  );
}

export function IndexBeat({ props }: { props: IndexProps }) {
  if (props.layout === 'columns') return <Columns props={props} />;
  if (props.layout === 'plan') return <PlanIndex props={props} />;
  return <Grid props={props} />;
}
