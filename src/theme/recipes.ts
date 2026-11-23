/**
 * Class recipes for the Sanctum Lamplight controls and containers, so the
 * story shell and the chapters compose one definition instead of retyping
 * utility strings. Tokens only; see docs/DESIGN.md, "Components" and
 * "Layout standard".
 *
 * The rule they encode: brass means touch. A filled brass plate is the one
 * main action on a screen; a brass outline is every other action; cream is
 * only ever read.
 */

/** How a pressed thing answers: one scale for every control, tile and chip. */
const press = 'duration-fast ease-standard active:scale-[0.98]';

const buttonBase =
  'touch-target relative inline-flex min-h-control items-center justify-center gap-3.5 rounded-md px-8 ' +
  `font-body text-body font-semibold leading-none whitespace-nowrap transition-[transform,background-color,border-color] ${press} ` +
  // the inner keyline of a beaten plate
  'after:pointer-events-none after:absolute after:inset-[5px] after:rounded-sm after:border';

/** The one main action on a screen: a brass plate. */
export const buttonPrimary = `${buttonBase} bg-accent-strong text-on-accent shadow-2 after:border-on-accent/45 active:bg-accent`;

/** Every other action: a brass outline on maroon wood. */
export const buttonSecondary =
  `${buttonBase} border-2 border-line-strong bg-surface-raised text-accent-ink shadow-1 ` +
  'after:inset-[4px] after:border-line-strong/45 active:border-accent active:bg-surface-tint ' +
  'aria-pressed:border-accent aria-pressed:bg-surface-tint';

/** A round control that carries only an icon (close, zoom, previous). Give it an aria-label. */
export const buttonIcon =
  'touch-target inline-flex h-control w-control shrink-0 items-center justify-center rounded-full border-2 ' +
  `border-line-strong bg-surface-raised text-accent-ink shadow-1 transition-[transform,background-color] ${press} active:bg-surface-tint`;

/** A card: photograph on top with a brass rule under it, title plate below. Its body takes `p-card` or `p-tile`. */
export const card =
  'relative flex flex-col overflow-hidden rounded-md border border-line-strong bg-surface-raised shadow-2';

/** A panel: facts, timings, a detail drawer. Lit from above: only the top edge is brass. Padded with `p-card`. */
export const panel = 'relative rounded-md border border-line border-t-line-strong bg-surface-raised shadow-2';

/**
 * A tile that is touched and is not a card with a photograph on top: a door,
 * a code, a figure that leads somewhere. The brass outline of a secondary
 * button at the size of a container.
 */
export const tile =
  'relative flex rounded-md border-2 border-line-strong bg-surface-raised text-left shadow-1 ' +
  `transition-[transform,background-color,border-color] ${press} active:border-accent active:bg-surface-tint ` +
  'aria-pressed:border-accent aria-pressed:bg-surface-tint';

/** A touched card (photograph on top) answers a press the same way a tile does. */
export const cardPress = `text-left transition-[transform,background-color,border-color] ${press} active:border-accent active:bg-surface-tint`;

/** A row of a list that can be touched: at least 72 px, lit when pressed. The `li` round it carries `rowRule`. */
export const row =
  'relative flex min-h-row w-full items-center gap-4 px-2 py-1.5 text-left transition-colors duration-fast ease-standard enabled:active:bg-surface-tint';

/** The hairline under each row of a list. */
export const rowRule = 'border-b border-line';

/** The frame of a small photograph that opens the Lightbox. */
export const thumb =
  `block shrink-0 rounded-sm border border-line-strong p-1.5 shadow-1 transition-transform ${press}`;

/** The sign that a picture or a code enlarges. Read, not touched: the whole figure is the button. */
export const enlargeMark =
  'grid h-mark w-mark shrink-0 place-items-center rounded-full border-2 border-line-strong bg-surface-raised text-accent-ink shadow-1';

/** Selection is never colour alone: the lit row, tile or chip also carries this brass bar. */
export const selectedBar = 'absolute inset-y-0 left-0 w-bar bg-accent';

/** The small capital line above a title or a fact. Gold, never smaller. */
export const label = 'font-body text-label font-semibold uppercase text-accent-ink';

/** A caption or a second line: sentence case, quiet. */
export const caption = 'text-caption text-ink-muted';

/** The three sizes a figure is set in, and no others. */
export const numeral = {
  stage: 'font-display text-numeral font-[560] text-accent-ink numerals',
  large: 'font-display text-display-xl leading-none font-[560] text-accent-ink numerals',
  panel: 'font-display text-display-lg leading-none font-[560] text-accent-ink numerals',
} as const;

/** A page reference or a count: a quiet outlined pill, not a control. */
export const sourcePill =
  'inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-caption ' +
  'font-medium leading-none whitespace-nowrap text-ink-muted';
