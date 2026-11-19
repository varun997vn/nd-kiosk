/**
 * Reads the map roles of the theme (docs/tokens.md) from CSS custom
 * properties, so the map restyles with the theme and with high contrast.
 * Motion is read the same way: camera moves use the theme's easing curve and
 * its slow duration, never numbers of their own.
 */
export const MAP_TOKEN_NAMES = [
  'space',
  'ocean',
  'land',
  'india',
  'region',
  'border',
  'border-minor',
  'india-outline',
  'label',
  'label-halo',
  'pin',
  'pin-active',
  'pin-glow',
  'arc',
  'graticule',
] as const;

export type MapTokenName = (typeof MAP_TOKEN_NAMES)[number];
export type MapTokens = Record<MapTokenName, string>;

export function readMapTokens(root: HTMLElement = document.documentElement): MapTokens {
  const styles = getComputedStyle(root);
  const tokens = {} as MapTokens;
  for (const name of MAP_TOKEN_NAMES) {
    const value = styles.getPropertyValue(`--map-${name}`).trim();
    if (!value) throw new Error(`Theme is missing --map-${name} (see docs/tokens.md)`);
    tokens[name] = value;
  }
  return tokens;
}

/** Any other theme variable, for the few places that must hand a colour to a library. */
export function readToken(name: string, root: HTMLElement = document.documentElement): string {
  return getComputedStyle(root).getPropertyValue(name).trim();
}

let probe: CanvasRenderingContext2D | null = null;

/**
 * A token colour at another opacity, as an `rgba()` string. The browser does
 * the parsing (one pixel on a 2D canvas), so any CSS colour syntax a token
 * may use is understood. The token's own alpha is multiplied by `alpha`.
 */
export function withAlpha(color: string, alpha: number): string {
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!probe) return color;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  const own = (a ?? 255) / 255;
  // Un-premultiplied read-back loses precision at low alpha; tokens are opaque or nearly so.
  return `rgba(${r}, ${g}, ${b}, ${Math.round(own * alpha * 1000) / 1000})`;
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A duration token in milliseconds (`--duration-slow`). Collapses to 1 under reduced motion, as the token does. */
export function readDuration(name: string): number {
  const raw = readToken(name);
  const value = parseFloat(raw);
  if (!Number.isFinite(value)) return 0;
  return raw.endsWith('ms') ? value : value * 1000;
}

/**
 * An easing token (`--ease-standard`) as a function of time, for MapLibre's
 * camera. Solves the cubic bezier by bisection; falls back to the identity if
 * the token is not a cubic-bezier().
 */
export function readEasing(name: string): (t: number) => number {
  const match = /cubic-bezier\(([^)]+)\)/.exec(readToken(name));
  const p = match?.[1]?.split(',').map((n) => parseFloat(n));
  if (!p || p.length !== 4 || p.some((n) => !Number.isFinite(n))) return (t) => t;
  const [x1, y1, x2, y2] = p as [number, number, number, number];
  const bez = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i += 1) {
      const mid = (lo + hi) / 2;
      if (bez(x1, x2, mid) < t) lo = mid;
      else hi = mid;
    }
    return bez(y1, y2, (lo + hi) / 2);
  };
}
