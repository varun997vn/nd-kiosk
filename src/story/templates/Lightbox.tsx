/**
 * Overlay O2, the Lightbox: one photograph at full frame with its caption
 * and credit, paged by arrows or a swipe; and the same frame for an enlarged
 * QR code with its caption and its address in text. Covers the whole frame.
 *
 * A photograph is never enlarged beyond 1.3x its original width, so a small
 * picture stays a sharp plate in the middle rather than a soft full bleed.
 */
import { useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { Media, mediaMeta } from '../../components/ui/Media.tsx';
import { buttonIcon, label as labelRecipe } from '../../theme/recipes.ts';
import { link as linkOf, t } from '../content.ts';
import { motionTokens } from '../motion.ts';
import { useStore } from '../store.tsx';
import { fitBox } from '../ui.tsx';
import { QRCode } from './QRWall.tsx';

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  const { dispatch } = useStore();
  const m = motionTokens();
  const close = () => dispatch({ type: 'closeOverlay' });
  return (
    <motion.div
      role="dialog"
      aria-label={label}
      className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-surface"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: m.base, ease: m.emphasis }}
    >
      {/* a touch outside the picture closes */}
      <button type="button" aria-label={t('action.close')} onClick={close} className="absolute inset-0 h-full w-full cursor-default" />
      {children}
      <button type="button" className={`${buttonIcon} absolute top-8 right-10 h-[72px] w-[72px]`} aria-label={t('action.close')} onClick={close}>
        <X size={30} aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function Lightbox({ media, index }: { media: string[]; index: number }) {
  const { dispatch } = useStore();
  const start = useRef<number | null>(null);
  const id = media[index] ?? media[0]!;
  const meta = mediaMeta(id);
  const box = fitBox(id, 1560, 800);
  const page = (step: number) => dispatch({ type: 'lightboxPage', index: (index + step + media.length) % media.length });
  const many = media.length > 1;

  return (
    <Frame label={meta.caption ?? meta.subject}>
      <figure
        className="relative z-10 flex flex-col items-center"
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          const dx = start.current === null ? 0 : e.clientX - start.current;
          start.current = null;
          if (many && Math.abs(dx) > 80) page(dx < 0 ? 1 : -1);
        }}
      >
        <div className="shrine" style={{ '--w': `${box.width}px`, '--h': `${box.height}px` } as React.CSSProperties}>
          <Media key={id} id={id} displayWidth={box.width} className="lamp-raise block h-[var(--h)] w-[var(--w)]" />
        </div>
        <figcaption className="mt-6 flex max-w-[1200px] flex-col items-center gap-1 text-center">
          <span className="text-body-lg text-ink">{meta.caption ?? meta.subject}</span>
          {meta.credit && <span className="text-[length:var(--text-label)] text-ink-muted">{meta.credit}</span>}
          {many && <span className={labelRecipe}>{t('label.photoOf', { n: index + 1, total: media.length })}</span>}
        </figcaption>
      </figure>
      {many && (
        <>
          <button type="button" className={`${buttonIcon} absolute top-1/2 left-10 z-10 h-[76px] w-[76px] -translate-y-1/2`} aria-label={t('action.previousPhoto')} onClick={() => page(-1)}>
            <ChevronLeft size={34} aria-hidden="true" />
          </button>
          <button type="button" className={`${buttonIcon} absolute top-1/2 right-10 z-10 h-[76px] w-[76px] -translate-y-1/2`} aria-label={t('action.nextPhoto')} onClick={() => page(1)}>
            <ChevronRight size={34} aria-hidden="true" />
          </button>
        </>
      )}
    </Frame>
  );
}

/** An enlarged code: 640 px, its caption, and the address in text so it can be typed. */
export function QRLightbox({ linkId }: { linkId: string }) {
  const link = linkOf(linkId);
  return (
    <Frame label={link.label}>
      <div className="relative z-10 flex items-center gap-16">
        <div className="shrine">
          <QRCode linkId={linkId} size={640} />
        </div>
        <div className="flex max-w-[520px] flex-col gap-4">
          <p className={labelRecipe}>{t('label.scan')}</p>
          <h2 className="text-display-lg text-ink">{link.label}</h2>
          <p className="text-body-lg text-ink">{link.caption}</p>
          <p className="text-body-lg font-semibold break-all text-accent-ink">{link.url}</p>
        </div>
      </div>
    </Frame>
  );
}
