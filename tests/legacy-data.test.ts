/**
 * Guards the legacy data modules until they are replaced by content/ (roadmap
 * task 1.2). Keeps the counts the UI quotes honest in the meantime.
 */
import { describe, expect, it } from 'vitest';
import { namadwaarData } from '../src/namadwaarData.js';

type Centre = { id: string; name: string; coords: number[] };

describe('namadwaarData', () => {
  const all: Centre[] = [...namadwaarData.india, ...namadwaarData.international];

  it('lists the 45 Indian and 12 international centres printed on pp. 76-79', () => {
    expect(namadwaarData.india).toHaveLength(45);
    expect(namadwaarData.international).toHaveLength(12);
  });

  it('has unique ids', () => {
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
  });

  it('has [longitude, latitude] coordinates in range', () => {
    for (const c of all) {
      expect(c.coords, c.id).toHaveLength(2);
      const [lon = NaN, lat = NaN] = c.coords;
      expect(Math.abs(lon), c.id).toBeLessThanOrEqual(180);
      expect(Math.abs(lat), c.id).toBeLessThanOrEqual(90);
    }
  });
});
