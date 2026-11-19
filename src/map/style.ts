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
  LayerSpecification,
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
/** Numbered discs replace merged lamps from here: the last moments of the fly-in to India. */
export const DISCS_FROM_ZOOM = 3.85;
/** Where India has more than filled the frame and a state is the subject. The India glow is half as wide by here. */
export const STATE_LEVEL_ZOOM = 5.3;

/** The home globe's zoom, where lamps are at their smallest. */
export const WORLD_ZOOM = 2.55;
const WORLD_LAMPS_ZOOM = WORLD_ZOOM;

export const LAMPS_SOURCE = 'lamps';
export const ARCS_SOURCE = 'arcs';
export const LAMP_LAYER = 'lamp-core';
/** Three glow layers, one per breathing phase, so the globe glitters out of step. */
export const GLOW_LAYERS = ['lamp-glow-0', 'lamp-glow-1', 'lamp-glow-2'] as const;
export const ARC_LAYERS = ['arcs-glow', 'arcs'] as const;
export const STATE_FOCUS_LAYERS = ['state-focus', 'state-focus-border'] as const;
/** Every other state of India while one is chosen. */
export const STATE_VEIL_LAYER = 'state-veil';

const geo = (file: string) => new URL(`geo/${file}`, document.baseURI).href;

export type StyleInput = {
  /** UI scale: window size over the 1920 x 1080 design canvas. */
  k: number;
  lamps: FeatureCollection;
  arcs: FeatureCollection;
  /** ISO codes of countries (other than the home country) to light a little. */
  litCountries: string[];
  /** The theme's glow multiplier (--glow-opacity). 0 in high contrast: no glow is drawn anywhere on the map. */
  glow: number;
};

type Num = DataDrivenPropertyValueSpecification<number>;

const lit: ExpressionSpecification = ['boolean', ['feature-state', 'lit'], true];
const clustered: ExpressionSpecification = ['boolean', ['feature-state', 'clustered'], false];
const active: ExpressionSpecification = ['boolean', ['feature-state', 'active'], false];
const bright: ExpressionSpecification = ['boolean', ['feature-state', 'bright'], false];
const dim: ExpressionSpecification = ['boolean', ['feature-state', 'dim'], false];
const abroad: ExpressionSpecification = ['boolean', ['get', 'abroad'], false];

/** How strongly a lamp outside the chosen state, or one that has slid under a panel, is drawn. */
export const DIM = 0.35;

/** Opacity of a lamp's disc: unlit and merged lamps are not drawn at all, set-aside ones are drawn faintly. */
export const lampOpacity = (base: number): ExpressionSpecification => [
  'case',
  clustered,
  0,
  ['!', lit],
  0,
  ['all', dim, ['!', active]],
  base * DIM,
  base,
];

/** Opacity of a lamp's halo. A set-aside lamp has none: it must not compete with the lamps that are the subject. */
export const haloOpacity = (base: number): ExpressionSpecification => [
  'case',
  clustered,
  0,
  ['!', lit],
  0,
  ['all', dim, ['!', active]],
  0,
  base,
];

/** The far end of an arc is drawn at this strength; the Indian end at none. */
const ARC_HEAD = 0.7;
/** Up to here along its length an arc is not drawn at all, so nothing crosses India. */
const ARC_CLEAR_UNTIL = 0.16;

/**
 * An arc's gradient at draw-in progress `p` (0 to 1). Each arc is clear
 * where it leaves India and strengthens steadily to its far end, so it reads
 * as arriving at a centre, not as a ray leaving India. `from` moves the
 * clear stretch further out (the wide glow layer starts well out at sea).
 */
export function arcGradient(color: string, p: number, from = ARC_CLEAR_UNTIL, strength = ARC_HEAD): ExpressionSpecification {
  const clear = withAlpha(color, 0);
  if (p <= from + 0.02) return ['interpolate', ['linear'], ['line-progress'], 0, clear, 1, clear];
  const head = Math.min(p, 1);
  const at = withAlpha(color, strength * ((head - from) / (1 - from)));
  const stops: (number | string)[] = [0, clear, from, clear];
  if (head < 0.985) stops.push(head, at, Math.min(head + 0.012, 0.999), clear, 1, clear);
  else stops.push(1, withAlpha(color, strength));
  return ['interpolate', ['linear'], ['line-progress'], ...stops] as ExpressionSpecification;
}

export function buildStyle(tokens: MapTokens, { k, lamps, arcs, litCountries, glow }: StyleInput): StyleSpecification {
  const shift = Math.log2(k);
  const z = (design: number) => design + shift;

  /** A number that changes with zoom: [designZoom, value] pairs, values in design px. */
  const byZoom = (stops: [number, number][], scale = k): ExpressionSpecification =>
    ['interpolate', ['linear'], ['zoom'], ...stops.flatMap(([zoom, v]) => [z(zoom), v * scale])] as ExpressionSpecification;

  /**
   * A lamp's radius by zoom, in design px (zoom must stay the outer expression). On the globe a
   * lamp abroad is drawn a little larger than one at home, so a single centre in Fiji is as easy
   * to find as the crowd in southern India; on the flat map every lamp is the same size.
   */
  const lampSize = (stops: [number, number, number][], grow: number): Num =>
    [
      'interpolate',
      ['linear'],
      ['zoom'],
      ...stops.flatMap(([zoom, home, away]) => [
        z(zoom),
        ['*', ['case', active, grow, bright, (grow + 1) / 2, 1], ['case', abroad, away * k, home * k]],
      ]),
    ] as ExpressionSpecification;

  const globeOnly = byZoom(
    [
      [GLOBE_UNTIL_ZOOM, 1],
      [FLAT_FROM_ZOOM - 0.25, 0],
    ],
    1,
  );

  /**
   * India's glow: three soft lines stacked on the simplified mainland line (india-glow.json),
   * round-joined, each blurred by less than half its width so no corner can throw a spike.
   * Widths are for the India level; they are narrower on the globe and half as wide by the
   * state level. The islands have no glow at all: on this map a point of light is a centre.
   */
  const glowLine = (id: string, width: number, opacity: number): LayerSpecification => ({
    id,
    type: 'line',
    source: 'india-glow',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': tokens['india-outline'],
      'line-width': byZoom([
        [2.4, width * 0.4],
        [FLAT_FROM_ZOOM, width],
        [STATE_LEVEL_ZOOM + 1, width * 0.5],
      ]),
      'line-blur': byZoom([
        [2.4, width * 0.4 * 0.45],
        [FLAT_FROM_ZOOM, width * 0.45],
        [STATE_LEVEL_ZOOM + 1, width * 0.5 * 0.45],
      ]),
      'line-opacity': opacity * glow,
    },
  });

  /** An arc is shown only while its far end faces the viewer (`vis`, set by MapStage as the globe turns). */
  const arcOpacity = (strength: number): ExpressionSpecification =>
    [
      'interpolate',
      ['linear'],
      ['zoom'],
      z(GLOBE_UNTIL_ZOOM),
      ['*', ['number', ['feature-state', 'vis'], 0], strength],
      z(FLAT_FROM_ZOOM - 0.2),
      0,
    ] as ExpressionSpecification;

  const layers: LayerSpecification[] = [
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
      // The chosen state, lit.
      id: STATE_FOCUS_LAYERS[0],
      type: 'fill',
      source: 'states',
      filter: ['==', ['get', 'name'], ''],
      paint: { 'fill-color': tokens.region, 'fill-antialias': false },
    },
    {
      // The rest of India steps back towards the umber of other land while a state is the subject,
      // so the chosen state reads as lit from two metres and not only by a slightly paler fill.
      id: STATE_VEIL_LAYER,
      type: 'fill',
      source: 'states',
      filter: ['==', ['get', 'name'], ''],
      paint: { 'fill-color': tokens.land, 'fill-opacity': 0.55, 'fill-antialias': false },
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
        'line-opacity': glow > 0 ? 0.6 : 1,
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
            [6.6, 0.34],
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
      // The chosen state's own border, at full strength.
      id: STATE_FOCUS_LAYERS[1],
      type: 'line',
      source: 'states',
      filter: ['==', ['get', 'name'], ''],
      layout: { 'line-join': 'round' },
      paint: { 'line-color': tokens['border-minor'], 'line-width': 2 * k },
    },
    ...(glow > 0
      ? [glowLine('india-glow-wide', 22, 0.08), glowLine('india-glow-mid', 12, 0.18), glowLine('india-glow-near', 6, 0.35)]
      : []),
    {
      // Island coasts: the exact outline, drawn quietly so that no atoll can be mistaken for a lamp.
      id: 'india-outline-islands',
      type: 'line',
      source: 'india-outline',
      filter: ['==', ['get', 'part'], 'island'],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': tokens['india-outline'],
        'line-width': byZoom([
          [2, 0.6],
          [FLAT_FROM_ZOOM, 1],
          [6, 1.5],
        ]),
        'line-opacity': 0.6,
      },
    },
    {
      // India's boundary and coast: the exact Survey of India line, crisp, the brightest line on the map.
      id: 'india-outline',
      type: 'line',
      source: 'india-outline',
      filter: ['==', ['get', 'part'], 'mainland'],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': tokens['india-outline'],
        // With no glow to carry it (high contrast), the line itself is heavier.
        'line-width': byZoom([
          [2, glow > 0 ? 0.9 : 1.8],
          [FLAT_FROM_ZOOM, glow > 0 ? 2 : 2.6],
        ]),
      },
    },

    // Arcs to the centres abroad: ornament for the globe, gone once it is flat. All start from one
    // point. The fine line is drawn along the whole visible length; the soft one only far out.
    {
      id: ARC_LAYERS[0],
      type: 'line',
      source: ARCS_SOURCE,
      maxzoom: z(FLAT_FROM_ZOOM),
      layout: { 'line-cap': 'round' },
      paint: {
        'line-width': 4 * k,
        'line-blur': 3 * k,
        'line-opacity': arcOpacity(glow),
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
        'line-width': 1 * k,
        'line-opacity': arcOpacity(1),
        'line-gradient': arcGradient(tokens.arc, 0),
      },
    },

    // Centres: a soft halo, then a bright disc with a dark keyline. On the globe they are small
    // points of light; on the flat map each is a 28 px lamp in a 48 px halo, in every country.
    ...GLOW_LAYERS.map(
      (id, phase): LayerSpecification => ({
        id,
        type: 'circle',
        source: LAMPS_SOURCE,
        filter: ['==', ['get', 'phase'], phase],
        paint: {
          'circle-color': tokens['pin-glow'],
          'circle-radius': lampSize(
            [
              [WORLD_LAMPS_ZOOM, 9, 11],
              [DISCS_FROM_ZOOM, 13, 14],
              [FLAT_FROM_ZOOM, 27, 27],
            ],
            1.45,
          ),
          'circle-blur': 0.85,
          'circle-opacity': haloOpacity(0.9 * glow),
        },
      }),
    ),
    {
      id: LAMP_LAYER,
      type: 'circle',
      source: LAMPS_SOURCE,
      paint: {
        'circle-color': ['case', active, tokens['pin-active'], tokens.pin],
        'circle-radius': lampSize(
          // On the globe a lamp is 6 px across (8 px abroad) inside its halo; with no halo (high
          // contrast) the point itself is drawn larger so it is still found.
          [
            [WORLD_LAMPS_ZOOM, glow > 0 ? 3 : 4.5, glow > 0 ? 4 : 5.5],
            [DISCS_FROM_ZOOM, glow > 0 ? 5 : 6.5, glow > 0 ? 6 : 7.5],
            [FLAT_FROM_ZOOM, 14, 14],
          ],
          17 / 14,
        ),
        'circle-opacity': lampOpacity(1),
        'circle-stroke-color': tokens['label-halo'],
        'circle-stroke-width': byZoom([
          [WORLD_LAMPS_ZOOM, 0.6],
          [DISCS_FROM_ZOOM, 1],
          [FLAT_FROM_ZOOM, 2],
        ]),
        'circle-stroke-opacity': lampOpacity(1),
      },
    },
  ];

  if (glow <= 0) {
    // High contrast: the coast is a line of its own, since land against sea alone is too close to call.
    const at = layers.findIndex((layer) => layer.id === 'countries-lit');
    layers.splice(at, 0, {
      id: 'coast',
      type: 'line',
      source: 'land',
      layout: { 'line-join': 'round' },
      paint: { 'line-color': tokens.border, 'line-width': 1.4 * k },
    });
  }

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
      'india-glow': { type: 'geojson', data: geo('india-glow.json') },
      [ARCS_SOURCE]: { type: 'geojson', data: arcs, lineMetrics: true, promoteId: 'id' },
      [LAMPS_SOURCE]: { type: 'geojson', data: lamps, promoteId: 'id' },
    },
    layers,
  };
}
