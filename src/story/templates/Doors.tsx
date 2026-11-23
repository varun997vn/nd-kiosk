/**
 * Chapter 7's Opener. The standfirst's own words ("Read, listen, visit and
 * contribute") are the map of the chapter, so they are the hero of the beat:
 * four large tiles, each a verb with the existing title of where it leads.
 * A tile that enlarges a code rather than turning the page says so with the
 * enlarge mark.
 */
import type { ComponentType } from 'react';
import { BookOpen, ChevronRight, Globe2, HandHeart, Maximize2, Play, type LucideProps } from 'lucide-react';
import { LampRule, StandingLamp } from '../../components/motifs/index.ts';
import { isFilled } from '../../components/ui/Media.tsx';
import { chapter } from '../content.ts';
import { useStore } from '../store.tsx';
import { Hero, Rise } from '../ui.tsx';
import type { OpenerProps, Target } from '../types.ts';
import { numeral, tile } from '../../theme/recipes.ts';

/** A line drawing for each kind of door, by where it leads. */
function iconFor(target: Target, index: number): ComponentType<LucideProps> {
  if (target.to === 'qr') return Play;
  if (target.to === 'map') return Globe2;
  return index === 0 ? BookOpen : HandHeart;
}

export function DoorsOpener({ props, chapterId }: { props: OpenerProps; chapterId: string }) {
  const { follow } = useStore();
  const c = chapter(chapterId);
  const doors = props.doors ?? [];
  const hero = props.hero && isFilled(props.hero) ? props.hero : undefined;

  return (
    <div className="relative isolate flex h-full flex-col justify-center gap-10 px-edge py-8">
      <div className="flex items-center justify-between gap-12">
        <div className="flex items-center gap-10">
          <div className="flex items-end gap-6">
            <p className={numeral.stage}>{c.order}</p>
            <StandingLamp height={190} className="mb-2" />
          </div>
          <div>
            <h1 className="text-display-xl text-ink">{props.headline}</h1>
            <LampRule align="start" className="mt-5 max-w-115" />
            <p className="mt-5 max-w-140 text-body-lg text-ink">{props.standfirst}</p>
          </div>
        </div>
        {hero && <Hero id={hero} maxWidth={520} maxHeight={330} gallery={props.lightbox} caption={false} />}
      </div>

      <div className="grid auto-cols-fr grid-flow-col gap-gutter">
        {doors.map((door, i) => {
          const Icon = iconFor(door.target, i);
          const enlarges = door.target.to === 'qr';
          return (
            <Rise key={door.label} index={i * 2} className="flex">
              <button
                type="button"
                onClick={() => follow(door.target)}
                data-ui="tile"
                className={`${tile} min-h-62.5 w-full flex-col items-start p-card`}
              >
                <Icon size={56} strokeWidth={1.5} className="text-ornament" aria-hidden="true" />
                <span className="mt-5 font-display text-headline font-[560] text-accent-ink capitalize">{door.label}</span>
                <span className="mt-auto flex w-full items-center justify-between gap-3 pt-3">
                  <span className="min-w-0 text-body-lg leading-tight text-ink-muted">{door.note}</span>
                  {enlarges ? (
                    <Maximize2 size={28} className="shrink-0 text-accent-ink" aria-hidden="true" />
                  ) : (
                    <ChevronRight size={28} className="shrink-0 text-accent-ink" aria-hidden="true" />
                  )}
                </span>
              </button>
            </Rise>
          );
        })}
      </div>
    </div>
  );
}
