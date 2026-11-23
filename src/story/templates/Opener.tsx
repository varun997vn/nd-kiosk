/**
 * Template 1, Opener: the first beat of a chapter. Chapter numeral, the
 * standing lamp, headline and standfirst on one side; the chapter's hero on
 * the other.
 *
 * No text is ever laid over the photograph, so no scrim can fall across a
 * face or a deity. A large, wide original bleeds to the edges of the stage;
 * a small, tall or soft one is framed as a plate instead of being upscaled;
 * with no picture at all, the lamp and the woven Name carry the opening.
 *
 * The rail beside the stage already names the chapter, so the opener does
 * not print "Chapter n" over its numeral, and it carries no kicker.
 */
import { Maximize2 } from 'lucide-react';
import { LampRule, MantraWeave, StandingLamp } from '../../components/motifs/index.ts';
import { Media, coverScale, isFilled, mediaMeta } from '../../components/ui/Media.tsx';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { chapter, glossed, t } from '../content.ts';
import { useStore } from '../store.tsx';
import { Hero, Rise } from '../ui.tsx';
import { DoorsOpener } from './Doors.tsx';
import type { OpenerProps } from '../types.ts';

const BLEED = { width: 950, height: 900 };
/** The mosaic of chapter 4: nine tiles in one frame. */
const TILE = { width: 274, height: 250 };

/** A photograph may bleed only when it is wide and would not be enlarged beyond 1.3x to cover its space. */
function canBleed(id: string) {
  const meta = mediaMeta(id);
  if (!meta.filled || !meta.width || !meta.height || meta.alpha) return false;
  return meta.width > meta.height && coverScale(id, BLEED.width, BLEED.height) <= 1.3;
}

export function OpenerBeat({ props, chapterId }: { props: OpenerProps; chapterId: string }) {
  // Chapter 7: the standfirst's verbs are the doors of the chapter, and the whole opener is built round them.
  if (props.doors) return <DoorsOpener props={props} chapterId={chapterId} />;
  return <PlainOpener props={props} chapterId={chapterId} />;
}

function PlainOpener({ props, chapterId }: { props: OpenerProps; chapterId: string }) {
  const { follow } = useStore();
  const c = chapter(chapterId);
  const hero = props.hero;
  const bleed = !!hero && !props.framed && canBleed(hero);
  const gallery = (props.lightbox?.length ? props.lightbox : hero ? [hero] : []).filter(isFilled);
  const picture = !!hero || !!props.mosaic;
  const tiles = props.mosaic?.filter(isFilled) ?? [];

  return (
    <div className="relative isolate flex h-full items-center">
      <div className={`relative z-10 flex shrink-0 flex-col justify-center pl-16 ${picture ? 'w-[640px] pr-6' : 'w-[900px]'}`}>
        <div className="flex items-end gap-8">
          <p className="font-display text-[length:calc(var(--text-display-xl)*1.5)] leading-[0.9] text-accent-ink [font-feature-settings:'lnum']">{c.order}</p>
          {picture && <StandingLamp height={190} />}
        </div>
        <h1 className="mt-8 text-display-xl text-ink">{props.headline}</h1>
        <LampRule align="start" className="mt-5 max-w-[460px]" />
        {props.standfirst && <p className="mt-5 max-w-[560px] text-body-lg text-ink">{glossed(props.standfirst)}</p>}
      </div>

      {props.mosaic ? (
        <div className="flex flex-1 flex-col items-center justify-center pr-12 pl-6" data-no-swipe>
          {/* one object, as in the book: nine photographs in a single frame */}
          <div className="grid grid-cols-3 gap-1.5 rounded-sm border border-line-strong bg-surface-raised p-2.5 shadow-3">
            {props.mosaic.map((id, i) => (
              <Rise key={id} index={i} className="flex">
                <button
                  type="button"
                  disabled={!isFilled(id)}
                  aria-label={t('action.enlargePhoto')}
                  onClick={() => follow({ to: 'lightbox', media: tiles, index: tiles.indexOf(id) })}
                  className="block transition-transform duration-fast ease-standard enabled:active:scale-[0.98]"
                >
                  <Media id={id} displayWidth={TILE.width} displayHeight={TILE.height} fit="cover" className="h-[250px] w-[274px]" />
                </button>
              </Rise>
            ))}
          </div>
          {tiles.length > 0 && (
            <p className={`${labelRecipe} mt-4 flex items-center gap-3 self-end`}>
              <Maximize2 size={22} aria-hidden="true" />
              {t('action.touchPhoto')}
            </p>
          )}
        </div>
      ) : hero && bleed ? (
        // The whole photograph is the touch target. Nothing lies on the picture: the sign
        // that it enlarges stands on the maroon its leading edge is drawn down into.
        <button
          type="button"
          aria-label={t('action.enlargePhoto')}
          onClick={() => follow({ to: 'lightbox', media: gallery })}
          className="absolute inset-y-0 right-0 block lamp-raise"
          style={{ width: BLEED.width }}
        >
          <Media id={hero} displayWidth={BLEED.width} displayHeight={BLEED.height} className="h-full w-full" />
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[220px] bg-gradient-to-r from-surface to-transparent" />
          <span
            aria-hidden="true"
            className="absolute top-8 left-8 grid h-14 w-14 place-items-center rounded-full border-2 border-line-strong bg-surface-raised text-accent-ink shadow-1"
          >
            <Maximize2 size={24} />
          </span>
        </button>
      ) : hero ? (
        <div className="flex flex-1 items-center justify-center pr-14 pl-6">
          <Hero id={hero} maxWidth={820} maxHeight={720} gallery={gallery} fallbackAspect={1.6} />
        </div>
      ) : (
        <div className="relative isolate grid h-full flex-1 place-items-center">
          <MantraWeave fade="pool" strength={0.1} className="[--weave-r:330px]" />
          <StandingLamp height={420} />
        </div>
      )}
    </div>
  );
}
