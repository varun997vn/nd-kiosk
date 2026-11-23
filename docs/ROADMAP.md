# In the Path of Love kiosk: overhaul roadmap

## Status (2026-11-23)

Book coverage and clarity pass, 2026-11-23: every page of the book re-read against the kiosk, gaps closed, glossary added, `scripts/e2e.mjs` added. What the owner needs to approve or settle is in `docs/reviews/owner-approval-2026-11-23.md`; the two UX reviews of the same date list what is still open.

| Task | State |
|---|---|
| 0.1 Hygiene, gitignore | Done |
| 0.2 CLAUDE.md, agents, skills, MCP | Done |
| 0.3 TypeScript, zod, Vitest, Windows browser for scripts | Done (`--legacy-peer-deps` dropped with react-simple-maps in 5.1) |
| 1.1 PDF extraction | Done (`scripts/assets/extract_pdf.py`) |
| 1.2 Content schema and migration | Done: 47 features, 7 patasalas, 50 completed works, 56 centres (the two Senganoor rows of p. 78 are one centre, owner's decision of 2026-11-23), 13 trusts |
| 1.3 QR codes | Done: all 7 decoded (`content/README.md`) |
| 1.4 Introduction | Drafted from the PDF only; 3 items await owner review |
| 1.5 Content verification | First independent pass found no wrong facts; editorial fixes applied (`docs/reviews/content-2026-11-19.md`) |
| 2.1 Photo catalogue | Done: 322 images, 256 unique (`scripts/assets/catalogue_photos.py`) |
| 3.1 Token contract | Done (`docs/tokens.md`) |
| 2.2 Photo selection | 72 of 108 slots filled as drafts. Owner approval of selections and captions is roadmap task 2.5 (later) |
| 2.3 Media pipeline | Done (`build_derivatives.py`, manifest, `<Media>`) |
| 3.2 Moodboards | Owner chose Sanctum Lamplight |
| 3.3 Theme | Implemented; specimen at `?spike=theme`; untested on the real display in daylight |
| 4.1 Map spike | Runs in a headless browser (`?spike=map`); kiosk hardware and touch not yet tested |
| 4.4-4.6 Map scene | Done and reviewed: all twelve review changes in; `scripts/map-spike-check.mjs` passes 114 checks headless. Open: touch, frame rate and glare on kiosk hardware; geocoded coordinates (4.3) |
| 5.0 Storyboards | Done (`docs/storyboards/`) |
| 5.1 Shell and scene templates | Done |
| 5.2-5.8 Chapters | Built: 38 spine beats, 15 branch pages; audit passes on every screen |
| 5.9 UX review | First round done (`docs/reviews/ux-*`); every P1 and all but two P2s fixed. Deferred: moving Home/Map/Contrast (measure reach on the panel), wider gaps between QR codes (test with phones) |
| 7.1 Kiosk launcher | Server tested; start and auto-start scripts syntax-checked only (`kiosk/`) |
| 4.2 Geodata | Done: boundary tests pass; India outline signed off by the owner (2026-11-20) |
| 4.3 Geocoding | Done: 52 of 56 geocoded (OpenStreetMap), all unverified. Owner to check pins with `npm run geo:review` (start with "Check first": Chitradurga, Hosakote, Kolar, Fiji, Chaitanya Kuteeram). Open: on-screen OpenStreetMap credit; map zoom limit 9.2 vs about 10.8 to split close Chennai centres |
| 1.6 Copy marked needsReview | Accepted by the owner as drafted (2026-11-20); flags in `npm run content:build` remain listed for reference |
| 6.1-6.3 Audio, video, generated art | Last phase, by owner decision: needs audio files, footage and an OpenAI API key from the owner |
| 7.2-7.3 PWA, soak, release | Not started |

Corrections to the plan found on the way: the Completed Works table has 50 rows, not 54; the Survey of India district file has 37 Tamil Nadu districts (Mayiladuthurai not yet separate); the book's "Contact Us" page lists four offices.

## Context

The kiosk app (React 19, Vite 8, Tailwind 4, fixed 1920x1080 landscape canvas) is a tidy but thin four-hub brochure. It should instead tell the story of the 92-page book "In the Path of Love" in an interactive, graphics-rich way, fully offline, with a map of real finesse.

What exploration found:

- **Content gaps and errors.** The app holds a fraction of the PDF. Missing: Bhagavata Bhavanam, Nama Peetam, Gokulam, Jaya Hanuman (Kanyakumari) as its own institution, YogiRamsuratkumar Nama Ashram, the 54-row temple renovation table (1998-2024), patasala figures and dates, Kalpatharu Day, Bhagavata Dharma/utsavs, 6 of 13 trusts. Wrong: several darshan timings, trust 80G/FCRA tags, "Fifty-six centres" (data has 57), QR links are placeholder home pages.
- **Imagery.** 68 low-resolution `unnamed (N).jpg` files, some mismatched to captions, several stretched. `guruji_photos/` (332 files, 1.1 GB, about 35 byte-duplicates, up to 6750x4500) is unused. 26 MB of unused Stitch PNGs and a 756 KB atlas ship in every build.
- **Map.** react-simple-maps Mercator with Antarctica, 5 px pins with no hit area, no detail panel, no in-country clustering, coordinates rounded to 0.1 degree (several identical), a false "touch a country" hint. India's outline is Natural Earth's de facto border (stops at 35.5 N), which is unacceptable for an Indian audience.
- **Offline.** No runtime network calls, but nothing serves or caches the app on the kiosk.
- **Tooling.** No `.claude/`, no CLAUDE.md, no tests. Playwright audit and screenshot scripts exist but point at a Linux Chromium path.

Decisions you made: landscape touch display + PC; originals gitignored with curated optimised copies committed; hybrid globe-to-map; theme chosen from 3 moodboards; PDF as backbone plus a flagged, reviewed introduction; guided story plus free explore; English now and i18n-ready; ambient audio, video clips and animated infographics.

## Target design

**Experience.** Attract loop, then a swipeable chaptered journey with a persistent chapter rail so any chapter is one tap away, and detail one tap deeper:

1. The Master and the Name (reviewed intro: Swamiji, GOD, Namadwaar, the Mahamantra)
2. Madhurapuri Ashram (tappable illustrated ashram plan: Bhagavata Bhavanam, Nama Peetam, Gokulam, Madhuvanam, Gurukulam, dining hall)
3. Institutions (11, on the India map)
4. Activities (heritage with a 1998-2024 renovation timeline, 7 Veda patasalas, nature and goshalas, education, health, sanitation and Clean Up Day, annadhaanam, model villages)
5. Namadwaars worldwide (the map)
6. The Path of Love (Bhagavata Dharma, utsavs, satsangs, Kalpatharu Day)
7. Join in (publications, Madhuram Stores, 13 trusts, 7 QR codes, contact)

**Stack.** Keep React, Vite, Tailwind tokens and the 1920x1080 canvas. Change:

| Area | Choice | Note |
|---|---|---|
| Map | MapLibre GL JS (v6, pinned; 5.x as fallback) replacing react-simple-maps and d3-geo | One renderer for globe and flat map; a custom projection expression unrolls the globe as India fills the frame. Style built in JS from theme tokens, local GeoJSON in `public/geo/`, local glyph PBFs, DOM labels for hero names |
| Geodata | Natural Earth India point-of-view world file + Survey of India states and Tamil Nadu districts (ramSeraph/DataMeet releases), merged with mapshaper | Built by a reproducible script with an automated "these points are inside India" check and a rendered image for your sign-off |
| Content | `content/*.yaml|json` validated by zod, every fact carrying a PDF page reference | Replaces `src/data.js`, `activitiesData.js`, `namadwaarData.js`, `connectData.js` |
| Language | TypeScript for new code (`allowJs`), Vitest for schema and geo checks | i18n-ready: all copy keyed by locale in content files |
| Assets | Python scripts (PyMuPDF and Pillow are installed) producing AVIF/WebP derivatives and a manifest; pages use `<Media id>` only | Placeholders, real photos and generated art share one id, so swapping needs no page change |
| Motion | Stay on framer-motion/`motion`; custom SVG + d3-scale timelines | No second animation library |
| Offline | Localhost static server + Edge/Chrome `--kiosk`, auto-start at logon | `file://` cannot work with Vite modules. GitHub Pages preview unchanged. PWA shell cache optional; Tauri only if an installer is wanted |

**Rules built into the tooling.** AI-generated imagery is for ornament, illustration and backgrounds only, never for Swamiji, other real people, deities or real places, and each needs your approval flag before it builds. Extra-PDF copy is marked `needsReview` and listed in one report.

## Claude tooling (created in Phase 0)

Subagents in `.claude/agents/`:

- `content-curator` turns PDF pages into structured content with page references
- `content-verifier` (read-only) diffs app content against the PDF text and page renders
- `theme-director` owns moodboards, tokens, motif SVGs and `docs/DESIGN.md`
- `map-cartographer` owns geodata build, map style and camera choreography
- `asset-curator` catalogues photos, proposes selections, writes captions, focal points and generation prompts
- `story-director` storyboards each chapter (beats, media slots, interactions) before it is built
- `ux-reviewer` (read-only) screenshots each page and writes prioritised advice to `docs/reviews/<page>.md`
- `kiosk-qa` runs touch-target, contrast, offline and performance audits

Skills in `.claude/skills/`: `kiosk-shots`, `ux-review`, `content-verify`, `asset-ingest`, `generate-asset` (OpenAI image API, key from env), `map-data`, `chapter-done` (definition-of-done checklist).

MCP in `.mcp.json`: Playwright MCP so review agents can drive and screenshot the running app. Plus a `CLAUDE.md` with stack, commands, rules and the per-chapter workflow.

## Roadmap

Each task is a separate, reviewable commit or PR. Tasks marked (you) need your input.

**Phase 0: Foundations**
- 0.1 Gitignore the PDF, `guruji_photos/`, `data-src/`, `.cache/`; move the Stitch PNGs and `countries-50m.json` out of `public/`.
- 0.2 Add `CLAUDE.md`, the agents, skills and `.mcp.json` above.
- 0.3 Add TypeScript, zod, Vitest; make `scripts/audit.mjs` and `shots.mjs` find Chromium on Windows; drop `--legacy-peer-deps` once react-simple-maps is gone.

**Phase 1: Content**
- 1.1 `scripts/assets/extract_pdf.py`: per-page text, embedded images and page renders into `.cache/` so agents can see every page (13 pages have text only inside images).
- 1.2 Content schema, then migrate and complete all seven chapters from the PDF with page references; fix the known errors.
- 1.3 Decode the 7 QR codes on p91 (jsQR is already a dev dependency).
- 1.4 Draft the introduction from `source.md` and namadwaar.org, flagged for review (you).
- 1.5 First `content-verify` report; resolve mismatches, including PDF oddities (Fiji address equals Sydney's, duplicate Bathalagundu) (you).

**Phase 2: Assets**
- 2.1 Catalogue and dedupe `guruji_photos/`; build contact sheets.
- 2.2 Curated shortlist of about 150-250 images with captions and focal points; you approve via a contact-sheet page (you).
- 2.3 Derivatives, manifest, `<Media>` component and placeholder system; replace the `unnamed (N).jpg` set.
- 2.4 `generate-asset` script and prompt library (run later, when you supply the API key).
- 2.5 Owner photo pass (later): approve or replace the 72 draft selections and their captions, identify people where captions are blank, and supply originals for the 36 placeholder slots (pp. 83-86 student programmes, small collage tiles, the GOD and Gopa Kuteeram emblems). The asset-curator agent's notes in `content/assets.curation.yaml` say what each slot needs (you).

**Phase 3: Theme**
- 3.1 Token contract (names and roles) so other work is not blocked.
- 3.2 Three moodboards, each with palette, type, motifs and one sample screen plus a map sample; you pick (you).
- 3.3 Implement the chosen theme in `src/styles/theme.css`, the motif library and motion language; rewrite `docs/DESIGN.md`; refresh `src/components/ui/`.

**Phase 4: Map** (spike 4.1 starts alongside Phase 1)
- 4.1 Spike: MapLibre globe-to-flat fly-in, map layer mounted outside the scaled canvas in `KioskViewport.jsx`, pinch and rotate on a Windows touch panel, context-loss recovery.
- 4.2 `scripts/geo/build.mjs`: boundaries, three simplification levels, border mesh, attribution, inside-India assertions; boundary render for sign-off (you).
- 4.3 Geocode all centres once with a review page for dragging pins; store precision and verified flags (you confirm doubtful pins).
- 4.4 Map style from tokens: ocean, land, borders, labels, glowing pins, arcs radiating from India.
- 4.5 Interactions: idle rotating globe, region and country fly-ins, zoom-aware clustering with fan-out for co-located centres, 64 px hit areas, synced directory, detail card (photo, address, QR), layer switch (Namadwaars, institutions, patasalas, renovated temples, goshalas and clinics), reset, idle tour.
- 4.6 Polish and performance: pixel-ratio cap, pause off-screen, reduced motion, static fallback when WebGL2 is absent. Reuse `IndiaMap.jsx` patterns and the offline check in `audit.mjs`.

**Phase 5: Story and pages** (one chapter per task: storyboard, build, `ux-review`, fix, `content-verify`)
- 5.1 Shell: story navigation, chapter rail, swipe, transitions, attract loop; keep `InactivityManager`, `PasswordGateway`, `kioskRuntime.js`.
- 5.2-5.8 Chapters 1 to 7 in order, with galleries, lightbox, counters, and the renovation and patasala timelines.
- 5.9 Whole-journey UX review and fixes.

**Phase 6: Media** (done last, by owner decision)
- 6.1 Ambient audio with mute control and auto-reset on idle (you supply audio).
- 6.2 Video slots in attract and chapters (you supply footage).
- 6.3 Generate and approve illustrative assets; swap placeholders (you).

**Phase 7: Kiosk hardening and release**
- 7.1 Static server and kiosk launch scripts, auto-start, gesture lockdown, watchdog.
- 7.2 Optional PWA shell cache; decide on Tauri.
- 7.3 Full audit, 24-hour soak, final content verification, update README and deploy workflow.

## Open risks

- MapLibre globe performance and touch on the actual kiosk PC is untested; 4.1 exists to settle it before map work proceeds.
- Survey of India licence terms could not be read directly (the redistributors label the data CC0); worth a human check before release.
- Committed photo derivatives become public if the repo is public.
- Library versions were checked today and will be pinned when each is installed.

## Verification

- `npm run lint`, `npm run build`, Vitest (schema: every fact sourced, every asset id exists, every centre verified; geo: sample points inside India).
- `content-verify` report shows no mismatches against the PDF.
- `scripts/shots.mjs` screenshots of every screen reviewed by `ux-reviewer`; `scripts/audit.mjs` passes touch-target, text-size, contrast, QR-decode and offline checks, extended to detail pages and the map.
- Manual run on the kiosk hardware served from localhost with the network unplugged: full journey, map gestures, idle reset, 24-hour soak.
