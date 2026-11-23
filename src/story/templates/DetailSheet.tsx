/**
 * Overlay O1, the Detail sheet: rises from the foot of the stage, as tall as
 * its content needs (between 45 % and 80 % of the stage), and holds the rest
 * of one record. Closes with the Close plate at its foot, the close button
 * in its header, a touch on the dimmed stage, or a downward drag on its
 * header: the sheet follows the finger and the release is heard wherever it
 * happens, because the pointer is captured on the press.
 */
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronRight, MapPin, X } from 'lucide-react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { FlameMark, LampRule } from '../../components/motifs/index.ts';
import { Media, isFilled } from '../../components/ui/Media.tsx';
import { buttonIcon, buttonSecondary, label as labelRecipe } from '../../theme/recipes.ts';
import { formatDate, glossScope, glossed, t } from '../content.ts';
import { sheetModel } from '../detail.ts';
import { motionTokens } from '../motion.ts';
import { useStore } from '../store.tsx';
import { Chip, FactRow, Kicker, PageChip, Plate, Scroller } from '../ui.tsx';
import { Counters } from './Counters.tsx';
import type { DetailRef } from '../types.ts';

function Heading({ children }: { children: string }) {
  return (
    <h3 className="mb-2 flex items-center gap-3 text-title text-ink">
      <FlameMark size={22} className="shrink-0" />
      {children}
    </h3>
  );
}

export function DetailSheet({ detail }: { detail: DetailRef }) {
  const { dispatch, follow } = useStore();
  const m = motionTokens();
  const model = sheetModel(detail);
  glossScope(`sheet:${model.title}`);
  const close = () => dispatch({ type: 'closeOverlay' });
  const drag = useRef<{ y: number; time: number; scale: number } | null>(null);
  const pull = useMotionValue(0);
  const openAt = useRef<HTMLElement | null>(null);
  const filled = model.media.filter(isFilled);
  const aside = model.facts.length + model.timings.length + model.festivals.length + model.events.length + model.tags.length > 0 || !!model.note;

  useEffect(() => {
    openAt.current?.scrollIntoView({ block: 'start' });
  }, []);

  // The header is the handle. The canvas is scaled to the panel, so finger travel is divided by that scale.
  const travel = (e: ReactPointerEvent<HTMLElement>) => (drag.current ? Math.max(0, (e.clientY - drag.current.y) / drag.current.scale) : 0);
  const handle = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const box = e.currentTarget.getBoundingClientRect();
      drag.current = { y: e.clientY, time: e.timeStamp, scale: box.width / e.currentTarget.offsetWidth || 1 };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (drag.current) pull.set(travel(e));
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      if (!drag.current) return;
      const dy = travel(e);
      const fling = dy / Math.max(1, e.timeStamp - drag.current.time) > 0.6 && dy > 30;
      drag.current = null;
      if (dy > 80 || fling) close();
      else animate(pull, 0, { duration: m.fast, ease: m.standard });
    },
    onPointerCancel: () => {
      drag.current = null;
      animate(pull, 0, { duration: m.fast, ease: m.standard });
    },
  };
  // A list of rows carries its page chips on the rows themselves.
  const pages = model.rows.length > 0 ? [] : model.pages;

  return (
    <div className="absolute inset-0 z-30" data-no-swipe>
      <motion.button
        type="button"
        aria-label={t('action.close')}
        onClick={close}
        className="absolute inset-0 h-full w-full cursor-default bg-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.75 }}
        exit={{ opacity: 0 }}
        transition={{ duration: m.base, ease: m.standard }}
      />
      <motion.section
        role="dialog"
        aria-label={model.title}
        className="absolute inset-x-0 bottom-0 flex max-h-[80%] min-h-[45%] flex-col"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: m.base, ease: m.emphasis }}
      >
       <motion.div
        style={{ y: pull }}
        className="flex min-h-0 flex-1 flex-col rounded-t-lg border border-line border-t-2 border-t-line-strong bg-surface-raised shadow-3"
       >
        <header className="relative flex shrink-0 touch-none items-start justify-between gap-8 border-b border-line px-12 pt-8 pb-5" {...handle}>
          {/* the grab handle: the header can be drawn down to close */}
          <span aria-hidden="true" className="absolute top-2.5 left-1/2 h-1.5 w-16 -translate-x-1/2 rounded-full bg-accent" />
          <div className="min-w-0">
            {model.kicker && <Kicker className="mb-1">{model.kicker}</Kicker>}
            <h2 className="text-headline text-ink">{model.title}</h2>
            {model.subtitle && <p className="font-display text-title text-accent-ink">{model.subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-4">
            {model.mapCentreId && (
              <Plate onPress={() => dispatch({ type: 'openMap', centreId: model.mapCentreId })} icon={<MapPin size={24} aria-hidden="true" />}>
                {t('action.seeOnMap')}
              </Plate>
            )}
            <button type="button" className={`${buttonIcon} h-[72px] w-[72px]`} aria-label={t('action.close')} onClick={close}>
              <X size={30} aria-hidden="true" />
            </button>
          </div>
        </header>

        <Scroller fit className="min-h-0 flex-1">
          <div className="flex gap-14 px-12 pt-7 pb-10">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {model.paragraphs.length > 0 && (
                <div className="flex max-w-[900px] flex-col gap-4">
                  {model.paragraphs.map((p, i) => (
                    <p key={i} className={i === 0 ? 'text-body-lg text-ink' : 'text-body text-ink'}>
                      {glossed(p)}
                    </p>
                  ))}
                </div>
              )}

              {model.rows.length > 0 && (
                <ul className="flex flex-col">
                  {model.rows.map((row) => (
                    <li key={row.label} className="border-b border-line">
                      <button
                        type="button"
                        disabled={!row.target}
                        onClick={() => row.target && follow(row.target)}
                        className="flex min-h-[88px] w-full items-center gap-6 py-3 text-left transition-colors duration-fast ease-standard enabled:active:bg-surface-tint"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-title text-accent-ink">{row.label}</span>
                          <span className="block text-body text-ink">{glossed(row.value)}</span>
                        </span>
                        {row.page ? <PageChip page={row.page} /> : null}
                        {row.target && <ChevronRight size={30} className="shrink-0 text-accent-ink" aria-hidden="true" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {model.figures.length > 0 && <Counters figures={model.figures} size="panel" playKey={`sheet:${model.title}`} />}

              {model.sections.map((section, i) => (
                <section key={section.heading + i} ref={i === model.openAt ? (el) => void (openAt.current = el) : undefined} className="max-w-[900px] scroll-mt-4">
                  {section.heading && <Heading>{section.heading}</Heading>}
                  {section.body.map((p) => (
                    <p key={p} className="mb-2 text-body text-ink">
                      {glossed(p)}
                    </p>
                  ))}
                  {section.items.length > 0 && (
                    <ul className="flex flex-col gap-1.5">
                      {section.items.map((item) => (
                        <li key={item} className="flex gap-3 text-body text-ink">
                          <span aria-hidden="true" className="mt-[13px] h-2 w-2 shrink-0 rounded-full bg-accent" />
                          {glossed(item, 1)}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              {filled.length > 0 && (
                <div className="flex flex-wrap gap-4 pt-2">
                  {filled.map((id, index) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={t('action.enlargePhoto')}
                      onClick={() => follow({ to: 'lightbox', media: filled, index })}
                      className="rounded-sm border border-line-strong p-1.5 shadow-1 transition-transform duration-fast ease-standard active:scale-[0.98]"
                    >
                      <Media id={id} displayWidth={210} className="h-[132px] w-[198px] rounded-sm" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {aside && (
              <aside className="flex w-[470px] shrink-0 flex-col gap-5 border-l border-line pl-10">
                {model.note && <p className="text-body text-ink-muted">{glossed(model.note)}</p>}
                {model.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {model.tags.map((tag) => (
                      <Chip key={tag}>{tag}</Chip>
                    ))}
                  </div>
                )}
                {model.facts.map((fact) => (
                  <FactRow key={fact.label} label={fact.label} value={fact.value} />
                ))}
                {model.timings.length > 0 && (
                  <div>
                    <LampRule align="start" className="mb-3" />
                    <p className={labelRecipe}>{t('label.timings')}</p>
                    {model.timings.map((timing) => (
                      <p key={timing.label + timing.hours} className="text-body text-ink">
                        <span className="font-semibold">{glossed(timing.label)}</span> <span className="text-accent-ink">{timing.hours}</span>
                      </p>
                    ))}
                  </div>
                )}
                {model.events.length > 0 && (
                  <div>
                    <p className={labelRecipe}>{t('label.dates')}</p>
                    {model.events.map((event) => (
                      <p key={event.date + event.title} className="mb-1 text-body text-ink">
                        <span className="font-semibold text-accent-ink [font-feature-settings:'lnum','tnum']">{formatDate(event.date)}</span> {glossed(event.title, 1)}
                      </p>
                    ))}
                  </div>
                )}
                {model.festivals.length > 0 && (
                  <div>
                    <p className={labelRecipe}>{t('label.festivals')}</p>
                    <p className="text-body text-ink">
                      {model.festivals.map((f) => (f.detail ? `${f.name} (${f.detail})` : f.name)).join(' · ')}
                    </p>
                  </div>
                )}
              </aside>
            )}
          </div>
        </Scroller>
        {/* the way back where every other way back is: the foot, on the left */}
        <footer className="flex shrink-0 items-center justify-between gap-6 border-t border-line px-12 py-3">
          <button type="button" className={buttonSecondary} onClick={close}>
            <X size={24} aria-hidden="true" />
            {t('action.close')}
          </button>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {pages.map((page) => (
              <PageChip key={page} page={page} />
            ))}
          </div>
        </footer>
       </motion.div>
      </motion.section>
    </div>
  );
}
