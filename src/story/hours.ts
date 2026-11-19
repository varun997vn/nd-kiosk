/**
 * Clock spans from the printed `timings[].hours` strings, for the DayDial.
 *
 * The content holds the hours as the book prints them ("6 am to 6 pm, every
 * day", "6:30-11:30am; 4:30-7:30pm", "7am-12noon, 5-9pm"). This reads them
 * conservatively: it returns spans only when every part of the string that
 * contains a digit is a clock range it fully understands. Anything else
 * ("As per schedule", "1st Sunday of every November") returns null and the
 * dial shows the printed text with no bar. tests/hours.test.ts holds a case
 * for every string in content.
 */

export type Span = { /** Minutes after midnight. */ start: number; end: number };

const TIME = String.raw`(\d{1,2})(?::(\d{2}))?\s*(am|pm|noon|midnight|a\.m\.|p\.m\.)?`;
const RANGE = new RegExp(String.raw`^${TIME}\s*(?:to|-|–|—|until|till)\s*${TIME}$`, 'i');

type Meridiem = 'am' | 'pm';

function meridiem(word: string | undefined): Meridiem | 'noon' | 'midnight' | undefined {
  if (!word) return undefined;
  const w = word.toLowerCase().replace(/\./g, '');
  return w === 'am' || w === 'pm' || w === 'noon' || w === 'midnight' ? w : undefined;
}

function minutes(hour: number, minute: number, m: Meridiem | 'noon' | 'midnight'): number | null {
  if (hour < 1 || hour > 12 || minute > 59) return null;
  if (m === 'noon') return hour === 12 ? 12 * 60 + minute : null;
  if (m === 'midnight') return hour === 12 ? minute : null;
  return ((hour % 12) + (m === 'pm' ? 12 : 0)) * 60 + minute;
}

function parseRange(part: string): Span | null {
  const match = part.match(RANGE);
  if (!match) return null;
  const [, h1, m1, w1, h2, m2, w2] = match;
  const endWord = meridiem(w2);
  if (!endWord) return null; // "6-8" with no am or pm anywhere says nothing certain
  const end = minutes(Number(h2), Number(m2 ?? 0), endWord);
  if (end === null) return null;
  const startWord = meridiem(w1);
  let start: number | null;
  if (startWord) {
    start = minutes(Number(h1), Number(m1 ?? 0), startWord);
  } else {
    // "6:30-11:30am", "5-9pm", "7-12noon": the start borrows the end's half of
    // the day, unless that would put it after the end.
    const half: Meridiem = endWord === 'pm' ? 'pm' : 'am';
    start = minutes(Number(h1), Number(m1 ?? 0), half);
    if (start !== null && start >= end) start = minutes(Number(h1), Number(m1 ?? 0), half === 'pm' ? 'am' : 'pm');
  }
  if (start === null || start >= end) return null;
  return { start, end };
}

/** The clock spans a printed hours string names, or null when it is not (only) clock time. */
export function parseHours(hours: string): Span[] | null {
  const parts = hours
    .split(/[;,]|\band\b/i)
    .map((p) => p.trim())
    .filter(Boolean);
  const spans: Span[] = [];
  for (const part of parts) {
    const span = parseRange(part);
    if (span) spans.push(span);
    else if (/\d/.test(part)) return null; // a number we do not understand: do not guess
    // a part with no digit ("every day") qualifies the range and is left to the printed text
  }
  if (spans.length === 0) return null;
  spans.sort((a, b) => a.start - b.start);
  for (let i = 1; i < spans.length; i++) {
    if (spans[i]!.start < spans[i - 1]!.end) return null; // overlapping spans: misread
  }
  return spans;
}
