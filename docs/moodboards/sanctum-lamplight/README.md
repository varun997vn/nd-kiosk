# Sanctum Lamplight (moodboard, direction B)

**The idea in one sentence.** The kiosk is the inner sanctum at the hour of the evening lamp: maroon darkness taken from the book's own pages, brass and gold lit by oil flame, and every photograph glowing like a shrine.

Open `index.html` (the board), `screen.html` (a chapter opening at 1920x1080) and `map.html` (the map at 1920x1080). Everything is local; no page makes a network request. `board.png`, `screen.png`, `map.png` and `screen-high-contrast.png` are captures of those pages.

## What makes it distinct

- **A dark theme with no black in it.** Every surface is a maroon or an umber descended from the book's #651001 and #400502. The canvas is #2C0D08, not #000, so large areas do not mirror the hall and never look like a screen that is switched off.
- **Light is the hierarchy.** In a dark theme `surface-sunk` and `surface-tint` are the lightest surfaces, "stone nearest the lamp". Depth is a warm top edge and a pool of light, not a drop shadow. Photographs carry the strongest light on the screen; gold comes second; cream text third.
- **Brass means touch.** Anything that can be touched is brass (a filled plate or a brass outline). Anything only read is cream. Selection is the kumkum flame colour.
- **Motifs come from the sanctum.** One flame (heading mark), the agal vilakku bowl lamp (divider), the stepped temple plinth (frame corners), the kuthuvilakku standing lamp with rings of light (chapter opening), an unlit niche under an arch of flames (empty media slot), and the Mahamantra woven in offset rows (texture, after the book's divider pages, for example page 74). All SVG or CSS in token colours; none sits over a photograph.
- **The map is a dark jewel.** Maroon sea, umber land, India in lit bronze inside a glowing gold boundary, centres as lamps. The selected centre burns white inside a flame-coloured ring.

## Files

| File | What it is |
|---|---|
| `tokens.css` | Every token in `docs/tokens.md`, normal and high-contrast sets |
| `lamplight.css` | Shared moodboard styles (fonts, motifs, components); uses tokens only |
| `index.html`, `screen.html`, `map.html` | Generated pages; do not edit by hand |
| `tools/build-board.mjs`, `build-screen.mjs`, `build-map.mjs` | Generators. The board reads its swatches and figures from `tokens.css`; the map reads `public/geo/*` and `content/data/centres.json` |
| `tools/motifs.mjs` | The motif and icon set as inline SVG |
| `tools/contrast.mjs` | Measures the contrast rules; exits non-zero on a failure |
| `tools/shots.mjs` | Captures the PNGs with `scripts/lib/browser.mjs` |
| `fonts/` | Subset WOFF files and their licences |
| `samples/` | Local copies of two book photographs (gitignored; pages 8 and 12) |

Rebuild from the repository root:

```
node docs/moodboards/sanctum-lamplight/tools/build-screen.mjs
node docs/moodboards/sanctum-lamplight/tools/build-map.mjs
node docs/moodboards/sanctum-lamplight/tools/build-board.mjs
node docs/moodboards/sanctum-lamplight/tools/shots.mjs
```

## Measured contrast

WCAG 2 ratios from `node tools/contrast.mjs`. Text tokens are measured against all four surfaces; the worst case in a dark theme is `surface-tint`, the lightest. Every rule in the contract is met in both sets.

### Normal

| Token | Against | Measured | Rule | |
|---|---|---|---|---|
| `ink` | `surface` | 15.95:1 | 7:1 | pass |
| `ink` | `surface-raised` | 14.50:1 | 7:1 | pass |
| `ink` | `surface-sunk` | 12.54:1 | 7:1 | pass |
| `ink` | `surface-tint` | 11.00:1 | 7:1 | pass |
| `ink-muted` | `surface` | 12.39:1 | 7:1 | pass |
| `ink-muted` | `surface-raised` | 11.26:1 | 7:1 | pass |
| `ink-muted` | `surface-sunk` | 9.74:1 | 7:1 | pass |
| `ink-muted` | `surface-tint` | 8.54:1 | 7:1 | pass |
| `accent-ink` | `surface` | 11.77:1 | 7:1 | pass |
| `accent-ink` | `surface-raised` | 10.69:1 | 7:1 | pass |
| `accent-ink` | `surface-sunk` | 9.25:1 | 7:1 | pass |
| `accent-ink` | `surface-tint` | 8.11:1 | 7:1 | pass |
| `on-accent` | `accent-strong` | 10.19:1 | 7:1 | pass |
| `ink` on scrim over a white photo | `scrim` over #fff | 12.78:1 | 7:1 | pass |
| `accent-ink` on scrim over a white photo | `scrim` over #fff | 9.43:1 | 7:1 | pass |
| `highlight` (large text, icons) | worst: `surface-tint` | 5.52:1 | 4.5:1 | pass |
| `nature` (large text, icons) | worst: `surface-tint` | 6.58:1 | 4.5:1 | pass |
| `accent` (non-text) | worst: `surface-tint` | 5.72:1 | 3:1 | pass |
| `line-strong` (non-text) | worst: `surface-tint` | 3.25:1 | 3:1 | pass |
| `ornament` (non-text) | worst: `surface-tint` | 3.99:1 | 3:1 | pass |
| `ink-faint` (non-text) | worst: `surface-tint` | 4.09:1 | 3:1 | pass |
| `map-label` | `map-ocean` (no halo) | 16.07:1 | 4.5:1 | pass |
| `map-label` | `map-land` (no halo) | 9.79:1 | 4.5:1 | pass |
| `map-label` | `map-india` (no halo) | 6.46:1 | 4.5:1 | pass |
| `map-label` | `map-region` (no halo) | 4.65:1 | 4.5:1 | pass |
| `map-label` | `map-label-halo` | 16.59:1 | 7:1 | pass |
| `map-pin` (non-text) | `map-ocean` | 13.41:1 | 3:1 | pass |
| `map-pin` (non-text) | `map-land` | 8.17:1 | 3:1 | pass |
| `map-pin` (non-text) | `map-india` | 5.39:1 | 3:1 | pass |
| `map-pin` (non-text) | `map-region` | 3.88:1 | 3:1 | pass |
| `map-pin-active` (non-text) | `map-region` | 4.87:1 | 3:1 | pass |
| `map-india-outline` (non-text) | `map-ocean` | 11.38:1 | 3:1 | pass |
| `map-india` against `map-land` | adjacent fill | 1.52:1 | 1.3:1 | pass |
| `map-land` against `map-ocean` | adjacent fill | 1.64:1 | 1.3:1 | pass |

### High contrast

| Token | Against | Measured | Rule | |
|---|---|---|---|---|
| `ink` | `surface` | 19.82:1 | 7:1 | pass |
| `ink` | `surface-raised` | 19.06:1 | 7:1 | pass |
| `ink` | `surface-sunk` | 18.28:1 | 7:1 | pass |
| `ink` | `surface-tint` | 16.13:1 | 7:1 | pass |
| `ink-muted` | `surface` | 17.10:1 | 7:1 | pass |
| `ink-muted` | `surface-raised` | 16.44:1 | 7:1 | pass |
| `ink-muted` | `surface-sunk` | 15.76:1 | 7:1 | pass |
| `ink-muted` | `surface-tint` | 13.91:1 | 7:1 | pass |
| `accent-ink` | `surface` | 14.98:1 | 7:1 | pass |
| `accent-ink` | `surface-raised` | 14.40:1 | 7:1 | pass |
| `accent-ink` | `surface-sunk` | 13.81:1 | 7:1 | pass |
| `accent-ink` | `surface-tint` | 12.19:1 | 7:1 | pass |
| `on-accent` | `accent-strong` | 14.44:1 | 7:1 | pass |
| `ink` on scrim over a white photo | `scrim` over #fff | 18.89:1 | 7:1 | pass |
| `accent-ink` on scrim over a white photo | `scrim` over #fff | 14.27:1 | 7:1 | pass |
| `highlight` (large text, icons) | worst: `surface-tint` | 8.70:1 | 4.5:1 | pass |
| `nature` (large text, icons) | worst: `surface-tint` | 11.74:1 | 4.5:1 | pass |
| `accent` (non-text) | worst: `surface-tint` | 10.33:1 | 3:1 | pass |
| `line-strong` (non-text) | worst: `surface-tint` | 12.81:1 | 3:1 | pass |
| `ornament` (non-text) | worst: `surface-tint` | 8.36:1 | 3:1 | pass |
| `ink-faint` (non-text) | worst: `surface-tint` | 9.25:1 | 3:1 | pass |
| `map-label` | `map-ocean` (no halo) | 19.59:1 | 4.5:1 | pass |
| `map-label` | `map-land` (no halo) | 12.81:1 | 4.5:1 | pass |
| `map-label` | `map-india` (no halo) | 7.28:1 | 4.5:1 | pass |
| `map-label` | `map-region` (no halo) | 4.54:1 | 4.5:1 | pass |
| `map-label` | `map-label-halo` | 20.34:1 | 7:1 | pass |
| `map-pin` (non-text) | `map-ocean` | 16.36:1 | 3:1 | pass |
| `map-pin` (non-text) | `map-land` | 10.70:1 | 3:1 | pass |
| `map-pin` (non-text) | `map-india` | 6.08:1 | 3:1 | pass |
| `map-pin` (non-text) | `map-region` | 3.79:1 | 3:1 | pass |
| `map-pin-active` (non-text) | `map-region` | 4.54:1 | 3:1 | pass |
| `map-india-outline` (non-text) | `map-ocean` | 15.56:1 | 3:1 | pass |
| `map-india` against `map-land` | adjacent fill | 1.76:1 | 1.3:1 | pass |
| `map-land` against `map-ocean` | adjacent fill | 1.53:1 | 1.3:1 | pass |

Notes on the figures:

- The scrim is 88% opaque; the figure is the worst case, the scrim lying over a pure white part of a photograph.
- "Non-text" rows use the 3:1 threshold for graphics. `highlight` and `nature` are held to the 4.5:1 large-text threshold so they can be used for large numerals and icons, not for body text.
- `map-label` clears 4.5:1 on every map fill without its halo, and 16.6:1 on the halo. Map labels are 18 px or larger.
- The two "adjacent fill" rows are informative, not a contract rule. Land against ocean is only 1.6:1; India's shape is carried by its gold outline (11.4:1 on the ocean), not by the fill.
- **One soft spot.** The contract asks for `highlight` to differ from `accent` in hue and in lightness. Kumkum flame (#FF8E6E) and polished brass (#E0A63C) differ clearly in hue but are close in lightness. On the map the selected pin does not rely on this: `map-pin-active` is near-white and ringed. Elsewhere it should be checked with a colour-blindness simulation before adoption.

## Fonts

| Family | Role | Licence | Files | Size |
|---|---|---|---|---|
| Fraunces (Undercase Type), instanced at SOFT 100 and WONK 0, with the weight and optical-size axes kept | `--font-display`, `--font-accent` | SIL OFL 1.1, no reserved font name (`fonts/Fraunces-OFL.txt`) | `Fraunces-Soft-Variable.woff` | 100 KB |
| Mukta (Ek Type) | `--font-body` | SIL OFL 1.1, no reserved font name (`fonts/Mukta-OFL.txt`) | `Mukta-Regular.woff`, `Mukta-Medium.woff`, `Mukta-SemiBold.woff` | 133 KB |

Both were taken from the google/fonts repository and subset with fontTools to Basic Latin, Latin-1, Latin Extended-A and Latin Extended Additional. They are WOFF rather than WOFF2 only because this machine had no Brotli module; recompressing should bring the total of about 233 KB down further.

Diacritic coverage, checked against the font cmaps: both families cover ā ī ū ṛ ṇ ś ṣ ṭ ḍ ḥ ṃ ñ. Fraunces lacks ṅ (U+1E45) and ṁ (U+1E41); Mukta lacks ṁ only. Content should use ṃ rather than ṁ, and a heading that needs ṅ would fall back to another face for that one letter, which would show. Eczar and Rozha One were tried first and rejected because they lack precomposed ṇ.

## Main risk

**A dark screen in a daylit hall.** `docs/DESIGN.md` chose a light theme for exactly this reason. This direction is built against the risk (maroon rather than black, cream ink at 11:1 or better on the lightest surface, 8.5:1 for secondary text, no weight under regular, nothing under 18 px, bright brass for everything touchable), but figures on paper do not settle it. A glossy panel facing a window will still reflect the room in its darker areas. It has to be seen on the real display in the real hall, at midday, before this direction is chosen. If the hall is bright and the panel glossy, this direction should lose to the light one.

Secondary risks: photographs with large white areas (the hall photograph has bright windows) can look harsh against maroon and may need a slight exposure trim per image; and warm-on-warm depends on the display's colour, so a panel with a cold white point will turn the maroons towards brown-grey.

## What I would refine next

1. Test on the kiosk hardware in the hall, and tune the lightness of `surface` and the glow strength from what is seen there.
2. Redraw the kuthuvilakku and the frame corners with a closer eye on South Indian brasswork. They are sound as structure but still a little schematic; a hamsa finial and proper wick spouts would help.
3. Give India a subtle grain or relief on the map so the bronze does not read as a flat fill, and thin the arcs that run north across India.
4. Settle the separation of `highlight` from `accent` in lightness (see above).
5. Motion: the lamp's rings breathing over `--duration-slow`, photographs coming up like a lamp being raised (opacity and glow only), with the reduced-motion path already in the tokens.
6. Convert the fonts to WOFF2 and, if headings will carry full IAST, find a way to supply ṅ.

## Data notes for the sample pages

- `screen.html` uses the copy of `content/en/features/madhurapuri-ashram/bhagavata-bhavanam.yaml` and `content/en/chapters.yaml`, transcribed into `tools/build-screen.mjs` (the moodboard has no YAML loader). "Place 2 of 8" and the neighbouring places come from the `order` fields of the eight features in that chapter. The "Midnight" and "Noon" axis labels and the interface strings ("Read the story", "Next place", "A day in the hall") are mine, not content.
- `map.html` draws `land`, `world`, `country-borders`, `india`, `india-states`, `state-borders`, `tn-district-borders` and `india-outline` from `public/geo/` in an azimuthal equidistant projection about central India. Geometry is projected and rounded to a tenth of a pixel for drawing only; India's boundary is not altered. Pins, cluster counts (20, 17 and 5), "57 centres", "8 countries" and "All 6 in Karnataka" are computed from `content/data/centres.json`. Cluster bubbles are nudged apart for display. The sea names are ordinary geography, not book content. The file is 1.2 MB because the paths are inline.
- The board's stat "about 80 cows and calves" is from `gokulam.yaml` (page 10); the timeline events are from the `events` of four features (pages 40, 12, 19 and 21).
