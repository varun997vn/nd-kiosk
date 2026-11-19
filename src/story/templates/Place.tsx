/**
 * Template 3, Place: one feature per page. A framed photograph (touched to
 * enlarge), kicker, title, subtitle, standfirst, at most two fact rows, and
 * whichever infographic panels the record's content can draw.
 *
 * The layout follows the photograph: a wide picture sits top left with the
 * panels beneath; a tall one stands the height of the stage with everything
 * beside it; a small original is given a smaller frame rather than being
 * blown up. With an empty slot the placeholder holds the same box.
 */
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { FlameMark } from '../../components/motifs/index.ts';
import { Media, isFilled } from '../../components/ui/Media.tsx';
import { card, label as labelRecipe, panel } from '../../theme/recipes.ts';
import { chapter, dateParts, feature, publication, t, type Feature, type Publication } from '../content.ts';
import { useStore } from '../store.tsx';
import { Chip, ChipButton, FactRow, Hero, Kicker, LinkPlates, PageChip, Plate, Rise, fitBox } from '../ui.tsx';
import { Counters, figuresOf } from './Counters.tsx';
import { DayDial } from './DayDial.tsx';
import { FestivalGarland } from './FestivalGarland.tsx';
import { QRTile } from './QRWall.tsx';
import { EventStrip } from './Timeline.tsx';
import type { PanelSpec, PlaceProps, Target } from '../types.ts';

/** A feature or a publication, read the same way. */
type Rec = Pick<Feature, 'title' | 'standfirst' | 'facts' | 'media'> &
  Partial<Pick<Feature, 'subtitle' | 'place' | 'timings' | 'festivals' | 'events' | 'sections'>> & { id: string; page?: number; featureId?: string };

function recordOf(ref: PlaceProps['record']): Rec {
  if (ref.type === 'publication') {
    const p: Publication = publication(ref.id);
    return { ...p };
  }
  const f = feature(ref.id);
  return { ...f, page: f.pages[0], featureId: f.id };
}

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
): { node: ReactNode; weight: number; wide?: boolean } | null {
  switch (spec.kind) {
    case 'dayDial': {
      if (!rec.timings?.length) return null;
      const event = spec.since && rec.events?.[spec.since.event];
      return {
        weight: event ? 1.9 : 1.4,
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
      const figures = figuresOf(from, spec.stats);
      if (!figures.length) return null;
      return {
        weight: 1 + figures.length * 0.4,
        wide: true,
        node: (
          <div className="flex h-full items-center gap-8">
            <div className="min-w-0 flex-1">
              <Counters figures={figures} size="panel" playKey={`${beatId}:counters`} />
              {spec.note && <p className="mt-3 text-body text-ink-muted">{spec.note}</p>}
            </div>
            {spec.link && (
              <Plate onPress={() => follow(spec.link!.target)} trailing={<ChevronRight size={24} aria-hidden="true" />} className="shrink-0">
                {spec.link.label}
              </Plate>
            )}
          </div>
        ),
      };
    }
    case 'timeline': {
      const events = (rec.events ?? []).filter((e) => !spec.skip?.includes(e.date));
      if (!events.length) return null;
      return {
        weight: 0.5 + events.length * 0.45,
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
        node: (
          <div className="flex h-full flex-col justify-center">
            <p className="font-display text-display-xl text-accent-ink [font-feature-settings:'lnum','tnum']">{p.year}</p>
            {p.month && <p className="font-display text-title text-ink">{[p.day, p.month].filter(Boolean).join(' ')}</p>}
            <p className="mt-2 text-body text-ink-muted">{spec.label ?? event.title}</p>
            <PageChip page={event.page} className="mt-3 self-start" />
          </div>
        ),
      };
    }
    case 'plate': {
      const fact = rec.facts[spec.fact];
      if (!fact) return null;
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
      const rows = spec.facts.flatMap((i) => (rec.facts[i] ? [{ fact: rec.facts[i], target: spec.targets?.[spec.facts.indexOf(i)] }] : []));
      if (!rows.length) return null;
      return {
        weight: 1,
        wide: true,
        node: (
          <ul className="flex flex-col gap-3">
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
            <PanelHead>{section.heading}</PanelHead>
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
        node: (
          <div className="grid h-full gap-8" style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
            {sections.map((section, i) => (
              <div key={section.heading} className={i > 0 ? 'border-l border-line pl-8' : ''}>
                <h2 className="mb-2 text-title leading-tight text-accent-ink">{section.heading}</h2>
                {section.body.map((p) => (
                  <p key={p} className="mb-2 text-body leading-snug text-ink-muted">
                    {p}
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
    case 'cards':
      return {
        weight: 2,
        wide: true,
        node: (
          <div className="grid h-full gap-4" style={{ gridTemplateColumns: `repeat(${spec.items.length}, minmax(0, 1fr))` }}>
            {spec.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.target && follow(item.target)}
                className={`${card} text-left transition-transform duration-fast ease-standard active:scale-[0.98]`}
              >
                {item.media && <Media id={item.media} displayWidth={280} className="h-[112px] w-full border-b-2 border-accent" />}
                <span className="flex flex-1 flex-col px-4 py-2.5">
                  <span className="font-display text-body leading-tight font-[560] text-ink">{item.title}</span>
                  {item.subtitle && <span className="mt-1 text-[length:var(--text-label)] leading-snug text-ink-muted">{item.subtitle}</span>}
                </span>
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

function Panels({ specs, rec, beatId, pair }: { specs: PanelSpec[]; rec: Rec; beatId: string; pair: boolean }) {
  const { follow } = useStore();
  const panels = specs.map((spec) => buildPanel(spec, rec, beatId, follow)).filter((p) => p !== null);
  if (!panels.length) return null;
  // Beside a tall photograph a wide panel takes a row to itself and the rest pair up.
  const rows: (typeof panels)[] = [];
  if (pair) {
    for (const p of panels) {
      const last = rows.at(-1);
      if (p.wide || !last || last.length >= 2 || last[0]!.wide) rows.push([p]);
      else last.push(p);
    }
  } else rows.push(panels);
  let n = 0;
  return (
    <div className="flex flex-col gap-5">
      {rows.map((row, r) => (
        <div key={r} className="flex items-stretch gap-5">
          {row.map((p) => (
            <Rise key={n} index={2 + n++ * 2} className={`${panel} min-w-0 px-6 py-5`} style={{ flex: `${p.weight} 1 0%` }}>
              {p.node}
            </Rise>
          ))}
        </div>
      ))}
    </div>
  );
}

export function PlaceBeat({ props, beatId, chapterId }: { props: PlaceProps; beatId: string; chapterId: string }) {
  const rec = recordOf(props.record);
  const heroId = props.hero ?? rec.media[0];
  const hasPanels = props.panels.length > 0;
  const shape = heroId ? fitBox(heroId, 100, 100) : null;
  const tall = !!shape?.portrait;
  const facts = (props.facts ?? [0, 1]).slice(0, 2).flatMap((i) => (rec.facts[i] ? [rec.facts[i]] : []));
  const kicker = props.kicker ?? [chapter(chapterId).title, rec.place && [rec.place.locality, rec.place.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ');

  const text = (
    <div className="flex min-w-0 flex-col">
      <Kicker>{kicker}</Kicker>
      <h1 className={`mt-2 text-ink ${rec.title.length > 22 ? 'text-headline' : 'text-display-lg'}`}>{rec.title}</h1>
      {rec.subtitle && <p className="mt-1 font-display text-title text-accent-ink">{rec.subtitle}</p>}
      <p className="mt-3 max-w-[900px] text-body-lg text-ink">{props.standfirst ?? rec.standfirst}</p>
      {facts.length > 0 && (
        <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
          {facts.map((fact) => (
            <FactRow key={fact.label} label={fact.label} value={fact.value} />
          ))}
        </div>
      )}
      <LinkPlates links={props.links} className="mt-5" />
    </div>
  );
  const panels = <Panels specs={props.panels} rec={rec} beatId={beatId} pair={tall} />;
  const hero = (maxWidth: number, maxHeight: number) =>
    heroId ? <Hero id={heroId} maxWidth={maxWidth} maxHeight={maxHeight} gallery={rec.media} page={rec.page} /> : null;

  if (tall) {
    return (
      <div className="flex h-full items-center gap-14 px-14 py-9 [--lamp-x:22%]">
        {hero(480, 760)}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-5">
          {text}
          {panels}
        </div>
      </div>
    );
  }
  if (!hasPanels) {
    return (
      <div className="flex h-full items-center gap-16 px-14 py-9">
        {hero(780, 640)}
        <div className="flex min-w-0 flex-1 flex-col justify-center">{text}</div>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col justify-center gap-5 px-14 pt-9 pb-3">
      <div className="flex items-center gap-14">
        {hero(props.panels.length > 2 || props.links?.length ? 560 : 600, 400)}
        {text}
      </div>
      {panels}
    </div>
  );
}
