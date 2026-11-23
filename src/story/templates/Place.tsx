/**
 * Template 3, Place: one feature per page. A framed photograph (touched to
 * enlarge), kicker, title, subtitle, standfirst, at most two fact rows, and
 * whichever infographic panels the record's content can draw.
 *
 * The layout follows the photograph: a wide picture sits top left with the
 * panels beneath; a tall one stands the height of the stage with everything
 * beside it; a page with at most one small panel sets the picture large with
 * everything beside it; a small original is given a smaller frame rather
 * than being blown up. With an empty slot the placeholder holds the same box.
 *
 * Nothing is said twice: a fact row whose value the standfirst already
 * prints is left off, and so is a section heading equal to the page title.
 * Editorial notes (`flags`) are never read here.
 */
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { FlameMark } from '../../components/motifs/index.ts';
import { Media, isFilled } from '../../components/ui/Media.tsx';
import { card, label as labelRecipe, panel } from '../../theme/recipes.ts';
import { dateParts, feature, formatNumber, glossed, publication, t, type Fact, type Feature, type Publication } from '../content.ts';
import { useStore } from '../store.tsx';
import { Chip, ChipButton, FactRow, Hero, Kicker, LinkPlates, PageChip, Rise, fitBox } from '../ui.tsx';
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

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Whether `sentence` already says `value` (ignoring case and punctuation). */
const says = (sentence: string | undefined, value: string) => !!sentence && plain(sentence).includes(plain(value));

/** The fact rows worth printing beside a standfirst: not the ones it already states. */
const freshFacts = (facts: Fact[], standfirst: string | undefined) => facts.filter((fact) => !says(standfirst, fact.value));

/** "The 1st of January every year" as a date plate's three parts; null when the fact is not such a date. */
function yearlyDate(value: string) {
  const found = value.match(/^(?:the\s+)?(\d{1,2})(st|nd|rd|th)?\s+(?:of\s+)?([A-Z][a-z]+)\s+(.+)$/i);
  return found ? { day: found[1]!, ordinal: found[2] ?? '', month: found[3]!, rest: found[4]! } : null;
}

type Built = {
  node: ReactNode;
  weight: number;
  /** Takes a row to itself beside a tall photograph. */
  wide?: boolean;
  /** Takes a row to itself in every layout. */
  row?: boolean;
  /** A fixed width in px instead of a share of the row. */
  fixed?: number;
  /** As wide as its content. */
  fit?: boolean;
  /** Draws its own surfaces: no panel chrome round it. */
  bare?: boolean;
  /** Needs more than about 200 px of height. */
  tall?: boolean;
  /** Little enough to stand in the text column beside a large photograph. */
  small?: boolean;
};

function PanelHead({ children }: { children: string }) {
  return (
    <h2 className="mb-3 flex items-center gap-3 text-title leading-tight text-ink">
      <FlameMark size={22} className="shrink-0" />
      {children}
    </h2>
  );
}

/** One infographic panel: what it draws and how much of the row it wants. */
function buildPanel(
  spec: PanelSpec,
  rec: Rec,
  beatId: string,
  follow: (target: Target) => void,
  standfirst: string | undefined,
): Built | null {
  switch (spec.kind) {
    case 'dayDial': {
      if (!rec.timings?.length) return null;
      const event = spec.since && rec.events?.[spec.since.event];
      return {
        weight: event ? 1.9 : 1.4,
        tall: true,
        node: (
          <>
            <PanelHead>{spec.title ?? t('label.timings')}</PanelHead>
            <DayDial
              timings={rec.timings}
              size="panel"
              since={event && spec.since ? { label: spec.since.label, event } : undefined}
              playKey={`${beatId}:dial`}
            />
          </>
        ),
      };
    }
    case 'garland':
      if (!rec.festivals?.length) return null;
      return {
        weight: rec.festivals.length > 5 ? 1.25 : 0.8,
        tall: true,
        node: (
          <>
            <PanelHead>{spec.title ?? t('label.festivals')}</PanelHead>
            <FestivalGarland festivals={rec.festivals} size="panel" />
          </>
        ),
      };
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
          wide: true,
          bare: true,
          node: (
            <button
              type="button"
              onClick={() => follow(spec.link!.target)}
              className={`${card} w-full flex-row items-center gap-7 border-2 p-4 pr-6 text-left transition-[transform,background-color] duration-fast ease-standard active:scale-[0.99] active:bg-surface-tint`}
            >
              {of.media[0] && <Media id={of.media[0]} displayWidth={210} className="h-[132px] w-[198px] shrink-0 rounded-sm" />}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-display text-title leading-tight text-ink">
                  {of.title}
                  {of.subtitle && <span className="text-accent-ink"> · {of.subtitle}</span>}
                </span>
                <span className="mt-1 flex flex-wrap items-baseline gap-x-3 text-body-lg text-ink">
                  {fig.qualifier && <span>{fig.qualifier}</span>}
                  <span className="font-display text-headline leading-none font-[560] text-accent-ink [font-feature-settings:'lnum','tnum']">
                    {fig.decimals ? fig.value.toFixed(fig.decimals) : formatNumber(fig.value)}
                    {fig.unit && ` ${fig.unit}`}
                  </span>
                  <span>{glossed(fig.label)}</span>
                </span>
                {spec.note && <span className="mt-1 text-body leading-snug text-ink-muted">{spec.note}</span>}
              </span>
              <ChevronRight size={34} className="shrink-0 text-accent-ink" aria-hidden="true" />
            </button>
          ),
        };
      }
      return {
        weight: 1 + figures.length * 0.4,
        wide: true,
        small: figures.length === 1,
        node: (
          <div className="flex h-full flex-col justify-center">
            <Counters figures={figures} size="panel" playKey={`${beatId}:counters`} rest={spec.rest} />
            {spec.note && <p className="mt-3 text-body text-ink-muted">{spec.note}</p>}
          </div>
        ),
      };
    }
    case 'timeline': {
      const events = (rec.events ?? []).filter((e) => !spec.skip?.includes(e.date));
      if (!events.length) return null;
      return {
        weight: 0.5 + events.length * 0.45,
        tall: true,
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
        fixed: 420,
        small: true,
        node: (
          <div className="flex h-full flex-col justify-center">
            <p className="font-display text-display-xl leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{p.year}</p>
            {p.month && <p className="font-display text-title text-ink">{[p.day, p.month].filter(Boolean).join(' ')}</p>}
            <p className="mt-2 text-body text-ink-muted">{glossed(spec.label ?? event.title)}</p>
            <PageChip page={event.page} className="mt-3 self-start" />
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
          fixed: 420,
          node: (
            <div className="flex h-full flex-col justify-center">
              <p className={labelRecipe}>{fact.label}</p>
              <div className="mt-1 flex items-center gap-5">
                <p className="flex items-start font-display text-[length:calc(var(--text-display-xl)*1.5)] leading-none font-[560] text-accent-ink [font-feature-settings:'lnum','tnum']">
                  {date.day}
                  {date.ordinal && <span className="mt-3 text-title leading-none">{date.ordinal}</span>}
                </p>
                <div>
                  <p className="font-display text-headline leading-tight text-ink">{date.month}</p>
                  <p className={labelRecipe}>{date.rest}</p>
                </div>
              </div>
            </div>
          ),
        };
      }
      return {
        weight: 1,
        node: (
          <div className="flex h-full flex-col justify-center">
            <p className={labelRecipe}>{fact.label}</p>
            <p className="mt-1 font-display text-headline text-accent-ink">{fact.value}</p>
            <PageChip page={fact.page} className="mt-3 self-start" />
          </div>
        ),
      };
    }
    case 'facts': {
      const rows = spec.facts
        .flatMap((i) => (rec.facts[i] ? [{ fact: rec.facts[i], target: spec.targets?.[spec.facts.indexOf(i)] }] : []))
        .filter((row) => row.target || !says(standfirst, row.fact.value));
      if (!rows.length) return null;
      return {
        weight: 1,
        wide: true,
        node: (
          <ul className="flex h-full flex-col justify-center gap-3">
            {rows.map(({ fact, target }, i) => (
              <Rise key={fact.label} index={i * 4}>
                {target ? (
                  <button
                    type="button"
                    onClick={() => follow(target)}
                    className="flex min-h-[84px] w-full items-center gap-5 rounded-md border-2 border-line-strong bg-surface-raised px-6 py-2 text-left shadow-1 transition-[transform,background-color] duration-fast ease-standard active:scale-[0.99] active:bg-surface-tint"
                  >
                    <span className="min-w-0 flex-1">
                      <span className={`${labelRecipe} block`}>{fact.label}</span>
                      <span className="block text-body-lg text-ink">{fact.value}</span>
                    </span>
                    <ChevronRight size={30} className="shrink-0 text-accent-ink" aria-hidden="true" />
                  </button>
                ) : (
                  <FactRow label={fact.label} value={fact.value} />
                )}
              </Rise>
            ))}
          </ul>
        ),
      };
    }
    case 'chips': {
      const section = rec.sections?.[spec.section];
      if (!section?.items.length) return null;
      return {
        weight: 1.6,
        wide: true,
        node: (
          <>
            {plain(section.heading) !== plain(rec.title) && <PanelHead>{section.heading}</PanelHead>}
            <div className="flex flex-wrap gap-2.5">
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
        wide: true,
        tall: true,
        node: (
          <div className="grid h-full gap-8" style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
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
                      <span aria-hidden="true" className="mt-[11px] h-2 w-2 shrink-0 rounded-full bg-accent" />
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
        wide: true,
        bare: true,
        node: (
          <div className="grid h-full gap-5" style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
            {sections.map((section) => {
              // What the section opens with, as printed; the rest of its list is in the Detail sheet.
              // A sentence the page leaves open ("... have been implemented in") is finished by its whole list.
              const open = !!section.body[0] && !/[.!?]$/.test(section.body[0]) && section.items.length > 0;
              const lines = (open ? [`${section.body[0]}:`, ...section.items] : [section.body[0], section.items[0]]).filter((line): line is string => !!line);
              const more = open ? 0 : section.items.length - 1;
              return (
                <div key={section.heading} className={`${panel} flex flex-col gap-3 px-6 py-6`}>
                  <h2 className="text-title leading-tight text-accent-ink">{section.heading}</h2>
                  {lines.map((line) => (
                    <p key={line} className="text-body leading-snug text-ink">
                      {glossed(line)}
                    </p>
                  ))}
                  {more > 0 && <p className="mt-auto pt-2 text-[length:var(--text-label)] text-ink-muted">{t('label.andMore', { n: more })}</p>}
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
        wide: true,
        row: true,
        bare: true,
        node: (
          <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${spec.items.length}, minmax(0, 1fr))` }}>
            {spec.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.target && follow(item.target)}
                className={`${card} flex-row items-center text-left transition-[transform,background-color] duration-fast ease-standard active:scale-[0.98] active:bg-surface-tint`}
              >
                {item.media && <Media id={item.media} displayWidth={210} className="min-h-[124px] w-[176px] shrink-0 self-stretch border-r-2 border-accent" />}
                <span className="flex min-w-0 flex-1 flex-col px-5 py-2">
                  <span className="font-display text-body leading-tight font-[560] text-ink">{item.title}</span>
                  {item.subtitle && <span className="mt-1 text-[length:var(--text-label)] leading-snug text-ink-muted">{item.subtitle}</span>}
                </span>
                <ChevronRight size={26} className="mr-4 shrink-0 text-accent-ink" aria-hidden="true" />
              </button>
            ))}
          </div>
        ),
      };
    case 'gallery': {
      const more = rec.media.slice(1).filter(isFilled);
      if (!more.length) return null;
      const all = rec.media.filter(isFilled);
      return {
        weight: 0.6 + more.length * 0.5,
        fit: true,
        node: (
          <div className="flex h-full items-center gap-4">
            {more.slice(0, 4).map((id) => (
              <button
                key={id}
                type="button"
                aria-label={t('action.enlargePhoto')}
                onClick={() => follow({ to: 'lightbox', media: all, index: all.indexOf(id) })}
                className="rounded-sm border border-line-strong p-1.5 shadow-1 transition-transform duration-fast ease-standard active:scale-[0.98]"
              >
                <Media id={id} displayWidth={210} className="h-[130px] w-[195px] rounded-sm" />
              </button>
            ))}
          </div>
        ),
      };
    }
    case 'qr':
      return {
        weight: spec.links.length * 1.2,
        node: (
          <div className="flex h-full items-center gap-5">
            {spec.links.map((id) => (
              <QRTile key={id} linkId={id} size={200} layout={spec.links.length === 1 ? 'row' : 'column'} className="flex-1 self-stretch border-0 bg-transparent shadow-none" />
            ))}
          </div>
        ),
      };
  }
}

function PanelRows({ panels, pair, className = '' }: { panels: Built[]; pair: boolean; className?: string }) {
  if (!panels.length) return null;
  // Beside a tall photograph a wide panel takes a row to itself and the rest pair up.
  const alone = (p: Built) => !!p.row || (pair && !!p.wide);
  const rows: Built[][] = [];
  for (const p of panels) {
    const last = rows.at(-1);
    if (!last || alone(p) || last.some(alone) || (pair && last.length >= 2)) rows.push([p]);
    else last.push(p);
  }
  let n = 0;
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {rows.map((row, r) => (
        <div key={r} className="flex items-stretch gap-5">
          {row.map((p) => (
            <Rise
              key={n}
              index={2 + n++ * 2}
              className={`min-w-0 ${p.bare ? '' : `${panel} px-6 py-5`}`}
              // a fixed width holds only where the row has room for it
              style={p.fixed && row.length < 3 ? { flex: `0 1 ${p.fixed}px` } : p.fit ? { flex: '0 1 auto' } : { flex: `${p.weight} 1 0%` }}
            >
              {p.node}
            </Rise>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A brass rule beside a tall photograph, from the feet to the crown, headed by the printed figure. */
function MeasureRule({ words, top, height }: { words: string[]; top: number; height: number }) {
  return (
    <div aria-hidden="true" className="absolute -left-[96px] flex w-[72px] flex-col items-center" style={{ top, height }}>
      <span className="absolute bottom-full mb-2 flex flex-col items-center whitespace-nowrap">
        {words.map((word, i) => (
          <span
            key={i}
            className={i === 0 ? "font-display text-title leading-none text-accent-ink [font-feature-settings:'lnum','tnum']" : `${labelRecipe} leading-tight`}
          >
            {word}
          </span>
        ))}
      </span>
      <span className="h-[3px] w-6 rounded-full bg-accent" />
      <span className="w-[3px] flex-1 bg-accent" />
      <span className="h-[3px] w-6 rounded-full bg-accent" />
    </div>
  );
}

export function PlaceBeat({ props, beatId }: { props: PlaceProps; beatId: string; chapterId: string }) {
  const { follow } = useStore();
  const rec = recordOf(props.record);
  // A page whose pictures are all still to come is set without one, not round an empty frame.
  const heroId = [props.hero, ...rec.media].find((id): id is string => !!id && isFilled(id));
  const shape = heroId ? fitBox(heroId, 100, 100) : null;
  const tall = !!shape?.portrait;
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
  // A branch page keeps one title size, so the title does not pulse as a visitor pages through the places.
  const branch = !/^\d+\.\d+$/.test(beatId);
  const doors = props.panels.find((spec) => spec.kind === 'facts' && spec.targets);
  const built = props.panels
    .filter((spec) => spec !== doors)
    .map((spec) => buildPanel(spec, rec, beatId, follow, standfirst))
    .filter((p) => p !== null);

  const text = (
    <div className="flex min-w-0 flex-col">
      {kicker && <Kicker className="mb-2">{kicker}</Kicker>}
      <h1 className={`text-ink ${branch || rec.title.length > 22 ? 'text-headline' : 'text-display-lg'}`}>{rec.title}</h1>
      {rec.subtitle && <p className="mt-1 font-display text-title text-accent-ink">{rec.subtitle}</p>}
      {standfirst && <p className="mt-3 max-w-[760px] text-body-lg text-ink">{glossed(standfirst)}</p>}
      {lead && <p className="mt-3 max-w-[760px] text-body text-ink-muted">{glossed(lead)}</p>}
      {facts.length > 0 && (
        <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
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
  const hero = (maxWidth: number, maxHeight: number) =>
    heroId ? <Hero id={heroId} maxWidth={maxWidth} maxHeight={maxHeight} gallery={rec.media} page={rec.page} /> : null;

  // Beat 1.2: the photograph, then the facts as doors to where each fact lives.
  if (doors && doors.kind === 'facts') {
    const rows = doors.facts.flatMap((i, n) => (rec.facts[i] && doors.targets?.[n] ? [{ fact: rec.facts[i], target: doors.targets[n] }] : []));
    return (
      <div className="flex h-full items-center gap-16 px-14 py-9">
        {hero(784, 660)}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-7">
          {text}
          <ul className="flex max-w-[620px] flex-col gap-4">
            {rows.map(({ fact, target }, i) => (
              <Rise key={fact.label} index={i * 2}>
                <button
                  type="button"
                  onClick={() => follow(target)}
                  className="flex min-h-[112px] w-full items-center gap-5 rounded-md border-2 border-line-strong bg-surface-raised px-7 py-3 text-left shadow-1 transition-[transform,background-color] duration-fast ease-standard active:scale-[0.99] active:bg-surface-tint"
                >
                  <span className="min-w-0 flex-1">
                    <span className={`${labelRecipe} block`}>{fact.label}</span>
                    <span className="block font-display text-title leading-tight text-ink">{fact.value}</span>
                  </span>
                  <ChevronRight size={34} className="shrink-0 text-accent-ink" aria-hidden="true" />
                </button>
              </Rise>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (tall && heroId) {
    const box = fitBox(heroId, 480 - 24, 760 - 24);
    const measure = props.measure && rec.featureId ? figuresOf(rec.featureId, [props.measure.stat], true)[0] : undefined;
    return (
      <div className={`flex h-full items-center gap-14 py-9 pr-14 [--lamp-x:22%] ${measure ? 'pl-[136px]' : 'pl-14'}`}>
        <div className="relative shrink-0">
          {hero(480, 760)}
          {measure && props.measure && (
            <MeasureRule
              words={[formatNumber(measure.value), ...measure.label.split(' ')]}
              top={12 + box.height * props.measure.top}
              height={box.height * (props.measure.bottom - props.measure.top)}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-5">
          {text}
          <PanelRows panels={built} pair />
        </div>
      </div>
    );
  }
  // Nothing below the title but one small panel: the photograph is set large and everything stands beside it.
  if (heroId && (built.length === 0 || (built.length === 1 && built[0]!.small))) {
    return (
      <div className="flex h-full items-center gap-16 px-14 py-9">
        {hero(780, 640)}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-6">
          {text}
          <PanelRows panels={built} pair={false} />
        </div>
      </div>
    );
  }
  const rows = 1 + built.filter((p) => p.row).length;
  const roomy = rows === 1 && !built.some((p) => p.tall);
  return (
    <div className="flex h-full flex-col justify-center gap-5 px-14 pt-9 pb-3">
      <div className="flex items-center gap-14">
        {roomy ? hero(784, 500) : rows > 1 ? hero(620, 300) : built.length > 2 ? hero(520, 340) : hero(props.links?.length ? 560 : 600, 400)}
        {text}
      </div>
      <PanelRows panels={built} pair={false} />
    </div>
  );
}
