/**
 * The portrait of Sri Swamiji that every screen carries at its top-left
 * corner: the story's top bar, the attract loop, the photograph viewer, the
 * map and the passcode screen. One picture, one size, one ring, so it is found
 * in the same place wherever a visitor is.
 *
 * It is a picture, not a control: it takes no touch, and nothing is ever laid
 * over the face. The slot is named in content (`app.portrait`).
 */
import content from '../../content/content.en.json';
import { Media } from './Media.tsx';

const slot = (content.strings as Record<string, string>)['app.portrait']!;

/** Diameter of the ring on the 1920 px canvas. */
export const MARK_SIZE = 68;

/** Where the mark stands on a screen that has no top bar: the place it has in the bar (36 px in, centred in the top 84 px). */
export const MARK_CORNER = 'pointer-events-none absolute top-2 left-9';

export function SwamijiMark({ className = '' }: { className?: string }) {
  return (
    <span
      data-swamiji-mark=""
      className={`block shrink-0 rounded-full border-[3px] border-accent bg-surface-raised p-[3px] shadow-1 ${className}`}
      style={{ width: MARK_SIZE, height: MARK_SIZE }}
    >
      <Media id={slot} fit="cover" displayWidth={MARK_SIZE} displayHeight={MARK_SIZE} className="h-full w-full rounded-full" />
    </span>
  );
}
