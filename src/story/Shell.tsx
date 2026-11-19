/**
 * The frame of the journey (docs/storyboards/00-journey.md, section 1):
 *
 *   top bar      0,0    1920 x 84   title, crumb, Home / Map / Contrast
 *   chapter rail 0,84    348 x 996  seven rows, one touch to any chapter
 *   stage        348,84 1572 x 996  the current beat
 *   foot strip   bottom 96 px of the stage: Previous, progress, Next
 *
 * Brass means touchable, cream means read, the kumkum flame means selected.
 */
import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Contrast, Globe2, Home, RotateCcw } from 'lucide-react';
import { FlameMark, MantraWeave } from '../components/motifs/index.ts';
import { buttonPrimary, buttonSecondary, label as labelRecipe } from '../theme/recipes.ts';
import { chapter, chapters, t } from './content.ts';
import { hasStory } from './detail.ts';
import { beat as beatOf, nextStep, previousStep, progress } from './journey.ts';
import { motionTokens } from './motion.ts';
import { useStore } from './store.tsx';
import { CountersBeat } from './templates/Counters.tsx';
import { DayDialBeat } from './templates/DayDial.tsx';
import { DetailSheet } from './templates/DetailSheet.tsx';
import { GarlandBeat } from './templates/FestivalGarland.tsx';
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

function TopBar({ current }: { current: Beat }) {
  const { state, dispatch } = useStore();
  const c = chapter(current.chapter);
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-[84px] items-center gap-7 border-b border-line-strong bg-surface-sunk pr-12 pl-9">
      <p className="flex items-center gap-3.5 font-display text-title font-[560] text-ink">
        <FlameMark size={26} />
        {t('app.title')}
      </p>
      <p className="border-l border-line-strong pl-7 text-body text-ink-muted">
        {t('nav.chapter', { n: c.order })} · {c.title}
      </p>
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
          {t('nav.contrast')}
        </button>
      </nav>
    </header>
  );
}

/* --- chapter rail --------------------------------------------------------------- */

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
                className={`relative flex min-h-24 w-full items-start gap-5 py-5 pr-5 pl-8 text-left transition-colors duration-fast ease-standard active:bg-surface-tint ${
                  here ? 'bg-surface-tint' : ''
                }`}
              >
                {/* selection is never colour alone: the lit row also carries a brass bar */}
                {here && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[5px] bg-accent" />}
                <span
                  className={`w-9 shrink-0 font-display leading-[1.05] [font-feature-settings:'lnum'] ${here ? 'text-headline text-accent-ink' : 'text-title text-accent-ink'}`}
                >
                  {c.order}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block ${here ? 'font-display text-title leading-tight font-[560] text-ink' : 'pt-1 text-body leading-tight font-semibold text-ink'}`}>
                    {c.title}
                  </span>
                  {here && <span className="mt-2 block text-[length:var(--text-label)] leading-snug text-ink-muted">{c.standfirst}</span>}
                </span>
                {/* a lit flame for a chapter already opened, an unlit wick otherwise */}
                <span className="grid h-8 w-6 shrink-0 place-items-center" aria-hidden="true">
                  {seen ? <FlameMark size={22} /> : <span className="h-3 w-[3px] rounded-full bg-ink-faint" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* the woven Name only in the empty foot of the rail, never behind a row */}
      <div className="relative isolate min-h-0 flex-1 border-t border-line">
        <MantraWeave fade="to-top" strength={0.09} />
      </div>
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

function Foot({ current }: { current: Beat }) {
  const { state, dispatch, follow } = useStore();
  const next = nextStep(current);
  const previous = previousStep(current);
  const at = progress(current);
  const story = storyOf(current);
  const nextKicker =
    next.kind === 'home' ? null : next.kind === 'chapter' ? t('nav.nextChapter') : next.kind === 'place' ? t('nav.nextPlace') : t('nav.next');

  return (
    <footer className="absolute inset-x-0 bottom-0 z-10 flex h-24 items-center gap-4 px-12">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {state.back ? (
          <button type="button" className={`${buttonSecondary} max-w-[400px] min-w-0`} onClick={() => dispatch({ type: 'back' })}>
            <ArrowLeft size={24} className="shrink-0" aria-hidden="true" />
            <span className="truncate py-1">{t('nav.backTo', { title: state.back.title })}</span>
          </button>
        ) : current.branchOf ? (
          <button
            type="button"
            aria-label={t('nav.backTo', { title: beatOf(current.branchOf).title })}
            className={`${buttonSecondary} max-w-[480px] min-w-0`}
            onClick={() => dispatch({ type: 'back' })}
          >
            <ArrowLeft size={24} className="shrink-0" aria-hidden="true" />
            <span className="truncate py-1">{beatOf(current.branchOf).title}</span>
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
          <button type="button" className={buttonSecondary} onClick={() => follow({ to: 'detail', ref: story })}>
            <BookOpen size={24} aria-hidden="true" />
            {t('action.readStory')}
          </button>
        )}
      </div>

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
        <p className="text-body font-semibold whitespace-nowrap text-ink-muted [font-feature-settings:'lnum','tnum']">
          {at.branch ? t('nav.placeOf', { n: at.index + 1, total: at.total }) : t('nav.beatOf', { n: at.index + 1, total: at.total })}
        </p>
      </div>

      <div className="flex min-w-0 flex-1 justify-end">
        <button type="button" className={`${buttonPrimary} max-w-[560px] min-w-0`} onClick={() => dispatch({ type: 'next' })}>
          {next.kind === 'home' ? (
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
    () => dispatch({ type: 'next' }),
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
  return (
    <div className="absolute inset-0 overflow-hidden bg-surface" data-beat={current.id} data-template={current.template}>
      <TopBar current={current} />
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
