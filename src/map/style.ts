/**
 * The map style, built in code from theme tokens. There is no style URL and
 * nothing is fetched from the network: every source is a GeoJSON file under
 * public/geo/ (resolved against the document so it works with `base: './'`)
 * or is generated here. There is no symbol layer, so no glyphs are needed:
 * every word on the map is a DOM label in the theme fonts.
 *
 * Zooms in this file are written for the 1920 x 1080 design canvas and
 * shifted by log2(k) for the real window (k is the UI scale), and every
 * width and radius is multiplied by k. A 4K panel therefore shows exactly
 * the 1080p picture, twice as large, with the unroll at the same moment.
 */
import type { FeatureCollection } from 'geojson';
import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import { graticule } from './geo.ts';
import { withAlpha, type MapTokens } from './tokens.ts';

/**
 * Design-zoom range over which the globe unrolls into a flat map. Tuned so
 * the unroll starts when India is a third of the frame's height and finishes
 * just as India fills it; MapLibre's built-in `globe` preset blends far
 * later (z10 to z12), which is no use here.
 */
export const GLOBE_UNTIL_ZOOM = 2.9;
export const FLAT_FROM_ZOOM = 4.1;

export const LAMPS_SOURCE = 'lamps';
export const ARCS_SOURCE = 'arcs';
export const LAMP_LAYER = 'lamp-core';
/** Three glow layers, one per breathing phase, so the globe glitters out of step. */
export const GLOW_LAYERS = ['lamp-glow-0', 'lamp-glow-1', 'lamp-glow-2'] as const;
export const ARC_LAYERS = ['arcs-glow', 'arcs'] as const;
export const STATE_FOCUS_LAYER = 'state-focus';

const geo = (file: string) => new URL(`geo/${file}`, document.baseURI).href;

export type StyleInput = {
  /** UI scale: window size over the 1920 x 1080 design canvas. */
  k: number;
  lamps: FeatureCollection;
  arcs: FeatureCollection;
  /** ISO codes of countries (other than the home country) to light a little. */
  litCountries: string[];
};

type Num = DataDrivenPropertyValueSpecification<number>;

const lit: ExpressionSpecification = ['boolean', ['feature-state', 'lit'], true];
const clustered: ExpressionSpecification = ['boolean', ['feature-state', 'clustered'], false];
const active: ExpressionSpecification = ['boolean', ['feature-state', 'active'], false];
const bright: ExpressionSpecification = ['boolean', ['feature-state', 'bright'], false];

/** Opacity of a lamp: unlit and merged lamps are not drawn at all. */
export const lampOpacity = (base: number): ExpressionSpecification => [
  'case',
  clustered,
  0,
  ['!', lit],
  0,
  base,
];

/**
 * The arcs' gradient at draw-in progress `p` (0 to 1). Each arc is faint
 * where it leaves India, so the country's outline is not crossed out, and
 * brightest at its head.
 */
export function arcGradient(color: string, p: number): ExpressionSpecification {
  const clear = withAlpha(color, 0);
  if (p <= 0.001) return ['interpolate', ['linear'], ['line-progress'], 0, clear, 1, clear];
  const head = Math.min(p, 1);
  const stops: (number | string)[] = [0, clear];
  const lead = Math.min(0.07, head * 0.5);
  stops.push(lead, withAlpha(color, 0.28));
  if (head < 0.985) {
    stops.push(head, withAlpha(color, 0.95), Math.min(head + 0.012, 0.999), clear, 1, clear);
  } else {
    stops.push(1, withAlpha(color, 0.9));
  }
  return ['interpolate', ['linear'], ['line-progress'], ...stops] as ExpressionSpecification;
}

export function buildStyle(tokens: MapTokens, { k, lamps, arcs, litCountries }: StyleInput): StyleSpecification {
  const shift = Math.log2(k);
  const z = (design: number) => design + shift;

  /** A number that changes with zoom: [designZoom, value] pairs, values in design px. */
  const byZoom = (stops: [number, number][], scale = k): ExpressionSpecification =>
    ['interpolate', ['linear'], ['zoom'], ...stops.flatMap(([zoom, v]) => [z(zoom), v * scale])] as ExpressionSpecification;

  /** As byZoom, with each stop multiplied by a per-lamp factor (zoom must stay the outer expression). */
  const lampSize = (stops: [number, number][], grow: number): Num =>
    [
      'interpolate',
      ['linear'],
      ['zoom'],
      ...stops.flatMap(([zoom, v]) => [z(zoom), ['*', ['case', active, grow, bright, (grow + 1) / 2, 1], v * k]]),
    ] as ExpressionSpecification;

  const globeOnly = byZoom(
    [
      [GLOBE_UNTIL_ZOOM, 1],
      [FLAT_FROM_ZOOM - 0.25, 0],
    ],
    1,
  );

  return {
    version: 8,
    projection: {
      type: [
        'interpolate',
        ['linear'],
        ['zoom'],
        z(GLOBE_UNTIL_ZOOM),
        'vertical-perspective',
        z(FLAT_FROM_ZOOM),
        'mercator',
      ],
    },
    sources: {
      graticule: { type: 'geojson', data: graticule(20) },
      land: { type: 'geojson', data: geo('land.json') },
      world: { type: 'geojson', data: geo('world.json') },
      india: { type: 'geojson', data: geo('india.json') },
      states: { type: 'geojson', data: geo('india-states.json') },
      'country-borders': { type: 'geojson', data: geo('country-borders.json') },
      'state-borders': { type: 'geojson', data: geo('state-borders.json') },
      'district-borders': { type: 'geojson', data: geo('tn-district-borders.json') },
      'india-outline': { type: 'geojson', data: geo('india-outline.json') },
      [ARCS_SOURCE]: { type: 'geojson', data: arcs, lineMetrics: true },
      [LAMPS_SOURCE]: { type: 'geojson', data: lamps, promoteId: 'id' },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': tokens.ocean } },
      {
        id: 'graticule',
        type: 'line',
        source: 'graticule',
        maxzoom: z(FLAT_FROM_ZOOM),
        paint: { 'line-color': tokens.graticule, 'line-width': 1 * k, 'line-opacity': globeOnly },
      },
      {
        id: 'land',
        type: 'fill',
        source: 'land',
        paint: { 'fill-color': tokens.land, 'fill-outline-color': withAlpha(tokens.border, 0.55) },
      },
      {
        // Countries that have centres stand a little nearer the lamp than the rest.
        id: 'countries-lit',
        type: 'fill',
        source: 'world',
        filter: ['in', ['get', 'iso'], ['literal', litCountries]],
        paint: { 'fill-color': tokens.india, 'fill-opacity': 0.32, 'fill-antialias': false },
      },
      { id: 'india', type: 'fill', source: 'india', paint: { 'fill-color': tokens.india } },
      {
        // Relief: the bronze lightens towards the boundary, so India is not a flat fill.
        id: 'india-relief',
        type: 'line',
        source: 'india-outline',
        // Round joins, and a blur well under the width: otherwise every headland and islet throws spikes.
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': tokens.region,
          'line-width': byZoom([
            [2, 5],
            [4.2, 26],
            [7, 70],
          ]),
          'line-blur': byZoom([
            [2, 3.0],
            [4.2, 15.6],
            [7, 42.0],
          ]),
          'line-opacity': 0.42,
        },
      },
      {
        id: STATE_FOCUS_LAYER,
        type: 'fill',
        source: 'states',
        filter: ['==', ['get', 'name'], ''],
        paint: { 'fill-color': tokens.region, 'fill-opacity': 0.6, 'fill-antialias': false },
      },
      {
        id: 'country-borders',
        type: 'line',
        source: 'country-borders',
        paint: {
          'line-color': tokens.border,
          'line-width': byZoom([
            [1, 0.5],
            [6, 1.2],
          ]),
          'line-opacity': 0.6,
        },
      },
      {
        id: 'district-borders',
        type: 'line',
        source: 'district-borders',
        minzoom: z(5.6),
        paint: {
          'line-color': tokens['border-minor'],
          'line-width': 0.8 * k,
          'line-opacity': byZoom(
            [
              [5.6, 0],
              [6.6, 0.38],
            ],
            1,
          ),
        },
      },
      {
        id: 'state-borders',
        type: 'line',
        source: 'state-borders',
        minzoom: z(3.1),
        paint: {
          'line-color': tokens['border-minor'],
          'line-width': byZoom([
            [3, 0.5],
            [6, 1.3],
          ]),
          'line-opacity': byZoom(
            [
              [3.1, 0],
              [4.2, 0.62],
            ],
            1,
          ),
        },
      },
      {
        id: 'india-outline-bloom',
        type: 'line',
        source: 'india-outline',
        // Round joins, and a blur well under the width: otherwise every headland and islet throws spikes.
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': tokens['pin-glow'],
          'line-width': byZoom([
            [2, 7],
            [4.2, 18],
            [7, 30],
          ]),
          'line-blur': byZoom([
            [2, 4.2],
            [4.2, 10.8],
            [7, 18.0],
          ]),
          'line-opacity': 0.4,
        },
      },
      {
        id: 'india-outline-glow',
        type: 'line',
        source: 'india-outline',
        // Round joins, and a blur well under the width: otherwise every headland and islet throws spikes.
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': tokens['india-outline'],
          'line-width': byZoom([
            [2, 2.5],
            [6, 6],
          ]),
          'line-blur': byZoom([
            [2, 1.4],
            [6, 3],
          ]),
          'line-opacity': 0.55,
        },
      },
      {
        id: 'india-outline',
        type: 'line',
        source: 'india-outline',
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': tokens['india-outline'],
          'line-width': byZoom([
            [2, 0.9],
            [6, 2],
          ]),
        },
      },

      // Arcs from India to the centres abroad: ornament for the globe, gone once it is flat.
      {
        id: ARC_LAYERS[0],
        type: 'line',
        source: ARCS_SOURCE,
        maxzoom: z(FLAT_FROM_ZOOM),
        layout: { 'line-cap': 'round' },
        paint: {
          'line-width': 6 * k,
          'line-blur': 5 * k,
          'line-opacity': byZoom(
            [
              [GLOBE_UNTIL_ZOOM, 0.3],
              [FLAT_FROM_ZOOM - 0.2, 0],
            ],
            1,
          ),
          'line-gradient': arcGradient(tokens.arc, 0),
        },
      },
      {
        id: ARC_LAYERS[1],
        type: 'line',
        source: ARCS_SOURCE,
        maxzoom: z(FLAT_FROM_ZOOM),
        layout: { 'line-cap': 'round' },
        paint: {
          'line-width': 1.3 * k,
          'line-opacity': byZoom(
            [
              [GLOBE_UNTIL_ZOOM, 0.85],
              [FLAT_FROM_ZOOM - 0.2, 0],
            ],
            1,
          ),
          'line-gradient': arcGradient(tokens.arc, 0),
        },
      },

      // Centres: a soft halo, then a bright core. On the globe they are bare
      // points of light; on the flat map each gains a dark ring so it reads
      // as a thing to touch.
      ...GLOW_LAYERS.map((id, phase) => ({
        id,
        type: 'circle' as const,
        source: LAMPS_SOURCE,
        filter: ['==', ['get', 'phase'], phase] as ExpressionSpecification,
        paint: {
          'circle-color': tokens['pin-glow'],
          'circle-radius': lampSize(
            [
              [2.2, 9],
              [4.2, 19],
              [7, 25],
            ],
            1.5,
          ),
          'circle-blur': 1,
          'circle-opacity': lampOpacity(0.9),
        },
      })),
      {
        id: LAMP_LAYER,
        type: 'circle',
        source: LAMPS_SOURCE,
        paint: {
          'circle-color': ['case', active, tokens['pin-active'], tokens.pin],
          'circle-radius': lampSize(
            [
              [2.2, 2.4],
              [4.2, 6.5],
              [7, 9],
            ],
            1.3,
          ),
          'circle-opacity': lampOpacity(1),
          'circle-stroke-color': tokens['label-halo'],
          // The dark ring arrives with the numbered discs, at the end of the fly-in; until then lamps are bare light.
          'circle-stroke-width': byZoom([
            [3.85, 0],
            [4.5, 2.2],
          ]),
          'circle-stroke-opacity': lampOpacity(1),
        },
      },
    ],
  };
}
