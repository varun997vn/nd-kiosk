/**
 * The theme's motion tokens for framer-motion, read from CSS so no component
 * writes a duration or a curve (docs/DESIGN.md, "Motion").
 *
 * Reduced motion is a kiosk setting, not a visitor control: the operating
 * system's "reduce motion" preference, or `?still=1` (which the screenshot
 * and audit scripts use so every sequence is captured in its final state).
 * With it set, slides become cuts and count-ups show their final values.
 */
import { useEffect, useState } from 'react';

type Curve = [number, number, number, number];

const query = new URLSearchParams(window.location.search);

export const STILL: boolean =
  query.get('still') === '1' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

function seconds(value: string): number {
  const n = parseFloat(value);
  return value.trim().endsWith('ms') ? n / 1000 : n;
}
function curve(value: string): Curve {
  const parts = value.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  if (parts.length !== 4) throw new Error(`motion: "${value}" is not a cubic-bezier`);
  return parts as Curve;
}

let cached: { fast: number; base: number; slow: number; standard: Curve; emphasis: Curve } | null = null;

/** Durations in seconds and easing curves, from the theme tokens. */
export function motionTokens() {
  if (!cached) {
    const css = getComputedStyle(document.documentElement);
    const read = (name: string) => css.getPropertyValue(name);
    cached = {
      fast: STILL ? 0 : seconds(read('--duration-fast')),
      base: STILL ? 0 : seconds(read('--duration-base')),
      slow: STILL ? 0 : seconds(read('--duration-slow')),
      standard: curve(read('--ease-standard')),
      emphasis: curve(read('--ease-emphasis')),
    };
  }
  return cached;
}

/** A list arrives one item after another: 40 ms apart, capped at 240 ms in all. */
export const stagger = (index: number, step = 0.04, cap = 0.24) => (STILL ? 0 : Math.min(index * step, cap));

/**
 * Counts from zero to `value` once. `played` is the shell's per-visit memory:
 * an entrance that has run does not run again when the visitor comes back.
 */
export function useCountUp(value: number, key: string, played: Set<string>, delay = 0): number {
  const skip = STILL || played.has(key);
  const [shown, setShown] = useState(skip ? value : 0);
  useEffect(() => {
    if (skip) {
      setShown(value);
      return;
    }
    const duration = motionTokens().slow * 1300;
    let raf = 0;
    const start = performance.now() + delay * 1000;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      // the slow settle of a flame: fast, then easing to rest
      setShown(value * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
      else played.add(key);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, key]);
  return shown;
}
