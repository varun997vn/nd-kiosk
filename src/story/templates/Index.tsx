/**
 * Template 4, Index: a set of things to touch that lead to places or open a
 * Detail sheet. Four layouts: `grid` (cards), `columns` (two to six tall
 * panels), `plan` (hotspots on the drawn ashram plan) and `list` (a
 * drag-scrolling directory).
 */
import { useState } from 'react';
import { ChevronRight, Globe2 } from 'lucide-react';
import { FlameMark, LampRule } from '../../components/motifs/index.ts';
import { Media } from '../../components/ui/Media.tsx';
import { card, label as labelRecipe, panel } from '../../theme/recipes.ts';
import { t } from '../content.ts';
import { BOUNDARY, PLAN, POSITIONS } from '../data/ashramPlan.ts';
import { useStore } from '../store.tsx';
import { BeatHeader, Chip, ChipButton, LinkPlates, Plate, Rise, Scroller, leadsToPage } from '../ui.tsx';
import { QRTile } from './QRWall.tsx';
import type { IndexItem, IndexProps } from '../types.ts';

function MapPlate() {
  const { dispatch } = useStore();
  return (
    <Plate onPress={() => dispatch({ type: 'openMap' })} icon={<Globe2 size={26} aria-hidden="true" />} className="shrink-0">
      {t('action.openMap')}
    </Plate>
  );
}

/* --- grid ---------------------------------------------------------------------- */

function Grid({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const [active, setActive] = useState<string[]>([]);
  const items = props.items;
  const pictured = items.some((i) => i.media);
  const columns = pictured ? (items.length > 10 ? 6 : items.length > 8 ? 5 : 4) : props.qr ? 3 : 4;
  const rows = Math.ceil(items.length / columns);
  const matches = (item: IndexItem) => active.length === 0 || active.every((tag) => item.tags?.includes(tag));
  const toggle = (tag: string) => setActive((now) => (now.includes(tag) ? now.filter((x) => x !== tag) : [...now, tag]));

  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-4">
      <BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={props.standfirst} count={props.count}>
        {props.filters && (
          <div className="flex shrink-0 gap-3" data-no-swipe>
            {props.filters.map((f) => (
              <ChipButton key={f.tag} pressed={active.includes(f.tag)} onPress={() => toggle(f.tag)}>
                {f.label}
                <span className="font-display text-ink [font-feature-settings:'lnum','tnum']">{items.filter((i) => i.tags?.includes(f.tag)).length}</span>
              </ChipButton>
            ))}
          </div>
        )}
        {props.map && <MapPlate />}
      </BeatHeader>
      <div className="mt-6 flex min-h-0 flex-1 gap-8">
        <div
          className="grid min-w-0 flex-1 gap-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
        >
          {items.map((item, i) => (
            <Rise key={item.id} index={i} className="flex min-h-0">
              <button
                type="button"
                onClick={() => item.target && follow(item.target)}
                className={`${card} w-full text-left transition-[transform,opacity] duration-fast ease-standard active:scale-[0.98] ${matches(item) ? '' : 'opacity-35'}`}
              >
                {pictured &&
                  (item.media ? (
                    <Media id={item.media} displayWidth={300} className="min-h-0 w-full flex-1 border-b-2 border-accent" />
                  ) : (
                    <span className="grid min-h-0 w-full flex-1 place-items-center border-b-2 border-accent bg-surface-sunk">
                      <FlameMark size={44} />
                    </span>
                  ))}
                <span className={`flex flex-col px-4 py-3 ${pictured ? 'min-h-[118px] shrink-0' : 'h-full justify-center gap-2 px-5'}`}>
                  <span className={`font-display leading-tight font-[560] text-ink ${pictured ? 'line-clamp-3 text-body' : 'text-body-lg'}`}>{item.title}</span>
                  {item.subtitle && <span className="mt-1 line-clamp-2 text-[length:var(--text-label)] leading-snug text-ink-muted">{item.subtitle}</span>}
                  {item.figure && <span className="mt-1 text-[length:var(--text-label)] leading-snug font-semibold text-accent-ink">{item.figure}</span>}
                  {item.tags && item.tags.length > 0 && (
                    <span className="flex flex-wrap gap-x-4">
                      {item.tags.map((tag) => (
                        <span key={tag} className="text-[length:var(--text-label)] leading-snug font-semibold text-accent-ink">
                          {t(`tag.${tag}`)}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              </button>
            </Rise>
          ))}
        </div>
        {props.qr && (
          <div className="flex w-[300px] shrink-0 flex-col justify-center" data-no-swipe>
            <QRTile linkId={props.qr} size={240} />
          </div>
        )}
      </div>
    </div>
  );
}

/* --- columns ------------------------------------------------------------------- */

function Columns({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const many = props.items.length > 4;
  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-5">
      <BeatHeader kicker={props.kicker} headline={props.headline} subtitle={props.subtitle} standfirst={props.standfirst} count={props.count}>
        {props.map && <MapPlate />}
      </BeatHeader>
      <LampRule align="start" className="mt-4 max-w-[520px]" />
      <div className="mt-5 grid min-h-0 flex-1 gap-5" style={{ gridTemplateColumns: `repeat(${props.items.length}, minmax(0, 1fr))` }}>
        {props.items.map((item, i) => {
          const body = (
            <>
              {item.keyPhrase && (
                <span className={`font-display leading-none text-accent-ink [font-feature-settings:'lnum','tnum'] ${many ? 'text-display-lg' : item.keyPhrase.length > 6 ? 'text-display-lg' : 'text-display-xl'}`}>
                  {item.keyPhrase}
                </span>
              )}
              <span className={`font-display leading-tight font-[560] text-ink ${many ? 'text-title' : 'text-headline'}`}>{item.title}</span>
              {item.body && <span className={`text-ink ${many ? 'text-body leading-snug' : 'text-body-lg'}`}>{item.body}</span>}
              {item.figure && <span className={`${labelRecipe} mt-auto leading-snug`}>{item.figure}</span>}
            </>
          );
          const shell = `${panel} flex min-h-0 w-full flex-col gap-4 text-left ${many ? 'px-5 py-6' : 'px-8 py-8'}`;
          // A panel that carries its own chips cannot itself be one button.
          if (item.chips) {
            return (
              <Rise key={item.id} index={i * 3} className="flex min-h-0">
                <div className={shell}>
                  {body}
                  <div className="flex flex-wrap content-start gap-2.5" data-no-swipe>
                    {item.chips.map((chip) =>
                      chip.target ? (
                        <ChipButton key={chip.label} onPress={() => follow(chip.target!)}>
                          {chip.label}
                        </ChipButton>
                      ) : (
                        <Chip key={chip.label}>{chip.label}</Chip>
                      ),
                    )}
                  </div>
                </div>
              </Rise>
            );
          }
          return (
            <Rise key={item.id} index={i * 3} className="flex min-h-0">
              {item.target ? (
                <button
                  type="button"
                  onClick={() => follow(item.target!)}
                  className={`${shell} border-line-strong transition-[transform,background-color] duration-fast ease-standard active:scale-[0.99] active:bg-surface-tint`}
                >
                  {body}
                  <ChevronRight size={32} className={`shrink-0 self-end text-accent-ink ${item.figure ? '' : 'mt-auto'}`} aria-hidden="true" />
                </button>
              ) : (
                <div className={shell}>{body}</div>
              )}
            </Rise>
          );
        })}
      </div>
      <LinkPlates links={props.links} className="mt-4" />
    </div>
  );
}

/* --- plan ---------------------------------------------------------------------- */

function Plan({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const placed = props.items.filter((item) => POSITIONS[item.id]);
  const [selectedId, setSelectedId] = useState(placed[0]?.id);
  const selected = placed.find((item) => item.id === selectedId) ?? placed[0];
  const b = BOUNDARY;
  const go = (item: IndexItem) => item.target && leadsToPage(item.target) && follow(item.target);

  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-4">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} />
      <div className="mt-4 flex min-h-0 flex-1 gap-8">
        <div className="relative shrink-0" style={{ width: PLAN.width, height: PLAN.height }} data-no-swipe>
          <svg aria-hidden="true" viewBox={`0 0 ${PLAN.width} ${PLAN.height}`} className="absolute inset-0 h-full w-full">
            {/* the boundary, open at the entrance */}
            <path
              d={`M${b.entrance.x} ${b.y + b.height}H${b.x}V${b.y}H${b.x + b.width}V${b.y + b.height}H${b.entrance.x + b.entrance.width}`}
              fill="color-mix(in srgb, var(--color-surface-raised) 70%, transparent)"
              stroke="var(--color-accent)"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <path
              d={`M${b.entrance.x} ${b.y + b.height - 9}H${b.x + 9}V${b.y + 9}H${b.x + b.width - 9}V${b.y + b.height - 9}H${b.entrance.x + b.entrance.width}`}
              fill="none"
              stroke="var(--color-ornament)"
              strokeWidth={1.2}
            />
            {/* paths between the places: schematic */}
            {placed.slice(1).map((item) => {
              const from = POSITIONS[placed[0]!.id]!;
              const to = POSITIONS[item.id]!;
              return <line key={item.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="var(--color-line)" strokeWidth={1.5} strokeDasharray="3 9" strokeLinecap="round" />;
            })}
          </svg>
          {placed.map((item) => {
            const at = POSITIONS[item.id]!;
            const isSelected = item.id === selected?.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => (isSelected ? go(item) : setSelectedId(item.id))}
                className="absolute flex w-[190px] -translate-x-1/2 flex-col items-center"
                style={{ left: at.x, top: at.y - 48 }}
              >
                <span
                  className={`grid h-[72px] w-[72px] place-items-center rounded-full border-2 shadow-2 transition-[background-color,transform] duration-fast ease-standard ${
                    isSelected ? 'scale-110 border-highlight bg-surface-tint outline outline-[3px] outline-offset-[3px] outline-highlight' : 'border-line-strong bg-surface-raised'
                  }`}
                >
                  <FlameMark size={34} />
                </span>
                <span className={`mt-1.5 rounded-sm bg-surface px-1.5 text-center text-[length:var(--text-label)] leading-tight font-semibold ${isSelected ? 'text-ink' : 'text-accent-ink'}`}>
                  {item.title}
                </span>
              </button>
            );
          })}
          {props.caption && <p className="absolute bottom-0 left-0 text-[length:var(--text-label)] text-ink-muted">{props.caption}</p>}
        </div>

        {selected && (
          <aside key={selected.id} className={`${card} lamp-raise min-w-0 flex-1 self-start`}>
            {selected.media && <Media id={selected.media} displayWidth={440} className="h-[230px] w-full border-b-2 border-accent" />}
            <div className="flex flex-col gap-2 px-6 py-5">
              <h2 className="text-title leading-tight text-ink">{selected.title}</h2>
              {selected.subtitle && <p className="font-display text-body-lg text-accent-ink">{selected.subtitle}</p>}
              {selected.body && <p className="text-body leading-snug text-ink">{selected.body}</p>}
              <div className="mt-2 flex flex-wrap gap-3">
                {leadsToPage(selected.target) && (
                  <Plate onPress={() => go(selected)} trailing={<ChevronRight size={24} aria-hidden="true" />}>
                    {t('action.stepInside')}
                  </Plate>
                )}
                {selected.link && (
                  <Plate onPress={() => follow(selected.link!.target)} trailing={<ChevronRight size={24} aria-hidden="true" />}>
                    {selected.link.label}
                  </Plate>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

/* --- list ---------------------------------------------------------------------- */

function List({ props }: { props: IndexProps }) {
  const { follow } = useStore();
  const groups = [...new Set(props.items.map((item) => item.group ?? ''))];
  return (
    <div className="flex h-full flex-col px-12 pt-8 pb-4">
      <BeatHeader kicker={props.kicker} headline={props.headline} standfirst={props.standfirst} count={props.count}>
        {props.map && <MapPlate />}
      </BeatHeader>
      <Scroller className={`${panel} mt-5 flex-1`}>
        <div className="flex flex-col gap-5 px-6 py-5">
          {groups.map((group) => (
            <section key={group}>
              {group && <h2 className={`${labelRecipe} mb-2 flex items-center gap-3`}><FlameMark size={20} />{group}</h2>}
              <ul className="grid grid-cols-4 gap-x-5">
                {props.items
                  .filter((item) => (item.group ?? '') === group)
                  .map((item) => (
                    <li key={item.id} className="border-b border-line">
                      <button
                        type="button"
                        onClick={() => item.target && follow(item.target)}
                        className="flex min-h-[72px] w-full items-center justify-between gap-3 px-2 text-left transition-colors duration-fast ease-standard active:bg-surface-tint"
                      >
                        <span className="min-w-0">
                          <span className="block text-body leading-tight font-semibold text-accent-ink">{item.title}</span>
                          {item.subtitle && <span className="block text-[length:var(--text-label)] leading-snug text-ink-muted">{item.subtitle}</span>}
                        </span>
                        <ChevronRight size={24} className="shrink-0 text-accent-ink" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </Scroller>
    </div>
  );
}

export function IndexBeat({ props }: { props: IndexProps }) {
  if (props.layout === 'columns') return <Columns props={props} />;
  if (props.layout === 'plan') return <Plan props={props} />;
  if (props.layout === 'list') return <List props={props} />;
  return <Grid props={props} />;
}
