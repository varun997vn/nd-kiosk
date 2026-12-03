/**
 * Template 4, Index: a set of things to touch that lead to places or open a
 * Detail sheet. Three layouts: `grid` (picture cards), `columns` (two to six
 * cards that stand side by side) and `plan` (hotspots on the drawn ashram
 * plan, in Plan.tsx).
 *
 * Brass means touch: a card that leads somewhere has a brass edge and a
 * chevron, and says where it leads; a card that is only read has neither.
 *
 * Sizes are the layout standard's (src/story/layout.tsx): a card is a fixed
 * share of the body whatever it holds.
 */
import { ChevronRight } from 'lucide-react';
import { FlameMark, LampRule } from '../../components/motifs/index.ts';
import { Niche } from '../../components/motifs/NichePlaceholder.tsx';
import { Media } from '../../components/ui/Media.tsx';
import { caption as captionRecipe, card, cardPress, label as labelRecipe, numeral, panel } from '../../theme/recipes.ts';
import { glossed, t } from '../content.ts';
import { Body, SPAN_CLASS, Slot, Stage, type Rows, type Span } from '../layout.tsx';
import { useStore } from '../store.tsx';
import { BeatHeader, Bullet, ChipButton, LinkPlates, Rise } from '../ui.tsx';
import { PlanIndex } from './Plan.tsx';
import type { IndexItem, IndexProps } from '../types.ts';

/* --- grid ---------------------------------------------------------------------- */

/** The picture of a card, for the image pipeline: the card's own size is the grid's. */
const CARD_PICTURE = { width: 300, height: 240 };

/** The picture cards stand four, five or six to a row; each is one fixed size whatever its title runs to. */
const GRID_COLUMNS = { 4: 'grid-cols-4', 5: 'grid-cols-5', 6: 'grid-cols-6' } as const;
const GRID_SPAN = ['', 'col-span-1', 'col-span-2', 'col-span-3', 'col-span-4', 'col-span-5', 'col-span-6'];

/** A card of the grid: a button when it opens something, plain when it is only read. */
function GridCard({ item, onPress, children }: { item: IndexItem; onPress: (target: NonNullable<IndexItem['target']>) => void; children: React.ReactNode }) {
  if (!item.target) {
    return (
      <div data-ui="card" className={`${card} w-full text-left`}>
        {children}
      </div>
    );
  }
  return (
    <button type="button" data-ui="card" onClick={() => onPress(item.target!)} className={`${card} ${cardPress} w-full`}>
      {children}
    </button>
  );
}

function Grid({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const items = props.items;
  const columns = items.length > 10 ? 6 : items.length > 8 ? 5 : 4;
  // A grid one card short of full has a hole in its last row: the standfirst stands there as a quiet tile.
  const tile = props.standfirst && items.length % columns === columns - 1 ? props.standfirst : undefined;

  return (
    <Stage header={<BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={tile ? undefined : props.standfirst} count={props.count} />}>
      <div className="mt-gutter flex min-h-0 flex-1 flex-col">
        {props.bracket && (
          // The heading the book groups the first cards under, as a rule over them.
          <div className={`mb-2 grid shrink-0 gap-gutter ${GRID_COLUMNS[columns]}`} aria-hidden="true">
            <p className={`${labelRecipe} flex items-center gap-3 rounded-t-sm border-x border-t-2 border-line-strong px-tile pt-2 leading-tight ${GRID_SPAN[props.bracket.span]}`}>
              <FlameMark size={22} />
              {props.bracket.label}
            </p>
          </div>
        )}
        <div className={`grid min-h-0 flex-1 auto-rows-fr gap-gutter ${GRID_COLUMNS[columns]}`}>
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
                <span className="relative flex h-plate shrink-0 flex-col p-tile">
                  {/* two fixed places on every plate: the title at its head, the second line at its foot */}
                  <span className="line-clamp-3 font-display text-body leading-tight font-[560] text-ink">{item.title}</span>
                  {(item.subtitle || item.figure) && (
                    <span className="mt-auto flex flex-col pr-6">
                      {item.subtitle && <span className={`leading-snug ${captionRecipe}`}>{item.subtitle}</span>}
                      {item.figure && <span className="numerals text-caption leading-snug font-semibold text-accent-ink">{glossed(item.figure, 1)}</span>}
                    </span>
                  )}
                  {/* the sign that the card opens, where every other card of the kiosk carries it */}
                  {item.target && <ChevronRight size={28} className="absolute right-3 bottom-3 text-accent-ink" aria-hidden="true" />}
                </span>
              </GridCard>
            </Rise>
          ))}
          {tile && (
            <Rise index={items.length} className="flex min-h-0 items-center px-tile">
              <p className="text-body-lg text-ink-muted">{glossed(tile)}</p>
            </Rise>
          )}
        </div>
      </div>
    </Stage>
  );
}

/* --- columns ------------------------------------------------------------------- */

/** Two, three, four or six cards side by side: each a fixed share of the twelve columns. */
const COLUMN_SPAN: Record<number, Span> = { 1: 12, 2: 6, 3: 4, 4: 3, 6: 2 };

function ColumnBody({ item, many }: { item: IndexItem; many: boolean }) {
  return (
    <>
      {item.keyPhrase && item.stats?.length ? (
        // beside a figure the key phrase is only a label ("Chapter 4"), so one numeral leads the card
        <span className={labelRecipe}>{item.keyPhrase}</span>
      ) : item.keyPhrase && (
        // one size for every key phrase of a set, so the cards line up
        <span className={numeral.panel}>{item.keyPhrase}</span>
      )}
      {item.showTitle !== false && (
        // beside figures the title keeps two lines whatever it runs to, so the figures of every card start level
        <span className={`font-display leading-tight font-[560] text-ink ${many ? 'text-title' : 'text-headline'} ${item.stats?.length ? 'h-20 shrink-0' : ''}`}>
          {item.title}
        </span>
      )}
      {item.stats && item.stats.length > 0 && (
        // the derived figures are the hero of the card: one to a row, each row one height, a numeral over its noun
        <span className="flex shrink-0 flex-col gap-3">
          {item.stats.map((stat) => (
            <span key={stat.label} className="flex h-32 min-w-0 shrink-0 flex-col">
              <span className={numeral.panel}>{stat.value}</span>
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
              <Bullet />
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
  const listed = props.items.some((item) => item.list);
  const span = COLUMN_SPAN[props.items.length] ?? 3;
  // A card with a picture or a list stands the height of the body; one of a few lines takes half of it.
  const rows: Rows = pictured || listed ? (props.links?.length ? 4 : 6) : 3;

  return (
    <Stage header={<BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={props.standfirst} count={props.count} />}>
      {props.lamps && (
        // a line of lamps on one thread, one above each card: ornament, not controls
        <div className="relative mt-gutter grid shrink-0 grid-cols-12 gap-gutter" aria-hidden="true">
          <span className="absolute top-1/2 right-0 left-0 border-t-2 border-ornament" />
          {props.items.map((item) => (
            <span key={item.id} className={`relative ${SPAN_CLASS[span]}`}>
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-surface">
                <FlameMark size={26} />
              </span>
            </span>
          ))}
        </div>
      )}
      <Body className={props.lamps ? 'mt-3!' : ''}>
        {props.items.map((item, i) => {
          const picture = pictured && (
            <span className={`block w-full shrink-0 ${many ? 'h-40' : 'h-60'}`}>
              {item.media ? (
                <Media id={item.media} displayWidth={many ? 240 : 360} displayHeight={many ? 160 : 240} className="h-full w-full border-b-2 border-accent" />
              ) : (
                <span className="niche-ground grid h-full w-full place-items-center overflow-hidden border-b-2 border-accent">
                  <Niche height={many ? 88 : 132} />
                </span>
              )}
            </span>
          );
          const body = (
            <span className={`flex min-h-0 flex-1 flex-col gap-3 ${many ? 'p-tile' : 'p-card'}`}>
              <ColumnBody item={item} many={many} />
              {item.chips && item.chips.length > 0 && (
                <span className="mt-auto flex flex-col gap-2.5 pt-3">
                  <span className={labelRecipe}>{t('label.seeAtWork')}</span>
                  <span className="flex flex-wrap gap-3">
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
                  <ChevronRight size={28} className="shrink-0" aria-hidden="true" />
                </span>
              )}
            </span>
          );
          const shell = `${pictured ? card : panel} flex h-full w-full flex-col text-left`;
          return (
            <Slot key={item.id} span={span} rows={rows} kind="bare" index={i * 2} className="flex">
              {item.target && !item.chips ? (
                <button type="button" data-ui="card" onClick={() => follow(item.target!)} className={`${shell} ${cardPress} border-line-strong`}>
                  {picture}
                  {body}
                </button>
              ) : (
                // only read: a quiet edge, flat on the stage, no chevron
                <div data-ui="card" className={`${shell} ${props.items.some((other) => other.target) ? 'border-line! bg-surface! shadow-none!' : pictured ? 'border-line' : ''}`}>
                  {picture}
                  {body}
                </div>
              )}
            </Slot>
          );
        })}
        {rows < 6 && (
          // the third of the body the cards leave: the way on if there is one, otherwise the lamp
          <div className={`col-span-12 flex items-center ${rows === 3 ? 'row-span-3' : 'row-span-2'}`}>
            {props.links?.length ? <LinkPlates links={props.links} /> : <LampRule className="mx-auto w-full max-w-measure" />}
          </div>
        )}
      </Body>
    </Stage>
  );
}

export function IndexBeat({ props }: { props: IndexProps }) {
  if (props.layout === 'columns') return <Columns props={props} />;
  if (props.layout === 'plan') return <PlanIndex props={props} />;
  return <Grid props={props} />;
}
