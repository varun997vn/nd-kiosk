/**
 * Template 5, Timeline: dated items as lamps on a thread.
 *
 *   EventStrip        a feature's events, at panel size inside a Place page
 *                     and at stage size across institutions (beat 3.3)
 *   PatasalaTimeline  the seven patasalas in founding order (beat 4.3)
 *   WorksTimeline     the fifty completed works on a draggable year track
 *                     (beat 4.4)
 *
 * Dates print as precisely as content stores them and no more: a year-only
 * date prints the year alone.
 */
import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { FlameMark } from '../../components/motifs/index.ts';
import { Media } from '../../components/ui/Media.tsx';
import { buttonIcon, label as labelRecipe, panel } from '../../theme/recipes.ts';
import {
  dateParts,
  feature,
  formatDate,
  patasalasByFounding,
  renovations,
  t,
  yearOf,
  type DatedEvent,
  type Feature,
  type Patasala,
} from '../content.ts';
import { beatOfFeature } from '../journey.ts';
import { motionTokens, stagger, STILL } from '../motion.ts';
import { useStore } from '../store.tsx';
import { BeatHeader, ChipButton, Hero, PageChip, Plate, Scroller } from '../ui.tsx';
import type { TimelineProps } from '../types.ts';

/** A lamp on the thread: a brass disc, lit; the selected one wears the flame colour's ring. */
function Lamp({ selected = false, hollow = false, dim = false }: { selected?: boolean; hollow?: boolean; dim?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-10 w-10 place-items-center rounded-full border-2 transition-[opacity,transform] duration-fast ease-standard ${
        hollow ? 'border-accent bg-surface-raised' : 'border-accent bg-accent'
      } ${selected ? 'scale-110 outline outline-[3px] outline-offset-[3px] outline-highlight' : ''} ${dim ? 'opacity-30' : ''}`}
    >
      {hollow && <FlameMark size={20} />}
    </span>
  );
}

/* --- events ------------------------------------------------------------------ */

type Dated = { event: DatedEvent; feature?: Feature };

function DateStack({ date, large = false }: { date: string; large?: boolean }) {
  const p = dateParts(date);
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className={`font-display text-accent-ink [font-feature-settings:'lnum','tnum'] ${large ? 'text-headline' : 'text-title'}`}>{p.year}</span>
      <span className="h-[26px] text-[length:var(--text-label)] text-ink-muted">{[p.day, p.month].filter(Boolean).join(' ')}</span>
    </span>
  );
}

type StripProps = {
  items: Dated[];
  size: 'stage' | 'panel';
  selected?: number;
  onSelect?: (index: number) => void;
};

/**
 * Lamps in date order, evenly spaced. They are not on a time scale: several
 * of the book's dates fall within months of each other and would collide, so
 * the thread carries order and each lamp carries its own date.
 */
export function EventStrip({ items, size, selected, onSelect }: StripProps) {
  const m = motionTokens();
  const stage = size === 'stage';
  return (
    <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      <span aria-hidden="true" className={`absolute right-0 left-0 border-t-2 border-ornament ${stage ? 'top-[127px]' : 'top-[115px]'}`} />
      {items.map(({ event, feature: of }, i) => {
        const body = (
          <>
            <DateStack date={event.date} large={stage} />
            <span className="grid h-16 w-16 place-items-center">
              <Lamp selected={selected === i} />
            </span>
            <span
              className={`px-1.5 text-center text-[length:var(--text-label)] leading-snug text-ink [overflow-wrap:anywhere] ${stage ? 'line-clamp-4 font-semibold' : 'line-clamp-5'}`}
            >
              {stage && of ? of.title : event.title}
            </span>
          </>
        );
        return (
          <motion.li
            key={`${of?.id ?? ''}${event.date}${event.title}`}
            className="relative flex justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.1, 1) }}
          >
            {onSelect ? (
              <button type="button" aria-pressed={selected === i} onClick={() => onSelect(i)} className="flex w-full flex-col items-center gap-1.5 rounded-md pb-2">
                {body}
              </button>
            ) : (
              <div className="flex w-full flex-col items-center gap-1.5">{body}</div>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}

/** Beat 3.3: the dated events of a set of features, on one thread. */
function EventsTimeline({ props }: { props: TimelineProps }) {
  const { follow } = useStore();
  const items = useMemo<Dated[]>(() => {
    const skip = new Set(props.skip ?? []);
    return (props.features ?? [])
      .map(feature)
      .flatMap((f) => f.events.filter((e) => !skip.has(`${f.id}:${e.date}`)).map((event) => ({ event, feature: f })))
      .sort((a, b) => a.event.date.localeCompare(b.event.date));
  }, [props.features, props.skip]);
  const [selected, setSelected] = useState(0);
  const current = items[selected];

  return (
    <div className="flex h-full flex-col px-12 pt-10">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} count={props.count} />
      <div className="flex flex-1 flex-col justify-center" data-no-swipe>
        <EventStrip items={items} size="stage" selected={selected} onSelect={setSelected} />
      </div>
      {current?.feature && (
        <div className={`${panel} mb-8 flex items-center gap-8 p-6`}>
          {current.feature.media[0] && (
            <Media id={current.feature.media[0]} displayWidth={240} className="h-[150px] w-[225px] shrink-0 rounded-sm border-b-2 border-accent" />
          )}
          <div className="min-w-0 flex-1">
            <p className={labelRecipe}>{formatDate(current.event.date)}</p>
            <h2 className="text-title text-ink">{current.feature.title}</h2>
            <p className="mt-1 text-body text-ink-muted">{current.event.title}</p>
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

/* --- patasalas ----------------------------------------------------------------- */

/** One seated student per dot, in rows of ten; one flame per adhyapak above them. */
function UnitChart({ patasala }: { patasala: Patasala }) {
  return (
    <span className="flex flex-col items-center gap-2" aria-hidden="true">
      <span className="flex h-6 gap-1.5">
        {Array.from({ length: patasala.adhyapaks ?? 0 }, (_, i) => (
          <FlameMark key={i} size={22} />
        ))}
      </span>
      <span className="grid h-[52px] grid-cols-10 content-start gap-[5px]">
        {Array.from({ length: patasala.students ?? 0 }, (_, i) => (
          <span key={i} className="h-2 w-2 rounded-full bg-ink-muted" />
        ))}
      </span>
    </span>
  );
}

function Tally({ value, label, approx }: { value?: number; label: string; approx?: boolean }) {
  if (value === undefined) return null;
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      {approx && <span className="text-[length:var(--text-label)] text-ink-muted">{t('label.approx')}</span>}
      <span className="font-display text-title text-accent-ink [font-feature-settings:'lnum','tnum']">{value}</span>
      <span className="text-[length:var(--text-label)] text-ink-muted">{label}</span>
    </span>
  );
}

/** Beat 4.3: the patasalas in founding order, evenly spaced; one without a date stands last, apart. */
function PatasalaTimeline({ props }: { props: TimelineProps }) {
  const { follow } = useStore();
  const m = motionTokens();
  const schools = patasalasByFounding();
  const dated = schools.filter((p) => p.founded).length;

  return (
    <div className="flex h-full flex-col px-12 pt-8">
      <div className="flex items-center justify-between gap-10">
        <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} count={props.count} className="min-w-0 flex-1" />
        {props.cap && (
          <div className="flex w-[430px] shrink-0 items-center gap-5">
            <Hero id={props.cap.media} maxWidth={190} maxHeight={130} plinth={false} caption={false} />
            <p className="text-[length:var(--text-label)] leading-snug text-ink-muted">{props.cap.line}</p>
          </div>
        )}
      </div>

      <ol className="relative mt-6 grid flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${schools.length}, minmax(0, 1fr))` }} data-no-swipe>
        {/* the thread runs only under the schools that have a date */}
        <span
          aria-hidden="true"
          className="absolute top-[108px] left-0 border-t-2 border-ornament"
          style={{ width: `calc(${(dated / schools.length) * 100}% - 12px)` }}
        />
        {schools.map((school, i) => (
          <motion.li
            key={school.id}
            className="flex"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.08, 0.6) }}
          >
            <button
              type="button"
              onClick={() => follow({ to: 'detail', ref: { kind: 'patasala', id: school.id } })}
              className="flex w-full flex-col items-center gap-1.5 rounded-md border border-transparent px-1 pb-3 transition-colors duration-fast ease-standard active:border-line-strong active:bg-surface-tint"
            >
              <span className="flex h-[76px] flex-col justify-end">{school.founded && <DateStack date={school.founded} />}</span>
              <span className="grid h-16 w-16 place-items-center">
                <Lamp hollow={!school.founded} />
              </span>
              <span className="font-display text-title leading-tight text-ink">{school.place.locality}</span>
              <span className="line-clamp-3 min-h-[78px] px-1 text-center text-[length:var(--text-label)] leading-snug text-ink-muted">{school.name}</span>
              <UnitChart patasala={school} />
              <Tally value={school.students} label={t('label.students')} approx={school.studentsApprox} />
              <Tally value={school.adhyapaks} label={t('label.adhyapaks')} />
              <span className="mt-3 flex flex-col items-center gap-1 border-t border-line pt-3">
                {school.vedas.map((veda) => (
                  <span key={veda} className="text-center text-[length:var(--text-label)] leading-tight font-semibold text-accent-ink">
                    {veda}
                  </span>
                ))}
              </span>
            </button>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/* --- completed works ------------------------------------------------------------ */

const YEAR_WIDTH = 80;
const PITCH = 64;

/** Beat 4.4: one lamp per completed work, stacked above its year, on a track that drags. */
function WorksTimeline({ props }: { props: TimelineProps }) {
  const m = motionTokens();
  const years = useMemo(() => {
    const all = renovations.map((r) => yearOf(r.date));
    const first = Math.min(...all);
    return Array.from({ length: Math.max(...all) - first + 1 }, (_, i) => first + i);
  }, []);
  const tallest = Math.max(...years.map((y) => renovations.filter((r) => yearOf(r.date) === y).length));
  const [selected, setSelected] = useState(renovations.length - 1);
  const [filter, setFilter] = useState<'primary' | 'other' | null>(null);
  const [view, setView] = useState({ ratio: 1, thumb: 0.5, lastYear: years.at(-1)! });
  const track = useRef<HTMLDivElement | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const current = renovations[selected]!;
  const isPrimary = (work?: string) => work === props.legend?.primary;
  const lit = renovations.filter((r) => yearOf(r.date) <= view.lastYear).length;

  const onScroll = (el: HTMLDivElement) => {
    const max = el.scrollWidth - el.clientWidth;
    const lastYear = years[Math.min(years.length - 1, Math.max(0, Math.floor((el.scrollLeft + el.clientWidth) / YEAR_WIDTH) - 1))]!;
    setView({ ratio: max > 0 ? el.scrollLeft / max : 1, thumb: el.clientWidth / el.scrollWidth, lastYear });
  };
  const select = (index: number) => {
    const next = (index + renovations.length) % renovations.length;
    setSelected(next);
    const el = track.current;
    if (!el) return;
    const x = years.indexOf(yearOf(renovations[next]!.date)) * YEAR_WIDTH;
    if (x < el.scrollLeft || x + YEAR_WIDTH > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: x - el.clientWidth / 2 + YEAR_WIDTH / 2, behavior: STILL ? 'auto' : 'smooth' });
    }
  };
  /** The scrubber: a 64 px brass thumb mapped to the track. */
  const scrub = (clientX: number) => {
    const el = track.current;
    const bar = rail.current;
    if (!el || !bar) return;
    const box = bar.getBoundingClientRect();
    const thumbWidth = Math.max(64 * (box.width / bar.offsetWidth), box.width * view.thumb);
    const ratio = Math.min(1, Math.max(0, (clientX - box.left - thumbWidth / 2) / (box.width - thumbWidth)));
    el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth);
  };

  return (
    <div className="flex h-full flex-col px-12 pt-8">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst}>
        <div className="flex shrink-0 items-end gap-10">
          <div className="text-right">
            <p className="font-display text-display-lg text-accent-ink [font-feature-settings:'lnum','tnum']">{lit}</p>
            <p className={labelRecipe}>{t('label.worksCompleted')}</p>
          </div>
          <p className="w-[150px] text-right font-display text-display-lg text-ink [font-feature-settings:'lnum','tnum']">{view.lastYear}</p>
        </div>
      </BeatHeader>

      <div className="mt-5 flex min-h-0 flex-1 gap-8">
        <div className="flex min-w-0 flex-1 flex-col">
          {props.legend && (
            <div className="mb-2 flex gap-3" data-no-swipe>
              <ChipButton pressed={filter === 'primary'} onPress={() => setFilter(filter === 'primary' ? null : 'primary')}>
                <Lamp /> {props.legend.primary}
              </ChipButton>
              <ChipButton pressed={filter === 'other'} onPress={() => setFilter(filter === 'other' ? null : 'other')}>
                <Lamp hollow /> {props.legend.other}
              </ChipButton>
            </div>
          )}
          <Scroller
            axis="x"
            bare
            className="flex-1"
            onReady={(el) => {
              track.current = el;
              el.scrollLeft = el.scrollWidth; // rests on the most recent years
            }}
            onScroll={onScroll}
          >
            <div className="flex h-full items-end" style={{ width: years.length * YEAR_WIDTH }}>
              {years.map((year) => {
                const works = renovations.filter((r) => yearOf(r.date) === year);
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
                            aria-label={`${work.temple}, ${formatDate(work.date, true)}`}
                            aria-pressed={selected === index}
                            onClick={() => select(index)}
                            className="grid h-16 w-16 place-items-center"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: m.base, delay: stagger(index, 0.03, 1.5) }}
                          >
                            <Lamp
                              selected={selected === index}
                              hollow={!primary}
                              dim={filter !== null && (filter === 'primary') !== primary}
                            />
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
            className="relative mt-3 mb-4 h-16 shrink-0 touch-none"
          >
            <div className="absolute top-1/2 right-0 left-0 h-2 -translate-y-1/2 rounded-full bg-surface-sunk shadow-1" />
            <div
              className="absolute top-1/2 h-11 min-w-16 -translate-y-1/2 rounded-full border-2 border-on-accent/40 bg-accent-strong shadow-2"
              style={{ width: `${view.thumb * 100}%`, left: `calc(${view.ratio} * (100% - max(64px, ${view.thumb * 100}%)))` }}
            />
          </div>
        </div>

        <aside className={`${panel} mb-4 flex w-[400px] shrink-0 flex-col p-6`}>
          <p className={labelRecipe}>{t('label.workOf', { n: selected + 1, total: renovations.length })}</p>
          <p className="mt-3 font-display text-headline text-accent-ink [font-feature-settings:'lnum','tnum']">{formatDate(current.date, true)}</p>
          <h2 className="mt-2 text-title leading-tight text-ink">{current.temple}</h2>
          {current.place && <p className="mt-1 text-body text-ink-muted">{current.place}</p>}
          {current.work && (
            <p className="mt-4 flex items-start gap-3 text-body text-ink">
              <span className="mt-0.5 shrink-0">
                <Lamp hollow={!isPrimary(current.work)} />
              </span>
              <span className="pt-1">{current.work}</span>
            </p>
          )}
          <div className="mt-auto flex items-center justify-between pt-4">
            <button type="button" className={buttonIcon} aria-label={t('action.previousWork')} onClick={() => select(selected - 1)}>
              <ChevronLeft size={30} aria-hidden="true" />
            </button>
            <PageChip page={current.page} />
            <button type="button" className={buttonIcon} aria-label={t('action.nextWork')} onClick={() => select(selected + 1)}>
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
