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
import { Building2 } from 'lucide-react';
import { PlinthFrame } from '../../components/motifs/index.ts';
import { connect, link as linkOf, t } from '../content.ts';
import { caption as captionRecipe, label as labelRecipe, tile } from '../../theme/recipes.ts';
import { Body, Stage } from '../layout.tsx';
import { useStore } from '../store.tsx';
import { BeatHeader, EnlargeMark, Plate, Rise } from '../ui.tsx';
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
export function QRTile({ linkId, size = 180, layout = 'column', caption = true, bare = false, className = '' }: TileProps) {
  const { follow } = useStore();
  const link = linkOf(linkId);
  return (
    <button
      type="button"
      aria-label={t('action.enlargeCode', { title: link.label })}
      onClick={() => follow({ to: 'qr', link: linkId })}
      data-ui="tile"
      className={`${tile} p-tile ${layout === 'row' ? 'flex-row items-center gap-6' : 'flex-col items-stretch gap-2'} ${className}`}
    >
      <span className={layout === 'row' ? '' : 'self-center'}>
        <QRCode linkId={linkId} size={size} />
      </span>
      <span className="flex min-w-0 items-center justify-between gap-3">
        <span className="flex min-w-0 flex-col">
          {!bare && <span className={`font-display leading-tight font-[560] text-ink ${caption ? 'text-body-lg' : 'text-body whitespace-nowrap'}`}>{link.label}</span>}
          {!bare && caption && <span className={`mt-1 leading-snug ${captionRecipe}`}>{link.caption}</span>}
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
      className="flex flex-col items-start text-left transition-transform duration-fast ease-standard active:scale-[0.98]"
      style={{ width: size + 24 }}
    >
      <PlinthFrame size={54}>
        <span className="shrine relative block">
          <QRCode linkId={linkId} size={size} />
        </span>
      </PlinthFrame>
      <span className="mt-7 flex w-full items-start justify-between gap-4">
        <span className="flex min-w-0 flex-col">
          <span className="font-display text-title leading-tight font-[560] text-ink">{link.label}</span>
          <span className="mt-1 text-body-lg leading-snug text-ink">{link.caption}</span>
        </span>
        <EnlargeMark />
      </span>
      {children}
    </button>
  );
}

/** How many of the wall's three columns a group of one, two or three codes takes. */
const GROUP_SPAN = ['', 'col-span-1', 'col-span-2', 'col-span-3'];

export function QRWallBeat({ props }: { props: QRWallProps }) {
  const { follow } = useStore();
  const contact = connect.contact;
  let n = 0;
  return (
    <Stage
      header={
        <BeatHeader headline={props.headline}>
          <div className="flex items-center gap-8">
            <p className="text-body-lg text-ink">{t('label.scan')}</p>
            <Plate onPress={() => follow({ to: 'detail', ref: { kind: 'offices' } })} icon={<Building2 size={24} aria-hidden="true" />} className="shrink-0">
              {t('action.ourOffices')}
            </Plate>
          </div>
        </BeatHeader>
      }
    >
      <Body>
        <Rise className="col-span-4 row-span-6 flex min-h-0 flex-col pt-6">
          <div data-no-swipe>
            <LeadCode linkId={props.lead} size={360} />
          </div>
          {/* where to write or call: read, never touched, so cream */}
          <aside className="mt-auto border-t border-line-strong pt-3">
            <p className={`text-ink ${captionRecipe}`}>
              <span className="font-semibold">{contact.organisation}</span> · {contact.address.join(', ')}
            </p>
            <p className={`numerals text-ink ${captionRecipe}`}>{[...contact.phones, contact.email].join(' · ')}</p>
          </aside>
        </Rise>
        {/* three codes to a row: a group takes as many of the three columns as it has codes */}
        <div className="col-span-8 row-span-6 grid min-h-0 auto-rows-fr grid-cols-3 gap-gutter" data-no-swipe>
          {props.groups.map((group) => (
            <section key={group.label} className={`flex min-h-0 flex-col ${GROUP_SPAN[group.links.length] ?? 'col-span-3'}`}>
              <h2 className={`${labelRecipe} mb-2 border-b border-line-strong pb-1`}>{group.label}</h2>
              <div className="grid min-h-0 flex-1 auto-cols-fr grid-flow-col gap-gutter">
                {group.links.map((id) => (
                  <Rise key={id} index={++n} className="flex">
                    <QRTile linkId={id} size={232} caption={false} className="w-full" />
                  </Rise>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Body>
    </Stage>
  );
}
