/**
 * Label points and camera frames computed from the bundled shapes by
 * scripts/geo/build.mjs (public/geo/places.json). Nothing here is typed in by
 * hand: a state's frame is the box of its own outline, a district's label
 * point lies inside that district.
 */
import type { LonLat } from './geo.ts';

/** West, south, east, north. East may pass 180 where a country straddles the antimeridian. */
export type Box = [number, number, number, number];

export type Places = {
  india: { box: Box; extent: Box; point: LonLat };
  states: { name: string; box: Box; point: LonLat }[];
  districts: { name: string; point: LonLat }[];
  /** By ISO code, as in public/geo/world.json. */
  countries: Record<string, { name: string; box: Box; point: LonLat }>;
};

let pending: Promise<Places | null> | null = null;
let loaded: Places | null = null;

/** Fetched once from the app's own origin. Resolves to null if the file cannot be read: the map then frames by its lamps. */
export function loadPlaces(): Promise<Places | null> {
  pending ??= fetch(new URL('geo/places.json', document.baseURI))
    .then((response) => (response.ok ? (response.json() as Promise<Places>) : null))
    .then((places) => (loaded = places))
    .catch(() => null);
  return pending;
}

export const placesNow = () => loaded;

export const boxCorners = (box: Box): LonLat[] => [
  [box[0], box[1]],
  [box[2], box[3]],
];
