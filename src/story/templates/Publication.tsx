/**
 * Beats 7.2 and 7.3, a publication and the code that leads to it.
 *
 * "Scan this to get that": where a publication has covers, each cover stands
 * directly above its own code (7.2, the Tamil and the English Madhuramurali);
 * where it has one code, the code sits beside the printed address it opens
 * (7.3, the store's "Online" fact). The scanning instruction is said once.
 */
import type { CSSProperties } from 'react';
import { Media, isFilled, mediaMeta } from '../../components/ui/Media.tsx';
import { caption as captionRecipe, label as labelRecipe, numeral } from '../../theme/recipes.ts';
import { Body, Stage, slotBox } from '../layout.tsx';
import { glossed, link as linkOf, publication, t } from '../content.ts';
import { useStore } from '../store.tsx';
import { BeatHeader, EnlargeMark, FactRow, Kicker, PageChip, Rise, fitBox } from '../ui.tsx';
import { QRTile } from './QRWall.tsx';
import type { PublicationProps } from '../types.ts';

/** "Monthly, from July 1995 onwards": the month and year are the figure, the whole phrase its label. */
const DATE = /\b[A-Z][a-z]+ \d{4}\b/;

/** A cover and its code share a column: three of the body's twelve. */
const COVER = slotBox(3, 6);
/** What the code under a cover takes of that column's height: the scan line, the gap, the tile. */
const CODE = 42 + 20 + 304;

/** A cover: a flat object on the maroon, touched to enlarge. A cut-out has no mat and no inner frame. */
function Cover({ id, gallery, height }: { id: string; gallery: string[]; height: number }) {
  const { follow } = useStore();
  const meta = mediaMeta(id);
  const box = fitBox(id, COVER.width, height, 0.65);
  return (
    <button
      type="button"
      disabled={!meta.filled}
      aria-label={t('action.enlargePhoto')}
      onClick={() => follow({ to: 'lightbox', media: gallery, index: Math.max(0, gallery.indexOf(id)) })}
      className="block rounded-sm shadow-3 transition-transform duration-fast ease-standard enabled:active:scale-[0.98]"
      style={{ '--w': `${box.width}px`, '--h': `${box.height}px` } as CSSProperties}
    >
      <Media id={id} displayWidth={box.width} className="block h-[var(--h)] w-[var(--w)] rounded-sm" />
    </button>
  );
}

export function PublicationBeat({ props }: { props: PublicationProps; beatId: string }) {
  const { follow } = useStore();
  const rec = publication(props.id);
  const gallery = rec.media.filter(isFilled);
  const facts = (props.facts ?? []).flatMap((i) => (rec.facts[i] ? [rec.facts[i]] : []));
  const plate = props.plate !== undefined ? rec.facts[props.plate] : undefined;
  const date = plate?.value.match(DATE)?.[0];
  const codeFact = props.codeFact !== undefined ? rec.facts[props.codeFact] : undefined;
  const covers = props.covers ?? [];

  const header = <BeatHeader headline={rec.title} />;
  const standfirst = <p className="max-w-measure text-body-lg text-ink">{rec.standfirst}</p>;

  // 7.2: each cover above its own code.
  if (covers.length > 0) {
    return (
      <Stage className="[--lamp-x:26%]" header={header}>
        <Body>
          <div className="col-span-6 row-span-6 flex min-h-0 flex-col" data-no-swipe>
            <Kicker className="mb-4">{t('label.scan')}</Kicker>
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-gutter">
              {covers.map((cover, i) => {
                const linkId = props.links[i];
                return (
                  <Rise key={cover} index={i * 3} className="flex flex-col items-center justify-end gap-5">
                    <Cover id={cover} gallery={gallery} height={COVER.height - CODE} />
                    {linkId && <QRTile linkId={linkId} size={220} caption={false} className="w-full" />}
                  </Rise>
                );
              })}
            </div>
          </div>
          <div className="col-span-6 row-span-6 flex min-w-0 flex-col">
            {standfirst}
            {plate && (
              <div className="mt-6 border-t border-line pt-5">
                {date ? (
                  <>
                    <p className={numeral.panel}>{date}</p>
                    <p className={`${labelRecipe} mt-2`}>{plate.value}</p>
                  </>
                ) : (
                  <FactRow label={plate.label} value={plate.value} />
                )}
              </div>
            )}
            {facts.length > 0 && (
              <div className="mt-5 flex flex-col gap-2.5 border-t border-line pt-5">
                {facts.map((fact) => (
                  <FactRow key={fact.label} label={fact.label} value={fact.value} />
                ))}
              </div>
            )}
            <PageChip page={rec.page} className="mt-6 self-start" />
          </div>
        </Body>
      </Stage>
    );
  }

  // 7.3: the photograph, and the code beside the address it opens.
  const hero = rec.media.find(isFilled);
  const linkId = props.links[0];
  return (
    <Stage className="[--lamp-x:24%]" header={header}>
      <Body>
        {hero && (
          <figure data-ui="photo" className="col-span-5 row-span-6">
            <button
              type="button"
              aria-label={t('action.enlargePhoto')}
              onClick={() => follow({ to: 'lightbox', media: gallery, index: Math.max(0, gallery.indexOf(hero)) })}
              className="group block w-full text-left"
            >
              {/* The picture is two photographs joined, with a burnt-out doorway in the first:
                  the frame shows the signboard half; the Lightbox shows the whole. */}
              <span className="shrine relative inline-block transition-transform duration-fast ease-standard group-active:scale-[0.98]">
                <Media id={hero} displayWidth={560} displayHeight={540} fit="cover" className="block h-135 w-140 [&_img]:![object-position:100%_50%]" />
              </span>
              <span className="mt-3 flex w-146 items-start gap-4">
                <span className={`min-w-0 flex-1 ${captionRecipe}`}>{glossed(mediaMeta(hero).caption ?? '', 1)}</span>
                <PageChip page={rec.page} />
                <EnlargeMark className="-mt-1.5" />
              </span>
            </button>
          </figure>
        )}
        <div className={`row-span-6 flex min-w-0 flex-col ${hero ? 'col-span-7' : 'col-span-12'}`}>
          {standfirst}
          {facts.length > 0 && (
            <div className="mt-5 flex flex-col gap-2.5 border-t border-line pt-5">
              {facts.map((fact) => (
                <FactRow key={fact.label} label={fact.label} value={fact.value} />
              ))}
            </div>
          )}
          {linkId && (
            <div className="mt-5 flex items-center gap-gutter border-t border-line pt-5" data-no-swipe>
              <QRTile linkId={linkId} size={240} bare className="shrink-0" />
              <div className="min-w-0">
                {codeFact && <FactRow label={codeFact.label} value={codeFact.value} />}
                <p className="mt-3 text-body-lg text-ink">{linkOf(linkId).caption}</p>
                <p className={`${labelRecipe} mt-4`}>{t('label.scan')}</p>
              </div>
            </div>
          )}
        </div>
      </Body>
    </Stage>
  );
}
