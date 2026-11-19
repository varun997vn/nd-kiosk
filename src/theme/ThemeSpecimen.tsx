/**
 * Roadmap task 3.3: the theme specimen. Open the app with `?spike=theme`.
 *
 * A development harness, not a kiosk screen: it shows every token and motif
 * of Sanctum Lamplight at the real 1920x1080 size so the theme can be seen
 * and audited in one place. Two sheets (`&sheet=tokens`, `&sheet=components`)
 * and the high-contrast set (`&contrast=high`), all also reachable by touch.
 *
 * The harness labels are written here; everything that looks like kiosk copy
 * (titles, standfirsts, facts, the Mahamantra) is read from content.
 */
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Contrast, Maximize2, X } from 'lucide-react';
import content from '../content/content.en.json';
import { Media, isFilled } from '../components/ui/Media.tsx';
import {
  FlameMark,
  LampRule,
  MAHAMANTRA_LINES,
  MantraWeave,
  Niche,
  PlinthFrame,
  StandingLamp,
} from '../components/motifs/index.ts';
import { contrast, over, parseColour } from './contrast.ts';
import { buttonIcon, buttonPrimary, buttonSecondary, card, label, panel, sourcePill } from './recipes.ts';

type Sheet = 'tokens' | 'components';

const params = new URLSearchParams(window.location.search);

const hall = content.features.find((f) => f.id === 'bhagavata-bhavanam')!;
const inChapter = content.features.filter((f) => f.chapter === hall.chapter);
/** A place in the same chapter whose photograph has not been chosen yet, to show the placeholder. */
const waiting =
  [...inChapter, ...[...content.features].sort((a, b) => a.title.length - b.title.length)].find(
    (f) => f.media[0] && !isFilled(f.media[0]),
  ) ?? inChapter[inChapter.length - 1]!;
/** Any other empty slot, for the large placeholder sample. */
const emptySlot =
  content.features.flatMap((f) => f.media).find((id) => !isFilled(id) && id !== waiting.media[0]) ?? waiting.media[0]!;
const lastChapter = content.chapters.find((c) => c.id === 'namadwaars') ?? content.chapters[0]!;
const chapter = content.chapters.find((c) => c.id === hall.chapter)!;
const placesInChapter = inChapter.length;

/** Reads the live value of a token, so the figures follow the contrast mode. */
function useTokens(names: string[], dependency: unknown) {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    setValues(Object.fromEntries(names.map((n) => [n, styles.getPropertyValue(n).trim()])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dependency]);
  return values;
}

const SWATCHES: { group: string; tokens: [name: string, role: string, measure: 'text' | 'fill' | 'on-accent' | 'none'][] }[] = [
  {
    group: 'Surfaces and lines',
    tokens: [
      ['surface', 'canvas', 'none'],
      ['surface-raised', 'cards', 'none'],
      ['surface-sunk', 'rails', 'none'],
      ['surface-tint', 'selected', 'none'],
      ['line', 'hairline', 'none'],
      ['line-strong', 'borders', 'fill'],
    ],
  },
  {
    group: 'Ink',
    tokens: [
      ['ink', 'body', 'text'],
      ['ink-muted', 'secondary', 'text'],
      ['ink-faint', 'decoration', 'fill'],
      ['accent-ink', 'gold text', 'text'],
      ['on-accent', 'on brass', 'on-accent'],
      ['scrim', 'on photos', 'none'],
    ],
  },
  {
    group: 'Brass and flame',
    tokens: [
      ['accent', 'fills', 'fill'],
      ['accent-strong', 'main action', 'fill'],
      ['highlight', 'selected', 'fill'],
      ['ornament', 'line work', 'fill'],
      ['nature', 'nature', 'fill'],
    ],
  },
];

const MAP_SWATCHES = [
  'space', 'ocean', 'land', 'india', 'region', 'border', 'border-minor', 'india-outline',
  'label', 'label-halo', 'pin', 'pin-active', 'pin-glow', 'arc', 'graticule',
];

const TYPE_SCALE: [token: string, family: 'display' | 'body', sample: string][] = [
  ['display-xl', 'display', lastChapter.title],
  ['display-lg', 'display', hall.title.split(' ')[0] ?? ''],
  ['headline', 'display', content.strings['app.title']],
  ['title', 'display', hall.subtitle ?? ''],
  ['body-lg', 'body', hall.standfirst],
  ['body', 'body', hall.body[0] ?? ''],
  ['label', 'body', `${hall.place?.locality}, ${hall.place?.state}`],
];

const COVERED = 'ā ī ū ṛ ḷ ṇ ś ṣ ṭ ḍ ḥ ṃ ñ ḻ ṉ ṟ';

function SectionHead({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <FlameMark size={22} />
      <h2 className={label}>{children}</h2>
    </div>
  );
}

function Swatch({ name, value, role, figure }: { name: string; value: string; role: string; figure?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className="h-[50px] w-[58px] shrink-0 rounded-sm border border-line-strong"
        style={{
          // a split ground shows through anything translucent (the scrim, the pin glow)
          background: `linear-gradient(${value}, ${value}), linear-gradient(to right, var(--color-surface) 50%, var(--color-ink) 50%)`,
        }}
      />
      <div className="min-w-0">
        <p className="truncate text-[length:var(--text-label)] leading-[1.25] font-semibold text-ink">{name}</p>
        <p className="truncate text-[length:var(--text-label)] leading-[1.25] text-ink-muted">{figure ?? role}</p>
      </div>
    </div>
  );
}

function TokensSheet({ mode }: { mode: string }) {
  const kicker = hall.title.split(' ')[1] ?? hall.title;
  const names = [
    ...SWATCHES.flatMap((g) => g.tokens.map(([n]) => `--color-${n}`)),
    ...MAP_SWATCHES.map((n) => `--map-${n}`),
  ];
  const t = useTokens(names, mode);
  const colour = (n: string) => parseColour(t[n] ?? '');
  const tint = colour('--color-surface-tint');
  const strong = colour('--color-accent-strong');

  const figure = (name: string, measure: string): string | undefined => {
    const c = colour(`--color-${name}`);
    if (!c || !tint || !strong) return undefined;
    if (measure === 'text' || measure === 'fill') return `${contrast(c, tint).toFixed(1)}:1 on tint`;
    if (measure === 'on-accent') return `${contrast(c, strong).toFixed(1)}:1 on brass`;
    if (name === 'scrim') {
      const ink = colour('--color-ink');
      const laid = over(c, { r: 255, g: 255, b: 255, a: 1 });
      return ink ? `ink ${contrast(ink, laid).toFixed(1)}:1` : undefined;
    }
    return undefined;
  };

  return (
    <div className="grid h-full grid-cols-[664px_1fr_456px] gap-x-10">
      {/* Palette */}
      <section className="flex min-h-0 flex-col gap-4">
        {SWATCHES.map((g) => (
          <div key={g.group}>
            <SectionHead>{g.group}</SectionHead>
            <div className="grid grid-cols-3 gap-x-3 gap-y-2.5">
              {g.tokens.map(([name, role, measure]) => (
                <Swatch
                  key={name}
                  name={name}
                  role={role}
                  value={`var(--color-${name})`}
                  figure={figure(name, measure)}
                />
              ))}
            </div>
          </div>
        ))}
        <div>
          <SectionHead>Map</SectionHead>
          <div className="grid grid-cols-3 gap-x-3 gap-y-2.5">
            {MAP_SWATCHES.map((name) => (
              <Swatch key={name} name={name} role={t[`--map-${name}`] ?? ''} value={`var(--map-${name})`} />
            ))}
          </div>
        </div>
      </section>

      {/* Type */}
      <section className="flex min-h-0 min-w-0 flex-col">
        <SectionHead>Type: Fraunces Soft and Mukta</SectionHead>
        <div className="flex flex-col gap-3">
          {TYPE_SCALE.map(([token, family, sample]) => (
            <div key={token} className="grid grid-cols-[116px_1fr] items-baseline gap-x-4">
              <p className="text-[length:var(--text-label)] leading-[1.3] text-ink-muted">{token}</p>
              <p
                className={`min-w-0 text-ink ${family === 'display' ? 'font-display font-[560]' : 'font-body'} ${
                  token === 'label' ? 'font-semibold uppercase text-accent-ink' : ''
                } ${token === 'body' ? 'line-clamp-1' : ''} ${token === 'body-lg' ? 'line-clamp-2' : ''} ${family === 'display' ? 'whitespace-nowrap' : ''}`}
                style={{
                  fontSize: `var(--text-${token})`,
                  lineHeight: `var(--text-${token}--line-height)`,
                  letterSpacing: `var(--text-${token}--letter-spacing, normal)`,
                }}
              >
                {sample}
              </p>
            </div>
          ))}
        </div>

        <LampRule className="my-4" />

        {/* Transliteration: what each face covers, and what falls back */}
        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-[116px_1fr] items-baseline gap-x-4">
            <p className="text-[length:var(--text-label)] leading-[1.3] text-ink-muted">Fraunces</p>
            <p className="font-display text-title text-ink">
              {COVERED} <span className="ml-3 text-highlight">ṅ ṁ ṝ</span>
            </p>
          </div>
          <div className="grid grid-cols-[116px_1fr] items-baseline gap-x-4">
            <p className="text-[length:var(--text-label)] leading-[1.3] text-ink-muted">Mukta</p>
            <p className="font-body text-title text-ink">
              {COVERED} ṅ ṝ <span className="ml-3 text-highlight">ṁ</span>
            </p>
          </div>
          <p className="text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
            Letters in the flame colour are not in that face and fall back to another one.
          </p>
        </div>

        {/* The accent face: the Mahamantra, set as the book sets it */}
        <div className={`${panel} mt-4 px-8 py-3 text-center`}>
          <p className={label}>The accent face</p>
          <div className="mt-1 font-accent text-body-lg font-[520] tracking-[0.12em] whitespace-nowrap text-accent-ink">
            {MAHAMANTRA_LINES.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Motifs */}
      <section className="flex min-h-0 flex-col">
        <SectionHead>Motifs</SectionHead>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          <figure className="col-span-2">
            <LampRule />
            <figcaption className="mt-1 text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
              Divider: the bowl lamp
            </figcaption>
          </figure>

          <figure className="row-span-2 flex flex-col items-center">
            <StandingLamp height={372} />
            <figcaption className="mt-1 text-center text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
              Chapter opening: the standing lamp
            </figcaption>
          </figure>

          <figure>
            <div className="flex h-[76px] items-center gap-3">
              <FlameMark size={30} />
              <span className="font-display text-title font-[560] text-ink">{kicker}</span>
            </div>
            <figcaption className="text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
              Heading mark: one flame
            </figcaption>
          </figure>

          <figure>
            <div className="px-6 pt-6 pb-3">
              <PlinthFrame size={56}>
                <div className="h-[150px] rounded-sm border border-line-strong bg-surface-raised" />
              </PlinthFrame>
            </div>
            <figcaption className="mt-4 text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
              Frame: the stepped plinth
            </figcaption>
          </figure>

          <figure>
            <div className="relative isolate h-[150px] overflow-hidden rounded-sm border border-line bg-surface-sunk">
              <MantraWeave fade="none" strength={0.16} />
            </div>
            <figcaption className="mt-1 text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
              Texture: the weave, at double strength (off in high contrast)
            </figcaption>
          </figure>

          <figure>
            <div className="niche-ground flex h-[150px] items-center justify-center rounded-sm">
              <Niche height={124} />
            </div>
            <figcaption className="mt-1 text-[length:var(--text-label)] leading-[1.3] text-ink-muted">
              Empty slot: the unlit niche
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}

function ComponentsSheet() {
  const [pressed, setPressed] = useState(true);
  return (
    <div className="grid h-full grid-cols-[1fr_470px_500px] gap-x-10">
      {/* Chapter header, buttons, photograph */}
      <section className="flex min-h-0 min-w-0 flex-col">
        <SectionHead>Chapter header</SectionHead>
        <header className="relative isolate flex items-center gap-8 overflow-hidden rounded-md border border-line bg-surface-raised py-4 pr-8 pl-6">
          {/* the weave pools behind the lamp and is gone before the title begins */}
          <MantraWeave fade="pool" strength={0.1} className="[--weave-r:170px] [--weave-x:92px] [--weave-y:42%]" />
          <StandingLamp height={216} />
          <div className="min-w-0 flex-1">
            <p className={label}>
              Chapter {chapter.order} of {content.chapters.length}
            </p>
            <h1 className="mt-1 font-display text-display-lg text-ink">{chapter.title}</h1>
            <p className="mt-2 text-body-lg text-ink-muted">{chapter.standfirst}</p>
            <LampRule align="start" className="mt-4 max-w-[520px]" />
          </div>
        </header>

        <div className="mt-5">
          <SectionHead>Buttons: brass means touch</SectionHead>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className={buttonPrimary}>
              Primary action
              <ArrowRight size={26} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <button type="button" className={buttonSecondary}>
              <BookOpen size={26} strokeWidth={2.2} aria-hidden="true" />
              Secondary
            </button>
            <button
              type="button"
              aria-pressed={pressed}
              onClick={() => setPressed((p) => !p)}
              className={buttonSecondary}
            >
              <ArrowLeft size={26} strokeWidth={2.4} aria-hidden="true" />
              Pressed
            </button>
            <button type="button" aria-label="Close" className={buttonIcon}>
              <X size={28} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <span className="inline-flex h-9 items-center rounded-full bg-highlight px-4 text-[length:var(--text-label)] leading-none font-semibold tracking-[0.1em] text-on-accent uppercase">
              Selected
            </span>
          </div>
        </div>

        <div className="mt-5 flex min-h-0 flex-1 flex-col">
          <SectionHead>Photograph: a lit shrine, with a scrim caption</SectionHead>
          <div className="flex min-h-0 flex-1 items-start gap-12 pt-5 pl-6">
            <PlinthFrame size={56} className="w-[380px] shrink-0">
              <div className="shrine">
                <div className="relative aspect-[732/486] overflow-hidden rounded-[2px]">
                  <Media id="bhagavata-bhavanam-hall" displayWidth={380} className="h-full w-full" />
                  <div className="scrim-foot absolute inset-x-0 bottom-0 px-4 pt-10 pb-3">
                    <p className="text-[length:var(--text-label)] leading-[1.3] font-semibold text-ink">{hall.subtitle}</p>
                  </div>
                </div>
              </div>
            </PlinthFrame>
            <div className="min-w-0 flex-1">
              <p className="text-body text-ink-muted">
                Filled slot <span className="font-semibold text-ink">bhagavata-bhavanam-hall</span>: brass rule, a
                breath of maroon, then the picture, with lamp light behind the frame. The caption sits on the scrim at
                the foot, clear of every face.
              </p>
              <div className="mt-4 flex items-center gap-4">
                <button type="button" aria-label="Enlarge the photograph" className={buttonIcon}>
                  <Maximize2 size={26} strokeWidth={2.4} aria-hidden="true" />
                </button>
                <span className={sourcePill}>Book page {hall.pages[0]}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cards */}
      <section className="flex min-h-0 flex-col">
        <SectionHead>Cards: filled and waiting</SectionHead>
        <div className="grid grid-cols-2 gap-5">
          {[
            { feature: hall, id: 'bhagavata-bhavanam-hall' },
            { feature: waiting, id: waiting.media[0]! },
          ].map(({ feature, id }) => (
            <article key={id} className={card}>
              <Media id={id} displayWidth={250} className="h-[170px] w-full border-b-2 border-accent" />
              <div className="flex flex-1 flex-col gap-1.5 px-5 pt-4 pb-4">
                <p className={label}>
                  {feature.chapter === hall.chapter
                    ? `Place ${feature.order} of ${placesInChapter}`
                    : content.chapters.find((c) => c.id === feature.chapter)?.title}
                </p>
                <h3 className="font-display text-title leading-[1.15] font-[540] text-ink">{feature.title}</h3>
                <p className="text-[length:var(--text-label)] leading-[1.35] text-ink-muted">{feature.subtitle}</p>
                <div className="mt-auto flex min-h-[40px] items-center justify-between pt-2 font-semibold text-accent-ink">
                  Open
                  <ArrowRight size={26} strokeWidth={2.4} aria-hidden="true" />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 flex min-h-0 flex-1 flex-col">
          <SectionHead>Media placeholder</SectionHead>
          <Media id={emptySlot} className="min-h-0 w-full flex-1" />
        </div>
      </section>

      {/* Detail panel */}
      <section className="flex min-h-0 flex-col">
        <SectionHead>Detail panel</SectionHead>
        <aside className={`${panel} flex min-h-0 flex-1 flex-col px-8 pt-7 pb-7`}>
          <p className={label}>{chapter.title}</p>
          <h2 className="mt-1 font-display text-headline text-ink">{hall.title}</h2>
          <p className="font-display text-title font-[480] text-accent-ink">{hall.subtitle}</p>
          <p className="mt-3 text-body text-ink">{hall.standfirst}</p>

          <LampRule align="start" className="my-4" />

          <dl className="flex flex-col">
            {hall.timings.map((timing, i) => (
              <div
                key={timing.label}
                className={`flex min-h-[64px] items-center justify-between gap-4 border-t border-line px-3 ${
                  i === 0 ? 'bg-surface-tint shadow-[inset_5px_0_0_var(--color-accent)]' : ''
                }`}
              >
                <dt className="text-body font-medium text-ink">{timing.label}</dt>
                <dd className="text-right text-body font-semibold text-accent-ink">{timing.hours}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4">
            <p className={label}>{hall.facts[1]?.label}</p>
            <p className="text-body-lg text-ink">{hall.facts[1]?.value}</p>
          </div>

          <div className="mt-auto flex items-center justify-between gap-4 pt-4">
            <span className={sourcePill}>Book page {hall.pages[0]}</span>
            <button type="button" className={buttonPrimary}>
              Next place
              <ArrowRight size={26} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}

export default function ThemeSpecimen() {
  const [sheet, setSheet] = useState<Sheet>(params.get('sheet') === 'components' ? 'components' : 'tokens');
  const [high, setHigh] = useState(params.get('contrast') === 'high');

  // A layout effect, so the attribute is set before the swatches measure the tokens.
  useLayoutEffect(() => {
    if (high) document.documentElement.dataset.contrast = 'high';
    else delete document.documentElement.dataset.contrast;
  }, [high]);

  return (
    <div className="sanctum fixed inset-0 flex flex-col overflow-hidden [--lamp-x:78%] [--lamp-y:30%]">
      <header className="flex h-[var(--topbar-height)] shrink-0 items-center gap-4 border-b border-line-strong bg-surface-sunk px-[var(--space-edge)]">
        <FlameMark size={30} />
        <p className="font-display text-title font-[540] text-ink">Sanctum Lamplight</p>
        <p className="ml-4 border-l border-line-strong pl-5 text-body text-ink-muted">Theme specimen, 1920 by 1080</p>
        <nav className="ml-auto flex gap-3">
          {(['tokens', 'components'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sheet === s}
              onClick={() => setSheet(s)}
              className={`${buttonSecondary} min-h-[64px] capitalize`}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={high}
            onClick={() => setHigh((h) => !h)}
            className={`${buttonSecondary} min-h-[64px]`}
          >
            <Contrast size={26} strokeWidth={2.2} aria-hidden="true" />
            Contrast
          </button>
        </nav>
      </header>
      <main className="min-h-0 flex-1 px-[var(--space-edge)] pt-7 pb-8">
        {sheet === 'tokens' ? <TokensSheet mode={high ? 'high' : 'normal'} /> : <ComponentsSheet />}
      </main>
    </div>
  );
}
