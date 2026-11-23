/**
 * Pure geometry for the map scene: Web Mercator, great circles, the globe
 * grid, and the clustering that decides which lamps merge at a zoom level.
 * Nothing here touches the DOM or MapLibre, and nothing here ever changes a
 * stored coordinate: clusters and fan-outs are computed for display only.
 */
import type { Feature, FeatureCollection, LineString } from 'geojson';

export type LonLat = [number, number];

const RAD = Math.PI / 180;

/** MapLibre's world is 512 px wide at zoom 0. */
export const TILE = 512;

export const mercX = (lon: number) => (lon + 180) / 360;
export const mercY = (lat: number) => {
  const clamped = Math.max(-85.0511, Math.min(85.0511, lat));
  return (1 - Math.log(Math.tan(Math.PI / 4 + (clamped * RAD) / 2)) / Math.PI) / 2;
};
export const invMercY = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD);

export const wrap180 = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const toVec = ([lon, lat]: LonLat): [number, number, number] => [
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
];

/** Angle between two places, in degrees. */
export function angularDistance(a: LonLat, b: LonLat): number {
  const u = toVec(a);
  const v = toVec(b);
  return Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1)) / RAD;
}

/**
 * The great circle from `a` to `b` as a line. Longitudes are left unwrapped
 * (they may pass 180) so the line is continuous across the antimeridian on
 * both the globe and the flat map.
 */
export function greatCircle(a: LonLat, b: LonLat, steps = 72): LonLat[] {
  const u = toVec(a);
  const v = toVec(b);
  const omega = Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1));
  if (omega < 1e-6) return [a, b];
  const out: LonLat[] = [];
  let previous = a[0];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const p = Math.sin((1 - t) * omega) / Math.sin(omega);
    const q = Math.sin(t * omega) / Math.sin(omega);
    const x = p * u[0] + q * v[0];
    const y = p * u[1] + q * v[1];
    const z = p * u[2] + q * v[2];
    let lon = Math.atan2(y, x) / RAD;
    while (lon - previous > 180) lon -= 360;
    while (lon - previous < -180) lon += 360;
    previous = lon;
    out.push([lon, Math.atan2(z, Math.hypot(x, y)) / RAD]);
  }
  return out;
}

export function arcCollection(arcs: { from: LonLat; to: LonLat }[]): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: arcs.map(
      ({ from, to }, id): Feature<LineString> => ({
        type: 'Feature',
        // The index is the feature's id, so each arc can be shown or hidden by itself.
        properties: { id },
        geometry: { type: 'LineString', coordinates: greatCircle(from, to) },
      }),
    ),
  };
}

/** Meridians and parallels for the globe, every `step` degrees. */
export function graticule(step = 20): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];
  const line = (coordinates: LonLat[]): Feature<LineString> => ({
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates },
  });
  for (let lon = -180; lon < 180; lon += step) {
    const c: LonLat[] = [];
    for (let lat = -80; lat <= 80; lat += 4) c.push([lon, lat]);
    features.push(line(c));
  }
  for (let lat = -80; lat <= 80; lat += step) {
    const c: LonLat[] = [];
    for (let lon = -180; lon <= 180; lon += 4) c.push([lon, lat]);
    features.push(line(c));
  }
  return { type: 'FeatureCollection', features };
}

/* --- Clustering ---------------------------------------------------------- */

export type Placed = { id: string; coords: LonLat };

export type Cluster<T extends Placed> = {
  /** Stable for a given membership, so a disc survives a camera move. */
  key: string;
  members: T[];
  /** Mean position of the members: where the disc is drawn. Not a stored coordinate. */
  coords: LonLat;
};

/**
 * Lamps closer than this on screen merge into a disc (storyboard M3). In the
 * units of the 1920 x 1080 design canvas, like every zoom in this module.
 */
export const CLUSTER_RADIUS = 72;

/** Greedy clustering in screen space at one zoom. 56 points: no index needed. */
export function clusterAt<T extends Placed>(items: T[], zoom: number, radius = CLUSTER_RADIUS): Cluster<T>[] {
  const scale = TILE * 2 ** zoom;
  const groups: { x: number; y: number; members: T[] }[] = [];
  for (const item of items) {
    const x = mercX(item.coords[0]) * scale;
    const y = mercY(item.coords[1]) * scale;
    let best: (typeof groups)[number] | undefined;
    let bestDistance = radius;
    for (const g of groups) {
      const d = Math.hypot(g.x - x, g.y - y);
      if (d < bestDistance) {
        best = g;
        bestDistance = d;
      }
    }
    if (best) {
      const n = best.members.length;
      best.x = (best.x * n + x) / (n + 1);
      best.y = (best.y * n + y) / (n + 1);
      best.members.push(item);
    } else {
      groups.push({ x, y, members: [item] });
    }
  }
  return groups.map((g) => ({
    key: g.members.map((m) => m.id).join('+'),
    members: g.members,
    coords: [(g.x / scale) * 360 - 180, invMercY(g.y / scale)],
  }));
}

/**
 * True when zooming can never pull these apart: at the zoom limit they are
 * still within one cluster radius of each other. These are fanned out instead.
 */
export function coLocated(members: Placed[], maxZoom: number, radius = CLUSTER_RADIUS): boolean {
  const scale = TILE * 2 ** maxZoom;
  for (let i = 0; i < members.length; i += 1) {
    for (let j = i + 1; j < members.length; j += 1) {
      const a = members[i]!.coords;
      const b = members[j]!.coords;
      const d = Math.hypot((mercX(a[0]) - mercX(b[0])) * scale, (mercY(a[1]) - mercY(b[1])) * scale);
      if (d >= radius) return false;
    }
  }
  return true;
}

/** Centre and zoom that fit `coords` into a box of `width` x `height` px (zoom in real map units). */
export function fitBox(coords: LonLat[], width: number, height: number): { center: LonLat; zoom: number } {
  const first = coords[0]!;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [lon, lat] of coords) {
    // Unwrap against the first point so a group that straddles 180 stays together.
    const x = mercX(first[0] + wrap180(lon - first[0]));
    const y = mercY(lat);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const dx = Math.max(maxX - minX, 1e-9);
  const dy = Math.max(maxY - minY, 1e-9);
  const zoom = Math.log2(Math.min(Math.max(width, 64) / (dx * TILE), Math.max(height, 64) / (dy * TILE)));
  return { center: [wrap180(((minX + maxX) / 2) * 360 - 180), invMercY((minY + maxY) / 2)], zoom };
}
