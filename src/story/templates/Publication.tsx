/**
 * Beats 7.2 and 7.3, a publication and the code that leads to it.
 *
 * "Scan this to get that": where a publication has covers, each cover stands
 * directly above its own code (7.2, the Tamil and the English Madhuramurali);
 * where it has one code, the code sits beside the printed address it opens
 * (7.3, the store's "Online" fact). The scanning instruction is said once.
 */
import type { CSSProperties } from 'react';
import { Maximize2 } from 'lucide-react';
import { Media, isFilled, mediaMeta } from '../../components/ui/Media.tsx';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { glossed, link as linkOf, publication, t } from '../content.ts';
import { useStore } from '../store.tsx';
import { FactRow, Kicker, PageChip, Rise, fitBox } from '../ui.tsx';
import { QRTile } from './QRWall.tsx';
import type { PublicationProps } from '../types.ts';

/** "Monthly, from July 1995 onwards": the month and year are the figure, the whole phrase its label. */
const DATE = /\b[A-Z][a-z]+ \d{4}\b/;

/** A cover: a flat object on the maroon, touched to enlarge. A cut-out has no mat and no inner frame. */
function Cover({ id, gallery, height }: { id: string; gallery: string[]; height: number }) {
  const { follow } = useStore();
  const meta = mediaMeta(id);
  const box = fitBox(id, 320, height, 0.65);
  return (
    <button
      type="button"
      disabled={!meta.filled}
      aria-label={t('action.enlargePhoto')}
      onClick={() => follow({ to: 'lightbox', media: gallery, index: Math.max(0, gallery.indexOf(id)) })}
      className="block rounded-sm shadow-3 transition-transform duration-fast ease-standard enabled:active:scale-[0.99]"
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

  const title = (
    <>
      <h1 className="text-display-lg text-ink">{rec.title}</h1>
      <p className="mt-3 max-w-[640px] text-body-lg text-ink">{rec.standfirst}</p>
    </>
  );

  // 7.2: each cover above its own code.
  if (covers.length > 0) {
    return (
      <div className="flex h-full items-center gap-14 px-14 py-6 [--lamp-x:26%]">
        <div className="flex shrink-0 flex-col" data-no-swipe>
          <Kicker className="mb-4">{t('label.scan')}</Kicker>
          <div className="flex items-end gap-10">
            {covers.map((cover, i) => {
              const linkId = props.links[i];
              return (
                <Rise key={cover} index={i * 3} className="flex w-[330px] flex-col items-center gap-5">
                  <Cover id={cover} gallery={gallery} height={420} />
                  {linkId && <QRTile linkId={linkId} size={240} caption={false} className="w-full" />}
                </Rise>
              );
            })}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          {title}
          {plate && (
            <div className="mt-7 border-t border-line pt-5">
              {date ? (
                <>
                  <p className="font-display text-display-lg text-accent-ink [font-feature-settings:'lnum','tnum']">{date}</p>
                  <p className={`${labelRecipe} mt-1`}>{plate.value}</p>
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
      </div>
    );
  }

  // 7.3: the photograph, and the code beside the address it opens.
  const hero = rec.media.find(isFilled);
  const linkId = props.links[0];
  return (
    <div className="flex h-full items-center gap-14 px-14 py-8 [--lamp-x:24%]">
      {hero && (
        <figure className="shrink-0">
          <button
            type="button"
            aria-label={t('action.enlargePhoto')}
            onClick={() => follow({ to: 'lightbox', media: gallery, index: Math.max(0, gallery.indexOf(hero)) })}
            className="shrine block transition-transform duration-fast ease-standard active:scale-[0.99]"
          >
            {/* The picture is two photographs joined, with a burnt-out doorway in the first:
                the frame shows the signboard half; the Lightbox shows the whole. */}
            <Media id={hero} displayWidth={560} displayHeight={540} fit="cover" className="block h-[540px] w-[560px] [&_img]:![object-position:100%_50%]" />
          </button>
          <figcaption className="mt-4 flex items-start justify-between gap-4">
            <span className="text-[length:var(--text-label)] leading-[var(--text-label--line-height)] text-ink-muted">{glossed(mediaMeta(hero).caption ?? '', 1)}</span>
            <span className="flex shrink-0 items-center gap-3">
              <PageChip page={rec.page} />
              <Maximize2 size={22} className="text-accent-ink" aria-hidden="true" />
            </span>
          </figcaption>
        </figure>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {title}
        {facts.length > 0 && (
          <div className="mt-5 flex flex-col gap-2.5 border-t border-line pt-5">
            {facts.map((fact) => (
              <FactRow key={fact.label} label={fact.label} value={fact.value} />
            ))}
          </div>
        )}
        {linkId && (
          <div className="mt-5 flex items-center gap-7 border-t border-line pt-5" data-no-swipe>
            <QRTile linkId={linkId} size={280} bare className="shrink-0" />
            <div className="min-w-0">
              {codeFact && <FactRow label={codeFact.label} value={codeFact.value} />}
              <p className="mt-3 text-body-lg text-ink">{linkOf(linkId).caption}</p>
              <p className={`${labelRecipe} mt-4`}>{t('label.scan')}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
