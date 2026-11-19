/**
 * Reads the map roles of the theme (docs/tokens.md) from CSS custom
 * properties, so the map restyles with the theme and with high contrast.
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
