/**
 * The art-directed labels: where each one sits and over which zooms it shows.
 * These are DOM labels in the theme fonts, placed by hand so that none sits
 * on a lamp. Positions are label anchors only; they are not data about any
 * centre. Zooms are in the units of the 1920 x 1080 design canvas.
 */
import type { LonLat } from './geo.ts';
import { countries, statesOf, t, type MapLayer } from './model.ts';

export type LabelKind = 'home' | 'home-small' | 'country' | 'neighbour' | 'state' | 'sea';

export type PlaceLabel = {
  id: string;
  text: string;
  kind: LabelKind;
  coords: LonLat;
  /** Which edge of the text sits on the anchor. */
  align: 'center' | 'start' | 'end';
  /** Offset from the anchor in design px. */
  dx: number;
  dy: number;
  /** Shown while from <= zoom < to. */
  from: number;
  to: number;
};

type Anchor = { coords: LonLat; align?: PlaceLabel['align']; dx?: number; dy?: number };

/** Countries that have centres, by the name the content uses. Others fall back to the mean of their centres. */
const COUNTRY_ANCHORS: Record<string, Anchor> = {
  India: { coords: [79.3, 22.4] },
  USA: { coords: [-99, 41.5] },
  Canada: { coords: [-107, 58.5] },
  Australia: { coords: [134, -24.5] },
  'New Zealand': { coords: [174.7, -36.8], dy: 34 },
  Fiji: { coords: [178.4, -18.1], dy: -30 },
  Malaysia: { coords: [101.5, 3], align: 'end', dx: -16, dy: -18 },
  Singapore: { coords: [103.8, 1.3], align: 'start', dx: 16, dy: 18 },
};

/** Crowded southern states are labelled just off their coast, as an atlas does. */
const STATE_ANCHORS: Record<string, Anchor> = {
  'Tamil Nadu': { coords: [80.55, 10.35], align: 'start' },
  Karnataka: { coords: [76.4, 16.9] },
  Kerala: { coords: [75.75, 10.2], align: 'end' },
};

/** ISO codes of the countries in public/geo/world.json, to light the ones that have centres. */
export const COUNTRY_ISO: Record<string, string> = {
  USA: 'USA',
  Canada: 'CAN',
  Australia: 'AUS',
  'New Zealand': 'NZL',
  Fiji: 'FJI',
  Malaysia: 'MYS',
  Singapore: 'SGP',
};

/** The frame that shows the whole of a country, where fitting its centres would not (India's are all in the south). */
export const COUNTRY_BOUNDS: Record<string, [LonLat, LonLat]> = {
  India: [
    [68.1, 6.7],
    [97.4, 37.1],
  ],
};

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

export function buildPlaceLabels(layer: MapLayer): PlaceLabel[] {
  const labels: PlaceLabel[] = [];
  const add = (id: string, text: string, kind: LabelKind, anchor: Anchor, from: number, to: number) =>
    labels.push({
      id,
      text,
      kind,
      coords: anchor.coords,
      align: anchor.align ?? 'center',
      dx: anchor.dx ?? 0,
      dy: anchor.dy ?? 0,
      from,
      to,
    });

  for (const { name } of countries(layer.items)) {
    const own = layer.items.filter((i) => i.country === name).map((i) => i.coords);
    const anchor = COUNTRY_ANCHORS[name] ?? { coords: mean(own), dy: -30 };
    if (name === layer.home) {
      add(`home-small:${name}`, name, 'home-small', anchor, 0, 3.35);
      add(`home:${name}`, name, 'home', anchor, 3.35, 5.7);
    } else {
      add(`country:${name}`, name, 'country', anchor, 0, 5.6);
    }
  }
  if (layer.home) {
    for (const { name } of statesOf(layer.items, layer.home)) {
      const own = layer.items.filter((i) => i.state === name).map((i) => i.coords);
      add(`state:${name}`, name, 'state', STATE_ANCHORS[name] ?? { coords: mean(own), dy: -34 }, 3.95, 6.2);
    }
  }
  // The neighbours and seas are drawn around India; they belong to any layer whose home it is.
  if (layer.home && COUNTRY_BOUNDS[layer.home]) {
    for (const n of NEIGHBOURS) add(n.key, t(n.key), 'neighbour', { coords: n.coords }, 3.75, 6.2);
    for (const s of SEAS) add(s.key, t(s.key), 'sea', { coords: s.coords }, 3.75, 6);
  }
  return labels;
}
