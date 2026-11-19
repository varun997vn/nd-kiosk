/**
 * The map style, built in code from theme tokens. There is no style URL and
 * nothing is fetched from the network: every source is a GeoJSON file under
 * public/geo/, resolved against the document so it works with `base: './'`.
 */
import type { FeatureCollection } from 'geojson';
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';
import type { MapTokens } from './tokens.ts';

/**
 * Zoom range over which the globe unrolls into a flat map. Tuned so the
 * unroll finishes just as India fills a 16:9 frame; MapLibre's built-in
 * `globe` preset blends far later (z10 to z12), which is no use here.
 */
export const GLOBE_UNTIL_ZOOM = 2.9;
export const FLAT_FROM_ZOOM = 4.2;

export const CENTRES_SOURCE = 'centres';
export const PIN_LAYER = 'centre-pins';
export const CLUSTER_LAYER = 'centre-clusters';

const geo = (file: string) => new URL(`geo/${file}`, document.baseURI).href;

/** Constant on-screen stroke that thins out when the whole globe is in view. */
const widthByZoom = (far: number, near: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  1,
  far,
  6,
  near,
];

export function buildStyle(tokens: MapTokens, centres: FeatureCollection): StyleSpecification {
  return {
    version: 8,
    projection: {
      type: ['interpolate', ['linear'], ['zoom'], GLOBE_UNTIL_ZOOM, 'vertical-perspective', FLAT_FROM_ZOOM, 'mercator'],
    },
    sources: {
      land: { type: 'geojson', data: geo('land.json') },
      world: { type: 'geojson', data: geo('world.json') },
      india: { type: 'geojson', data: geo('india.json') },
      states: { type: 'geojson', data: geo('india-states.json'), promoteId: 'lgd' },
      districts: { type: 'geojson', data: geo('tn-districts.json') },
      'country-borders': { type: 'geojson', data: geo('country-borders.json') },
      'state-borders': { type: 'geojson', data: geo('state-borders.json') },
      'district-borders': { type: 'geojson', data: geo('tn-district-borders.json') },
      'india-outline': { type: 'geojson', data: geo('india-outline.json') },
      [CENTRES_SOURCE]: {
        type: 'geojson',
        data: centres,
        cluster: true,
        clusterRadius: 46,
        clusterMaxZoom: 9,
        promoteId: 'id',
      },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': tokens.ocean } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': tokens.land } },
      { id: 'countries', type: 'fill', source: 'world', paint: { 'fill-color': tokens.land } },
      { id: 'india', type: 'fill', source: 'india', paint: { 'fill-color': tokens.india } },
      {
        id: 'states',
        type: 'fill',
        source: 'states',
        paint: {
          'fill-color': tokens.region,
          'fill-opacity': ['case', ['boolean', ['feature-state', 'focus'], false], 1, 0],
        },
      },
      {
        id: 'country-borders',
        type: 'line',
        source: 'country-borders',
        paint: { 'line-color': tokens.border, 'line-width': widthByZoom(0.4, 1.2), 'line-opacity': 0.7 },
      },
      {
        id: 'district-borders',
        type: 'line',
        source: 'district-borders',
        minzoom: 5.6,
        paint: {
          'line-color': tokens['border-minor'],
          'line-width': 0.8,
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 5.6, 0, 6.6, 0.55],
        },
      },
      {
        id: 'state-borders',
        type: 'line',
        source: 'state-borders',
        minzoom: 3,
        paint: {
          'line-color': tokens['border-minor'],
          'line-width': widthByZoom(0.4, 1.4),
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0, 4.2, 0.8],
        },
      },
      {
        id: 'india-outline-glow',
        type: 'line',
        source: 'india-outline',
        paint: {
          'line-color': tokens['pin-glow'],
          'line-width': widthByZoom(3, 9),
          'line-blur': widthByZoom(3, 8),
          'line-opacity': 0.35,
        },
      },
      {
        id: 'india-outline',
        type: 'line',
        source: 'india-outline',
        paint: { 'line-color': tokens['india-outline'], 'line-width': widthByZoom(0.8, 2) },
      },

      // Centres. Glow first, then the body, so overlapping pins stay distinct.
      {
        id: 'centre-glow',
        type: 'circle',
        source: CENTRES_SOURCE,
        paint: {
          'circle-color': tokens['pin-glow'],
          'circle-radius': ['case', ['has', 'point_count'], ['step', ['get', 'point_count'], 34, 10, 44, 30, 54], 20],
          'circle-blur': 0.9,
          'circle-opacity': 0.55,
        },
      },
      {
        id: CLUSTER_LAYER,
        type: 'circle',
        source: CENTRES_SOURCE,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': tokens.pin,
          'circle-radius': ['step', ['get', 'point_count'], 20, 10, 26, 30, 32],
          'circle-stroke-color': tokens['label-halo'],
          'circle-stroke-width': 2,
        },
      },
      {
        id: PIN_LAYER,
        type: 'circle',
        source: CENTRES_SOURCE,
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': [
            'case',
            ['boolean', ['feature-state', 'active'], false],
            tokens['pin-active'],
            tokens.pin,
          ],
          'circle-radius': ['case', ['boolean', ['feature-state', 'active'], false], 12, 8],
          'circle-stroke-color': tokens['label-halo'],
          'circle-stroke-width': 2,
        },
      },
    ],
  };
}
