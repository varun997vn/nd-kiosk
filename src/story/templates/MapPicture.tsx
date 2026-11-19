/**
 * The still picture of the map that chapter 5's stops are built round: a
 * themed SVG drawn from the same files under public/geo/ as the live map, in
 * the `--map-*` tokens, with one lamp for every centre of the book's
 * directory. It is a picture, not a control: the stop wraps it in one large
 * button that opens the map scene at the same view.
 *
 * India's boundary and coast are drawn only from `india-outline.json` (the
 * Survey of India depiction); the generic land layer never draws it.
 */
import type { GeoJSON, Position } from 'geojson';
import { useEffect, useMemo, useState } from 'react';
import { centres } from '../content.ts';
import type { MapView } from '../types.ts';

type Shapes = { polygons: Position[][][]; lines: Position[][] };
type LayerName = 'land' | 'india' | 'outline' | 'states' | 'borders' | 'districts';

const FILES: Record<LayerName, string> = {
  land: 'land.json',
  india: 'india.json',
  outline: 'india-outline.json',
  states: 'state-borders.json',
  borders: 'country-borders.json',
  districts: 'tn-districts.json',
};

/** What each view draws. */
const LAYERS: Record<MapView, LayerName[]> = {
  globe: ['land', 'india', 'outline', 'borders'],
  india: ['land', 'india', 'outline', 'states', 'borders'],
  'tamil-nadu': ['land', 'india', 'outline', 'states', 'districts'],
  overseas: ['land', 'india', 'outline', 'borders'],
};

function shapesOf(node: GeoJSON, out: Shapes = { polygons: [], lines: [] }): Shapes {
  switch (node.type) {
    case 'FeatureCollection':
      for (const f of node.features) shapesOf(f, out);
      break;
    case 'Feature':
      if (node.geometry) shapesOf(node.geometry, out);
      break;
    case 'GeometryCollection':
      for (const g of node.geometries) shapesOf(g, out);
      break;
    case 'Polygon':
      out.polygons.push(node.coordinates);
      break;
    case 'MultiPolygon':
      out.polygons.push(...node.coordinates);
      break;
    case 'LineString':
      out.lines.push(node.coordinates);
      break;
    case 'MultiLineString':
      out.lines.push(...node.coordinates);
      break;
    default:
  }
  return out;
}

const loaded = new Map<LayerName, Promise<Shapes>>();
function load(layer: LayerName): Promise<Shapes> {
  let pending = loaded.get(layer);
  if (!pending) {
    pending = fetch(new URL(`geo/${FILES[layer]}`, document.baseURI))
      .then((response) => response.json())
      .then((json) => shapesOf(json as GeoJSON));
    // A layer that failed is asked for again the next time a picture mounts.
    pending.catch(() => loaded.delete(layer));
    loaded.set(layer, pending);
  }
  return pending;
}

/* --- projections ------------------------------------------------------------- */

const RAD = Math.PI / 180;
const wrap180 = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;
/** Mercator northing in the same unit as a degree of longitude. */
const northing = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-84, Math.min(84, lat)) * RAD) / 2)) / RAD;

type Point = { x: number; y: number; hidden?: boolean };
type Projection = {
  /** `shift` keeps a whole ring on one side of the flat map's seam. */
  point(lon: number, lat: number, shift?: number): Point;
  shiftOf(ring: Position[]): number;
  /** The sphere of the globe view. */
  disc?: { cx: number; cy: number; r: number };
};

/** A flat (Mercator) view fitted to a box of longitudes and latitudes; `cover` fits the width and lets the height run out of frame. */
function flat(width: number, height: number, lon: [number, number], lat: [number, number], cover = false, pad = 28): Projection {
  const mid = (lon[0] + lon[1]) / 2;
  const top = northing(lat[1]);
  const bottom = northing(lat[0]);
  const kx = (width - 2 * pad) / (lon[1] - lon[0]);
  const ky = (height - 2 * pad) / (top - bottom);
  const k = cover ? kx : Math.min(kx, ky);
  const middle = (top + bottom) / 2;
  return {
    shiftOf: (ring) => {
      let min = Infinity;
      let max = -Infinity;
      for (const c of ring) {
        if (c[0]! < min) min = c[0]!;
        if (c[0]! > max) max = c[0]!;
      }
      const centre = (min + max) / 2;
      return wrap180(centre - mid) - (centre - mid);
    },
    point: (lo, la, shift = wrap180(lo - mid) - (lo - mid)) => ({
      x: width / 2 + (lo + shift - mid) * k,
      y: height / 2 - (northing(la) - middle) * k,
    }),
  };
}

/** The globe, seen from above a point: what lies beyond the horizon is drawn down onto the limb. */
function globe(width: number, height: number, lon0: number, lat0: number): Projection {
  const r = Math.min(width, height) / 2 - 34;
  const cx = width / 2;
  const cy = height / 2;
  const sin0 = Math.sin(lat0 * RAD);
  const cos0 = Math.cos(lat0 * RAD);
  return {
    disc: { cx, cy, r },
    shiftOf: () => 0,
    point: (lo, la) => {
      const l = (lo - lon0) * RAD;
      const sin = Math.sin(la * RAD);
      const cos = Math.cos(la * RAD);
      let x = cos * Math.sin(l);
      let y = cos0 * sin - sin0 * cos * Math.cos(l);
      const hidden = sin0 * sin + cos0 * cos * Math.cos(l) < 0;
      if (hidden) {
        const d = Math.hypot(x, y) || 1;
        x /= d;
        y /= d;
      }
      return { x: cx + x * r, y: cy - y * r, hidden };
    },
  };
}

function projectionFor(view: MapView, width: number, height: number, tamilNadu: Shapes | null): Projection {
  switch (view) {
    case 'globe':
      return globe(width, height, 98, 12);
    case 'india':
      return flat(width, height, [68.1, 97.4], [6.7, 37.1]);
    case 'tamil-nadu': {
      // Framed on the state's own districts once they are loaded.
      let box = { w: 76.2, e: 80.4, s: 8.0, n: 13.6 };
      if (tamilNadu?.polygons.length) {
        box = { w: Infinity, e: -Infinity, s: Infinity, n: -Infinity };
        for (const rings of tamilNadu.polygons) {
          for (const c of rings[0] ?? []) {
            box.w = Math.min(box.w, c[0]!);
            box.e = Math.max(box.e, c[0]!);
            box.s = Math.min(box.s, c[1]!);
            box.n = Math.max(box.n, c[1]!);
          }
        }
      }
      return flat(width, height, [box.w, box.e], [box.s, box.n], false, 56);
    }
    case 'overseas':
      // From India eastwards across the Pacific to the Americas.
      return flat(width, height, [62, 292], [-52, 62], true, 0);
  }
}

/* --- path data --------------------------------------------------------------- */

function ringPath(ring: Position[], p: Projection, width: number, height: number): string {
  const shift = p.shiftOf(ring);
  let d = '';
  let px = Infinity;
  let py = Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let seen = false;
  for (const c of ring) {
    const { x, y, hidden } = p.point(c[0]!, c[1]!, shift);
    if (!hidden) seen = true;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    if (Math.abs(x - px) + Math.abs(y - py) < 0.9) continue;
    d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    px = x;
    py = y;
  }
  if (!seen || maxX < -50 || minX > width + 50 || maxY < -50 || minY > height + 50) return '';
  if (maxX - minX < 0.8 && maxY - minY < 0.8) return '';
  return `${d}Z`;
}

function linePath(line: Position[], p: Projection, width: number, height: number): string {
  const shift = p.shiftOf(line);
  let d = '';
  let pen = false;
  let px = Infinity;
  let py = Infinity;
  for (const c of line) {
    const { x, y, hidden } = p.point(c[0]!, c[1]!, shift);
    if (hidden || x < -200 || x > width + 200 || y < -200 || y > height + 200) {
      pen = false;
      continue;
    }
    if (pen && Math.abs(x - px) + Math.abs(y - py) < 0.9) continue;
    d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    pen = true;
    px = x;
    py = y;
  }
  return d;
}

const fills = (shapes: Shapes | undefined, p: Projection, w: number, h: number) =>
  shapes ? shapes.polygons.map((rings) => rings.map((ring) => ringPath(ring, p, w, h)).join('')).join('') : '';
const strokes = (shapes: Shapes | undefined, p: Projection, w: number, h: number) =>
  shapes ? shapes.lines.map((line) => linePath(line, p, w, h)).join('') : '';

/** Meridians and parallels of the globe, every 30 degrees. */
function graticule(p: Projection, w: number, h: number): string {
  const lines: Position[][] = [];
  for (let lon = -180; lon < 180; lon += 30) lines.push(Array.from({ length: 61 }, (_, i) => [lon, -90 + i * 3]));
  for (let lat = -60; lat <= 60; lat += 30) lines.push(Array.from({ length: 121 }, (_, i) => [-180 + i * 3, lat]));
  return lines.map((line) => linePath(line, p, w, h)).join('');
}

/* --- the picture ------------------------------------------------------------- */

type Drawn = Partial<Record<LayerName, Shapes>>;

export function MapPicture({ view, width, height, className = '' }: { view: MapView; width: number; height: number; className?: string }) {
  const [geo, setGeo] = useState<Drawn>({});

  useEffect(() => {
    let alive = true;
    for (const layer of LAYERS[view]) {
      // Without a layer the lamps still stand where they should: a failed file is not fatal.
      load(layer)
        .then((shapes) => alive && setGeo((now) => ({ ...now, [layer]: shapes })))
        .catch(() => undefined);
    }
    return () => {
      alive = false;
    };
  }, [view]);

  const projection = useMemo(() => projectionFor(view, width, height, geo.districts ?? null), [view, width, height, geo.districts]);
  const paths = useMemo(() => {
    const use = (layer: LayerName) => (LAYERS[view].includes(layer) ? geo[layer] : undefined);
    return {
      land: fills(use('land'), projection, width, height),
      india: fills(use('india'), projection, width, height),
      region: fills(use('districts'), projection, width, height),
      outline: strokes(use('outline'), projection, width, height),
      states: strokes(use('states'), projection, width, height),
      borders: strokes(use('borders'), projection, width, height),
      grid: projection.disc ? graticule(projection, width, height) : '',
    };
  }, [geo, projection, view, width, height]);

  const regional = view === 'india' || view === 'tamil-nadu';
  const lamps = useMemo(
    () =>
      centres
        .map((c) => ({ id: c.id, ...projection.point(c.coords[0]!, c.coords[1]!) }))
        .filter((l) => !l.hidden && l.x > 8 && l.x < width - 8 && l.y > 8 && l.y < height - 8),
    [projection, width, height],
  );
  const lamp = view === 'tamil-nadu' ? 7 : regional ? 5.5 : 5;
  const disc = projection.disc;

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={`block ${className}`} data-map-picture={view}>
      <rect width={width} height={height} fill={disc ? 'var(--map-space)' : 'var(--map-ocean)'} />
      {disc && (
        <>
          <circle cx={disc.cx} cy={disc.cy} r={disc.r + 14} fill="var(--map-pin-glow)" opacity={0.1} />
          <circle cx={disc.cx} cy={disc.cy} r={disc.r} fill="var(--map-ocean)" />
          <clipPath id="map-picture-disc">
            <circle cx={disc.cx} cy={disc.cy} r={disc.r} />
          </clipPath>
        </>
      )}
      <g clipPath={disc ? 'url(#map-picture-disc)' : undefined}>
        {paths.grid && <path d={paths.grid} fill="none" stroke="var(--map-graticule)" strokeWidth={1} />}
        <path d={paths.land} fill="var(--map-land)" />
        {paths.borders && <path d={paths.borders} fill="none" stroke="var(--map-border)" strokeWidth={1} strokeOpacity={0.55} />}
        {/* where one state is the subject, the rest of India steps back so the state is the lit thing */}
        <path d={paths.india} fill="var(--map-india)" fillOpacity={view === 'tamil-nadu' ? 0.45 : 1} />
        {paths.region && <path d={paths.region} fill="var(--map-region)" stroke="var(--map-border-minor)" strokeWidth={1} strokeOpacity={0.45} strokeLinejoin="round" />}
        {paths.states && <path d={paths.states} fill="none" stroke="var(--map-border-minor)" strokeWidth={view === 'tamil-nadu' ? 1.6 : 1} strokeOpacity={0.65} />}
        <path d={paths.outline} fill="none" stroke="var(--map-pin-glow)" strokeWidth={regional ? 9 : 4} strokeOpacity={0.4} strokeLinejoin="round" />
        <path d={paths.outline} fill="none" stroke="var(--map-india-outline)" strokeWidth={regional ? 2 : 1.2} strokeLinejoin="round" />
      </g>
      {disc && <circle cx={disc.cx} cy={disc.cy} r={disc.r} fill="none" stroke="var(--map-border)" strokeWidth={1.5} strokeOpacity={0.7} />}
      {/* one lamp for every centre in view: a halo, then the light */}
      {lamps.map((l) => (
        <circle key={`${l.id}-glow`} cx={l.x} cy={l.y} r={lamp * 2.3} fill="var(--map-pin-glow)" opacity={0.3} />
      ))}
      {lamps.map((l) => (
        <circle key={l.id} cx={l.x} cy={l.y} r={lamp} fill="var(--map-pin)" stroke="var(--map-label-halo)" strokeWidth={1.5} />
      ))}
    </svg>
  );
}
