import { describe, expect, it } from 'vitest';
import content from '../content/content.en.json';
import { angularDistance, clusterAt, coLocated, fitBox, graticule, greatCircle, type LonLat, type Placed } from './geo.ts';

const centres: Placed[] = content.centres.map((c) => ({ id: c.id, coords: c.coords as LonLat }));
const MAX_ZOOM = 10.6;

describe('clustering', () => {
  it('never alters a stored coordinate', () => {
    const before = JSON.stringify(centres);
    for (let zoom = 2; zoom <= MAX_ZOOM; zoom += 0.5) clusterAt(centres, zoom);
    expect(JSON.stringify(centres)).toBe(before);
    expect(JSON.stringify(centres.map((c) => c.coords))).toBe(JSON.stringify(content.centres.map((c) => c.coords)));
  });

  it('keeps every centre in exactly one cluster at every zoom', () => {
    for (let zoom = 2; zoom <= MAX_ZOOM; zoom += 0.5) {
      const ids = clusterAt(centres, zoom).flatMap((c) => c.members.map((m) => m.id));
      expect(ids.slice().sort()).toEqual(centres.map((c) => c.id).sort());
    }
  });

  it('merges all of southern India on the globe and separates towns at the zoom limit', () => {
    expect(clusterAt(centres, 2).length).toBeLessThan(12);
    const closest = clusterAt(centres, 10.5);
    // At the limit only centres stored at one and the same point remain together.
    for (const cluster of closest) {
      if (cluster.members.length > 1) expect(coLocated(cluster.members, MAX_ZOOM)).toBe(true);
    }
  });

  it('treats two centres stored at one point as co-located, so they are fanned out, not zoomed apart', () => {
    const pair = centres.filter((c) => c.id === 'kalyanasrinivasa' || c.id === 'malaipattu');
    expect(pair).toHaveLength(2);
    expect(coLocated(pair, MAX_ZOOM)).toBe(true);
    const own = clusterAt(centres, 10.5).find((c) => c.members.some((m) => m.id === 'malaipattu'));
    expect(own?.members.map((m) => m.id).sort()).toEqual(['kalyanasrinivasa', 'malaipattu']);
  });

  it('does not call centres a town apart co-located', () => {
    const madurai = centres.find((c) => c.id === 'madurai')!;
    const trichy = centres.find((c) => c.id === 'trichy')!;
    expect(coLocated([madurai, trichy], MAX_ZOOM)).toBe(false);
  });
});

describe('great circles and the grid', () => {
  it('starts and ends an arc on the two places, continuous across the antimeridian', () => {
    const from: LonLat = [80, 12.9];
    const to: LonLat = [-121.8, 47.5];
    const line = greatCircle(from, to);
    expect(angularDistance(line[0]!, from)).toBeLessThan(1e-6);
    const last = line[line.length - 1]!;
    expect(angularDistance(last, to)).toBeLessThan(1e-6);
    for (let i = 1; i < line.length; i += 1) {
      expect(Math.abs(line[i]![0] - line[i - 1]![0])).toBeLessThan(90);
    }
  });

  it('draws a grid of meridians and parallels', () => {
    expect(graticule(20).features).toHaveLength(18 + 9);
  });
});

describe('fitBox', () => {
  it('frames a group that straddles 180 degrees without going round the world', () => {
    const view = fitBox(
      [
        [178.4, -18.1],
        [-179, -17],
      ],
      1000,
      800,
    );
    expect(Math.abs(view.center[0])).toBeGreaterThan(178);
    expect(view.zoom).toBeGreaterThan(6);
  });
});
