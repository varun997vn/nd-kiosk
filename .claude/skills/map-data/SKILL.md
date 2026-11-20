---
name: map-data
description: Rebuild the kiosk's bundled geodata (world, India states, Tamil Nadu districts, border mesh) and the centre coordinates, with the India-boundary checks. Use when map sources, boundaries or locations change.
---

# Map data

## Boundaries

1. `node scripts/geo/build.mjs` downloads the pinned sources into `data-src/geo/` (checksummed), merges them with mapshaper and writes `public/geo/*.json` and `public/geo/ATTRIBUTION.md`.
   - World: Natural Earth India point-of-view countries. India, states and Tamil Nadu districts: Survey of India derived releases. One shared topology, three simplification levels, borders exported once as a classified line mesh.
2. `npm test` runs the geo assertions: sample points in Gilgit, Muzaffarabad, Aksai Chin, Arunachal Pradesh, Lakshadweep and the Andaman and Nicobar Islands must fall inside India; no gaps or overlaps along India's land border; expected state and district counts. Never loosen these to make a build pass.
3. Render the boundary image (`node scripts/geo/render-check.mjs`) and show it to the owner whenever a source or simplification setting changes. India's depiction needs a human sign-off, not just a passing test.
4. Report file sizes; the whole of `public/geo/` should stay within a few MB.

## Centre coordinates

1. `node scripts/geo/geocode.mjs` geocodes new or changed addresses once (rate limited, cached) into `content/centres.candidates.json`. This calls an external geocoder with the centres' public addresses; confirm with the user before the first run in a session.
   - Service: OpenStreetMap Nominatim, under its usage policy (operations.osmfoundation.org/policies/nominatim): one thread, at most one request per second (the script waits 1.1 s), the User-Agent `nd-kiosk-geocoder/1.0 (offline kiosk content build)`, every response cached in `data-src/geo/geocode-cache.json` so a rerun sends only queries it has never sent. Send nothing but the printed addresses.
   - `--queries` prints the queries it would send and exits (no network); `--offline` uses the cache only; `--apply` writes `accepted` candidates into `content/data/centres.json` (`coordSource: "geocoded"`, `verified: false`), keeps the legacy point otherwise, and never touches a centre that is `verified` or `manual`.
   - Statuses: `accepted` (right country and state, within 25 km of the legacy point, street and rooftop matches on the printed street and in the printed area or PIN); `suspicious` (results exist but fail; legacy kept); `not-found`.
   - Results are OpenStreetMap data (ODbL); the credit is recorded in `public/geo/ATTRIBUTION.md`.
2. Open the local review page (`npm run geo:review`, http://127.0.0.1:4179) so a person can check each pin. Many Indian addresses resolve only to the locality; those need placing by pincode and landmark.
   - It lists every centre with its printed address, status and precision ("Check first" shows the suspicious and not-found ones). Selecting one flies to it and shows the legacy point (dashed ring), the geocoded candidate (gold ring) and the stored pin (solid, draggable).
   - The map shows only the bundled boundaries (no street tiles offline). To place a pin exactly, look the place up elsewhere and type "lat, lon" into the card, or drag.
   - "Mark verified" / "Save pin" write to `content/data/centres.json` through the dev server (127.0.0.1 only): a moved pin becomes `coordSource: "manual"`. "Reset to geocoded" / "Reset to legacy" put back the candidate or legacy point and clear `verified`. Every write is checked against the content schema.
   - The page is a separate Vite entry (`scripts/geo/review/`) and is never part of `npm run build`.
3. Each committed centre has `coords`, `coordSource`, `precision` (`rooftop`, `street`, `locality`) and `verified`. The schema rejects unverified centres in a release build.
4. Co-located centres keep their true coordinates. The map separates them visually.
5. Names: a trailing "(USA)" in a stored name is left off on the map only where the screen already names that country (`src/map/names.ts`). Stored names stay as printed.

If a script named here does not exist yet, it belongs to roadmap Phase 4 (`docs/ROADMAP.md`).
