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
 * lives in MapStage and is driven through its handle. Two rules keep the
 * two in step:
 *
 *   - `scope` is the one source of truth for the panel. Selecting a centre
 *     by any route sets it to that centre's country and state; "Whole
 *     globe" and rolling up to the globe reset it; a move by hand that
 *     leaves the scope's region steps it up one level (`reconcile`).
 *   - `padding()` is the one description of the room the furniture takes.
 *     Every camera move uses it, and it changes when the card opens or
 *     closes.
 *
 * Furniture (design px): the left panel; a 96 px foot strip with the way
 * back at its far left, as on every other screen; the camera controls in a
 * column at the right edge at mid-height; the detail card beside them.
 */
import { ArrowLeft, ArrowRight, ChevronRight, Contrast, Globe as GlobeIcon, Home, LayoutGrid, List, Maximize2, Minus, Plus, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlameMark } from '../components/motifs/index.ts';
import { SwamijiMark } from '../components/ui/SwamijiMark.tsx';
import {
  buttonIcon,
  buttonPrimary,
  buttonSecondary,
  label as labelRecipe,
  panel as panelRecipe,
  sourcePill,
  enlargeMark,
} from '../theme/recipes.ts';
import { debug } from '../debug.ts';
import { glossScope, glossed } from '../glossary.ts';
import type { LonLat } from './geo.ts';
import { buildPlaceLabels, COUNTRY_ISO } from './labels.ts';
import { MapStage, type MapStageHandle, type StageContent, type StagePadding, type StageStart, type StageView } from './MapStage.tsx';
import {
  buildLayers,
  countries,
  eastwardFrom,
  GLOBE,
  inScope,
  MAJOR_CITIES,
  scopeName,
  statesOf,
  t,
  websiteLink,
  type Group,
  type MapItem,
  type MapLayer,
  type Scope,
} from './model.ts';
import { shownName } from './names.ts';
import { loadPlaces, placesNow, type Places } from './places.ts';
import { StaticMap } from './StaticMap.tsx';
import { prefersReducedMotion, readToken } from './tokens.ts';
import './map.css';

/** The panel recipe is `relative`; panels over the map are placed absolutely on the design canvas. */
const panel = panelRecipe.replace('relative ', '');

const CANVAS_W = 1920;
const CANVAS_H = 1080;

/** Layout of the design canvas, in its own px. */
const EDGE = 48;
const GAP = 24;
const PANEL_W = 408;
const CARD_W = 468;
const CONTROL = 72;
/** The foot strip, as on every other screen of the kiosk (--nav-height). */
const FOOT_H = 96;
const HINT_H = 56;
const LAYERS_H = 74;
/** The card stands beside the camera controls, which never move. */
const CARD_RIGHT = EDGE + CONTROL + GAP;

/**
 * The room the furniture takes from the map, in design px: the one padding
 * object behind every fit and every ease.
 */
const designPadding = (card: boolean, layerSwitch: boolean) => ({
  left: EDGE + PANEL_W + EDGE,
  right: card ? CARD_RIGHT + CARD_W + EDGE : EDGE + CONTROL + 32,
  top: EDGE + (layerSwitch ? LAYERS_H + GAP : 0),
  bottom: FOOT_H + GAP + HINT_H + GAP,
});

/** M7: the map tours itself after this long without a touch. `?maptour=<ms>` overrides it for testing. */
const IDLE_MS = 25_000;
/** A visitor reading an address or the directory is given longer before the map moves under them. */
const IDLE_READING_MS = 25_000;
const TOUR_REST_MS = 6000;

export type MapView = 'globe' | 'india' | 'tamil-nadu' | 'overseas';

export type MapSceneProps = {
  /** Leave the map: the "Back" plate at the far left of the foot strip. */
  onExit(): void;
  /** Open with this centre selected and in view. Takes precedence over `initialView`. */
  focusCentreId?: string;
  /**
   * The opening camera and panel: the home globe (default); the home country fitted, with its
   * state chips; the state with the most centres fitted, with its directory showing; or the globe
   * at rest with the centres abroad and their arcs facing front.
   */
  initialView?: MapView;
  /** The words on the way back, already complete ("Back to Tamil Nadu"). Without it, plain "Back". */
  returnLabel?: string;
  /** Shown as "Home" beside the way back when given. */
  onHome?(): void;
  /** Shown as "Contrast" beside the way back when given. The scene follows `data-contrast` on <html>. */
  onToggleContrast?(): void;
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

const highContrast = () => document.documentElement.dataset.contrast === 'high';

/** The counters run up once in a session. After that, and on the still map, the numbers are simply there. */
let countersPlayed = false;

/**
 * A numeral that runs up once. It is never shown at nought: it is held out of sight until the map
 * has drawn, and then counts from part of the way.
 */
function CountUp({ value, run, still }: { value: number; run: boolean; still: boolean }) {
  const settled = still || countersPlayed || prefersReducedMotion();
  const [shown, setShown] = useState<number | null>(settled ? value : null);
  useEffect(() => {
    if (settled || !run) {
      if (settled) setShown(value);
      return;
    }
    let frame = 0;
    const from = Math.max(1, Math.round(value * 0.4));
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / 1100, 1);
      setShown(Math.round(from + (value - from) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
      else countersPlayed = true;
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      countersPlayed = true;
    };
  }, [value, run, settled]);
  // The final value holds the box while the numeral is out of sight, so nothing shifts when it appears.
  return <span style={{ visibility: shown === null ? 'hidden' : undefined }}>{shown ?? value}</span>;
}

const chip =
  'touch-target relative flex min-h-16 items-center justify-between gap-2 overflow-hidden rounded-md border-2 py-1.5 ' +
  'border-line-strong bg-surface-raised pl-4 pr-3.5 text-left shadow-1 transition-[transform,background-color] ' +
  'duration-fast ease-standard active:scale-[0.98] active:bg-surface-tint ' +
  'active:border-accent aria-pressed:border-accent aria-pressed:bg-surface-tint';

/** "44 centres", "1 centre": a count with what it counts. */
const countOf = (n: number) => `${n} ${t(n === 1 ? 'label.centre' : 'label.centres')}`;

/** Above this many characters a name does not sit beside its count in a half-width chip. */
const HALF_CHIP_CHARS = 11;

function Chips({ groups, selected, onChoose }: { groups: Group[]; selected: string | null; onChoose(name: string): void }) {
  // Every chip shows its whole name. A short list with a long name takes one chip per row
  // ("Tamil Nadu 38", "Karnataka 6", "Kerala 1"); a long list keeps two columns and lets a name wrap.
  const single = groups.length <= 4 && groups.some((g) => g.name.length > HALF_CHIP_CHARS - 2);
  return (
    <div className={`grid gap-2 ${single ? 'grid-cols-1' : 'grid-cols-2'}`} data-testid="map-chips">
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
          {selected === g.name && <span className="absolute inset-y-0 left-0 w-bar bg-accent" />}
          <span className="min-w-0 text-body font-semibold leading-tight text-ink [overflow-wrap:break-word]">{g.name}</span>
          <span
            className="shrink-0 pl-1 font-display text-body-lg font-[560] leading-none text-accent-ink"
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
  country,
  onPick,
}: {
  items: MapItem[];
  selectedId: string | null;
  /** The country the panel already names (its headline and breadcrumb), if any. */
  country: string | null;
  onPick(id: string): void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ top: number; height: number } | null>(null);
  const [at, setAt] = useState<'all' | 'top' | 'mid' | 'end'>('top');

  // Grouped by country and, where a country has states, by state; inside a group the book's printed order.
  const groups = useMemo(() => {
    // `country` is set where the heading is the country's own name, so a row beneath it need not repeat it.
    const out: { title: string; items: MapItem[]; country: string | null }[] = [];
    for (const country of countries(items)) {
      const own = items.filter((i) => i.country === country.name);
      const states = statesOf(items, country.name);
      if (!states.length) out.push({ title: country.name, items: own, country: country.name });
      else {
        for (const state of states) out.push({ title: state.name, items: own.filter((i) => i.state === state.name), country: null });
        const rest = own.filter((i) => !i.state);
        if (rest.length) out.push({ title: country.name, items: rest, country: country.name });
      }
    }
    const loose = items.filter((i) => !i.country);
    if (loose.length) out.push({ title: '', items: loose, country: null });
    return out;
  }, [items]);
  const headed = groups.length > 1;

  const sync = useCallback(() => {
    const el = list.current;
    if (!el || el.scrollHeight <= el.clientHeight + 1) {
      setThumb(null);
      setAt('all');
      return;
    }
    const height = Math.max((el.clientHeight / el.scrollHeight) * el.clientHeight, 48);
    const top = (el.scrollTop / (el.scrollHeight - el.clientHeight)) * (el.clientHeight - height);
    setThumb({ top, height });
    const end = el.scrollTop >= el.scrollHeight - el.clientHeight - 4;
    // Under a sticky group heading the head of the list is already closed off; only the foot fades.
    setAt(el.scrollTop < 4 || headed ? (end ? 'all' : 'top') : end ? 'end' : 'mid');
  }, [headed]);

  useLayoutEffect(sync, [sync, groups]);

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
    const head = headed ? 56 : 36;
    const foot = 36;
    let to = el.scrollTop;
    if (offset < el.scrollTop + head) to = offset - head;
    else if (offset + row.offsetHeight > el.scrollTop + el.clientHeight - foot) to = offset + row.offsetHeight - el.clientHeight + foot;
    if (to !== el.scrollTop) el.scrollTo({ top: to, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [selectedId, groups, headed]);

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={list} className="map-scroll map-scroll-fade h-full pr-3" data-at={at} onScroll={sync} data-testid="map-directory">
        {groups.map((group) => (
          <section key={group.title}>
            {headed && (
              <h3
                className={`${labelRecipe} sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface-raised py-2.5`}
              >
                <span>{group.title}</span>
                <span className={sourcePill}>{countOf(group.items.length)}</span>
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
                        'relative flex min-h-row w-full items-center gap-2 py-2 pl-4 pr-1 text-left ' +
                        'transition-colors duration-fast ease-standard active:bg-surface-tint ' +
                        (selected ? 'bg-surface-tint' : '')
                      }
                    >
                      {selected && <span className="absolute inset-y-0 left-0 w-bar bg-accent" />}
                      <span className="min-w-0 flex-1">
                        {/* The whole name, on two lines if it needs them. The place is in the heading above, not on every row. */}
                        <span className="block text-body font-semibold leading-tight text-ink">
                          {shownName(item, headed ? group.country : country)}
                        </span>
                        {item.distinction && (
                          <span className="block truncate text-caption leading-6 text-ink-muted">{item.distinction}</span>
                        )}
                      </span>
                      <ChevronRight aria-hidden className="shrink-0 text-accent-ink" size={28} />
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
  country,
  groupCount,
  onClose,
  onAll,
  onNext,
}: {
  item: MapItem;
  /** The country the breadcrumb names, if any. */
  country: string | null;
  groupCount: number;
  onClose(): void;
  onAll(): void;
  onNext(): void;
}) {
  const place = item.state ?? item.country;
  return (
    <aside
      className={`${panel} map-arrive pointer-events-auto absolute flex flex-col p-card shadow-3`}
      style={{ right: CARD_RIGHT, top: EDGE, width: CARD_W }}
      data-testid="map-card"
      data-centre={item.id}
      data-map-obstacle=""
    >
      <div className="flex items-start justify-between">
        <span className="inline-flex h-9 items-center rounded-full bg-highlight px-4 text-label font-semibold uppercase text-on-accent">
          {t('map.card.selected')}
        </span>
      </div>
      {/* The name as stored, less a "(USA)" the breadcrumb already says. Only the state is added. */}
      <h2 className="mt-1 text-headline text-ink" data-testid="map-card-title">
        {shownName(item, country)}
      </h2>
      {item.state && item.state !== item.name && (
        <p className="mt-1 font-display text-title text-accent-ink" data-testid="map-card-region">
          {item.state}
        </p>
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
        {debug && item.page !== null && <span className={sourcePill}>{t('label.bookPage', { n: item.page })}</span>}
        {item.address && item.precision === 'locality' && (
          <span className="text-caption text-ink-muted">{t('label.pinLocality')}</span>
        )}
      </div>

      <div className="mt-7 flex flex-col gap-3">
        {place && groupCount > 1 && (
          <button type="button" className={`${buttonSecondary} min-w-0 !px-4`} onClick={onAll} data-testid="map-card-all">
            <span className="truncate">{t('map.card.allIn', { n: groupCount, place })}</span>
          </button>
        )}
        {groupCount > 1 && (
          <button type="button" className={`${buttonPrimary} !px-6`} onClick={onNext} data-testid="map-card-next">
            {t('map.card.next')}
            <ArrowRight aria-hidden size={24} />
          </button>
        )}
        {/* the way back where it is on every overlay: at the foot, on the left, and it says Close */}
        <button type="button" className={`${buttonSecondary} self-start !px-6`} onClick={onClose} data-testid="map-card-close">
          <X aria-hidden size={24} />
          {t('action.close')}
        </button>
      </div>
    </aside>
  );
}

export function MapScene({
  onExit,
  focusCentreId,
  initialView = 'globe',
  returnLabel,
  onHome,
  onToggleContrast,
  layers: layersProp,
}: MapSceneProps) {
  const layers = useMemo(() => layersProp ?? buildLayers(), [layersProp]);
  const [layerId, setLayerId] = useState(layers[0]?.id ?? '');
  const layer = layers.find((l) => l.id === layerId) ?? layers[0];
  const multi = layers.length > 1;

  /** How the scene opens: worked out once, from the props it was mounted with. */
  const opening = useMemo(() => {
    const first = layers[0];
    const focusItem = focusCentreId ? first?.items.find((i) => i.id === focusCentreId) : undefined;
    const home = first?.home ?? null;
    const topState = home && first ? statesOf(first.items, home)[0]?.name : undefined;
    let scope: Scope = GLOBE;
    if (focusItem) scope = { country: focusItem.country || null, state: focusItem.state };
    else if (initialView === 'india' && home) scope = { country: home, state: null };
    else if (initialView === 'tamil-nadu' && home) scope = { country: home, state: topState ?? null };
    return {
      scope,
      selectedId: focusItem?.id ?? null,
      mode: (!focusItem && initialView === 'tamil-nadu' && scope.state ? 'directory' : 'overview') as 'overview' | 'directory',
      overseas: !focusItem && initialView === 'overseas',
    };
    // The opening is read once: later changes of these props do not re-open the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [fit, setFit] = useState(measure);
  const [scope, setScope] = useState<Scope>(opening.scope);
  const [selectedId, setSelectedId] = useState<string | null>(opening.selectedId);
  const [mode, setMode] = useState<'overview' | 'directory'>(opening.mode);
  const [globe, setGlobe] = useState(!opening.scope.country);
  const [view, setView] = useState<StageView>({ atMin: !opening.scope.country, atMax: false });
  const [nearestId, setNearestId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [touring, setTouring] = useState(false);
  const [touched, setTouched] = useState(false);
  const [contrast, setContrast] = useState(highContrast);
  const [crowd, setCrowd] = useState<MapItem[] | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [fallback, setFallback] = useState(() => !webgl2Available());
  const [places, setPlaces] = useState<Places | null | undefined>(() => placesNow() ?? undefined);

  const stage = useRef<MapStageHandle>(null);
  const lastTouch = useRef(performance.now());
  const tour = useRef({ run: 0, centre: -1, country: -1 });
  const losses = useRef<number[]>([]);
  /** True while the globe is held at rest on the centres abroad (the `overseas` opening), until the scope changes. */
  const overseasRest = useRef(opening.overseas);

  const items = useMemo(() => layer?.items ?? [], [layer]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;
  const scoped = useMemo(() => items.filter((i) => inScope(i, scope)), [items, scope]);

  // The latest values, for callbacks that outlive a render (the tour, the map's events).
  const live = useRef({ scope, selectedId, mode, items, layer, fit, touring, multi });
  useEffect(() => {
    live.current = { scope, selectedId, mode, items, layer, fit, touring, multi };
  });

  useEffect(() => {
    let alive = true;
    void loadPlaces().then((loaded) => alive && setPlaces(loaded));
    return () => {
      alive = false;
    };
  }, []);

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
    const observer = new MutationObserver(() => {
      setContrast(highContrast());
      setMapKey((key) => key + 1);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-contrast'] });
    return () => observer.disconnect();
  }, []);

  /** Room the furniture takes from the map, in real px: the camera keeps what it shows inside what is left. */
  const padding = useCallback((card: boolean): StagePadding => {
    const { k, offX, offY } = live.current.fit;
    const design = designPadding(card, live.current.multi);
    return {
      left: offX + design.left * k,
      right: offX + design.right * k,
      top: offY + design.top * k,
      bottom: offY + design.bottom * k,
    };
  }, []);

  /** The centres abroad, and the point of the globe that puts them and their arcs in front. */
  const abroad = useMemo(() => {
    if (!layer?.arcOrigin) return null;
    const away = layer.items.filter((i) => i.country !== layer.home);
    // India at the left limb, the Pacific centres across the face.
    const front: LonLat = [layer.arcOrigin[0] + 58, -8];
    return { ids: away.map((i) => i.id), front };
  }, [layer]);

  const content = useMemo<StageContent | null>(() => {
    if (!layer || places === undefined) return null;
    const origin = layer.arcOrigin;
    return {
      items: layer.items,
      arcOrigin: origin,
      home: layer.home,
      labels: buildPlaceLabels(layer, places),
      litCountries: countries(layer.items).flatMap((g) => COUNTRY_ISO[g.name] ?? []),
      // The home globe rests a little east of India, so India sits left of centre and the arcs to
      // south-east Asia and the Pacific cross the face. The turn brings the Americas round.
      front: origin ? [origin[0] + 21.5, 8] : (layer.items[0]?.coords ?? [78, 14]),
      cities: layer.id === 'namadwaars' ? MAJOR_CITIES : [],
      places,
    };
  }, [layer, places]);

  /* --- Actions ------------------------------------------------------------ */

  const select = useCallback(
    (id: string | null, options: { move?: boolean } = {}) => {
      const { items: all, scope: current } = live.current;
      const item = id ? all.find((i) => i.id === id) : undefined;
      const s = stage.current;
      setCrowd(null);
      setSelectedId(item?.id ?? null);
      let next = current;
      if (item) {
        // The breadcrumb follows the selection, whichever way it was made: lamp, list, card or tour.
        next = { country: item.country || null, state: item.state };
        setScope(next);
        overseasRest.current = false;
        s?.setFocus(next);
        s?.setHighlight(null);
      }
      s?.setPadding(padding(!!item));
      s?.setSelected(item?.id ?? null, { move: options.move ?? true });
      // The card has gone: let the picture settle into the room it left.
      if (!item) s?.refit();
      s?.setSpin(!item && !next.country && !overseasRest.current);
    },
    [padding],
  );

  const goScope = useCallback(
    (next: Scope, options: { byTour?: boolean } = {}) => {
      const { layer: current } = live.current;
      const s = stage.current;
      if (!current) return;
      overseasRest.current = false;
      setCrowd(null);
      setScope(next);
      const own = current.items.filter((i) => inScope(i, next));
      s?.setHighlight(null);
      s?.setFocus(next);
      if (next.country && own.length === 1 && !options.byTour) {
        // A country with one centre flies to it, shows its land round it, and opens its card (M2).
        setSelectedId(own[0]!.id);
        setMode('overview');
        s?.setPadding(padding(true));
        s?.setSelected(own[0]!.id, { move: true, within: next });
        s?.setSpin(false);
        return;
      }
      setSelectedId(null);
      s?.setPadding(padding(false));
      s?.setSelected(null);
      s?.setSpin(!next.country);
      if (!next.country) s?.world();
      else s?.frame(next, { duration: next.state ? 1800 : next.country === current.home ? 2800 : undefined });
      // A state opens its directory; the tour never opens the directory (M7).
      if (!options.byTour) setMode(next.state ? 'directory' : 'overview');
    },
    [padding],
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

  const switchLayer = (id: string) => {
    if (id === layerId) return;
    stopTour();
    overseasRest.current = false;
    setLayerId(id);
    setScope(GLOBE);
    setSelectedId(null);
    setCrowd(null);
    setMode('overview');
    stage.current?.setPadding(padding(false));
    stage.current?.setFocus(GLOBE);
    stage.current?.world();
    stage.current?.setSpin(true);
  };

  /**
   * After a move by the visitor's own hand: make the panel say what the camera now shows.
   * A selection always decides the breadcrumb, so with a card open only rolling up to the globe
   * changes anything.
   */
  const reconcile = useCallback(() => {
    const now = live.current;
    const s = stage.current;
    const camera = s?.debug();
    if (!s || !camera || now.touring) return;
    if (camera.globe) {
      if (!now.scope.country && !now.selectedId) return;
      // Rolled up into the globe: the breadcrumb is the globe again, and nothing is selected.
      setScope(GLOBE);
      setSelectedId(null);
      setCrowd(null);
      setMode('overview');
      s.setFocus(GLOBE);
      s.setPadding(padding(false));
      s.setSelected(null);
      s.refit();
      s.setSpin(true);
      return;
    }
    if (now.selectedId) return;
    let scopeNow = now.scope;
    // Left the state, then perhaps the country: step up a level at a time.
    if (scopeNow.state && !s.regionInView(scopeNow)) scopeNow = { country: scopeNow.country, state: null };
    if (scopeNow.country && !scopeNow.state && !s.regionInView(scopeNow)) scopeNow = GLOBE;
    if (!scopeNow.country) {
      // On the flat map with no country named: name the one whose light is nearest, if it is in the frame.
      const near = now.items.find((i) => i.id === s.nearestLamp());
      const guess: Scope | null = near?.country ? { country: near.country, state: null } : null;
      if (guess && s.regionInView(guess)) scopeNow = guess;
    }
    if (scopeNow.country === now.scope.country && scopeNow.state === now.scope.state) return;
    setScope(scopeNow);
    s.setFocus(scopeNow);
    if (!scopeNow.state && now.mode === 'directory' && now.scope.state) setMode('overview');
  }, [padding]);

  /* --- The idle tour (M7) -------------------------------------------------- */

  const stopTour = useCallback(
    (options: { reconcile?: boolean } = {}) => {
      lastTouch.current = performance.now();
      if (!live.current.touring) return false;
      tour.current.run += 1;
      live.current.touring = false;
      setTouring(false);
      // Stops where it is: the camera stays, and so does whatever the tour was showing.
      stage.current?.stop();
      stage.current?.setHighlight(null);
      // Stopped in mid-flight, the camera may be somewhere the panel does not describe. Not after a
      // touch on a control: that control is about to say where the visitor is going, and wins.
      if (options.reconcile !== false) window.setTimeout(reconcile, 60);
      return true;
    },
    [reconcile],
  );

  const startTour = useCallback(() => {
    const current = live.current.layer;
    if (!current || !stage.current) return;
    const run = (tour.current.run += 1);
    setTouring(true);
    setMode('overview');
    const alive = () => tour.current.run === run;
    const wait = (ms: number) => new Promise<boolean>((resolve) => window.setTimeout(() => resolve(alive()), ms));
    const quick = prefersReducedMotion();
    const params = new URLSearchParams(window.location.search);
    // Harness only: start the tour's centre stops at this centre, whatever its coordinates.
    const forced = params.has('spike') ? params.get('tourcentre') : null;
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
          // Some centres share one stored point (both Senganoor rows, geocoded only to the village). The
          // tour passes over those, so the stop it shows is a single clear lamp.
          const shared = (item: MapItem) =>
            current.items.some((o) => o !== item && o.coords[0] === item.coords[0] && o.coords[1] === item.coords[1]);
          // The attract state should show one lamp standing clear, not one crowded under a disc: centres
          // with clear ground round them come first. A fifth of a degree is about 22 km.
          const clear = (item: MapItem) =>
            current.items.every((o) => o === item || Math.hypot(o.coords[0] - item.coords[0], o.coords[1] - item.coords[1]) > 0.2);
          const inState = current.items.filter((i) => i.state === topState.name && !shared(i));
          const open = inState.filter(clear);
          const pool = open.length >= 3 ? open : inState;
          const forcedItem = tour.current.centre < 0 && forced ? current.items.find((i) => i.id === forced) : undefined;
          tour.current.centre = (tour.current.centre + 1) % Math.max(pool.length, 1);
          const centre = forcedItem ?? pool[tour.current.centre];
          // The same call a row of the directory makes: breadcrumb, fan-out, ring, plate and card all follow.
          if (centre) select(centre.id);
          if (!(await wait((quick ? 0 : 1600) + TOUR_REST_MS))) return;
        }
        goScope(GLOBE, { byTour: true });
        stage.current?.setSpin(false);
        if (!(await wait(quick ? 600 : 3600))) return;
        const away = eastwardFrom(current);
        if (away.length) {
          tour.current.country = (tour.current.country + 1) % away.length;
          const name = away[tour.current.country]!;
          const own = current.items.filter((i) => i.country === name);
          // The panel changes as the camera sets off, not when it arrives.
          setScope({ country: name, state: null });
          // Turn the globe to the country without leaving the globe, and name its lamps.
          stage.current?.face(own.map((i) => i.coords), { duration: 2600 });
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
    // The map was made already looking at the right place (its `start`); this sets what is lit on it.
    // After a remount (lost context, contrast, resize) it puts the visitor back where they were, without a flight.
    s.setFocus(now.scope);
    if (now.selectedId) {
      const sole = now.items.filter((i) => inScope(i, now.scope)).length === 1 && !now.scope.state;
      s.setPadding(padding(true));
      s.setSelected(now.selectedId, { move: true, instant: true, within: sole ? now.scope : undefined });
    } else if (now.scope.country) s.frame(now.scope, { instant: true });
    else if (overseasRest.current && abroad) {
      s.setHighlight(abroad.ids);
      s.setSpin(false);
    } else s.setSpin(true);
  }, [padding, abroad]);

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

  // A later change of `focusCentreId` (the scene was already open) selects that centre.
  const focused = useRef<string | undefined>(opening.selectedId ?? undefined);
  useEffect(() => {
    if (!focusCentreId || focused.current === focusCentreId || !byId.has(focusCentreId)) return;
    if (!ready && !fallback) return;
    focused.current = focusCentreId;
    select(focusCentreId);
  }, [focusCentreId, ready, fallback, byId, select]);

  if (!layer) return null;

  /* --- What the panel says at this scope ------------------------------------ */

  const home = layer.home;
  const countryGroups = countries(items);
  const stateGroups = scope.country ? statesOf(items, scope.country) : [];
  const place = scopeName(scope);
  const standfirst = !scope.country
    ? layer.standfirst
    : scoped.length === 1
      ? ''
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
  const showStates = !!scope.country && stateGroups.length > 0;
  const hint = touring ? t('map.hint.tour') : fallback ? t('map.hint.still') : globe ? t('map.hint.globe') : t('map.hint.flat');
  const nearest = nearestId && !touring && !fallback && ready && !selected ? (byId.get(nearestId) ?? null) : null;
  // The hint is for the visitor who has not yet touched the map; after the first touch it steps back.
  const hintOn = !nearest && (touring || fallback || !touched);
  const design = designPadding(selected !== null || (crowd !== null && !fallback), multi);
  const freeMiddle = design.left + (CANVAS_W - design.left - design.right) / 2;
  const start: StageStart = selectedId
    ? { kind: 'centre', id: selectedId }
    : scope.country
      ? { kind: 'region', scope }
      : { kind: 'world', center: overseasRest.current ? abroad?.front : undefined };

  // Each view of the panel is one screen for the glossary: a term is explained once in it.
  glossScope(`map:${place ?? ''}`);

  const section = (children: ReactNode) => <div className="border-t border-line pt-4">{children}</div>;

  /** The plate that switches the list and the chips sits directly above what it switches. */
  const switcher = (
    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
      <p className={labelRecipe}>
        {mode === 'directory' ? t('map.directory') : showStates ? t('map.chips.states') : t('map.chips.countries')}
      </p>
      <button
        type="button"
        className={`${buttonSecondary} !px-5`}
        aria-pressed={mode === 'directory'}
        onClick={() => setMode(mode === 'directory' ? 'overview' : 'directory')}
        data-testid="map-mode"
      >
        {mode === 'directory' ? <LayoutGrid aria-hidden size={24} /> : <List aria-hidden size={24} />}
        {mode === 'directory' ? t('map.overview') : t('map.directory')}
      </button>
    </div>
  );

  const zoomButton = (delta: 1 | -1, off: boolean) => (
    <button
      type="button"
      className={`${buttonIcon} map-control`}
      aria-label={delta > 0 ? t('map.zoomIn') : t('map.zoomOut')}
      aria-disabled={off || undefined}
      onClick={() => !off && stage.current?.zoomBy(delta)}
      data-testid={delta > 0 ? 'map-zoom-in' : 'map-zoom-out'}
    >
      {delta > 0 ? <Plus aria-hidden size={28} /> : <Minus aria-hidden size={28} />}
    </button>
  );

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-[var(--map-space)]"
      data-testid="map-scene"
      data-ready={ready || fallback}
      data-regime={fallback ? 'still' : globe ? 'globe' : 'flat'}
      data-touring={touring}
      onPointerDownCapture={(e) => {
        lastTouch.current = performance.now();
        if (!touched) setTouched(true);
        // A touch stops the tour. On the bare map that is all it does; on a control it also presses the control.
        const onMap = !!(e.target as Element).closest?.('.map-gl');
        if (stopTour({ reconcile: onMap }) && onMap) stage.current?.swallowTap();
      }}
    >
      {!fallback && content && (
        <MapStage
          key={`${fit.k.toFixed(3)}:${mapKey}`}
          ref={stage}
          k={fit.k}
          content={content}
          padding={padding(selectedId !== null)}
          start={start}
          onPick={(id) => select(id)}
          onRegion={(region) => goScope(region)}
          onRegime={setGlobe}
          onView={setView}
          onNearest={setNearestId}
          onSettle={reconcile}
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
              home={home}
              onPick={(id) => select(id)}
              onScope={(s) => goScope(s)}
              onCrowd={setCrowd}
            />
          )}

          {/* Left panel: where you are, what it is, and the ways in. */}
          <section
            className={`${panel} pointer-events-auto absolute flex flex-col gap-3.5 px-card pb-card pt-2.5 shadow-3`}
            style={{ left: EDGE, top: EDGE, width: PANEL_W, height: CANVAS_H - EDGE - FOOT_H - GAP }}
            data-testid="map-panel"
            data-map-obstacle=""
          >
            <nav className="-mb-4 flex min-h-16 items-center" aria-label={t('map.crumb.label')} data-testid="map-crumbs">
              <FlameMark size={22} className="mr-2.5" />
              <span className="flex min-w-0 flex-wrap items-center">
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
              </span>
            </nav>

            <header>
              {/* the portrait every screen carries, beside the title so it never moves as the breadcrumb grows */}
              <div className="flex items-start gap-3.5">
                <SwamijiMark />
                <div className="min-w-0">
                  <h1 className="text-headline text-ink" data-testid="map-headline">
                    {place ?? layer.headline}
                  </h1>
                  {/* a count never stands without what it counts: "44 centres" */}
                  {place && (
                    <p className="font-display text-title font-[560] text-accent-ink" style={{ fontFeatureSettings: '"lnum", "tnum"' }} data-testid="map-count">
                      {countOf(scoped.length)}
                    </p>
                  )}
                </div>
              </div>
              {mode === 'overview' && standfirst && <p className="mt-2 text-body text-ink">{glossed(standfirst, 1)}</p>}
            </header>

            {mode === 'overview' ? (
              <>
                {!scope.country &&
                  section(
                    <dl className="flex divide-x divide-line" data-testid="map-counters">
                      {layer.counters.map((counter, i) => (
                        <div key={counter.label} className={i === 0 ? 'flex-1 pr-5' : 'flex-1 pl-5'}>
                          <dd
                            className="font-display text-display-lg font-[560] leading-none text-accent-ink"
                            style={{ fontFeatureSettings: '"lnum", "tnum"' }}
                          >
                            <CountUp value={counter.value} run={ready} still={fallback} />
                          </dd>
                          <dt className="mt-1 text-caption leading-6 text-ink-muted">{counter.label}</dt>
                        </div>
                      ))}
                    </dl>,
                  )}
                {switcher}
                {showStates ? (
                  <Chips groups={stateGroups} selected={scope.state} onChoose={chooseState} />
                ) : (
                  <Chips groups={countryGroups} selected={scope.country} onChoose={chooseCountry} />
                )}
                <div className="flex-1" />
                {website && (
                  // The code is small here; the whole row is a button that sets it large.
                  <button
                    type="button"
                    className="flex items-center gap-4 border-t border-line pt-4 text-left transition-colors duration-fast ease-standard active:bg-surface-tint"
                    aria-label={t('action.enlargeCode', { title: website.label })}
                    onClick={() => setCodeOpen(true)}
                    data-testid="map-qr-open"
                  >
                    <div className="map-qr shrink-0 rounded-sm p-1.5" data-testid="map-qr">
                      <QRCodeSVG
                        value={website.url}
                        size={84}
                        level="M"
                        marginSize={1}
                        bgColor={readToken('--color-ink-faint')}
                        fgColor={readToken('--color-on-accent')}
                        title={t('label.qrTitle', { title: website.label })}
                        // Redrawn when the contrast changes: the tile takes its two tones from the tokens.
                        key={String(contrast)}
                      />
                    </div>
                    <p className="min-w-0 flex-1 text-caption leading-6 text-ink-muted">{website.caption}</p>
                    <span aria-hidden className={enlargeMark}>
                      <Maximize2 size={20} />
                    </span>
                  </button>
                )}
              </>
            ) : (
              <>
                {switcher}
                <Directory items={scoped} selectedId={selectedId} country={scope.country} onPick={(id) => select(id)} />
              </>
            )}
          </section>

          {multi && (
            <div
              className={`${panel} pointer-events-auto absolute flex gap-1 p-1 shadow-2`}
              style={{ left: EDGE + PANEL_W + EDGE, top: EDGE }}
              role="radiogroup"
              aria-label={t('map.layers')}
              data-testid="map-layers"
              data-map-obstacle=""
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

          {/* The camera: a column at the right edge at mid-height, where a standing visitor's hand is. It never moves. */}
          {!fallback && (
            <div
              className="pointer-events-auto absolute flex flex-col items-center gap-3"
              style={{ right: EDGE, top: (CANVAS_H - FOOT_H) / 2 - (3 * CONTROL + 24) / 2 }}
              data-testid="map-controls"
              data-map-obstacle=""
            >
              {zoomButton(1, view.atMax)}
              {zoomButton(-1, view.atMin)}
              <button
                type="button"
                className={`${buttonIcon} map-control`}
                aria-label={t('map.wholeGlobe')}
                onClick={() => goScope(GLOBE)}
                data-testid="map-reset"
              >
                <GlobeIcon aria-hidden size={28} />
              </button>
            </div>
          )}

          {selected && (
            <DetailCard
              key={selected.id}
              item={selected}
              country={scope.country}
              groupCount={groupCount}
              onClose={() => select(null)}
              onAll={() => setMode('directory')}
              onNext={next}
            />
          )}

          {codeOpen && website && (
            // The website's code set large, over the whole map; Close is where it is on every overlay.
            <div className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center gap-16 bg-surface px-edge" role="dialog" aria-label={website.label} data-testid="map-qr-large">
              <button type="button" aria-label={t('action.close')} className="absolute inset-0 h-full w-full cursor-default" onClick={() => setCodeOpen(false)} />
              <div className="shrine relative shrink-0">
                <span className="block rounded-sm bg-ink text-on-accent">
                  <QRCodeSVG value={website.url} size={640} level="M" marginSize={4} bgColor="transparent" fgColor="currentColor" title={t('label.qrTitle', { title: website.label })} className="block" />
                </span>
              </div>
              <div className="relative flex w-140 flex-col gap-4">
                <p className={labelRecipe}>{t('label.scan')}</p>
                <h2 className="text-display-lg text-ink">{website.label}</h2>
                <p className="text-body-lg text-ink">{website.caption}</p>
                <p className="text-body-lg font-semibold break-all text-accent-ink">{website.url}</p>
              </div>
              <button type="button" className={`${buttonSecondary.replace('relative ', '')} absolute bottom-3 left-12`} onClick={() => setCodeOpen(false)} data-testid="map-qr-close">
                <X aria-hidden size={24} />
                {t('action.close')}
              </button>
            </div>
          )}

          {crowd && !selected && (
            <aside
              className={`${panel} map-arrive pointer-events-auto absolute flex flex-col p-card shadow-3`}
              style={{ right: fallback ? EDGE : CARD_RIGHT, top: EDGE, width: CARD_W, maxHeight: CANVAS_H - EDGE - FOOT_H - GAP - EDGE }}
              data-testid="map-crowd"
              data-map-obstacle=""
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-title text-ink">{t('map.crowd.title', { n: crowd.length })}</h2>
              </div>
              <Directory items={crowd} selectedId={null} country={null} onPick={(id) => select(id)} />
              <button type="button" className={`${buttonSecondary} mt-3 shrink-0 self-start !px-6`} onClick={() => setCrowd(null)}>
                <X aria-hidden size={24} />
                {t('action.close')}
              </button>
            </aside>
          )}

          {/* How to touch, in the middle of the free map area. It steps back after the first touch. */}
          <p
            className={
              'map-fade absolute flex -translate-x-1/2 items-center gap-3 rounded-full border border-line-strong ' +
              'bg-surface-raised px-7 whitespace-nowrap text-ink shadow-2 ' +
              (globe && !fallback ? 'text-body-lg' : 'text-body')
            }
            style={{ left: freeMiddle, bottom: FOOT_H + GAP, height: HINT_H }}
            data-on={hintOn}
            data-testid="map-hint"
            data-map-obstacle={hintOn ? '' : undefined}
          >
            <FlameMark size={22} />
            {hint}
          </p>

          {/* No light in view: the way back to the nearest one. */}
          {nearest && (
            <button
              type="button"
              // The recipe is `relative`, which would beat `absolute` and put the pill off the screen.
              className={`${buttonSecondary.replace('relative ', '')} map-arrive pointer-events-auto absolute -translate-x-1/2 !rounded-full !px-7`}
              style={{ left: freeMiddle, bottom: FOOT_H + GAP - 4 }}
              onClick={() => stage.current?.goTo(nearest.id)}
              data-testid="map-nearest"
              data-map-obstacle=""
            >
              <FlameMark size={22} />
              {t('map.nearest', { name: shownName(nearest, scope.country) })}
              <ArrowRight aria-hidden size={24} />
            </button>
          )}

          {/* The foot strip: the way back where it is on every other screen, with Home and Contrast beside it. */}
          <footer
            className="pointer-events-auto absolute inset-x-0 bottom-0 flex items-center gap-4 border-t border-line-strong bg-surface-sunk px-edge"
            style={{ height: FOOT_H }}
            data-testid="map-foot"
            data-map-obstacle=""
          >
            <button type="button" className={`${buttonSecondary} max-w-140 !px-6`} onClick={onExit} data-testid="map-exit">
              <ArrowLeft aria-hidden size={24} className="shrink-0" />
              <span className="truncate py-1">{returnLabel ?? t('nav.back')}</span>
            </button>
            {onHome && (
              <button type="button" className={`${buttonSecondary} !px-6`} onClick={onHome} data-testid="map-home">
                <Home aria-hidden size={24} />
                {t('nav.home')}
              </button>
            )}
            {onToggleContrast && (
              <button
                type="button"
                className={`${buttonSecondary} !px-6`}
                aria-pressed={contrast}
                onClick={onToggleContrast}
                data-testid="map-contrast"
              >
                <Contrast aria-hidden size={24} />
                {t(contrast ? 'nav.contrastHigh' : 'nav.contrastStandard')}
              </button>
            )}
            <div className="flex-1" />
            {!fallback && (
              // What the marks mean. Read, not touched: drawn small and flat, with no brass edge.
              <ul className="flex items-center gap-8 text-caption leading-6 text-ink-muted" data-testid="map-legend">
                <li className="flex items-center gap-3">
                  <span className="size-5.5 shrink-0 rounded-full border-2 border-[var(--map-label-halo)] bg-[var(--map-pin)]" />
                  {t('map.legend.one')}
                </li>
                <li className="flex items-center gap-3">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-[var(--map-label-halo)] bg-[var(--map-pin)] font-display text-caption font-[620] leading-none text-on-accent opacity-60"
                    style={{ fontFeatureSettings: '"lnum", "tnum"' }}
                  >
                    9
                  </span>
                  {t('map.legend.many')}
                </li>
              </ul>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}

export default MapScene;
