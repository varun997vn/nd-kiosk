/**
 * Guards the bundled geodata, above all India's boundary: it must follow the
 * Survey of India depiction. Never loosen these to make a build pass; fix
 * scripts/geo/build.mjs or its sources instead.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Ring = number[][];
type Geometry =
  | { type: 'Polygon'; coordinates: Ring[] }
  | { type: 'MultiPolygon'; coordinates: Ring[][] };
type Feature = { properties: Record<string, unknown> | null; geometry: Geometry };

/** mapshaper writes attribute-less layers (dissolved shapes) as a GeometryCollection. */
function load(name: string): Feature[] {
  const data = JSON.parse(readFileSync(new URL(`../public/geo/${name}.json`, import.meta.url), 'utf8'));
  if (data.type === 'GeometryCollection') {
    return data.geometries.map((geometry: Geometry) => ({ properties: null, geometry }));
  }
  return data.features;
}

function inRing([x, y]: [number, number], ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi = 0, yi = 0] = ring[i] ?? [];
    const [xj = 0, yj = 0] = ring[j] ?? [];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function contains(feature: Feature, point: [number, number]): boolean {
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return polygons.some(([outer, ...holes]) => !!outer && inRing(point, outer) && !holes.some((h) => inRing(point, h)));
}

const india = load('india');
const world = load('world');
const states = load('india-states');
const districts = load('tn-districts');

const INSIDE_INDIA: Record<string, [number, number]> = {
  Gilgit: [74.31, 35.92],
  Skardu: [75.63, 35.3],
  Muzaffarabad: [73.47, 34.37],
  'Aksai Chin': [79.5, 35.0],
  Leh: [77.58, 34.15],
  Srinagar: [74.8, 34.08],
  'Tawang, Arunachal Pradesh': [91.87, 27.59],
  'Kavaratti, Lakshadweep': [72.64, 10.565],
  'Port Blair, Andaman and Nicobar': [92.73, 11.65],
  Chennai: [80.2, 13.08],
  Kanyakumari: [77.54, 8.09],
};

const OUTSIDE_INDIA: Record<string, [number, number]> = {
  Kathmandu: [85.32, 27.72],
  Lahore: [74.34, 31.55],
  Dhaka: [90.41, 23.81],
  Lhasa: [91.1, 29.65],
  Kandy: [80.63, 7.29],
  Thimphu: [89.64, 27.47],
};

describe('India boundary (Survey of India depiction)', () => {
  it('is a single feature', () => {
    expect(india).toHaveLength(1);
  });

  for (const [name, point] of Object.entries(INSIDE_INDIA)) {
    it(`includes ${name}`, () => {
      expect(india.some((f) => contains(f, point))).toBe(true);
    });
    it(`${name} is not also inside another country`, () => {
      const others = world.filter((f) => contains(f, point)).map((f) => f.properties?.name);
      expect(others).toEqual([]);
    });
  }

  for (const [name, point] of Object.entries(OUTSIDE_INDIA)) {
    it(`excludes ${name}`, () => {
      expect(india.some((f) => contains(f, point))).toBe(false);
    });
  }

  it('reaches north of 36.5 degrees', () => {
    const lats = JSON.stringify(india[0]?.geometry.coordinates).match(/-?\d+\.?\d*/g)!.map(Number).filter((_, i) => i % 2 === 1);
    expect(Math.max(...lats)).toBeGreaterThan(36.5);
  });
});

describe('administrative layers', () => {
  it('world has no India feature of its own', () => {
    expect(world.some((f) => f.properties?.iso === 'IND')).toBe(false);
  });

  it('has 28 states and 8 union territories, including Ladakh and Jammu and Kashmir', () => {
    const names = states.map((f) => f.properties?.name);
    expect(names).toHaveLength(36);
    expect(names).toEqual(expect.arrayContaining(['Ladakh', 'Jammu and Kashmir', 'Tamil Nadu', 'Telangana']));
  });

  it('places Gilgit in Ladakh and Muzaffarabad in Jammu and Kashmir', () => {
    const stateAt = (p: [number, number]) => states.find((f) => contains(f, p))?.properties?.name;
    expect(stateAt([74.31, 35.92])).toBe('Ladakh');
    expect(stateAt([73.47, 34.37])).toBe('Jammu and Kashmir');
  });

  it('has the Tamil Nadu districts of the source (37; Mayiladuthurai not yet separate)', () => {
    expect(districts).toHaveLength(37);
  });
});
