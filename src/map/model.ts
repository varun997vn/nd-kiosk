/**
 * What the map scene shows, derived from content. Every number here is
 * counted from the data and every coordinate is the stored one: nothing is
 * geocoded, moved or invented at run time.
 */
import content from '../content/content.en.json';
import type { LonLat } from './geo.ts';
import { wrap180 } from './geo.ts';

/* --- Strings ------------------------------------------------------------- */

const STRINGS: Record<string, string> = content.strings;

/** A UI string by key, with `{name}` placeholders filled. A missing key shows itself, so it is noticed. */
export function t(key: string, vars: Record<string, string | number> = {}): string {
  const template = STRINGS[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/* --- Items and layers ---------------------------------------------------- */

/** One thing with a place on the map: a centre today; an institution, patasala or temple work later. */
export interface MapItem {
  id: string;
  name: string;
  /** Empty when the record carries none. */
  country: string;
  state: string | null;
  /** Exactly as stored. Null when the book gives none. */
  address: string | null;
  /** Stored, reviewed coordinates [lon, lat]. Never altered for display. */
  coords: LonLat;
  precision: string | null;
  verified: boolean;
  page: number | null;
  /** Feature id of the Place page for this item, when there is one. */
  institution: string | null;
  /**
   * Shown under the name only where two items in a layer share a name (the
   * two rows named Senganoor): the first part of the stored address, verbatim.
   */
  distinction: string | null;
}

export type LampGlyph = 'lamp' | 'plinth' | 'book' | 'gopuram';

/**
 * A layer of the map (storyboard M6). A layer exists only when at least one
 * of its records has stored coordinates, so the switch never offers an empty
 * layer and no coordinate is ever made up to fill one.
 */
export interface MapLayer {
  id: string;
  /** The segment's text in the layer switch. */
  label: string;
  headline: string;
  standfirst: string;
  /** Standfirsts for the scopes below the globe. Each falls back to `standfirst`. */
  scopeStandfirst: { home?: string; state?: string; abroad?: string };
  counters: { value: number; label: string }[];
  glyph: LampGlyph;
  items: MapItem[];
  /** The country most items are in: arcs start here and the tour comes back here. */
  home: string | null;
  /** Arcs run from this one point (the middle of the home country's items) to every item outside `home`. Null draws none. */
  arcOrigin: LonLat | null;
}

type WithPlace = {
  coords?: unknown;
  country?: unknown;
  state?: unknown;
  address?: unknown;
  precision?: unknown;
  verified?: unknown;
  page?: unknown;
  institution?: unknown;
};

const isLonLat = (v: unknown): v is LonLat =>
  Array.isArray(v) &&
  v.length === 2 &&
  typeof v[0] === 'number' &&
  typeof v[1] === 'number' &&
  Math.abs(v[0]) <= 180 &&
  Math.abs(v[1]) <= 90;

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

/** Records that carry stored coordinates become items; the rest are left out, silently and on purpose. */
function placed<T extends { id: string }>(records: readonly T[], name: (r: T) => string): MapItem[] {
  const items: MapItem[] = [];
  for (const record of records) {
    const r = record as T & WithPlace;
    if (!isLonLat(r.coords)) continue;
    items.push({
      id: record.id,
      name: name(record),
      country: str(r.country) ?? '',
      state: str(r.state),
      address: str(r.address),
      coords: [r.coords[0], r.coords[1]],
      precision: str(r.precision),
      verified: r.verified === true,
      page: typeof r.page === 'number' ? r.page : null,
      institution: str(r.institution),
      distinction: null,
    });
  }
  const byName = new Map<string, MapItem[]>();
  for (const item of items) byName.set(item.name, [...(byName.get(item.name) ?? []), item]);
  for (const group of byName.values()) {
    if (group.length < 2) continue;
    for (const item of group) item.distinction = item.address?.split(',')[0]?.trim() || null;
  }
  return items;
}

export type Group = { name: string; count: number };

/** Distinct values with their counts, ordered by count then name (storyboard M2). */
export function countBy(items: MapItem[], key: (i: MapItem) => string | null): Group[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const k = key(item);
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export const countries = (items: MapItem[]) => countBy(items, (i) => i.country || null);
export const statesOf = (items: MapItem[], country: string) =>
  countBy(
    items.filter((i) => i.country === country),
    (i) => i.state,
  );

function finishLayer(
  base: Omit<MapLayer, 'home' | 'arcOrigin' | 'counters'> & { counterLabels: [string, string] },
): MapLayer {
  const { counterLabels, ...layer } = base;
  const groups = countries(layer.items);
  const home = groups[0]?.name ?? null;
  const own = layer.items.filter((i) => i.country === home);
  // One shared origin for every arc: the middle of the home country's centres. A point to draw from, not a centre.
  const origin: LonLat | null = own.length
    ? [
        Math.round((own.reduce((a, i) => a + i.coords[0], 0) / own.length) * 100) / 100,
        Math.round((own.reduce((a, i) => a + i.coords[1], 0) / own.length) * 100) / 100,
      ]
    : null;
  return {
    ...layer,
    home,
    arcOrigin: groups.length > 1 ? origin : null,
    counters: [
      { value: layer.items.length, label: counterLabels[0] },
      ...(groups.length > 1 ? [{ value: groups.length, label: counterLabels[1] }] : []),
    ],
  };
}

/**
 * Every layer that can be drawn today. Institutions, patasalas and temple
 * works are wired to their content arrays and appear by themselves on the
 * day those records gain `coords` (content request C2); until then only the
 * Namadwaars layer exists and the switch stays hidden.
 */
export function buildLayers(): MapLayer[] {
  const chapter = (id: string) => content.chapters.find((c) => c.id === id);
  const feature = (id: string) => content.features.find((f) => f.id === id);
  const namadwaar = feature('namadwaar');

  const layers: MapLayer[] = [
    finishLayer({
      id: 'namadwaars',
      label: chapter('namadwaars')?.title ?? t('map.layer.namadwaars'),
      headline: chapter('namadwaars')?.title ?? t('map.layer.namadwaars'),
      standfirst: chapter('namadwaars')?.standfirst ?? '',
      scopeStandfirst: {
        home: namadwaar?.standfirst,
        state: namadwaar?.body[1],
        abroad: namadwaar?.body[0],
      },
      counterLabels: [t('map.counter.centres'), t('map.counter.countries')],
      glyph: 'lamp',
      items: placed(content.centres, (c) => c.name),
    }),
    finishLayer({
      id: 'institutions',
      label: chapter('institutions')?.title ?? t('map.layer.institutions'),
      headline: chapter('institutions')?.title ?? t('map.layer.institutions'),
      standfirst: chapter('institutions')?.standfirst ?? '',
      scopeStandfirst: {},
      counterLabels: [t('map.counter.places'), t('map.counter.countries')],
      glyph: 'plinth',
      items: placed(
        content.features.filter((f) => f.kind === 'institution'),
        (f) => f.title,
      ),
    }),
    finishLayer({
      id: 'patasalas',
      label: feature('veda-patasalas')?.title ?? t('map.layer.patasalas'),
      headline: feature('veda-patasalas')?.title ?? t('map.layer.patasalas'),
      standfirst: feature('veda-patasalas')?.standfirst ?? '',
      scopeStandfirst: {},
      counterLabels: [t('map.counter.places'), t('map.counter.countries')],
      glyph: 'book',
      items: placed(content.patasalas as readonly { id: string; name?: string }[], (p) => p.name ?? p.id),
    }),
    finishLayer({
      id: 'temple-works',
      label: t('map.layer.templeWorks'),
      headline: t('map.layer.templeWorks'),
      standfirst: feature('temple-renovation')?.standfirst ?? '',
      scopeStandfirst: {},
      counterLabels: [t('map.counter.places'), t('map.counter.countries')],
      glyph: 'gopuram',
      items: placed(content.renovations as readonly { id: string; temple?: string }[], (r) => r.temple ?? r.id),
    }),
  ];
  return layers.filter((layer) => layer.items.length > 0);
}

/**
 * Centres that stand in a major city and are named after it. When such a
 * centre's own label is not shown (its lamp is set aside because another
 * state is the subject), its name is drawn quietly as a place name, so the
 * map keeps its bearings. The position is the centre's own stored one;
 * no city is placed that the content does not already place.
 */
export const MAJOR_CITIES = [
  'madurai',
  'trichy',
  'salem',
  'thanjavur',
  'tirunelveli',
  'tuticorin',
  'cuddalore',
  'bengaluru',
  'hubbali',
  'ernakulam',
];

/* --- Scope: where in the breadcrumb the visitor is ------------------------ */

export type Scope = { country: string | null; state: string | null };
export const GLOBE: Scope = { country: null, state: null };

export const inScope = (item: MapItem, scope: Scope) =>
  (!scope.country || item.country === scope.country) && (!scope.state || item.state === scope.state);

export const scopeName = (scope: Scope) => scope.state ?? scope.country;

/** The narrowest scope that names this item, no deeper than `like`. */
export const scopeOf = (item: MapItem, like: Scope): Scope => ({
  country: item.country || null,
  state: like.state ? item.state : null,
});

/** "Tamil Nadu, India" or "USA": the region line of a card or a row. */
export const regionLine = (item: MapItem) => [item.state, item.country].filter(Boolean).join(', ');

/** Countries other than `home`, eastward from it, so the globe turns one way on a tour. */
export function eastwardFrom(layer: MapLayer): string[] {
  const origin = layer.arcOrigin?.[0] ?? 0;
  const meanLon = (name: string) => {
    const own = layer.items.filter((i) => i.country === name);
    // Mean of offsets from the origin, so a country that straddles 180 does not average to the far side.
    const offsets = own.map((i) => (wrap180(i.coords[0] - origin) + 360) % 360);
    return offsets.reduce((a, b) => a + b, 0) / Math.max(own.length, 1);
  };
  return countries(layer.items)
    .map((g) => g.name)
    .filter((name) => name !== layer.home)
    .sort((a, b) => meanLon(a) - meanLon(b));
}

export const websiteLink = () => content.connect.links.find((l) => l.id === 'website') ?? null;
