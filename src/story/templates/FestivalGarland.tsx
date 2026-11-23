/**
 * Template 8, FestivalGarland: festival names as beads on a thread, in the
 * order the book prints them. It is a garland, not a calendar: the content
 * gives no months, so no bead is placed by date.
 */
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { feature, t, type Festival } from '../content.ts';
import { motionTokens, stagger } from '../motion.ts';
import { beatOfFeature } from '../journey.ts';
import { useStore } from '../store.tsx';
import { Media, isFilled } from '../../components/ui/Media.tsx';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { BeatHeader, PageChip, Plate } from '../ui.tsx';
import type { GarlandProps } from '../types.ts';

type Props = { festivals: readonly Festival[]; size: 'stage' | 'panel'; /** Panel: how many threads to hang the beads on. */ threads?: number };

/**
 * A bead is ornament on the thread, not a lamp: a small unlit dot with no
 * ring, the same for every festival. Brass discs are for things that open and
 * the flame colour is for the selected thing; a bead is neither.
 */
function Bead() {
  return <span aria-hidden="true" className="relative z-10 block h-2.5 w-2.5 shrink-0 rounded-full bg-ornament" />;
}

export function FestivalGarland({ festivals, size, threads }: Props) {
  const m = motionTokens();
  // A festival's name is a name: it is printed as the book prints it, without a gloss.
  const names = festivals.map((festival) => festival.name);
  if (size === 'stage') {
    // One long thread across the stage; names alternate above and below so each has room.
    return (
      <div className="relative mx-20 grid" style={{ gridTemplateColumns: `repeat(${festivals.length}, minmax(0, 1fr))` }}>
        <div aria-hidden="true" className="absolute top-1/2 -right-20 -left-20 border-t-2 border-ornament" />
        {festivals.map((festival, i) => (
          <motion.div
            key={festival.name}
            className="relative flex h-[238px] flex-col items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.12, 1.2) }}
          >
            <div className={`flex h-[114px] w-[190%] flex-col items-center px-2 text-center ${i % 2 === 0 ? 'justify-end' : 'invisible'}`}>
              {i % 2 === 0 && <BeadText festival={festival} name={names[i]!} large />}
            </div>
            <Bead />
            <div className={`flex h-[114px] w-[190%] flex-col items-center px-2 text-center ${i % 2 === 1 ? 'justify-start' : 'invisible'}`}>
              {i % 2 === 1 && <BeadText festival={festival} name={names[i]!} large />}
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  const columns = threads ?? (festivals.length > 5 ? 2 : 1);
  const perColumn = Math.ceil(festivals.length / columns);
  return (
    <div className="grid gap-x-8" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: columns }, (_, c) => (
        <ul key={c} className="relative flex flex-col gap-3">
          <span aria-hidden="true" className="absolute top-2 bottom-2 left-1 border-l-2 border-ornament/60" />
          {festivals.slice(c * perColumn, (c + 1) * perColumn).map((festival, i) => (
            <motion.li
              key={festival.name}
              className="flex items-start gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: m.base, ease: m.emphasis, delay: stagger(c * perColumn + i, 0.12, 1.2) }}
            >
              <span className="mt-[11px]">
                <Bead />
              </span>
              <BeadText festival={festival} name={names[c * perColumn + i]!} />
            </motion.li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function BeadText({ festival, name, large = false }: { festival: Festival; name: string; large?: boolean }) {
  return (
    <span className={`flex flex-col ${large ? 'my-3 items-center' : ''}`}>
      <span className={`${large ? 'text-body-lg' : 'text-body'} leading-tight font-medium text-ink`}>{name}</span>
      {festival.detail && <span className="text-[length:var(--text-label)] leading-snug text-ink-muted">{festival.detail}</span>}
    </span>
  );
}

/** A place chip: the selected one carries the brass bar and a filled count, never colour alone. */
function PlaceChip({ title, count, selected, onPress }: { title: string; count: number; selected: boolean; onPress: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPress}
      className={`touch-target relative inline-flex items-center gap-3 overflow-hidden rounded-md border-2 py-1 pr-4 pl-5 text-body leading-tight font-semibold shadow-1 transition-[transform,background-color] duration-fast ease-standard active:scale-[0.98] active:bg-surface-tint ${
        selected ? 'border-accent bg-surface-tint text-ink' : 'border-line-strong bg-surface-raised text-accent-ink'
      }`}
    >
      {selected && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[5px] bg-accent" />}
      {title}
      <span
        className={`grid h-8 min-w-8 place-items-center rounded-full px-2 font-display text-[length:var(--text-label)] leading-none [font-feature-settings:'lnum','tnum'] ${
          selected ? 'bg-highlight text-on-accent' : 'border border-line-strong text-ink-muted'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

/** Beat 6.4: the procession as a band, one garland for the stage, and the places it can be re-threaded for. */
export function GarlandBeat({ props }: { props: GarlandProps }) {
  const { follow } = useStore();
  const m = motionTokens();
  const places = props.features.map(feature).filter((f) => f.festivals.length > 0);
  const [selected, setSelected] = useState(places[0]?.id);
  const place = places.find((f) => f.id === selected) ?? places[0];
  if (!place) return null;
  const band = props.hero && isFilled(props.hero) ? props.hero : undefined;

  return (
    <div className="flex h-full flex-col px-12 pt-6 pb-3">
      {props.hero && (
        <button
          type="button"
          disabled={!band}
          aria-label={t('action.enlargePhoto')}
          onClick={() => band && follow({ to: 'lightbox', media: [band] })}
          className="shrine shrine-soften block w-full shrink-0 transition-transform duration-fast ease-standard enabled:active:scale-[0.995]"
        >
          <Media id={props.hero} displayWidth={1452} className="block h-[212px] w-full" />
        </button>
      )}
      <BeatHeader headline={props.headline} standfirst={props.standfirst} className="mt-4" />

      <div className="flex min-h-0 flex-1 flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={place.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: m.fast, ease: m.standard }}
          >
            <FestivalGarland festivals={place.festivals} size="stage" />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* the controls of the garland, directly beneath it: the places, then the way to the selected one */}
      <p className={`${labelRecipe} mb-2`}>{t('garland.choose')}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5" data-no-swipe>
        {places.map((f) => (
          <PlaceChip key={f.id} title={f.title} count={f.festivals.length} selected={f.id === place.id} onPress={() => setSelected(f.id)} />
        ))}
        <span className="ml-auto flex items-center gap-4">
          {place.festivals[0] && <PageChip page={place.festivals[0].page} />}
          {beatOfFeature(place.id) && (
            <Plate onPress={() => follow({ to: 'feature', id: place.id })} trailing={<ChevronRight size={24} aria-hidden="true" />} className="max-w-[520px]">
              {t('action.visitPlace', { title: place.title })}
            </Plate>
          )}
        </span>
      </div>
    </div>
  );
}
