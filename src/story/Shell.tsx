/**
 * The frame of the journey (docs/storyboards/00-journey.md, section 1):
 *
 *   top bar      0,0    1920 x 84   title, Home / Map / Contrast
 *   chapter rail 0,84    348 x 996  seven rows of one fixed height, one touch to any chapter
 *   stage        348,84 1572 x 996  the current beat
 *   foot strip   bottom 96 px of the stage: Previous, progress, Next
 *
 * Brass means touchable, cream means read, the kumkum flame means selected.
 */
import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Contrast, Globe2, Home, RotateCcw } from 'lucide-react';
import { FLAME_BODY } from '../components/motifs/Flame.tsx';
import { FlameMark } from '../components/motifs/index.ts';
import { SwamijiMark } from '../components/ui/SwamijiMark.tsx';
import { buttonPrimary, buttonSecondary, label as labelRecipe } from '../theme/recipes.ts';
import { chapters, glossScope, t } from './content.ts';
import { hasStory } from './detail.ts';
import { beat as beatOf, nextStep, previousStep, progress } from './journey.ts';
import { motionTokens } from './motion.ts';
import { useStore } from './store.tsx';
import { CountersBeat } from './templates/Counters.tsx';
import { DayDialBeat } from './templates/DayDial.tsx';
import { DetailSheet } from './templates/DetailSheet.tsx';
import { GarlandBeat } from './templates/FestivalGarland.tsx';
import { GalleryBeat } from './templates/Gallery.tsx';
import { MapStopBeat } from './templates/MapStop.tsx';
import { PublicationBeat } from './templates/Publication.tsx';
import { TrustsBeat } from './templates/Trusts.tsx';
import { IndexBeat } from './templates/Index.tsx';
import { Lightbox, QRLightbox } from './templates/Lightbox.tsx';
import { OpenerBeat } from './templates/Opener.tsx';
import { PlaceBeat } from './templates/Place.tsx';
import { QRWallBeat } from './templates/QRWall.tsx';
import { StatementBeat } from './templates/Statement.tsx';
import { TimelineBeat } from './templates/Timeline.tsx';
import type { Beat, DetailRef } from './types.ts';

/* --- top bar ------------------------------------------------------------------- */

const barButton =
  'touch-target inline-flex h-16 items-center gap-3 rounded-md border-2 border-line-strong bg-surface-raised px-6 text-body font-semibold ' +
  'whitespace-nowrap text-accent-ink shadow-1 transition-[transform,background-color] duration-fast ease-standard active:scale-[0.98] ' +
  'active:bg-surface-tint aria-pressed:border-accent aria-pressed:bg-surface-tint aria-pressed:text-ink';

function TopBar() {
  const { state, dispatch } = useStore();
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-[84px] items-center gap-7 border-b border-line-strong bg-surface-sunk pr-12 pl-9">
      <p className="flex items-center gap-3.5 font-display text-title font-[560] text-ink">
        {/* the portrait every screen carries at this corner */}
        <SwamijiMark />
        {t('app.title')}
      </p>
      {/* the rail, 60 px below, says which chapter this is: the bar does not say it again */}
      <nav className="ml-auto flex items-center gap-3.5">
        <button type="button" className={barButton} onClick={() => dispatch({ type: 'home' })}>
          <Home size={24} aria-hidden="true" />
          {t('nav.home')}
        </button>
        <button type="button" className={barButton} onClick={() => dispatch({ type: 'openMap' })}>
          <Globe2 size={24} aria-hidden="true" />
          {t('nav.map')}
        </button>
        <button type="button" className={barButton} aria-pressed={state.contrast} onClick={() => dispatch({ type: 'toggleContrast' })}>
          <Contrast size={24} aria-hidden="true" />
          {/* the plate says which state it is in, so it can be seen to be on and to be switched back */}
          {t(state.contrast ? 'nav.contrastHigh' : 'nav.contrastStandard')}
        </button>
      </nav>
    </header>
  );
}

/* --- chapter rail --------------------------------------------------------------- */

/** A lit flame for a chapter whose Opener has been shown; the same flame, unlit, for one that has not. */
function Wick({ lit }: { lit: boolean }) {
  if (lit) return <FlameMark size={22} />;
  return (
    <svg aria-hidden="true" viewBox="-1 -1 26 34" width={17} height={22} className="shrink-0">
      <path d={FLAME_BODY} fill="none" stroke="var(--color-ornament)" strokeWidth={2.2} strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Seven rows of one height (112 px), so a chapter is always in the same place
 * and can be found by position. The current row is lit by fill, the brass bar
 * and the display face; every other row carries a brass chevron: it can be touched.
 */
function Rail({ current }: { current: Beat }) {
  const { state, dispatch } = useStore();
  return (
    <nav
      aria-label={t('nav.journey')}
      className="absolute top-[84px] bottom-0 left-0 z-20 isolate flex w-[348px] flex-col border-r border-line-strong bg-surface-sunk"
    >
      <p className={`${labelRecipe} flex h-[60px] shrink-0 items-center px-8`}>{t('nav.journey')}</p>
      <ul className="flex flex-col">
        {chapters.map((c) => {
          const here = c.id === current.chapter;
          const seen = state.seen.includes(c.id);
          return (
            <li key={c.id} className="border-t border-line">
              <button
                type="button"
                aria-current={here ? 'step' : undefined}
                onClick={() => dispatch({ type: 'chapter', id: c.id })}
                className={`relative flex h-28 w-full items-center gap-3 pr-4 pl-8 text-left transition-colors duration-fast ease-standard active:bg-surface-tint ${
                  here ? 'bg-surface-tint' : ''
                }`}
              >
                {/* selection is never colour alone: the lit row also carries a brass bar */}
                {here && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[5px] bg-accent" />}
                <span
                  className={`w-10 shrink-0 font-display leading-none text-accent-ink [font-feature-settings:'lnum'] ${here ? 'text-headline' : 'text-title'}`}
                >
                  {c.order}
                </span>
                <span className={`min-w-0 flex-1 leading-tight text-ink ${here ? 'font-display text-title font-[560]' : 'text-body font-semibold'}`}>
                  {c.title}
                </span>
                <Wick lit={seen} />
                {!here && <ChevronRight size={24} className="shrink-0 text-accent-ink" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="min-h-0 flex-1 border-t border-line" />
    </nav>
  );
}

/* --- foot strip ------------------------------------------------------------------ */

/** The Detail sheet a beat offers through "Read the story", if it has more to say. */
function storyOf(current: Beat): DetailRef | null {
  let ref: DetailRef | undefined;
  if (current.template === 'Place') ref = { kind: current.props.record.type, id: current.props.record.id };
  else if ('detail' in current.props) ref = current.props.detail;
  return ref && hasStory(ref) ? ref : null;
}

/** A name longer than this does not go on a return plate: the plate says "Back" and never shows part of a name. */
const LONGEST_RETURN = 30;

function Foot({ current }: { current: Beat }) {
  const { state, dispatch, follow } = useStore();
  const next = nextStep(current, state.back?.beatId);
  const previous = previousStep(current);
  const at = progress(current);
  const story = storyOf(current);
  const last = next.kind === 'home';
  // "Place" is the word for a branch page only where the branch pages are places.
  const places = at.branch && beatOf(current.branchOf!).noun !== 'item';
  const nextKicker = last ? null : next.kind === 'chapter' ? t('nav.nextChapter') : next.kind === 'place' && places ? t('nav.nextPlace') : t('nav.next');
  // A page reached through a side door from another chapter: the way back is the lit plate, Next the outline.
  const sideDoor = !!state.back && beatOf(state.back.beatId).chapter !== current.chapter;
  const index = current.branchOf ? beatOf(current.branchOf) : null;
  const back = state.back
    ? { label: state.back.title.length > LONGEST_RETURN ? t('nav.back') : t('nav.backTo', { title: state.back.title }), name: state.back.title }
    : index
      ? { label: index.returnLabel ?? index.title, name: index.title }
      : null;

  return (
    <footer className="absolute inset-x-0 bottom-0 z-10 grid h-24 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-12">
      <div className="flex min-w-0 items-center gap-4">
        {back ? (
          // A return plate never truncates: a short label, wrapped to two lines if it must.
          <button
            type="button"
            aria-label={t('nav.backTo', { title: back.name })}
            className={`${sideDoor ? buttonPrimary : buttonSecondary} max-w-[400px] min-w-0 px-6! text-left leading-tight! whitespace-normal!`}
            onClick={() => dispatch({ type: 'back' })}
          >
            <ArrowLeft size={24} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 py-1.5">{back.label}</span>
          </button>
        ) : (
          previous.beatId && (
            <button type="button" className={buttonSecondary} onClick={() => dispatch({ type: 'previous' })}>
              <ArrowLeft size={24} aria-hidden="true" />
              {t('nav.previous')}
            </button>
          )
        )}
        {story && (
          <button type="button" className={`${buttonSecondary} shrink-0`} onClick={() => follow({ to: 'detail', ref: story })}>
            <BookOpen size={24} aria-hidden="true" />
            {t('action.readStory')}
          </button>
        )}
      </div>

      {/* the centre column is on the centre line of the stage whatever stands beside it */}
      <div className="flex shrink-0 items-center gap-2">
        {!at.branch && (
          <ol className="flex items-center">
            {at.siblings.map((b, i) => (
              <li key={b.id}>
                {/* a 64 px target around a small dot */}
                <button
                  type="button"
                  aria-label={t('nav.goToBeat', { title: b.title })}
                  aria-current={i === at.index ? 'step' : undefined}
                  onClick={() => dispatch({ type: 'goto', beatId: b.id })}
                  className="grid h-16 w-16 place-items-center"
                >
                  <span
                    className={`block rounded-full transition-all duration-fast ease-standard ${
                      i === at.index ? 'h-5 w-5 bg-accent outline outline-2 outline-offset-[3px] outline-highlight' : 'h-3 w-3 bg-ornament'
                    }`}
                  />
                </button>
              </li>
            ))}
          </ol>
        )}
        {at.branch && at.cards && (
          // One mark for each card of the index this page hangs from. A ring is a card told on the
          // main path: Next passes over it, and the count is seen to skip it. Read, not touched.
          <ol className="mr-2 flex items-center gap-2.5" aria-hidden="true">
            {at.cards.map((c, i) => (
              <li
                key={c.id}
                className={`block rounded-full ${
                  i === at.index
                    ? 'h-5 w-5 bg-accent outline outline-2 outline-offset-[3px] outline-highlight'
                    : c.page
                      ? 'h-3 w-3 bg-ornament'
                      : 'h-3 w-3 border-2 border-ornament'
                }`}
              />
            ))}
          </ol>
        )}
        <p className="text-body font-semibold whitespace-nowrap text-ink-muted [font-feature-settings:'lnum','tnum']">
          {places ? t('nav.placeOf', { n: at.index + 1, total: at.total }) : t('nav.beatOf', { n: at.index + 1, total: at.total })}
        </p>
      </div>

      <div className="flex min-w-0 justify-end">
        {/* On the last beat the lit things are the Name and the code; the way out is an outline. */}
        <button type="button" className={`${last || sideDoor ? buttonSecondary : buttonPrimary} max-w-[560px] min-w-0`} onClick={() => dispatch({ type: 'next' })}>
          {last ? (
            <>
              <RotateCcw size={24} className="shrink-0" aria-hidden="true" />
              <span className="py-1">{t('nav.beginAgain')}</span>
            </>
          ) : (
            <>
              <span className="flex min-w-0 flex-col items-start gap-1">
                <span className="text-[length:var(--text-label)] leading-none tracking-[0.13em] uppercase">{nextKicker}</span>
                <span className="max-w-full truncate pb-0.5 leading-tight">{next.title}</span>
              </span>
              <ArrowRight size={26} className="shrink-0" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </footer>
  );
}

/* --- stage ------------------------------------------------------------------------ */

function BeatView({ current }: { current: Beat }) {
  switch (current.template) {
    case 'Opener':
      return <OpenerBeat props={current.props} chapterId={current.chapter} />;
    case 'Statement':
      return <StatementBeat props={current.props} beatId={current.id} />;
    case 'Place':
      return <PlaceBeat props={current.props} beatId={current.id} chapterId={current.chapter} />;
    case 'Index':
      return <IndexBeat props={current.props} />;
    case 'Timeline':
      return <TimelineBeat props={current.props} />;
    case 'Counters':
      return <CountersBeat props={current.props} beatId={current.id} />;
    case 'DayDial':
      return <DayDialBeat props={current.props} beatId={current.id} />;
    case 'FestivalGarland':
      return <GarlandBeat props={current.props} />;
    case 'QRWall':
      return <QRWallBeat props={current.props} />;
    case 'Gallery':
      return <GalleryBeat props={current.props} />;
    case 'Publication':
      return <PublicationBeat props={current.props} beatId={current.id} />;
    case 'Trusts':
      return <TrustsBeat props={current.props} />;
    case 'MapStop':
      return <MapStopBeat props={current.props} beatId={current.id} />;
  }
}

const SWIPE = { distance: 120, drift: 60, fling: 0.6 };

/**
 * A horizontal swipe changes beat when it starts on the stage outside a
 * draggable thing (`data-no-swipe`). The stage follows the finger and springs
 * back below the threshold: 120 px of travel with under 60 px of drift, or a
 * fling. Every beat also has the Next plate; nothing depends on the swipe.
 */
function useSwipe(onNext: () => void, onPrevious: () => void) {
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-360, 0, 360], [0.6, 1, 0.6]);
  const start = useRef<{ x: number; y: number; time: number; scale: number; active: boolean } | null>(null);
  const swiped = useRef(false);
  const m = motionTokens();

  const settle = () => animate(x, 0, { duration: m.base, ease: m.standard });
  const handlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      swiped.current = false;
      if ((e.target as HTMLElement).closest('[data-no-swipe]')) return;
      const box = e.currentTarget.getBoundingClientRect();
      start.current = { x: e.clientX, y: e.clientY, time: e.timeStamp, scale: box.width / e.currentTarget.offsetWidth || 1, active: false };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      const s = start.current;
      if (!s || (e.pointerType === 'mouse' && e.buttons === 0)) return;
      const dx = (e.clientX - s.x) / s.scale;
      const dy = (e.clientY - s.y) / s.scale;
      if (!s.active && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) s.active = true;
      if (s.active) x.set(dx * 0.6);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
      const s = start.current;
      start.current = null;
      if (!s?.active) return;
      const dx = (e.clientX - s.x) / s.scale;
      const dy = (e.clientY - s.y) / s.scale;
      const speed = Math.abs(dx) / Math.max(1, e.timeStamp - s.time);
      swiped.current = true;
      settle();
      if (Math.abs(dy) < SWIPE.drift && (Math.abs(dx) >= SWIPE.distance || (speed > SWIPE.fling && Math.abs(dx) > 40))) {
        if (dx < 0) onNext();
        else onPrevious();
      }
    },
    onPointerCancel: () => {
      start.current = null;
      settle();
    },
    // a swipe that ends on a control must not also press it
    onClickCapture: (e: React.MouseEvent) => {
      if (swiped.current) {
        e.stopPropagation();
        e.preventDefault();
        swiped.current = false;
      }
    },
  };
  return { x, opacity, handlers };
}

function Stage({ current, children }: { current: Beat; children?: ReactNode }) {
  const { state, dispatch } = useStore();
  const m = motionTokens();
  const swipe = useSwipe(
    // The last beat has nothing after it: the stage follows the finger and springs back, and only the plate begins again.
    () => nextStep(current, state.back?.beatId).kind !== 'home' && dispatch({ type: 'next' }),
    () => dispatch({ type: 'previous' }),
  );
  const direction = state.direction;
  const opener = current.template === 'Opener';

  return (
    <main
      className={`sanctum absolute top-[84px] right-0 bottom-0 left-[348px] overflow-hidden ${
        current.template === 'Place' ? '[--lamp-x:24%] [--lamp-y:30%]' : '[--lamp-x:70%] [--lamp-y:38%]'
      }`}
    >
      <motion.div className="absolute inset-0 touch-pan-y" style={{ x: swipe.x, opacity: swipe.opacity }} {...swipe.handlers}>
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            className="absolute inset-x-0 top-0 bottom-24"
            variants={{
              // the outgoing scene dims before the incoming one is lit; at most 12 px of travel
              enter: (d: number) => ({ opacity: 0, x: 12 * d }),
              lit: { opacity: 1, x: 0, transition: { duration: opener ? m.slow : m.base, ease: m.emphasis } },
              exit: (d: number) => ({ opacity: 0, x: -12 * d, transition: { duration: m.fast, ease: m.standard } }),
            }}
            initial="enter"
            animate="lit"
            exit="exit"
          >
            <BeatView current={current} />
          </motion.div>
        </AnimatePresence>
        <Foot current={current} />
      </motion.div>
      {children}
    </main>
  );
}

export function Shell() {
  const { state } = useStore();
  const current = beatOf(state.beatId);
  const overlay = state.overlay;
  // Each term is explained once on a screen: the beat is one screen, a sheet over it another.
  glossScope(current.id);
  return (
    <div className="absolute inset-0 overflow-hidden bg-surface" data-beat={current.id} data-template={current.template}>
      <TopBar />
      <Rail current={current} />
      <Stage current={current}>
        <AnimatePresence>{overlay?.kind === 'detail' && <DetailSheet key="sheet" detail={overlay.ref} />}</AnimatePresence>
      </Stage>
      <AnimatePresence>
        {overlay?.kind === 'lightbox' && <Lightbox key="lightbox" media={overlay.media} index={overlay.index} />}
        {overlay?.kind === 'qr' && <QRLightbox key="qr" linkId={overlay.link} />}
      </AnimatePresence>
    </div>
  );
}
