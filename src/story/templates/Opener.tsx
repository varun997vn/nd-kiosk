/**
 * Template 1, Opener: the first beat of a chapter. Chapter numeral, the
 * standing lamp, headline and standfirst on one side; the chapter's hero on
 * the other.
 *
 * No text is ever laid over the photograph, so no scrim can fall across a
 * face or a deity. A large, wide original bleeds to the edges of the stage;
 * a small or tall one is framed as a plate instead of being upscaled; with no
 * picture at all, the lamp and the woven Name carry the opening.
 */
import { Maximize2 } from 'lucide-react';
import { LampRule, MantraWeave, StandingLamp } from '../../components/motifs/index.ts';
import { Media, isFilled, mediaMeta } from '../../components/ui/Media.tsx';
import { buttonIcon, label as labelRecipe } from '../../theme/recipes.ts';
import { chapter, t } from '../content.ts';
import { useStore } from '../store.tsx';
import { Hero, Kicker, Plate, Rise } from '../ui.tsx';
import type { OpenerProps } from '../types.ts';

const BLEED = { width: 950, height: 900 };

/** A photograph may bleed only when it would not be enlarged beyond 1.3x to cover its space. */
function canBleed(id: string) {
  const meta = mediaMeta(id);
  if (!meta.filled || !meta.width || !meta.height) return false;
  return meta.width > meta.height && Math.max(BLEED.width / meta.width, BLEED.height / meta.height) <= 1.3;
}

export function OpenerBeat({ props, chapterId }: { props: OpenerProps; chapterId: string }) {
  const { follow } = useStore();
  const c = chapter(chapterId);
  const hero = props.hero;
  const bleed = !!hero && canBleed(hero);
  const gallery = (props.lightbox?.length ? props.lightbox : hero ? [hero] : []).filter(isFilled);
  const picture = !!hero || !!props.mosaic;

  return (
    <div className="relative isolate flex h-full items-center">
      <div className={`relative z-10 flex shrink-0 flex-col justify-center pl-16 ${picture ? 'w-[640px] pr-6' : 'w-[900px]'}`}>
        <div className="flex items-end gap-8">
          <div>
            <p className={labelRecipe}>{t('nav.chapter', { n: c.order })}</p>
            <p className="font-display text-[length:calc(var(--text-display-xl)*1.9)] leading-none text-accent-ink [font-feature-settings:'lnum']">{c.order}</p>
          </div>
          {picture && <StandingLamp height={190} className="mb-2" />}
        </div>
        {props.kicker && <Kicker className="mt-6">{props.kicker}</Kicker>}
        <h1 className="mt-3 text-display-xl text-ink">{props.headline}</h1>
        <LampRule align="start" className="mt-5 max-w-[460px]" />
        <p className="mt-5 max-w-[560px] text-body-lg text-ink">{props.standfirst}</p>
        {props.doors && (
          <div className="mt-8 flex flex-wrap gap-4">
            {props.doors.map((door, i) => (
              <Rise key={door.label} index={i * 4}>
                <Plate onPress={() => follow(door.target)} className="capitalize">
                  {door.label}
                </Plate>
              </Rise>
            ))}
          </div>
        )}
      </div>

      {props.mosaic ? (
        <div className="grid flex-1 grid-cols-3 gap-3 py-12 pr-14 pl-8" data-no-swipe>
          {props.mosaic.map((id, i) => (
            <Rise key={id} index={i} className="flex">
              <button
                type="button"
                disabled={!isFilled(id)}
                aria-label={t('action.enlargePhoto')}
                onClick={() => follow({ to: 'lightbox', media: props.mosaic!.filter(isFilled), index: props.mosaic!.filter(isFilled).indexOf(id) })}
                className="w-full rounded-sm border border-line-strong p-1.5 shadow-2 transition-transform duration-fast ease-standard enabled:active:scale-[0.98]"
              >
                <Media id={id} displayWidth={280} className="h-[244px] w-full rounded-sm" />
              </button>
            </Rise>
          ))}
        </div>
      ) : hero && bleed ? (
        <div className="absolute inset-y-0 right-0 lamp-raise" style={{ width: BLEED.width }}>
          <Media id={hero} displayWidth={BLEED.width} className="h-full w-full" />
          {/* the picture's leading edge is drawn down into the maroon; nothing else lies on it */}
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[220px] bg-gradient-to-r from-surface to-transparent" />
          <button
            type="button"
            className={`${buttonIcon} absolute right-10 bottom-8`}
            aria-label={t('action.enlargePhoto')}
            onClick={() => follow({ to: 'lightbox', media: gallery })}
          >
            <Maximize2 size={26} aria-hidden="true" />
          </button>
        </div>
      ) : hero ? (
        <div className="flex flex-1 items-center justify-center pr-14 pl-6">
          <Hero id={hero} maxWidth={800} maxHeight={720} gallery={gallery} fallbackAspect={1.6} />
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
