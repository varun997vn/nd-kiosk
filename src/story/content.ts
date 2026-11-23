/**
 * The content access layer: typed selectors over the compiled content
 * (`npm run content:build` writes src/content/content.en.json from content/).
 *
 * This is the only module of the story shell that imports the JSON. Templates
 * and the journey read records through these selectors, so a second locale is
 * one switch here.
 */
import raw from '../content/content.en.json';
import type { BeatCopy, Centre, Chapter, Connect, Content, Feature, Patasala, Renovation } from '../../content/schema/index.ts';

export type { BeatCopy, Centre, Chapter, Connect, Feature, Patasala, Renovation };
export type Publication = Connect['publications'][number];
export type Link = Connect['links'][number];
export type Trust = Connect['trusts'][number];
export type Office = Connect['offices'][number];
export type Stat = Feature['stats'][number];
export type Fact = Feature['facts'][number];
export type Timing = Feature['timings'][number];
export type Festival = Feature['festivals'][number];
export type DatedEvent = Feature['events'][number];
export type Section = Feature['sections'][number];

const content = raw as unknown as Content;

/* --- chapters ------------------------------------------------------------ */

export const chapters: readonly Chapter[] = content.chapters;

export function chapter(id: string): Chapter {
  const found = chapters.find((c) => c.id === id);
  if (!found) throw new Error(`content: no chapter "${id}"`);
  return found;
}

/** Editorial beat copy of a chapter (headlines and lines the storyboards mark [new]). */
export function copy(chapterId: string, id: string): BeatCopy {
  const found = chapter(chapterId).copy.find((c) => c.id === id);
  if (!found) throw new Error(`content: chapter "${chapterId}" has no copy "${id}"`);
  return found;
}

/* --- features ------------------------------------------------------------ */

export const features: readonly Feature[] = content.features;
const featureById = new Map(features.map((f) => [f.id, f]));

export function feature(id: string): Feature {
  const found = featureById.get(id);
  if (!found) throw new Error(`content: no feature "${id}"`);
  return found;
}
export const hasFeature = (id: string) => featureById.has(id);

const byOrder = (a: Feature, b: Feature) => a.order - b.order;

/** The features of a chapter, in the book's order. */
export const featuresOf = (chapterId: string): Feature[] => features.filter((f) => f.chapter === chapterId).sort(byOrder);

/** The children of a feature (the places inside the ashram, the programmes under a heading), in order. */
export const childrenOf = (parentId: string): Feature[] => features.filter((f) => f.parent === parentId).sort(byOrder);

/** Features that carry festivals, in chapter then book order. */
export const featuresWithFestivals = (): Feature[] =>
  chapters.flatMap((c) => featuresOf(c.id)).filter((f) => f.festivals.length > 0);

/* --- data tables --------------------------------------------------------- */

export const patasalas: readonly Patasala[] = content.patasalas;
export const renovations: readonly Renovation[] = [...content.renovations].sort((a, b) => a.row - b.row);
export const centres: readonly Centre[] = content.centres;

export function patasala(id: string): Patasala {
  const found = patasalas.find((p) => p.id === id);
  if (!found) throw new Error(`content: no patasala "${id}"`);
  return found;
}
export function renovation(id: string): Renovation {
  const found = renovations.find((r) => r.id === id);
  if (!found) throw new Error(`content: no renovation "${id}"`);
  return found;
}
export function centre(id: string): Centre {
  const found = centres.find((c) => c.id === id);
  if (!found) throw new Error(`content: no centre "${id}"`);
  return found;
}

/** Patasalas in founding order; one without a date stands last. */
export const patasalasByFounding = (): Patasala[] =>
  [...patasalas].sort((a, b) => (a.founded ?? '9999').localeCompare(b.founded ?? '9999'));

/** Distinct values with their counts, largest first, then by name. */
function tally<T>(rows: readonly T[], key: (row: T) => string | undefined): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const k = key(row);
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export const centreCountries = () => tally(centres, (c) => c.country);
export const centreStates = (country: string) => tally(centres.filter((c) => c.country === country), (c) => c.state);
/** The country the book lists most centres in (India), derived, not typed. */
export const homeCountry = () => centreCountries()[0]!.name;

/* --- connect ------------------------------------------------------------- */

export const connect: Connect = content.connect;

export function publication(id: string): Publication {
  const found = connect.publications.find((p) => p.id === id);
  if (!found) throw new Error(`content: no publication "${id}"`);
  return found;
}
export function link(id: string): Link {
  const found = connect.links.find((l) => l.id === id);
  if (!found) throw new Error(`content: no link "${id}"`);
  return found;
}

/* --- UI strings ---------------------------------------------------------- */

const strings: Record<string, string> = content.strings;

/** Fills `{name}` placeholders in a line of copy. */
export function fill(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/** A UI string from content/<locale>/strings.yaml. A missing key is a build error, not a blank. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const value = strings[key];
  if (value === undefined) throw new Error(`content: no string "${key}" in strings.yaml`);
  return fill(value, vars);
}

/* --- glossary ------------------------------------------------------------ */

// The glossary is shared with the map, which stands outside the story shell.
export { glossOf, glossScope, glossed, glossedEach } from '../glossary.ts';

/* --- formatting ---------------------------------------------------------- */

const MONTHS = new Intl.DateTimeFormat(content.locale, { month: 'long', timeZone: 'UTC' });
const monthName = (month: number) => MONTHS.format(new Date(Date.UTC(2000, month - 1, 1)));

export type DateParts = { year: string; month?: string; day?: string };

/** Splits a partial date (YYYY, YYYY-MM, YYYY-MM-DD) into what the book would print. */
export function dateParts(date: string, padDay = false): DateParts {
  const [y, m, d] = date.split('-');
  return {
    year: y!,
    month: m ? monthName(Number(m)) : undefined,
    day: d ? (padDay ? d : String(Number(d))) : undefined,
  };
}

/** "8 November 2006", "June 2022" or "2008": as precise as the stored date and no more. */
export function formatDate(date: string, padDay = false): string {
  const p = dateParts(date, padDay);
  return [p.day, p.month, p.year].filter(Boolean).join(' ');
}

export const yearOf = (date: string) => Number(date.slice(0, 4));

const NUMBER = new Intl.NumberFormat('en-IN');
export const formatNumber = (n: number) => NUMBER.format(n);

/* --- figures as the book prints them -------------------------------------- */

const QUALIFIERS = ['more than', 'around', 'about', 'over', 'nearly', 'almost'];

export type Figure = {
  /** The printed qualifier ("about", "around", "more than"), when there is one. */
  qualifier?: string;
  /** The number to count up to, in the unit shown. */
  value: number;
  decimals: number;
  /** A printed unit that follows the numeral, e.g. "lakh". */
  unit?: string;
  /** With a unit: the figure written out in full (150000), for the line that explains the unit. */
  whole?: number;
  label: string;
  page: number;
};

/**
 * A stat as a visitor should read it. The book's own wording wins: a
 * qualifier is taken from the label's trailing parenthesis ("locations (more
 * than)") or from the sentence in the record that prints the number ("about
 * 80 cows"); "1.5 lakh" stays "1.5 lakh" and is not rewritten as 150,000.
 */
export function figure(stat: Stat, prose: readonly string[] = []): Figure {
  let label = stat.label;
  let qualifier: string | undefined;
  const tail = label.match(/\s*\(([^)]+)\)\s*$/);
  if (tail && QUALIFIERS.includes(tail[1]!.toLowerCase())) {
    qualifier = tail[1]!.toLowerCase();
    label = label.slice(0, tail.index).trim();
  }
  let value = stat.value;
  let decimals = 0;
  let unit: string | undefined;
  const text = prose.join(' ');
  const lakh = text.match(/(\d+(?:\.\d+)?)\s*lakh/i);
  if (lakh && Number(lakh[1]) * 100000 === stat.value) {
    value = Number(lakh[1]);
    decimals = (lakh[1]!.split('.')[1] ?? '').length;
    unit = 'lakh';
  }
  if (!qualifier) {
    const printed = unit ? `${value.toFixed(decimals)}` : `${stat.value}`;
    const grouped = unit ? printed : formatNumber(stat.value);
    const found = text.match(new RegExp(`(${QUALIFIERS.join('|')})\\s+(?:${printed}|${grouped.replace(/,/g, ',?')})\\b`, 'i'));
    if (found) qualifier = found[1]!.toLowerCase();
    else if (stat.approx) qualifier = t('label.approx');
  }
  return { qualifier, value, decimals, unit, whole: unit ? stat.value : undefined, label, page: stat.page };
}

/** Every sentence of a feature, for finding how the book words a figure. */
export const proseOf = (f: Feature): string[] => [f.standfirst, ...f.body, ...f.sections.flatMap((s) => [...s.body, ...s.items])];
