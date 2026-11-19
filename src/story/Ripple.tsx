import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { motionTokens, STILL } from './motion.ts';

type RippleMark = { id: string; x: number; y: number };

/**
 * A brass bloom at every touch point: the kiosk's only confirmation that a
 * tap registered, since there is no cursor and no hover.
 *
 * Coordinates are converted through this element's own bounding box rather
 * than used raw: KioskViewport scales the whole canvas, so viewport-space
 * clientX/Y would land in the wrong place at any scale other than 1.
 */
export function Ripple() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ripples, setRipples] = useState<RippleMark[]>([]);
  const m = motionTokens();

  useEffect(() => {
    if (STILL) return;
    const handleClick = (e: MouseEvent) => {
      const host = hostRef.current;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const scale = rect.width / host.offsetWidth || 1;
      const ripple = {
        id: `${e.timeStamp}-${e.clientX}-${e.clientY}`,
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale,
      };
      setRipples((prev) => [...prev, ripple]);
      setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== ripple.id)), 900);
    };
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  return (
    <div ref={hostRef} className="pointer-events-none absolute inset-0 z-[60] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            initial={{ scale: 0, opacity: 0.4 }}
            animate={{ scale: 5, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: m.base * 1.4, ease: m.standard }}
            className="absolute block h-10 w-10 rounded-full bg-accent"
            style={{ top: ripple.y - 20, left: ripple.x - 20 }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
