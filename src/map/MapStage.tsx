/**
 * The one long-lived MapLibre instance.
 *
 * Mount this OUTSIDE the CSS-scaled 1920x1080 canvas: a WebGL canvas inside
 * `transform: scale()` renders soft and gets its pointer maths distorted. It
 * sizes itself to its container in real device pixels.
 *
 * The parent talks to it through the imperative handle; MapLibre owns the
 * camera and React never re-renders the map.
 */
import { Map as MapLibreMap, setWorkerUrl, type GeoJSONSource, type MapGeoJSONFeature } from 'maplibre-gl';
// MapLibre resolves its worker at runtime, which a bundler cannot follow, so
// the worker is bundled here and handed over explicitly.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection, Point } from 'geojson';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { buildStyle, CENTRES_SOURCE, CLUSTER_LAYER, PIN_LAYER } from './style.ts';
import { readMapTokens } from './tokens.ts';

setWorkerUrl(workerUrl);

export type CentrePoint = { id: string; name: string; country: string; coords: [number, number] };

export type Camera = { center: [number, number]; zoom: number; bearing?: number; pitch?: number };

export type MapStageHandle = {
  flyTo(camera: Camera, options?: { duration?: number }): void;
  select(id: string | null): void;
  /** Slow eastward drift of the globe; stops on the first touch. */
  setIdleSpin(on: boolean): void;
};

type Props = {
  centres: CentrePoint[];
  initial: Camera;
  onSelect?(id: string | null): void;
  onCamera?(zoom: number): void;
};

/** Half the 64 px minimum touch target: taps within this of a pin count. */
const HIT_RADIUS = 32;
const SPIN_DEGREES_PER_SECOND = 3;
const MAX_PIXEL_RATIO = 1.5;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const MapStage = forwardRef<MapStageHandle, Props>(function MapStage(
  { centres, initial, onSelect, onCamera },
  ref,
) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const active = useRef<string | null>(null);
  const spinning = useRef(false);
  const callbacks = useRef({ onSelect, onCamera });
  callbacks.current = { onSelect, onCamera };

  useEffect(() => {
    if (!container.current) return;

    const data: FeatureCollection = {
      type: 'FeatureCollection',
      features: centres.map((c) => ({
        type: 'Feature',
        id: c.id,
        properties: { id: c.id, name: c.name, country: c.country },
        geometry: { type: 'Point', coordinates: c.coords },
      })),
    };

    const map = new MapLibreMap({
      container: container.current,
      style: buildStyle(readMapTokens(), data),
      center: initial.center,
      zoom: initial.zoom,
      minZoom: 1.2,
      maxZoom: 14,
      attributionControl: false,
      pixelRatio: Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO),
      dragRotate: false,
      pitchWithRotate: false,
      fadeDuration: 0,
    });
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();

    const setActive = (id: string | null) => {
      if (active.current) map.setFeatureState({ source: CENTRES_SOURCE, id: active.current }, { active: false });
      active.current = id;
      if (id) map.setFeatureState({ source: CENTRES_SOURCE, id }, { active: true });
    };

    // One tap handler with a finger-sized hit box, instead of per-layer
    // listeners that only fire on the drawn 8 px dot.
    map.on('click', async (e) => {
      const { x, y } = e.point;
      const hits = map.queryRenderedFeatures(
        [
          [x - HIT_RADIUS, y - HIT_RADIUS],
          [x + HIT_RADIUS, y + HIT_RADIUS],
        ],
        { layers: [PIN_LAYER, CLUSTER_LAYER] },
      );
      const nearest = closest(map, hits, x, y);
      if (!nearest) {
        setActive(null);
        callbacks.current.onSelect?.(null);
        return;
      }
      const at = (nearest.geometry as Point).coordinates as [number, number];
      if (nearest.properties.cluster) {
        const source = map.getSource<GeoJSONSource>(CENTRES_SOURCE);
        const zoom = await source?.getClusterExpansionZoom(nearest.properties.cluster_id as number);
        map.easeTo({ center: at, zoom: Math.min((zoom ?? map.getZoom() + 2) + 0.4, 12), duration: 900 });
        return;
      }
      const id = String(nearest.properties.id);
      setActive(id);
      callbacks.current.onSelect?.(id);
    });

    map.on('zoom', () => callbacks.current.onCamera?.(map.getZoom()));

    // Idle spin: advance the centre a little each frame while nothing else moves.
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (spinning.current && !map.isMoving() && !reducedMotion()) {
        const c = map.getCenter();
        map.jumpTo({ center: [c.lng + SPIN_DEGREES_PER_SECOND * dt, c.lat] });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stopSpin = () => (spinning.current = false);
    map.on('dragstart', stopSpin);
    map.on('touchstart', stopSpin);
    map.on('wheel', stopSpin);

    // A lost context on a kiosk that runs for weeks must not leave a dead map.
    map.on('webglcontextlost', () => console.warn('map: WebGL context lost'));
    map.on('webglcontextrestored', () => map.triggerRepaint());

    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container.current);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; centres and the initial camera are fixed inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({
    flyTo(camera, options) {
      const map = mapRef.current;
      if (!map) return;
      spinning.current = false;
      const target = { bearing: 0, pitch: 0, ...camera };
      if (reducedMotion()) map.jumpTo(target);
      else map.flyTo({ ...target, duration: options?.duration ?? 2600, curve: 1.3, essential: true });
    },
    select(id) {
      const map = mapRef.current;
      if (!map) return;
      if (active.current) map.setFeatureState({ source: CENTRES_SOURCE, id: active.current }, { active: false });
      active.current = id;
      if (id) map.setFeatureState({ source: CENTRES_SOURCE, id }, { active: true });
    },
    setIdleSpin(on) {
      spinning.current = on;
    },
  }));

  return <div ref={container} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />;
});

function closest(map: MapLibreMap, features: MapGeoJSONFeature[], x: number, y: number) {
  let best: MapGeoJSONFeature | undefined;
  let bestDistance = Infinity;
  for (const f of features) {
    const p = map.project((f.geometry as Point).coordinates as [number, number]);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDistance) {
      best = f;
      bestDistance = d;
    }
  }
  return best;
}
