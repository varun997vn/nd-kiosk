/**
 * Inactivity (storyboard 00, section 7).
 *
 *   45 s without touch  the frame dims and "Touch to continue" appears, with
 *                       a ring that empties over the last 15 s; any touch
 *                       dismisses it and is consumed
 *   60 s                reset: overlays close, the return record and the
 *                       contrast setting clear, the map closes, per-visit
 *                       memory is forgotten, and the attract loop plays
 *
 * Scanning a code is exactly the moment nobody touches the screen. So on any
 * beat or overlay that shows a QR code the stages are 90 s and 120 s, and the
 * prompt is docked in the foot strip: nothing dims and nothing covers a code.
 * The closing beat has nothing to continue to: it returns to the attract loop
 * at the first threshold of its kind, with no prompt.
 *
 * The attract loop is the idle state and does not time out of itself. For
 * testing, `?idle=5,9` sets the two thresholds in seconds, on every screen.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { t } from './content.ts';
import { beat, nextStep } from './journey.ts';
import { motionTokens } from './motion.ts';
import { useStore } from './store.tsx';

const asked = new URLSearchParams(window.location.search).get('idle')?.split(',').map(Number) ?? [];
const STAGES = {
  standard: { prompt: 45, reset: 60 },
  /** While a code is on screen: a family taking turns with their phones. */
  scanning: { prompt: 90, reset: 120 },
};
const EVENTS = ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel'] as const;

type Prompt = { docked: boolean; seconds: number } | null;

/** The thresholds for what is on screen now, in milliseconds. */
function stagesNow(mapOpen: boolean): { prompt: number; reset: number; scanning: boolean } {
  // The map covers the frame: a code beneath it is not being scanned.
  const scanning = !mapOpen && !!document.querySelector('[data-qr]');
  const s = scanning ? STAGES.scanning : STAGES.standard;
  return { prompt: (asked[0] || s.prompt) * 1000, reset: (asked[1] || s.reset) * 1000, scanning };
}

export function IdleWatch() {
  const { state, dispatch } = useStore();
  const [prompt, setPrompt] = useState<Prompt>(null);
  const last = useRef(0);
  const active = state.mode === 'story';
  const m = motionTokens();
  // The last beat of the journey: there is nothing to continue to.
  const closing = active && nextStep(beat(state.beatId)).kind === 'home';
  const overlaid = !!state.overlay;
  const mapOpen = !!state.map;

  useEffect(() => {
    if (!active) {
      setPrompt(null);
      return;
    }
    last.current = performance.now();
    const onTouch = () => {
      // While the centred prompt is up, only a touch on the prompt itself dismisses it (and is consumed there).
      if (document.querySelector('[data-idle-prompt="centre"]')) return;
      last.current = performance.now();
      setPrompt(null);
    };
    const tick = () => {
      const idle = performance.now() - last.current;
      const stages = stagesNow(mapOpen);
      if (idle >= stages.reset || (closing && !state.overlay && idle >= stages.prompt)) {
        setPrompt(null);
        dispatch({ type: 'reset' });
      } else if (idle >= stages.prompt) {
        setPrompt((now) => now ?? { docked: stages.scanning, seconds: (stages.reset - stages.prompt) / 1000 });
      }
    };
    EVENTS.forEach((e) => window.addEventListener(e, onTouch, { passive: true }));
    const timer = window.setInterval(tick, 500);
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onTouch));
      window.clearInterval(timer);
    };
  }, [active, closing, state.overlay, mapOpen, dispatch]);

  const dismiss = () => {
    last.current = performance.now();
    setPrompt(null);
  };

  const ring = 2 * Math.PI * 150;
  return (
    <>
      {/* Docked: inside the canvas, in the foot strip (above a whole-frame overlay, at its head), touching nothing else. */}
      <AnimatePresence>
        {prompt?.docked && (
          <motion.div
            key="dock"
            className={`pointer-events-none absolute z-[45] flex justify-center ${overlaid ? 'inset-x-0 top-6' : 'right-0 bottom-3 left-[348px]'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: m.base, ease: m.standard }}
          >
            <button
              type="button"
              data-idle-prompt="dock"
              onClick={dismiss}
              className="pointer-events-auto relative flex h-[72px] w-[440px] items-center justify-center overflow-hidden rounded-md border-2 border-accent bg-surface-raised font-display text-title text-ink shadow-3"
            >
              {t('idle.prompt')}
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-accent"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: prompt.seconds, ease: 'linear' }}
              />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Centred: above the map as well, which is mounted outside the scaled canvas. */}
      {createPortal(
        <AnimatePresence>
          {prompt && !prompt.docked && (
            <motion.button
              type="button"
              data-idle-prompt="centre"
              onClick={dismiss}
              className="fixed inset-0 z-[80] grid h-full w-full cursor-default place-items-center bg-scrim/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: m.base, ease: m.standard }}
            >
              <span className="relative grid h-[340px] w-[340px] place-items-center rounded-full border border-line-strong bg-surface-raised shadow-3">
                <svg aria-hidden="true" viewBox="0 0 340 340" className="absolute inset-0 h-full w-full -rotate-90">
                  <circle cx={170} cy={170} r={150} fill="none" stroke="var(--color-line)" strokeWidth={6} />
                  <motion.circle
                    cx={170}
                    cy={170}
                    r={150}
                    fill="none"
                    stroke="var(--color-accent)"
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray={ring}
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: ring }}
                    transition={{ duration: prompt.seconds, ease: 'linear' }}
                  />
                </svg>
                <span className="max-w-[240px] text-center font-display text-headline text-ink">{t('idle.prompt')}</span>
              </span>
            </motion.button>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
