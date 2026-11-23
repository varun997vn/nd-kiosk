/**
 * Template 5, Timeline: dated items as lamps on a thread.
 *
 *   EventStrip        a feature's own dates inside a Place page: read-only
 *                     ticks on a thread, never brass discs
 *   EventsTimeline    the dated events of the institutions on a real time
 *                     scale, so the quiet years are seen (beat 3.3)
 *   PatasalaTimeline  the seven patasalas in founding order, each a card
 *                     whose largest element is its students (beat 4.3)
 *   WorksTimeline     the fifty completed works on a draggable year track
 *                     with the whole span always in sight (beat 4.4)
 *
 * Dates print as precisely as content stores them and no more: a year-only
 * date prints the year alone and is drawn as the whole of that year.
 *
 * Colour: a brass disc is something that opens; the kumkum ring is the one
 * selected; everything that is only read is a tick or cream text.
 */
import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { FlameMark } from '../../components/motifs/index.ts';
import { Media, isFilled } from '../../components/ui/Media.tsx';
import { buttonIcon, label as labelRecipe, panel } from '../../theme/recipes.ts';
import {
  dateParts,
  feature,
  formatDate,
  glossed,
  patasalasByFounding,
  renovations,
  t,
  yearOf,
  type DatedEvent,
  type Feature,
  type Patasala,
} from '../content.ts';
import { workDate } from '../detail.ts';
import { beatOfFeature } from '../journey.ts';
import { motionTokens, stagger, STILL } from '../motion.ts';
import { useRemembered, useStore } from '../store.tsx';
import { BeatHeader, ChipButton, PageChip, Plate, Scroller } from '../ui.tsx';
import type { TimelineProps } from '../types.ts';

/** A lamp on the thread: a brass disc, lit; the selected one wears the flame colour's ring. */
function Lamp({ selected = false, hollow = false, dim = false, large = false }: { selected?: boolean; hollow?: boolean; dim?: boolean; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center rounded-full border-2 transition-[opacity,transform] duration-fast ease-standard ${large ? 'h-14 w-14' : 'h-10 w-10'} ${
        hollow ? 'border-accent bg-surface-raised' : 'border-accent bg-accent'
      } ${selected ? 'scale-110 outline outline-[3px] outline-offset-[3px] outline-highlight' : ''} ${dim ? 'opacity-30' : ''}`}
    >
      {hollow && <FlameMark size={20} />}
    </span>
  );
}

/* --- a feature's dates, inside a Place page ------------------------------------ */

type Dated = { event: DatedEvent; feature?: Feature };

function DateStack({ date, large = false }: { date: string; large?: boolean }) {
  const p = dateParts(date);
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className={`font-display text-accent-ink [font-feature-settings:'lnum','tnum'] ${large ? 'text-headline' : 'text-title'}`}>{p.year}</span>
      <span className="h-[26px] text-[length:var(--text-label)] whitespace-nowrap text-ink-muted">{[p.day, p.month].filter(Boolean).join(' ')}</span>
    </span>
  );
}

type StripProps = {
  items: Dated[];
  /** Kept for the Place template, which asks for the panel size; the strip is read-only at any size. */
  size?: 'stage' | 'panel';
};

/**
 * Dates in order, evenly spaced, each a small tick on the thread. Nothing
 * here opens, so nothing here is a brass disc. The words under a date are the
 * event's short `label` when content has one, and are never cut off.
 */
export function EventStrip({ items }: StripProps) {
  const m = motionTokens();
  return (
    <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      <span aria-hidden="true" className="absolute top-[84px] right-0 left-0 border-t-2 border-ornament" />
      {items.map(({ event }, i) => (
        <motion.li
          key={`${event.date}${event.title}`}
          className="relative flex flex-col items-center gap-1.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.1, 1) }}
        >
          <DateStack date={event.date} />
          <span aria-hidden="true" className="relative block h-4 w-[3px] rounded-full bg-ornament" />
          <span className="px-2 text-center text-[length:var(--text-label)] leading-snug text-ink">{glossed(event.label ?? event.title, 1)}</span>
        </motion.li>
      ))}
    </ol>
  );
}

/* --- events on a time scale (beat 3.3) ------------------------------------------ */

/** The stage inside its padding, and the band the scale is drawn in. */
const BAND = { width: 1476, height: 548 };
/** The year strip across the middle of the band. */
const STRIP = { top: 258, height: 32 };
/** One lamp's column: wide enough for the longest single word of a name at label size. */
const COLUMN = 224;
/** From the strip's edge to the lamp. */
const REACH = 34;

/** A date as a fraction of years. A year-only date is the whole of that year. */
function span(date: string): { from: number; to: number } {
  const [y, m, d] = date.split('-').map(Number);
  if (!m) return { from: y!, to: y! + 1 };
  const at = y! + (m - 1) / 12 + ((d ?? 15) - 1) / 365;
  return { from: at, to: at };
}

/**
 * Positions as near as possible to those wanted, in order, never closer than
 * `gap` and never outside [min, max]: neighbours that would collide share the
 * displacement equally.
 */
function spread(wanted: number[], gap: number, min: number, max: number): number[] {
  type Block = { n: number; sum: number; at: number };
  const clamp = (at: number, n: number) => Math.min(Math.max(at, min), max - (n - 1) * gap);
  const blocks: Block[] = [];
  for (const x of wanted) {
    let block: Block = { n: 1, sum: x, at: clamp(x, 1) };
    while (blocks.length) {
      const before = blocks.at(-1)!;
      if (before.at + before.n * gap <= block.at) break;
      blocks.pop();
      const n = before.n + block.n;
      const sum = before.sum + block.sum - block.n * before.n * gap;
      block = { n, sum, at: clamp(sum / n, n) };
    }
    blocks.push(block);
  }
  return blocks.flatMap((b) => Array.from({ length: b.n }, (_, i) => b.at + i * gap));
}

/**
 * Beat 3.3: the dated events of a set of features against a scale of years.
 * The scale is true, so five quiet years look like five years; lamps stand
 * alternately above and below it, each tied to its own date on the scale, and
 * move sideways only as far as their names need to stay whole.
 */
function EventsTimeline({ props }: { props: TimelineProps }) {
  const { follow } = useStore();
  const m = motionTokens();
  const items = useMemo<Dated[]>(() => {
    const skip = new Set(props.skip ?? []);
    return (props.features ?? [])
      .map(feature)
      .flatMap((f) => f.events.filter((e) => !skip.has(`${f.id}:${e.date}`)).map((event) => ({ event, feature: f })))
      .sort((a, b) => a.event.date.localeCompare(b.event.date));
  }, [props.features, props.skip]);
  const [selected, setSelected] = useRemembered('3.3:lamp', 0);
  const current = items[selected] ?? items[0];

  const layout = useMemo(() => {
    const spans = items.map((item) => span(item.event.date));
    const first = Math.floor(Math.min(...spans.map((s) => s.from)));
    const last = Math.ceil(Math.max(...spans.map((s) => s.to)));
    const start = first - 0.3;
    const scale = BAND.width / (last + 0.05 - start);
    const x = (year: number) => (year - start) * scale;
    const at = spans.map((s) => x((s.from + s.to) / 2));
    // Alternate sides in date order, then give each side's names the room they need.
    const lamp = new Array<number>(items.length);
    for (const side of [0, 1]) {
      const index = items.map((_, i) => i).filter((i) => i % 2 === side);
      spread(index.map((i) => at[i]!), COLUMN + 4, COLUMN / 2, BAND.width - COLUMN / 2).forEach((px, k) => (lamp[index[k]!] = px));
    }
    const repeated = new Set(items.map((i) => i.feature?.id).filter((id, i, all) => all.indexOf(id) !== i));
    return { years: Array.from({ length: last - first }, (_, i) => first + i), last, x, spans, at, lamp, repeated };
  }, [items]);

  const above = (i: number) => i % 2 === 0;
  const selectedX = layout.lamp[selected] ?? 0;

  return (
    <div className="flex h-full flex-col px-12 pt-8">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} count={props.count} />

      <div className="relative mt-2 shrink-0" style={{ height: BAND.height }}>
        {/* the scale of years, and each lamp's tie to its own date on it */}
        <svg aria-hidden="true" viewBox={`0 0 ${BAND.width} ${BAND.height}`} className="absolute inset-0 h-full w-full">
          <rect x={0} y={STRIP.top} width={BAND.width} height={STRIP.height} rx={4} fill="var(--color-surface-sunk)" stroke="var(--color-line)" />
          {[...layout.years, layout.last].map((year) => (
            <line key={year} x1={layout.x(year)} x2={layout.x(year)} y1={STRIP.top} y2={STRIP.top + STRIP.height} stroke="var(--color-line-strong)" strokeWidth={1.5} />
          ))}
          {items.map((item, i) => {
            const s = layout.spans[i]!;
            const lit = i === selected;
            const colour = lit ? 'var(--color-highlight)' : 'var(--color-accent)';
            const edge = above(i) ? STRIP.top : STRIP.top + STRIP.height;
            const reach = above(i) ? STRIP.top - REACH : STRIP.top + STRIP.height + REACH;
            return (
              <g key={`${item.feature?.id}${item.event.date}`}>
                {/* a year-only date is the whole of its year on the scale */}
                {s.to > s.from ? (
                  <rect x={layout.x(s.from) + 2} y={edge - (above(i) ? 0 : 6)} width={layout.x(s.to) - layout.x(s.from) - 4} height={6} fill={colour} />
                ) : (
                  <rect x={layout.at[i]! - 2.5} y={edge - (above(i) ? 0 : 8)} width={5} height={8} fill={colour} />
                )}
                <path d={`M${layout.at[i]} ${edge}L${layout.lamp[i]} ${reach}`} fill="none" stroke={colour} strokeWidth={lit ? 3 : 2} strokeLinecap="round" />
              </g>
            );
          })}
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute right-0 left-0" style={{ top: STRIP.top, height: STRIP.height }}>
          {layout.years.map((year) => (
            <span
              key={year}
              className="absolute top-0 flex h-full items-center justify-center text-[length:var(--text-label)] leading-none text-ink-muted [font-feature-settings:'lnum','tnum']"
              style={{ left: layout.x(year), width: layout.x(year + 1) - layout.x(year) }}
            >
              {year}
            </span>
          ))}
        </div>

        <ol>
          {items.map(({ event, feature: of }, i) => {
            const lit = i === selected;
            const up = above(i);
            const second = of && layout.repeated.has(of.id) ? event.label : undefined;
            return (
              <motion.li
                key={`${of?.id ?? ''}${event.date}${event.title}`}
                className="absolute"
                style={{
                  left: layout.lamp[i]! - COLUMN / 2,
                  width: COLUMN,
                  ...(up ? { bottom: BAND.height - (STRIP.top - REACH) - 4 } : { top: STRIP.top + STRIP.height + REACH - 4 }),
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.1, 1) }}
              >
                <button
                  type="button"
                  aria-pressed={lit}
                  onClick={() => setSelected(i)}
                  className={`flex w-full items-center gap-1 rounded-md ${up ? 'flex-col-reverse' : 'flex-col'}`}
                >
                  <span className="grid h-16 w-16 shrink-0 place-items-center">
                    <Lamp selected={lit} large />
                  </span>
                  <DateStack date={event.date} large />
                  <span className="flex flex-col items-center">
                    {/* a name is printed whole: it wraps between words and is never broken inside one */}
                    <span className={`text-center text-body leading-[1.2] font-semibold [hyphens:none] [overflow-wrap:normal] ${lit ? 'text-ink' : 'text-accent-ink'}`}>
                      {of ? of.title : (event.label ?? event.title)}
                    </span>
                    {second && <span className="text-center text-[length:var(--text-label)] leading-snug text-ink-muted">{second}</span>}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ol>
      </div>

      {current?.feature && (
        <div className={`${panel} relative mt-auto mb-5 flex items-center gap-8 px-5 py-3`}>
          {/* the card belongs to the selected lamp: a notch under it */}
          <span
            aria-hidden="true"
            className="absolute -top-[9px] h-4 w-4 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-highlight bg-surface-raised transition-[left] duration-base ease-standard"
            style={{ left: `${(Math.min(Math.max(selectedX, 40), BAND.width - 40) / BAND.width) * 100}%` }}
          />
          {current.feature.media[0] && (
            <Media id={current.feature.media[0]} displayWidth={300} className="h-[132px] w-[198px] shrink-0 rounded-sm border-b-2 border-accent" />
          )}
          <div className="min-w-0 flex-1">
            <p className={labelRecipe}>{formatDate(current.event.date)}</p>
            <h2 className="text-title text-ink">{current.feature.title}</h2>
            <p className="mt-1 text-body text-ink-muted">{glossed(current.event.title)}</p>
          </div>
          <PageChip page={current.event.page} />
          {beatOfFeature(current.feature.id) && (
            <Plate onPress={() => follow({ to: 'feature', id: current.feature!.id })} trailing={<ChevronRight size={24} aria-hidden="true" />}>
              {t('action.visit')}
            </Plate>
          )}
        </div>
      )}
    </div>
  );
}

/* --- patasalas (beat 4.3) -------------------------------------------------------- */

/** Students to a row of the unit chart, and the rows the largest school needs. */
const ROW = 8;

/**
 * One mark per student in rows of eight, one flame per adhyapak above them.
 * Every school's chart keeps the height of the largest, so forty against six
 * is seen before it is read.
 */
function UnitChart({ patasala, rows, none }: { patasala: Patasala; rows: number; none?: string }) {
  return (
    <span className="flex w-full flex-col items-center gap-2.5">
      <span className="flex h-7 gap-1.5" aria-hidden="true">
        {Array.from({ length: patasala.adhyapaks ?? 0 }, (_, i) => (
          <FlameMark key={i} size={28} />
        ))}
      </span>
      <span className="flex w-[170px] flex-col" style={{ height: rows * 22 - 6 }}>
        {patasala.students !== undefined && patasala.students !== null ? (
          <span className="grid grid-cols-8 content-start gap-[6px]" aria-hidden="true">
            {Array.from({ length: patasala.students }, (_, i) => (
              <span key={i} className="h-4 w-4 rounded-full bg-ink" />
            ))}
          </span>
        ) : (
          none && <span className="text-center text-[length:var(--text-label)] leading-snug text-ink-muted">{none}</span>
        )}
      </span>
    </span>
  );
}

function Tally({ value, label, qualifier, large = false }: { value?: number | null; label: string; qualifier?: string; large?: boolean }) {
  if (value === undefined || value === null) return large ? <span className="h-[72px]" /> : null;
  if (large) {
    return (
      <span className="flex h-[72px] flex-col items-center justify-end">
        {/* the book's own qualifier keeps its line, so every numeral shares a baseline */}
        <span className="h-[22px] text-[length:var(--text-label)] leading-none text-ink-muted">{qualifier ?? ''}</span>
        <span className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="font-display text-headline leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{value}</span>
          <span className="text-body text-ink">{label}</span>
        </span>
      </span>
    );
  }
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      {qualifier && <span className="text-[length:var(--text-label)] text-ink-muted">{qualifier}</span>}
      <span className={`font-display leading-none text-accent-ink [font-feature-settings:'lnum','tnum'] ${large ? 'text-headline' : 'text-title'}`}>{value}</span>
      <span className={`${large ? 'text-body text-ink' : 'text-[length:var(--text-label)] text-ink-muted'}`}>{label}</span>
    </span>
  );
}

/** Beat 4.3: the patasalas in founding order, each a card that opens; one without a date stands last. */
function PatasalaTimeline({ props }: { props: TimelineProps }) {
  const { follow } = useStore();
  const m = motionTokens();
  const schools = patasalasByFounding();
  const dated = schools.filter((p) => p.founded).length;
  const rows = Math.ceil(Math.max(...schools.map((p) => p.students ?? 0)) / ROW);
  const cap = props.cap;

  return (
    <div className="flex h-full flex-col px-12 pt-7">
      <div className="flex items-end justify-between gap-10">
        <div className="min-w-0 flex-1">
          <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} count={props.count} />
          {props.cue && (
            <p className={`${labelRecipe} mt-3 flex items-center gap-3`}>
              <FlameMark size={22} className="shrink-0" />
              {props.cue}
            </p>
          )}
        </div>
        {cap && (
          <figure className="flex w-[740px] shrink-0 items-center gap-5">
            {/* the photograph is the touch target; nothing is drawn over it */}
            <button
              type="button"
              aria-label={t('action.enlargePhoto')}
              disabled={!isFilled(cap.media)}
              onClick={() => follow({ to: 'lightbox', media: [cap.media] })}
              className="shrink-0 rounded-sm border border-line-strong p-1.5 shadow-1 transition-transform duration-fast ease-standard enabled:active:scale-[0.98]"
            >
              {/* a wide window, so the crop falls on the gathering round the slot's focal point */}
              <Media id={cap.media} displayWidth={960} className="h-[160px] w-[440px] rounded-sm" />
            </button>
            <figcaption className="min-w-0">
              <p className={labelRecipe}>{cap.date}</p>
              <p className="mt-1 text-[length:var(--text-label)] leading-snug text-ink-muted">{glossed(cap.caption, 1)}</p>
            </figcaption>
          </figure>
        )}
      </div>

      <ol className="relative mt-5 mb-4 grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${schools.length}, minmax(0, 1fr))` }}>
        {schools.map((school, i) => (
          <motion.li
            key={school.id}
            className="relative flex"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.08, 0.6) }}
          >
            <button
              type="button"
              onClick={() => follow({ to: 'detail', ref: { kind: 'patasala', id: school.id } })}
              className="relative flex w-full flex-col items-center overflow-hidden rounded-md border border-line border-t-2 border-t-line-strong bg-surface-raised px-3 pt-3 pb-2 shadow-1 transition-[transform,background-color,border-color] duration-fast ease-standard active:scale-[0.99] active:border-accent active:bg-surface-tint"
            >
              {/* the thread of founding order runs through the heads of the dated cards */}
              {school.founded && (
                <span aria-hidden="true" className={`absolute top-[84px] border-t-2 border-ornament ${i === 0 ? 'right-0 left-1/2' : i === dated - 1 ? 'right-1/2 left-0' : 'right-0 left-0'}`} />
              )}
              <span className="flex h-[70px] flex-col justify-end">
                {school.founded ? (
                  <DateStack date={school.founded} />
                ) : (
                  props.noDate && <span className="text-center text-[length:var(--text-label)] leading-tight text-ink-muted">{props.noDate}</span>
                )}
              </span>
              <span aria-hidden="true" className="relative grid h-7 w-7 place-items-center">
                {school.founded ? (
                  <span className="block h-4 w-[3px] rounded-full bg-ornament" />
                ) : (
                  <span className="block h-4 w-4 rounded-full border-2 border-ornament" />
                )}
              </span>
              <span className="mt-1 text-center font-display text-title leading-tight text-ink">{school.place.locality}</span>
              <span className="mt-1 flex min-h-[96px] flex-col items-center gap-1">
                <span className="text-center text-[length:var(--text-label)] leading-[1.25] text-ink-muted">{school.name}</span>
              </span>
              <span className="mb-3 flex min-h-[96px] flex-col items-center justify-end">
                {school.vedas.map((veda) => (
                  <span key={veda} className="text-center text-[length:var(--text-label)] leading-tight font-semibold text-accent-ink">
                    {veda}
                  </span>
                ))}
              </span>
              <UnitChart patasala={school} rows={rows} none={props.noStudents} />
              <span className="mt-1 flex flex-col items-center gap-1">
                <Tally value={school.students} label={t('label.students')} qualifier={school.studentsQualifier} large />
                <Tally value={school.adhyapaks} label={t('label.adhyapaks')} />
              </span>
              <ChevronRight size={26} className="absolute right-2 bottom-2 text-accent-ink" aria-hidden="true" />
            </button>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/* --- completed works (beat 4.4) --------------------------------------------------- */

const YEAR_WIDTH = 80;
const PITCH = 64;
/** Clear ground at each end of the track, under the fade of its edges. */
const PAD = 40;
const EDGE_FADE = '[mask-image:linear-gradient(to_right,transparent,#000_40px,#000_calc(100%-40px),transparent)]';

/**
 * Beat 4.4: one lamp per completed work, stacked above its year, on a track
 * that drags. It opens on the earliest years with the first work selected, so
 * a visitor moves forward through time. Beneath it the overview shows every
 * year at once, with a window over the years on the stage.
 */
function WorksTimeline({ props }: { props: TimelineProps }) {
  const m = motionTokens();
  const years = useMemo(() => {
    const all = renovations.map((r) => yearOf(r.date));
    const first = Math.min(...all);
    return Array.from({ length: Math.max(...all) - first + 1 }, (_, i) => first + i);
  }, []);
  const perYear = useMemo(() => years.map((y) => renovations.filter((r) => yearOf(r.date) === y)), [years]);
  const tallest = Math.max(...perYear.map((works) => works.length));
  const [selected, setSelected] = useRemembered('4.4:work', 0);
  const [filter, setFilter] = useState<'primary' | 'other' | null>(null);
  const [view, setView] = useState({ ratio: 0, thumb: 0.5, firstYear: years[0]!, lastYear: years[0]! });
  const track = useRef<HTMLDivElement | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  /** Set while the track is being moved to a chosen work, so the move does not choose another. */
  const seeking = useRef(0);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const current = renovations[selected] ?? renovations[0]!;
  const isPrimary = (work?: string) => work === props.legend?.primary;
  const counted = (work?: string) => filter === null || (filter === 'primary') === isPrimary(work);
  const lit = renovations.filter((r) => yearOf(r.date) <= view.lastYear && counted(r.work)).length;

  const columnOf = (index: number) => years.indexOf(yearOf(renovations[index]!.date));

  const onScroll = (el: HTMLDivElement) => {
    const max = el.scrollWidth - el.clientWidth;
    const clampIndex = (n: number) => Math.min(years.length - 1, Math.max(0, n));
    // The years wholly on the stage: the header counts up to the last of them.
    const first = clampIndex(Math.ceil((el.scrollLeft - PAD) / YEAR_WIDTH));
    const last = clampIndex(Math.floor((el.scrollLeft + el.clientWidth - PAD) / YEAR_WIDTH) - 1);
    setView({ ratio: max > 0 ? el.scrollLeft / max : 0, thumb: el.clientWidth / el.scrollWidth, firstYear: years[first]!, lastYear: years[last]! });
    // When a drag carries the selected lamp off the stage, the card follows to the nearest work still on it.
    if (performance.now() < seeking.current) return;
    const column = columnOf(selectedRef.current);
    if (column >= first && column <= last) return;
    const order = column < first ? years.map((_, i) => i).slice(first, last + 1) : years.map((_, i) => i).slice(first, last + 1).reverse();
    const near = order.find((i) => perYear[i]!.length > 0);
    if (near !== undefined) setSelected(renovations.indexOf(column < first ? perYear[near]![0]! : perYear[near]!.at(-1)!));
  };
  const select = (index: number) => {
    if (index < 0 || index >= renovations.length) return;
    setSelected(index);
    const el = track.current;
    if (!el) return;
    const x = PAD + columnOf(index) * YEAR_WIDTH;
    if (x < el.scrollLeft + PAD || x + YEAR_WIDTH > el.scrollLeft + el.clientWidth - PAD) {
      seeking.current = performance.now() + 900;
      el.scrollTo({ left: x - el.clientWidth / 2 + YEAR_WIDTH / 2, behavior: STILL ? 'auto' : 'smooth' });
    }
  };
  /** The overview: the window is centred on the finger. */
  const scrub = (clientX: number) => {
    const el = track.current;
    const bar = rail.current;
    if (!el || !bar) return;
    const box = bar.getBoundingClientRect();
    const windowWidth = box.width * view.thumb;
    const ratio = Math.min(1, Math.max(0, (clientX - box.left - windowWidth / 2) / (box.width - windowWidth)));
    el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth);
  };

  const kind = filter === 'primary' ? props.legend?.primary : filter === 'other' ? props.legend?.other : undefined;
  const marks = [...years.filter((y) => (y - years[0]!) % 7 === 0 && years.at(-1)! - y > 3), years.at(-1)!];

  return (
    <div className="flex h-full flex-col px-12 pt-8">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} />
      {/* one sentence, and it is true of what is lit on the stage */}
      <p className="mt-2 flex items-baseline gap-4" aria-live="polite">
        <span className="min-w-[1.3em] text-right font-display text-display-lg leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{lit}</span>
        <span className="font-display text-title text-ink [font-feature-settings:'lnum','tnum']">
          {kind ? t('timeline.kindBy', { kind: glossed(kind, 1), year: view.lastYear }) : t('timeline.worksBy', { year: view.lastYear })}
        </span>
      </p>

      <div className="mt-3 flex min-h-0 flex-1 gap-8">
        <div className="flex min-w-0 flex-1 flex-col">
          {props.legend && (
            <div className="mb-1 flex items-center gap-3" data-no-swipe>
              <p className={`${labelRecipe} mr-1`}>{t('timeline.show')}</p>
              <ChipButton pressed={filter === 'primary'} onPress={() => setFilter(filter === 'primary' ? null : 'primary')}>
                <Lamp /> {glossed(props.legend.primary, 1)}
              </ChipButton>
              <ChipButton pressed={filter === 'other'} onPress={() => setFilter(filter === 'other' ? null : 'other')}>
                <Lamp hollow /> {props.legend.other}
              </ChipButton>
            </div>
          )}
          <Scroller
            axis="x"
            bare
            className={`flex-1 ${EDGE_FADE}`}
            onReady={(el) => {
              track.current = el;
              // rests on the earliest years, or on the work the visitor had chosen
              const x = PAD + columnOf(selectedRef.current) * YEAR_WIDTH;
              el.scrollLeft = x + YEAR_WIDTH > el.clientWidth - PAD ? x - el.clientWidth / 2 + YEAR_WIDTH / 2 : 0;
            }}
            onScroll={onScroll}
          >
            <div className="flex h-full items-end" style={{ width: years.length * YEAR_WIDTH + 2 * PAD, paddingLeft: PAD, paddingRight: PAD }}>
              {years.map((year, column) => {
                const works = perYear[column]!;
                // A column only partly on the stage is not yet counted, so its lamps are not yet lit.
                const ahead = year > view.lastYear;
                return (
                  <div key={year} className="flex shrink-0 flex-col items-center justify-end" style={{ width: YEAR_WIDTH }}>
                    <div className="flex flex-col-reverse" style={{ minHeight: tallest * PITCH }}>
                      {works.map((work) => {
                        const index = renovations.indexOf(work);
                        const primary = isPrimary(work.work);
                        return (
                          <motion.button
                            key={work.id}
                            type="button"
                            aria-label={`${work.temple}, ${workDate(work)}`}
                            aria-pressed={selected === index}
                            onClick={() => select(index)}
                            className="grid h-16 w-16 place-items-center"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: m.base, delay: stagger(index, 0.03, 0.6) }}
                          >
                            <Lamp selected={selected === index} hollow={!primary} dim={ahead || !counted(work.work)} />
                          </motion.button>
                        );
                      })}
                    </div>
                    <div className="mt-1 w-full border-t-2 border-ornament pt-1.5 text-center text-[length:var(--text-label)] leading-none text-ink-muted [font-feature-settings:'lnum','tnum']">
                      {year}
                    </div>
                  </div>
                );
              })}
            </div>
          </Scroller>

          {/* the overview: every year as a bar of its works, and a window over the years on the stage */}
          <div
            ref={rail}
            data-no-swipe
            role="slider"
            aria-label={`${years[0]} – ${years.at(-1)}`}
            aria-valuemin={years[0]}
            aria-valuemax={years.at(-1)}
            aria-valuenow={view.lastYear}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              scrub(e.clientX);
            }}
            onPointerMove={(e) => e.buttons > 0 && scrub(e.clientX)}
            className="relative mt-3 mb-4 h-[76px] shrink-0 touch-none rounded-sm border border-line bg-surface-sunk"
          >
            <div className="absolute inset-x-0 top-4 flex h-[32px] items-end" aria-hidden="true">
              {years.map((year, column) => (
                <span key={year} className="flex h-full flex-1 items-end justify-center">
                  <span
                    className={`w-[42%] rounded-t-[2px] ${year >= view.firstYear && year <= view.lastYear ? 'bg-accent' : 'bg-ornament'}`}
                    style={{ height: perYear[column]!.length ? `${Math.max(12, (perYear[column]!.length / tallest) * 100)}%` : 2 }}
                  />
                </span>
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-1 h-[22px]" aria-hidden="true">
              {marks.map((year) => (
                <span
                  key={year}
                  className="absolute text-[length:var(--text-label)] leading-none text-ink-muted [font-feature-settings:'lnum','tnum']"
                  style={{ left: `${((years.indexOf(year) + 0.5) / years.length) * 100}%`, transform: 'translateX(-50%)' }}
                >
                  {year}
                </span>
              ))}
            </div>
            <div
              aria-hidden="true"
              className="absolute -inset-y-[3px] flex min-w-16 items-start justify-center rounded-sm border-2 border-accent-strong"
              style={{ width: `${view.thumb * 100}%`, left: `${view.ratio * (1 - view.thumb) * 100}%` }}
            >
              {/* the grip: three short strokes, so the window reads as something to hold */}
              <span className="-mt-px flex h-3.5 w-16 items-center justify-center gap-1.5 rounded-b-sm bg-accent-strong">
                <span className="h-2 w-0.5 rounded-full bg-on-accent" />
                <span className="h-2 w-0.5 rounded-full bg-on-accent" />
                <span className="h-2 w-0.5 rounded-full bg-on-accent" />
              </span>
            </div>
          </div>
        </div>

        <aside className={`${panel} mb-4 flex w-[400px] shrink-0 flex-col p-6`}>
          <p className={labelRecipe}>{t('label.workOf', { n: selected + 1, total: renovations.length })}</p>
          <div aria-hidden="true" className="mt-2 h-1 rounded-full bg-surface-sunk">
            <div className="h-full rounded-full bg-accent transition-[width] duration-fast ease-standard" style={{ width: `${((selected + 1) / renovations.length) * 100}%` }} />
          </div>
          <p className="mt-5 font-display text-headline text-accent-ink [font-feature-settings:'lnum','tnum']">{workDate(current)}</p>
          <h2 className="mt-2 text-title leading-tight text-ink">{current.temple}</h2>
          {current.place && <p className="mt-2 font-display text-body-lg text-ink-muted">{current.place}</p>}
          {current.work && (
            <p className="mt-5 flex items-start gap-3 border-t border-line pt-5 text-body text-ink">
              <span className="mt-0.5 shrink-0">
                <Lamp hollow={!isPrimary(current.work)} />
              </span>
              <span className="pt-1">{glossed(current.work)}</span>
            </p>
          )}
          <div className="mt-auto flex items-center justify-between pt-4">
            <button
              type="button"
              className={`${buttonIcon} disabled:opacity-35`}
              aria-label={t('action.previousWork')}
              disabled={selected <= 0}
              onClick={() => select(selected - 1)}
            >
              <ChevronLeft size={30} aria-hidden="true" />
            </button>
            <PageChip page={current.page} />
            <button
              type="button"
              className={`${buttonIcon} disabled:opacity-35`}
              aria-label={t('action.nextWork')}
              disabled={selected >= renovations.length - 1}
              onClick={() => select(selected + 1)}
            >
              <ChevronRight size={30} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function TimelineBeat({ props }: { props: TimelineProps }) {
  if (props.variant === 'patasalas') return <PatasalaTimeline props={props} />;
  if (props.variant === 'works') return <WorksTimeline props={props} />;
  return <EventsTimeline props={props} />;
}
