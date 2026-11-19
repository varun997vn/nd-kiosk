# Peacock and Lotus (direction C)

**The idea in one sentence.** The joy of Krishna bhakti, in flat jewel colour: a deep peacock ground, turmeric and marigold light, lotus pink, and bold ornament cut from the peacock feather, the lotus, the festival garland and the silk border.

Open `index.html` for the board, `screen.html` for the sample chapter opening and `map.html` for the map sample. `board.png`, `screen.png`, `map.png` and `screen-high-contrast.png` are captures of them. Nothing loads from the network.

## The surface decision

The main surfaces are **deep-toned peacock, not light**. Yellow, pink and marigold only read as festival colour against a saturated ground; on a pale page they read as highlighter. The book's own Namadwaar page (p. 75) already sets blue against yellow. A deep ground also keeps photographs glowing and lets each bright colour be a flat field with dark type on it (the turmeric photograph frame, the pink stat block, the primary button).

## What makes it distinct

- Colour carries the identity, where the other two directions use paper and lamplight. Surfaces are peacock; turmeric is what you touch; lotus pink is what is selected.
- Ornament is cut shapes with no fine line work: a feather-eye heading mark, a garland divider, a silk-border band with temple points, quarter lotuses in the corners of a doorway-shaped photograph frame, a fan of feathers behind a lotus for chapter openings, and a feather-scale texture.
- Information is drawn. Timings are bars on a 6 am to 6 pm ribbon, festivals hang as beads on three garland strands, and map clusters are marigolds.
- Buttons sit on a flat hard shadow and sink onto it when pressed. No gloss, no blur.

## Measured contrast

Computed by `contrast.mjs` from `tokens.css` (WCAG 2 relative luminance). Text tokens are measured against all four surfaces and the worst is quoted; the worst is always `surface-tint`, the lightest.

| Pair | Rule | Normal | High contrast |
|---|---|---|---|
| ink on worst surface | 7:1 | 8.48 | 14.15 |
| ink-muted on worst surface | 7:1 | 7.56 | 13.59 |
| accent-ink on worst surface | 7:1 | 7.12 | 11.06 |
| on-accent on accent-strong | 7:1 | 9.97 | 15.17 |
| on-accent on nature | 7:1 | 7.16 | 15.04 |
| ink on scrim over a white photograph | 7:1 | 11.26 | 19.13 |
| on-accent on highlight (large bold text only) | 4.5:1 | 5.90 | 10.80 |
| accent fill on worst surface | 3:1 | 3.73 | 7.99 |
| accent-strong fill on worst surface | 3:1 | 5.77 | 10.23 |
| highlight fill on worst surface | 3:1 | 3.41 | 7.28 |
| nature fill on worst surface | 3:1 | 4.15 | 10.14 |
| ornament fill on worst surface | 3:1 | 4.14 | 10.48 |
| ink-faint fill on worst surface | 3:1 | 3.59 | 9.40 |
| line-strong on worst surface | 3:1 | 3.24 | 14.15 |
| map-label on map-ocean | 7:1 | 10.95 | 18.57 |
| map-label on map-land | 7:1 | 8.11 | 14.15 |
| map-label on map-label-halo | 7:1 | 13.19 | 21.00 |
| map-label on map-india (20 px bold, haloed) | 4.5:1 | 4.67 | 7.36 |
| map-pin on map-india | 3:1 | 3.17 | 5.31 |
| map-india-outline on map-ocean | 3:1 | 7.06 | 14.52 |

Ink on each surface: surface 10.95, raised 9.23, sunk 13.19, tint 8.48.

Things to know, none of them a failed rule:

- **Pink carries only large bold type.** Dark type on `highlight` is 5.90:1, above the 4.5:1 large-text rule and below the 7:1 body rule. The stat block and the map sheet header set 21 px bold or larger on it. If the owner wants body-size text on pink, the pink has to be lightened to about `#f78db5`, which costs some of its heat.
- **Informative figures below 3:1.** `map-pin` on `map-region` is 1.94:1 and `map-pin-active` on `map-india` is 1.88:1, so pins are always drawn with a dark ring and the selected pin on a dark disc with a lotus-white ring. `map-india` against `map-land` is 1.74:1; the zari-gold outline (7.06:1 on the ocean) does the separating.
- **A reading of the contract.** `docs/tokens.md` says `surface-sunk` is the lightest surface in a dark theme. Here it is the deepest (the rail reads better sunk) and `surface-tint` is the lightest, so contrast is measured against all four surfaces instead of against `surface-sunk` alone.
- `shoot.mjs` also checks the two 1920x1080 pages for text under 18 px, touch targets under 64 px and overflow. All pass.

## Fonts

| Face | Use | Licence | Files |
|---|---|---|---|
| Young Serif Regular | `--font-display`, `--font-accent` | SIL Open Font License 1.1 | `fonts/young-serif-latin-400.woff2`, `fonts/young-serif-latin-ext-400.woff2` (44 KB) |
| Anek Latin Variable (wght 100 to 800) | `--font-body` | SIL Open Font License 1.1 | `fonts/anek-latin-latin-wght.woff2`, `fonts/anek-latin-latin-ext-wght.woff2` (81 KB) |

About 125 KB in total, fetched from the Fontsource builds; licence texts are in `fonts/`. Both faces were checked in the browser for ā ī ū ṛ ṇ ś ṣ ṭ ḍ ṃ ḥ ñ ṅ Ā Ī Ū Ś Ṣ with none missing. Eczar was the first choice for display and was dropped because it has no dot-below letters (ṇ ṣ ṭ ḍ ṃ ḥ).

## How it is built

- `tokens.css`: every token in `docs/tokens.md`, normal and high-contrast.
- `board.css`: motif and component styles, tokens only. The two extra pinks and the plume tone are `color-mix()` of tokens.
- `motifs.mjs`: the motif set as SVG. `map.mjs`: the map generator (Mercator, reads `public/geo` and `content/data/centres.json`; India layers are drawn at full precision and never simplified).
- `build.mjs` writes the three pages, taking copy from `content/` so nothing is retyped. `shoot.mjs` captures the PNGs. `contrast.mjs` prints the table above.
- `samples/` holds two book photographs (pp. 12 and 13) and is gitignored. The pages need them to render; run from a checkout that has `.cache/pdf/images/`.

Run `node docs/moodboards/peacock-and-lotus/build.mjs` then `node docs/moodboards/peacock-and-lotus/shoot.mjs`.

## The main risk

Saturated colour beside photographs. The temple and deity photographs are already vivid, and the book's own pages are mostly earthy maroon, terracotta and cream. Pink and turmeric have to stay in the frame and off the image, and be rationed (the board suggests about 14% turmeric and 8% pink on any screen), or the kiosk turns loud and stops feeling devotional. A second risk is the hall: a deep ground shows reflections more than an ivory one, so this needs a look on the real display in daylight.

## What I would refine next

1. Test on the actual screen in the hall, and if glare is a problem lift every surface one step and re-run the contrast script.
2. Draw the feather eye and lotus with a little more hand in them. They are clean geometric cuts now and could feel more like block print.
3. The hero photograph of the hall is 732 px wide in the book and is shown at about 1.0x; a larger original from `guruji_photos/` would let the doorway frame grow.
4. Decide the pink question above with the owner.
5. Design the motion: the fan opening feather by feather, garland beads arriving along the string, with the reduced-motion path.
6. Try the nature and service chapters with `nature` promoted to the main field colour, to check the system flexes without a second theme.
