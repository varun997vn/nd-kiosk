/**
 * Template 10, QRWall, and the QR pieces every other beat uses.
 *
 * The kiosk is offline and never opens a link: a code is the way out. Codes
 * are generated in-process from `connect.links[].url` (qrcode.react), always
 * dark modules on a cream plate with a four-module quiet zone, never tinted,
 * animated or overlaid. scripts/audit.mjs decodes every one.
 *
 * The wall has one lead (the website, the code that both tells the story and
 * takes a contribution) and the rest grouped under the opener's verbs, so a
 * visitor has one obvious thing to point a phone at.
 */
import type { ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Building2, Maximize2 } from 'lucide-react';
import { PlinthFrame } from '../../components/motifs/index.ts';
import { connect, link as linkOf, t } from '../content.ts';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { useStore } from '../store.tsx';
import { Plate, Rise } from '../ui.tsx';
import type { QRWallProps } from '../types.ts';

/** The code itself: cream plate, dark modules, quiet zone. The colours come from the plate's tokens. */
export function QRCode({ linkId, size }: { linkId: string; size: number }) {
  const link = linkOf(linkId);
  return (
    <span className="block shrink-0 rounded-sm bg-ink text-on-accent" data-qr={link.url}>
      <QRCodeSVG
        value={link.url}
        size={size}
        level="M"
        marginSize={4}
        bgColor="transparent"
        fgColor="currentColor"
        title={t('label.qrTitle', { title: link.label })}
        className="block"
      />
    </span>
  );
}

/** The mark that says a code can be enlarged. It sits beside the plate, never on the modules. */
export function EnlargeMark({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-line-strong bg-surface-sunk text-accent-ink ${className}`}
    >
      <Maximize2 size={18} />
    </span>
  );
}

const tileShell =
  'flex rounded-md border-2 border-line-strong bg-surface-raised shadow-1 transition-[transform,background-color] duration-fast ease-standard ' +
  'active:scale-[0.98] active:border-accent active:bg-surface-tint';

type TileProps = {
  linkId: string;
  size?: number;
  layout?: 'column' | 'row';
  /** Print the book's caption under the label. */
  caption?: boolean;
  /** Only the code and the enlarge mark: the words stand beside the tile. */
  bare?: boolean;
  className?: string;
};

/** A code with its printed name; the whole tile is the touch target and enlarges the code. */
export function QRTile({ linkId, size = 240, layout = 'column', caption = true, bare = false, className = '' }: TileProps) {
  const { follow } = useStore();
  const link = linkOf(linkId);
  return (
    <button
      type="button"
      aria-label={t('action.enlargeCode', { title: link.label })}
      onClick={() => follow({ to: 'qr', link: linkId })}
      className={`${tileShell} ${layout === 'row' ? 'flex-row items-center gap-6 p-4 text-left' : 'flex-col items-stretch gap-1.5 p-2.5 text-left'} ${className}`}
    >
      <span className={layout === 'row' ? '' : 'self-center'}>
        <QRCode linkId={linkId} size={size} />
      </span>
      <span className="flex min-w-0 items-center justify-between gap-3">
        <span className="flex min-w-0 flex-col">
          {!bare && <span className={`font-display leading-tight font-[560] text-ink ${caption ? 'text-body-lg' : 'text-body whitespace-nowrap'}`}>{link.label}</span>}
          {!bare && caption && <span className="mt-1 text-[length:var(--text-label)] leading-snug text-ink-muted">{link.caption}</span>}
        </span>
        <EnlargeMark />
      </span>
    </button>
  );
}

/**
 * The one framed code of a screen: the plinth, the code large, its printed
 * caption beneath. Touching it enlarges it.
 */
export function LeadCode({ linkId, size = 360, children }: { linkId: string; size?: number; children?: ReactNode }) {
  const { follow } = useStore();
  const link = linkOf(linkId);
  return (
    <button
      type="button"
      aria-label={t('action.enlargeCode', { title: link.label })}
      onClick={() => follow({ to: 'qr', link: linkId })}
      className="flex flex-col items-start text-left transition-transform duration-fast ease-standard active:scale-[0.99]"
      style={{ width: size + 24 }}
    >
      <PlinthFrame size={48}>
        <span className="block rounded-sm border-2 border-line-strong bg-surface-raised p-2.5 shadow-3">
          <QRCode linkId={linkId} size={size} />
        </span>
      </PlinthFrame>
      <span className="mt-7 flex w-full items-start justify-between gap-4">
        <span className="flex min-w-0 flex-col">
          <span className="font-display text-title leading-tight font-[560] text-ink">{link.label}</span>
          <span className="mt-1 text-body-lg leading-snug text-ink">{link.caption}</span>
        </span>
        <EnlargeMark className="mt-1" />
      </span>
      {children}
    </button>
  );
}

export function QRWallBeat({ props }: { props: QRWallProps }) {
  const { follow } = useStore();
  const contact = connect.contact;
  let n = 0;
  return (
    <div className="flex h-full flex-col px-12 pt-5 pb-1">
      <header className="flex flex-wrap items-baseline gap-x-8">
        <h1 className="text-headline text-ink">{props.headline}</h1>
        <p className="text-body-lg text-ink">{t('label.scan')}</p>
      </header>

      <div className="mt-3 flex min-h-0 flex-1 items-start gap-12" data-no-swipe>
        <Rise className="shrink-0 pt-9 pl-5">
          <LeadCode linkId={props.lead} size={360} />
        </Rise>
        <div className="flex min-w-0 flex-1 flex-wrap content-start gap-x-6 gap-y-3">
          {props.groups.map((group) => (
            <section key={group.label} className="flex flex-col">
              <h2 className={`${labelRecipe} mb-1.5 border-b border-line-strong pb-1`}>{group.label}</h2>
              <div className="flex gap-4">
                {group.links.map((id) => (
                  <Rise key={id} index={++n}>
                    <QRTile linkId={id} size={240} caption={false} className="w-[290px]" />
                  </Rise>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* where to write or call: read, never touched, so cream */}
      <aside className="mt-2 flex shrink-0 items-center gap-8 border-t border-line-strong pt-2">
        <div className="min-w-0 flex-1">
          <p className="text-body leading-snug text-ink">
            <span className="font-semibold">{contact.organisation}</span> · {contact.address.join(', ')}
          </p>
          <p className="text-body leading-snug text-ink [font-feature-settings:'lnum','tnum']">{[...contact.phones, contact.email].join(' · ')}</p>
        </div>
        <Plate onPress={() => follow({ to: 'detail', ref: { kind: 'offices' } })} icon={<Building2 size={24} aria-hidden="true" />} className="shrink-0">
          {t('action.ourOffices')}
        </Plate>
      </aside>
    </div>
  );
}
