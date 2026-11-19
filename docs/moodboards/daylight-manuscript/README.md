# Direction A: Daylight Manuscript

**The idea in one sentence.** An illuminated devotional manuscript read in daylight: sandal paper and palm leaf, lamp-black ink, saffron and kumkum pigment, gold kolam line work, and photographs tipped in like plates in a fine printed book.

It is a light theme and an evolution of Temple Daylight, not a replacement of its reasoning: the hall is bright, so the canvas stays ivory and the ink stays near-black. What changes is how much is drawn on that paper.

## What is here

| File | What it is |
|---|---|
| `index.html` / `board.png` | The moodboard: palette with contrast figures, type specimen, motif set, component samples |
| `screen.html` / `screen.png` | 1920x1080 sample: Bhagavata Bhavanam in the Madhurapuri Ashram chapter |
| `map.html` / `map.png` | 1920x1080 map sample drawn from `public/geo` and `content/data/centres.json` |
| `screen-high-contrast.png` | The same screen with `data-contrast="high"` |
| `tokens.css` | Every token in `docs/tokens.md`, normal and high-contrast |
| `theme.css` | Component and motif styles shared by the three pages, built only from tokens |
| `motifs.mjs` | The kolam generator, the SVG sprite, the day-arc graphic |
| `build-index.mjs`, `build-screen.mjs`, `build-map.mjs` | Generators. They read copy from `content/` and geometry from `public/geo`; nothing is retyped |
| `contrast.mjs` | Measures the contrast pairs below from `tokens.css`; exits non-zero on a failure |
| `capture.mjs` | Screenshots, plus a text-size, overflow and diacritic-coverage check |
| `fonts/` | Cormorant Garamond (variable, roman and italic) and its licence |
| `samples/` | Local copies of two book photographs. Gitignored; see "Before this is committed" |

Rebuild: `node build-screen.mjs && node build-map.mjs && node build-index.mjs && node capture.mjs` from this folder's path. Open the HTML files directly; they load nothing from the network.

## What makes it distinct

- **Colour as pigment, not chrome.** One saffron (fills), one kumkum (the rubric: labels, the open-chapter ribbon, buttons, the seal), one gold (line work only). Labels are set as a scribe's red-ink rubric rather than as grey UI captions.
- **Generated kolam, not clip art.** `motifs.mjs` takes a set of pulli (dots) and runs the sikku line around them: strands cross midway between neighbouring dots and loop wherever a dot has no neighbour. The divider, the corner knot, the heading mark, the list marker and the chapter ornament are all the same rule at different sizes, so the ornament has one hand.
- **Book furniture.** A ribbon bookmark marks the open chapter and crosses from the rail on to the page; an illuminated initial opens the standfirst; a stamped seal carries the one date; photographs sit on a mat with a gold inner rule and an italic caption with the source page.
- **The temple border.** The row of triangles from a Kanchipuram silk edge, in pure CSS, runs down the rail. It is the strongest graphic in the system and the one most recognisably from Tamil Nadu.
- **The day as the sun's arc.** "6 am to 6 pm" is drawn, not written: a saffron arc from one horizon to the other, with the Ekadasi darshan hours inlaid in kumkum.
- **The map as a hand-coloured atlas plate.** Celadon sea with engraved coast lines, parchment neighbours, India in a saffron wash with a kumkum outline, a framed cartouche for the title.

## Palette

| Token | Value | Role |
|---|---|---|
| `--color-surface` | `#f7eedb` | Page canvas: sandal paper |
| `--color-surface-raised` | `#fffbf1` | Cards, panels, plate mats |
| `--color-surface-sunk` | `#ecdfc1` | Rail and wells: palm leaf |
| `--color-surface-tint` | `#f8e6bf` | Selected or pressed rows |
| `--color-line` | `#dccaa2` | Hairlines |
| `--color-line-strong` | `#b39355` | Card borders, framing rules |
| `--color-ink` | `#2a1507` | Body and headings |
| `--color-ink-muted` | `#54351a` | Secondary text |
| `--color-ink-faint` | `#8a6d4c` | Decoration only |
| `--color-accent` | `#e58a1c` | Saffron: fills |
| `--color-accent-strong` | `#8f1d14` | Primary button, ribbon, seal |
| `--color-accent-ink` | `#84190f` | Rubric text |
| `--color-on-accent` | `#fff6e2` | Text on accent-strong |
| `--color-highlight` | `#c3271b` | Kumkum: selection, active pin |
| `--color-ornament` | `#b4882a` | Antique gold line work |
| `--color-nature` | `#4b6a2a` | Tulsi: nature and service chapters |
| `--color-scrim` | `rgb(33 15 5 / 0.86)` | Behind text on photographs |

Map: ocean `#cfe0d6`, land `#ecdfc1`, India `#fbe6b4`, region `#f6c777`, border `#a38e68`, border-minor `#c29a52`, India outline `#84190f`, label `#2a1507` on halo `#fffbf1`, pin `#d2600f`, pin-active `#c3271b`, pin-glow `#f3a83a`, arc `#b4882a`, graticule `#b3cbbf`, space `#f7eedb`.

## Measured contrast

From `node contrast.mjs`. Text tokens are measured against every surface and the worst is reported. **Every rule in the contract is met in both sets.**

| Pair | Normal | High contrast | Minimum |
|---|---|---|---|
| `ink` on its worst surface | 13.15:1 (sunk) | 15.88:1 (tint) | 7 |
| `ink-muted` on its worst surface | 8.36:1 (sunk) | 12.43:1 (tint) | 7 |
| `accent-ink` on its worst surface | 7.47:1 (sunk) | 10.37:1 (tint) | 7 |
| `on-accent` on `accent-strong` | 8.30:1 | 13.71:1 | 7 |
| `on-accent` on `scrim` over a white photograph | 11.61:1 | 17.82:1 | 7 |
| `map-label` on `map-india` | 14.13:1 | 18.95:1 | 7 |
| `map-label` on `map-region` | 11.05:1 | 14.03:1 | 7 |
| `map-label` on `map-ocean` | 12.65:1 | 15.36:1 | 7 |
| `map-label` on `map-land` | 13.15:1 | 16.13:1 | 7 |
| `on-accent` on `highlight` (large text only) | 5.39:1 | 8.50:1 | 4.5 |
| `ink` on `map-pin-glow` (cluster count, 28 px) | 8.66:1 | 11.01:1 | 4.5 |
| `map-pin` on `map-india` (graphic) | 3.15:1 | 6.26:1 | 3 |
| `map-pin-active` on `map-region` (graphic) | 3.68:1 | 6.29:1 | 3 |
| `map-india-outline` on `map-ocean` (graphic) | 7.19:1 | 15.36:1 | 3 |

For information, not rules: `ink-faint` on sunk 3.63:1 (decoration only), `ornament` on surface 2.80:1 (line work, never text), `accent` on surface 2.28:1 (fill, never text), `line-strong` on surface 2.52:1.

Two figures are close to their floor and should be watched if the palette is tuned: `accent-ink` on sunk (7.47) and `map-pin` on India (3.15; the pin also carries a light ring and a glow, so it does not rely on that ratio alone).

Smallest text on any page is 18 px (checked in the browser by `capture.mjs`).

## Fonts

| Family | Use | Source | Licence | Size |
|---|---|---|---|---|
| Cormorant Garamond, variable 300 to 700, roman and italic | `--font-display`, `--font-accent` | `@fontsource-variable/cormorant-garamond` 5.3.0 from the npm registry, latin and latin-ext subsets | SIL OFL 1.1 (`fonts/OFL-CormorantGaramond.txt`) | 145 KB for four files |
| Noto Serif, variable | `--font-body` | Already in `src/assets/fonts/` | SIL OFL 1.1 | 223 KB, already shipped |

Inter is not used in this direction. Both families were checked glyph by glyph in the browser for ā ī ū ṛ ṝ ḷ ṅ ñ ṭ ḍ ṇ ś ṣ ḥ ṁ ṃ and their capitals: none missing in Cormorant roman, Cormorant italic or Noto Serif.

Noto Serif has no italic in the repo, so italics are always Cormorant; body copy is never set in a synthesised italic.

## The main risk

**Refinement can read as quiet.** Cormorant Garamond is a high-contrast face with a small x-height and fine hairlines, and the ornament is fine gold line on ivory. At one to two metres in a bright hall both lose presence before a bolder direction would. The theme compensates by setting the display face large and at weight 600 to 700 and by keeping all reading text in Noto Serif, but this needs to be seen on the actual display before it is chosen. If it fails there, the fallback is to move titles under about 40 px to Noto Serif and thicken kolam strokes, which costs some of the character.

A second, smaller risk: an ivory page depends on the photographs for its joy. The hero here is a 732 px book image and it shows. This direction needs the curated originals more than a dark theme would.

## Candid notes on this board

- The weakest part is the festival list. It is tidy, but nine names in a ruled grid is closer to a table than to a graphic; the book gives no dates, so a calendar wheel would have meant inventing them.
- The corner knots are busy at 38 px and read as texture rather than as kolam. They may be better kept for large panels only.
- On the map, pins are clustered when closer than 24 px so that a handful stay visible at this zoom. Their 64 px touch areas therefore overlap. The production map must cluster on 64 px separation at every zoom, which at this scale leaves almost only bubbles; the pin style will mostly be seen one zoom level in.
- The centre coordinates are the `legacy-approx` values in `centres.json` (all `verified: false`), so pin positions are approximate. Addresses are shown exactly as printed, including the doubled commas.
- Tamil Nadu district borders are not drawn at this zoom; `tn-district-borders.json` would come in at state level.
- The paper-grain filter contains one literal umber colour inside a data URI. In the app it should be generated from a token.

## What I would refine next

1. Test on the real display at two metres and tune display weight, kolam stroke and the gold against glare.
2. A festival treatment with more life: a toran (festoon) across the panel head with a hanging leaf per festival.
3. A nature variant of the chapter ribbon and seal in `--color-nature` for the goshala and service pages, to prove the secondary accent.
4. Motion: the ribbon sliding between chapters, the kolam line drawing itself on a chapter opening (stroke-dashoffset over `--duration-slow`), a page-turn crossfade; all with a reduced-motion path.
5. A scrim hero for the attract screen, the one place this theme should allow a dark island.

## Before this is committed

- `samples/` is gitignored, so on a fresh clone `screen.html` and the card on `index.html` show a broken image; the PNGs are the record.
- `screen.png`, `screen-high-contrast.png` and `board.png` contain reduced reproductions of two book photographs (pp. 7 and 12). The owner should confirm that is acceptable in the repository. `board.png` is 5.9 MB.
- India's boundary is drawn point for point from `india.json` and `india-outline.json`; nothing in `public/geo` was changed.
