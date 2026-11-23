/**
 * Template 11, Gallery (beat 6.5): a set of short programmes on one screen.
 * The names are a list on the left; the selected programme is told whole on
 * the right: its picture, its sentences, its facts and its figure. Nothing is
 * behind a second touch, so there is no Detail sheet and no branch page.
 *
 * A jump aimed at one programme (the "Madhurageetham Festival" door at 1.2)
 * arrives with that row selected (store: `focus`); otherwise the list opens
 * where the journey says and remembers the visitor's choice for the visit.
 */
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { feature, figure, formatNumber, glossOf, glossScope, glossed, proseOf, type Feature } from '../content.ts';
import { isFilled } from '../../components/ui/Media.tsx';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { motionTokens } from '../motion.ts';
import { useRemembered, useStore } from '../store.tsx';
import { FactRow, Hero, PageChip } from '../ui.tsx';
import type { GalleryProps } from '../types.ts';

const KEY = 'gallery:selected';

const contains = (whole: string, part: string) => whole.toLowerCase().includes(part.trim().toLowerCase());

function Programme({ f }: { f: Feature }) {
  // Each programme is read by itself: its terms are explained whichever was read before.
  glossScope(`programme:${f.id}`);
  const prose = proseOf(f);
  const figures = f.stats.map((s) => figure(s, prose));
  // A sentence the page already prints is not printed again: a figure's own
  // label in the standfirst, a standfirst repeated as a body sentence, a fact
  // or a list restated by the prose around it.
  const standfirst = figures.some((fig) => contains(f.standfirst, fig.label)) ? undefined : f.standfirst;
  const body = f.body.filter((p) => !contains(f.standfirst, p.replace(/\.$/, '')));
  const lists = f.sections.filter((s) => s.items.length > 0);
  const facts = f.facts.filter((fact) => !contains(f.standfirst, fact.value));
  const hero = f.media[0];

  return (
    <div className="flex h-full min-h-0 gap-10">
      {hero && isFilled(hero) && <Hero id={hero} maxWidth={470} maxHeight={470} gallery={f.media} plinth caption={false} className="mt-3 ml-3" />}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h2 className="text-headline text-ink">{f.title}</h2>
          {f.subtitle && <p className="font-display text-title text-accent-ink">{f.subtitle}</p>}
        </div>

        {figures.map((fig) => (
          <div key={fig.label}>
            <p className={`${labelRecipe} h-7`}>{fig.qualifier ?? ''}</p>
            <p className="font-display text-display-xl font-[560] whitespace-nowrap text-accent-ink [font-feature-settings:'lnum','tnum']">
              {fig.decimals ? fig.value.toFixed(fig.decimals) : formatNumber(fig.value)}
              {fig.unit && <span className="ml-4 text-display-lg">{fig.unit}</span>}
            </p>
            <p className="mt-1 max-w-[520px] text-body-lg text-ink">{glossed(fig.label)}</p>
            {fig.unit && fig.whole !== undefined && <p className="text-[length:var(--text-label)] text-ink-muted [font-feature-settings:'lnum','tnum']">{`${glossOf(fig.unit) ?? fig.unit}: ${formatNumber(fig.whole)}`}</p>}
          </div>
        ))}

        {standfirst && <p className="max-w-[520px] text-body-lg text-ink">{glossed(standfirst)}</p>}
        {body.map((p) => (
          <p key={p} className="max-w-[520px] text-body text-ink-muted">
            {glossed(p)}
          </p>
        ))}

        {facts.length > 0 && (
          <div className="flex flex-wrap gap-x-12 gap-y-2 border-t border-line pt-3">
            {facts.map((fact) => (
              <FactRow key={fact.label} label={fact.label} value={fact.value} />
            ))}
          </div>
        )}

        {lists.map((s) => (
          <div key={s.heading} className="border-t border-line pt-3">
            <p className={labelRecipe}>{s.heading}</p>
            {/* read, not touched: a run of words, never pills */}
            <p className="mt-1 max-w-[540px] text-body text-ink">{glossed(s.items.join(' · '))}</p>
          </div>
        ))}

        {f.pages[0] !== undefined && <PageChip page={f.pages[0]} className="mt-auto mb-1 self-start" />}
      </div>
    </div>
  );
}

export function GalleryBeat({ props }: { props: GalleryProps }) {
  const { state, memory } = useStore();
  const m = motionTokens();
  const programmes = props.features.map(feature);
  // A jump aimed at one programme arrives with its row selected, whatever was chosen before.
  useState(() => {
    const aimed = state.focus && props.features.includes(state.focus.item) ? state.focus.item : null;
    if (aimed) memory.set(KEY, aimed);
    return null;
  });
  const [selectedId, choose] = useRemembered<string | undefined>(KEY, props.open ?? props.features[0]);
  const selected = programmes.find((f) => f.id === selectedId) ?? programmes[0];
  if (!selected) return null;

  return (
    <div className="flex h-full flex-col px-12 pt-6 pb-2">
      <header>
        <h1 className="text-headline text-ink">{props.headline}</h1>
        {props.standfirst && <p className="text-body text-ink-muted">{props.standfirst}</p>}
      </header>

      <div className="mt-3 flex min-h-0 flex-1 gap-9">
        <ul className="flex w-[400px] shrink-0 flex-col border-t border-line-strong">
          {programmes.map((f) => {
            const here = f.id === selected.id;
            return (
              <li key={f.id} className="min-h-0 flex-1 border-b border-line">
                <button
                  type="button"
                  aria-pressed={here}
                  onClick={() => choose(f.id)}
                  className={`relative flex h-full min-h-16 w-full flex-col justify-center pr-3 pl-6 text-left transition-colors duration-fast ease-standard active:bg-surface-tint ${
                    here ? 'bg-surface-tint' : ''
                  }`}
                >
                  {/* selection is never colour alone: the lit row carries the brass bar */}
                  {here && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[5px] bg-accent" />}
                  <span className={`font-display text-body-lg leading-tight font-[560] ${here ? 'text-ink' : 'text-accent-ink'}`}>{f.title}</span>
                  {f.subtitle && <span className="truncate text-[length:var(--text-label)] leading-snug text-ink-muted">{f.subtitle}</span>}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="min-w-0 flex-1 pt-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected.id}
              className="h-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: m.fast, ease: m.standard }}
            >
              <Programme f={selected} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
