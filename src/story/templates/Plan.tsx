/**
 * The `plan` layout of an Index: the drawn plan of Madhurapuri Ashram (beat
 * 2.3), with a card for the selected place.
 *
 * It is drawn as a place, not a diagram: a walled compound with its entrance
 * marked, each building as a small glyph of its kind, and nothing joining
 * them (the book states no paths). A place with a page of its own is a
 * filled brass disc with a chevron on its name; a place that has only its
 * card is an outlined disc. The card keeps one height whatever is selected.
 */
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { Media, isFilled } from '../../components/ui/Media.tsx';
import { card, label as labelRecipe } from '../../theme/recipes.ts';
import { glossed, t } from '../content.ts';
import { BOUNDARY, PLACES, PLAN, type Glyph } from '../data/ashramPlan.ts';
import { useRemembered, useStore } from '../store.tsx';
import { BeatHeader, Plate, fitBox, leadsToPage } from '../ui.tsx';
import type { IndexItem, IndexProps } from '../types.ts';

/** Line drawings of the nine kinds of building, on a 40 px grid. */
const GLYPHS: Record<Glyph, ReactNode> = {
  // a pillared hall under a pediment
  hall: <path d="M4 18 20 8l16 10ZM5 33h30M9 18v15M16.5 18v15M23.5 18v15M31 18v15" />,
  // a gabled house
  house: <path d="M5 20 20 8l15 12M9 18v15h22V18M17 33v-8h6v8" />,
  // a kutir: a deep thatched roof over a low wall
  kutir: <path d="M3 22 20 7l17 15M8 21v12h24V21M17 33v-7h6v7M20 7V4" />,
  // an open shed on posts
  shed: <path d="M3 18 20 10l17 8M7 17v16M20 12v21M33 17v16M4 33h32M7 25h26" />,
  // a stepped seat with a domed shrine on it
  peetam: <path d="M5 34h30v-5H5ZM10 29v-5h20v5M14 24v-8a6 6 0 0 1 12 0v8M20 10V6" />,
  // a schoolhouse with two windows
  school: <path d="M5 19 20 9l15 10M8 18v15h24V18M13 23h5v5h-5ZM22 23h5v5h-5Z" />,
  // a dining hall: a long roof, and a vessel within
  dining: <path d="M4 18 8 11h24l4 7ZM7 18v15h26V18M14 24h12a6 6 0 0 1-12 0Z" />,
  // a temple tower in tiers
  temple: <path d="M6 34h28M9 34v-7h22v7M13 27v-6h14v6M16 21v-6h8v6M18 15l2-7 2 7" />,
  // an open-air shrine: a tall arch on a plinth
  shrine: <path d="M7 34h26M10 34v-3h20v3M13 31V15a7 7 0 0 1 14 0v16M17 31V18a3 3 0 0 1 6 0v13" />,
};

function GlyphMark({ glyph, size }: { glyph: Glyph; size: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      {GLYPHS[glyph]}
    </svg>
  );
}

/** The picture of the selected place: whole, never cut at a head or a crown, in a box that does not change. */
function CardPicture({ item, glyph }: { item: IndexItem; glyph: Glyph }) {
  const frame = 'relative flex h-[320px] w-full shrink-0 items-center justify-center overflow-hidden border-b-2 border-accent';
  if (!item.media) {
    // no photograph is declared for this place: its glyph stands in the niche
    return (
      <div className={`${frame} bg-surface-sunk text-ornament`}>
        <GlyphMark glyph={glyph} size={150} />
      </div>
    );
  }
  const box = fitBox(item.media, 534, 320);
  // A tall photograph is shown whole on a lit ground rather than cropped to the card's shape.
  if (isFilled(item.media) && box.portrait) {
    return (
      <div className={`${frame} bg-surface-tint`}>
        <div className="shadow-2" style={{ width: box.width, height: box.height }}>
          <Media id={item.media} displayWidth={box.width} className="h-full w-full" />
        </div>
      </div>
    );
  }
  return (
    <div className={frame}>
      <Media id={item.media} displayWidth={534} className="h-full w-full" />
    </div>
  );
}

export function PlanIndex({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const placed = props.items.filter((item) => PLACES[item.id]);
  const [selectedId, setSelectedId] = useRemembered<string | undefined>('2.3:place', placed[0]?.id);
  const selected = placed.find((item) => item.id === selectedId) ?? placed[0];
  const b = BOUNDARY;
  const gate = { left: b.entrance.x, right: b.entrance.x + b.entrance.width, y: b.y + b.height };
  const mid = (gate.left + gate.right) / 2;
  const go = (item: IndexItem) => item.target && leadsToPage(item.target) && follow(item.target);
  const wall = (inset: number) =>
    `M${gate.left} ${gate.y - inset}H${b.x + inset}V${b.y + inset}H${b.x + b.width - inset}V${gate.y - inset}H${gate.right}`;

  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-3">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} />
      <div className="mt-4 flex min-h-0 flex-1 gap-10">
        <div className="relative shrink-0" style={{ width: PLAN.width, height: PLAN.height }}>
          <svg aria-hidden="true" viewBox={`0 0 ${PLAN.width} ${PLAN.height}`} className="absolute inset-0 h-full w-full">
            {/* the compound: lit ground inside a double wall, open at the entrance */}
            <path d={`${wall(0)}`} fill="color-mix(in srgb, var(--color-surface-raised) 78%, transparent)" stroke="none" />
            <path d={wall(0)} fill="none" stroke="var(--color-accent)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            <path d={wall(10)} fill="none" stroke="var(--color-ornament)" strokeWidth={1.2} />
            {/* gateposts, and the way in as far as the Nama Peetam that stands at it */}
            <rect x={gate.left - 7} y={gate.y - 13} width={14} height={20} rx={2} fill="var(--color-accent)" />
            <rect x={gate.right - 7} y={gate.y - 13} width={14} height={20} rx={2} fill="var(--color-accent)" />
            <path
              d={`M${mid} ${gate.y + 50}V${gate.y - 26}M${mid - 13} ${gate.y - 12}L${mid} ${gate.y - 27}L${mid + 13} ${gate.y - 12}`}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className={`${labelRecipe} absolute flex items-center gap-2`} style={{ left: gate.right + 22, top: gate.y + 16 }}>
            <span aria-hidden="true" className="block h-0 w-8 border-t-2 border-ornament" />
            {t('plan.entrance')}
          </p>

          {placed.map((item) => {
            const at = PLACES[item.id]!;
            const isSelected = item.id === selected?.id;
            const hasPage = leadsToPage(item.target);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                data-place={item.id}
                onClick={() => (isSelected ? go(item) : setSelectedId(item.id))}
                className="group absolute flex w-[236px] -translate-x-1/2 flex-col items-center"
                style={{ left: at.x, top: at.y - 38 }}
              >
                <span
                  className={`grid h-[76px] w-[76px] place-items-center rounded-full border-2 shadow-2 transition-[background-color,transform] duration-fast ease-standard group-active:scale-95 ${
                    hasPage ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface-raised text-accent-ink hc:border-[3px]'
                  } ${isSelected ? 'scale-110 outline outline-[3px] outline-offset-4 outline-highlight' : ''}`}
                >
                  <GlyphMark glyph={at.glyph} size={46} />
                </span>
                <span
                  className={`mt-4 inline-flex items-center gap-0.5 rounded-sm px-2 py-0.5 text-center text-[length:var(--text-label)] leading-tight font-semibold ${
                    isSelected ? 'bg-surface-tint text-ink shadow-1' : 'bg-surface text-accent-ink'
                  }`}
                >
                  <span>{item.title}</span>
                  {hasPage && <ChevronRight size={20} className="-mr-1 shrink-0" aria-hidden="true" />}
                </span>
              </button>
            );
          })}
          {props.caption && <p className="absolute right-0 bottom-0 text-[length:var(--text-label)] text-ink-muted">{glossed(props.caption, 1)}</p>}
        </div>

        {selected && (
          <aside key={selected.id} className={`${card} lamp-raise min-w-0 flex-1`} style={{ height: PLAN.height }}>
            <CardPicture item={selected} glyph={PLACES[selected.id]!.glyph} />
            <div className="flex min-h-0 flex-1 flex-col gap-1.5 px-6 pt-4 pb-5">
              <h2 className="text-title leading-tight text-ink">{selected.title}</h2>
              {selected.subtitle && <p className="font-display text-body-lg leading-tight text-accent-ink">{selected.subtitle}</p>}
              {selected.body && <p className="text-body leading-snug text-ink">{glossed(selected.body, 1)}</p>}
              <div className="mt-auto flex flex-wrap gap-3 pt-2">
                {leadsToPage(selected.target) && (
                  <Plate onPress={() => go(selected)} trailing={<ChevronRight size={24} aria-hidden="true" />}>
                    {t('action.stepInside')}
                  </Plate>
                )}
                {selected.link && (
                  <Plate onPress={() => follow(selected.link!.target)} trailing={<ChevronRight size={24} aria-hidden="true" />}>
                    {selected.link.label}
                  </Plate>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
