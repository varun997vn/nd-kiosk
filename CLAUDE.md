# nd-kiosk: "In the Path of Love"

An offline touch kiosk that tells the story of the book *In the Path of Love* (institutions and activities inspired by HH Maharanyam Sri Sri Muralidhara Swamiji; the Global Organisation for Divinity and its Namadwaars). The approved overhaul roadmap is in `docs/ROADMAP.md`; work through it one task at a time.

## Hardware and runtime

- Large landscape touch display driven by a PC. Fixed 1920x1080 canvas scaled to fit (`src/components/ui/KioskViewport.tsx`). The map scene alone is mounted outside that canvas (WebGL inside `transform: scale` renders soft).
- Fully offline: no network request at runtime, ever. Fonts, geodata, glyphs and media are bundled.
- Served from `http://127.0.0.1` in Edge/Chrome `--kiosk`. `file://` does not work. GitHub Pages is the preview (`base: './'`).

## Stack

React 19, Vite 8, Tailwind 4 (tokens in `src/styles/theme.css`), framer-motion. TypeScript throughout; content is validated with zod; tests are Vitest. The map is MapLibre GL JS (`src/map/`).

The app is the story shell in `src/story/`: `content.ts` (the only module that imports the compiled content), `journey.ts` (every beat as data: `{ id, chapter, template, props }`), `store.tsx` (navigation in one reducer; no URL routing), `Shell.tsx` (top bar, chapter rail, stage, foot strip) and `templates/` (the ten scene templates and two overlays of `docs/storyboards/00-journey.md`). A chapter changes by editing content or `journey.ts`, not by writing a page. `?beat=<id>` opens a beat directly; `?still=1` holds every sequence in its final state.

## Commands

- `npm run dev` / `npm run build` / `npm run lint` / `npm test` / `npx tsc --noEmit`
- `node scripts/shots.mjs` screenshots the attract loop, every beat and branch page and one of each overlay into `shots/` (needs a running preview; see the `kiosk-shots` skill)
- `node scripts/audit.mjs` touch-target, text-size, contrast, QR and offline audit
- `node scripts/nav-crawl.mjs` presses every control of every beat and fails if a jump has no way back to its source (needs a running preview on 4173)
- Python 3.12 with PyMuPDF and Pillow is available for `scripts/assets/*.py`. Run Python that reads the PDF or photos with `-I`.

## Source material (gitignored, never commit)

- `in the path of love v2.0 for print (1).pdf`: the 92-page source of truth.
- `guruji_photos/`: 332 original photos (1.1 GB).
- `.cache/`: extracted page text, page renders and embedded images. `data-src/`: downloaded geodata and generated originals.
- Only curated, optimised derivatives under `public/media/` are committed.

## Rules

1. **Every fact has a source.** Content lives in `content/` and each fact carries a PDF page reference. Anything not in the PDF is marked `needsReview: true` until the owner approves it. Never invent dates, numbers, names, timings or addresses.
2. **Respectful naming.** Use names and honorifics exactly as the PDF prints them. Do not paraphrase the Mahamantra.
3. **Generated imagery is for ornament, illustration, texture and backgrounds only.** Never generate images of Sri Swamiji, any real person, a deity, or a real place. Generated assets need `approvedBy` in the manifest before they build.
4. **Pages reference media by id** through `<Media id="..." />`, never by filename. Every slot exists in the manifest from the start as a placeholder.
5. **Theme through tokens only.** No literal colours, shadows or easing curves in components. The map style is built from the same tokens.
6. **Touch first.** Minimum 64 px touch target (map pins included), no hover-only behaviour, no text under 18 px, body contrast at least 7:1. No scroll wheel assumptions: swipe, drag and tap.
7. **India's boundary** must follow the official Survey of India depiction. Never ship Natural Earth's default outline. `npm test` asserts this.
8. **One layout standard.** A content template stands on `<Stage>`, `<BeatHeader>` and the slots of `src/story/layout.tsx` and composes `src/theme/recipes.ts`; it writes no pixel size, margin or type size of its own. `docs/DESIGN.md`, "Layout standard", has the values; `npm test` and `scripts/audit.mjs` both check it.
9. **English now, i18n-ready.** No user-facing string hardcoded in a component; copy comes from content files keyed by locale.

## Workflow for a chapter or page

1. `story-director` writes the storyboard (beats, media slots, interactions).
2. Build it with placeholders.
3. Run the `ux-review` skill, fix the high-priority findings.
4. Run the `content-verify` skill; resolve every mismatch.
5. Run the `chapter-done` skill checklist before calling it finished.

## Agents and skills

Agents in `.claude/agents/`: `content-curator`, `content-verifier`, `theme-director`, `map-cartographer`, `asset-curator`, `story-director`, `ux-reviewer`, `kiosk-qa`.
Skills in `.claude/skills/`: `kiosk-shots`, `ux-review`, `content-verify`, `asset-ingest`, `generate-asset`, `map-data`, `chapter-done`.
