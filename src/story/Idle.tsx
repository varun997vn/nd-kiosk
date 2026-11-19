/**
 * Inactivity (storyboard 00, section 7), ported from the old
 * InactivityManager, which keeps ownership of the clock:
 *
 *   45 s without touch  the frame dims and "Touch to continue" appears, with
 *                       a ring that empties over the last 15 s; any touch
 *                       dismisses it and is consumed
 *   60 s                reset: overlays close, the return record and the
 *                       contrast setting clear, the map closes, per-visit
 *                       memory is forgotten, and the attract loop plays
 *
 * The attract loop is the idle state and does not time out of itself. For
 * testing, `?idle=5,9` sets the two thresholds in seconds.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { t } from './content.ts';
import { motionTokens } from './motion.ts';
import { useStore } from './store.tsx';

const asked = new URLSearchParams(window.location.search).get('idle')?.split(',').map(Number) ?? [];
const PROMPT_AFTER = (asked[0] || 45) * 1000;
const RESET_AFTER = (asked[1] || 60) * 1000;
const EVENTS = ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel'] as const;

export function IdleWatch() {
  const { state, dispatch } = useStore();
  const [prompting, setPrompting] = useState(false);
  const timers = useRef<{ prompt?: number; reset?: number }>({});
  const active = state.mode === 'story';
  const m = motionTokens();

  useEffect(() => {
    const clear = () => {
      window.clearTimeout(timers.current.prompt);
      window.clearTimeout(timers.current.reset);
    };
    if (!active) {
      clear();
      setPrompting(false);
      return;
    }
    const arm = () => {
      clear();
      timers.current.prompt = window.setTimeout(() => setPrompting(true), PROMPT_AFTER);
      timers.current.reset = window.setTimeout(() => {
        setPrompting(false);
        dispatch({ type: 'reset' });
      }, RESET_AFTER);
    };
    const onTouch = () => {
      // While the prompt is up, only a touch on the prompt itself dismisses it.
      if (!document.querySelector('[data-idle-prompt]')) arm();
    };
    EVENTS.forEach((e) => window.addEventListener(e, onTouch, { passive: true }));
    arm();
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onTouch));
      clear();
    };
  }, [active, dispatch]);

  const dismiss = () => {
    setPrompting(false);
    // re-arm by letting the next real touch do it; start the clock again now
    window.clearTimeout(timers.current.prompt);
    window.clearTimeout(timers.current.reset);
    timers.current.prompt = window.setTimeout(() => setPrompting(true), PROMPT_AFTER);
    timers.current.reset = window.setTimeout(() => {
      setPrompting(false);
      dispatch({ type: 'reset' });
    }, RESET_AFTER);
  };

  const ring = 2 * Math.PI * 150;
  // Above the map as well, which is mounted outside the scaled canvas.
  return createPortal(
    <AnimatePresence>
      {prompting && (
        <motion.button
          type="button"
          data-idle-prompt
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
                transition={{ duration: (RESET_AFTER - PROMPT_AFTER) / 1000, ease: 'linear' }}
              />
            </svg>
            <span className="max-w-[240px] text-center font-display text-headline text-ink">{t('idle.prompt')}</span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>,
    document.body,
  );
}
