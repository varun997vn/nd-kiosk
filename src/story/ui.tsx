/**
 * Small shared pieces the templates are built from: plates, kickers, the
 * framed photograph, page chips, drag-scrolling wells. Tokens and recipes
 * only (src/theme/recipes.ts).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, Maximize2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { FlameMark, PlinthFrame } from '../components/motifs/index.ts';
import { Media, isFilled, mediaMeta } from '../components/ui/Media.tsx';
import { debug } from '../debug.ts';
import { buttonPrimary, buttonSecondary, caption as captionRecipe, enlargeMark, label as labelRecipe, sourcePill } from '../theme/recipes.ts';
import { glossed, t } from './content.ts';
import { motionTokens, stagger } from './motion.ts';
import { beatOfFeature } from './journey.ts';
import { useStore } from './store.tsx';
import type { LinkPlate, Target } from './types.ts';

/* --- plates ---------------------------------------------------------------- */

type PlateProps = {
  children: ReactNode;
  onPress: () => void;
  primary?: boolean;
  icon?: ReactNode;
  trailing?: ReactNode;
  pressed?: boolean;
  label?: string;
  className?: string;
};

/** A brass plate: filled for the one way forward, outlined for everything else. */
export function Plate({ children, onPress, primary = false, icon, trailing, pressed, label, className = '' }: PlateProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={pressed}
      aria-label={label}
      className={`${primary ? buttonPrimary : buttonSecondary} ${className}`}
    >
      {icon}
      <span className="min-w-0 truncate py-1">{children}</span>
      {trailing}
    </button>
  );
}

/** A plate that leads somewhere else in the journey. */
export function LinkPlates({ links, className = '' }: { links?: LinkPlate[]; className?: string }) {
  const { follow } = useStore();
  if (!links?.length) return null;
  return (
    <div className={`flex flex-wrap gap-4 ${className}`}>
      {links.map((link) => (
        <Plate key={link.label} onPress={() => follow(link.target)} trailing={<ChevronRight size={24} aria-hidden="true" />}>
          {link.label}
        </Plate>
      ))}
    </div>
  );
}

/** Whether a target has somewhere to go (a feature without a page still has its Detail sheet). */
export const leadsToPage = (target: Target | undefined) =>
  !!target && (target.to !== 'feature' || beatOfFeature(target.id) !== undefined);

/* --- text ------------------------------------------------------------------- */

export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`${labelRecipe} flex items-center gap-3 ${className}`}>
      <FlameMark size={22} className="shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** "Book page n": the source of a fact, for whoever checks the kiosk against the book. Shown only with `?debug=1`. */
export function PageChip({ page, className = '' }: { page: number; className?: string }) {
  if (!debug) return null;
  return <span className={`${sourcePill} shrink-0 ${className}`}>{t('label.bookPage', { n: page })}</span>;
}

/** A fact: tracked gold label over its cream value. */
export function FactRow({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <p className={labelRecipe}>{glossed(label, 1)}</p>
      <p className="text-body text-ink">{glossed(value)}</p>
    </div>
  );
}

/** The brass dot of a plain list, set on the first line of its entry. */
export function Bullet() {
  return <span aria-hidden="true" className="mt-3 h-2 w-2 shrink-0 rounded-full bg-accent" />;
}

/** A small tag that is only read: a square cream outline, no brass, so it is not mistaken for a round touchable chip. */
export function Chip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex min-h-11 items-center rounded-sm border border-line bg-surface-sunk px-4 py-1.5 text-body text-ink ${className}`}>
      {children}
    </span>
  );
}

/** A chip that leads somewhere: brass, and a full touch target. */
export function ChipButton({ children, onPress, pressed, count }: { children: ReactNode; onPress: () => void; pressed?: boolean; count?: number }) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={pressed}
      data-ui="chip"
      className="group touch-target inline-flex items-center gap-2.5 rounded-full border-2 border-line-strong bg-surface-raised px-5 text-body leading-tight font-semibold whitespace-nowrap text-accent-ink shadow-1 transition-[transform,background-color,border-color] duration-fast ease-standard active:scale-[0.98] active:border-accent active:bg-surface-tint aria-pressed:border-accent aria-pressed:bg-surface-tint aria-pressed:text-ink"
    >
      {children}
      {count !== undefined && (
        // the count of what the chip holds; filled when the chip is the selected one, so selection is not colour alone
        <span className="numerals grid h-8 min-w-8 place-items-center rounded-full border border-line-strong px-2 font-display text-caption leading-none text-ink-muted group-aria-pressed:border-highlight group-aria-pressed:bg-highlight group-aria-pressed:text-on-accent">
          {count}
        </span>
      )}
    </button>
  );
}

/** Content that is lit, not flown in: opacity with at most 12 px of travel, optionally staggered. */
export function Rise({ children, index = 0, className = '', style, ui }: { children: ReactNode; index?: number; className?: string; style?: CSSProperties; ui?: string }) {
  const m = motionTokens();
  return (
    <motion.div
      className={className}
      style={style}
      data-ui={ui}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: m.base, ease: m.emphasis, delay: stagger(index) }}
    >
      {children}
    </motion.div>
  );
}

/* --- photographs ------------------------------------------------------------ */

/** The sign that a picture or a code enlarges. The figure it belongs to is the button. */
export function EnlargeMark({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`${enlargeMark} ${className}`}>
      <Maximize2 size={20} />
    </span>
  );
}

/** Never enlarge a photograph beyond this factor of its original width. */
const MAX_UPSCALE = 1.3;

/**
 * The box a slot should be shown in: as large as the space allows, in the
 * picture's own proportion, and never upscaled beyond 1.3x. A placeholder
 * takes the fallback proportion so the layout is the same before and after.
 * This is how a layout learns that a small original cannot fill its space:
 * the box comes back smaller, and nothing is stretched behind its back.
 */
export function fitBox(id: string, maxWidth: number, maxHeight: number, fallbackAspect = 1.5, maxUpscale = MAX_UPSCALE) {
  const meta = mediaMeta(id);
  const natural = meta.filled && meta.width && meta.height ? meta.width / meta.height : fallbackAspect;
  const aspect = Math.min(2.4, Math.max(0.62, natural));
  let width = maxWidth;
  let height = width / aspect;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspect;
  }
  if (meta.filled && meta.width && width > meta.width * maxUpscale) {
    width = meta.width * maxUpscale;
    height = width / aspect;
  }
  return { width: Math.round(width), height: Math.round(height), aspect, portrait: aspect < 0.9 };
}

/**
 * The frame of a photograph: the shrine (brass rule, mat, inner hairline) for
 * a photograph; for a cut-out no mat and no inner frame, only the niche's own
 * edge and the brass plinth line it stands on. `pad` is what the frame adds
 * to the picture's width and height.
 */
export function frameOf(id: string, round = false) {
  // A picture the book cuts to a circle: one brass ring round the circle, no square frame with empty corners.
  if (round) return { className: 'relative block overflow-hidden rounded-full border-[3px] border-accent shadow-3', pad: 6 };
  return mediaMeta(id).alpha
    ? { className: 'relative block overflow-hidden rounded-sm border border-line-strong border-b-2 border-b-accent shadow-3', pad: 3 }
    : { className: 'shrine relative block', pad: 24 };
}

type HeroProps = {
  id: string;
  maxWidth: number;
  maxHeight: number;
  /** The slots the Lightbox pages through when the photograph is touched. */
  gallery?: string[];
  /** The plinth corners: only for the one framed object of a screen. */
  plinth?: boolean;
  caption?: boolean;
  page?: number;
  fallbackAspect?: number;
  /** The picture is round in the book: ringed, without the plinth's square corners. */
  round?: boolean;
  className?: string;
};

/**
 * The framed photograph of a beat: a lit shrine, touched to enlarge, caption
 * below. The photograph and its caption row are one touch target, and the
 * sign that it enlarges sits in the caption row: nothing is laid on the
 * picture. A caption is printed whole, never cut with an ellipsis.
 */
export function Hero({ id, maxWidth, maxHeight, gallery, plinth = true, caption = true, page, fallbackAspect, round = false, className = '' }: HeroProps) {
  const { follow } = useStore();
  const meta = mediaMeta(id);
  const frame = frameOf(id, round);
  const box = fitBox(id, maxWidth - frame.pad, maxHeight - frame.pad, fallbackAspect);
  const slots = (gallery?.length ? gallery : [id]).filter(isFilled);
  const picture = (
    <span className={`${frame.className} transition-transform duration-fast ease-standard group-enabled:group-active:scale-[0.99]`}>
      <Media id={id} displayWidth={box.width} displayHeight={box.height} className={`block h-[var(--h)] w-[var(--w)] ${round ? 'rounded-full' : ''}`} />
    </span>
  );
  const text = caption && meta.filled && meta.caption ? glossed(meta.caption, 1) : null;
  return (
    <figure className={`shrink-0 ${className}`} style={{ width: box.width + frame.pad }}>
      <button
        type="button"
        aria-label={t('action.enlargePhoto')}
        disabled={!meta.filled}
        onClick={() => follow({ to: 'lightbox', media: slots, index: Math.max(0, slots.indexOf(id)) })}
        className="group block w-full text-left"
      >
        <span className="block" style={{ '--w': `${box.width}px`, '--h': `${box.height}px` } as CSSProperties}>
          {plinth && !round ? <PlinthFrame size={54}>{picture}</PlinthFrame> : picture}
        </span>
        {caption && (text || page || meta.filled) && (
          <span className={`flex items-start gap-4 ${plinth ? 'mt-7' : 'mt-3'}`}>
            <span className={`min-w-0 flex-1 ${captionRecipe}`}>{text}</span>
            {page ? <PageChip page={page} /> : null}
            {meta.filled && (
              <EnlargeMark className="-mt-1.5" />
            )}
          </span>
        )}
      </button>
    </figure>
  );
}

/* --- wells that take their own drags ------------------------------------------ */

type ScrollerProps = {
  children: ReactNode;
  axis?: 'x' | 'y';
  className?: string;
  /** Called with the element so a parent can read or set its scroll position. */
  onReady?: (el: HTMLDivElement) => void;
  onScroll?: (el: HTMLDivElement) => void;
  /** Hide the position thumb when the well has its own scrubber. */
  bare?: boolean;
  /** Take the height of the content up to what the parent allows, instead of filling the parent. */
  fit?: boolean;
};

/**
 * A well that scrolls by touch (and by mouse drag on a development machine).
 * `data-no-swipe` tells the stage not to treat a drag here as a change of
 * beat. A brass thumb shows the position; nothing depends on a scroll wheel.
 */
export function Scroller({ children, axis = 'y', className = '', onReady, onScroll, bare = false, fit = false }: ScrollerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ size: number; offset: number } | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    const [view, full, at] = axis === 'y' ? [el.clientHeight, el.scrollHeight, el.scrollTop] : [el.clientWidth, el.scrollWidth, el.scrollLeft];
    setThumb(full > view + 2 ? { size: (view / full) * 100, offset: (at / full) * 100 } : null);
    onScroll?.(el);
  };
  useEffect(() => {
    if (ref.current) onReady?.(ref.current);
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative min-h-0 min-w-0 ${fit ? 'flex flex-col' : ''} ${className}`} data-no-swipe>
      <div
        ref={ref}
        onScroll={measure}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') return; // touch scrolls natively
          const el = ref.current!;
          drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || e.buttons === 0) return;
          const el = ref.current!;
          if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 6) d.moved = true;
          const scale = el.getBoundingClientRect().width / el.offsetWidth || 1;
          if (axis === 'y') el.scrollTop = d.top - (e.clientY - d.y) / scale;
          else el.scrollLeft = d.left - (e.clientX - d.x) / scale;
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.stopPropagation();
        }}
        className={`${fit ? 'min-h-0' : 'h-full'} w-full ${axis === 'y' ? 'touch-pan-y overflow-x-hidden overflow-y-auto' : 'touch-pan-x overflow-x-auto overflow-y-hidden'} overscroll-contain`}
      >
        {children}
      </div>
      {thumb && !bare && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full bg-surface-sunk ${axis === 'y' ? 'top-0 right-1 bottom-0 w-1.5' : 'right-0 bottom-1 left-0 h-1.5'}`}
        >
          <div
            className="absolute rounded-full bg-accent"
            style={axis === 'y' ? { top: `${thumb.offset}%`, height: `${thumb.size}%`, left: 0, right: 0 } : { left: `${thumb.offset}%`, width: `${thumb.size}%`, top: 0, bottom: 0 }}
          />
        </div>
      )}
    </div>
  );
}

/* --- headings of a beat -------------------------------------------------------- */

type HeaderProps = {
  kicker?: string;
  headline: string;
  subtitle?: string;
  standfirst?: string;
  count?: { value: number; label: string };
  className?: string;
  children?: ReactNode;
};

/**
 * The header band of a content page: kicker, headline, count or subtitle, on
 * one fixed height, so the title stands at the same place on every page
 * whether or not a kicker is above it. A standfirst adds one more fixed
 * block beneath, two lines at most.
 */
export function BeatHeader({ kicker, headline, subtitle, standfirst, count, className = '', children }: HeaderProps) {
  return (
    <header data-ui="header" className={`shrink-0 ${className}`}>
      <div className="flex h-band items-end justify-between gap-10">
        <div className="min-w-0">
          {kicker && <Kicker className="mb-2">{kicker}</Kicker>}
          <div className="flex flex-wrap items-baseline gap-x-6">
            <h1 className={`${headline.length > 44 ? 'text-headline' : 'text-display-lg'} text-ink`}>{headline}</h1>
            {count && (
              <p className="numerals flex items-baseline gap-3 font-display text-headline text-accent-ink">
                {count.value}
                <span className={labelRecipe}>{count.label}</span>
              </p>
            )}
            {subtitle && <p className="font-display text-title text-accent-ink">{subtitle}</p>}
          </div>
        </div>
        {children}
      </div>
      {standfirst && (
        <div className="h-lede pt-2">
          <p className="max-w-measure text-body-lg text-ink">{glossed(standfirst)}</p>
        </div>
      )}
    </header>
  );
}
