/**
 * The map without WebGL2 (or after a context that will not come back): a
 * still, themed SVG drawn from the same files under public/geo/ as the live
 * map, with a finger-sized hotspot on every lamp. Hotspots that overlap are
 * merged into a numbered disc; touching one narrows the view (globe to
 * country, country to state) and, where it cannot narrow further, hands the
 * members to the parent to list. Stored coordinates are never moved.
 *
 * It is drawn in the 1920 x 1080 design canvas, inside the scaled UI layer.
 */
import type { GeoJSON, Position } from 'geojson';
import { useEffect, useMemo, useState } from 'react';
import { clamp, mercX, mercY, wrap180, type LonLat } from './geo.ts';
import { COUNTRY_BOUNDS } from './labels.ts';
import { inScope, t, type MapItem, type Scope } from './model.ts';

/** The part of the design canvas the panels leave free. */
const AREA = { x: 488, y: 136, w: 1384, h: 832 };
/** The world is cut in the Bering Strait, so no land with a centre is split. */
const SEAM = -169;
const WORLD_LATS: [number, number] = [-56, 78];
const HOTSPOT = 64;

type Shapes = { polygons: Position[][][]; lines: Position[][] };
type Geo = Record<'land' | 'india' | 'outline' | 'states' | 'borders', Shapes>;

const FILES: Record<keyof Geo, string> = {
  land: 'land.json',
  india: 'india.json',
  outline: 'india-outline.json',
  states: 'state-borders.json',
  borders: 'country-borders.json',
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

type Projection = {
  point(c: Position, anchor?: number): [number, number];
  anchorOf(lon: number): number;
  /** The world map's own box; a regional view fills the canvas. */
  clip?: { x: number; y: number; w: number; h: number };
};

function projectionFor(scope: Scope, items: MapItem[]): Projection {
  if (!scope.country) {
    const scale = Math.min(AREA.w / 360, AREA.h / (WORLD_LATS[1] - WORLD_LATS[0]));
    const x0 = AREA.x + (AREA.w - 360 * scale) / 2;
    const y0 = AREA.y + (AREA.h - (WORLD_LATS[1] - WORLD_LATS[0]) * scale) / 2;
    return {
      clip: { x: x0, y: y0, w: 360 * scale, h: (WORLD_LATS[1] - WORLD_LATS[0]) * scale },
      // A ring is shifted whole, by where it starts, so no outline is torn at the seam.
      anchorOf: (lon) => (lon < SEAM ? 360 : 0),
      point: ([lon, lat], anchor = lon! < SEAM ? 360 : 0) => [
        x0 + (lon! + anchor - SEAM) * scale,
        y0 + (WORLD_LATS[1] - lat!) * scale,
      ],
    };
  }
  const bounds = !scope.state ? COUNTRY_BOUNDS[scope.country] : undefined;
  const points: LonLat[] = bounds ?? items.filter((i) => inScope(i, scope)).map((i) => i.coords);
  const mid = points[0]?.[0] ?? 0;
  const xs = points.map((p) => mercX(mid + wrap180(p[0] - mid)));
  const ys = points.map((p) => mercY(p[1]));
  const margin = bounds ? 24 : 110;
  // A lone centre still needs a neighbourhood round it.
  const dx = Math.max(Math.max(...xs) - Math.min(...xs), 0.012);
  const dy = Math.max(Math.max(...ys) - Math.min(...ys), 0.012);
  const scale = Math.min((AREA.w - 2 * margin) / dx, (AREA.h - 2 * margin) / dy);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return {
    anchorOf: (lon) => wrap180(lon - mid) - (lon - mid),
    point: ([lon, lat], anchor = wrap180(lon! - mid) - (lon! - mid)) => [
      AREA.x + AREA.w / 2 + (mercX(lon! + anchor) - cx) * scale,
      AREA.y + AREA.h / 2 + (mercY(lat!) - cy) * scale,
    ],
  };
}

const VIEW = { x0: -200, y0: -200, x1: 2120, y1: 1280 };

/** One ring or line as path data: culled when off the canvas, thinned to about a pixel. */
function trace(ring: Position[], projection: Projection, close: boolean): string {
  const anchor = projection.anchorOf(ring[0]![0]!);
  let d = '';
  let px = Infinity;
  let py = Infinity;
  let any = false;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of ring) {
    const [x, y] = projection.point(c, anchor);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    if (Math.abs(x - px) + Math.abs(y - py) < 1.1) continue;
    d += `${any ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    px = x;
    py = y;
    any = true;
  }
  if (maxX < VIEW.x0 || minX > VIEW.x1 || maxY < VIEW.y0 || minY > VIEW.y1) return '';
  if (maxX - minX < 1 && maxY - minY < 1) return '';
  return close ? `${d}Z` : d;
}

const fillPath = (shapes: Shapes, p: Projection) =>
  shapes.polygons.map((rings) => rings.map((r) => trace(r, p, true)).join('')).join('');
const linePath = (shapes: Shapes, p: Projection) => shapes.lines.map((l) => trace(l, p, false)).join('');

type Spot = { x: number; y: number; members: MapItem[] };

type Props = {
  items: MapItem[];
  scope: Scope;
  selectedId: string | null;
  onPick(id: string): void;
  onScope(scope: Scope): void;
  /** Lamps that share a hotspot and cannot be separated by narrowing the view. */
  onCrowd(members: MapItem[]): void;
};

export function StaticMap({ items, scope, selectedId, onPick, onScope, onCrowd }: Props) {
  const [geo, setGeo] = useState<Geo | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const entries = await Promise.all(
        (Object.keys(FILES) as (keyof Geo)[]).map(async (key) => {
          const response = await fetch(new URL(`geo/${FILES[key]}`, document.baseURI));
          return [key, shapesOf((await response.json()) as GeoJSON)] as const;
        }),
      );
      if (alive) setGeo(Object.fromEntries(entries) as Geo);
    };
    // Without the outlines the lamps and the directory still work, so a failure here is not fatal.
    load().catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const projection = useMemo(() => projectionFor(scope, items), [scope, items]);
  const regional = !!scope.country;

  const paths = useMemo(
    () =>
      geo && {
        land: fillPath(geo.land, projection),
        india: fillPath(geo.india, projection),
        outline: linePath(geo.outline, projection),
        states: regional ? linePath(geo.states, projection) : '',
        borders: linePath(geo.borders, projection),
      },
    [geo, projection, regional],
  );

  const spots = useMemo(() => {
    const out: Spot[] = [];
    for (const item of items.filter((i) => inScope(i, scope))) {
      const [x, y] = projection.point(item.coords);
      const near = out.find((s) => Math.hypot(s.x - x, s.y - y) < HOTSPOT);
      if (near) {
        const n = near.members.length;
        near.x = (near.x * n + x) / (n + 1);
        near.y = (near.y * n + y) / (n + 1);
        near.members.push(item);
      } else out.push({ x, y, members: [item] });
    }
    return out;
  }, [items, scope, projection]);

  const open = (spot: Spot) => {
    const [first] = spot.members;
    if (!first) return;
    if (spot.members.length === 1) return onPick(first.id);
    const sameCountry = spot.members.every((m) => m.country === first.country);
    const sameState = sameCountry && !!first.state && spot.members.every((m) => m.state === first.state);
    if (!scope.country && sameCountry && first.country) return onScope({ country: first.country, state: null });
    if (scope.country && !scope.state && sameState) return onScope({ country: first.country, state: first.state });
    onCrowd(spot.members);
  };

  const singles = spots.filter((s) => s.members.length === 1);
  const named = singles.length <= 14;

  /** A name goes right of its lamp, or left, wherever no other hotspot is in the way; otherwise it is left out. */
  const labelSide = (spot: Spot): 'r' | 'l' | null => {
    const width = (spot.members[0]?.name.length ?? 0) * 11.5 + 24;
    const clear = (x0: number, x1: number) =>
      x0 > AREA.x - 20 &&
      x1 < 1900 &&
      spots.every((o) => o === spot || o.x < x0 - 30 || o.x > x1 + 30 || Math.abs(o.y - spot.y) > 34);
    if (clear(spot.x, spot.x + width)) return 'r';
    if (clear(spot.x - width, spot.x)) return 'l';
    return null;
  };

  return (
    <svg
      viewBox="0 0 1920 1080"
      className="pointer-events-auto absolute inset-0 h-full w-full"
      data-testid="map-static"
      role="group"
      aria-label={t('map.static.label')}
    >
      <rect width="1920" height="1080" fill="var(--map-ocean)" />
      {projection.clip && (
        <clipPath id="map-static-world">
          <rect x={projection.clip.x} y={projection.clip.y} width={projection.clip.w} height={projection.clip.h} />
        </clipPath>
      )}
      {paths && (
        <g clipPath={projection.clip ? 'url(#map-static-world)' : undefined}>
          <path d={paths.land} fill="var(--map-land)" />
          <path d={paths.borders} fill="none" stroke="var(--map-border)" strokeWidth="1" strokeOpacity="0.6" />
          <path d={paths.india} fill="var(--map-india)" />
          {paths.states && (
            <path d={paths.states} fill="none" stroke="var(--map-border-minor)" strokeWidth="1" strokeOpacity="0.6" />
          )}
          <path
            d={paths.outline}
            fill="none"
            stroke="var(--map-pin-glow)"
            strokeWidth={regional ? 9 : 4}
            strokeOpacity="0.45"
            strokeLinejoin="round"
          />
          <path
            d={paths.outline}
            fill="none"
            stroke="var(--map-india-outline)"
            strokeWidth={regional ? 2 : 1.2}
            strokeLinejoin="round"
          />
        </g>
      )}
      {spots.map((spot) => {
        const [first] = spot.members;
        if (!first) return null;
        const count = spot.members.length;
        const active = spot.members.some((m) => m.id === selectedId);
        const side = count === 1 && (named || active) ? labelSide(spot) : null;
        const x = clamp(spot.x, 40, 1880);
        const y = clamp(spot.y, 40, 1040);
        return (
          <g
            key={spot.members.map((m) => m.id).join('+')}
            role="button"
            tabIndex={0}
            aria-label={count === 1 ? first.name : t('map.cluster.label', { n: count })}
            data-spot={count === 1 ? first.id : `cluster:${count}`}
            onClick={() => open(spot)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open(spot)}
            style={{ cursor: 'pointer' }}
          >
            {/* The touch target: 64 px whatever is drawn inside it. */}
            <circle cx={x} cy={y} r={HOTSPOT / 2} fill="transparent" />
            {count === 1 ? (
              <circle cx={x} cy={y} r={active ? 11 : 9} className="map-static-lamp" data-active={active} />
            ) : (
              <>
                <circle
                  cx={x}
                  cy={y}
                  r={count < 10 ? 28 : 32}
                  fill="var(--map-pin)"
                  stroke={active ? 'var(--color-highlight)' : 'var(--map-label-halo)'}
                  strokeWidth={active ? 5 : 3}
                />
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--color-on-accent)"
                  style={{ font: '620 27px var(--font-display)', fontFeatureSettings: '"lnum", "tnum"' }}
                >
                  {count}
                </text>
              </>
            )}
            {side && (
              <text
                x={x + (side === 'l' ? -18 : 18)}
                y={y}
                textAnchor={side === 'l' ? 'end' : 'start'}
                dominantBaseline="central"
                fill="var(--map-label)"
                stroke="var(--map-label-halo)"
                strokeWidth="4"
                paintOrder="stroke"
                style={{ font: '600 21px var(--font-body)' }}
              >
                {first.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
