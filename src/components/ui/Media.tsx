/**
 * The only way a page shows an image: by slot id.
 *
 * A filled slot renders AVIF with a WebP fallback at the size the box needs,
 * over its blur placeholder, cropped around the slot's focal point. An
 * unfilled slot renders the theme's placeholder (an unlit niche) and names
 * what belongs there, so every layout is complete before any photograph is
 * chosen.
 */
import manifest from '../../content/assets.manifest.json';
import { Niche } from '../motifs/NichePlaceholder.tsx';

type Variant = { width: number; height: number };
type Entry = {
  subject: string;
  caption: string | null;
  credit?: string | null;
  focal: { x: number; y: number };
  status: 'placeholder' | 'draft' | 'approved';
  width?: number;
  height?: number;
  variants?: Variant[];
  blur?: string | null;
  dominant?: string | null;
};

const entries = manifest as Record<string, Entry>;
const url = (id: string, width: number, ext: string) => new URL(`media/${id}/${width}.${ext}`, document.baseURI).href;

type Props = {
  id: string;
  /** CSS width the image occupies on the 1920 px canvas, for choosing a size. */
  displayWidth?: number;
  /** Decorative images are hidden from assistive technology. */
  decorative?: boolean;
  className?: string;
};

export function Media({ id, displayWidth = 960, decorative = false, className = '' }: Props) {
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
        {/* The unlit niche of the theme, then what belongs here. The drawing
            scales with the slot and steps aside when the slot is very short. */}
        <Niche height="min(40cqh, 168px)" className="max-w-[70cqw] shrink [@container_(max-height:150px)]:hidden" />
        <span className="line-clamp-3 max-w-[84%] text-center text-body text-ink-muted [@container_(max-height:240px)]:line-clamp-2">
          {entry.subject}
        </span>
      </div>
    );
  }

  const srcset = (ext: string) => entry.variants!.map((v) => `${url(id, v.width, ext)} ${v.width}w`).join(', ');
  const largest = entry.variants[entry.variants.length - 1]!;
  const position = `${entry.focal.x * 100}% ${entry.focal.y * 100}%`;

  return (
    <picture
      className={`block overflow-hidden ${className}`}
      style={{
        backgroundColor: entry.dominant ?? undefined,
        backgroundImage: entry.blur ? `url(${entry.blur})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: position,
      }}
    >
      <source type="image/avif" srcSet={srcset('avif')} sizes={`${displayWidth}px`} />
      <source type="image/webp" srcSet={srcset('webp')} sizes={`${displayWidth}px`} />
      <img
        src={url(id, largest.width, 'webp')}
        width={entry.width}
        height={entry.height}
        alt={decorative ? '' : (entry.caption ?? entry.subject)}
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
        style={{ objectPosition: position }}
      />
    </picture>
  );
}

/** Whether a slot has a real image yet; lets a layout adapt to placeholders. */
export const isFilled = (id: string) => entries[id]?.status !== 'placeholder' && !!entries[id]?.variants?.length;

/** What a layout may know about a slot before drawing it: whether it is filled and how large the original is. */
export function mediaMeta(id: string) {
  const entry = entries[id];
  if (!entry) throw new Error(`Media slot "${id}" is not declared in content/assets.curation.yaml`);
  const filled = isFilled(id);
  return {
    filled,
    width: filled ? entry.width : undefined,
    height: filled ? entry.height : undefined,
    subject: entry.subject,
    caption: entry.caption,
    credit: entry.credit ?? null,
  };
}
export const hasMedia = (id: string) => id in entries;
