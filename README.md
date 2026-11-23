# In the Path of Love — Namadwaar kiosk

A touchscreen kiosk presenting the institutions and outreach work of **Namadwaar / Global
Organisation for Divinity**, inspired by HH Maharanyam Sri Sri Muralidhara Swamiji.

It runs unattended on a **landscape 1920×1080** panel in an ashram or temple hall, for visitors who
did not choose to use it and will not read instructions. Everything about it — the lamp-lit palette, the
18px type floor, the 64px touch minimum, the fact that no asset is fetched at runtime — follows from
that.

## Contents

One journey in seven chapters, told from the book *In the Path of Love* and walked by swiping or by
the Next plate; the chapter rail on the left reaches any chapter in one touch.

| Chapter | What it holds |
| --- | --- |
| 1 **The Master and the Name** | Sri Swamiji, the Mahamantra, Global Organisation for Divinity |
| 2 **Madhurapuri Ashram** | The land, a tappable plan of the ashram, Bhagavata Bhavanam, Nama Peetam |
| 3 **Institutions** | Ten temples, ashrams and places of learning, and their dates year by year |
| 4 **Activities** | Seven patasalas, fifty completed temple works (1998 to 2024), goshalas, health care, villages |
| 5 **Namadwaars** | 56 centres in 8 countries: counters, directories, and the map |
| 6 **The Path of Love** | Bhagavata Dharma, Kalpatharu Day, utsavs, programmes for students |
| 7 **Join in** | Madhuramurali, Madhuram Stores, the registered trusts, and seven QR codes |

Every count above is derived from the data at run time. An attract loop plays when the kiosk is at
rest; after 45 seconds without touch a prompt appears, and at 60 seconds the kiosk returns to the
attract loop and forgets everything the last visitor changed (contrast included).

## Running it

```bash
npm install
npm run dev
```

```bash
npm run build      # validates content, then the production bundle
npm run preview    # serve the bundle
npm test           # content, journey, hours parser, theme contrast, India boundary
npx tsc --noEmit
npm run lint
```

Useful while developing: `?beat=2.4` (or any beat id from `src/story/journey.ts`) opens directly on a
beat, `?still=1` holds every animation in its final state, `?contrast=high` starts in high contrast,
`?idle=5,9` shortens the inactivity clock, and `?spike=theme` / `?spike=map` open the two harnesses.

## Verifying it

Two Playwright scripts, both pointed at a running dev or preview server. They use installed Edge on
Windows (Chrome elsewhere); override with `CHROMIUM_PATH`.

```bash
node scripts/shots.mjs http://localhost:5173/ shots     # screenshot every screen at 1920×1080
CONTRAST=high node scripts/shots.mjs http://localhost:5173/ shots   # ...in high-contrast mode

node scripts/audit.mjs http://localhost:5173/           # the checks that matter
```

`audit.mjs` walks every screen and fails on:

- text below **7:1** contrast (4.5:1 at ≥24px), sampled against its real computed background
- any text under **18px**
- any interactive element under **64px** in either axis
- a **QR code that does not decode** — one that silently stops encoding looks identical in a
  screenshot to one that works
- the contrast toggle failing to re-theme the page or flip `aria-pressed`
- anything laid out **outside the stage** (a beat that overflows is cut off on the panel)
- Next failing to walk the whole spine in order, or the map not mounting outside the scaled canvas
- **any request to an external host**, and the theme fonts failing to load with external hosts blocked

Run it before shipping a palette or layout change. Both scripts read the beat list the app publishes
(`window.__KIOSK__.beats`) and open each beat with `?beat=<id>`, so a beat added to the journey is
captured and audited without touching either script.

## Design

The visual system is **Sanctum Lamplight**, documented in [`docs/DESIGN.md`](docs/DESIGN.md) and defined
as Tailwind v4 `@theme` tokens in [`src/styles/theme.css`](src/styles/theme.css). That file is the
source of truth; the doc explains the reasoning.

Two notes for anyone editing it:

- Tailwind's source detection is **disabled** (`@import "tailwindcss" source(none)`), with sources
  declared explicitly. The repo contains `stitch_path_of_love_kiosk/`, 13 design prototypes full of
  *dark-theme* Tailwind classes, plus 165KB of `.md`/`.txt` source content. Auto-detection scanned
  all of it and tripled the CSS bundle.
- Global element styles must live in `@layer base`. Unlayered rules outrank every layered Tailwind
  utility, so an unlayered `* { padding: 0 }` silently defeats `px-*` everywhere.

## Offline

The kiosk must render correctly with the cable unplugged, so nothing is fetched at runtime:

- **Fonts**: Fraunces and Mukta (both SIL OFL) are self-hosted from `src/assets/fonts/`.
- **Map data**: bundled under `public/geo/` (see `public/geo/ATTRIBUTION.md`).
- **Photographs**: optimised derivatives under `public/media/`, shown only through `<Media id>`.
- **QR codes**: generated in the browser from the addresses in `content/en/connect.yaml`.

## Structure

```
content/              the book as data: chapters, features, tables, UI strings (zod-validated)
src/
  story/              the kiosk
    content.ts        typed selectors over the compiled content; the only importer of the JSON
    journey.ts        every beat of the spine and every branch page, as data
    store.tsx         navigation state in one reducer (no URL routing)
    Shell.tsx         top bar, chapter rail, stage with swipe, foot strip
    Attract.tsx  Idle.tsx  Gateway.tsx  MapOverlay.tsx
    templates/        Opener, Statement, Place, Index, Timeline, Counters, DayDial,
                      FestivalGarland, QRWall, DetailSheet, Lightbox
  map/                the MapLibre scene, mounted outside the scaled canvas
  components/motifs/  the theme's ornaments      components/ui/Media.tsx  images by slot id
  theme/recipes.ts    class recipes              styles/theme.css         the token layer
scripts/              content build, asset pipeline, geodata, shots, audit
docs/                 DESIGN.md, ROADMAP.md, storyboards/
```

## Known gaps

- **Editorial copy awaiting the owner.** `npm run content:build` prints the review list: every
  `needsReview` record, including the beat headlines in `content/en/chapters.yaml` (`copy:`).
- **The Fiji centre's address is unknown.** The book prints Sydney's address for it; it is `null`
  and the kiosk shows none.
- **Only the centres have coordinates**, and those are approximate and unverified. "See on the map"
  is therefore offered for centres only.

## Deployment

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on push to `main`.
