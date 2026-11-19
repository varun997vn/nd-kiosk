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
  TILE,
  wrap180,
  type Cluster,
  type LonLat,
} from './geo.ts';
import type { PlaceLabel } from './labels.ts';
import type { MapItem } from './model.ts';
import {
  ARC_LAYERS,
  ARCS_SOURCE,
  arcGradient,
  buildStyle,
  FLAT_FROM_ZOOM,
  GLOBE_UNTIL_ZOOM,
  GLOW_LAYERS,
  lampOpacity,
  LAMPS_SOURCE,
  STATE_FOCUS_LAYER,
} from './style.ts';
import { prefersReducedMotion, readDuration, readEasing, readMapTokens } from './tokens.ts';
import './map.css';

setWorkerUrl(workerUrl);

/* All zooms below are design zooms: what the zoom would be on a 1920 x 1080 window. */
/** The idle globe: about 770 px across on the design canvas. */
export const WORLD_ZOOM = 2.55;
const MIN_ZOOM = 1.9;
/** Where a town fills the frame. Pins mark the locality, not the door, so there is nothing to see closer. */
export const MAX_ZOOM = 10.6;
/** Numbered discs replace merged lamps from here: the last moments of the fly-in to India. */
const DISCS_FROM_ZOOM = 3.85;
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
/** Name labels appear once this few single lamps are in view. */
const MAX_NAME_LABELS = 12;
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
  arcs: { from: LonLat; to: LonLat }[];
  labels: PlaceLabel[];
  /** ISO codes to light on the world. */
  litCountries: string[];
  /** The place that faces front on the idle globe. */
  front: LonLat;
};

export type FitOptions = { maxZoom?: number; minZoom?: number; margin?: number; duration?: number };

export type StageDebug = {
  zoom: number;
  center: LonLat;
  globe: boolean;
  moving: boolean;
  pixelRatio: number;
  lamp(id: string): { x: number; y: number; clustered: boolean; front: boolean } | null;
  discs: { key: string; count: number; x: number; y: number; coLocated: boolean }[];
  fan: { id: string; x: number; y: number }[];
  map: MapLibreMap;
  loseContext(): void;
};

export type MapStageHandle = {
  /** The idle globe. */
  world(options?: { instant?: boolean }): void;
  /** Frame these places inside the padding. */
  fit(coords: LonLat[], options?: FitOptions): void;
  /** Mark a centre as selected; with `move`, bring it clear of the panels. */
  setSelected(id: string | null, options?: { move?: boolean }): void;
  /** Brighten and name these lamps (the tour's country stop). */
  setHighlight(ids: string[] | null): void;
  /** Light one state of India by name. */
  setFocusState(name: string | null): void;
  /** Room taken by panels, in real px. Applied on the next camera move. */
  setPadding(padding: StagePadding): void;
  zoomBy(delta: number): void;
  /** Slow eastward turn of the idle globe. It waits out touches by itself. */
  setSpin(on: boolean): void;
  /** Stop any camera move where it is. */
  stop(): void;
  debug(): StageDebug | null;
};

type Callbacks = {
  onPick(id: string | null): void;
  onRegime?(globe: boolean): void;
  onGesture?(): void;
  onReady?(): void;
  onContextLost?(): void;
};

type Props = Callbacks & { k: number; content: StageContent; padding: StagePadding };

type Mk = { marker: Marker; el: HTMLElement; inner: HTMLElement };

function createStage(
  root: HTMLDivElement,
  container: HTMLDivElement,
  k: number,
  initial: StageContent,
  initialPadding: StagePadding,
  cb: { current: Callbacks },
) {
  const shift = Math.log2(k);
  const Z = (design: number) => design + shift;
  const D = (real: number) => real - shift;
  const tokens = readMapTokens();
  const settle = readEasing('--ease-standard');
  /**
   * The camera's easing: the theme's curve averaged with its own mirror image. The token alone
   * spends its first third on nearly all of the travel and then settles for a long time, which
   * would unroll the globe in half a second of a three-second flight. Mirrored, the same curve
   * leaves and arrives equally gently, and the unroll takes up the middle of the move.
   */
  const ease = (t: number) => (settle(t) + 1 - settle(1 - t)) / 2;
  const slow = () => Math.max(readDuration('--duration-slow'), 1);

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
      properties: { id: item.id, phase: index % GLOW_LAYERS.length },
      geometry: { type: 'Point', coordinates: item.coords },
    })),
  });

  const override = Number(new URLSearchParams(window.location.search).get('mappx'));
  const budget = override > 0 ? override * 1e6 : PIXEL_BUDGET;
  const pixelRatio = () => {
    const area = Math.max(container.clientWidth * container.clientHeight, 1);
    return clamp(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, Math.sqrt(budget / area)), 0.5, MAX_PIXEL_RATIO);
  };

  const map = new MapLibreMap({
    container,
    style: buildStyle(tokens, {
      k,
      lamps: lampCollection(),
      arcs: arcCollection(content.arcs),
      litCountries: content.litCountries,
    }),
    center: content.front,
    zoom: Z(WORLD_ZOOM),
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
  map.setPadding(pad);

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

  let placeMarkers: { label: PlaceLabel; mk: Mk }[] = [];
  const buildPlaceLabels = () => {
    for (const p of placeMarkers) p.mk.marker.remove();
    placeMarkers = content.labels.map((label) => {
      const m = mk(`map-place map-place-${label.kind}`, label.coords);
      m.inner.textContent = label.text;
      m.inner.dataset.align = label.align;
      m.inner.style.setProperty('--dx', String(label.dx));
      m.inner.style.setProperty('--dy', String(label.dy));
      return { label, mk: m };
    });
    updatePlaceLabels();
  };
  const updatePlaceLabels = () => {
    const zoom = zoomD();
    for (const { label, mk: m } of placeMarkers) {
      const on = zoom >= label.from && zoom < label.to;
      if (m.inner.dataset.on !== String(on)) m.inner.dataset.on = String(on);
    }
  };

  /* --- Clusters ---------------------------------------------------------- */

  let clusters: Cluster<MapItem>[] = [];
  let clusterOf = new Map<string, Cluster<MapItem>>();
  let level = NaN;
  let discsOn = false;
  const lampClustered = new Map<string, boolean>();
  const discs = new Map<string, { cluster: Cluster<MapItem>; mk: Mk; radius: number }>();
  const separation = new Map<string, number>();

  const setLamp = (id: string, state: Record<string, boolean>) => {
    if (loaded) map.setFeatureState({ source: LAMPS_SOURCE, id }, state);
  };

  const levelOf = (zoom: number) => clamp(Math.floor(zoom * 2) / 2, 0, Math.floor(MAX_ZOOM * 2) / 2);

  /** The lowest zoom level at which this lamp stands alone, or with only those it can never leave. */
  const separationZoom = (item: MapItem) => {
    const known = separation.get(item.id);
    if (known !== undefined) return known;
    let found = levelOf(MAX_ZOOM);
    for (let l = levelOf(MIN_ZOOM); l <= levelOf(MAX_ZOOM); l += 0.5) {
      const own = clusterAt(items, l).find((c) => c.members.includes(item));
      if (own && (own.members.length === 1 || coLocated(own.members, MAX_ZOOM))) {
        found = l;
        break;
      }
    }
    separation.set(item.id, found);
    return found;
  };

  const discSize = (count: number) => (count < 10 ? 64 : count < 25 ? 72 : 80);

  const makeDisc = (cluster: Cluster<MapItem>) => {
    const m = mk('map-disc', cluster.coords);
    const size = discSize(cluster.members.length);
    m.inner.style.setProperty('--d', String(size));
    const count = document.createElement('span');
    count.textContent = String(cluster.members.length);
    m.inner.appendChild(count);
    return { cluster, mk: m, radius: (size / 2) * k };
  };

  const updateClusters = (force = false) => {
    const zoom = zoomD();
    const next = levelOf(zoom);
    const on = zoom >= DISCS_FROM_ZOOM;
    if (!force && next === level && on === discsOn) return;
    if (force || next !== level) {
      clusters = clusterAt(items, next);
      clusterOf = new Map();
      for (const c of clusters) for (const m of c.members) clusterOf.set(m.id, c);
    }
    level = next;
    discsOn = on;
    if (fan && !clusters.some((c) => c.key === fan!.cluster.key)) closeFan(false);
    syncClusterVisuals();
  };

  const syncClusterVisuals = () => {
    for (const item of items) {
      const own = clusterOf.get(item.id);
      const merged = !!own && own.members.length > 1 && (discsOn || fan?.cluster.key === own.key);
      if (lampClustered.get(item.id) !== merged) {
        lampClustered.set(item.id, merged);
        setLamp(item.id, { clustered: merged });
      }
    }
    const want = new Map<string, Cluster<MapItem>>();
    if (discsOn) {
      for (const c of clusters) if (c.members.length > 1 && fan?.cluster.key !== c.key) want.set(c.key, c);
    }
    for (const [key, disc] of discs) {
      if (want.has(key)) continue;
      disc.mk.marker.remove();
      discs.delete(key);
    }
    for (const [key, c] of want) if (!discs.has(key)) discs.set(key, makeDisc(c));
    syncSelection();
    scheduleNames();
  };

  /* --- Selection, fan-out and name labels -------------------------------- */

  let selectedId: string | null = null;
  let highlight = new Set<string>();
  let ring: Mk | null = null;
  let fan: { cluster: Cluster<MapItem>; mk: Mk; slots: { id: string; dx: number; dy: number; el: HTMLElement }[] } | null =
    null;

  const syncSelection = () => {
    const item = selectedId ? byId.get(selectedId) : undefined;
    if (fan) for (const slot of fan.slots) slot.el.dataset.active = String(slot.id === selectedId);
    const own = item ? clusterOf.get(item.id) : undefined;
    const inFan = !!item && !!fan && fan.slots.some((s) => s.id === item.id);
    const merged = !!own && own.members.length > 1 && discsOn;
    if (!item || inFan || merged) {
      ring?.marker.remove();
      ring = null;
      return;
    }
    if (!ring) {
      ring = mk('map-ring', item.coords);
      ring.inner.innerHTML = '<i class="map-ring-pulse"></i><i class="map-ring-edge"></i><b class="map-ring-label"></b>';
    }
    ring.marker.setLngLat(item.coords);
    ring.inner.querySelector('.map-ring-label')!.textContent = item.name;
  };

  /**
   * Open co-located lamps as a ring around their shared point. The stored
   * coordinates are untouched: the ring is an offset in screen pixels.
   */
  const openFan = (cluster: Cluster<MapItem>) => {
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
      const side = Math.cos(angle) > 0.35 ? 'r' : Math.cos(angle) < -0.35 ? 'l' : Math.sin(angle) < 0 ? 't' : 'b';
      const label = document.createElement('div');
      label.className = 'map-fan-label';
      label.dataset.side = side;
      const name = document.createElement('b');
      name.textContent = member.name;
      label.appendChild(name);
      if (member.distinction) {
        const sub = document.createElement('span');
        sub.textContent = member.distinction;
        label.appendChild(sub);
      }
      node.appendChild(document.createElement('i'));
      node.appendChild(label);
      m.inner.appendChild(node);
      return { id: member.id, dx, dy, el: node };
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
    if (own && own.members.length > 1 && coLocated(own.members, MAX_ZOOM)) openFan(own);
  };

  const names = new Map<string, Mk>();
  let namesQueued = false;
  const measure = document.createElement('canvas').getContext('2d');
  const scheduleNames = () => {
    if (namesQueued) return;
    namesQueued = true;
    requestAnimationFrame(() => {
      namesQueued = false;
      if (!disposed) updateNames();
    });
  };

  /** Name the single lamps in view when there are few enough to read, each on a side where it fits. */
  const updateNames = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    const inView = (p: { x: number; y: number }) =>
      p.x > pad.left && p.x < w - pad.right && p.y > pad.top * 0.5 && p.y < h - pad.bottom * 0.5;
    const singles: { item: MapItem; p: { x: number; y: number } }[] = [];
    const obstacles: { x: number; y: number; r: number }[] = [];
    const flat = !isGlobe() && zoomD() >= FLAT_FROM_ZOOM - 0.05;
    const shownPlaces = new Set(
      placeMarkers.filter((p) => p.mk.inner.dataset.on === 'true').map((p) => p.label.text.toLowerCase()),
    );
    for (const item of items) {
      const own = clusterOf.get(item.id);
      const merged = !!own && own.members.length > 1 && (discsOn || fan?.cluster.key === own.key);
      if (merged || !onFront(item.coords)) continue;
      const p = screen(item.coords);
      obstacles.push({ x: p.x, y: p.y, r: 14 * k });
      if (item.id === selectedId) continue;
      // A centre named after its country is already named by the country's label.
      if (shownPlaces.has(item.name.toLowerCase())) continue;
      if (highlight.has(item.id) || (flat && inView(p))) singles.push({ item, p });
    }
    for (const disc of discs.values()) {
      const p = screen(disc.cluster.coords);
      obstacles.push({ x: p.x, y: p.y, r: disc.radius + 4 * k });
    }
    if (fan) {
      // The open ring and its names keep the ground round them clear.
      const p = screen(fan.cluster.coords);
      obstacles.push({ x: p.x, y: p.y, r: (FAN_RADIUS + 110) * k });
    }
    if (ring) {
      const p = ring.marker.getLngLat();
      const s = screen([p.lng, p.lat]);
      obstacles.push({ x: s.x, y: s.y - 52 * k, r: 44 * k });
    }
    const wanted = singles.filter(({ item }) => highlight.has(item.id));
    const others = singles.filter(({ item }) => !highlight.has(item.id));
    if (others.length <= MAX_NAME_LABELS) wanted.push(...others);

    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const keep = new Set<string>();
    if (measure) measure.font = `600 ${21 * k}px Mukta, sans-serif`;
    const lineHeight = 26 * k;
    const gap = 16 * k;
    for (const { item, p } of wanted) {
      const width = (measure?.measureText(item.name).width ?? item.name.length * 11 * k) + 8 * k;
      const boxes: Record<string, { x0: number; y0: number; x1: number; y1: number }> = {
        r: { x0: p.x + gap, y0: p.y - lineHeight / 2, x1: p.x + gap + width, y1: p.y + lineHeight / 2 },
        l: { x0: p.x - gap - width, y0: p.y - lineHeight / 2, x1: p.x - gap, y1: p.y + lineHeight / 2 },
        t: { x0: p.x - width / 2, y0: p.y - gap - lineHeight, x1: p.x + width / 2, y1: p.y - gap },
        b: { x0: p.x - width / 2, y0: p.y + gap, x1: p.x + width / 2, y1: p.y + gap + lineHeight },
      };
      const free = (b: { x0: number; y0: number; x1: number; y1: number }) =>
        placed.every((o) => b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1) &&
        obstacles.every((o) => {
          if (o.x === p.x && o.y === p.y) return true;
          const nx = clamp(o.x, b.x0, b.x1);
          const ny = clamp(o.y, b.y0, b.y1);
          return Math.hypot(o.x - nx, o.y - ny) > o.r;
        });
      const side = (['r', 'l', 't', 'b'] as const).find((s) => free(boxes[s]!));
      if (!side) continue;
      placed.push(boxes[side]!);
      keep.add(item.id);
      let label = names.get(item.id);
      if (!label) {
        label = mk('map-name', item.coords);
        label.inner.textContent = item.name;
        names.set(item.id, label);
      }
      label.inner.dataset.side = side;
      label.inner.dataset.bright = String(highlight.has(item.id));
    }
    for (const [id, label] of names) {
      if (keep.has(id)) continue;
      label.marker.remove();
      names.delete(id);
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
  const move = (target: { center: LonLat; zoom: number }, options: { duration?: number; instant?: boolean; then?(): void } = {}) => {
    const zoom = clamp(target.zoom, MIN_ZOOM, MAX_ZOOM);
    const to = { center: target.center, zoom: Z(zoom), padding: pad, bearing: 0, pitch: 0 };
    arrive = null;
    holdSpin();
    programmatic = true;
    if (options.instant || prefersReducedMotion()) {
      map.jumpTo(to);
      programmatic = false;
      options.then?.();
      return;
    }
    arrive = options.then ?? null;
    const distance = angularDistance(center(), target.center);
    const from = zoomD();
    const dz = Math.abs(from - zoom);
    if (distance > 38 && Math.max(from, zoom) > GLOBE_UNTIL_ZOOM) {
      map.flyTo({
        ...to,
        minZoom: Z(Math.min(from, zoom, WORLD_ZOOM - 0.25)),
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

  const fitView = (coords: LonLat[], options: FitOptions = {}) => {
    const margin = (options.margin ?? 120) * k;
    const box = fitBox(
      coords,
      container.clientWidth - pad.left - pad.right - 2 * margin,
      container.clientHeight - pad.top - pad.bottom - 2 * margin,
    );
    let zoom = clamp(D(box.zoom), options.minZoom ?? MIN_ZOOM, options.maxZoom ?? MAX_ZOOM);
    // Never come to rest half-unrolled: settle on the flat map or on the globe.
    if (zoom > GLOBE_UNTIL_ZOOM && zoom < FLAT_FROM_ZOOM) zoom = zoom > 3.3 ? FLAT_FROM_ZOOM : GLOBE_UNTIL_ZOOM;
    return { center: box.center, zoom };
  };

  const tapCluster = (cluster: Cluster<MapItem>) => {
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

  map.on('click', (e) => {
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
    let hit: { d: number; cluster?: Cluster<MapItem>; item?: MapItem } | null = null;
    for (const disc of discs.values()) {
      const p = screen(disc.cluster.coords);
      const d = Math.hypot(p.x - x, p.y - y);
      // Compare by distance beyond the disc's edge, so a big disc does not steal a tap on a lamp beside it.
      const beyond = Math.max(0, d - Math.max(disc.radius - reach, 0));
      if (beyond <= reach && (!hit || beyond < hit.d)) hit = { d: beyond, cluster: disc.cluster };
    }
    for (const item of items) {
      const own = clusterOf.get(item.id);
      if (discsOn && own && own.members.length > 1) continue;
      if (!onFront(item.coords)) continue;
      const p = screen(item.coords);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= reach && (!hit || d < hit.d)) hit = { d, item };
    }
    if (!hit) {
      cb.current.onPick(null);
      return;
    }
    if (hit.cluster) {
      tapCluster(hit.cluster);
      return;
    }
    // On the globe there are no discs: a lamp that stands in a crowd opens the crowd.
    const own = clusterOf.get(hit.item!.id);
    if (own && own.members.length > 1) tapCluster(own);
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

  let arcFrame = 0;
  const setArcs = (p: number) => {
    if (!loaded) return;
    const gradient = arcGradient(tokens.arc, p);
    for (const id of ARC_LAYERS) map.setPaintProperty(id, 'line-gradient', gradient, { validate: false });
  };
  /** Draw the arcs outward from India over about a second. */
  const drawArcs = (delay = 0) => {
    cancelAnimationFrame(arcFrame);
    if (prefersReducedMotion()) {
      setArcs(1);
      return;
    }
    setArcs(0);
    const start = performance.now() + delay;
    const step = (now: number) => {
      const p = clamp((now - start) / 1100, 0, 1);
      if (p > 0) setArcs(ease(p));
      if (p < 1 && !disposed) arcFrame = requestAnimationFrame(step);
    };
    arcFrame = requestAnimationFrame(step);
  };

  let waveTimers: number[] = [];
  /** Lamps light in a wave outward from the front of the globe, then the arcs draw. */
  const entrance = (span = 1500) => {
    for (const timer of waveTimers) window.clearTimeout(timer);
    waveTimers = [];
    if (prefersReducedMotion()) {
      for (const item of items) setLamp(item.id, { lit: true });
      setArcs(1);
      return;
    }
    const far = Math.max(...items.map((i) => angularDistance(content.front, i.coords)), 1);
    for (const item of items) {
      setLamp(item.id, { lit: false });
      const delay = 250 + span * (angularDistance(content.front, item.coords) / far) ** 0.55;
      waveTimers.push(window.setTimeout(() => !disposed && setLamp(item.id, { lit: true }), delay));
    }
    drawArcs(250 + span);
  };

  const onZoom = () => {
    updatePlaceLabels();
    updateClusters();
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

  const userTouched = () => {
    holdSpin();
    arrive = null;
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
    scheduleNames();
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
    const settle =
      zoom > GLOBE_UNTIL_ZOOM + 0.04 && zoom < FLAT_FROM_ZOOM - 0.04
        ? zoom > (GLOBE_UNTIL_ZOOM + FLAT_FROM_ZOOM) / 2
          ? FLAT_FROM_ZOOM
          : GLOBE_UNTIL_ZOOM
        : zoom;
    const safeLat = clamp(lat, -52, 66);
    if (settle !== zoom || safeLat !== lat) move({ center: [lng, safeLat], zoom: settle }, { duration: slow() });
  });

  // A lost context on a kiosk that runs for weeks must not leave a dead map: the parent remounts this component.
  map.on('webglcontextlost', () => cb.current.onContextLost?.());

  map.on('load', () => {
    if (disposed) return;
    loaded = true;
    buildPlaceLabels();
    updateClusters(true);
    if (selectedId) setLamp(selectedId, { active: true });
    entrance();
    cb.current.onReady?.();
  });

  /* --- The idle turn and the breathing of the lamps ---------------------- */

  let visible = true;
  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
  });
  observer.observe(container);

  let frame = 0;
  let last = performance.now();
  let lastBreath = 0;
  let breathing = false;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // Nothing is drawn while the scene is hidden or off screen: MapLibre renders on demand and this loop is the only driver.
    if (!loaded || document.hidden || !visible || prefersReducedMotion()) return;
    const onGlobe = globeness() > 0.98;

    if (spin.on && onGlobe && now >= spin.resumeAt && !map.isMoving()) {
      const c = map.getCenter();
      const off = wrap180(c.lng - content.front[0]);
      let target = SPIN_DEGREES_PER_SECOND;
      if (now < spin.restUntil) target = 0;
      else if (!spin.rested && off > -16 && off <= 0) {
        // Ease to a rest as India comes to the front.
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

    // Lamps breathe out of step on the globe; on the flat map they hold steady.
    if (onGlobe && now - lastBreath > 90) {
      lastBreath = now;
      breathing = true;
      GLOW_LAYERS.forEach((id, phase) => {
        const wave = Math.sin((now / 5700) * 2 * Math.PI + (phase * 2 * Math.PI) / GLOW_LAYERS.length);
        map.setPaintProperty(id, 'circle-opacity', lampOpacity(0.72 + 0.26 * wave), { validate: false });
      });
    } else if (!onGlobe && breathing) {
      breathing = false;
      for (const id of GLOW_LAYERS) map.setPaintProperty(id, 'circle-opacity', lampOpacity(0.9), { validate: false });
    }
  };
  frame = requestAnimationFrame(tick);

  const resize = new ResizeObserver(() => {
    map.resize();
    map.setPixelRatio(pixelRatio());
  });
  resize.observe(container);

  /* --- The handle -------------------------------------------------------- */

  const handle: MapStageHandle & { setContent(next: StageContent): void; dispose(): void } = {
    world(options) {
      closeFan();
      spin.rested = true;
      spin.restUntil = 0;
      move({ center: content.front, zoom: WORLD_ZOOM }, { instant: options?.instant, then: () => holdSpin(1200) });
    },
    fit(coords, options) {
      if (!coords.length) return;
      closeFan();
      move(fitView(coords, options), { duration: options?.duration });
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
      // Close enough to stand apart from its neighbours, and no closer than its surroundings can explain:
      // a lone centre on an island is shown from further off than one in a crowded district.
      const apart = separationZoom(item);
      const wanted = Math.min(Math.max(apart + 0.45, clamp(apart + 2, FLAT_FROM_ZOOM + 0.4, SELECT_ZOOM)), MAX_ZOOM);
      const p = screen(item.coords);
      const inView =
        !isGlobe() &&
        p.x > pad.left &&
        p.x < container.clientWidth - pad.right &&
        p.y > pad.top &&
        p.y < container.clientHeight - pad.bottom;
      // Already in view and close enough: only pan. Otherwise go to the zoom that suits it.
      const zoom = inView ? Math.max(zoomD(), wanted) : wanted;
      move(
        { center: item.coords, zoom },
        {
          then: () => {
            updateClusters();
            if (selectedId === item.id) fanIfShared(item.id);
          },
        },
      );
    },
    setHighlight(ids) {
      const next = new Set(ids ?? []);
      for (const id of highlight) if (!next.has(id)) setLamp(id, { bright: false });
      for (const id of next) if (!highlight.has(id)) setLamp(id, { bright: true });
      highlight = next;
      scheduleNames();
    },
    setFocusState(name) {
      if (loaded) map.setFilter(STATE_FOCUS_LAYER, ['==', ['get', 'name'], name ?? '']);
      else map.once('load', () => map.setFilter(STATE_FOCUS_LAYER, ['==', ['get', 'name'], name ?? '']));
    },
    setPadding(next) {
      pad = next;
    },
    zoomBy(delta) {
      closeFan();
      let zoom = clamp(zoomD() + delta, MIN_ZOOM, MAX_ZOOM);
      if (zoom > GLOBE_UNTIL_ZOOM && zoom < FLAT_FROM_ZOOM) zoom = delta > 0 ? FLAT_FROM_ZOOM + 0.1 : WORLD_ZOOM;
      move({ center: center(), zoom }, { duration: slow() });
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
    debug() {
      const origin = fan ? screen(fan.cluster.coords) : null;
      return {
        zoom: zoomD(),
        center: center(),
        globe: isGlobe(),
        moving: map.isMoving(),
        pixelRatio: map.getPixelRatio(),
        lamp(id) {
          const item = byId.get(id);
          if (!item) return null;
          const p = screen(item.coords);
          return { x: p.x, y: p.y, clustered: lampClustered.get(id) === true, front: onFront(item.coords) };
        },
        discs: [...discs.values()].map((d) => {
          const p = screen(d.cluster.coords);
          return {
            key: d.cluster.key,
            count: d.cluster.members.length,
            x: p.x,
            y: p.y,
            coLocated: coLocated(d.cluster.members, MAX_ZOOM),
          };
        }),
        fan: fan && origin ? fan.slots.map((s) => ({ id: s.id, x: origin.x + s.dx, y: origin.y + s.dy })) : [],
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
      lampClustered.clear();
      selectedId = null;
      highlight = new Set();
      closeFan(false);
      for (const label of names.values()) label.marker.remove();
      names.clear();
      if (!loaded) return;
      map.removeFeatureState({ source: LAMPS_SOURCE });
      map.getSource<GeoJSONSource>(LAMPS_SOURCE)?.setData(lampCollection());
      map.getSource<GeoJSONSource>(ARCS_SOURCE)?.setData(arcCollection(next.arcs));
      map.setFilter('countries-lit', ['in', ['get', 'iso'], ['literal', next.litCountries]]);
      buildPlaceLabels();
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
      map.remove();
    },
  };
  return handle;
}

export const MapStage = forwardRef<MapStageHandle, Props>(function MapStage(
  { k, content, padding, onPick, onRegime, onGesture, onReady, onContextLost },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<typeof createStage> | null>(null);
  const callbacks = useRef<Callbacks>({ onPick, onRegime, onGesture, onReady, onContextLost });
  const shown = useRef(content);

  useEffect(() => {
    callbacks.current = { onPick, onRegime, onGesture, onReady, onContextLost };
  });

  useEffect(() => {
    if (!root.current || !container.current) return;
    const created = createStage(root.current, container.current, k, content, padding, callbacks);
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
      fit: (c, o) => stage.current?.fit(c, o),
      setSelected: (id, o) => stage.current?.setSelected(id, o),
      setHighlight: (ids) => stage.current?.setHighlight(ids),
      setFocusState: (name) => stage.current?.setFocusState(name),
      setPadding: (p) => stage.current?.setPadding(p),
      zoomBy: (d) => stage.current?.zoomBy(d),
      setSpin: (on) => stage.current?.setSpin(on),
      stop: () => stage.current?.stop(),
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
