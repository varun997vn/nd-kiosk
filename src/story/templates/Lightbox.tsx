/**
 * Overlay O2, the Lightbox: one photograph at full frame with its caption
 * and credit, paged by the arrows beneath it or a swipe; and the same frame
 * for an enlarged QR code with its caption and its address in text. Covers
 * the whole frame.
 *
 * Every control is in one row at the foot of the frame, where the foot strip
 * is on every other screen: previous, position, next and a Close plate. A
 * touch outside the picture also closes.
 *
 * Only a reviewed caption is printed. A slot's `subject` describes the
 * picture for someone who cannot see it and is never shown to a visitor.
 */
import { useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { Media, mediaMeta } from '../../components/ui/Media.tsx';
import { MARK_CORNER, SwamijiMark } from '../../components/ui/SwamijiMark.tsx';
import { buttonIcon, buttonSecondary, label as labelRecipe } from '../../theme/recipes.ts';
import { glossScope, glossed, link as linkOf, t } from '../content.ts';
import { motionTokens } from '../motion.ts';
import { useStore } from '../store.tsx';
import { fitBox, frameOf } from '../ui.tsx';
import { QRCode } from './QRWall.tsx';

function Frame({ children, label, controls }: { children: React.ReactNode; label: string; controls?: React.ReactNode }) {
  const { dispatch } = useStore();
  const m = motionTokens();
  const close = () => dispatch({ type: 'closeOverlay' });
  return (
    <motion.div
      role="dialog"
      aria-label={label}
      className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-surface pb-28"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: m.base, ease: m.emphasis }}
    >
      {/* a touch outside the picture closes */}
      <button type="button" aria-label={t('action.close')} onClick={close} className="absolute inset-0 h-full w-full cursor-default" />
      {/* the frame covers the top bar, so it carries the portrait itself, at the same corner */}
      <SwamijiMark className={`${MARK_CORNER} z-10`} />
      {children}
      {/* the way back where it is on every page and every overlay: the foot, on the left */}
      <div className="absolute right-0 bottom-3 left-rail z-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-edge">
        <button type="button" className={`${buttonSecondary} justify-self-start`} onClick={close}>
          <X size={24} aria-hidden="true" />
          {t('action.close')}
        </button>
        <div className="flex items-center gap-5">{controls}</div>
      </div>
    </motion.div>
  );
}

export function Lightbox({ media, index }: { media: string[]; index: number }) {
  const { dispatch } = useStore();
  const start = useRef<number | null>(null);
  const id = media[index] ?? media[0]!;
  const meta = mediaMeta(id);
  const frame = frameOf(id);
  // A photograph with enough pixels fills the frame; a small one stays a sharp plate.
  const large = Math.max(meta.width ?? 0, meta.height ?? 0) >= 1000;
  const box = fitBox(id, 1500 - frame.pad, 800 - frame.pad, 1.5, large ? 1.5 : 1.3);
  const page = (step: number) => dispatch({ type: 'lightboxPage', index: (index + step + media.length) % media.length });
  const many = media.length > 1;
  // The viewer is a screen of its own for the glossary: a caption explains its own terms.
  glossScope(`lightbox:${id}`);

  return (
    <Frame
      label={meta.caption ?? meta.subject}
      controls={
        many && (
          <>
            <button type="button" className={buttonIcon} aria-label={t('action.previousPhoto')} onClick={() => page(-1)}>
              <ChevronLeft size={28} aria-hidden="true" />
            </button>
            <span className={`${labelRecipe} min-w-58 text-center numerals`}>
              {t('label.photoOf', { n: index + 1, total: media.length })}
            </span>
            <button type="button" className={buttonIcon} aria-label={t('action.nextPhoto')} onClick={() => page(1)}>
              <ChevronRight size={28} aria-hidden="true" />
            </button>
          </>
        )
      }
    >
      <figure
        className="relative z-10 flex flex-col items-center"
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          const dx = start.current === null ? 0 : e.clientX - start.current;
          start.current = null;
          if (many && Math.abs(dx) > 80) page(dx < 0 ? 1 : -1);
        }}
      >
        <div className={frame.className} style={{ '--w': `${box.width}px`, '--h': `${box.height}px` } as React.CSSProperties}>
          <Media key={id} id={id} displayWidth={box.width} displayHeight={box.height} className="lamp-raise block h-[var(--h)] w-[var(--w)]" />
        </div>
        {(meta.caption || meta.credit) && (
          <figcaption className="mt-5 flex max-w-300 flex-col items-center gap-1 text-center">
            {meta.caption && <span className="text-body-lg text-ink">{glossed(meta.caption, 1)}</span>}
            {meta.credit && <span className="text-caption text-ink-muted">{meta.credit}</span>}
          </figcaption>
        )}
      </figure>
    </Frame>
  );
}

/** An address that may break only after a slash or a full stop, so it can be read off and typed. */
const breakable = (address: string) => address.replace(/([/.])(?=.)/g, '$1​');

/** An enlarged code: 640 px, its caption, and the address in text so it can be typed. */
export function QRLightbox({ linkId }: { linkId: string }) {
  const link = linkOf(linkId);
  return (
    <Frame label={link.label}>
      <div className="relative z-10 flex items-center justify-center gap-16 px-edge">
        <div className="shrine shrink-0">
          <QRCode linkId={linkId} size={640} />
        </div>
        <div className="flex w-140 flex-col gap-4">
          <p className={labelRecipe}>{t('label.scan')}</p>
          <h2 className="text-display-lg text-ink">{link.label}</h2>
          <p className="text-body-lg text-ink">{link.caption}</p>
          <p className="text-body-lg font-semibold text-accent-ink">{breakable(link.url)}</p>
        </div>
      </div>
    </Frame>
  );
}
