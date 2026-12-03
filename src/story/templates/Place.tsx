/**
 * Template 3, Place: one feature per page. The header band (kicker, title,
 * subtitle), a framed photograph (touched to enlarge), the standfirst, at
 * most two fact rows, and whichever infographic panels the record's content
 * can draw.
 *
 * Two fixed arrangements, and no others (docs/DESIGN.md, "Layout standard"):
 *
 *   large    the photograph in the left six columns, the height of the body;
 *            the text and at most one small panel in the right six.
 *   compact  the photograph in the top left four columns, the text beside
 *            it; the panels in one row of fixed height beneath.
 *
 * A page is `large` when it has little else to show, or when its photograph
 * is an upright one that a small frame would lose; otherwise `compact`. The
 * photograph is always shown whole, as large as its slot allows, and a small
 * original is given a smaller frame rather than being blown up.
 *
 * Nothing is said twice: a fact row whose value the standfirst already
 * prints is left off, and so is a section heading equal to the page title.
 * Editorial notes (`flags`) are never read here.
 */
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { FlameMark } from '../../components/motifs/index.ts';
import { Media, isFilled, mediaMeta } from '../../components/ui/Media.tsx';
import { caption as captionRecipe, card, cardPress, label as labelRecipe, numeral, panel as panelRecipe, thumb, tile } from '../../theme/recipes.ts';
import { dateParts, feature, formatDate, formatNumber, glossed, publication, t, type Fact, type Feature, type Publication } from '../content.ts';
import { Body, Column, ROW_CLASS, Slot, Stage, slotBox, type Rows, type Span } from '../layout.tsx';
import { useStore } from '../store.tsx';
import { BeatHeader, Bullet, Chip, ChipButton, FactRow, Hero, LinkPlates, PageChip, Rise, fitBox } from '../ui.tsx';
import { Counters, figuresOf } from './Counters.tsx';
import { DayDial } from './DayDial.tsx';
import { FestivalGarland } from './FestivalGarland.tsx';
import { QRTile } from './QRWall.tsx';
import { EventStrip } from './Timeline.tsx';
import type { PanelSpec, PlaceProps, Target } from '../types.ts';

/** A feature or a publication, read the same way. */
type Rec = Pick<Feature, 'title' | 'standfirst' | 'facts' | 'media'> &
  Partial<Pick<Feature, 'subtitle' | 'place' | 'timings' | 'festivals' | 'events' | 'sections' | 'body'>> & { id: string; page?: number; featureId?: string };

function recordOf(ref: PlaceProps['record']): Rec {
  if (ref.type === 'publication') {
    const p: Publication = publication(ref.id);
    return { ...p };
  }
  const f = feature(ref.id);
  return { ...f, page: f.pages[0], featureId: f.id };
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
/** Whether `sentence` already says `value` (ignoring case and punctuation). */
const says = (sentence: string | undefined, value: string) => !!sentence && plain(sentence).includes(plain(value));

/** The fact rows worth printing beside a standfirst: not the ones it already states. */
const freshFacts = (facts: Fact[], standfirst: string | undefined) => facts.filter((fact) => !says(standfirst, fact.value));

/** "The 1st of January every year" as a date plate's three parts; null when the fact is not such a date. */
function yearlyDate(value: string) {
  const found = value.match(/^(?:the\s+)?(\d{1,2})(st|nd|rd|th)?\s+(?:of\s+)?([A-Z][a-z]+)\s+(.+)$/i);
  return found
    ? {
        day: found[1]!,
        ordinal: found[2] ?? '',
        month: found[3]!,
        rest: found[4]!,
      }
    : null;
}

type Built = {
  node: ReactNode;
  /** How much of a row of panels it wants, against its neighbours. */
  weight: number;
  /** The least span it can be read in, in a row of panels. */
  min?: Span;
  /** Draws its own surfaces: no panel chrome round it. */
  bare?: boolean;
  /** Needs more than a third of the body's height. */
  long?: boolean;
  /** Needs half of the body's height. */
  deep?: boolean;
  /** Little enough to stand under the text beside a large photograph. */
  small?: boolean;
  /** The rows of the body it needs when it stands in a six-column stack beside the photograph. */
  need: Rows;
  /** Can stand in the two rows under a two-thirds photograph. */
  under?: boolean;
  /** ...and can share those two rows with another, half the width each. */
  half?: boolean;
  /** Needs the whole width of the body: never stacked beside the photograph. */
  wide?: boolean;
  /** What it draws when stacked or set under the photograph, where that differs from a row of panels. */
  at?: (place: 'stack' | 'under' | 'half') => ReactNode;
};

function PanelHead({ children }: { children: string }) {
  return (
    <h2 className="mb-3 flex items-center gap-3 text-title leading-tight text-ink">
      <FlameMark size={22} className="shrink-0" />
      {children}
    </h2>
  );
}

/** A fact that is a door: the brass outline, its label over its value, and the chevron. */
function FactDoor({ fact, onPress, large = false }: { fact: Fact; onPress: () => void; large?: boolean }) {
  return (
    <button type="button" data-ui="tile" onClick={onPress} className={`${tile} w-full items-center gap-5 px-card py-2 ${large ? 'min-h-door' : 'min-h-row'}`}>
      <span className="min-w-0 flex-1">
        <span className={`${labelRecipe} block`}>{fact.label}</span>
        <span className={`block text-ink ${large ? 'font-display text-title leading-tight' : 'text-body-lg'}`}>{fact.value}</span>
      </span>
      <ChevronRight size={28} className="shrink-0 text-accent-ink" aria-hidden="true" />
    </button>
  );
}

/** One infographic panel: what it draws and how much of the row it wants. */
function buildPanel(spec: PanelSpec, rec: Rec, beatId: string, follow: (target: Target) => void, standfirst: string | undefined): Built | null {
  switch (spec.kind) {
    case 'dayDial': {
      if (!rec.timings?.length) return null;
      const event = spec.since && rec.events?.[spec.since.event];
      return {
        weight: event ? 2.2 : 1.4,
        min: 4,
        long: rec.timings.length > 1,
        need: event || rec.timings.length > 1 ? 3 : 2,
        under: !event && rec.timings.length === 1,
        half: !event && rec.timings.length === 1,
        node: (
          <>
            <PanelHead>{spec.title ?? t('label.timings')}</PanelHead>
            <DayDial timings={rec.timings} size="panel" since={event && spec.since ? { label: spec.since.label, event } : undefined} playKey={`${beatId}:dial`} />
          </>
        ),
        // Beside the photograph the band needs the panel's whole width: the date it began stands in the heading.
        at:
          event && spec.since
            ? () => (
                <>
                  <div className="flex items-baseline justify-between gap-6">
                    <PanelHead>{spec.title ?? t('label.timings')}</PanelHead>
                    <p className="text-body text-ink-muted">
                      {spec.since!.label} <span className="numerals font-display text-title text-accent-ink">{formatDate(event.date)}</span>
                    </p>
                  </div>
                  <DayDial timings={rec.timings!} size="panel" playKey={`${beatId}:dial`} />
                </>
              )
            : undefined,
      };
    }
    case 'garland': {
      const festivals = rec.festivals ?? [];
      if (!festivals.length) return null;
      return {
        weight: festivals.length > 8 ? 1.6 : festivals.length > 5 ? 1.25 : 1,
        min: 4,
        deep: festivals.length > 4,
        need: festivals.length > 4 ? 3 : 2,
        under: festivals.length <= 9 && festivals.reduce((n, f) => n + f.name.length + (f.detail?.length ?? 0), 0) <= 190,
        node: (
          <>
            <PanelHead>{spec.title ?? t('label.festivals')}</PanelHead>
            <FestivalGarland festivals={festivals} size="panel" />
          </>
        ),
        at: (place) => (
          <>
            <PanelHead>{spec.title ?? t('label.festivals')}</PanelHead>
            {place === 'under' ? (
              <FestivalGarland festivals={festivals} size="flow" />
            ) : (
              <FestivalGarland festivals={festivals} size="panel" threads={festivals.length > 8 ? 3 : festivals.length > 3 ? 2 : 1} />
            )}
          </>
        ),
      };
    }
    case 'counters': {
      const from = spec.feature ?? rec.featureId;
      if (!from) return null;
      const figures = figuresOf(from, spec.stats, true);
      if (!figures.length) return null;
      // Figures of another place: one tile that says whose they are and leads there.
      if (spec.link && spec.feature && spec.feature !== rec.featureId) {
        const of = feature(spec.feature);
        const fig = figures[0]!;
        return {
          weight: 1,
          bare: true,
          small: true,
          need: 3,
          node: (
            <button type="button" data-ui="tile" onClick={() => follow(spec.link!.target)} className={`${tile} h-full w-full flex-col gap-4 p-card`}>
              <span className="flex w-full items-center gap-5">
                {of.media[0] && <Media id={of.media[0]} displayWidth={210} className="h-thumb-h w-thumb-w shrink-0 rounded-sm" />}
                <span className="min-w-0 flex-1 font-display text-title leading-tight text-ink">
                  {of.title}
                  {of.subtitle && <span className="text-accent-ink"> · {of.subtitle}</span>}
                </span>
                <ChevronRight size={28} className="shrink-0 text-accent-ink" aria-hidden="true" />
              </span>
              <span className="flex flex-wrap items-baseline gap-x-3 text-body-lg text-ink">
                {fig.qualifier && <span>{fig.qualifier}</span>}
                <span className={numeral.panel}>
                  {fig.decimals ? fig.value.toFixed(fig.decimals) : formatNumber(fig.value)}
                  {fig.unit && ` ${fig.unit}`}
                </span>
                <span>{glossed(fig.label)}</span>
              </span>
              {spec.note && <span className="text-body leading-snug text-ink-muted">{spec.note}</span>}
            </button>
          ),
        };
      }
      return {
        weight: 1 + figures.length * 0.4,
        small: figures.length === 1,
        need: figures.length > 1 && (!!spec.note || figures.some((f) => f.qualifier)) ? 3 : 2,
        under: figures.length === 1 && !spec.note,
        half: figures.length === 1 && !spec.note,
        node: (
          <>
            <Counters figures={figures} size="panel" playKey={`${beatId}:counters`} rest={spec.rest} />
            {spec.note && <p className="mt-3 text-body text-ink-muted">{spec.note}</p>}
          </>
        ),
      };
    }
    case 'timeline': {
      const events = (rec.events ?? []).filter((e) => !spec.skip?.includes(e.date));
      if (!events.length) return null;
      return {
        weight: 0.5 + events.length * 0.45,
        need: 3,
        node: (
          <>
            <PanelHead>{spec.title ?? t('label.dates')}</PanelHead>
            <EventStrip items={events.map((event) => ({ event }))} size="panel" />
          </>
        ),
      };
    }
    case 'date': {
      const event = rec.events?.[spec.event];
      if (!event) return null;
      const p = dateParts(event.date);
      return {
        weight: 0.8,
        small: true,
        need: 2,
        under: true,
        half: true,
        node: (
          <>
            <p className={numeral.large}>{p.year}</p>
            {p.month && <p className="mt-1 font-display text-title text-ink">{[p.day, p.month].filter(Boolean).join(' ')}</p>}
            <p className="mt-2 text-body text-ink-muted">{glossed(spec.label ?? event.title)}</p>
            <PageChip page={event.page} className="mt-3 self-start" />
          </>
        ),
        // in a third of the body: the year beside its day and what happened
        at: (place) =>
          place === 'half' ? (
            <>
              <p className={numeral.panel}>{p.year}</p>
              {p.month && <p className="mt-1 font-display text-title leading-tight text-ink">{[p.day, p.month].filter(Boolean).join(' ')}</p>}
              <p className="mt-1 text-body leading-snug text-ink-muted">{glossed(spec.label ?? event.title)}</p>
            </>
          ) : (
            <div className="flex items-center gap-6">
              <p className={numeral.large}>{p.year}</p>
              <div className="min-w-0">
                {p.month && <p className="font-display text-title leading-tight text-ink">{[p.day, p.month].filter(Boolean).join(' ')}</p>}
                <p className="mt-1 text-body leading-snug text-ink-muted">{glossed(spec.label ?? event.title)}</p>
                <PageChip page={event.page} className="mt-2" />
              </div>
            </div>
          ),
      };
    }
    case 'plate': {
      const fact = rec.facts[spec.fact];
      if (!fact) return null;
      const date = yearlyDate(fact.value);
      // A yearly date is set as a date plate: the day large, the month, then the rule ("every year").
      if (date) {
        return {
          weight: 1,
          need: 2,
          under: true,
          half: true,
          node: (
            <>
              <p className={labelRecipe}>{fact.label}</p>
              <div className="mt-2 flex items-center gap-5">
                <p className={`flex items-start ${numeral.large}`}>
                  {date.day}
                  {date.ordinal && <span className="mt-1 text-title leading-none">{date.ordinal}</span>}
                </p>
                <div>
                  <p className="font-display text-headline leading-tight text-ink">{date.month}</p>
                  <p className={labelRecipe}>{date.rest}</p>
                </div>
              </div>
            </>
          ),
        };
      }
      return {
        weight: 1,
        need: 2,
        under: true,
        half: true,
        node: (
          <>
            <p className={labelRecipe}>{fact.label}</p>
            <p className="mt-1 font-display text-headline text-accent-ink">{fact.value}</p>
            <PageChip page={fact.page} className="mt-3 self-start" />
          </>
        ),
      };
    }
    case 'facts': {
      const rows = spec.facts
        .flatMap((i) =>
          rec.facts[i]
            ? [
                {
                  fact: rec.facts[i],
                  target: spec.targets?.[spec.facts.indexOf(i)],
                },
              ]
            : [],
        )
        .filter((row) => row.target || !says(standfirst, row.fact.value));
      if (!rows.length) return null;
      return {
        weight: 1,
        need: rows.length > 2 ? 3 : 2,
        under: rows.length <= 2,
        half: rows.length <= 2,
        node: (
          <ul className="flex flex-col gap-3">
            {rows.map(({ fact, target }, i) => (
              <Rise key={fact.label} index={i * 4}>
                {target ? <FactDoor fact={fact} onPress={() => follow(target)} /> : <FactRow label={fact.label} value={fact.value} />}
              </Rise>
            ))}
          </ul>
        ),
      };
    }
    case 'chips': {
      const section = rec.sections?.[spec.section];
      if (!section?.items.length) return null;
      const letters = section.items.reduce((n, item) => n + item.length, 0);
      return {
        weight: 1.6,
        need: letters <= 130 ? 2 : letters <= 240 ? 3 : 5,
        under: letters <= 130,
        node: (
          <>
            {plain(section.heading) !== plain(rec.title) && <PanelHead>{section.heading}</PanelHead>}
            <div className="flex flex-wrap gap-3">
              {section.items.map((item) => {
                const target = spec.targets?.[item];
                return target ? (
                  <ChipButton key={item} onPress={() => follow(target)}>
                    {item}
                  </ChipButton>
                ) : (
                  <Chip key={item}>{item}</Chip>
                );
              })}
            </div>
          </>
        ),
      };
    }
    case 'columns': {
      const sections = spec.sections.flatMap((i) => (rec.sections?.[i] ? [rec.sections[i]] : []));
      if (!sections.length) return null;
      return {
        weight: 3,
        need: 3,
        wide: true,
        node: (
          <div className="grid h-full auto-cols-fr grid-flow-col gap-8">
            {sections.map((section, i) => (
              <div key={section.heading} className={i > 0 ? 'border-l border-line pl-8' : ''}>
                <h2 className="mb-2 text-title leading-tight text-accent-ink">{section.heading}</h2>
                {section.body.map((p) => (
                  <p key={p} className="mb-2 text-body leading-snug text-ink-muted">
                    {glossed(p)}
                  </p>
                ))}
                <ul className="flex flex-col gap-1">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3 text-body leading-snug text-ink">
                      <Bullet />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ),
      };
    }
    case 'tiles': {
      const sections = spec.sections.flatMap((i) => (rec.sections?.[i] ? [rec.sections[i]] : []));
      if (!sections.length) return null;
      return {
        weight: 3,
        need: 3,
        wide: true,
        node: (
          <div className="grid h-full auto-cols-fr grid-flow-col gap-8">
            {sections.map((section, i) => {
              // What the section opens with, as printed; the rest of its list is in the Detail sheet.
              // A sentence the page leaves open ("... have been implemented in") is finished by its whole list.
              const open = !!section.body[0] && !/[.!?]$/.test(section.body[0]) && section.items.length > 0;
              const lines = (open ? [`${section.body[0]}:`, ...section.items] : [section.body[0], section.items[0]]).filter((line): line is string => !!line);
              const more = open ? 0 : section.items.length - 1;
              return (
                <div key={section.heading} className={`flex flex-col gap-3 ${i > 0 ? 'border-l border-line pl-8' : ''}`}>
                  <h2 className="text-title leading-tight text-accent-ink">{section.heading}</h2>
                  {lines.map((line) => (
                    <p key={line} className="text-body leading-snug text-ink">
                      {glossed(line)}
                    </p>
                  ))}
                  {more > 0 && <p className={`mt-auto pt-2 ${captionRecipe}`}>{t('label.andMore', { n: more })}</p>}
                </div>
              );
            })}
          </div>
        ),
      };
    }
    case 'cards':
      return {
        weight: 2,
        bare: true,
        need: 3,
        node: (
          <div className="grid h-full auto-rows-fr gap-gutter">
            {spec.items.map((item) => (
              <button
                key={item.id}
                type="button"
                data-ui="card"
                onClick={() => item.target && follow(item.target)}
                className={`${card} ${cardPress} min-h-0 flex-row items-center`}
              >
                {item.media && <Media id={item.media} displayWidth={210} className="w-44 shrink-0 self-stretch border-r-2 border-accent" />}
                <span className="flex min-w-0 flex-1 flex-col px-card py-2">
                  <span className="font-display text-body leading-tight font-[560] text-ink">{item.title}</span>
                  {item.subtitle && <span className={`mt-1 leading-snug ${captionRecipe}`}>{item.subtitle}</span>}
                </span>
                <ChevronRight size={28} className="mr-4 shrink-0 text-accent-ink" aria-hidden="true" />
              </button>
            ))}
          </div>
        ),
      };
    case 'gallery': {
      if (spec.owed) {
        // A page that has little to say beyond its standfirst: its further pictures fill the panel, and a
        // slot whose photograph is still owed stands as the unlit niche, which is read and not touched.
        const slots = rec.media.slice(1, 4);
        if (!slots.length) return null;
        const filled = rec.media.filter(isFilled);
        return {
          weight: 1,
          bare: true,
          need: 3,
          node: (
            <div className="grid h-full min-h-0 auto-cols-fr grid-flow-col gap-gutter">
              {slots.map((id) => {
                const meta = mediaMeta(id);
                if (!meta.filled) return <Media key={id} id={id} className="h-full min-h-0 w-full border border-line" />;
                // a landscape photograph takes two shares of the row, so it is not cut to an upright
                const wide = (meta.width ?? 0) > (meta.height ?? 0);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={t('action.enlargePhoto')}
                    onClick={() => follow({ to: 'lightbox', media: filled, index: filled.indexOf(id) })}
                    className={`${thumb} flex min-h-0 shrink ${wide ? 'col-span-2' : ''}`}
                  >
                    <Media id={id} displayWidth={wide ? 560 : 270} displayHeight={340} className="h-full w-full rounded-sm" />
                  </button>
                );
              })}
            </div>
          ),
        };
      }
      const more = rec.media.slice(1).filter(isFilled);
      if (!more.length) return null;
      const all = rec.media.filter(isFilled);
      return {
        weight: 0.6 + more.length * 0.5,
        small: more.length <= 3,
        need: 2,
        under: true,
        half: more.length === 1,
        node: (
          <div className="flex flex-wrap gap-4">
            {more.slice(0, 4).map((id) => (
              <button
                key={id}
                type="button"
                aria-label={t('action.enlargePhoto')}
                onClick={() => follow({ to: 'lightbox', media: all, index: all.indexOf(id) })}
                className={thumb}
              >
                <Media id={id} displayWidth={210} className="h-thumb-h w-thumb-w rounded-sm" />
              </button>
            ))}
          </div>
        ),
      };
    }
    case 'qr':
      return {
        weight: spec.links.length * 1.2,
        need: 3,
        node: (
          <div className="flex h-full items-center gap-5">
            {spec.links.map((id) => (
              <QRTile
                key={id}
                linkId={id}
                size={200}
                layout={spec.links.length === 1 ? 'row' : 'column'}
                className="flex-1 self-stretch border-0 bg-transparent shadow-none"
              />
            ))}
          </div>
        ),
      };
  }
}

/** The spans a panel of a row may take: a quarter of the body at the least. */
const ROW_SPANS: Span[] = [3, 4, 5, 6, 7, 8, 9];

/**
 * The column spans of a row of panels: always twelve columns in all, each
 * panel one of the standard spans, shared out as nearly by weight as those
 * spans allow.
 */
function spansOf(panels: Built[]): Span[] {
  if (panels.length <= 1) return [12];
  const total = panels.reduce((n, p) => n + p.weight, 0);
  const want = panels.map((p) => (p.weight / total) * 12);
  let best: Span[] = panels.map(() => 3);
  let miss = Infinity;
  const walk = (at: number, left: number, chosen: Span[]) => {
    if (at === panels.length) {
      const off = chosen.reduce((n, span, i) => n + Math.abs(span - want[i]!), 0);
      if (left === 0 && off < miss) [best, miss] = [[...chosen], off];
      return;
    }
    for (const span of ROW_SPANS) if (span <= left && span >= (panels[at]!.min ?? 3)) walk(at + 1, left - span, [...chosen, span]);
  };
  walk(0, 12, []);
  return best;
}

/** A brass rule beside a tall photograph, from the feet to the crown, headed by the printed figure. */
function MeasureRule({ words, top, height }: { words: string[]; top: number; height: number }) {
  return (
    <div aria-hidden="true" className="absolute -left-24 flex w-18 flex-col items-center" style={{ top, height }}>
      <span className="absolute bottom-full mb-2 flex flex-col items-center whitespace-nowrap">
        {words.map((word, i) => (
          <span key={i} className={i === 0 ? 'numerals font-display text-title leading-none text-accent-ink' : `${labelRecipe} leading-tight`}>
            {word}
          </span>
        ))}
      </span>
      <span className="h-0.75 w-6 rounded-full bg-accent" />
      <span className="w-0.75 flex-1 bg-accent" />
      <span className="h-0.75 w-6 rounded-full bg-accent" />
    </div>
  );
}

/** The rows of the body a height in px takes: a row is 101 px and each further one 125 with its gap. */
const rowsFor = (px: number) => Math.max(1, Math.ceil((px + 12) / 125.4)) as Rows;

/**
 * How a page with a wide photograph is arranged, from what its panels need:
 *
 *   large       everything fits beside the photograph, which stands the height of the body
 *   two-thirds  one or two short panels go under the photograph, the rest beside it
 *   null        neither fits: the compact arrangement (a small photograph over a row of panels)
 */
function arrange(panels: Built[], textRows: number): { kind: 'large' | 'two-thirds'; under: Built[]; stack: Built[] } | null {
  if (panels.some((p) => p.wide)) return null;
  const fits = (stack: Built[]) => textRows + stack.reduce((n, p) => n + p.need, 0) <= 6;
  if (fits(panels)) return { kind: 'large', under: [], stack: panels };
  const candidates: Built[][] = [];
  for (const a of panels) for (const b of panels) if (a !== b && panels.indexOf(a) < panels.indexOf(b) && a.under && b.under && a.half && b.half) candidates.push([a, b]);
  // of the single panels, the one whose leaving frees the most rows first
  for (const a of [...panels].filter((p) => p.under).sort((x, y) => y.need - x.need)) candidates.push([a]);
  for (const under of candidates) {
    const stack = panels.filter((p) => !under.includes(p));
    if (fits(stack)) return { kind: 'two-thirds', under, stack };
  }
  return null;
}

/** What the photograph's slot keeps free of the picture: the plinth's corners and two lines of caption. */
const PLINTH = 22;
const CAPTION = { large: 28 + 52, compact: 12 + 52 };

export function PlaceBeat({ props, beatId }: { props: PlaceProps; beatId: string; chapterId: string }) {
  const { follow } = useStore();
  const rec = recordOf(props.record);
  // A page whose pictures are all still to come is set without one, not round an empty frame.
  const heroId = [props.hero, ...rec.media].find((id): id is string => !!id && isFilled(id));
  const upright = !!heroId && fitBox(heroId, 100, 100).portrait;
  const standfirst = props.standfirst === false ? undefined : (props.standfirst ?? rec.standfirst);
  const facts = freshFacts(
    (props.facts ?? [0, 1]).slice(0, 2).flatMap((i) => (rec.facts[i] ? [rec.facts[i]] : [])),
    standfirst,
  );
  // Where the place is, or nothing: never the chapter's title over its own page, never a full address.
  // (`locality` can hold a street address; its last part is the town.)
  const where = rec.place ? [rec.place.locality.split(',').at(-1)!.trim(), rec.place.state].filter(Boolean).join(', ') : undefined;
  // ...and not the place again when the subtitle already names it.
  const kicker = props.kicker ?? (where && rec.subtitle && (says(where, rec.subtitle) || says(rec.subtitle, where)) ? undefined : where);
  const lead = props.lead !== undefined ? rec.body?.[props.lead] : undefined;
  const doors = props.panels.find((spec) => spec.kind === 'facts' && spec.targets);
  const built = props.panels
    .filter((spec) => spec !== doors)
    .map((spec) => buildPanel(spec, rec, beatId, follow, standfirst))
    .filter((p) => p !== null);

  const header = <BeatHeader kicker={kicker} headline={rec.title} subtitle={rec.subtitle} />;
  const text = (twoUp: boolean) => (
    <div className="flex min-w-0 flex-col">
      {standfirst && <p className="max-w-measure text-body-lg text-ink">{glossed(standfirst)}</p>}
      {lead && <p className="mt-3 max-w-measure text-body text-ink-muted">{glossed(lead)}</p>}
      {facts.length > 0 && (
        <div className={`mt-4 grid gap-x-gutter gap-y-2.5 border-t border-line pt-4 ${twoUp && facts.length > 1 ? 'grid-cols-2' : ''}`}>
          {facts.map((fact) => (
            <FactRow key={fact.label} label={fact.label} value={fact.value} />
          ))}
        </div>
      )}
      {!!props.links?.length && (
        <div className="mt-5">
          {/* a plate that leaves the page says so */}
          <p className={`${labelRecipe} mb-2`}>{t('label.seeAlso')}</p>
          <LinkPlates links={props.links} />
        </div>
      )}
    </div>
  );

  // Beat 1.2: the photograph, then the facts as doors to where each fact lives.
  const doorRows =
    doors && doors.kind === 'facts' ? doors.facts.flatMap((i, n) => (rec.facts[i] && doors.targets?.[n] ? [{ fact: rec.facts[i], target: doors.targets[n] }] : [])) : [];

  // A wide photograph: as large as what stands beside and under it allows.
  if (heroId && !upright && doorRows.length === 0) {
    const lines = (text: string, perLine: number) => Math.ceil(text.length / perLine);
    const textHeight =
      (standfirst ? lines(standfirst, 58) * 37 : 0) +
      (lead ? 12 + lines(lead, 66) * 33 : 0) +
      (facts.length ? 33 + facts.reduce((n, fact) => n + 26 + lines(fact.value, 66) * 33, 0) + (facts.length - 1) * 10 : 0) +
      (props.links?.length ? 20 + 34 + 72 * (props.links.reduce((n, link) => n + link.label.length * 12 + 100, 0) > 700 ? 2 : 1) : 0);
    const textRows = textHeight > 0 ? rowsFor(textHeight) : 0;
    const plan = arrange(built, textRows);
    if (plan) {
      const full = plan.kind === 'large';
      const slot = slotBox(6, full ? 6 : 4);
      // The text takes the rows it needs; what is left over goes to the last panel beside the photograph.
      const spare = plan.stack.length ? 6 - textRows - plan.stack.reduce((n, p) => n + p.need, 0) : 0;
      const rowsOf = (p: Built) => (p.need + (p === plan.stack.at(-1) ? spare : 0)) as Rows;
      const taken = plan.stack.reduce((n, p) => n + rowsOf(p), 0);
      let n = 0;
      const panelOf = (p: Built, place: 'stack' | 'under' | 'half', className: string) => (
        <Rise
          key={n}
          index={2 + n++ * 2}
          ui={p.bare ? undefined : 'panel'}
          className={`flex min-h-0 min-w-0 flex-col ${p.bare ? '' : `${panelRecipe} p-card`} ${className}`}
        >
          {p.at ? p.at(place) : p.node}
        </Rise>
      );
      return (
        <Stage header={header}>
          <Body>
            <div data-ui="photo" className={`col-span-6 flex min-h-0 ${full ? 'row-span-6 pt-6' : 'row-span-4'}`}>
              {full ? (
                <Hero id={heroId} maxWidth={slot.width - PLINTH} maxHeight={slot.height - 2 * PLINTH - CAPTION.large} gallery={rec.media} page={rec.page} />
              ) : (
                <Hero id={heroId} maxWidth={slot.width} maxHeight={slot.height - CAPTION.compact} gallery={rec.media} page={rec.page} plinth={false} />
              )}
            </div>
            <Column span={6}>
              {taken < 6 && (
                <Slot rows={(6 - taken) as Rows} kind="bare" ui="text">
                  {text(false)}
                </Slot>
              )}
              {plan.stack.map((p) => panelOf(p, 'stack', ROW_CLASS[rowsOf(p)]))}
            </Column>
            {plan.under.length > 0 && (
              <div className={`col-span-6 row-span-2 grid min-h-0 gap-gutter ${plan.under.length > 1 ? 'grid-cols-2' : ''}`}>
                {plan.under.map((p) => panelOf(p, plan.under.length > 1 ? 'half' : 'under', ''))}
              </div>
            )}
          </Body>
        </Stage>
      );
    }
  }

  // Large: no photograph, an upright one that a small frame would lose, or the doors of beat 1.2.
  const large = !heroId || upright || doorRows.length > 0;

  if (large) {
    // An upright photograph stands in five columns and leaves seven for what is beside it.
    const photoSpan: Span = upright ? 5 : 6;
    const brief = !lead && facts.length === 0 && !props.links?.length;
    // Three panels beside an upright photograph, the first too tall for a third of the column: the standfirst
    // goes under the title, and the column is two halves.
    const halves = built.length === 3 && brief && !!built[0]!.long && !built.slice(1).some((p) => p.deep);
    const slot = slotBox(photoSpan, 6, halves);
    const maxHeight = slot.height - 2 * PLINTH - CAPTION.large;
    const maxWidth = slot.width - PLINTH;
    const box = heroId ? fitBox(heroId, maxWidth - 24, maxHeight - 24) : null;
    const measure = props.measure && rec.featureId ? figuresOf(rec.featureId, [props.measure.stat], true)[0] : undefined;
    // Under the text: one panel takes half the column; more share it out in thirds, two to a row where three would not fit.
    const stack: { panels: Built[]; rows: Rows }[] =
      built.length <= 1
        ? built.map((p) => ({
            panels: [p],
            rows: (brief ? Math.max(p.need, 2) : Math.min(p.need, 4)) as Rows,
          }))
        : built.length === 2
          ? built.map((p) => ({ panels: [p], rows: 2 as Rows }))
          : [
              { panels: [built[0]!], rows: halves ? 3 : 2 },
              { panels: built.slice(1), rows: 3 },
            ];
    // (a page that says no more than its standfirst leaves the room to its panel)
    const taken = stack.reduce((n, s) => n + s.rows, 0);
    let n = 0;
    return (
      <Stage header={halves ? <BeatHeader kicker={kicker} headline={rec.title} subtitle={rec.subtitle} standfirst={standfirst} /> : header}>
        <Body>
          {heroId && (
            <div data-ui="photo" className={`row-span-6 flex min-h-0 pt-6 ${upright ? `col-span-5 ${measure ? 'justify-center' : ''}` : 'col-span-6'}`}>
              <div className="relative self-start">
                <Hero id={heroId} maxWidth={maxWidth} maxHeight={maxHeight} gallery={rec.media} page={rec.page} />
                {measure && props.measure && box && (
                  <MeasureRule
                    words={[formatNumber(measure.value), ...measure.label.split(' ')]}
                    top={12 + box.height * props.measure.top}
                    height={box.height * (props.measure.bottom - props.measure.top)}
                  />
                )}
              </div>
            </div>
          )}
          <Column span={!heroId ? 12 : upright ? 7 : 6}>
            {taken < 6 && (
              <Slot rows={(6 - taken) as Rows} kind="bare" ui="text" className="flex flex-col gap-6">
                {text(false)}
                {doorRows.length > 0 && (
                  <ul className="grid auto-rows-fr gap-4">
                    {doorRows.map(({ fact, target }, i) => (
                      <Rise key={fact.label} index={i * 2} className="flex">
                        <FactDoor fact={fact} onPress={() => follow(target)} large />
                      </Rise>
                    ))}
                  </ul>
                )}
              </Slot>
            )}
            {stack.map((group, g) => (
              <div key={g} className={`grid min-h-0 auto-cols-fr grid-flow-col gap-gutter ${ROW_CLASS[group.rows]}`}>
                {group.panels.map((p) => (
                  <Rise
                    key={n}
                    index={2 + n++ * 2}
                    ui={p.bare ? undefined : 'panel'}
                    className={`flex min-h-0 min-w-0 flex-col ${p.bare ? '' : `${panelRecipe} p-card`}`}
                  >
                    {group.panels.length === 1 && group.rows <= 2 && p.at ? p.at('stack') : p.node}
                  </Rise>
                ))}
              </div>
            ))}
          </Column>
        </Body>
      </Stage>
    );
  }

  const slot = slotBox(4, 3);
  const spans = spansOf(built);
  return (
    <Stage header={header}>
      <Body>
        <div data-ui="photo" className="col-span-4 row-span-3 flex min-h-0">
          <Hero id={heroId} maxWidth={slot.width} maxHeight={slot.height - CAPTION.compact} gallery={rec.media} page={rec.page} plinth={false} />
        </div>
        <Slot span={8} rows={3} kind="bare" ui="text">
          {text(true)}
        </Slot>
        {built.map((p, i) => (
          <Slot key={i} span={spans[i]!} rows={3} kind={p.bare ? 'bare' : 'panel'} index={2 + i * 2} className="flex flex-col">
            {p.node}
          </Slot>
        ))}
      </Body>
    </Stage>
  );
}
