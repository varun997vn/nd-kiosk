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
2. Open the local review page (`npm run geo:review`) so a person can drag each pin and confirm it. Many Indian addresses resolve only to the locality; those need placing by pincode and landmark.
3. Each committed centre has `coords`, `coordSource`, `precision` (`rooftop`, `street`, `locality`) and `verified`. The schema rejects unverified centres in a release build.
4. Co-located centres keep their true coordinates. The map separates them visually.

If a script named here does not exist yet, it belongs to roadmap Phase 4 (`docs/ROADMAP.md`).
