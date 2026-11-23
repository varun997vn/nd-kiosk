/**
 * The glossary: the plain words that follow a term a first-time visitor may
 * not know ("Goshalas (cow shelters)"). Entries are content
 * (content/en/glossary.yaml). The story shell reads this through
 * src/story/content.ts; the map, which stands outside the shell, reads it here.
 */
import raw from './content/content.en.json';
import type { Content } from '../content/schema/index.ts';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const glossary = ((raw as unknown as Content).glossary ?? []).flatMap((entry) =>
  entry.match.map((form) => ({ gloss: entry.gloss, find: new RegExp(`(?<![\\w'-])${escapeRe(form)}(?![\\w-])`, 'i') })),
);

/** The gloss of a single word ("lakh"), or undefined when the glossary has none. */
export function glossOf(word: string): string | undefined {
  return glossary.find((g) => g.find.test(word))?.gloss;
}

/**
 * A printed line with the glossary's plain words after the terms a visitor
 * may not know: "Three Goshalas (cow shelters) are dedicated ...". At most
 * `limit` terms are glossed, the earliest first, and a term the line already
 * explains in brackets is left alone. Never used on a title or a name.
 */
/**
 * One screen's worth of glossing. A term is explained once on a screen, where
 * it is first read, and a line keeps the wording it was first given however
 * often the screen draws itself again.
 */
type Scope = { used: Set<string>; lines: Map<string, string> };
const scopes = new Map<string, Scope>();
let scope: Scope = { used: new Set(), lines: new Map() };

/** Called by whatever draws a screen (a beat, a sheet over it) before its lines are drawn. */
export function glossScope(key: string): void {
  let found = scopes.get(key);
  if (!found) scopes.set(key, (found = { used: new Set(), lines: new Map() }));
  scope = found;
}

export function glossed(line: string, limit = 2): string {
  const key = `${limit}|${line}`;
  const drawn = scope.lines.get(key);
  if (drawn !== undefined) return drawn;
  const found = glossary
    .flatMap((g) => {
      const hit = g.find.exec(line);
      return hit ? [{ start: hit.index, end: hit.index + hit[0].length, gloss: g.gloss }] : [];
    })
    // a term inside a longer one ("satsang" in "satsang hall", "kirtan" in "Nama Kirtan") gives way to it
    .filter((hit, _, all) => !all.some((other) => other !== hit && other.start <= hit.start && other.end >= hit.end && other.end - other.start > hit.end - hit.start))
    // a term the book already explains ("adhyapaks (teachers)", "Vadamaalai (garland of vadas)") is left as printed
    .filter((hit) => !scope.used.has(hit.gloss) && !/^\s*\(/.test(line.slice(hit.end)) && !line.toLowerCase().includes(hit.gloss.toLowerCase()))
    .sort((a, b) => a.end - b.end)
    .slice(0, limit);
  let out = line;
  for (const hit of found) scope.used.add(hit.gloss);
  for (const hit of [...found].reverse()) out = `${out.slice(0, hit.end)} (${hit.gloss})${out.slice(hit.end)}`;
  scope.lines.set(key, out);
  return out;
}

/** A set of lines read together (the rows of a dial): each at most `limit` glosses. */
export const glossedEach = (lines: readonly string[], limit = 1): string[] => lines.map((line) => glossed(line, limit));
