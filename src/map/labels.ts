/**
 * The words on the map that are not centres: where each sits, over which
 * zooms it may show, and how much it matters. They are DOM labels in the
 * theme fonts. One pass in MapStage lays out every label on the map in a
 * fixed order of priority and hides whatever would touch something more
 * important, so nothing here needs placing by hand around the lamps.
 *
 * Country anchors are label positions only; they are not data about any
 * centre. State and district names sit on points computed from their own
 * outlines (places.json). Zooms are in the units of the 1920 x 1080 design
 * canvas.
 */
import type { LonLat } from './geo.ts';
import { countries, t, type MapLayer } from './model.ts';
import type { Box, Places } from './places.ts';

export type LabelKind = 'home' | 'home-small' | 'country' | 'neighbour' | 'state' | 'district' | 'sea';

export type PlaceLabel = {
  id: string;
  text: string;
  kind: LabelKind;
  coords: LonLat;
  /** Offset of the label's centre from the anchor, in design px. */
  dx: number;
  dy: number;
  /** May show while from <= zoom < to. */
  from: number;
  to: number;
};

/**
 * The order in which labels claim their ground. Earlier ones are placed
 * first; a later one that would touch any of them is not drawn.
 */
export const LABEL_ORDER = ['state', 'district', 'home', 'home-small', 'country', 'neighbour', 'sea'] as const satisfies readonly LabelKind[];

type Anchor = { coords: LonLat; dx?: number; dy?: number };

/** Countries that have centres, by the name the content uses. Others fall back to the mean of their centres. */
const COUNTRY_ANCHORS: Record<string, Anchor> = {
  India: { coords: [79.3, 22.4] },
  USA: { coords: [-99, 41.5] },
  Canada: { coords: [-107, 58.5] },
  Australia: { coords: [134, -24.5] },
  'New Zealand': { coords: [174.7, -36.8], dy: 36 },
  Fiji: { coords: [178.4, -18.1], dy: -34 },
  Malaysia: { coords: [101.5, 3], dy: -34 },
  Singapore: { coords: [103.8, 1.3], dy: 34 },
};

/** ISO codes of the countries in public/geo/world.json, to light the ones that have centres and to frame them. */
export const COUNTRY_ISO: Record<string, string> = {
  USA: 'USA',
  Canada: 'CAN',
  Australia: 'AUS',
  'New Zealand': 'NZL',
  Fiji: 'FJI',
  Malaysia: 'MYS',
  Singapore: 'SGP',
};

/** The frame that shows a country's land: India's own extent, or the country's main landmasses. */
export function countryBox(name: string, home: string | null, places: Places | null): Box | null {
  if (!places) return null;
  if (name === home && name === 'India') return places.india.extent;
  const iso = COUNTRY_ISO[name];
  return (iso && places.countries[iso]?.box) || null;
}

export const stateBox = (name: string, places: Places | null): Box | null =>
  places?.states.find((s) => s.name === name)?.box ?? null;

const NEIGHBOURS: { key: string; coords: LonLat }[] = [
  { key: 'map.place.afghanistan', coords: [65.5, 33.6] },
  { key: 'map.place.pakistan', coords: [68.6, 29.2] },
  { key: 'map.place.china', coords: [90, 33.4] },
  { key: 'map.place.nepal', coords: [84.1, 28.5] },
  { key: 'map.place.bhutan', coords: [90.4, 27.45] },
  { key: 'map.place.bangladesh', coords: [90.2, 23.9] },
  { key: 'map.place.myanmar', coords: [96.3, 21.2] },
  { key: 'map.place.sriLanka', coords: [80.75, 7.6] },
];

const SEAS: { key: string; coords: LonLat }[] = [
  { key: 'map.place.arabianSea', coords: [64.2, 14.6] },
  { key: 'map.place.bayOfBengal', coords: [89.4, 14.4] },
  { key: 'map.place.indianOcean', coords: [78.5, 0.6] },
];

const mean = (points: LonLat[]): LonLat => [
  points.reduce((a, p) => a + p[0], 0) / points.length,
  points.reduce((a, p) => a + p[1], 0) / points.length,
];

/** Where reference names begin: states once India more than fills the frame, districts at the state level. */
export const STATE_NAMES_FROM = 4.95;
export const DISTRICT_NAMES_FROM = 6.2;

export function buildPlaceLabels(layer: MapLayer, places: Places | null): PlaceLabel[] {
  const labels: PlaceLabel[] = [];
  const add = (id: string, text: string, kind: LabelKind, anchor: Anchor, from: number, to: number) =>
    labels.push({ id, text, kind, coords: anchor.coords, dx: anchor.dx ?? 0, dy: anchor.dy ?? 0, from, to });

  const named = countries(layer.items);
  for (const { name } of named) {
    const own = layer.items.filter((i) => i.country === name).map((i) => i.coords);
    const anchor = COUNTRY_ANCHORS[name] ?? { coords: mean(own), dy: -34 };
    if (name === layer.home) {
      add(`home-small:${name}`, name, 'home-small', anchor, 0, 3.35);
      add(`home:${name}`, name, 'home', anchor, 3.35, STATE_NAMES_FROM);
    } else {
      add(`country:${name}`, name, 'country', anchor, 0, 7.6);
    }
  }

  // The neighbours, the seas and the reference names are drawn around India; they belong to any layer whose home it is.
  if (layer.home === 'India') {
    for (const n of NEIGHBOURS) add(n.key, t(n.key), 'neighbour', { coords: n.coords }, 3.75, 6.6);
    for (const s of SEAS) add(s.key, t(s.key), 'sea', { coords: s.coords }, 3.75, 6.4);
    if (places) {
      // Names exactly as the Survey of India data gives them.
      for (const s of places.states) add(`state:${s.name}`, s.name, 'state', { coords: s.point }, STATE_NAMES_FROM, 99);
      for (const d of places.districts) add(`district:${d.name}`, t('label.district', { name: d.name }), 'district', { coords: d.point }, DISTRICT_NAMES_FROM, 99);
    }
  }

  // A lone island country needs a sea round it to say where it is. The label hangs below the land's own box.
  const fiji = named.some((g) => g.name === 'Fiji') ? places?.countries.FJI?.box : undefined;
  if (fiji) {
    add('map.place.southPacific', t('map.place.southPacific'), 'sea', { coords: [(fiji[0] + fiji[2]) / 2, fiji[1] - 0.75] }, 4.4, 99);
  }
  return labels;
}
