/**
 * The attract loop (storyboard 00, section 6): what the kiosk shows at rest.
 * Full frame, no rail, no bar. Five cards, eight seconds each, cross-faded,
 * under one invitation that never moves within a loop.
 *
 * A card whose photograph is still a placeholder is skipped, so the loop
 * always looks finished: the Mahamantra and the two numerals need no
 * photograph and carry it alone if they must. A filled `attract-loop` video
 * slot would replace the cards; none is declared yet.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FlameMark, LampRule, MantraWeave, StandingLamp } from '../components/motifs/index.ts';
import { Media, isFilled } from '../components/ui/Media.tsx';
import { MARK_CORNER, SwamijiMark } from '../components/ui/SwamijiMark.tsx';
import { label as labelRecipe } from '../theme/recipes.ts';
import { enterKioskMode } from '../lib/kioskRuntime.js';
import { centreCountries, centres, chapters, feature, formatNumber, t } from './content.ts';
import { motionTokens, STILL } from './motion.ts';
import { useStore } from './store.tsx';
import { fitBox, frameOf } from './ui.tsx';

const CARD_SECONDS = 8;
/** Burn-in: the invitation and the title shift by up to 12 px between loops. */
const SHIFTS: [number, number][] = [
  [0, 0],
  [12, -8],
  [-10, 6],
  [6, 12],
  [-12, -10],
];

function Plate({ id, maxWidth, maxHeight }: { id: string; maxWidth: number; maxHeight: number }) {
  const frame = frameOf(id);
  const box = fitBox(id, maxWidth - frame.pad, maxHeight - frame.pad);
  return (
    <div className={`${frame.className} shrink-0`} style={{ '--w': `${box.width}px`, '--h': `${box.height}px` } as CSSProperties}>
      <Media id={id} displayWidth={box.width} displayHeight={box.height} decorative className="block h-[var(--h)] w-[var(--w)]" />
    </div>
  );
}

type Card = { id: string; needs: string[]; show?: boolean; render: () => ReactNode };

function cards(): Card[] {
  const swamiji = feature('sri-swamiji');
  const mantra = feature('mahamantra-and-nama-kirtan');
  const lines = mantra.sections.find((s) => s.items.length === 4)?.items ?? [];
  const hall = feature('bhagavata-bhavanam');
  const activities = feature('activities-overview');
  // Only finished photographs go in the shop window: six of them, or the card is left out.
  const tiles = activities.media.filter((m) => m.startsWith('activities-grid-') && isFilled(m)).slice(0, 6);
  const cover = swamiji.media[0]!;

  return [
    {
      id: 'cover',
      needs: [cover],
      render: () => (
        // The portrait ends well above the invitation, and the one sentence that says what this is can be read from across the hall.
        <div className="flex h-full items-center justify-between gap-16 px-28 pb-56">
          <div className="max-w-[900px]">
            <h1 className="text-[length:calc(var(--text-display-xl)*1.45)] leading-[1.05] text-ink">{t('app.title')}</h1>
            <LampRule align="start" className="mt-7 max-w-[520px]" />
            <p className="mt-7 font-body text-[length:var(--text-headline)] leading-[var(--text-headline--line-height)] font-normal text-ink">
              {chapters[0]!.standfirst}
            </p>
          </div>
          <Plate id={cover} maxWidth={560} maxHeight={700} />
        </div>
      ),
    },
    {
      id: 'mantra',
      needs: [],
      render: () => (
        <div className="relative isolate flex h-full flex-col items-center justify-center pb-40 text-center">
          {/* the weave stands clear of the lines of the Name and of the portrait at the corner: nothing is laid across the Name */}
          <MantraWeave
            fade="none"
            mask="linear-gradient(to right, #000 0%, transparent 20%, transparent 80%, #000 100%), radial-gradient(circle at 70px 42px, transparent 0, transparent 110px, #000 190px)"
            strength={0.1}
            className="[mask-composite:intersect]"
          />
          {lines.map((line, i) => (
            <motion.p
              key={line}
              className="font-accent text-display-xl leading-[1.35] font-[560] tracking-[0.12em] whitespace-nowrap text-accent-ink uppercase"
              // The shape of the four lines is readable from the first frame; the first line lights
              // as the card arrives and the whole mantra then holds for about five seconds.
              initial={STILL ? false : { opacity: 0.35 }}
              animate={{ opacity: 1 }}
              transition={{ duration: motionTokens().slow, delay: STILL ? 0 : i * 1.0 }}
            >
              {line}
            </motion.p>
          ))}
        </div>
      ),
    },
    {
      id: 'centres',
      needs: [],
      render: () => (
        <div className="relative isolate flex h-full items-center justify-center gap-24 pb-36">
          <MantraWeave fade="pool" strength={0.09} className="[--weave-r:300px] [--weave-x:27%] [--weave-y:42%]" />
          <StandingLamp height={420} />
          <div className="flex flex-col gap-8">
            <p className={`${labelRecipe} flex items-center gap-3`}>
              <FlameMark size={24} />
              {chapters.find((c) => c.id === feature('namadwaar').chapter)?.title}
            </p>
            <div className="flex gap-20">
              {[
                { value: centres.length, label: t('attract.centres') },
                { value: centreCountries().length, label: t('attract.countries') },
              ].map((n) => (
                <div key={n.label}>
                  <p className="font-display text-[length:calc(var(--text-display-xl)*2.2)] leading-none text-accent-ink [font-feature-settings:'lnum','tnum']">
                    {formatNumber(n.value)}
                  </p>
                  <p className="mt-2 max-w-[330px] text-body-lg text-ink">{n.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'hall',
      needs: [hall.media[0]!],
      render: () => (
        <div className="flex h-full items-center justify-center gap-16 px-28 pb-36">
          <Plate id={hall.media[0]!} maxWidth={940} maxHeight={640} />
          <div className="max-w-[560px]">
            <h2 className="text-display-lg text-ink">{hall.title}</h2>
            <LampRule align="start" className="mt-5 max-w-[420px]" />
            <p className="mt-5 text-body-lg text-ink">{hall.standfirst}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'activities',
      needs: tiles,
      show: tiles.length === 6,
      render: () => (
        <div className="flex h-full items-center justify-center gap-20 px-28 pb-36">
          <div className="max-w-[620px]">
            <p className={`${labelRecipe} flex items-center gap-3`}>
              <FlameMark size={24} />
              {chapters.find((c) => c.id === activities.chapter)?.title}
            </p>
            <h2 className="mt-4 text-display-xl text-ink">{activities.standfirst}</h2>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {tiles.map((id) => (
              <div key={id} className="rounded-sm border border-line-strong p-1.5 shadow-2">
                <Media id={id} displayWidth={280} displayHeight={250} fit="cover" decorative className="h-[250px] w-[280px] rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ];
}

export function Attract() {
  const { dispatch } = useStore();
  const m = motionTokens();
  const [deck] = useState(() => cards().filter((card) => card.show !== false && card.needs.every(isFilled)));
  const [tick, setTick] = useState(0);
  const card = deck[tick % deck.length]!;
  const [dx, dy] = SHIFTS[Math.floor(tick / deck.length) % SHIFTS.length]!;

  useEffect(() => {
    if (STILL) return;
    const timer = setInterval(() => setTick((n) => n + 1), CARD_SECONDS * 1000);
    return () => clearInterval(timer);
  }, []);

  const begin = () => {
    void enterKioskMode();
    dispatch({ type: 'start' });
  };

  return (
    // The first touch, anywhere, opens the journey and is consumed here.
    <div
      role="button"
      tabIndex={0}
      aria-label={t('attract.cta')}
      onClick={begin}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && begin()}
      className="sanctum absolute inset-0 overflow-hidden [--lamp-x:68%] [--lamp-y:40%]"
    >
      {/* the portrait every screen carries, at the corner it has in the journey's top bar; it does not drift with the cards */}
      <SwamijiMark className={`${MARK_CORNER} z-10`} />
      <div className="absolute inset-0" style={{ transform: `translate(${dx}px, ${dy}px)` }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={card.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: m.slow, ease: m.standard }}
          >
            {card.render()}
          </motion.div>
        </AnimatePresence>

        {/* the invitation: a brass plate, bottom centre, on every card */}
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2">
          <span aria-hidden="true" className="motif-lamp-rings absolute -inset-3 rounded-lg border-2 border-accent" />
          <span className="relative flex h-28 w-[520px] items-center justify-center gap-5 rounded-md bg-accent-strong font-display text-headline font-[560] text-on-accent shadow-3 after:pointer-events-none after:absolute after:inset-[6px] after:rounded-sm after:border after:border-on-accent/45">
            <FlameMark size={34} />
            {t('attract.cta')}
          </span>
        </div>
      </div>
    </div>
  );
}
