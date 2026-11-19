/**
 * Class recipes for the Sanctum Lamplight controls and containers, so the
 * story shell and the chapters compose one definition instead of retyping
 * utility strings. Tokens only; see docs/DESIGN.md, "Components".
 *
 * The rule they encode: brass means touch. A filled brass plate is the one
 * main action on a screen; a brass outline is every other action; cream is
 * only ever read.
 */

const buttonBase =
  'touch-target relative inline-flex min-h-[72px] items-center justify-center gap-3.5 rounded-md px-8 ' +
  'font-body text-body font-semibold leading-none whitespace-nowrap ' +
  'transition-[transform,background-color,border-color] duration-fast ease-standard active:scale-[0.98] ' +
  // the inner keyline of a beaten plate
  'after:pointer-events-none after:absolute after:inset-[5px] after:rounded-sm after:border';

/** The one main action on a screen: a brass plate. */
export const buttonPrimary = `${buttonBase} bg-accent-strong text-on-accent shadow-2 after:border-on-accent/45 active:bg-accent`;

/** Every other action: a brass outline on maroon wood. */
export const buttonSecondary =
  `${buttonBase} border-2 border-line-strong bg-surface-raised text-accent-ink shadow-1 ` +
  'after:inset-[4px] after:border-line-strong/45 active:border-accent active:bg-surface-tint ' +
  'aria-pressed:border-accent aria-pressed:bg-surface-tint';

/** A round control that carries only an icon (close, zoom, enlarge). Give it an aria-label. */
export const buttonIcon =
  'touch-target inline-flex h-[68px] w-[68px] items-center justify-center rounded-full border-2 ' +
  'border-line-strong bg-surface-raised text-accent-ink shadow-1 ' +
  'transition-[transform,background-color] duration-fast ease-standard active:scale-[0.96] active:bg-surface-tint';

/** A card: photograph on top with a brass rule under it, title plate below. */
export const card =
  'relative flex flex-col overflow-hidden rounded-md border border-line-strong bg-surface-raised shadow-2';

/** A panel: facts, timings, a detail drawer. Lit from above: only the top edge is brass. */
export const panel = 'relative rounded-md border border-line border-t-line-strong bg-surface-raised shadow-2';

/** The small capital line above a title or a fact. Gold, never smaller. */
export const label = 'font-body text-label font-semibold uppercase text-accent-ink';

/** A page reference or a count: a quiet outlined pill, not a control. */
export const sourcePill =
  'inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-[length:var(--text-label)] ' +
  'font-medium leading-none whitespace-nowrap text-ink-muted';
