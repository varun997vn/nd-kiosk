/**
 * The DayDial's reading of the printed hours (src/story/hours.ts). One case
 * for every `timings[].hours` string in content, and a guard that fails when
 * content gains a string nobody has looked at.
 */
import { describe, expect, it } from 'vitest';
import content from '../src/content/content.en.json';
import { parseHours } from '../src/story/hours.ts';

const at = (h: number, m = 0) => h * 60 + m;

/** Every hours string in content today, with the spans the dial must draw (null: text only, no bar). */
const CASES: Record<string, { start: number; end: number }[] | null> = {
  '6 am to 6 pm, every day': [{ start: at(6), end: at(18) }],
  '8 am to 10 am': [{ start: at(8), end: at(10) }],
  'As per schedule': null,
  '6:30-11:30am; 4:30-7:30pm': [
    { start: at(6, 30), end: at(11, 30) },
    { start: at(16, 30), end: at(19, 30) },
  ],
  '6:30-10:30am; 4:30-8pm': [
    { start: at(6, 30), end: at(10, 30) },
    { start: at(16, 30), end: at(20) },
  ],
  '6am-12noon, 4pm-8pm': [
    { start: at(6), end: at(12) },
    { start: at(16), end: at(20) },
  ],
  '7am-12noon, 5-9pm': [
    { start: at(7), end: at(12) },
    { start: at(17), end: at(21) },
  ],
  '6 am to 11 am': [{ start: at(6), end: at(11) }],
  '5 pm to 9 pm': [{ start: at(17), end: at(21) }],
  '1st Sunday of every November': null,
};

describe('parseHours', () => {
  for (const [hours, spans] of Object.entries(CASES)) {
    it(`reads "${hours}"`, () => {
      expect(parseHours(hours)).toEqual(spans);
    });
  }

  it('has a case for every hours string in content', () => {
    const printed = new Set(content.features.flatMap((f) => f.timings.map((t) => t.hours)));
    expect([...printed].filter((hours) => !(hours in CASES))).toEqual([]);
  });

  it('borrows the half of the day from the end, crossing noon when it must', () => {
    expect(parseHours('10-2pm')).toEqual([{ start: at(10), end: at(14) }]);
    expect(parseHours('9 a.m. to 1 p.m.')).toEqual([{ start: at(9), end: at(13) }]);
    expect(parseHours('12 noon to 4 pm')).toEqual([{ start: at(12), end: at(16) }]);
  });

  it('does not guess', () => {
    expect(parseHours('6-8')).toBeNull(); // no am or pm anywhere
    expect(parseHours('Open 24 hours')).toBeNull();
    expect(parseHours('6 pm to 6 am')).toBeNull(); // would cross midnight
    expect(parseHours('6 am to 6 pm, 3 days a week')).toBeNull(); // a number it cannot place
    expect(parseHours('13 am to 2 pm')).toBeNull();
    expect(parseHours('')).toBeNull();
  });
});
