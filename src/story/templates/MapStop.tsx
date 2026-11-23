/**
 * Chapter 5's guided stops (beats 5.1 to 5.4): the map is the picture.
 *
 * The left of the stage is one large button, a still of the map at this
 * stop's view (the globe, India, Tamil Nadu, overseas), with the "Explore the
 * map" plate in the same corner on every stop. Touching it opens the map
 * scene at that view. The right keeps what the stop can say without the map:
 * the two figures of the directory, the states, or the list of centres, each
 * row opening that centre's sheet.
 */
import { ChevronRight, Globe2 } from 'lucide-react';
import { buttonSecondary, label as labelRecipe, panel } from '../../theme/recipes.ts';
import { formatNumber, glossed, t } from '../content.ts';
import { useCountUp } from '../motion.ts';
import { useStore } from '../store.tsx';
import { ChipButton, Kicker, Rise, Scroller } from '../ui.tsx';
import { MapPicture } from './MapPicture.tsx';
import type { IndexItem, MapStopProps, Target } from '../types.ts';

/** The picture's box on the 1572 x 900 stage: 55 % of its width. */
const PICTURE = { width: 824, height: 836 };

function Figure({ value, label, playKey, delay }: { value: number; label: string; playKey: string; delay: number }) {
  const { played } = useStore();
  const shown = useCountUp(value, playKey, played, delay);
  return (
    <div className="min-w-0 flex-1">
      <p className="font-display text-[length:calc(var(--text-display-xl)*1.7)] leading-none font-[560] text-accent-ink [font-feature-settings:'lnum','tnum']">
        {formatNumber(Math.round(shown))}
      </p>
      <p className="mt-2 text-body-lg leading-snug text-ink">{label}</p>
    </div>
  );
}

/** One line of a directory: a name, and the chevron that says it opens. */
function Row({ title, subtitle, onPress }: { title: string; subtitle?: string; onPress: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex min-h-[72px] w-full items-center justify-between gap-3 px-2 py-1.5 text-left transition-colors duration-fast ease-standard active:bg-surface-tint"
    >
      <span className="min-w-0">
        <span className="block text-body leading-tight font-semibold text-accent-ink">{title}</span>
        {subtitle && <span className="block text-[length:var(--text-label)] leading-snug text-ink-muted">{subtitle}</span>}
      </span>
      <ChevronRight size={24} className="shrink-0 text-accent-ink" aria-hidden="true" />
    </button>
  );
}

function Rows({ rows, follow }: { rows: { key: string; title: string; subtitle?: string; target?: Target }[]; follow: (target: Target) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6">
      {rows.map((row) => (
        <li key={row.key} className="border-b border-line">
          <Row title={row.title} subtitle={row.subtitle} onPress={() => row.target && follow(row.target)} />
        </li>
      ))}
    </ul>
  );
}

/** States (5.2): the largest leads to its own stop; a short list is shown whole. */
function Groups({ items, follow }: { items: IndexItem[]; follow: (target: Target) => void }) {
  return (
    <div className="flex flex-col gap-4">
      {items.map((item, i) => (
        <Rise key={item.id} index={2 + i * 2}>
          {item.chips ? (
            <section className={`${panel} px-5 pt-3 pb-1`}>
              <h2 className="flex items-baseline gap-3">
                <span className="font-display text-headline leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{item.keyPhrase}</span>
                <span className="font-display text-title text-ink">{item.title}</span>
                {item.subtitle && <span className={labelRecipe}>{item.subtitle}</span>}
              </h2>
              <Rows rows={item.chips.map((chip) => ({ key: chip.label, title: chip.label, target: chip.target }))} follow={follow} />
            </section>
          ) : (
            <button
              type="button"
              onClick={() => item.target && follow(item.target)}
              className={`${panel} flex min-h-24 w-full items-center gap-4 border-line-strong px-5 py-3 text-left transition-[transform,background-color] duration-fast ease-standard active:scale-[0.99] active:bg-surface-tint`}
            >
              <span className="font-display text-display-lg leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">{item.keyPhrase}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-title leading-tight text-ink">{item.title}</span>
                {item.subtitle && <span className={`${labelRecipe} block`}>{item.subtitle}</span>}
              </span>
              <ChevronRight size={32} className="shrink-0 text-accent-ink" aria-hidden="true" />
            </button>
          )}
        </Rise>
      ))}
    </div>
  );
}

export function MapStopBeat({ props, beatId }: { props: MapStopProps; beatId: string }) {
  const { dispatch, follow } = useStore();
  const items = props.items ?? [];
  const grouped = items.some((item) => item.keyPhrase);
  const rows = items.map((item) => ({ key: item.id, title: item.title, subtitle: item.subtitle, target: item.target }));
  const open = () => dispatch({ type: 'openMap', view: props.view });

  return (
    <div className="flex h-full gap-10 px-12 pt-8 pb-8 [--lamp-x:30%]">
      {/* the map picture: one button, with its plate in the same corner on every stop */}
      <button
        type="button"
        onClick={open}
        className="lamp-raise relative shrink-0 overflow-hidden rounded-md border border-line-strong shadow-2 transition-transform duration-fast ease-standard active:scale-[0.995]"
        style={{ width: PICTURE.width, height: PICTURE.height }}
      >
        <MapPicture view={props.view} width={PICTURE.width - 2} height={PICTURE.height - 2} />
        <span className="pointer-events-none absolute bottom-6 left-6">
          <span className={`${buttonSecondary} border-accent`}>
            <Globe2 size={26} aria-hidden="true" />
            {t('action.openMap')}
            <ChevronRight size={24} aria-hidden="true" />
          </span>
        </span>
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        {props.kicker && <Kicker className="mb-2">{props.kicker}</Kicker>}
        <div className="flex flex-wrap items-baseline gap-x-5">
          <h1 className="text-display-lg text-ink">{props.headline}</h1>
          {props.count && (
            <p className="flex items-baseline gap-3 font-display text-headline text-accent-ink [font-feature-settings:'lnum','tnum']">
              {props.count.value}
              <span className={labelRecipe}>{props.count.label}</span>
            </p>
          )}
        </div>
        {props.standfirst && <p className="mt-2 text-body-lg text-ink">{glossed(props.standfirst)}</p>}

        {props.derived && (
          <div className="mt-8 flex items-start gap-10">
            {props.derived.map((d, i) => (
              <Figure key={d.label} value={d.value} label={d.label} playKey={`${beatId}:figure:${i}`} delay={i * 0.25} />
            ))}
          </div>
        )}

        {props.chips && <p className={`${labelRecipe} mt-8`}>{t('mapStop.byCountry')}</p>}
        {props.chips && (
          <div className="mt-3 flex flex-wrap gap-3">
            {props.chips.map((chip) => (
              <ChipButton key={chip.label} onPress={() => chip.target && follow(chip.target)}>
                {chip.label}
                {chip.count !== undefined && <span className="font-display text-ink [font-feature-settings:'lnum','tnum']">{chip.count}</span>}
              </ChipButton>
            ))}
          </div>
        )}

        {items.length > 0 &&
          (grouped ? (
            <div className="mt-6">
              <Groups items={items} follow={follow} />
            </div>
          ) : rows.length > 14 ? (
            // a long directory scrolls by touch inside its own well
            <Scroller className={`${panel} mt-6 flex-1`}>
              <div className="px-5 py-2">
                <Rows rows={rows} follow={follow} />
              </div>
            </Scroller>
          ) : (
            <div className={`${panel} mt-6 px-5 py-2`}>
              <Rows rows={rows} follow={follow} />
            </div>
          ))}
      </div>
    </div>
  );
}
