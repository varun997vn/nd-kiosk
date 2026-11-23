/**
 * The only way a page shows an image: by slot id.
 *
 * A filled slot renders AVIF with a WebP fallback at the size the box needs,
 * over its blur placeholder, cropped around the slot's focal point. An
 * unfilled slot renders the theme's placeholder (an unlit niche), so every
 * layout is complete before any photograph is chosen. With `?debug=1` the
 * niche also names what belongs there; a visitor never reads that note.
 *
 * A cut-out (an image with transparency) is never cropped or matted: it is
 * shown whole, standing on the foot of a lit niche.
 */
import manifest from '../../content/assets.manifest.json';
import { debug } from '../../debug.ts';
import { Niche } from '../motifs/NichePlaceholder.tsx';

type Variant = { width: number; height: number };
type Trim = { top: number; right: number; bottom: number; left: number };
type Entry = {
  subject: string;
  caption: string | null;
  credit?: string | null;
  focal: { x: number; y: number };
  /** Fractions cut from each edge wherever the image is shown (a printed title band, an empty margin). */
  trim?: Trim | null;
  status: 'placeholder' | 'draft' | 'approved';
  width?: number;
  height?: number;
  variants?: Variant[];
  /** A cut-out: the image has transparency. */
  alpha?: boolean;
  blur?: string | null;
  dominant?: string | null;
};

const entries = manifest as Record<string, Entry>;
const url = (id: string, width: number, ext: string) => new URL(`media/${id}/${width}.${ext}`, document.baseURI).href;
const NO_TRIM: Trim = { top: 0, right: 0, bottom: 0, left: 0 };
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The part of the built image that is shown, in its own pixels. */
function shown(entry: Entry) {
  const trim = entry.trim ?? NO_TRIM;
  const keepX = 1 - trim.left - trim.right;
  const keepY = 1 - trim.top - trim.bottom;
  return { trim, keepX, keepY, width: Math.round((entry.width ?? 0) * keepX), height: Math.round((entry.height ?? 0) * keepY) };
}

type Props = {
  id: string;
  /** CSS width of the box on the 1920 px canvas. */
  displayWidth?: number;
  /**
   * CSS height of the box. Give it whenever the box is not in the proportion
   * of the picture: a cover crop of a wide picture in a tall box needs a
   * derivative as wide as `height x aspect`, not as wide as the box.
   */
  displayHeight?: number;
  /** Decorative images are hidden from assistive technology. */
  decorative?: boolean;
  /** `contain` shows the whole picture inside the box. A cut-out is contained unless told otherwise. */
  fit?: 'cover' | 'contain';
  className?: string;
};

export function Media({ id, displayWidth = 960, displayHeight, decorative = false, fit, className = '' }: Props) {
  const entry = entries[id];
  if (!entry) throw new Error(`Media slot "${id}" is not declared in content/assets.curation.yaml`);

  if (entry.status === 'placeholder' || !entry.variants?.length) {
    return (
      <div
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : entry.subject}
        aria-hidden={decorative || undefined}
        data-media-placeholder={id}
        className={`niche-ground flex flex-col items-center justify-center gap-3 overflow-hidden rounded-sm [container-type:size] ${className}`}
      >
        {/* The unlit niche of the theme. What belongs here is the curator's
            note, shown only with ?debug=1. The drawing scales with the slot
            and steps aside when the slot is very short. */}
        <Niche height="min(40cqh, 168px)" className="max-w-[70cqw] shrink [@container_(max-height:150px)]:hidden" />
        {debug && (
          <span className="line-clamp-3 max-w-[84%] text-center text-body text-ink-muted [@container_(max-height:240px)]:line-clamp-2">
            {entry.subject}
          </span>
        )}
      </div>
    );
  }

  const view = shown(entry);
  const aspect = view.width / view.height;
  const contain = fit ? fit === 'contain' : !!entry.alpha;
  // The width the picture is drawn at: a cover crop fills the box in both
  // directions, so a wide picture in a tall box is drawn wider than the box.
  const drawn = contain || !displayHeight ? displayWidth : Math.max(displayWidth, displayHeight * aspect);
  // Variants are widths of the whole image; a trimmed one needs proportionally more of it.
  const sizes = `${Math.ceil(drawn / view.keepX)}px`;
  const srcset = (ext: string) => entry.variants!.map((v) => `${url(id, v.width, ext)} ${v.width}w`).join(', ');
  const largest = entry.variants[entry.variants.length - 1]!;
  const trimmed = view.keepX < 1 || view.keepY < 1;
  // The focal point, measured inside what is shown. A cut-out stands on the foot of its niche.
  const fx = clamp01((entry.focal.x - view.trim.left) / view.keepX);
  const fy = clamp01((entry.focal.y - view.trim.top) / view.keepY);
  const position = entry.alpha && contain ? '50% 100%' : `${fx * 100}% ${fy * 100}%`;
  const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

  return (
    <picture
      data-media={id}
      className={`block overflow-hidden ${entry.alpha ? 'niche-lit' : ''} ${className}`}
      style={
        entry.alpha
          ? undefined
          : {
              backgroundColor: entry.dominant ?? undefined,
              backgroundImage: entry.blur && !trimmed && !contain ? `url(${entry.blur})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: position,
            }
      }
    >
      <source type="image/avif" srcSet={srcset('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcset('webp')} sizes={sizes} />
      <img
        src={url(id, largest.width, 'webp')}
        width={entry.width}
        height={entry.height}
        alt={decorative ? '' : (entry.caption ?? entry.subject)}
        decoding="async"
        draggable={false}
        className={`h-full w-full ${contain ? 'object-contain' : 'object-cover'}`}
        style={{
          objectPosition: position,
          objectViewBox: trimmed ? `inset(${pct(view.trim.top)} ${pct(view.trim.right)} ${pct(view.trim.bottom)} ${pct(view.trim.left)})` : undefined,
        }}
      />
    </picture>
  );
}

/** Whether a slot has a real image yet; lets a layout adapt to placeholders. */
export const isFilled = (id: string) => entries[id]?.status !== 'placeholder' && !!entries[id]?.variants?.length;

/**
 * What a layout may know about a slot before drawing it: whether it is
 * filled, how large the shown part of the original is, and whether it is a
 * cut-out. `caption` is the reviewed caption. `subject` describes the picture
 * for someone who cannot see it and is never printed beside a photograph.
 */
export function mediaMeta(id: string) {
  const entry = entries[id];
  if (!entry) throw new Error(`Media slot "${id}" is not declared in content/assets.curation.yaml`);
  const filled = isFilled(id);
  const view = shown(entry);
  return {
    filled,
    width: filled ? view.width : undefined,
    height: filled ? view.height : undefined,
    alpha: filled && !!entry.alpha,
    subject: entry.subject,
    caption: entry.caption,
    credit: entry.credit ?? null,
  };
}
export const hasMedia = (id: string) => id in entries;

/**
 * How far a slot would be enlarged to cover a box: above 1 the picture is
 * stretched past its own pixels. A layout asks before it crops (`fitBox` in
 * src/story/ui.tsx answers the same question for a framed picture).
 */
export function coverScale(id: string, width: number, height: number): number {
  const meta = mediaMeta(id);
  if (!meta.filled || !meta.width || !meta.height) return 1;
  return Math.max(width / meta.width, height / meta.height);
}
