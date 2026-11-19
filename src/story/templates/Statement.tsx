/**
 * Template 2, Statement: one image or texture and one line, revealed in up to
 * four steps.
 *
 * The lines are content items rendered as they are held: the Mahamantra is
 * never typed into a component, reflowed, abbreviated or broken inside a
 * line. The woven Name runs only in the margins and fades out before it
 * reaches the copy.
 *
 * With `qr` it is the closing beat of the journey: the Name where the story
 * began, and one code to carry on with. Nothing else is on it.
 */
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { LampRule, MantraWeave } from '../../components/motifs/index.ts';
import { isFilled } from '../../components/ui/Media.tsx';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { link as linkOf, t } from '../content.ts';
import { motionTokens, STILL } from '../motion.ts';
import { useStore } from '../store.tsx';
import { Hero, Kicker, Plate } from '../ui.tsx';
import { EnlargeMark, QRCode } from './QRWall.tsx';
import type { StatementProps } from '../types.ts';

/** The weave on both margins, gone well before the centre column. */
const MARGINS = 'linear-gradient(to right, #000 0%, transparent 11%, transparent 89%, #000 100%)';

export function StatementBeat({ props, beatId }: { props: StatementProps; beatId: string }) {
  const { follow, played } = useStore();
  const m = motionTokens();
  const key = `${beatId}:lines`;
  const animate = !STILL && !played.has(key);
  const line = (i: number) => ({
    initial: animate ? { opacity: 0.12 } : false,
    animate: { opacity: 1 },
    transition: { duration: m.slow, ease: m.emphasis, delay: animate ? m.base + i * m.slow : 0 },
    onAnimationComplete: () => i === props.lines.length - 1 && played.add(key),
  });

  if (props.voice === 'mantra') {
    return (
      <div className="relative isolate flex h-full flex-col items-center justify-center px-12 text-center">
        <MantraWeave fade="none" mask={MARGINS} strength={0.1} />
        <Kicker>{props.headline}</Kicker>
        <h1 className="sr-only">{props.headline}</h1>
        <div className={`flex flex-col ${props.qr ? 'mt-4 gap-0' : 'mt-6 gap-3'}`}>
          {props.lines.map((text, i) => (
            <motion.p
              key={text}
              {...line(i)}
              className="font-accent text-display-lg leading-[1.45] font-[560] tracking-[0.12em] whitespace-nowrap text-accent-ink uppercase"
            >
              {text}
            </motion.p>
          ))}
        </div>
        <LampRule className={`w-[520px] ${props.qr ? 'mt-5' : 'mt-8'}`} />
        {props.qr && (
          <button
            type="button"
            data-no-swipe
            aria-label={t('action.enlargeCode', { title: linkOf(props.qr).label })}
            onClick={() => follow({ to: 'qr', link: props.qr! })}
            className="mt-6 flex items-center gap-6 rounded-md border-2 border-line-strong bg-surface-raised p-3 text-left shadow-2 transition-[transform,background-color] duration-fast ease-standard active:scale-[0.98] active:bg-surface-tint"
          >
            <QRCode linkId={props.qr} size={240} />
            <span className="flex flex-col items-start gap-3 pr-5">
              <span className={labelRecipe}>{linkOf(props.qr).label}</span>
              <EnlargeMark />
            </span>
          </button>
        )}
        {props.standfirst && <p className="mt-6 max-w-[860px] text-body-lg text-ink">{props.standfirst}</p>}
        {props.action && (
          <Plate onPress={() => follow(props.action!.target)} trailing={<ChevronRight size={24} aria-hidden="true" />} className="mt-7">
            {props.action.label}
          </Plate>
        )}
      </div>
    );
  }

  // Until the artwork exists the phrases carry the beat alone, centred like the
  // Mahamantra: a framed empty niche is never the hero of a screen.
  if (!props.media || !isFilled(props.media)) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-16 text-center">
        <h1 className="text-headline text-ink">{props.headline}</h1>
        {props.standfirst && <p className="mt-3 max-w-[860px] text-body-lg text-ink">{props.standfirst}</p>}
        <LampRule className="mt-7 w-[520px]" />
        <div className="mt-7 flex flex-col gap-1">
          {props.lines.map((text, i) => (
            <motion.p key={text} {...line(i)} className="font-display text-display-xl font-[560] text-accent-ink">
              {text}
            </motion.p>
          ))}
        </div>
        {props.action && (
          <Plate onPress={() => follow(props.action!.target)} trailing={<ChevronRight size={24} aria-hidden="true" />} className="mt-8">
            {props.action.label}
          </Plate>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full items-center gap-20 px-16">
      <Hero id={props.media} maxWidth={470} maxHeight={470} fallbackAspect={1} caption={false} />
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="text-display-lg text-ink">{props.headline}</h1>
        {props.standfirst && <p className="mt-4 max-w-[780px] text-body-lg text-ink">{props.standfirst}</p>}
        <LampRule align="start" className="mt-6 max-w-[460px]" />
        <div className="mt-6 flex flex-col gap-1">
          {props.lines.map((text, i) => (
            <motion.p key={text} {...line(i)} className="font-display text-display-lg font-[560] text-accent-ink">
              {text}
            </motion.p>
          ))}
        </div>
        {props.action && (
          <Plate onPress={() => follow(props.action!.target)} trailing={<ChevronRight size={24} aria-hidden="true" />} className="mt-7 self-start">
            {props.action.label}
          </Plate>
        )}
      </div>
    </div>
  );
}
