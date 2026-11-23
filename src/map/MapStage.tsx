/**
 * The one long-lived MapLibre instance, and everything drawn on it.
 *
 * Mount this OUTSIDE any CSS-scaled canvas: a WebGL canvas inside
 * `transform: scale()` renders soft and gets its pointer maths distorted. It
 * sizes itself to its container in real device pixels. The UI scale `k`
 * (window over the 1920 x 1080 design canvas) is passed in instead, and every
 * zoom, radius and label size is derived from it.
 *
 * The parent talks to it through the imperative handle; MapLibre owns the
 * camera and React never re-renders the map. The lamps are GL circles; every
 * word, the cluster discs, the selection ring and the fan-out are DOM
 * markers in the theme fonts. All taps arrive through one handler with a
 * finger-sized hit area.
 *
 * Three rules hold everywhere in this file:
 *
 *   - One padding object (`pad`, set by the parent) is used by every camera
 *     move, so nothing is ever framed under a panel.
 *   - One layout pass (`layout`) places every label on the map in a fixed
 *     order of priority. A label that would touch a more important one, a
 *     lamp, a disc or a panel is not drawn. The same pass sets aside lamps
 *     and discs that have slid under a panel.
 *   - A stored coordinate is never changed. Discs, the fan-out and label
 *     positions are offsets on the screen.
 */
import { Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
// MapLibre resolves its worker at runtime, which a bundler cannot follow, so
// the worker is bundled here and handed over explicitly.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection } from 'geojson';
import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import {
  angularDistance,
  arcCollection,
  clamp,
  clusterAt,
  coLocated,
  fitBox,
  invMercY,
  mercX,
  mercY,
  TILE,
  wrap180,
  type Cluster,
  type LonLat,
} from './geo.ts';
import { countryBox, LABEL_ORDER, stateBox, type PlaceLabel } from './labels.ts';
import { shownName } from './names.ts';
import { inScope, type MapItem, type Scope } from './model.ts';
import { boxCorners, type Places } from './places.ts';
import {
  ARC_LAYERS,
  ARCS_SOURCE,
  arcGradient,
  buildStyle,
  DISCS_FROM_ZOOM,
  FLAT_FROM_ZOOM,
  GLOBE_UNTIL_ZOOM,
  GLOW_LAYERS,
  haloOpacity,
  LAMPS_SOURCE,
  STATE_FOCUS_LAYERS,
  STATE_LEVEL_ZOOM,
  STATE_VEIL_LAYER,
  WORLD_ZOOM,
} from './style.ts';
import { prefersReducedMotion, readDuration, readEasing, readMapTokens, readToken } from './tokens.ts';
import './map.css';

setWorkerUrl(workerUrl);

export { WORLD_ZOOM };

/* All zooms below are design zooms: what the zoom would be on a 1920 x 1080 window. */
/** The camera never pulls back further than the home globe. */
export const MIN_ZOOM = WORLD_ZOOM;
/**
 * The camera never goes closer than this: the level at which every pair of centres that are stored
 * apart stands apart, and those stored at one point are fanned out. Pins mark the locality, not the
 * door, so there is nothing to see closer, and a district still fills the frame with its name on it.
 */
export const MAX_ZOOM = 9.2;
/** A selected centre is shown at least this close. */
const SELECT_ZOOM = 5.6;
/** Half the 64 px minimum touch target, in design px. */
const HIT_RADIUS = 32;
/** Radius of the fan-out ring (storyboard M3), in design px. */
const FAN_RADIUS = 120;
/** One turn every ninety seconds. */
const SPIN_DEGREES_PER_SECOND = 4;
const SPIN_REST_MS = 4000;
const SPIN_RESUME_MS = 3000;
/** No more than this many single lamps are named at once. */
const MAX_NAME_LABELS = 14;
/** On the home globe one lamp at a time sends out a slow ring: the cue that lamps can be touched. */
const BEACON_EVERY_MS = 8000;
/**
 * The canvas never has more pixels than this, whatever the panel: about a
 * 2880 x 1620 buffer. A 4K panel at device pixel ratio 1 is rendered a
 * little under native and upscaled, which a kiosk GPU can hold at 60 fps.
 * `?mappx=<megapixels>` overrides it for tuning on the real hardware.
 */
const PIXEL_BUDGET = 4.7e6;
const MAX_PIXEL_RATIO = 2;

const RAD = Math.PI / 180;

export type StagePadding = { top: number; right: number; bottom: number; left: number };

export type StageContent = {
  items: MapItem[];
  /** Arcs run from this one point to every centre outside the home country. */
  arcOrigin: LonLat | null;
  /** The country most centres are in. Its centres gather into one disc per state at the country level. */
  home: string | null;
  labels: PlaceLabel[];
  /** ISO codes to light on the world. */
  litCountries: string[];
  /** The place that faces front on the idle globe. */
  front: LonLat;
  /** Ids of centres that are also major cities: named quietly, as places, when their own label is not shown. */
  cities: string[];
  places: Places | null;
};

/** Where the camera is when the map first draws: no flight from somewhere else. */
export type StageStart =
  | { kind: 'world'; center?: LonLat }
  | { kind: 'region'; scope: Scope }
  | { kind: 'centre'; id: string };

export type StageView = { atMin: boolean; atMax: boolean };

export type StageDebug = {
  zoom: number;
  center: LonLat;
  globe: boolean;
  moving: boolean;
  pixelRatio: number;
  padding: StagePadding;
  lamp(id: string): { x: number; y: number; clustered: boolean; front: boolean; dim: boolean } | null;
  discs: { key: string; count: number; x: number; y: number; coLocated: boolean; region: string | null; states: string[]; dim: boolean; cut: boolean }[];
  fan: { id: string; x: number; y: number }[];
  /** Every label now drawn, with its box on screen. */
  labels: { key: string; kind: string; text: string; x0: number; y0: number; x1: number; y1: number }[];
  /** Arcs now visible, of all arcs. */
  arcs: { shown: number; total: number };
  nearest: string | null;
  map: MapLibreMap;
  loseContext(): void;
};

export type MapStageHandle = {
  /** The idle globe, or the globe turned to face `center`. */
  world(options?: { instant?: boolean; center?: LonLat }): void;
  /** Frame a country by its land or a state by its outline, inside the padding. */
  frame(scope: Scope, options?: { instant?: boolean; duration?: number }): void;
  /** Turn the globe to these places without leaving it (the tour's stop abroad). */
  face(coords: LonLat[], options?: { duration?: number }): void;
  /** Mark a centre as selected; with `move`, bring it clear of the panels. `within` frames its country's land first. */
  setSelected(id: string | null, options?: { move?: boolean; within?: Scope; instant?: boolean }): void;
  /** Brighten and name these lamps (the tour's country stop). */
  setHighlight(ids: string[] | null): void;
  /** Light the chosen state and set aside the lamps outside it. */
  setFocus(scope: Scope): void;
  /** Room taken by panels, in real px. Used by every camera move from now on. */
  setPadding(padding: StagePadding): void;
  /** Ease what is on screen into the current padding (a card has opened or closed). */
  refit(): void;
  /** One step in or out, about the selected lamp or the lamp nearest the middle of the free area. */
  zoomBy(delta: number): void;
  /** Bring a centre to the middle of the free area without selecting it. */
  goTo(id: string): void;
  /** Whether any part of this country or state is in the free area. Always false on the globe. */
  regionInView(scope: Scope): boolean;
  /** The centre nearest the middle of the free area. */
  nearestLamp(): string | null;
  /** Slow eastward turn of the idle globe. It waits out touches by itself. */
  setSpin(on: boolean): void;
  /** Stop any camera move where it is. */
  stop(): void;
  /** The tap that follows (within a moment) is not acted on: it was spent on stopping the tour. */
  swallowTap(): void;
  debug(): StageDebug | null;
};

type Callbacks = {
  onPick(id: string | null): void;
  /** A state's disc, or a crowd of one country's lamps on the globe, was touched. */
  onRegion?(scope: Scope): void;
  onRegime?(globe: boolean): void;
  onView?(view: StageView): void;
  /** The lamp nearest the free area when none is inside it; null when one is. */
  onNearest?(id: string | null): void;
  /** A move made by the visitor's own hand has come to rest. */
  onSettle?(): void;
  onGesture?(): void;
  onReady?(): void;
  onContextLost?(): void;
};

type Props = Callbacks & { k: number; content: StageContent; padding: StagePadding; start: StageStart };

type Mk = { marker: Marker; el: HTMLElement; inner: HTMLElement };
type Rect = { x0: number; y0: number; x1: number; y1: number };
type Side = 'r' | 'l' | 't' | 'b' | 'c';
type StageCluster = Cluster<MapItem> & { region?: string };

function createStage(
  root: HTMLDivElement,
  container: HTMLDivElement,
  k: number,
  initial: StageContent,
  initialPadding: StagePadding,
  start: StageStart,
  cb: { current: Callbacks },
) {
  const shift = Math.log2(k);
  const Z = (design: number) => design + shift;
  const D = (real: number) => real - shift;
  const tokens = readMapTokens();
  const glow = Number.parseFloat(readToken('--glow-opacity')) || 0;
  const settle = readEasing('--ease-standard');
  /**
   * The camera's easing: the theme's curve averaged with its own mirror image. The token alone
   * spends its first third on nearly all of the travel and then settles for a long time, which
   * would unroll the globe in half a second of a three-second flight. Mirrored, the same curve
   * leaves and arrives equally gently, and the unroll takes up the middle of the move.
   */
  const ease = (t: number) => (settle(t) + 1 - settle(1 - t)) / 2;
  const slow = () => Math.max(readDuration('--duration-slow'), 1);
  const base = () => Math.max(readDuration('--duration-base'), 1);

  let content = initial;
  let items = content.items;
  let byId = new Map(items.map((i) => [i.id, i]));
  let pad = initialPadding;
  let disposed = false;
  let loaded = false;

  const lampCollection = (): FeatureCollection => ({
    type: 'FeatureCollection',
    features: items.map((item, index) => ({
      type: 'Feature',
      properties: { id: item.id, phase: index % GLOW_LAYERS.length, abroad: !!content.home && item.country !== content.home },
      geometry: { type: 'Point', coordinates: item.coords },
    })),
  });

  const arcTargets = () => (content.arcOrigin ? items.filter((i) => i.country !== content.home).map((i) => i.coords) : []);
  const arcData = () => arcCollection(arcTargets().map((to) => ({ from: content.arcOrigin!, to })));

  const override = Number(new URLSearchParams(window.location.search).get('mappx'));
  const budget = override > 0 ? override * 1e6 : PIXEL_BUDGET;
  const pixelRatio = () => {
    const area = Math.max(container.clientWidth * container.clientHeight, 1);
    return clamp(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, Math.sqrt(budget / area)), 0.5, MAX_PIXEL_RATIO);
  };

  /* --- Framing (pure: no map needed, so the first frame can be worked out before the map exists) --- */

  type FitOptions = { maxZoom?: number; minZoom?: number; margin?: number };

  const fitView = (coords: LonLat[], options: FitOptions = {}) => {
    const margin = (options.margin ?? 120) * k;
    const box = fitBox(
      coords,
      container.clientWidth - pad.left - pad.right - 2 * margin,
      container.clientHeight - pad.top - pad.bottom - 2 * margin,
    );
    const raw = D(box.zoom);
    let zoom = clamp(raw, options.minZoom ?? MIN_ZOOM, options.maxZoom ?? MAX_ZOOM);
    // Never come to rest half-unrolled: settle on the flat map or on the globe.
    if (zoom > GLOBE_UNTIL_ZOOM && zoom < FLAT_FROM_ZOOM) zoom = zoom > 3.3 ? FLAT_FROM_ZOOM : GLOBE_UNTIL_ZOOM;
    return { center: box.center, zoom, raw };
  };

  const regionBox = (scope: Scope) =>
    scope.state ? stateBox(scope.state, content.places) : scope.country ? countryBox(scope.country, content.home, content.places) : null;

  /**
   * The frame for a country or a state. A state is fitted to its own outline. A country is fitted
   * to its land where that can be shown flat (Australia, Fiji, India); where the land is too wide
   * for the frame (the USA from coast to coast) it is fitted to its lamps.
   */
  const regionView = (scope: Scope): { center: LonLat; zoom: number; land: boolean } | null => {
    if (!scope.country) return null;
    const own = items.filter((i) => inScope(i, scope)).map((i) => i.coords);
    const box = regionBox(scope);
    if (box && scope.state) return { ...fitView(boxCorners(box), { margin: 36, maxZoom: 8.2, minZoom: STATE_LEVEL_ZOOM + 0.25 }), land: true };
    if (box) {
      const home = scope.country === content.home;
      const view = fitView([...boxCorners(box), ...own], { margin: home ? 16 : 24, maxZoom: 7 });
      // The home country is always shown whole and flat, with one disc per state: if the furniture
      // leaves a little less room than India needs (a layer switch along the top), the tips of the
      // country may pass under the margins, but the frame never falls back to its lamps.
      if (view.raw >= FLAT_FROM_ZOOM - 0.15 || home) return { center: view.center, zoom: Math.max(view.zoom, FLAT_FROM_ZOOM), land: true };
    }
    if (!own.length) return null;
    const view = fitView(own, { margin: 90, maxZoom: 6 });
    return { center: view.center, zoom: Math.max(view.zoom, FLAT_FROM_ZOOM), land: false };
  };

  /* --- Clusters (pure) ---------------------------------------------------- */

  const levelOf = (zoom: number) => clamp(Math.floor(zoom * 2) / 2, 0, Math.floor(MAX_ZOOM * 2) / 2);
  const discSize = (count: number) => (count < 10 ? 64 : count < 25 ? 72 : 80);

  /**
   * Grouping by distance is greedy and works from points, but a disc is 64 to 80 px across: two
   * groups whose discs (or a disc and a lamp in its halo) would touch on screen are one group. All
   * members are of one place, so the merged count still agrees with the panel. Measured at the
   * level's own zoom, the lowest the camera shows it at, so the discs stand clear at every zoom of
   * the level.
   */
  const apart = (groups: Cluster<MapItem>[], level: number): Cluster<MapItem>[] => {
    // At the closest level nothing more is merged: whatever stands apart there must stay tappable.
    if (level >= levelOf(MAX_ZOOM) || groups.length < 2) return groups;
    const scale = TILE * 2 ** level;
    const at = groups.map((g) => ({
      members: [...g.members],
      x: mercX(g.coords[0]) * scale,
      y: mercY(g.coords[1]) * scale,
    }));
    const reach = (n: number) => (n > 1 ? discSize(n) / 2 : 24);
    for (let merged = true; merged; ) {
      merged = false;
      for (let i = 0; i < at.length && !merged; i += 1) {
        for (let j = i + 1; j < at.length && !merged; j += 1) {
          const a = at[i]!;
          const b = at[j]!;
          if (Math.hypot(a.x - b.x, a.y - b.y) >= reach(a.members.length) + reach(b.members.length) + 10) continue;
          const n = a.members.length;
          const m = b.members.length;
          a.x = (a.x * n + b.x * m) / (n + m);
          a.y = (a.y * n + b.y * m) / (n + m);
          a.members.push(...b.members);
          at.splice(j, 1);
          merged = true;
        }
      }
    }
    if (at.length === groups.length) return groups;
    return at.map((g) => ({
      key: g.members.map((m) => m.id).join('+'),
      members: g.members,
      coords: [(g.x / scale) * 360 - 180, invMercY(g.y / scale)] as LonLat,
    }));
  };

  /**
   * Which lamps stand together at a zoom. Lamps merge only with others of their own country and
   * state, so a disc's number is always a count of one place and agrees with the panel. At the
   * country level (`byState`) each state of the home country is one disc, set on the state's own
   * label point; where two such discs would overlap on screen they are moved apart, which moves
   * no centre: a disc is not a pin.
   */
  const clustersFor = (level: number, byState: boolean): StageCluster[] => {
    const groups = new Map<string, MapItem[]>();
    for (const item of items) {
      const key = `${item.country}|${item.state ?? ''}`;
      const group = groups.get(key);
      if (group) group.push(item);
      else groups.set(key, [item]);
    }
    const out: StageCluster[] = [];
    const regions: StageCluster[] = [];
    for (const members of groups.values()) {
      const first = members[0]!;
      if (byState && first.country === content.home && first.state) {
        const point = content.places?.states.find((s) => s.name === first.state)?.point;
        const mean: LonLat = [
          members.reduce((a, m) => a + m.coords[0], 0) / members.length,
          members.reduce((a, m) => a + m.coords[1], 0) / members.length,
        ];
        regions.push({ key: `state:${first.state}`, members, coords: point ?? mean, region: first.state });
      } else out.push(...apart(clusterAt(members, level), level));
    }
    if (regions.length > 1) {
      // Spread at the scale of the country level, where the discs are seen.
      const scale = TILE * 2 ** (FLAT_FROM_ZOOM + 0.2);
      const at = regions.map((r) => ({
        x: mercX(r.coords[0]) * scale,
        y: mercY(r.coords[1]) * scale,
        r: discSize(r.members.length) / 2,
      }));
      for (let pass = 0; pass < 24; pass += 1) {
        for (let i = 0; i < at.length; i += 1) {
          for (let j = i + 1; j < at.length; j += 1) {
            const a = at[i]!;
            const b = at[j]!;
            const dx = b.x - a.x || 0.01;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            const want = a.r + b.r + 14;
            if (d >= want) continue;
            // The smaller disc gives way further than the larger.
            const push = want - d;
            const shareA = b.r / (a.r + b.r);
            a.x -= (dx / d) * push * shareA;
            a.y -= (dy / d) * push * shareA;
            b.x += (dx / d) * push * (1 - shareA);
            b.y += (dy / d) * push * (1 - shareA);
          }
        }
      }
      regions.forEach((r, i) => {
        r.coords = [(at[i]!.x / scale) * 360 - 180, invMercY(at[i]!.y / scale)];
      });
    }
    return [...regions, ...out];
  };

  const stateLevel = (zoom: number) => zoom >= DISCS_FROM_ZOOM && zoom < STATE_LEVEL_ZOOM;
  const separation = new Map<string, number>();

  /** The lowest zoom level at which this lamp stands alone, or with only those it can never leave. */
  const separationZoom = (item: MapItem) => {
    const known = separation.get(item.id);
    if (known !== undefined) return known;
    // Grouping by distance is greedy, so a lamp can stand apart at one level and be gathered in
    // again at the next. Work down from the closest level and keep the lowest from which it stays apart.
    let found = levelOf(MAX_ZOOM);
    for (let l = levelOf(MAX_ZOOM); l >= levelOf(MIN_ZOOM); l -= 0.5) {
      const own = clustersFor(l, stateLevel(l)).find((c) => c.members.includes(item));
      if (!own || own.region || !(own.members.length === 1 || coLocated(own.members, MAX_ZOOM))) break;
      found = l;
    }
    separation.set(item.id, found);
    return found;
  };

  /** The view that shows one centre standing apart from its neighbours. */
  const centreView = (item: MapItem) => {
    // Close enough to stand apart, and no closer than its surroundings can explain: a lone centre
    // on an island is shown from further off than one in a crowded district.
    const apart = separationZoom(item);
    const zoom = Math.min(Math.max(apart + 0.45, clamp(apart + 2, FLAT_FROM_ZOOM + 0.4, SELECT_ZOOM)), MAX_ZOOM);
    return { center: item.coords, zoom };
  };

  const startView = (): { center: LonLat; zoom: number } => {
    if (start.kind === 'region') {
      const view = regionView(start.scope);
      if (view) return view;
    }
    if (start.kind === 'centre') {
      const item = byId.get(start.id);
      if (item) return centreView(item);
    }
    return { center: (start.kind === 'world' && start.center) || content.front, zoom: WORLD_ZOOM };
  };

  const first = startView();
  const map = new MapLibreMap({
    container,
    style: buildStyle(tokens, {
      k,
      lamps: lampCollection(),
      arcs: arcData(),
      litCountries: content.litCountries,
      glow,
    }),
    center: first.center,
    zoom: Z(first.zoom),
    minZoom: Z(MIN_ZOOM),
    maxZoom: Z(MAX_ZOOM),
    maxPitch: 0,
    attributionControl: false,
    pixelRatio: pixelRatio(),
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    keyboard: false,
    boxZoom: false,
    doubleClickZoom: false,
    fadeDuration: 0,
    clickTolerance: 8 * k,
  });
  // North stays up: pinch zooms, two fingers do not rotate (storyboard M1).
  map.touchZoomRotate.disableRotation();
  map.jumpTo({ center: first.center, zoom: Z(first.zoom), padding: pad });

  // Depth for the jewel: a highlight and a darkened limb, laid over the canvas and under the labels.
  const shade = document.createElement('div');
  shade.className = 'map-shade';
  map.getCanvasContainer().appendChild(shade);

  /* --- Camera state ------------------------------------------------------ */

  const zoomD = () => D(map.getZoom());
  const center = (): LonLat => {
    const c = map.getCenter();
    return [c.lng, c.lat];
  };
  /** 1 on the globe, 0 on the flat map. */
  const globeness = () => clamp((FLAT_FROM_ZOOM - zoomD()) / (FLAT_FROM_ZOOM - GLOBE_UNTIL_ZOOM), 0, 1);
  const isGlobe = () => globeness() > 0.5;

  /** The globe's disc on screen: radius in px and the cosine of the horizon angle. */
  const globeDisc = () => {
    const h = container.clientHeight;
    const f = h / 2 / Math.tan((map.getVerticalFieldOfView() * RAD) / 2);
    const R = (TILE * 2 ** map.getZoom()) / (2 * Math.PI) / Math.cos(map.getCenter().lat * RAD);
    const sin = R / (R + f);
    return { radius: f * Math.tan(Math.asin(sin)), horizon: sin };
  };

  const onFront = (coords: LonLat) =>
    !isGlobe() || Math.cos(angularDistance(center(), coords) * RAD) > globeDisc().horizon + 0.03;

  /** Screen position, on the copy of the world nearest the centre. */
  const screen = (coords: LonLat) => {
    const c = map.getCenter();
    return map.project([c.lng + wrap180(coords[0] - c.lng), coords[1]]);
  };

  /** The part of the window the panels leave to the map. */
  const freeRect = (): Rect => ({
    x0: pad.left,
    y0: pad.top,
    x1: container.clientWidth - pad.right,
    y1: container.clientHeight - pad.bottom,
  });
  const inRect = (p: { x: number; y: number }, r: Rect, grow = 0) =>
    p.x > r.x0 - grow && p.x < r.x1 + grow && p.y > r.y0 - grow && p.y < r.y1 + grow;

  /** Everything laid over the map (panel, card, controls, hint, foot strip), as boxes in the map's own px. */
  const overlays = (): Rect[] => {
    const origin = container.getBoundingClientRect();
    const out: Rect[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('[data-map-obstacle]')) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      out.push({ x0: r.left - origin.left, y0: r.top - origin.top, x1: r.right - origin.left, y1: r.bottom - origin.top });
    }
    return out;
  };

  /* --- Markers ----------------------------------------------------------- */

  const mk = (className: string, coords: LonLat): Mk => {
    const el = document.createElement('div');
    el.className = 'map-mk';
    const inner = document.createElement('div');
    inner.className = className;
    el.appendChild(inner);
    // MapLibre owns the outer element (position, and opacity 0 behind the globe); the inner one is ours.
    const marker = new Marker({ element: el, subpixelPositioning: true, opacity: '1', opacityWhenCovered: '0' })
      .setLngLat(coords)
      .addTo(map);
    return { marker, el, inner };
  };

  /* --- Clusters ---------------------------------------------------------- */

  let clusters: StageCluster[] = [];
  let clusterOf = new Map<string, StageCluster>();
  let level = NaN;
  let discsOn = false;
  let byState = false;
  const lampState = new Map<string, { clustered?: boolean; dim?: boolean }>();
  const discs = new Map<string, { cluster: StageCluster; mk: Mk; radius: number }>();

  const setLamp = (id: string, state: Record<string, boolean>) => {
    if (loaded) map.setFeatureState({ source: LAMPS_SOURCE, id }, state);
  };
  const setLampFlag = (id: string, flag: 'clustered' | 'dim', value: boolean) => {
    const known = lampState.get(id) ?? {};
    if (known[flag] === value) return;
    known[flag] = value;
    lampState.set(id, known);
    setLamp(id, { [flag]: value });
  };

  const makeDisc = (cluster: StageCluster) => {
    const m = mk('map-disc', cluster.coords);
    const size = discSize(cluster.members.length);
    m.inner.style.setProperty('--d', String(size));
    if (cluster.region) m.inner.dataset.region = cluster.region;
    const count = document.createElement('span');
    count.textContent = String(cluster.members.length);
    m.inner.appendChild(count);
    return { cluster, mk: m, radius: (size / 2) * k };
  };

  /** True while this cluster is drawn as one thing (a disc, or an open fan) and not as its lamps. */
  const isMerged = (own: StageCluster | undefined) =>
    !!own && ((discsOn && (!!own.region || own.members.length > 1)) || fan?.cluster.key === own.key);

  const updateClusters = (force = false) => {
    const zoom = zoomD();
    const next = levelOf(zoom);
    const on = zoom >= DISCS_FROM_ZOOM;
    const states = stateLevel(zoom);
    if (!force && next === level && on === discsOn && states === byState) return;
    if (force || next !== level || states !== byState) {
      clusters = clustersFor(next, states);
      clusterOf = new Map();
      for (const c of clusters) for (const m of c.members) clusterOf.set(m.id, c);
    }
    level = next;
    discsOn = on;
    byState = states;
    if (fan && !clusters.some((c) => c.key === fan!.cluster.key)) closeFan(false);
    syncClusterVisuals();
  };

  const syncClusterVisuals = () => {
    for (const item of items) setLampFlag(item.id, 'clustered', isMerged(clusterOf.get(item.id)));
    const want = new Map<string, StageCluster>();
    if (discsOn) {
      for (const c of clusters) if ((c.region || c.members.length > 1) && fan?.cluster.key !== c.key) want.set(c.key, c);
    }
    for (const [key, disc] of discs) {
      if (want.has(key)) continue;
      disc.mk.marker.remove();
      discs.delete(key);
    }
    for (const [key, c] of want) if (!discs.has(key)) discs.set(key, makeDisc(c));
    syncSelection();
    scheduleLayout();
  };

  /* --- Selection and fan-out --------------------------------------------- */

  let selectedId: string | null = null;
  let highlight = new Set<string>();
  let focus: Scope = { country: null, state: null };
  let ring: Mk | null = null;
  let fan: { cluster: StageCluster; mk: Mk; slots: { id: string; dx: number; dy: number; el: HTMLElement; side: Side }[] } | null =
    null;

  const syncSelection = () => {
    const item = selectedId ? byId.get(selectedId) : undefined;
    if (fan) for (const slot of fan.slots) slot.el.dataset.active = String(slot.id === selectedId);
    const own = item ? clusterOf.get(item.id) : undefined;
    const inFan = !!item && !!fan && fan.slots.some((s) => s.id === item.id);
    const merged = isMerged(own) && !inFan;
    // A selected centre that is inside a disc lights the disc: the card never points at nothing.
    for (const disc of discs.values()) {
      const holds = merged && disc.cluster.key === own?.key;
      if (disc.mk.inner.dataset.active !== String(holds)) disc.mk.inner.dataset.active = String(holds);
    }
    if (!item || inFan || merged) {
      ring?.marker.remove();
      ring = null;
      return;
    }
    if (!ring) {
      ring = mk('map-ring', item.coords);
      ring.inner.innerHTML = '<i class="map-ring-edge"></i>';
    }
    ring.marker.setLngLat(item.coords);
  };

  /**
   * Open co-located lamps as a ring around their shared point. The stored
   * coordinates are untouched: the ring is an offset in screen pixels.
   */
  const openFan = (cluster: StageCluster) => {
    if (fan?.cluster.key === cluster.key) return;
    closeFan(false);
    const m = mk('map-fan', cluster.coords);
    const n = cluster.members.length;
    const r = FAN_RADIUS * k;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'map-fan-lines');
    svg.setAttribute('viewBox', `${-r} ${-r} ${2 * r} ${2 * r}`);
    svg.style.width = svg.style.height = `${2 * r}px`;
    m.inner.appendChild(svg);
    const hub = document.createElement('i');
    hub.className = 'map-fan-hub';
    m.inner.appendChild(hub);
    // Turn the ring so that no member lands on a neighbouring lamp or disc. Upright is preferred:
    // two then sit above and below, where their names have room between the panels.
    const origin = screen(cluster.coords);
    const others = [
      ...items.filter((i) => !cluster.members.includes(i) && onFront(i.coords)).map((i) => screen(i.coords)),
    ];
    const clearance = (turn: number) => {
      let least = Infinity;
      for (let i = 0; i < n; i += 1) {
        const a = turn + (i * 2 * Math.PI) / n;
        for (const o of others) {
          least = Math.min(least, Math.hypot(origin.x + Math.cos(a) * r - o.x, origin.y + Math.sin(a) * r - o.y));
        }
      }
      return Math.min(least, 90 * k);
    };
    let turn = -Math.PI / 2;
    for (const candidate of [-90, -60, -120, 0, -30, -150].map((deg) => (deg * Math.PI) / 180)) {
      if (clearance(candidate) > clearance(turn) + 1) turn = candidate;
    }
    const slots = cluster.members.map((member, i) => {
      const angle = turn + (i * 2 * Math.PI) / n;
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', '0');
      line.setAttribute('y1', '0');
      line.setAttribute('x2', String(dx));
      line.setAttribute('y2', String(dy));
      svg.appendChild(line);
      const node = document.createElement('div');
      node.className = 'map-fan-node';
      node.style.left = `${dx}px`;
      node.style.top = `${dy}px`;
      node.style.setProperty('--i', String(i));
      const side: Side = Math.cos(angle) > 0.35 ? 'r' : Math.cos(angle) < -0.35 ? 'l' : Math.sin(angle) < 0 ? 't' : 'b';
      // One line on the map: the name. What tells two of the same name apart is on the card.
      const label = document.createElement('b');
      label.className = 'map-fan-label';
      label.dataset.side = side;
      label.textContent = nameOf(member);
      node.appendChild(document.createElement('i'));
      node.appendChild(label);
      m.inner.appendChild(node);
      return { id: member.id, dx, dy, el: node, side };
    });
    fan = { cluster, mk: m, slots };
    syncClusterVisuals();
  };

  const closeFan = (sync = true) => {
    if (!fan) return;
    fan.mk.marker.remove();
    fan = null;
    if (sync) syncClusterVisuals();
  };

  const fanIfShared = (id: string) => {
    const own = clusterOf.get(id);
    if (own && !own.region && own.members.length > 1 && coLocated(own.members, MAX_ZOOM)) openFan(own);
  };

  /* --- Labels: one pass, a fixed order ------------------------------------ */

  /** A centre's name as the map shows it: without "(USA)" where the panel already names the USA (names.ts). */
  const nameOf = (item: MapItem | undefined) => (item ? shownName(item, focus.country) : '');

  type Shown = { mk: Mk; kind: string; text: string; box: Rect; hiddenAt: number | null };
  const labels = new Map<string, Shown>();

  // Sizes are read from the page itself, once per distinct label, so the pass knows each box exactly.
  const measurer = document.createElement('div');
  measurer.className = 'map-measure';
  root.appendChild(measurer);
  const sizes = new Map<string, { w: number; h: number }>();
  const sizeOf = (kind: string, text: string) => {
    const key = `${kind}|${text}`;
    let size = sizes.get(key);
    if (!size) {
      measurer.className = `map-measure map-label map-label-${kind}`;
      measurer.textContent = text;
      size = { w: measurer.offsetWidth, h: measurer.offsetHeight };
      sizes.set(key, size);
    }
    return size;
  };
  // A size taken before the theme fonts arrived is wrong: measure again once they have.
  void document.fonts?.ready.then(() => {
    sizes.clear();
    if (!disposed) scheduleLayout();
  });

  const boxAt = (p: { x: number; y: number }, size: { w: number; h: number }, side: Side, gap: number, dx = 0, dy = 0): Rect => {
    const { w, h } = size;
    switch (side) {
      case 'r':
        return { x0: p.x + gap, y0: p.y - h / 2, x1: p.x + gap + w, y1: p.y + h / 2 };
      case 'l':
        return { x0: p.x - gap - w, y0: p.y - h / 2, x1: p.x - gap, y1: p.y + h / 2 };
      case 't':
        return { x0: p.x - w / 2, y0: p.y - gap - h, x1: p.x + w / 2, y1: p.y - gap };
      case 'b':
        return { x0: p.x - w / 2, y0: p.y + gap, x1: p.x + w / 2, y1: p.y + gap + h };
      default:
        return { x0: p.x - w / 2 + dx, y0: p.y - h / 2 + dy, x1: p.x + w / 2 + dx, y1: p.y + h / 2 + dy };
    }
  };
  const overlap = (a: Rect, b: Rect, grow = 0) => a.x0 < b.x1 + grow && a.x1 > b.x0 - grow && a.y0 < b.y1 + grow && a.y1 > b.y0 - grow;
  const touchesCircle = (b: Rect, c: { x: number; y: number; r: number }) => {
    const nx = clamp(c.x, b.x0, b.x1);
    const ny = clamp(c.y, b.y0, b.y1);
    return Math.hypot(c.x - nx, c.y - ny) < c.r;
  };

  let layoutQueued = false;
  let lastLayout = 0;
  let nearest: string | null = null;
  const scheduleLayout = () => {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(() => {
      layoutQueued = false;
      if (!disposed) layout();
    });
  };

  const nearestTo = (target: { x: number; y: number }) => {
    let best: { id: string; d: number } | null = null;
    const globe = isGlobe();
    const middle = map.unproject([target.x, target.y]);
    for (const item of items) {
      // On the globe a lamp may be behind the horizon, where the screen says nothing: measure on the sphere.
      const p = screen(item.coords);
      const d = globe ? angularDistance([middle.lng, middle.lat], item.coords) : Math.hypot(p.x - target.x, p.y - target.y);
      if (!best || d < best.d) best = { id: item.id, d };
    }
    return best?.id ?? null;
  };

  const layout = () => {
    if (!loaded || disposed) return;
    lastLayout = performance.now();
    const w = container.clientWidth;
    const h = container.clientHeight;
    const zoom = zoomD();
    const globe = isGlobe();
    const flat = zoom >= FLAT_FROM_ZOOM - 0.05;
    const over = overlays();
    const free = freeRect();
    const viewport: Rect = { x0: 0, y0: 0, x1: w, y1: h };
    const under = (p: { x: number; y: number }, r: number) => over.some((o) => inRect(p, o, r));

    const taken: Rect[] = [];
    const circles: { x: number; y: number; r: number; own?: string }[] = [];
    const shown = new Set<string>();
    let light = false;

    /* Lamps and discs: what is drawn, what is set aside, what stands in a label's way. */
    const singles: { item: MapItem; p: { x: number; y: number }; dim: boolean }[] = [];
    const lampRadius = (flat ? 15 : 6) * k;
    for (const item of items) {
      const outside = !!focus.state && !inScope(item, focus);
      if (isMerged(clusterOf.get(item.id)) || !onFront(item.coords)) {
        setLampFlag(item.id, 'dim', outside);
        continue;
      }
      const p = screen(item.coords);
      if (!inRect(p, viewport, 40 * k)) {
        setLampFlag(item.id, 'dim', outside);
        continue;
      }
      const covered = under(p, lampRadius);
      setLampFlag(item.id, 'dim', outside || covered);
      circles.push({ x: p.x, y: p.y, r: (item.id === selectedId ? 34 : flat ? 18 : 8) * k, own: item.id });
      if (!covered && inRect(p, free)) light = true;
      if (!covered) singles.push({ item, p, dim: outside });
    }
    for (const disc of discs.values()) {
      const p = screen(disc.cluster.coords);
      const outside = !!focus.state && !disc.cluster.members.some((m) => inScope(m, focus));
      // Under a panel, or cut by the window's edge: a disc is either wholly in the picture or set aside.
      const cut = !inRect(p, viewport, -disc.radius);
      const covered = under(p, disc.radius * 0.6) || cut;
      const dim = String(outside || covered);
      if (disc.mk.inner.dataset.dim !== dim) disc.mk.inner.dataset.dim = dim;
      if (disc.mk.inner.dataset.cut !== String(cut)) disc.mk.inner.dataset.cut = String(cut);
      disc.mk.inner.dataset.covered = String(covered);
      disc.mk.inner.dataset.outside = String(outside);
      if (!inRect(p, viewport, disc.radius)) continue;
      circles.push({ x: p.x, y: p.y, r: disc.radius + 5 * k, own: disc.cluster.key });
      if (!covered && inRect(p, free)) light = true;
    }

    const blocked = (box: Rect, own?: string, slack = 0) =>
      box.x0 < 0 ||
      box.y0 < 0 ||
      box.x1 > w ||
      box.y1 > h ||
      over.some((o) => overlap(box, o, 6 * k)) ||
      taken.some((t) => overlap(box, t, 4 * k + slack)) ||
      circles.some((c) => c.own !== own && touchesCircle(box, { ...c, r: c.r + slack }));

    const draw = (key: string, kind: string, text: string, coords: LonLat, box: Rect, side: Side, gap: number, dx = 0, dy = 0) => {
      let label = labels.get(key);
      if (label && (label.kind !== kind || label.text !== text)) {
        label.mk.marker.remove();
        labels.delete(key);
        label = undefined;
      }
      if (!label) {
        const m = mk(`map-label map-label-${kind}`, coords);
        m.inner.textContent = text;
        label = { mk: m, kind, text, box, hiddenAt: null };
        labels.set(key, label);
      }
      const { inner, marker } = label.mk;
      const at = marker.getLngLat();
      if (at.lng !== coords[0] || at.lat !== coords[1]) marker.setLngLat(coords);
      if (inner.dataset.side !== side) inner.dataset.side = side;
      inner.style.setProperty('--gap', `${gap}px`);
      inner.style.setProperty('--dx', `${dx}px`);
      inner.style.setProperty('--dy', `${dy}px`);
      if (inner.dataset.on !== 'true') inner.dataset.on = 'true';
      label.box = box;
      label.hiddenAt = null;
      taken.push(box);
      shown.add(key);
    };

    /** Put a label on the first side where it touches nothing more important. */
    const place = (
      key: string,
      kind: string,
      text: string,
      coords: LonLat,
      p: { x: number; y: number },
      sides: Side[],
      gap: number,
      options: { own?: string; must?: boolean; slack?: number; dx?: number; dy?: number } = {},
    ) => {
      const size = sizeOf(kind, text);
      let side = sides.find((s) => !blocked(boxAt(p, size, s, gap, options.dx, options.dy), options.own, options.slack));
      if (!side && options.must) {
        // The selected name is always drawn: failing a clear side, the one that at least keeps off the panels.
        side = sides.find((s) => {
          const box = boxAt(p, size, s, gap);
          return box.x0 >= 0 && box.y0 >= 0 && box.x1 <= w && box.y1 <= h && !over.some((o) => overlap(box, o));
        }) ?? sides[0];
      }
      if (!side) return false;
      draw(key, kind, text, coords, boxAt(p, size, side, gap, options.dx, options.dy), side, gap, options.dx, options.dy);
      return true;
    };

    /* 1. The selected centre's name, on its plate. */
    const selected = selectedId ? byId.get(selectedId) : undefined;
    const selectedInFan = !!selected && !!fan && fan.slots.some((s) => s.id === selected.id);
    if (selected && ring && !selectedInFan && onFront(selected.coords)) {
      place('selected', 'selected', nameOf(selected), selected.coords, screen(selected.coords), ['t', 'b', 'r', 'l'], 42 * k, {
        own: selected.id,
        must: true,
        slack: 6 * k,
      });
    }

    /* 2. The open fan: its hub, its members and their names keep their ground. */
    if (fan) {
      const origin = screen(fan.cluster.coords);
      for (const slot of fan.slots) {
        const p = { x: origin.x + slot.dx, y: origin.y + slot.dy };
        circles.push({ x: p.x, y: p.y, r: 36 * k, own: fan.cluster.key });
        const member = byId.get(slot.id);
        if (member) taken.push(boxAt(p, sizeOf(slot.id === selectedId ? 'selected' : 'fan', nameOf(member)), slot.side, 44 * k));
      }
      circles.push({ x: origin.x, y: origin.y, r: 14 * k, own: fan.cluster.key });
    }

    /* 3. State discs carry their state's name. */
    for (const disc of discs.values()) {
      const region = disc.cluster.region;
      if (!region || disc.mk.inner.dataset.covered === 'true' || disc.mk.inner.dataset.outside === 'true') continue;
      const p = screen(disc.cluster.coords);
      if (!inRect(p, viewport)) continue;
      place(`caption:${region}`, 'caption', region, disc.cluster.coords, p, ['b', 't', 'l', 'r'], disc.radius + 9 * k, {
        own: disc.cluster.key,
      });
    }

    /* 4. Single lamps, named: the tour's chosen ones first, then as many of the rest as fit. */
    const eligible = (label: PlaceLabel) => zoom >= label.from && zoom < label.to && onFront(label.coords);
    const countryNames = new Set(
      content.labels.filter((l) => (l.kind === 'country' || l.kind === 'home' || l.kind === 'home-small') && eligible(l)).map((l) => l.text.toLowerCase()),
    );
    let named = 0;
    const namedIds = new Set<string>();
    const nameable = singles.filter(({ item, dim }) => item.id !== selectedId && !dim);
    for (const pass of ['bright', 'rest'] as const) {
      for (const { item, p } of nameable) {
        const bright = highlight.has(item.id);
        if (bright !== (pass === 'bright')) continue;
        if (!bright && (!flat || named >= MAX_NAME_LABELS || !inRect(p, free, 20 * k))) continue;
        // A centre named after its country is already named by the country's own label.
        if (countryNames.has(item.name.toLowerCase())) continue;
        const kind = bright ? 'name-bright' : 'name';
        if (place(`name:${item.id}`, kind, nameOf(item), item.coords, p, ['r', 'l', 't', 'b'], (flat ? 22 : 14) * k, { own: item.id })) {
          named += 1;
          namedIds.add(item.id);
        }
      }
    }

    /* 5 onward. Reference names and the art-directed labels, least important last. */
    const soleOfCountry = selected && items.filter((i) => i.country === selected.country).length === 1 ? selected.country : null;
    // Words a centre already puts on the map. A district or city of the same name nearby would say it twice.
    const spoken = new Set<string>();
    for (const [key, label] of labels) {
      if (shown.has(key) && (key === 'selected' || key.startsWith('name:'))) spoken.add(label.text.toLowerCase());
    }
    if (fan) for (const slot of fan.slots) spoken.add(nameOf(byId.get(slot.id)).toLowerCase());
    const placeKind = (kind: PlaceLabel['kind']) => {
      for (const label of content.labels) {
        if (label.kind !== kind || !eligible(label)) continue;
        const p = screen(label.coords);
        if (!inRect(p, viewport, 30 * k)) continue;
        if (kind === 'state' && shown.has(`caption:${label.text}`)) continue;
        // a district is known by its bare name (its label reads "Chennai District")
        if (kind === 'district' && spoken.has(label.id.replace(/^district:/, '').toLowerCase())) continue;
        if (kind === 'country' || kind === 'home' || kind === 'home-small') {
          // No country name where the selected centre already says it.
          if (selected && (selected.name.toLowerCase() === label.text.toLowerCase() || soleOfCountry === label.text)) continue;
        }
        place(`place:${label.id}`, kind, label.text, label.coords, p, ['c'], 0, { dx: label.dx * k, dy: label.dy * k });
      }
    };
    for (const kind of LABEL_ORDER) {
      placeKind(kind);
      if (kind !== 'state' || !flat) continue;
      // Major cities, placed from the centres themselves: quiet place names beside lamps that are set aside.
      for (const id of content.cities) {
        const single = singles.find((s) => s.item.id === id);
        if (!single || !single.dim || namedIds.has(id) || id === selectedId || spoken.has(single.item.name.toLowerCase())) continue;
        if (place(`city:${id}`, 'city', single.item.name, single.item.coords, single.p, ['r', 'l', 't', 'b'], 22 * k, { own: id })) {
          spoken.add(single.item.name.toLowerCase());
        }
      }
    }

    /* Whatever was not placed this time fades, and is removed once it has. */
    const now = performance.now();
    for (const [key, label] of labels) {
      if (shown.has(key)) continue;
      if (label.hiddenAt === null) {
        label.hiddenAt = now;
        label.mk.inner.dataset.on = 'false';
      } else if (now - label.hiddenAt > 700) {
        label.mk.marker.remove();
        labels.delete(key);
      }
    }
    if (labels.size > shown.size) window.setTimeout(scheduleLayout, 750);

    /* No lamp in the free area: tell the parent which is nearest, so it can offer the way back. */
    const lost = light ? null : nearestTo({ x: (free.x0 + free.x1) / 2, y: (free.y0 + free.y1) / 2 });
    if (lost !== nearest && !(programmatic && map.isMoving())) {
      nearest = lost;
      cb.current.onNearest?.(lost);
    }
  };

  /* --- Camera moves ------------------------------------------------------ */

  let programmatic = false;
  let arrive: (() => void) | null = null;
  const spin = { on: false, resumeAt: 0, restUntil: 0, rested: false, speed: 0 };
  const holdSpin = (ms = SPIN_RESUME_MS) => {
    spin.resumeAt = performance.now() + ms;
    spin.speed = 0;
  };

  /**
   * One camera gesture. Nearby targets ease directly, so the globe turns,
   * swells and unrolls in a single move; far ones fly an arc that pulls back
   * to the globe on the way. Under reduced motion the camera jumps.
   */
  const move = (
    target: { center: LonLat; zoom: number },
    options: { duration?: number; instant?: boolean; then?(): void } = {},
  ) => {
    const zoom = clamp(target.zoom, MIN_ZOOM, MAX_ZOOM);
    const to = { center: target.center, zoom: Z(zoom), padding: pad, bearing: 0, pitch: 0 };
    arrive = null;
    holdSpin();
    programmatic = true;
    if (options.instant || prefersReducedMotion()) {
      map.jumpTo(to);
      programmatic = false;
      updateClusters();
      options.then?.();
      scheduleLayout();
      return;
    }
    arrive = options.then ?? null;
    const distance = angularDistance(center(), target.center);
    const from = zoomD();
    const dz = Math.abs(from - zoom);
    if (distance > 38 && Math.max(from, zoom) > GLOBE_UNTIL_ZOOM) {
      map.flyTo({
        ...to,
        minZoom: Z(Math.min(from, zoom, WORLD_ZOOM)),
        curve: 1.25,
        duration: options.duration ?? clamp(2600 + distance * 16, 3200, 5200),
        easing: ease,
        essential: true,
      });
    } else {
      map.easeTo({
        ...to,
        duration: options.duration ?? clamp(slow() * 0.8 + dz * 640 + distance * 30, slow(), 3200),
        easing: ease,
        essential: true,
      });
    }
  };

  const tapCluster = (cluster: StageCluster) => {
    if (coLocated(cluster.members, MAX_ZOOM)) {
      openFan(cluster);
      move({ center: cluster.coords, zoom: zoomD() }, { duration: slow() });
      return;
    }
    const view = fitView(
      cluster.members.map((m) => m.coords),
      { margin: 150 },
    );
    if (view.zoom < zoomD() + 0.6) view.zoom = Math.min(MAX_ZOOM, zoomD() + 1.4);
    move(view);
  };

  /* --- Taps -------------------------------------------------------------- */

  let swallowUntil = 0;

  map.on('click', (e) => {
    if (performance.now() < swallowUntil) {
      swallowUntil = 0;
      return;
    }
    const { x, y } = e.point;
    const reach = HIT_RADIUS * k;
    cb.current.onGesture?.();
    if (fan) {
      const origin = screen(fan.cluster.coords);
      let best: { id: string; d: number } | null = null;
      for (const slot of fan.slots) {
        const d = Math.hypot(origin.x + slot.dx - x, origin.y + slot.dy - y);
        if (d <= reach && (!best || d < best.d)) best = { id: slot.id, d };
      }
      if (best) {
        cb.current.onPick(best.id);
        return;
      }
      closeFan();
    }
    let hit: { d: number; cluster?: StageCluster; item?: MapItem } | null = null;
    for (const disc of discs.values()) {
      if (disc.mk.inner.dataset.covered === 'true') continue;
      const p = screen(disc.cluster.coords);
      const d = Math.hypot(p.x - x, p.y - y);
      // Compare by distance beyond the disc's edge, so a big disc does not steal a tap on a lamp beside it.
      const beyond = Math.max(0, d - Math.max(disc.radius - reach, 0));
      if (beyond <= reach && (!hit || beyond < hit.d)) hit = { d: beyond, cluster: disc.cluster };
    }
    for (const item of items) {
      if (isMerged(clusterOf.get(item.id)) || !onFront(item.coords)) continue;
      const p = screen(item.coords);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= reach && (!hit || d < hit.d)) hit = { d, item };
    }
    if (!hit) {
      cb.current.onPick(null);
      return;
    }
    if (hit.cluster) {
      // A state's disc is the same thing as its chip in the panel.
      if (hit.cluster.region) cb.current.onRegion?.({ country: content.home, state: hit.cluster.region });
      else tapCluster(hit.cluster);
      return;
    }
    // On the globe there are no discs: a lamp that stands in a crowd opens the crowd's country.
    const own = clusterOf.get(hit.item!.id);
    if (own && own.members.length > 1 && !coLocated(own.members, MAX_ZOOM)) {
      const country = own.members[0]!.country;
      if (isGlobe() && country && cb.current.onRegion) cb.current.onRegion({ country, state: null });
      else tapCluster(own);
    } else if (own && own.members.length > 1) tapCluster(own);
    else cb.current.onPick(hit.item!.id);
  });

  /* --- Events ------------------------------------------------------------ */

  let globe = true;
  const decor = { gx: NaN, gy: NaN, gr: NaN, g: NaN };
  const updateDecor = () => {
    const amount = clamp((globeness() - 0.72) / 0.28, 0, 1);
    const g = Math.round(amount * 100) / 100;
    if (g !== decor.g) {
      decor.g = g;
      root.style.setProperty('--g', String(g));
    }
    if (g === 0) return;
    const p = map.project(map.getCenter());
    const { radius } = globeDisc();
    const gx = Math.round(p.x * 2) / 2;
    const gy = Math.round(p.y * 2) / 2;
    const gr = Math.round(radius * 2) / 2;
    if (gx !== decor.gx || gy !== decor.gy || gr !== decor.gr) {
      decor.gx = gx;
      decor.gy = gy;
      decor.gr = gr;
      root.style.setProperty('--gx', `${gx}px`);
      root.style.setProperty('--gy', `${gy}px`);
      root.style.setProperty('--gr', `${gr}px`);
    }
  };

  /* Arcs: drawn outward once, and each shown only while its far end faces the viewer. */
  let arcFrame = 0;
  const setArcs = (p: number) => {
    if (!loaded) return;
    map.setPaintProperty(ARC_LAYERS[0], 'line-gradient', arcGradient(tokens.arc, p, 0.5, 0.3), { validate: false });
    map.setPaintProperty(ARC_LAYERS[1], 'line-gradient', arcGradient(tokens.arc, p), { validate: false });
  };
  /** Draw the arcs outward from India over about a second. */
  const drawArcs = (delay = 0) => {
    cancelAnimationFrame(arcFrame);
    if (prefersReducedMotion()) {
      setArcs(1);
      return;
    }
    setArcs(0);
    const begin = performance.now() + delay;
    const step = (now: number) => {
      const p = clamp((now - begin) / 1100, 0, 1);
      if (p > 0) setArcs(ease(p));
      if (p < 1 && !disposed) arcFrame = requestAnimationFrame(step);
    };
    arcFrame = requestAnimationFrame(step);
  };
  let arcVis: number[] = [];
  const updateArcVisibility = () => {
    if (!loaded || globeness() <= 0) return;
    const { horizon } = globeDisc();
    const here = center();
    arcTargets().forEach((to, id) => {
      // Hidden while the far end is behind the horizon; it fades in as the end comes round.
      const lift = Math.cos(angularDistance(here, to) * RAD) - horizon;
      const vis = Math.round(clamp((lift - 0.02) / 0.12, 0, 1) * 20) / 20;
      if (arcVis[id] === vis) return;
      arcVis[id] = vis;
      map.setFeatureState({ source: ARCS_SOURCE, id }, { vis });
    });
  };

  let waveTimers: number[] = [];
  /** Lamps light in a wave outward from the front of the globe, then the arcs draw. */
  const entrance = (span = 1500) => {
    for (const timer of waveTimers) window.clearTimeout(timer);
    waveTimers = [];
    if (prefersReducedMotion() || !isGlobe()) {
      for (const item of items) setLamp(item.id, { lit: true });
      setArcs(1);
      return;
    }
    const origin = content.arcOrigin ?? content.front;
    const far = Math.max(...items.map((i) => angularDistance(origin, i.coords)), 1);
    for (const item of items) {
      setLamp(item.id, { lit: false });
      const delay = 250 + span * (angularDistance(origin, item.coords) / far) ** 0.55;
      waveTimers.push(window.setTimeout(() => !disposed && setLamp(item.id, { lit: true }), delay));
    }
    drawArcs(250 + span);
  };

  const view = { atMin: false, atMax: false };
  const reportView = () => {
    const zoom = zoomD();
    // On the globe MapLibre adjusts the zoom with the centre's latitude, so the home globe's zoom
    // drifts a little as the idle turn levels it: anywhere near it is the limit.
    const atMin = zoom <= MIN_ZOOM + 0.04 || (isGlobe() && zoom <= MIN_ZOOM + 0.2);
    const atMax = zoom >= MAX_ZOOM - 0.04;
    if (atMin === view.atMin && atMax === view.atMax) return;
    view.atMin = atMin;
    view.atMax = atMax;
    cb.current.onView?.({ atMin, atMax });
  };

  const onZoom = () => {
    updateClusters();
    reportView();
    const now = isGlobe();
    if (now !== globe) {
      globe = now;
      cb.current.onRegime?.(now);
      // The arcs redraw each time the map rolls back up into the globe.
      if (now) drawArcs(200);
    }
  };
  map.on('zoom', onZoom);
  map.on('render', updateDecor);
  map.on('move', () => {
    // Labels are re-laid a few times a second while the camera moves, and once more when it stops.
    if (performance.now() - lastLayout > 110) scheduleLayout();
  });

  const userTouched = () => {
    holdSpin();
    arrive = null;
    programmatic = false;
    cb.current.onGesture?.();
  };
  map.on('dragstart', userTouched);
  map.on('touchstart', userTouched);
  map.on('mousedown', userTouched);
  map.on('wheel', userTouched);

  map.on('moveend', () => {
    if (map.isMoving()) return;
    const wasProgrammatic = programmatic;
    programmatic = false;
    scheduleLayout();
    if (arrive) {
      const then = arrive;
      arrive = null;
      then();
      return;
    }
    if (wasProgrammatic) return;
    // A visitor's own move: keep them from the poles, and never leave the map half-unrolled.
    const zoom = zoomD();
    const [lng, lat] = center();
    const rest =
      zoom > GLOBE_UNTIL_ZOOM + 0.04 && zoom < FLAT_FROM_ZOOM - 0.04
        ? zoom > (GLOBE_UNTIL_ZOOM + FLAT_FROM_ZOOM) / 2
          ? FLAT_FROM_ZOOM
          : GLOBE_UNTIL_ZOOM
        : zoom;
    const safeLat = clamp(lat, -52, 66);
    if (rest !== zoom || safeLat !== lat) {
      move({ center: [lng, safeLat], zoom: rest }, { duration: slow(), then: () => cb.current.onSettle?.() });
    } else cb.current.onSettle?.();
  });

  // A lost context on a kiosk that runs for weeks must not leave a dead map: the parent remounts this component.
  map.on('webglcontextlost', () => cb.current.onContextLost?.());

  const applyFocus = () => {
    const name = focus.state ?? '';
    for (const id of STATE_FOCUS_LAYERS) map.setFilter(id, ['==', ['get', 'name'], name]);
    map.setFilter(STATE_VEIL_LAYER, name ? ['!=', ['get', 'name'], name] : ['==', ['get', 'name'], '']);
  };

  map.on('load', () => {
    if (disposed) return;
    loaded = true;
    globe = isGlobe();
    // Anything worked out before the style arrived was not handed to the map: start the lamps' states again.
    lampState.clear();
    applyFocus();
    updateClusters(true);
    if (selectedId) setLamp(selectedId, { active: true });
    for (const id of highlight) setLamp(id, { bright: true });
    entrance();
    reportView();
    cb.current.onRegime?.(globe);
    cb.current.onReady?.();
  });

  /* --- The idle turn, the breathing of the lamps, the beacon -------------- */

  let visible = true;
  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
  });
  observer.observe(container);

  let beacon: Mk | null = null;
  let beaconAt = performance.now() + 4200;
  let beaconTurn = 0;
  /** One lamp, in turn, sends out a single slow ring. Lamps abroad and at home alternate, so the eye is led round. */
  const sendBeacon = () => {
    beacon?.marker.remove();
    beacon = null;
    const free = freeRect();
    const front = items.filter((i) => onFront(i.coords) && inRect(screen(i.coords), free));
    if (!front.length) return;
    const abroad = front.filter((i) => i.country !== content.home);
    const pool = beaconTurn % 2 === 0 && abroad.length ? abroad : front;
    const item = pool[Math.floor(beaconTurn / 2) % pool.length]!;
    beaconTurn += 1;
    beacon = mk('map-beacon', item.coords);
    const own = beacon;
    own.inner.addEventListener('animationend', () => {
      own.marker.remove();
      if (beacon === own) beacon = null;
    });
  };

  let frame = 0;
  let last = performance.now();
  let lastBreath = 0;
  let lastArcs = 0;
  let breathing = false;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // Nothing is drawn while the scene is hidden or off screen: MapLibre renders on demand and this loop is the only driver.
    if (!loaded || document.hidden || !visible) return;
    if (now - lastArcs > 120) {
      lastArcs = now;
      updateArcVisibility();
    }
    if (prefersReducedMotion()) return;
    const onGlobe = globeness() > 0.98;

    if (spin.on && onGlobe && now >= spin.resumeAt && !map.isMoving()) {
      const c = map.getCenter();
      const off = wrap180(c.lng - content.front[0]);
      let target = SPIN_DEGREES_PER_SECOND;
      if (now < spin.restUntil) target = 0;
      else if (!spin.rested && off > -16 && off <= 0) {
        // Ease to a rest as the home view comes to the front.
        target = SPIN_DEGREES_PER_SECOND * Math.max(0.1, -off / 16);
        if (off > -0.35) {
          spin.rested = true;
          spin.restUntil = now + SPIN_REST_MS;
          target = 0;
        }
      } else if (Math.abs(off) > 60) spin.rested = false;
      spin.speed += (target - spin.speed) * Math.min(1, dt * 2.2);
      if (spin.speed > 0.01) {
        programmatic = true;
        map.jumpTo({ center: [c.lng + spin.speed * dt, c.lat + (content.front[1] - c.lat) * Math.min(1, dt * 0.4)] });
        programmatic = false;
      }
    }

    // The touch cue belongs to the home globe at rest: nothing selected, nothing being shown off.
    if (onGlobe && !selectedId && !highlight.size && now >= beaconAt) {
      beaconAt = now + BEACON_EVERY_MS;
      sendBeacon();
    }

    // Lamps breathe out of step on the globe; on the flat map they hold steady.
    if (onGlobe && glow > 0 && now - lastBreath > 90) {
      lastBreath = now;
      breathing = true;
      GLOW_LAYERS.forEach((id, phase) => {
        const wave = Math.sin((now / 5700) * 2 * Math.PI + (phase * 2 * Math.PI) / GLOW_LAYERS.length);
        map.setPaintProperty(id, 'circle-opacity', haloOpacity((0.72 + 0.26 * wave) * glow), { validate: false });
      });
    } else if (!onGlobe && breathing) {
      breathing = false;
      for (const id of GLOW_LAYERS) map.setPaintProperty(id, 'circle-opacity', haloOpacity(0.9 * glow), { validate: false });
    }
  };
  frame = requestAnimationFrame(tick);

  const resize = new ResizeObserver(() => {
    map.resize();
    map.setPixelRatio(pixelRatio());
    scheduleLayout();
  });
  resize.observe(container);

  /* --- The handle -------------------------------------------------------- */

  const selectVisuals = (item: MapItem) => {
    updateClusters();
    if (selectedId === item.id) fanIfShared(item.id);
    scheduleLayout();
  };

  const handle: MapStageHandle & { setContent(next: StageContent): void; dispose(): void } = {
    world(options) {
      closeFan();
      spin.rested = true;
      spin.restUntil = 0;
      move({ center: options?.center ?? content.front, zoom: WORLD_ZOOM }, { instant: options?.instant, then: () => holdSpin(1200) });
    },
    frame(scope, options) {
      closeFan();
      const view = regionView(scope);
      if (!view) return handle.world(options);
      move(view, { instant: options?.instant, duration: options?.duration });
    },
    face(coords, options) {
      if (!coords.length) return;
      closeFan();
      const view = fitView(coords, { maxZoom: WORLD_ZOOM + 0.2, minZoom: WORLD_ZOOM + 0.2 });
      move(view, { duration: options?.duration });
    },
    setSelected(id, options) {
      if (selectedId && selectedId !== id) setLamp(selectedId, { active: false });
      selectedId = id && byId.has(id) ? id : null;
      const item = selectedId ? byId.get(selectedId) : undefined;
      if (!item) {
        if (fan) closeFan(false);
        syncClusterVisuals();
        return;
      }
      setLamp(item.id, { active: true });
      if (fan && !fan.slots.some((s) => s.id === item.id)) closeFan(false);
      syncClusterVisuals();
      if (!options?.move) {
        fanIfShared(item.id);
        return;
      }
      const then = () => selectVisuals(item);
      // A country's only centre is shown with its land round it, so the place can be recognised.
      const land = options.within ? regionView(options.within) : null;
      if (land?.land && land.zoom >= separationZoom(item)) {
        move(land, { instant: options.instant, then });
        return;
      }
      const wanted = centreView(item).zoom;
      const p = screen(item.coords);
      const inView = !isGlobe() && inRect(p, freeRect());
      // Already in view and close enough: only pan. Otherwise go to the zoom that suits it.
      const zoom = inView ? Math.max(zoomD(), wanted) : wanted;
      move({ center: item.coords, zoom }, { instant: options.instant, then });
    },
    setHighlight(ids) {
      const next = new Set(ids ?? []);
      for (const id of highlight) if (!next.has(id)) setLamp(id, { bright: false });
      for (const id of next) if (!highlight.has(id)) setLamp(id, { bright: true });
      highlight = next;
      scheduleLayout();
    },
    setFocus(scope) {
      if (focus.country === scope.country && focus.state === scope.state) return;
      focus = { country: scope.country, state: scope.state };
      // An open fan's names follow the new context ("Atlanta" under USA, "Atlanta (USA)" on the globe).
      for (const slot of fan?.slots ?? []) {
        const label = slot.el.querySelector('.map-fan-label');
        if (label) label.textContent = nameOf(byId.get(slot.id));
      }
      if (loaded) applyFocus();
      scheduleLayout();
    },
    setPadding(next) {
      pad = next;
    },
    refit() {
      if (!loaded) return;
      if (prefersReducedMotion()) map.jumpTo({ padding: pad });
      else {
        programmatic = true;
        map.easeTo({ padding: pad, duration: base(), easing: ease, essential: true });
      }
      scheduleLayout();
    },
    zoomBy(delta) {
      closeFan();
      let zoom = clamp(zoomD() + delta, MIN_ZOOM, MAX_ZOOM);
      if (zoom > GLOBE_UNTIL_ZOOM && zoom < FLAT_FROM_ZOOM) zoom = delta > 0 ? FLAT_FROM_ZOOM + 0.1 : WORLD_ZOOM;
      if (zoom <= GLOBE_UNTIL_ZOOM) zoom = WORLD_ZOOM;
      // Never about the bare middle of the window: about the selected lamp, or the lamp nearest the middle of the free area.
      const free = freeRect();
      const anchor = byId.get(selectedId ?? nearestTo({ x: (free.x0 + free.x1) / 2, y: (free.y0 + free.y1) / 2 }) ?? '');
      // A zoom by the buttons is the visitor's own move: when it ends, the panel is told, as after a pinch.
      const settled = () => cb.current.onSettle?.();
      if (!anchor || zoom <= WORLD_ZOOM) {
        move({ center: center(), zoom }, { duration: slow(), then: settled });
        return;
      }
      const held = !isGlobe() && inRect(screen(anchor.coords), free, -40 * k);
      if (!held) {
        // The lamp is out of sight: going in goes to it; coming out keeps the middle and lets it come into view.
        move({ center: delta > 0 ? anchor.coords : center(), zoom }, { duration: slow(), then: settled });
        return;
      }
      arrive = settled;
      holdSpin();
      programmatic = true;
      // jumpTo has no `around`; a zero-length ease is the reduced-motion equivalent.
      if (prefersReducedMotion()) map.easeTo({ zoom: Z(zoom), around: anchor.coords, padding: pad, duration: 0 });
      else map.easeTo({ zoom: Z(zoom), around: anchor.coords, padding: pad, duration: slow(), easing: ease, essential: true });
    },
    goTo(id) {
      const item = byId.get(id);
      if (!item) return;
      closeFan();
      // On arrival the panel is told, as after a move by hand: it names the country now in view.
      move({ center: item.coords, zoom: isGlobe() ? WORLD_ZOOM : zoomD() }, { then: () => cb.current.onSettle?.() });
    },
    regionInView(scope) {
      if (isGlobe() || !scope.country) return false;
      const box = regionBox(scope);
      const points = box ? boxCorners(box) : items.filter((i) => inScope(i, scope)).map((i) => i.coords);
      if (!points.length) return false;
      const at = points.map(screen);
      const region: Rect = {
        x0: Math.min(...at.map((p) => p.x)),
        y0: Math.min(...at.map((p) => p.y)),
        x1: Math.max(...at.map((p) => p.x)),
        y1: Math.max(...at.map((p) => p.y)),
      };
      return overlap(region, freeRect());
    },
    nearestLamp() {
      const free = freeRect();
      return nearestTo({ x: (free.x0 + free.x1) / 2, y: (free.y0 + free.y1) / 2 });
    },
    setSpin(on) {
      spin.on = on;
      if (on) holdSpin(600);
    },
    stop() {
      arrive = null;
      map.stop();
      holdSpin();
    },
    swallowTap() {
      swallowUntil = performance.now() + 700;
    },
    debug() {
      const origin = fan ? screen(fan.cluster.coords) : null;
      return {
        zoom: zoomD(),
        center: center(),
        globe: isGlobe(),
        moving: map.isMoving(),
        pixelRatio: map.getPixelRatio(),
        padding: pad,
        lamp(id) {
          const item = byId.get(id);
          if (!item) return null;
          const p = screen(item.coords);
          const state = lampState.get(id);
          return { x: p.x, y: p.y, clustered: state?.clustered === true, front: onFront(item.coords), dim: state?.dim === true };
        },
        discs: [...discs.values()].map((d) => {
          const p = screen(d.cluster.coords);
          return {
            key: d.cluster.key,
            count: d.cluster.members.length,
            x: p.x,
            y: p.y,
            coLocated: !d.cluster.region && coLocated(d.cluster.members, MAX_ZOOM),
            region: d.cluster.region ?? null,
            states: [...new Set(d.cluster.members.map((m) => m.state ?? ''))],
            dim: d.mk.inner.dataset.dim === 'true',
            cut: d.mk.inner.dataset.cut === 'true',
          };
        }),
        fan: fan && origin ? fan.slots.map((s) => ({ id: s.id, x: origin.x + s.dx, y: origin.y + s.dy })) : [],
        labels: [...labels]
          .filter(([, l]) => l.hiddenAt === null)
          .map(([key, l]) => ({ key, kind: l.kind, text: l.text, ...l.box })),
        arcs: { shown: arcVis.filter((v) => v > 0).length, total: arcTargets().length },
        nearest,
        map,
        loseContext() {
          map.getCanvas().getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
        },
      };
    },
    setContent(next) {
      content = next;
      items = next.items;
      byId = new Map(items.map((i) => [i.id, i]));
      separation.clear();
      lampState.clear();
      selectedId = null;
      highlight = new Set();
      focus = { country: null, state: null };
      closeFan(false);
      for (const label of labels.values()) label.mk.marker.remove();
      labels.clear();
      arcVis = [];
      if (!loaded) return;
      map.removeFeatureState({ source: LAMPS_SOURCE });
      map.removeFeatureState({ source: ARCS_SOURCE });
      map.getSource<GeoJSONSource>(LAMPS_SOURCE)?.setData(lampCollection());
      map.getSource<GeoJSONSource>(ARCS_SOURCE)?.setData(arcData());
      map.setFilter('countries-lit', ['in', ['get', 'iso'], ['literal', next.litCountries]]);
      applyFocus();
      updateClusters(true);
      // The new layer's lamps come up quickly: a cross-fade, not a second entrance.
      entrance(readDuration('--duration-base'));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(arcFrame);
      for (const timer of waveTimers) window.clearTimeout(timer);
      observer.disconnect();
      resize.disconnect();
      measurer.remove();
      map.remove();
    },
  };
  return handle;
}

export const MapStage = forwardRef<MapStageHandle, Props>(function MapStage(
  { k, content, padding, start, onPick, onRegion, onRegime, onView, onNearest, onSettle, onGesture, onReady, onContextLost },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<typeof createStage> | null>(null);
  const callbacks = useRef<Callbacks>({ onPick, onRegion, onRegime, onView, onNearest, onSettle, onGesture, onReady, onContextLost });
  const shown = useRef(content);

  useEffect(() => {
    callbacks.current = { onPick, onRegion, onRegime, onView, onNearest, onSettle, onGesture, onReady, onContextLost };
  });

  useEffect(() => {
    if (!root.current || !container.current) return;
    const created = createStage(root.current, container.current, k, content, padding, start, callbacks);
    stage.current = created;
    shown.current = content;
    return () => {
      created.dispose();
      stage.current = null;
    };
    // One map per mount. The parent remounts (by key) when the UI scale changes or the context is lost;
    // a change of content goes through setContent below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  useEffect(() => {
    if (shown.current === content) return;
    shown.current = content;
    stage.current?.setContent(content);
  }, [content]);

  useImperativeHandle(
    ref,
    () => ({
      world: (o) => stage.current?.world(o),
      frame: (s, o) => stage.current?.frame(s, o),
      face: (c, o) => stage.current?.face(c, o),
      setSelected: (id, o) => stage.current?.setSelected(id, o),
      setHighlight: (ids) => stage.current?.setHighlight(ids),
      setFocus: (scope) => stage.current?.setFocus(scope),
      setPadding: (p) => stage.current?.setPadding(p),
      refit: () => stage.current?.refit(),
      zoomBy: (d) => stage.current?.zoomBy(d),
      goTo: (id) => stage.current?.goTo(id),
      regionInView: (scope) => stage.current?.regionInView(scope) ?? false,
      nearestLamp: () => stage.current?.nearestLamp() ?? null,
      setSpin: (on) => stage.current?.setSpin(on),
      stop: () => stage.current?.stop(),
      swallowTap: () => stage.current?.swallowTap(),
      debug: () => stage.current?.debug() ?? null,
    }),
    [],
  );

  return (
    <div ref={root} className="map-stage" style={{ '--k': k } as CSSProperties}>
      <div className="map-halo" />
      <div ref={container} className="map-gl" />
    </div>
  );
});
