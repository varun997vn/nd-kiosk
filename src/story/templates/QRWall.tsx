/**
 * Template 10, QRWall, and the QR tile every other beat uses.
 *
 * The kiosk is offline and never opens a link: a code is the way out. Codes
 * are generated in-process from `connect.links[].url` (qrcode.react), always
 * dark modules on a cream plate with a four-module quiet zone, never tinted,
 * animated or overlaid. scripts/audit.mjs decodes every one.
 */
import { QRCodeSVG } from 'qrcode.react';
import { Building2 } from 'lucide-react';
import { connect, link as linkOf, t } from '../content.ts';
import { card, panel } from '../../theme/recipes.ts';
import { useStore } from '../store.tsx';
import { BeatHeader, Plate, Rise } from '../ui.tsx';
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

type TileProps = { linkId: string; size?: number; layout?: 'column' | 'row'; className?: string };

/** A code with its printed caption; touching it enlarges the code. */
export function QRTile({ linkId, size = 200, layout = 'column', className = '' }: TileProps) {
  const { follow } = useStore();
  const link = linkOf(linkId);
  return (
    <button
      type="button"
      aria-label={t('action.enlargeCode', { title: link.label })}
      onClick={() => follow({ to: 'qr', link: linkId })}
      className={`${card} ${layout === 'row' ? 'flex-row items-center gap-6 p-5 text-left' : 'items-center gap-3 p-5 text-center'} transition-transform duration-fast ease-standard active:scale-[0.98] ${className}`}
    >
      <QRCode linkId={linkId} size={size} />
      <span className="flex min-w-0 flex-col">
        <span className="font-display text-body-lg leading-tight font-[560] text-ink">{link.label}</span>
        <span className="mt-1 text-[length:var(--text-label)] leading-snug text-ink-muted">{link.caption}</span>
      </span>
    </button>
  );
}

export function QRWallBeat({ props }: { props: QRWallProps }) {
  const { follow } = useStore();
  const contact = connect.contact;
  // Four to a row, as on the book's page; the contact block takes the cell the codes leave free.
  return (
    <div className="flex h-full flex-col px-12 pt-6 pb-2">
      <BeatHeader kicker={t('label.scan')} headline={props.headline} />
      <div className="mt-4 grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-4" data-no-swipe>
        {props.links.map((id, i) => (
          <Rise key={id} index={i} className="flex min-h-0">
            <QRTile linkId={id} size={224} className="w-full justify-center p-3" />
          </Rise>
        ))}
        <Rise index={props.links.length} className="flex min-h-0">
          <aside className={`${panel} flex w-full flex-col justify-between gap-2 px-6 py-4`}>
            <div>
              <h2 className="text-body-lg leading-tight font-[560] text-ink">{contact.organisation}</h2>
              <p className="mt-2 text-[length:var(--text-label)] leading-snug text-ink-muted">{contact.address.join(' ')}</p>
              <p className="mt-2 text-[length:var(--text-label)] leading-snug text-ink [font-feature-settings:'lnum','tnum']">
                {contact.phones.join(' · ')}
              </p>
              <p className="text-[length:var(--text-label)] leading-snug font-semibold text-accent-ink">{contact.email}</p>
            </div>
            <Plate onPress={() => follow({ to: 'detail', ref: { kind: 'offices' } })} icon={<Building2 size={24} aria-hidden="true" />}>
              {t('action.ourOffices')}
            </Plate>
          </aside>
        </Rise>
      </div>
    </div>
  );
}
