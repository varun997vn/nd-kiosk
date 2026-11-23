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
import { buttonSecondary, caption as captionRecipe, label as labelRecipe, numeral, panel, row as rowRecipe, rowRule, tile } from '../../theme/recipes.ts';
import { formatNumber, glossed, t } from '../content.ts';
import { useCountUp } from '../motion.ts';
import { useStore } from '../store.tsx';
import { Body, Stage, slotBox } from '../layout.tsx';
import { BeatHeader, ChipButton, Rise, Scroller } from '../ui.tsx';
import { MapPicture } from './MapPicture.tsx';
import type { IndexItem, MapStopProps, Target } from '../types.ts';

/** The picture's box: the left six columns, the height of the body. */
const PICTURE = slotBox(6, 6);

function Figure({ value, label, playKey, delay }: { value: number; label: string; playKey: string; delay: number }) {
  const { played } = useStore();
  const shown = useCountUp(value, playKey, played, delay);
  return (
    <div className="min-w-0 flex-1">
      <p className={numeral.stage}>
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
      data-ui="row"
      className={`${rowRecipe} justify-between`}
    >
      <span className="min-w-0">
        <span className="block text-body leading-tight font-semibold text-accent-ink">{title}</span>
        {subtitle && <span className={`block leading-snug ${captionRecipe}`}>{subtitle}</span>}
      </span>
      <ChevronRight size={28} className="shrink-0 text-accent-ink" aria-hidden="true" />
    </button>
  );
}

function Rows({ rows, follow }: { rows: { key: string; title: string; subtitle?: string; target?: Target }[]; follow: (target: Target) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-gutter">
      {rows.map((row) => (
        <li key={row.key} className={rowRule}>
          <Row title={row.title} subtitle={row.subtitle} onPress={() => row.target && follow(row.target)} />
        </li>
      ))}
    </ul>
  );
}

/** States (5.2): the largest leads to its own stop; a short list is shown whole. */
function Groups({ items, follow }: { items: IndexItem[]; follow: (target: Target) => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {items.map((item, i) => (
        // the last group takes what is left, so the column ends where the picture does
        <Rise key={item.id} index={2 + i * 2} className={i === items.length - 1 ? 'flex min-h-0 flex-1 flex-col' : ''}>
          {item.chips ? (
            <section data-ui="panel" className={`${panel} flex-1 p-tile`}>
              <h2 className="flex items-baseline gap-3">
                <span className={numeral.panel}>{item.keyPhrase}</span>
                <span className="font-display text-title text-ink">{item.title}</span>
                {item.subtitle && <span className={labelRecipe}>{item.subtitle}</span>}
              </h2>
              <Rows rows={item.chips.map((chip) => ({ key: chip.label, title: chip.label, target: chip.target }))} follow={follow} />
            </section>
          ) : (
            <button
              type="button"
              onClick={() => item.target && follow(item.target)}
              data-ui="tile"
              className={`${tile} min-h-door w-full items-center gap-4 px-tile py-3`}
            >
              <span className={numeral.panel}>{item.keyPhrase}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-title leading-tight text-ink">{item.title}</span>
                {item.subtitle && <span className={`${labelRecipe} block`}>{item.subtitle}</span>}
              </span>
              <ChevronRight size={28} className="shrink-0 text-accent-ink" aria-hidden="true" />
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
    <Stage className="[--lamp-x:30%]" header={<BeatHeader kicker={props.kicker} headline={props.headline} count={props.count} />}>
      <Body>
        {/* the map picture: one button, with its plate in the same corner on every stop */}
        <button
          type="button"
          onClick={open}
          className="lamp-raise relative col-span-6 row-span-6 overflow-hidden rounded-md border border-line-strong shadow-2 transition-transform duration-fast ease-standard active:scale-[0.98]"
        >
          <MapPicture view={props.view} width={PICTURE.width - 2} height={PICTURE.height - 2} />
          <span className="pointer-events-none absolute right-6 bottom-6">
            <span className={`${buttonSecondary} border-accent`}>
              <Globe2 size={24} aria-hidden="true" />
              {t('action.openMap')}
              <ChevronRight size={24} aria-hidden="true" />
            </span>
          </span>
        </button>

        <div className="col-span-6 row-span-6 flex min-h-0 min-w-0 flex-col">
          {props.standfirst && <p className="text-body-lg text-ink">{glossed(props.standfirst)}</p>}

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
                <ChipButton key={chip.label} onPress={() => chip.target && follow(chip.target)} count={chip.count}>
                  {chip.label}
                </ChipButton>
              ))}
            </div>
          )}

          {items.length > 0 &&
            (grouped ? (
              <div className="mt-gutter flex min-h-0 flex-1 flex-col">
                <Groups items={items} follow={follow} />
              </div>
            ) : (
              // the directory fills the column; a long one scrolls by touch inside its own well
              <Scroller className={`${panel} mt-gutter flex-1`}>
                <div className="p-tile">
                  <Rows rows={rows} follow={follow} />
                </div>
              </Scroller>
            ))}
        </div>
      </Body>
    </Stage>
  );
}
