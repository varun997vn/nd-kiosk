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
import { BeatHeader, ChipButton, Hero, PageChip, Plate } from '../ui.tsx';
import type { GarlandProps } from '../types.ts';

type Props = { festivals: readonly Festival[]; size: 'stage' | 'panel'; /** Panel: how many threads to hang the beads on. */ threads?: number };

function Bead({ lit = true }: { lit?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative z-10 block h-[22px] w-[22px] shrink-0 rounded-full border-2 border-surface-raised ${lit ? 'bg-accent' : 'bg-highlight'} shadow-1 outline outline-1 outline-line-strong`}
    />
  );
}

export function FestivalGarland({ festivals, size, threads }: Props) {
  const m = motionTokens();
  if (size === 'stage') {
    // One long thread across the stage; names alternate above and below so each has room.
    return (
      <div className="relative mx-20 grid" style={{ gridTemplateColumns: `repeat(${festivals.length}, minmax(0, 1fr))` }}>
        <div aria-hidden="true" className="absolute top-1/2 -right-20 -left-20 border-t-2 border-ornament" />
        {festivals.map((festival, i) => (
          <motion.div
            key={festival.name}
            className="relative flex h-[250px] flex-col items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: m.base, ease: m.emphasis, delay: stagger(i, 0.12, 1.2) }}
          >
            <div className={`flex h-[114px] w-[190%] flex-col items-center px-2 text-center ${i % 2 === 0 ? 'justify-end' : 'invisible'}`}>
              {i % 2 === 0 && <BeadText festival={festival} large />}
            </div>
            <Bead lit={!festival.detail} />
            <div className={`flex h-[114px] w-[190%] flex-col items-center px-2 text-center ${i % 2 === 1 ? 'justify-start' : 'invisible'}`}>
              {i % 2 === 1 && <BeadText festival={festival} large />}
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
          <span aria-hidden="true" className="absolute top-2 bottom-2 left-[10px] border-l-2 border-ornament" />
          {festivals.slice(c * perColumn, (c + 1) * perColumn).map((festival, i) => (
            <motion.li
              key={festival.name}
              className="flex items-start gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: m.base, ease: m.emphasis, delay: stagger(c * perColumn + i, 0.12, 1.2) }}
            >
              <span className="mt-[5px]">
                <Bead lit={!festival.detail} />
              </span>
              <BeadText festival={festival} />
            </motion.li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function BeadText({ festival, large = false }: { festival: Festival; large?: boolean }) {
  return (
    <span className={`flex flex-col ${large ? 'my-3 items-center' : ''}`}>
      <span className={`${large ? 'text-body-lg' : 'text-body'} leading-tight font-medium text-ink`}>{festival.name}</span>
      {festival.detail && <span className="text-[length:var(--text-label)] leading-snug text-ink-muted">{festival.detail}</span>}
    </span>
  );
}

/** Beat 6.4: one garland for the stage, re-threaded for each place that has festivals. */
export function GarlandBeat({ props }: { props: GarlandProps }) {
  const { follow } = useStore();
  const m = motionTokens();
  const places = props.features.map(feature).filter((f) => f.festivals.length > 0);
  const [selected, setSelected] = useState(places[0]?.id);
  const place = places.find((f) => f.id === selected) ?? places[0];
  if (!place) return null;

  return (
    <div className="flex h-full flex-col px-12 pt-8">
      <div className="flex items-center gap-12">
        {props.hero && <Hero id={props.hero} maxWidth={400} maxHeight={236} plinth={false} caption={false} fallbackAspect={1.8} />}
        <BeatHeader headline={props.headline} standfirst={props.standfirst} className="flex-1" />
      </div>

      <div className="mt-6 flex flex-wrap gap-3" data-no-swipe>
        {places.map((f) => (
          <ChipButton key={f.id} pressed={f.id === place.id} onPress={() => setSelected(f.id)}>
            {f.title}
            <span className="font-display text-accent-ink [font-feature-settings:'lnum','tnum']">{f.festivals.length}</span>
          </ChipButton>
        ))}
      </div>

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

      <div className="flex items-center justify-between gap-6 pb-5">
        <p className="flex items-center gap-4 text-body text-ink-muted">
          <span className="font-display text-title text-ink">{place.title}</span>
          {place.festivals[0] && <PageChip page={place.festivals[0].page} />}
        </p>
        {beatOfFeature(place.id) && (
          <Plate onPress={() => follow({ to: 'feature', id: place.id })} trailing={<ChevronRight size={24} aria-hidden="true" />}>
            {t('action.visitPlace', { title: place.title })}
          </Plate>
        )}
      </div>
    </div>
  );
}
