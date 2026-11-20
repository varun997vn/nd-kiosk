/**
 * The map as a still, themed SVG, drawn from the same files under
 * public/geo/ as the live map. It has two uses.
 *
 * 1. Inside the map scene, when there is no WebGL2 (or after a context that
 *    will not come back): pass `items`, `scope` and the three handlers. Every
 *    lamp has a finger-sized hotspot. Hotspots that overlap are merged into a
 *    numbered disc; touching one narrows the view (globe to country, country
 *    to state) and, where it cannot narrow further, hands the members to the
 *    parent to list. It is drawn on the 1920 x 1080 design canvas, in the
 *    part of it the scene's panels leave free.
 *
 * 2. Anywhere else, as a picture of one of the map's views: pass `view` and
 *    nothing else is needed.
 *
 *      <StaticMap view="tamil-nadu" />
 *
 *    It is then read-only (no hotspots, no handlers, `role="img"`), builds
 *    its own lamps from content, fills its parent (`h-full w-full`; give the
 *    parent a size) and draws on a canvas of `width` x `height` design px
 *    (default 1056 x 720) with the same token colours as the live map. The
 *    four views are the scene's four openings (`MapSceneProps.initialView`):
 *    `globe` the world, `india` the country with a disc for each cluster,
 *    `tamil-nadu` the state with the most centres fitted to its outline,
 *    `overseas` the world with the home country's centres set aside.
 *
 * Stored coordinates are never moved in either use.
 */
import type { GeoJSON, Position } from 'geojson';
import { useEffect, useMemo, useState } from 'react';
import { mercX, mercY, wrap180, type LonLat } from './geo.ts';
import { countryBox, stateBox } from './labels.ts';
import { buildLayers, inScope, statesOf, t, type MapItem, type Scope } from './model.ts';
import { shownName } from './names.ts';
import { boxCorners, loadPlaces, placesNow, type Places } from './places.ts';
import './map.css';

export type StaticMapView = 'globe' | 'india' | 'tamil-nadu' | 'overseas';

export type StaticMapProps = {
  /** Draw this view as a read-only picture. Without it the map is the scene's interactive fallback. */
  view?: StaticMapView;
  /** Canvas of the picture in design px, for `view`. Default 1056 x 720. */
  width?: number;
  height?: number;
  className?: string;
  /** The lamps. Default: the centres from content. */
  items?: MapItem[];
  /** What is framed. Default: derived from `view`. */
  scope?: Scope;
  selectedId?: string | null;
  /** The country most centres are in. Default: derived from the items. */
  home?: string | null;
  onPick?(id: string): void;
  onScope?(scope: Scope): void;
  /** Lamps that share a hotspot and cannot be separated by narrowing the view. */
  onCrowd?(members: MapItem[]): void;
};

/** The part of the scene's design canvas the panels leave free. */
const SCENE = { w: 1920, h: 1080, area: { x: 504, y: 48, w: 1368, h: 808 } };
/** The world is cut in the Bering Strait, so no land with a centre is split. */
const SEAM = -169;
const WORLD_LATS: [number, number] = [-56, 78];
const HOTSPOT = 64;

type Area = { x: number; y: number; w: number; h: number };
type Shapes = { polygons: Position[][][]; lines: Position[][] };
type Geo = Record<'land' | 'india' | 'outline' | 'glow' | 'states' | 'borders', Shapes>;

const FILES: Record<keyof Geo, string> = {
  land: 'land.json',
  india: 'india.json',
  outline: 'india-outline.json',
  glow: 'india-glow.json',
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

let geoPending: Promise<Geo> | null = null;
/** The outlines, fetched once from the app's own origin and shared by every still on the page. */
const loadGeo = () =>
  (geoPending ??= Promise.all(
    (Object.keys(FILES) as (keyof Geo)[]).map(async (key) => {
      const response = await fetch(new URL(`geo/${FILES[key]}`, document.baseURI));
      return [key, shapesOf((await response.json()) as GeoJSON)] as const;
    }),
  ).then((entries) => Object.fromEntries(entries) as Geo));

type Projection = {
  point(c: Position, anchor?: number): [number, number];
  anchorOf(lon: number): number;
  /** The world map's own box; a regional view fills the canvas. */
  clip?: Area;
};

function projectionFor(scope: Scope, items: MapItem[], home: string | null, places: Places | null, area: Area): Projection {
  if (!scope.country) {
    const scale = Math.min(area.w / 360, area.h / (WORLD_LATS[1] - WORLD_LATS[0]));
    const x0 = area.x + (area.w - 360 * scale) / 2;
    const y0 = area.y + (area.h - (WORLD_LATS[1] - WORLD_LATS[0]) * scale) / 2;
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
  // A state is fitted to its own outline, a country to its land; failing those, to its lamps.
  const own = items.filter((i) => inScope(i, scope)).map((i) => i.coords);
  const box = scope.state ? stateBox(scope.state, places) : countryBox(scope.country, home, places);
  const fitsLand = !!box && (!!scope.state || box[2] - box[0] < 45);
  const points: LonLat[] = fitsLand ? [...boxCorners(box), ...own] : own.length ? own : [[0, 0]];
  const mid = points[0]![0];
  const xs = points.map((p) => mercX(mid + wrap180(p[0] - mid)));
  const ys = points.map((p) => mercY(p[1]));
  const margin = fitsLand ? Math.min(area.w, area.h) * 0.04 : Math.min(area.w, area.h) * 0.14;
  // A lone centre still needs a neighbourhood round it.
  const dx = Math.max(Math.max(...xs) - Math.min(...xs), 0.012);
  const dy = Math.max(Math.max(...ys) - Math.min(...ys), 0.012);
  const scale = Math.min((area.w - 2 * margin) / dx, (area.h - 2 * margin) / dy);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return {
    anchorOf: (lon) => wrap180(lon - mid) - (lon - mid),
    point: ([lon, lat], anchor = wrap180(lon! - mid) - (lon! - mid)) => [
      area.x + area.w / 2 + (mercX(lon! + anchor) - cx) * scale,
      area.y + area.h / 2 + (mercY(lat!) - cy) * scale,
    ],
  };
}

/** One ring or line as path data: culled when off the canvas, thinned to about a pixel. */
function trace(ring: Position[], projection: Projection, close: boolean, w: number, h: number): string {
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
  if (maxX < -200 || minX > w + 200 || maxY < -200 || minY > h + 200) return '';
  if (maxX - minX < 1 && maxY - minY < 1) return '';
  return close ? `${d}Z` : d;
}

type Spot = { x: number; y: number; members: MapItem[] };
type Rect = { x0: number; y0: number; x1: number; y1: number };

export function StaticMap({
  view,
  width = 1056,
  height = 720,
  className,
  items: itemsProp,
  scope: scopeProp,
  selectedId = null,
  home: homeProp,
  onPick,
  onScope,
  onCrowd,
}: StaticMapProps) {
  const [geo, setGeo] = useState<Geo | null>(null);
  const [places, setPlaces] = useState<Places | null>(placesNow);

  useEffect(() => {
    let alive = true;
    // Without the outlines the lamps and the directory still work, so a failure here is not fatal.
    loadGeo()
      .then((loaded) => alive && setGeo(loaded))
      .catch(() => undefined);
    void loadPlaces().then((loaded) => alive && setPlaces(loaded));
    return () => {
      alive = false;
    };
  }, []);

  const picture = view !== undefined;
  const items = useMemo(() => itemsProp ?? buildLayers()[0]?.items ?? [], [itemsProp]);
  const home = useMemo(() => {
    if (homeProp !== undefined) return homeProp;
    const counts = new Map<string, number>();
    for (const i of items) if (i.country) counts.set(i.country, (counts.get(i.country) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [homeProp, items]);
  const scope = useMemo<Scope>(() => {
    if (scopeProp) return scopeProp;
    if (view === 'india' && home) return { country: home, state: null };
    if (view === 'tamil-nadu' && home) return { country: home, state: statesOf(items, home)[0]?.name ?? null };
    return { country: null, state: null };
  }, [scopeProp, view, home, items]);

  const W = picture ? width : SCENE.w;
  const H = picture ? height : SCENE.h;
  const area = useMemo<Area>(() => (picture ? { x: 0, y: 0, w: W, h: H } : SCENE.area), [picture, W, H]);

  const projection = useMemo(() => projectionFor(scope, items, home, places, area), [scope, items, home, places, area]);
  const regional = !!scope.country;

  const paths = useMemo(() => {
    if (!geo) return null;
    const fill = (shapes: Shapes) =>
      shapes.polygons.map((rings) => rings.map((r) => trace(r, projection, true, W, H)).join('')).join('');
    const line = (shapes: Shapes) => shapes.lines.map((l) => trace(l, projection, false, W, H)).join('');
    return {
      land: fill(geo.land),
      india: fill(geo.india),
      outline: line(geo.outline),
      glow: line(geo.glow),
      states: regional ? line(geo.states) : '',
      borders: line(geo.borders),
    };
  }, [geo, projection, regional, W, H]);

  const spots = useMemo(() => {
    const out: Spot[] = [];
    for (const item of items.filter((i) => inScope(i, scope))) {
      const [x, y] = projection.point(item.coords);
      // Lamps merge only with others of their own country, so a disc's number is a count of one place.
      const near = out.find((s) => s.members[0]!.country === item.country && Math.hypot(s.x - x, s.y - y) < HOTSPOT);
      if (near) {
        const n = near.members.length;
        near.x = (near.x * n + x) / (n + 1);
        near.y = (near.y * n + y) / (n + 1);
        near.members.push(item);
      } else out.push({ x, y, members: [item] });
    }
    // On the world, the home country's disc stands on the country, not beside its tip.
    if (!scope.country && places && home === 'India') {
      for (const spot of out) {
        if (spot.members.length > 1 && spot.members.every((m) => m.country === home)) {
          [spot.x, spot.y] = projection.point(places.india.point);
        }
      }
    }
    return out;
  }, [items, scope, projection, places, home]);

  const open = (spot: Spot) => {
    const [first] = spot.members;
    if (!first) return;
    if (spot.members.length === 1) return onPick?.(first.id);
    const sameCountry = spot.members.every((m) => m.country === first.country);
    const sameState = sameCountry && !!first.state && spot.members.every((m) => m.state === first.state);
    if (!scope.country && sameCountry && first.country) return onScope?.({ country: first.country, state: null });
    if (scope.country && !scope.state && sameState) return onScope?.({ country: first.country, state: first.state });
    onCrowd?.(spot.members);
  };

  /**
   * Names, placed in one pass like the live map's: the selected centre first, then discs' places,
   * then single lamps. A name goes on the first side where it touches no lamp, no disc and no
   * other name; one that fits nowhere is left out.
   */
  const names = useMemo(() => {
    const radius = (s: Spot) => (s.members.length === 1 ? 16 : s.members.length < 10 ? 32 : 36);
    const placed: Rect[] = [];
    const out = new Map<Spot, { text: string; x: number; y: number; anchor: 'start' | 'end' | 'middle'; caps: boolean }>();
    const hits = (b: Rect, self: Spot) =>
      b.x0 < area.x + 6 ||
      b.x1 > area.x + area.w - 6 ||
      b.y0 < area.y + 6 ||
      b.y1 > area.y + area.h - 6 ||
      placed.some((p) => b.x0 < p.x1 + 6 && b.x1 > p.x0 - 6 && b.y0 < p.y1 + 4 && b.y1 > p.y0 - 4) ||
      spots.some((o) => {
        if (o === self) return false;
        const nx = Math.max(b.x0, Math.min(o.x, b.x1));
        const ny = Math.max(b.y0, Math.min(o.y, b.y1));
        return Math.hypot(o.x - nx, o.y - ny) < radius(o) + 4;
      });
    const singles = spots.filter((s) => s.members.length === 1);
    const order = [
      ...spots.filter((s) => s.members.some((m) => m.id === selectedId)),
      ...spots.filter((s) => s.members.length > 1 && !scope.state),
      ...(singles.length <= 16 ? singles : []),
    ];
    for (const spot of order) {
      if (out.has(spot)) continue;
      const first = spot.members[0]!;
      const many = spot.members.length > 1;
      // A disc is named for the place all its lamps share: the country on the world, the state inside a country.
      const shared = !scope.country ? first.country : first.state;
      if (many && (!shared || !spot.members.every((m) => (scope.country ? m.state : m.country) === shared))) continue;
      const text = many ? shared! : shownName(first, scope.country);
      const caps = many;
      const w = text.length * (caps ? 14.5 : 11.5) + 10;
      const h = 26;
      const r = radius(spot) + 6;
      const tries: [Rect, 'start' | 'end' | 'middle', number, number][] = [
        [{ x0: spot.x + r, y0: spot.y - h / 2, x1: spot.x + r + w, y1: spot.y + h / 2 }, 'start', spot.x + r, spot.y],
        [{ x0: spot.x - r - w, y0: spot.y - h / 2, x1: spot.x - r, y1: spot.y + h / 2 }, 'end', spot.x - r, spot.y],
        [{ x0: spot.x - w / 2, y0: spot.y + r, x1: spot.x + w / 2, y1: spot.y + r + h }, 'middle', spot.x, spot.y + r + h / 2],
        [{ x0: spot.x - w / 2, y0: spot.y - r - h, x1: spot.x + w / 2, y1: spot.y - r }, 'middle', spot.x, spot.y - r - h / 2],
      ];
      const fit = (many ? [tries[2]!, tries[3]!, tries[0]!, tries[1]!] : tries).find(([box]) => !hits(box, spot));
      if (!fit) continue;
      placed.push(fit[0]);
      out.set(spot, { text, x: fit[2], y: fit[3], anchor: fit[1], caps });
    }
    return out;
  }, [spots, selectedId, scope, area]);

  const clipId = `map-static-world-${picture ? 'p' : 's'}-${W}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className ?? (picture ? 'block h-full w-full' : 'pointer-events-auto absolute inset-0 h-full w-full')}
      data-testid="map-static"
      data-view={view}
      role={picture ? 'img' : 'group'}
      aria-label={picture ? t('map.static.view') : t('map.static.label')}
    >
      <rect width={W} height={H} fill={scope.country ? 'var(--map-ocean)' : 'var(--map-space)'} />
      {projection.clip && (
        <>
          <clipPath id={clipId}>
            <rect x={projection.clip.x} y={projection.clip.y} width={projection.clip.w} height={projection.clip.h} rx="6" />
          </clipPath>
          <rect
            x={projection.clip.x}
            y={projection.clip.y}
            width={projection.clip.w}
            height={projection.clip.h}
            rx="6"
            fill="var(--map-ocean)"
            stroke="var(--color-line)"
          />
        </>
      )}
      {paths && (
        <g clipPath={projection.clip ? `url(#${clipId})` : undefined}>
          <path d={paths.land} fill="var(--map-land)" />
          <path d={paths.borders} fill="none" stroke="var(--map-border)" strokeWidth="1" strokeOpacity="0.6" />
          <path d={paths.india} fill="var(--map-india)" />
          {paths.states && (
            <path d={paths.states} fill="none" stroke="var(--map-border-minor)" strokeWidth="1" strokeOpacity="0.6" />
          )}
          {/* The glow comes from the simplified mainland line, round-joined, as on the live map: no spikes, none on the islands. */}
          <g className="map-static-glow" fill="none" stroke="var(--map-india-outline)" strokeLinejoin="round" strokeLinecap="round">
            <path d={paths.glow} strokeWidth={regional ? 20 : 8} strokeOpacity="0.08" />
            <path d={paths.glow} strokeWidth={regional ? 11 : 5} strokeOpacity="0.18" />
            <path d={paths.glow} strokeWidth={regional ? 5 : 2.5} strokeOpacity="0.35" />
          </g>
          <path
            d={paths.outline}
            fill="none"
            stroke="var(--map-india-outline)"
            strokeWidth={regional ? 2 : 1.4}
            strokeLinejoin="round"
          />
        </g>
      )}
      {spots.map((spot) => {
        const [first] = spot.members;
        if (!first) return null;
        const count = spot.members.length;
        const active = spot.members.some((m) => m.id === selectedId);
        const name = names.get(spot);
        const { x, y } = spot;
        // The picture of the centres abroad sets the home country's aside.
        const aside = view === 'overseas' && first.country === home;
        const interactive = !picture;
        return (
          <g
            key={spot.members.map((m) => m.id).join('+')}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? (count === 1 ? shownName(first, scope.country) : t('map.cluster.label', { n: count })) : undefined}
            data-spot={count === 1 ? first.id : `cluster:${count}`}
            onClick={interactive ? () => open(spot) : undefined}
            onKeyDown={interactive ? (e) => (e.key === 'Enter' || e.key === ' ') && open(spot) : undefined}
            style={{ cursor: interactive ? 'pointer' : undefined, opacity: aside ? 0.35 : undefined }}
          >
            {/* The touch target: 64 px whatever is drawn inside it. */}
            {interactive && <circle cx={x} cy={y} r={HOTSPOT / 2} fill="transparent" />}
            {count === 1 ? (
              <>
                <circle cx={x} cy={y} r={22} className="map-static-halo" />
                <circle cx={x} cy={y} r={active ? 15 : 12} className="map-static-lamp" data-active={active} />
                {active && <circle cx={x} cy={y} r={26} className="map-static-ring" />}
              </>
            ) : (
              <>
                <circle
                  cx={x}
                  cy={y}
                  r={count < 10 ? 28 : 32}
                  fill="var(--map-pin)"
                  stroke="var(--map-label-halo)"
                  strokeWidth={3}
                />
                {active && <circle cx={x} cy={y} r={(count < 10 ? 28 : 32) + 7} className="map-static-ring" />}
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
            {name && (
              <text
                x={name.x}
                y={name.y}
                textAnchor={name.anchor}
                dominantBaseline="central"
                fill="var(--map-label)"
                stroke="var(--map-label-halo)"
                strokeWidth="6"
                paintOrder="stroke"
                style={
                  name.caps
                    ? { font: '600 19px var(--font-body)', letterSpacing: '0.16em', textTransform: 'uppercase' }
                    : { font: '600 21px var(--font-body)' }
                }
              >
                {name.text}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
