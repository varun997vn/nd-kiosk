/**
 * The kiosk's map scene (storyboard 05, behaviours M1 to M7).
 *
 * A full-window scene, to be mounted OUTSIDE the app's CSS-scaled canvas.
 * The WebGL canvas fills the window at real device pixels; the panels are
 * laid out on an inner 1920 x 1080 layer scaled by the same factor as
 * KioskViewport, so type and touch targets match the rest of the kiosk at
 * 1080p and at 4K. That factor (k) is also handed to the map, which sizes
 * its zooms, lamps and labels by it.
 *
 * State lives here (layer, breadcrumb scope, selection, tour); the camera
 * lives in MapStage and is driven through its handle.
 */
import { ArrowLeft, ArrowRight, ChevronRight, Globe as GlobeIcon, LayoutGrid, List, Minus, Plus, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { FlameMark } from '../components/motifs/index.ts';
import {
  buttonIcon,
  buttonPrimary,
  buttonSecondary,
  label as labelRecipe,
  panel as panelRecipe,
  sourcePill,
} from '../theme/recipes.ts';
import type { LonLat } from './geo.ts';
import { buildPlaceLabels, COUNTRY_BOUNDS, COUNTRY_ISO } from './labels.ts';
import { MapStage, type MapStageHandle, type StageContent, type StagePadding } from './MapStage.tsx';
import {
  buildLayers,
  countries,
  eastwardFrom,
  GLOBE,
  inScope,
  regionLine,
  scopeName,
  statesOf,
  t,
  websiteLink,
  type Group,
  type MapItem,
  type MapLayer,
  type Scope,
} from './model.ts';
import { StaticMap } from './StaticMap.tsx';
import { prefersReducedMotion, readDuration, readToken } from './tokens.ts';
import './map.css';

/** The panel recipe is `relative`; panels over the map are placed absolutely on the design canvas. */
const panel = panelRecipe.replace('relative ', '');

const CANVAS_W = 1920;
const CANVAS_H = 1080;

/** Layout of the design canvas, in its own px (storyboard 05, "Layout of the scene"). */
const EDGE = 48;
const PANEL_W = 408;
const CARD_W = 468;
const CONTROL_H = 72;
const TOP = EDGE + CONTROL_H + 16;
const FOOT = EDGE + 56 + 8;

/** M7: the map tours itself after this long without a touch. `?maptour=<ms>` overrides it for testing. */
const IDLE_MS = 10_000;
/** A visitor reading an address or the directory is given longer before the map moves under them. */
const IDLE_READING_MS = 25_000;
const TOUR_REST_MS = 6000;

export type MapSceneProps = {
  /** Leave the map. */
  onExit(): void;
  /** Open with this centre selected and in view. */
  focusCentreId?: string;
  /** For harnesses and tests. The kiosk builds its layers from content. */
  layers?: MapLayer[];
};

type Fit = { k: number; offX: number; offY: number };

const measure = (): Fit => {
  const k = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H) || 1;
  return { k, offX: (window.innerWidth - CANVAS_W * k) / 2, offY: (window.innerHeight - CANVAS_H * k) / 2 };
};

function webgl2Available(): boolean {
  if (new URLSearchParams(window.location.search).has('nowebgl')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    // Hand the probe's context straight back: a browser allows only a few.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** A numeral that runs up once when first shown. Under reduced motion it is simply there. */
function CountUp({ value, run }: { value: number; run: boolean }) {
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  useEffect(() => {
    if (!run || prefersReducedMotion()) {
      if (run) setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / 1100, 1);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, run]);
  return <>{shown}</>;
}

const chip =
  'touch-target relative flex h-16 items-center justify-between gap-2 overflow-hidden rounded-md border-2 ' +
  'border-line-strong bg-surface-raised pl-4 pr-3.5 text-left shadow-1 transition-[transform,background-color] ' +
  'duration-fast ease-standard active:scale-[0.98] active:bg-surface-tint ' +
  'aria-pressed:border-highlight aria-pressed:bg-surface-tint';

function Chips({ groups, selected, onChoose }: { groups: Group[]; selected: string | null; onChoose(name: string): void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {groups.map((g) => (
        <button
          key={g.name}
          type="button"
          className={chip}
          aria-pressed={selected === g.name}
          data-chip={g.name}
          onClick={() => onChoose(g.name)}
        >
          {/* Selection is the kumkum edge as well as the lit fill: never colour alone. */}
          {selected === g.name && <span className="absolute inset-y-0 left-0 w-[5px] bg-highlight" />}
          <span className="min-w-0 truncate text-[20px] font-semibold leading-tight text-ink">{g.name}</span>
          <span
            className="font-display text-[26px] font-[560] leading-none text-accent-ink"
            style={{ fontFeatureSettings: '"lnum", "tnum"' }}
          >
            {g.count}
          </span>
        </button>
      ))}
    </div>
  );
}

function Directory({
  items,
  selectedId,
  onPick,
}: {
  items: MapItem[];
  selectedId: string | null;
  onPick(id: string): void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ top: number; height: number } | null>(null);

  // Grouped by country and, where a country has states, by state; inside a group the book's printed order.
  const groups = useMemo(() => {
    const out: { title: string; items: MapItem[] }[] = [];
    for (const country of countries(items)) {
      const own = items.filter((i) => i.country === country.name);
      const states = statesOf(items, country.name);
      if (!states.length) out.push({ title: country.name, items: own });
      else {
        for (const state of states) out.push({ title: state.name, items: own.filter((i) => i.state === state.name) });
        const rest = own.filter((i) => !i.state);
        if (rest.length) out.push({ title: country.name, items: rest });
      }
    }
    const loose = items.filter((i) => !i.country);
    if (loose.length) out.push({ title: '', items: loose });
    return out;
  }, [items]);

  const syncThumb = useCallback(() => {
    const el = list.current;
    if (!el || el.scrollHeight <= el.clientHeight + 1) return setThumb(null);
    const height = Math.max((el.clientHeight / el.scrollHeight) * el.clientHeight, 48);
    const top = (el.scrollTop / (el.scrollHeight - el.clientHeight)) * (el.clientHeight - height);
    setThumb({ top, height });
  }, []);

  useLayoutEffect(syncThumb, [syncThumb, groups]);

  // Two-way sync: a lamp chosen on the map brings its row into view.
  useEffect(() => {
    if (!selectedId) return;
    const el = list.current;
    const row = el?.querySelector<HTMLElement>(`[data-centre-id="${CSS.escape(selectedId)}"]`);
    if (!el || !row) return;
    // Scroll the list itself, by hand: scrollIntoView would also scroll the scene's clipped ancestors.
    const top = row.getBoundingClientRect().top - el.getBoundingClientRect().top;
    const scale = el.getBoundingClientRect().height / el.clientHeight || 1;
    const offset = top / scale + el.scrollTop;
    const head = 56;
    let to = el.scrollTop;
    if (offset < el.scrollTop + head) to = offset - head;
    else if (offset + row.offsetHeight > el.scrollTop + el.clientHeight) to = offset + row.offsetHeight - el.clientHeight;
    if (to !== el.scrollTop) el.scrollTo({ top: to, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [selectedId, groups]);

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={list} className="map-scroll h-full pr-3" onScroll={syncThumb} data-testid="map-directory">
        {groups.map((group) => (
          <section key={group.title}>
            {groups.length > 1 && (
              <h3
                className={`${labelRecipe} sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface-raised py-2.5`}
              >
                <span>{group.title}</span>
                <span className={sourcePill}>{group.items.length}</span>
              </h3>
            )}
            <ul>
              {group.items.map((item) => {
                const selected = item.id === selectedId;
                return (
                  <li key={item.id} className="border-b border-line">
                    <button
                      type="button"
                      data-centre-id={item.id}
                      aria-current={selected || undefined}
                      onClick={() => onPick(item.id)}
                      className={
                        'relative flex min-h-[72px] w-full items-center gap-2 py-2 pl-4 pr-1 text-left ' +
                        'transition-colors duration-fast ease-standard active:bg-surface-tint ' +
                        (selected ? 'bg-surface-tint' : '')
                      }
                    >
                      {selected && <span className="absolute inset-y-0 left-0 w-[5px] bg-accent" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-semibold leading-[28px] text-ink">{item.name}</span>
                        <span className="block truncate text-[19px] leading-[24px] text-ink-muted">
                          {item.distinction ?? regionLine(item)}
                        </span>
                      </span>
                      <ChevronRight aria-hidden className="shrink-0 text-accent-ink" size={24} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {thumb && <span className="map-thumb" style={{ top: thumb.top, height: thumb.height }} />}
    </div>
  );
}

function DetailCard({
  item,
  groupCount,
  onClose,
  onAll,
  onNext,
}: {
  item: MapItem;
  groupCount: number;
  onClose(): void;
  onAll(): void;
  onNext(): void;
}) {
  const place = item.state ?? item.country;
  return (
    <aside
      className={`${panel} map-arrive pointer-events-auto absolute flex flex-col p-8 shadow-3`}
      style={{ right: EDGE, top: TOP, width: CARD_W }}
      data-testid="map-card"
      data-centre={item.id}
    >
      <div className="flex items-start justify-between">
        <span className="inline-flex h-9 items-center rounded-full bg-highlight px-4 text-label font-semibold uppercase text-on-accent">
          {t('map.card.selected')}
        </span>
        <button type="button" className={`${buttonIcon} -mr-2 -mt-2 !h-[72px] !w-[72px]`} aria-label={t('action.close')} onClick={onClose}>
          <X aria-hidden size={30} />
        </button>
      </div>
      <h2 className="mt-1 text-headline text-ink">{item.name}</h2>
      {regionLine(item) && regionLine(item) !== item.name && (
        <p className="mt-1 font-display text-title text-accent-ink">{regionLine(item)}</p>
      )}

      <p className={`${labelRecipe} mt-6`}>{t('label.address')}</p>
      {item.address ? (
        // Exactly as stored: the printed address, flagged oddities included.
        <p className="mt-1.5 text-body text-ink" data-testid="map-card-address">
          {item.address}
        </p>
      ) : (
        <p className="mt-1.5 text-body text-ink-muted" data-testid="map-card-no-address">
          {t('map.card.noAddress')}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        {item.page !== null && <span className={sourcePill}>{t('label.bookPage', { n: item.page })}</span>}
        {item.precision === 'locality' && (
          <span className="text-[19px] leading-[26px] text-ink-muted">{t('label.pinLocality')}</span>
        )}
      </div>

      <div className="mt-7 flex gap-3">
        {place && groupCount > 1 && (
          <button type="button" className={`${buttonSecondary} min-w-0 flex-1 !px-4`} onClick={onAll} data-testid="map-card-all">
            <span className="truncate">{t('map.card.allIn', { n: groupCount, place })}</span>
          </button>
        )}
        <button type="button" className={`${buttonPrimary} !px-6`} onClick={onNext} data-testid="map-card-next">
          {t('nav.next')}
          <ArrowRight aria-hidden size={24} />
        </button>
      </div>
    </aside>
  );
}

export function MapScene({ onExit, focusCentreId, layers: layersProp }: MapSceneProps) {
  const layers = useMemo(() => layersProp ?? buildLayers(), [layersProp]);
  const [layerId, setLayerId] = useState(layers[0]?.id ?? '');
  const layer = layers.find((l) => l.id === layerId) ?? layers[0];

  const [fit, setFit] = useState(measure);
  const [scope, setScope] = useState<Scope>(GLOBE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'overview' | 'directory'>('overview');
  const [globe, setGlobe] = useState(true);
  const [ready, setReady] = useState(false);
  const [touring, setTouring] = useState(false);
  const [crowd, setCrowd] = useState<MapItem[] | null>(null);
  const [mapKey, setMapKey] = useState(0);
  const [fallback, setFallback] = useState(() => !webgl2Available());

  const stage = useRef<MapStageHandle>(null);
  const lastTouch = useRef(performance.now());
  const tour = useRef({ run: 0, centre: -1, country: -1 });
  const losses = useRef<number[]>([]);

  const items = useMemo(() => layer?.items ?? [], [layer]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;
  const scoped = useMemo(() => items.filter((i) => inScope(i, scope)), [items, scope]);

  // The latest values, for callbacks that outlive a render (the tour, the map's events).
  const live = useRef({ scope, selectedId, mode, items, layer, fit, touring });
  useEffect(() => {
    live.current = { scope, selectedId, mode, items, layer, fit, touring };
  });

  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setFit(measure()), 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // The map style is built from the theme's tokens when the map is made, so a change of
  // contrast (data-contrast on <html>) rebuilds it; the DOM labels follow the tokens by themselves.
  useEffect(() => {
    const observer = new MutationObserver(() => setMapKey((key) => key + 1));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-contrast'] });
    return () => observer.disconnect();
  }, []);

  /** Room the panels take from the map, in real px: the camera keeps what it shows inside what is left. */
  const padding = useCallback(
    (card: boolean): StagePadding => {
      const { k, offX, offY } = live.current.fit;
      return {
        left: offX + (EDGE + PANEL_W + 32) * k,
        right: offX + (card ? EDGE + CARD_W + 32 : EDGE) * k,
        top: offY + TOP * k,
        bottom: offY + FOOT * k,
      };
    },
    [],
  );

  const content = useMemo<StageContent | null>(() => {
    if (!layer) return null;
    const front: LonLat = layer.arcOrigin ?? layer.items[0]?.coords ?? [78, 14];
    return {
      items: layer.items,
      arcs: layer.arcOrigin
        ? layer.items.filter((i) => i.country !== layer.home).map((i) => ({ from: layer.arcOrigin!, to: i.coords }))
        : [],
      labels: buildPlaceLabels(layer),
      litCountries: countries(layer.items).flatMap((g) => COUNTRY_ISO[g.name] ?? []),
      // India faces front a little west of the origin, so the south, where the lamps are, sits clear of the limb.
      front: [front[0] - 4, Math.max(front[1], 8) + 3],
    };
  }, [layer]);

  /* --- Actions ------------------------------------------------------------ */

  const frameScope = useCallback((next: Scope) => {
    const s = stage.current;
    const { layer: current } = live.current;
    if (!s || !current) return;
    s.setFocusState(next.state);
    if (!next.country) return s.world();
    const own = current.items.filter((i) => inScope(i, next));
    const bounds = !next.state ? COUNTRY_BOUNDS[next.country] : undefined;
    if (bounds) s.fit(bounds, { margin: 0, duration: 2800 });
    else if (next.state) s.fit(own.map((i) => i.coords), { maxZoom: 7.2, margin: 110, duration: 1800 });
    else s.fit(own.map((i) => i.coords), { maxZoom: 6, margin: 130 });
  }, []);

  const select = useCallback(
    (id: string | null, options: { move?: boolean; keepScope?: boolean } = {}) => {
      const { items: all, scope: current } = live.current;
      const item = id ? all.find((i) => i.id === id) : undefined;
      setCrowd(null);
      setSelectedId(item?.id ?? null);
      stage.current?.setPadding(padding(!!item));
      stage.current?.setSelected(item?.id ?? null, { move: options.move ?? true });
      stage.current?.setSpin(!item && !current.country);
      if (item && !options.keepScope && !inScope(item, current)) {
        // The breadcrumb follows the selection, so the directory always holds the selected row.
        const next = { country: item.country || null, state: current.state ? item.state : null };
        setScope(next);
        stage.current?.setFocusState(next.state);
      }
    },
    [padding],
  );

  const goScope = useCallback(
    (next: Scope, options: { byTour?: boolean } = {}) => {
      const { layer: current } = live.current;
      if (!current) return;
      setCrowd(null);
      setScope(next);
      const own = current.items.filter((i) => inScope(i, next));
      stage.current?.setHighlight(null);
      if (next.country && own.length === 1 && !options.byTour) {
        // A country with one centre flies to it and opens its card (M2).
        setSelectedId(own[0]!.id);
        stage.current?.setFocusState(next.state);
        stage.current?.setPadding(padding(true));
        stage.current?.setSelected(own[0]!.id, { move: true });
        stage.current?.setSpin(false);
        return;
      }
      setSelectedId(null);
      stage.current?.setPadding(padding(false));
      stage.current?.setSelected(null);
      stage.current?.setSpin(!next.country);
      frameScope(next);
      // A state opens its directory; the tour never opens the directory (M7).
      if (!options.byTour) setMode(next.state ? 'directory' : 'overview');
    },
    [frameScope, padding],
  );

  const chooseCountry = (name: string) =>
    goScope(scope.country === name && !scope.state ? GLOBE : { country: name, state: null });
  const chooseState = (name: string) =>
    goScope(scope.state === name ? { country: scope.country, state: null } : { country: scope.country, state: name });

  const next = () => {
    const pool = scoped.length ? scoped : items;
    const index = pool.findIndex((i) => i.id === selectedId);
    const following = pool[(index + 1) % pool.length];
    if (following) select(following.id);
  };

  const showAll = () => {
    if (!selected) return;
    const target: Scope = { country: selected.country || null, state: selected.state };
    setScope(target);
    stage.current?.setFocusState(target.state);
    setMode('directory');
  };

  const switchLayer = (id: string) => {
    if (id === layerId) return;
    stopTour();
    setLayerId(id);
    setScope(GLOBE);
    setSelectedId(null);
    setCrowd(null);
    setMode('overview');
    stage.current?.setPadding(padding(false));
    stage.current?.setFocusState(null);
    stage.current?.world();
    stage.current?.setSpin(true);
  };

  /* --- The idle tour (M7) -------------------------------------------------- */

  const stopTour = useCallback(() => {
    lastTouch.current = performance.now();
    if (!live.current.touring) return;
    tour.current.run += 1;
    setTouring(false);
    // Stops where it is: the camera stays, and so does whatever the tour was showing.
    stage.current?.stop();
    stage.current?.setHighlight(null);
  }, []);

  const startTour = useCallback(() => {
    const current = live.current.layer;
    if (!current || !stage.current) return;
    const run = (tour.current.run += 1);
    setTouring(true);
    setMode('overview');
    const alive = () => tour.current.run === run;
    const wait = (ms: number) => new Promise<boolean>((resolve) => window.setTimeout(() => resolve(alive()), ms));
    const quick = prefersReducedMotion();
    const loop = async () => {
      while (alive()) {
        const home = current.home;
        const topState = home ? statesOf(current.items, home)[0] : undefined;
        if (home) {
          goScope({ country: home, state: null }, { byTour: true });
          if (!(await wait((quick ? 0 : 3000) + TOUR_REST_MS))) return;
        }
        if (home && topState) {
          goScope({ country: home, state: topState.name }, { byTour: true });
          if (!(await wait(quick ? 600 : 2400))) return;
          const pool = current.items.filter((i) => i.state === topState.name);
          tour.current.centre = (tour.current.centre + 1) % pool.length;
          const centre = pool[tour.current.centre];
          if (centre) select(centre.id, { keepScope: true });
          if (!(await wait((quick ? 0 : 1600) + TOUR_REST_MS))) return;
        }
        goScope(GLOBE, { byTour: true });
        stage.current?.setSpin(false);
        if (!(await wait(quick ? 600 : 3600))) return;
        const abroad = eastwardFrom(current);
        if (abroad.length) {
          tour.current.country = (tour.current.country + 1) % abroad.length;
          const name = abroad[tour.current.country]!;
          const own = current.items.filter((i) => i.country === name);
          setScope({ country: name, state: null });
          // Turn the globe to the country without leaving the globe, and name its lamps.
          stage.current?.fit(own.map((i) => i.coords), { maxZoom: 2.75, minZoom: 2.75, duration: 2600 });
          stage.current?.setHighlight(own.map((i) => i.id));
          if (!(await wait((quick ? 0 : 2600) + TOUR_REST_MS))) return;
          stage.current?.setHighlight(null);
        }
      }
    };
    void loop();
  }, [goScope, select]);

  useEffect(() => {
    const override = Number(new URLSearchParams(window.location.search).get('maptour'));
    const timer = window.setInterval(() => {
      const now = live.current;
      if (now.touring || !ready || fallback || document.hidden) return;
      const reading = now.selectedId !== null || now.mode === 'directory';
      const idle = override > 0 ? override : reading ? IDLE_READING_MS : IDLE_MS;
      if (performance.now() - lastTouch.current >= idle) startTour();
    }, 400);
    const onHide = () => document.hidden && stopTour();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      tour.current.run += 1;
    };
  }, [ready, fallback, startTour, stopTour]);

  /* --- The map's own events ------------------------------------------------- */

  const onReady = useCallback(() => {
    setReady(true);
    const now = live.current;
    const s = stage.current;
    if (!s) return;
    // After a remount (lost context, resize) put the visitor back where they were, without a flight.
    if (now.selectedId) {
      s.setPadding(padding(true));
      s.setFocusState(now.scope.state);
      s.setSelected(now.selectedId, { move: true });
    } else if (now.scope.country) frameScope(now.scope);
    else s.setSpin(true);
  }, [frameScope, padding]);

  const onContextLost = useCallback(() => {
    const now = performance.now();
    losses.current = [...losses.current.filter((at) => now - at < 60_000), now];
    setReady(false);
    stopTour();
    // A context that keeps dying is not coming back: fall to the still map rather than flicker.
    if (losses.current.length >= 3) setFallback(true);
    else window.setTimeout(() => setMapKey((key) => key + 1), 350);
  }, [stopTour]);

  // The harness (?spike=map) and its check script read the camera and the lamps' positions through this.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('spike')) return;
    const w = window as unknown as { __mapScene?: unknown };
    w.__mapScene = { debug: () => stage.current?.debug() ?? null };
    return () => {
      delete w.__mapScene;
    };
  }, []);

  const focused = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!focusCentreId || focused.current === focusCentreId || !byId.has(focusCentreId)) return;
    if (!ready && !fallback) return;
    focused.current = focusCentreId;
    select(focusCentreId);
  }, [focusCentreId, ready, fallback, byId, select]);

  if (!layer || !content) return null;

  /* --- What the panel says at this scope ------------------------------------ */

  const home = layer.home;
  const countryGroups = countries(items);
  const stateGroups = scope.country ? statesOf(items, scope.country) : [];
  const place = scopeName(scope);
  const standfirst = !scope.country
    ? layer.standfirst
    : scope.state
      ? (layer.scopeStandfirst.state ?? layer.standfirst)
      : scope.country === home
        ? (layer.scopeStandfirst.home ?? layer.standfirst)
        : (layer.scopeStandfirst.abroad ?? layer.standfirst);
  const crumbs: { label: string; scope: Scope }[] = [
    { label: t('map.crumb.globe'), scope: GLOBE },
    ...(scope.country ? [{ label: scope.country, scope: { country: scope.country, state: null } }] : []),
    ...(scope.state ? [{ label: scope.state, scope }] : []),
  ];
  const groupCount = selected
    ? items.filter((i) => (selected.state ? i.state === selected.state : i.country === selected.country)).length
    : 0;
  const website = websiteLink();
  const hint = touring ? t('map.hint.tour') : fallback ? t('map.hint.still') : globe ? t('map.hint.globe') : t('map.hint.flat');

  const section = (children: ReactNode) => <div className="border-t border-line pt-5">{children}</div>;

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-[var(--map-space)]"
      data-testid="map-scene"
      data-ready={ready || fallback}
      data-regime={fallback ? 'still' : globe ? 'globe' : 'flat'}
      data-touring={touring}
      onPointerDownCapture={() => {
        lastTouch.current = performance.now();
      }}
    >
      {!fallback && (
        <MapStage
          key={`${fit.k.toFixed(3)}:${mapKey}`}
          ref={stage}
          k={fit.k}
          content={content}
          padding={padding(selectedId !== null)}
          onPick={(id) => select(id)}
          onRegime={setGlobe}
          onGesture={() => {
            lastTouch.current = performance.now();
          }}
          onReady={onReady}
          onContextLost={onContextLost}
        />
      )}

      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div
          className="pointer-events-none relative shrink-0"
          style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${fit.k})`, transformOrigin: 'center' }}
        >
          {fallback && (
            <StaticMap
              items={items}
              scope={scope}
              selectedId={selectedId}
              onPick={(id) => select(id)}
              onScope={(s) => goScope(s)}
              onCrowd={setCrowd}
            />
          )}

          {/* Left panel: where you are, what it is, and the ways in. */}
          <section
            className={`${panel} pointer-events-auto absolute flex flex-col gap-4 p-7 shadow-3`}
            style={{ left: EDGE, top: EDGE, width: PANEL_W, height: CANVAS_H - 2 * EDGE }}
            data-testid="map-panel"
          >
            <div className="flex items-center justify-between gap-3">
              <button type="button" className={`${buttonSecondary} !min-h-16 !px-5`} onClick={onExit} data-testid="map-exit">
                <ArrowLeft aria-hidden size={24} />
                {t('nav.back')}
              </button>
              <button
                type="button"
                className={`${buttonSecondary} !min-h-16 !px-5`}
                aria-pressed={mode === 'directory'}
                onClick={() => setMode(mode === 'directory' ? 'overview' : 'directory')}
                data-testid="map-mode"
              >
                {mode === 'directory' ? <LayoutGrid aria-hidden size={24} /> : <List aria-hidden size={24} />}
                {mode === 'directory' ? t('map.overview') : t('map.directory')}
              </button>
            </div>

            <nav className="-my-1 flex min-h-16 flex-wrap items-center" aria-label={t('map.crumb.label')} data-testid="map-crumbs">
              <FlameMark size={22} className="mr-2.5" />
              {crumbs.map((crumb, i) => {
                const current = i === crumbs.length - 1;
                return (
                  <span key={crumb.label} className="flex items-center">
                    {i > 0 && <ChevronRight aria-hidden size={20} className="mx-0.5 text-ink-faint" />}
                    {current ? (
                      <span className={`${labelRecipe} !text-ink`} aria-current="location">
                        {crumb.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`${labelRecipe} touch-target -mx-2 px-2 underline decoration-line-strong decoration-2 underline-offset-[6px]`}
                        onClick={() => goScope(crumb.scope)}
                      >
                        {crumb.label}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>

            <header>
              <h1 className="flex items-baseline gap-4 text-headline text-ink">
                <span className="min-w-0">{place ?? layer.headline}</span>
                {place && (
                  <span className="font-display text-accent-ink" style={{ fontFeatureSettings: '"lnum", "tnum"' }} data-testid="map-count">
                    {scoped.length}
                  </span>
                )}
              </h1>
              {mode === 'overview' && standfirst && <p className="mt-2.5 text-body text-ink">{standfirst}</p>}
            </header>

            {mode === 'overview' ? (
              <>
                {!scope.country &&
                  section(
                    <dl className="flex divide-x divide-line">
                      {layer.counters.map((counter, i) => (
                        <div key={counter.label} className={i === 0 ? 'flex-1 pr-5' : 'flex-1 pl-5'}>
                          <dd
                            className="font-display text-[68px] font-[560] leading-[72px] text-accent-ink"
                            style={{ fontFeatureSettings: '"lnum", "tnum"' }}
                          >
                            <CountUp value={counter.value} run={ready || fallback} />
                          </dd>
                          <dt className="mt-1 text-[19px] leading-[25px] text-ink-muted">{counter.label}</dt>
                        </div>
                      ))}
                    </dl>,
                  )}
                {section(
                  scope.country && stateGroups.length ? (
                    <Chips groups={stateGroups} selected={scope.state} onChoose={chooseState} />
                  ) : (
                    <Chips groups={countryGroups} selected={scope.country} onChoose={chooseCountry} />
                  ),
                )}
                {scope.country && !fallback && (
                  <ul className="flex flex-col gap-3 border-t border-line pt-5 text-[19px] leading-[25px] text-ink-muted">
                    <li className="flex items-center gap-4">
                      <span className="grid w-11 shrink-0 place-items-center">
                        <span className="h-[18px] w-[18px] rounded-full border-2 border-[var(--map-label-halo)] bg-[var(--map-pin)] shadow-[0_0_10px_var(--map-pin-glow)]" />
                      </span>
                      {t('map.legend.one')}
                    </li>
                    <li className="flex items-center gap-4">
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[var(--map-label-halo)] bg-[var(--map-pin)] font-display text-[21px] font-[620] leading-none text-on-accent"
                        style={{ fontFeatureSettings: '"lnum", "tnum"' }}
                      >
                        9
                      </span>
                      {t('map.legend.many')}
                    </li>
                  </ul>
                )}
                <div className="flex-1" />
                {website && (
                  <div className="flex items-center gap-4 border-t border-line pt-5">
                    <div className="shrink-0 rounded-sm border border-line-strong p-1.5" style={{ background: 'var(--color-ink)' }}>
                      <QRCodeSVG
                        value={website.url}
                        size={96}
                        level="M"
                        marginSize={1}
                        bgColor={readToken('--color-ink')}
                        fgColor={readToken('--color-on-accent')}
                        title={t('label.qrTitle', { title: website.label })}
                      />
                    </div>
                    <p className="text-[19px] leading-[25px] text-ink-muted">{website.caption}</p>
                  </div>
                )}
              </>
            ) : (
              <Directory items={scoped} selectedId={selectedId} onPick={(id) => select(id)} />
            )}
          </section>

          {layers.length > 1 && (
            <div
              className={`${panel} pointer-events-auto absolute flex gap-1 p-1 shadow-2`}
              style={{ left: EDGE + PANEL_W + 32, top: EDGE }}
              role="radiogroup"
              aria-label={t('map.layers')}
              data-testid="map-layers"
            >
              {layers.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={l.id === layer.id}
                  data-layer={l.id}
                  onClick={() => switchLayer(l.id)}
                  className={
                    'touch-target relative h-16 rounded-sm px-6 text-body font-semibold transition-colors duration-fast ease-standard ' +
                    (l.id === layer.id
                      ? 'bg-surface-tint text-ink shadow-[inset_0_-4px_0_var(--color-highlight)]'
                      : 'text-accent-ink active:bg-surface-tint')
                  }
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}

          {!fallback && (
            <div className="pointer-events-auto absolute flex items-center gap-3" style={{ right: EDGE, top: EDGE }}>
              <button type="button" className={buttonSecondary} onClick={() => goScope(GLOBE)} data-testid="map-reset">
                <GlobeIcon aria-hidden size={26} />
                {t('map.wholeGlobe')}
              </button>
              <button
                type="button"
                className={`${buttonIcon} !h-[72px] !w-[72px]`}
                aria-label={t('map.zoomOut')}
                onClick={() => stage.current?.zoomBy(-1)}
                data-testid="map-zoom-out"
              >
                <Minus aria-hidden size={30} />
              </button>
              <button
                type="button"
                className={`${buttonIcon} !h-[72px] !w-[72px]`}
                aria-label={t('map.zoomIn')}
                onClick={() => stage.current?.zoomBy(1)}
                data-testid="map-zoom-in"
              >
                <Plus aria-hidden size={30} />
              </button>
            </div>
          )}

          {selected && (
            <DetailCard key={selected.id} item={selected} groupCount={groupCount} onClose={() => select(null)} onAll={showAll} onNext={next} />
          )}

          {crowd && !selected && (
            <aside
              className={`${panel} map-arrive pointer-events-auto absolute flex flex-col p-7 shadow-3`}
              style={{ right: EDGE, top: fallback ? EDGE : TOP, width: CARD_W, maxHeight: CANVAS_H - TOP - FOOT - 24 }}
              data-testid="map-crowd"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-title text-ink">{t('map.crowd.title', { n: crowd.length })}</h2>
                <button type="button" className={`${buttonIcon} -mr-2 -mt-2 !h-[72px] !w-[72px]`} aria-label={t('action.close')} onClick={() => setCrowd(null)}>
                  <X aria-hidden size={30} />
                </button>
              </div>
              <Directory items={crowd} selectedId={null} onPick={(id) => select(id)} />
            </aside>
          )}

          <p
            className="absolute flex h-14 items-center gap-3 rounded-full border border-line-strong bg-surface-raised px-6 text-body text-ink shadow-2"
            style={{ right: EDGE, bottom: EDGE } as CSSProperties}
            data-testid="map-hint"
          >
            <FlameMark size={22} />
            {hint}
          </p>
        </div>
      </div>

      {/* While the map tours itself the first touch only stops it: it is consumed here and presses nothing. */}
      {touring && <div className="absolute inset-0 z-10" data-testid="map-tour-catcher" onPointerDown={stopTour} />}
    </div>
  );
}

export default MapScene;
