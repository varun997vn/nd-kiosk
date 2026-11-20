/**
 * Review page for centre coordinates (see vite.config.ts beside this file).
 *
 * Lists every centre with its printed address, geocoding status and
 * precision. Selecting one flies to it and shows three points: the legacy
 * approximation (dashed ring), the geocoded candidate (gold ring) and the
 * stored pin (solid, draggable). Buttons save a moved pin, mark the stored
 * pin verified, or reset it to the geocoded or legacy point.
 *
 * Only the bundled public/geo boundaries are drawn: there are no street
 * tiles offline, so a precise position is best typed in (lat, lon) after
 * checking it elsewhere.
 */
import { Map as MapLibreMap, Marker, NavigationControl, ScaleControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection } from 'geojson';
import { buildStyle } from '../../../src/map/style.ts';
import { readMapTokens } from '../../../src/map/tokens.ts';
import './review.css';

setWorkerUrl(workerUrl);

type LonLat = [number, number];
type Precision = 'rooftop' | 'street' | 'locality' | 'unknown';
type Centre = {
  id: string;
  name: string;
  country: string;
  state?: string;
  address: string | null;
  coords: LonLat;
  coordSource: 'legacy-approx' | 'geocoded' | 'manual';
  precision: Precision;
  verified: boolean;
  flags?: { field: string; note: string }[];
};
type Judged = {
  coords: LonLat;
  precision: string;
  displayName: string;
  distanceKm: number;
  passes: boolean;
  problems: string[];
  notes: string[];
};
type Candidate = {
  id: string;
  legacy: LonLat | null;
  status: 'accepted' | 'suspicious' | 'not-found';
  note: string | null;
  chosen: (Judged & { level: string; q: string }) | null;
  tried: { level: string; q: string; localityFrom?: string; results: Judged[] | null }[];
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type Child = Node | string | null;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) if (child !== null) node.append(child);
  return node;
}
const nodes = (...children: Child[]): (Node | string)[] => children.filter((c): c is Node | string => c !== null);

let centres: Centre[] = [];
let candidates = new Map<string, Candidate>();
let selectedId: string | null = null;
let filter: 'all' | 'check' | 'unverified' | 'manual' = 'all';
/** A position dragged or typed but not yet saved. */
let pending: LonLat | null = null;

async function load() {
  const response = await fetch('/__geo/data', { cache: 'no-store' });
  const data = (await response.json()) as { centres: Centre[]; candidates: { centres: Candidate[] } };
  centres = data.centres;
  candidates = new Map(data.candidates.centres.map((c) => [c.id, c]));
}

/* --- Map ------------------------------------------------------------------ */

const empty: FeatureCollection = { type: 'FeatureCollection', features: [] };
const style = buildStyle(readMapTokens(), { k: 1, lamps: empty, arcs: empty, litCountries: [], glow: 1 });
style.projection = { type: 'mercator' };
const map = new MapLibreMap({ container: 'map', style, center: [79, 11], zoom: 5.4, maxZoom: 16, attributionControl: false });
map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-right');

const pin = (kind: string) => el('div', { className: `pin dot ${kind}` });
const legacyMarker = new Marker({ element: pin('dot-legacy') });
const geocodedMarker = new Marker({ element: pin('dot-geocoded') });
const currentMarker = new Marker({ element: pin('dot-current'), draggable: true });

// Followed on every move, not only on release: a drop over the card may never send `dragend` to the map,
// and what is saved must be where the pin is drawn.
let queued = false;
const follow = () => {
  const at = currentMarker.getLngLat();
  pending = [round5(at.lng), round5(at.lat)];
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    renderCard();
  });
};
currentMarker.on('drag', follow);
currentMarker.on('dragend', follow);

const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

function allPoints(): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: centres.map((c) => ({ type: 'Feature', properties: { id: c.id, verified: c.verified }, geometry: { type: 'Point', coordinates: c.coords } })),
  };
}

function link(from: LonLat | null, to: LonLat | null): FeatureCollection {
  if (!from || !to) return empty;
  return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [from, to] } }] };
}

map.on('load', () => {
  const tokens = readMapTokens();
  map.addSource('review-all', { type: 'geojson', data: allPoints() });
  map.addSource('review-link', { type: 'geojson', data: empty });
  map.addLayer({
    id: 'review-link',
    type: 'line',
    source: 'review-link',
    paint: { 'line-color': tokens['pin'], 'line-width': 1.5, 'line-dasharray': [2, 2] },
  });
  map.addLayer({
    id: 'review-all',
    type: 'circle',
    source: 'review-all',
    paint: {
      'circle-radius': 5,
      'circle-color': ['case', ['get', 'verified'], tokens['pin'], tokens['pin-active']],
      'circle-stroke-color': tokens['label-halo'],
      'circle-stroke-width': 1.5,
      'circle-opacity': 0.8,
    },
  });
  map.on('click', 'review-all', (e) => {
    const id = e.features?.[0]?.properties?.id as string | undefined;
    if (id) select(id);
  });
  map.on('mouseenter', 'review-all', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'review-all', () => (map.getCanvas().style.cursor = ''));
  syncMap(false);
});

function syncMap(fly: boolean) {
  if (!map.isStyleLoaded()) return;
  (map.getSource('review-all') as GeoJSONSource | undefined)?.setData(allPoints());
  const centre = centres.find((c) => c.id === selectedId);
  const candidate = selectedId ? candidates.get(selectedId) : undefined;
  if (!centre) {
    for (const m of [legacyMarker, geocodedMarker, currentMarker]) m.remove();
    (map.getSource('review-link') as GeoJSONSource | undefined)?.setData(empty);
    return;
  }
  const current = pending ?? centre.coords;
  const legacy = candidate?.legacy ?? null;
  const geocoded = candidate?.chosen?.coords ?? null;
  if (legacy) legacyMarker.setLngLat(legacy).addTo(map);
  else legacyMarker.remove();
  if (geocoded && (geocoded[0] !== current[0] || geocoded[1] !== current[1])) geocodedMarker.setLngLat(geocoded).addTo(map);
  else geocodedMarker.remove();
  currentMarker.setLngLat(current).addTo(map);
  (map.getSource('review-link') as GeoJSONSource | undefined)?.setData(link(legacy, current));
  if (fly) {
    // Frame the stored pin with the legacy and geocoded points, clear of the card on the right.
    const zoom = centre.precision === 'rooftop' || centre.precision === 'street' ? 14 : 11;
    const points = [current, legacy, geocoded].filter((p): p is LonLat => !!p);
    const lons = points.map((p) => p[0]);
    const lats = points.map((p) => p[1]);
    map.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      { padding: { top: 80, bottom: 90, left: 80, right: 520 }, maxZoom: zoom, duration: 900 },
    );
  }
}

/* --- List ----------------------------------------------------------------- */

const statusOf = (c: Centre) => candidates.get(c.id)?.status ?? 'not-found';
const needsCheck = (c: Centre) => statusOf(c) !== 'accepted';

function chip(text: string, attrs: Record<string, string> = {}) {
  const node = el('span', { className: 'chip' }, text);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function renderFilters() {
  const box = $('filters');
  box.replaceChildren();
  const options: [typeof filter, string][] = [
    ['all', `All ${centres.length}`],
    ['check', `Check first ${centres.filter(needsCheck).length}`],
    ['unverified', `Unverified ${centres.filter((c) => !c.verified).length}`],
    ['manual', `Placed by hand ${centres.filter((c) => c.coordSource === 'manual').length}`],
  ];
  for (const [value, label] of options) {
    const button = el('button', { type: 'button', textContent: label });
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(filter === value));
    button.onclick = () => {
      filter = value;
      render();
    };
    box.append(button);
  }
}

function renderList() {
  const shown = centres.filter((c) =>
    filter === 'check' ? needsCheck(c) : filter === 'unverified' ? !c.verified : filter === 'manual' ? c.coordSource === 'manual' : true,
  );
  const list = $('list');
  list.replaceChildren(
    ...shown.map((c) => {
      const status = statusOf(c);
      const button = el(
        'button',
        { type: 'button', onclick: () => select(c.id) },
        el('span', { className: 'name' }, c.name),
        el('span', { className: 'address' }, c.address ?? '(no printed address)'),
        el(
          'span',
          { className: 'chips' },
          chip(status, { 'data-status': status }),
          chip(c.precision),
          chip(c.coordSource),
          c.verified ? chip('verified', { 'data-ok': '' }) : null,
        ),
      );
      button.dataset.id = c.id;
      button.setAttribute('aria-current', String(c.id === selectedId));
      return el('li', {}, button);
    }),
  );
  const verified = centres.filter((c) => c.verified).length;
  const counts = new Map<string, number>();
  for (const c of centres) counts.set(statusOf(c), (counts.get(statusOf(c)) ?? 0) + 1);
  $('summary').textContent = `${verified} of ${centres.length} verified. ${[...counts].map(([k, v]) => `${v} ${k}`).join(', ')}.`;
}

/* --- Card ----------------------------------------------------------------- */

let message = '';

function renderCard() {
  const card = $('card');
  const centre = centres.find((c) => c.id === selectedId);
  if (!centre) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  const candidate = candidates.get(centre.id);
  const current = pending ?? centre.coords;
  const chosen = candidate?.chosen;

  const precision = el('select', { id: 'precision' });
  for (const p of ['rooftop', 'street', 'locality', 'unknown'] as const) {
    precision.append(el('option', { value: p, textContent: p, selected: p === centre.precision }));
  }
  const typed = el('input', { placeholder: 'lat, lon (e.g. 12.92522, 80.00775)', value: '' });
  typed.onkeydown = (e) => {
    if (e.key === 'Enter') place();
  };
  const place = () => {
    const m = /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(typed.value);
    if (!m) {
      message = 'Type "lat, lon".';
      return renderCard();
    }
    pending = [round5(Number(m[2])), round5(Number(m[1]))];
    message = 'Moved; not saved yet.';
    render(true);
  };

  const button = (text: string, onclick: () => void, options: { primary?: boolean; disabled?: boolean } = {}) =>
    el('button', { type: 'button', className: `action${options.primary ? ' primary' : ''}`, textContent: text, onclick, disabled: !!options.disabled });

  const osm = el('a', {
    href: `https://www.openstreetmap.org/?mlat=${current[1]}&mlon=${current[0]}#map=17/${current[1]}/${current[0]}`,
    target: '_blank',
    rel: 'noreferrer',
    textContent: 'Open in OpenStreetMap (leaves this offline page)',
  });

  card.replaceChildren(
    ...nodes(
    el('h2', {}, centre.name),
    el('p', { className: 'muted' }, [centre.state, centre.country].filter(Boolean).join(', ')),
    el(
      'dl',
      {},
      el('dt', {}, 'Printed address'),
      el('dd', {}, centre.address ?? '(none printed)'),
      el('dt', {}, 'Status'),
      el('dd', {}, `${candidate?.status ?? 'not-found'}${candidate?.note ? `: ${candidate.note}` : ''}`),
      el('dt', {}, 'Stored pin'),
      el('dd', {}, `${centre.coords[1]}, ${centre.coords[0]} (lat, lon) — ${centre.coordSource}, ${centre.precision}${centre.verified ? ', verified' : ''}`),
      el('dt', {}, 'Legacy point'),
      el('dd', {}, candidate?.legacy ? `${candidate.legacy[1]}, ${candidate.legacy[0]}` : '—'),
      el('dt', {}, 'Geocoded'),
      el(
        'dd',
        {},
        chosen
          ? `${chosen.displayName} — ${chosen.precision}, ${chosen.distanceKm} km from legacy, by the ${chosen.level} query "${chosen.q}"`
          : '—',
      ),
      chosen && (chosen.notes.length || chosen.problems.length) ? el('dt', {}, 'Notes') : null,
      chosen && (chosen.notes.length || chosen.problems.length) ? el('dd', {}, [...chosen.problems, ...chosen.notes].join('; ')) : null,
      centre.flags?.length ? el('dt', {}, 'Content flags') : null,
      centre.flags?.length ? el('dd', {}, centre.flags.map((f) => f.note).join(' ')) : null,
    ),
    pending ? el('p', { className: 'message' }, `Moved to ${pending[1]}, ${pending[0]}: not saved.`) : null,
    el('div', { className: 'row' }, typed, button('Move pin here', place)),
    el('div', { className: 'row' }, el('label', { className: 'muted', htmlFor: 'precision' }, 'Precision'), precision),
    el(
      'div',
      { className: 'row' },
      button(pending ? 'Save pin and mark verified' : 'Mark verified', () => save(true, precision.value as Precision), { primary: true }),
      button('Save pin (unverified)', () => save(false, precision.value as Precision), { disabled: !pending && precision.value === centre.precision }),
      centre.verified ? button('Unverify', () => save(false, precision.value as Precision)) : null,
    ),
    el(
      'div',
      { className: 'row' },
      button('Undo move', () => {
        pending = null;
        message = '';
        render(true);
      }, { disabled: !pending }),
      button('Reset to geocoded', () => reset('geocoded'), { disabled: candidate?.status !== 'accepted' }),
      button('Reset to legacy', () => reset('legacy'), { disabled: !candidate?.legacy }),
    ),
    el('p', { className: 'message' }, message),
    el('div', { className: 'row' }, osm),
    candidate?.tried.length
      ? el(
          'details',
          {},
          el('summary', {}, `Queries tried (${candidate.tried.length})`),
          el(
            'ol',
            {},
            ...candidate.tried.map((t) =>
              el(
                'li',
                {},
                `${t.level}: "${t.q}"${t.localityFrom === 'name' ? ' (locality from the centre’s name)' : ''} — `,
                t.results === null
                  ? 'not run'
                  : t.results.length
                    ? t.results.map((r) => `${r.displayName} [${r.precision}, ${r.distanceKm} km${r.passes ? '' : `; ${r.problems.join('; ')}`}]`).join(' | ')
                    : 'no result',
              ),
            ),
          ),
        )
      : null,
    ),
  );
}

async function post(payload: Record<string, unknown>) {
  const response = await fetch('/__geo/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const result = (await response.json()) as { centre?: Centre; error?: string };
  if (!response.ok || !result.centre) throw new Error(result.error ?? `HTTP ${response.status}`);
  centres = centres.map((c) => (c.id === result.centre!.id ? result.centre! : c));
  return result.centre;
}

async function save(verified: boolean, precision: Precision) {
  if (!selectedId) return;
  try {
    const saved = await post({ id: selectedId, coords: pending ?? undefined, verified, precision });
    pending = null;
    message = `Saved: ${saved.coordSource}, ${saved.precision}${saved.verified ? ', verified' : ''}.`;
  } catch (e) {
    message = `Not saved: ${(e as Error).message}`;
  }
  render(false);
}

async function reset(to: 'geocoded' | 'legacy') {
  if (!selectedId) return;
  try {
    const saved = await post({ id: selectedId, reset: to });
    pending = null;
    message = `Reset to the ${to} point (${saved.precision}); unverified.`;
  } catch (e) {
    message = `Not reset: ${(e as Error).message}`;
  }
  render(true);
}

/* --- Wiring --------------------------------------------------------------- */

function render(fly = false) {
  renderFilters();
  renderList();
  renderCard();
  syncMap(fly);
}

function select(id: string) {
  if (id !== selectedId) {
    pending = null;
    message = '';
  }
  selectedId = id;
  render(true);
  document.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
}

await load();
render();
const first = new URLSearchParams(location.search).get('id');
if (first) select(first);
