# Sanctum Lamplight

The design system of the **In the Path of Love** kiosk. Token values live in [`src/styles/theme.css`](../src/styles/theme.css); the names and roles are fixed by [`docs/tokens.md`](tokens.md). This document explains the choices and tells you how to build a chapter with them.

See it running: `npm run dev`, then open `/?spike=theme` (two sheets, and a Contrast button). The moodboard it came from is in `docs/moodboards/sanctum-lamplight/`.

## The idea

**The kiosk is the inner sanctum at the hour of the evening lamp:** maroon darkness taken from the book's own pages, brass and gold lit by oil flame, and every photograph glowing like a shrine.

Four rules follow from that sentence, and most decisions on a screen can be settled by them.

1. **A dark theme with no black in it.** Every surface is a maroon or an umber descended from the book's `#651001` and `#400502`. Nothing is `#000` and nothing is grey, so large areas do not mirror the hall and the screen never looks switched off.
2. **Light is the hierarchy.** The photograph is the brightest thing on a screen, gold is second, cream text is third. Depth is a warm top edge and a pool of light, never a grey drop shadow. A surface nearer the lamp is lighter: `surface-sunk` and `surface-tint` are the *lightest* surfaces, the reverse of a light theme.
3. **Brass means touch.** Anything that can be touched is brass: a filled plate for the one main action, a brass outline for everything else. Anything that is only read is cream. Selection is the kumkum flame colour, and never colour alone.
4. **One ornament per screen.** The motifs come from the sanctum (flame, bowl lamp, standing lamp, plinth, niche, the woven Name). Each has one job. None sits over a photograph, and the Name never runs behind copy.

**The main risk is a dark screen in a daylit hall.** The theme is built against it (maroon rather than black, cream ink at 11:1 or better on the lightest surface, no weight under regular, nothing under 19 px, bright brass on every control), but figures do not settle it. It has to be seen on the real panel at midday. If the panel is glossy and faces a window, raise the surfaces (the four `--color-surface*` values) before touching anything else.

## Colour

| Token | Value | Use |
|---|---|---|
| `surface` | `#2c0d08` | Page canvas |
| `surface-raised` | `#3a140c` | Cards, panels |
| `surface-sunk` | `#472016` | Rails, wells, the top bar |
| `surface-tint` | `#5a2410` | Selected or pressed rows. The lightest surface |
| `line` | `#6b3a26` | Hairlines between rows |
| `line-strong` | `#a87a3c` | Card borders, button outlines, framing rules |
| `ink` | `#fdf0d8` | Body and headings |
| `ink-muted` | `#ecd3ab` | Secondary text, captions |
| `ink-faint` | `#b08e6c` | Decoration and disabled marks. Never prose |
| `accent` | `#e0a63c` | Brass fills: pins, progress, flames. Never carries text |
| `accent-strong` | `#f0b848` | Primary button fill |
| `accent-ink` | `#f7cb73` | Gold text and icons: labels, links, numerals |
| `on-accent` | `#2a0a04` | Text on `accent-strong` and on `highlight` |
| `highlight` | `#ff8e6e` | Selection, the active item, badges |
| `ornament` | `#b88a44` | Motif line work. Never text |
| `nature` | `#a9c77e` | Second accent for the nature and service chapters |
| `scrim` | `rgb(30 7 3 / 0.88)` | Behind text on a photograph |

### Measured contrast

WCAG 2 ratios, measured by `tests/theme.test.ts` from the values in `theme.css` (print them with `THEME_REPORT=1 npx vitest run tests/theme.test.ts --disable-console-intercept`). In a dark theme the worst case for text is the lightest surface, so text tokens are measured on all four. Every rule passes in both sets.

| Token | on `surface` | on `raised` | on `sunk` | on `tint` (worst) | Rule |
|---|---|---|---|---|---|
| `ink` | 15.95 | 14.50 | 12.54 | **11.00** | 7 |
| `ink-muted` | 12.39 | 11.26 | 9.74 | **8.54** | 7 |
| `accent-ink` | 11.77 | 10.69 | 9.25 | **8.11** | 7 |

| Pair | Measured | Rule |
|---|---|---|
| `on-accent` on `accent-strong` | 10.19 | 7 |
| `on-accent` on `highlight` (a filled badge) | 8.17 | 7 |
| `ink` on `scrim` laid over pure white | 12.78 | 7 |
| `accent-ink` on `scrim` laid over pure white | 9.43 | 7 |
| `highlight` on `tint` (large text, icons) | 5.52 | 4.5 |
| `nature` on `tint` (large text, icons) | 6.58 | 4.5 |
| `accent` on `tint` (graphics) | 5.72 | 3 |
| `ink-faint` on `tint` (graphics) | 4.09 | 3 |
| `ornament` on `tint` (graphics) | 3.99 | 3 |
| `line-strong` on `tint` (graphics) | 3.25 | 3 |

What the figures mean in practice:

- `ink`, `ink-muted` and `accent-ink` are the only three colours that may set a sentence. They are safe on any surface.
- `highlight` and `nature` clear 4.5:1 only. Use them for large numerals (24 px and up), icons and fills, not for body text.
- `accent`, `ornament`, `line-strong` and `ink-faint` are for shapes. `accent` as text on `tint` would be 5.7:1 and fails the body rule; that is why `accent-ink` exists.
- `line-strong` is the weakest graphic at 3.25:1 on `tint`. Do not draw a 1 px `line-strong` rule on a `tint` ground and expect it to carry meaning; on `surface` and `raised` it is comfortable.

**One open point.** The contract asks for `highlight` to differ from `accent` in hue *and* lightness. They differ clearly in hue (coral against gold) but not in lightness: L* 70.7 against 71.9. So selection must never be colour alone: a selected thing also changes fill, gains a ring or a rule, or changes weight (see the pressed button, the selected row with its brass bar, the map's white-cored active pin). This is recorded for the owner; the fix, if wanted, is a deeper kumkum for `highlight`.

## Type

| Role | Family | Why |
|---|---|---|
| `--font-display`, `--font-accent` | **Fraunces**, instanced at SOFT 100 and WONK 0, weight and optical-size axes kept (`"Fraunces Soft"`) | An old-style serif with softened terminals: the warmth of the book's headings without stiffness. The optical-size axis gives large titles finer detail and small titles sturdier strokes automatically. |
| `--font-body` | **Mukta** (Ek Type), 400, 500, 600 | A humanist sans drawn in India alongside its Devanagari, open and wide at reading sizes, with sturdy strokes that hold on a dark ground. |

Both are SIL OFL 1.1, self-hosted as WOFF2 in `src/assets/fonts/` with their licence texts (79 KB and three files of about 32 KB). No font request leaves the machine.

| Token | Size / line | Family and weight | Use |
|---|---|---|---|
| `text-display-xl` | 84 / 88 | display 560 | Attract screen, a chapter's opening title |
| `text-display-lg` | 60 / 66 | display 560 | Chapter and page titles |
| `text-headline` | 42 / 50 | display 560 | Panel and feature titles |
| `text-title` | 31 / 40 | display 520 to 560 | Card titles, subtitles, section heads |
| `text-body-lg` | 25 / 37 | body 400 | Standfirsts, the one lead sentence |
| `text-body` | 22 / 33 | body 400, 600 for emphasis | Everything else that is read |
| `text-label` | 19 / 26, `0.13em`, uppercase, body 600 | Kickers, fact labels, captions (captions in sentence case, untracked) |

The scale is larger than the contract's minimum at every step, because cream on maroon at one to two metres wants size more than a light theme does. **19 px is the floor.** If a layout needs smaller text, the layout is wrong.

- Headings (`h1` to `h4`) get the display face at weight 560 and balanced wrapping from the base styles.
- Never use a weight under 400. Thin cream strokes are the first thing glare removes. Mukta ships only 400, 500 and 600, and synthesis is off, so asking for 700 gives 600.
- Gold (`accent-ink`) is for labels, numerals and subtitles. Paragraphs are `ink`; secondary paragraphs `ink-muted`.
- Numerals in a stat use the display face with `font-feature-settings: "lnum", "tnum"`.
- The Mahamantra is set in the accent face, in capitals, tracked about `0.12em`, one line of the mantra per line, never broken inside a line. Take the wording from content (`MAHAMANTRA_LINES` in `src/components/motifs`), never retype it.

### Transliteration coverage

Checked against the font files, not assumed.

| | Covered | Not covered |
|---|---|---|
| Fraunces (display) | ā ī ū ṛ ḷ ṇ ś ṣ ṭ ḍ ḥ ṃ ñ, and Tamil ḻ ṉ ṟ, in both cases | **ṅ** (U+1E45), **ṁ** (U+1E41), **ṝ** (U+1E5D) |
| Mukta (body) | all of the above, and ṅ and ṝ | **ṁ** (U+1E41) |

Neither file has combining marks, so a missing letter cannot be composed: it falls back to Georgia or Segoe UI for that one glyph, and it shows (the specimen sets them in the flame colour so you can see it). Rules for content: write **ṃ**, never ṁ; avoid **ṅ** and **ṝ** in anything set as a heading (words such as *saṅkīrtana*), or spell the heading without diacritics as the book does. The book and the current content files use no diacritics at all, so nothing is affected today.

## Shape and depth

Radii are small, like cut stone and beaten metal: `radius-sm` 4, `radius-md` 8 (buttons, cards, panels), `radius-lg` 14, `radius-xl` 28. Only icon buttons and pills are fully round.

Depth is light. Each level adds a warm top edge (the lamp catching the lip of the object), a short dark contact shadow and, from level 2, a widening pool of lamp light.

| Token | Use |
|---|---|
| `shadow-1` | Rows, chips, secondary buttons |
| `shadow-2` | Cards, panels, the primary button |
| `shadow-3` | The one hero object: the framed photograph |

There is no `backdrop-filter` anywhere: it is muddy on maroon and costly on kiosk hardware. A panel separates from the canvas by being lighter and by its brass top edge (`border-line border-t-line-strong`).

## Components

Class recipes are in [`src/theme/recipes.ts`](../src/theme/recipes.ts) so a chapter composes one definition.

| Recipe | What it is | Rule |
|---|---|---|
| `buttonPrimary` | A brass plate with an inner keyline, 72 px tall | One per screen: the way forward (in the story shell, the Next plate) |
| `buttonSecondary` | Brass outline on maroon wood. `aria-pressed` shows it lit | Every other action |
| `buttonIcon` | 72 px round outline | Previous and next, zoom, closing a card. Always has an `aria-label` |
| `card` | Photograph, a 2 px brass rule (`border-b-2 border-accent` on the media), then a title plate | The title sits *below* the picture, never on it. Its body takes `p-card` or `p-tile`; a touched card adds `cardPress` |
| `panel` | Facts, timings, a detail drawer | Lit from above: only the top edge is brass. Padded with `p-card` (`p-tile` for a list) |
| `tile` | A touched container that is not a picture card: a door, a code, a linked figure | The brass outline of a secondary button at the size of a container |
| `row` + `rowRule` | A touched line of a list, 72 px at least, on a hairline | Title in `text-body` semibold, second line in `caption`, a 28 px chevron |
| `thumb` | The frame of a small photograph (198 x 132) that opens the Lightbox | One frame for every thumbnail |
| `enlargeMark` | The 44 px sign that a picture or a code enlarges | Read, not touched: the figure it belongs to is the button |
| `selectedBar` | The 5 px brass bar of the selected row, tile or chip | Selection is never colour alone |
| `caption` | Label size, sentence case, `ink-muted` | Captions and second lines |
| `numeral.stage`, `.large`, `.panel` | A figure at 160, 84 or 60 px | Three sizes and no others |
| `label` | Tracked gold capitals | Above a title or a fact, never a sentence |
| `sourcePill` | Quiet outlined pill | Page references and counts. It is not a control and must not look like one: no fill, no brass |

A selected row is `bg-surface-tint` plus a 5 px brass bar on its leading edge; a selected lamp or disc wears a 3 px `highlight` ring, 3 px off. A pressed button, tile or chip takes `border-accent` and `bg-surface-tint`. A filled badge is `bg-highlight text-on-accent`. Every control clears 64 px in both axes with the `touch-target` utility; the recipes already do. Every plate and icon button is 72 px tall, in the top bar and on the map as on the stage; a chip is 64 px.

The shared pieces built from the recipes are in [`src/story/ui.tsx`](../src/story/ui.tsx): `Plate`, `ChipButton` (with an optional count), `Chip`, `Kicker`, `BeatHeader`, `Hero`, `EnlargeMark`, `Bullet`, `FactRow`, `Scroller`. A page uses these and does not rebuild them.

## Layout standard

Every content page has the same frame, so a title, a photograph and a panel are found in the same place and at the same size whatever the page says. A template has no margins or sizes of its own: it puts a header in the band and slots on the grid, through [`src/story/layout.tsx`](../src/story/layout.tsx). The values are tokens (`--spacing-*` in `theme.css`), each with a utility.

| Part | Value | Token and utility |
|---|---|---|
| Stage | 1572 x 900, beside the rail and above the foot strip | `--spacing-rail` 348, `--spacing-topbar` 84, `--spacing-nav` 96 |
| Inset | 48 left and right, 32 top, 16 bottom. Content is 1476 x 852 and starts at x = 396 | `px-edge`, `pt-stage-top`, `pb-stage-bottom` |
| Header band | 100 px: the kicker line, 8 px, one title line. The title stands on the band's foot, so it is at the same height with or without a kicker | `h-band` |
| Standfirst | With one, 82 px more: 8 px and two lines at most, 820 px wide at most | `h-lede`, `max-w-measure` |
| Body | The rest, 24 px under the band: 12 columns of 101 px by 6 rows, 24 px gaps. 728 px tall, or 646 under a standfirst | `gap-gutter` |
| Slot | A column span (2, 3, 4, 5, 6, 7, 8, 9 or 12) by a row span (a third, a half, two thirds, the whole) | `<Slot span rows>` |
| Panel padding | 24 px; 16 px for a compact tile or a list | `p-card`, `p-tile` |
| Controls | Plates and icon buttons 72 px; rows 72 px at least; a row that is a door 112 px | `min-h-control`, `h-control`, `min-h-row`, `min-h-door` |

Rules:

- **A container's size never follows its content.** Content starts at the top of its slot and a short one leaves quiet space. If content does not fit a slot, it takes the next step or moves to the Detail sheet; it does not get a size of its own and the type does not shrink.
- **The title is in the band.** `BeatHeader` is the only heading of a content page: `text-display-lg`, or `text-headline` above 44 characters. Nothing else on the page is set in those sizes above it.
- **Picture cards** stand four, five or six to a row, with one title plate height (`h-plate`, 152 px).
- **A Place page has three arrangements and no others**, chosen from what its panels need, never set by hand. Each panel declares the rows it needs in a six-column stack (a date or a single figure two, Timings and a long Festivals list three) and whether it can stand under the photograph.
  - *Large*: the photograph in the left six columns (five for an upright one) for the height of the body; the text and the panels stacked beside it. Used when everything fits beside the photograph.
  - *Two thirds*: the photograph in the left six columns for four rows; one or two short panels in the two rows under it, the rest beside it. Used when that makes everything fit.
  - *Compact*: the photograph in the top left four columns, the text beside it, the panels in one row of half the body beneath, their spans adding to twelve. Only for pages whose panels need the whole width or more rows than the other two give (3.5, 4.6, Flora and Fauna today).
  The photograph is always whole, never cropped to fill. The text takes the rows it needs and what is left goes to the last panel of the stack.
- **Poster screens are outside the grid** and share their own few values: the chapter Openers, the Statement screens and the attract loop keep their centred compositions, with the same 48 px inset, one chapter numeral (`numeral.stage`), one rule width and one standfirst width.
- **Overlays** have one close control each: a labelled Close plate at the foot, on the left, where Previous stands on a page. That holds for the Detail sheet, the Lightbox, an enlarged code, and the cards of the map. A sheet that runs on fades at its foot and offers More beside Close.
- **A branch page is counted among the pages Next walks** ("Place 2 of 8"), one dot a page, with no number passed over; its way back names every card of the index ("All 10 places").
- **Drawn things keep their own geometry**: the year band and unit charts of the timelines, the ashram plan, the festival thread, the map picture. Their sizes are the drawing's, and they are the only files exempt from the source check.

Two checks hold the standard. `tests/ui-standard.test.ts` reads the source: it fails when a page writes a pixel size, a margin or a type size by hand, when a content template does not stand on `<Stage>` and `<BeatHeader>`, and when the numbers `layout.tsx` computes with part from the tokens. `scripts/audit.mjs` measures every beat in a browser: the inset, the position and height of the header band, the padding and radius of every panel, card and tile, that nothing overruns its container, and the height of every plate, icon button and row.

## Motifs

All in [`src/components/motifs/`](../src/components/motifs/), SVG and CSS only, coloured from tokens, `aria-hidden`. In high contrast the glows and the texture switch off by themselves.

| Motif | Component | Use it for | Do not |
|---|---|---|---|
| Heading mark: one flame | `<FlameMark size={22} />` | Before a kicker, a section head, the book's name; the lit bead on a timeline | Scatter it. One per heading |
| Divider: the bowl lamp (agal vilakku) | `<LampRule />`, `<LampRule align="start" />` | Under a chapter or page title; between two major sections | Use more than two on a screen, or use it between list rows (that is `border-line`) |
| Frame: the stepped plinth | `<PlinthFrame size={54}>…</PlinthFrame>` | The one framed object of a screen: the hero photograph, a QR tile, a pull quote | Frame two things side by side. It needs 0.4 x `size` of clear space on every side |
| Chapter opening: the standing lamp (kuthuvilakku) | `<StandingLamp height={372} />` | Once, at the opening of a chapter, beside the title | Shrink it under about 140 px (use the flame), or place it behind text |
| Texture: the woven Mahamantra | `<MantraWeave fade="to-top" />` | The empty foot of a rail, the margin of a chapter opening, a pool behind the standing lamp | **Run it behind copy.** `fade` is required for that reason: every use says where the weave dies away. Keep `strength` at or under 0.1 |
| Empty media slot: the unlit niche | drawn by `<Media>` for an unfilled slot (`<Niche />`) | Nothing else. It means "a photograph belongs here" | Use it as decoration |

Two CSS utilities complete the set (`src/styles/motifs.css`): `sanctum`, the canvas of a screen with its pool of lamp light (move the pool with `--lamp-x` and `--lamp-y` so it sits behind the photograph, not behind the paragraph), and `shrine`, the photograph treatment below.

Ornament is `ornament` or `accent`, never `ink`, never carries information, and never sits over a photograph. The frame is drawn entirely outside the box it frames for that reason.

## Photography on a dark ground

A photograph is the brightest object on the screen and is treated as a lit shrine.

1. **Frame it.** Wrap the `<Media>` in `shrine`: a brass rule, an 11 px mat of maroon, a hairline of brass at the picture's own edge, and lamp light spilling out behind. For the hero of a screen add `<PlinthFrame>` around the `shrine`. In a card the picture is unframed and closed by a 2 px brass rule underneath.
2. **Captions go below.** A caption line under the picture (`text-label`, sentence case, `ink-muted`) with a `sourcePill` for the page. This reads better at distance than text on the picture.
3. **Where text must lie on a picture** (the attract screen, a full-bleed chapter opening) put it on `scrim-foot`, at the foot of the image, in `ink` or `accent-ink`. The scrim is 88% opaque: text on it holds 12.8:1 even over a white part of the picture. Never lay a scrim, a caption or any ornament across a face or a deity. If the only free area of a picture is a face, the caption goes below the picture.
4. **Blown-out highlights.** A white window or sky is harsh against maroon, and many of the book's photographs have them.
   - First choice: fix the derivative, so the picture is right everywhere it appears. Trim the highlights of that one image by about a third of a stop when it is built. The derivative builder in `scripts/assets/` has no per-image exposure setting yet; the curation file is the right home for one.
   - If the white is at the edges of an interior or a landscape, add `shrine-soften`: it draws the outer edge of the picture towards maroon and leaves the middle 60% untouched. Do not use it on a portrait or a deity.
   - Never let a white area touch the screen edge or sit directly beside body text; keep the mat and at least `--space-gutter` between them.
   - Choose the focal crop (`focal` in the curation file) to keep burnt-out areas out of small card crops.
5. **Cool or grey pictures** (an overcast exterior, a scanned black and white print) look cold on maroon. Always give them the full `shrine` frame; the brass rule and the mat do the reconciling. Do not tint photographs.
6. **Selection** of a picture card is a 3 px `highlight` outline plus `shadow-3`. Not a glow alone.
7. **Unfilled slots** show the unlit niche and the slot's subject. Lay the screen out with them; they hold the same box as the photograph will.

## Motion

One easing family, the slow settle of a flame, and three durations. All are tokens; nothing else may be used.

| Token | Value | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(0.3, 0, 0.15, 1)` | Everything by default |
| `--ease-emphasis` | `cubic-bezier(0.2, 0, 0, 1)` | An arrival that should be noticed: a panel opening, a photograph coming up |
| `--duration-fast` | 160 ms | Press, toggle, selection |
| `--duration-base` | 420 ms | Panels, cards, a photograph coming up |
| `--duration-slow` | 950 ms | Scene changes and camera moves on the map |

In Tailwind: `duration-fast`, `duration-base`, `duration-slow` with `ease-standard` or `ease-emphasis`. In framer-motion read the tokens rather than writing numbers.

The language:

- **Things are lit, they do not fly.** Content arrives by opacity (the `lamp-raise` utility), with at most 12 px of travel. No slides across the screen, no bounce, no overshoot, no rotation.
- **Press** is `scale(0.98)` over `duration-fast`, and the control lights (`surface-tint`, brass border).
- **Scene change** is a cross-fade over `duration-slow`. The outgoing scene dims before the incoming one is lit.
- **The only ambient motion** is the breathing of the standing lamp's rings (opacity, about 5.7 s a cycle) and the map's own idle turn. Nothing else loops. No flicker effect on flames.
- **Stagger** a list by 40 ms an item, capped at 240 ms in total.

**Reduced motion.** Under `prefers-reduced-motion` the three duration tokens collapse to 1 ms, so anything timed from tokens stops moving on its own; the base styles also force every animation to a single near-instant pass and remove the lamp's breathing outright (a loop with a collapsed duration would strobe). Camera moves on the map must check the media query and jump instead of flying.

## The map

The globe is a dark jewel with points of light. `src/map/tokens.ts` reads the `--map-*` roles, so the map restyles with the theme and with high contrast.

| Role | Value | Reads as |
|---|---|---|
| `map-space` | `#1d0704` | Behind the globe: darker than any surface |
| `map-ocean` | `#2b0c09` | Maroon sea, the canvas colour |
| `map-land` | `#573323` | Other countries: umber |
| `map-india` | `#7c4b20` | India: lit bronze |
| `map-region` | `#96602a` | The focused state or district |
| `map-border` | `#93694c` | Country borders |
| `map-border-minor` | `#c69a5c` | State and district borders |
| `map-india-outline` | `#f3c76c` | India's boundary and coast: glowing gold |
| `map-label` / `map-label-halo` | `#fdf0d8` / `#260904` | Labels: 16.6:1 on the halo, at least 4.65:1 on any fill without it |
| `map-pin` | `#ffd98a` | A centre: a lamp. 3.9:1 on the region fill, 13.4:1 on the sea |
| `map-pin-active` | `#fff6e0` | The selected centre: a white-hot core inside a `highlight` ring |
| `map-pin-glow` | `rgb(255 196 92 / 0.55)` | Halo round pins and clusters |
| `map-arc` | `#f0b848` | Arcs radiating from India |
| `map-graticule` | `#4a1d14` | Globe grid, barely there |

- India's shape is carried by its gold outline (11.4:1 on the sea), not by its fill: land against sea is only 1.6:1 and India against other land 1.5:1, on purpose, so the points of light are what the eye finds.
- Labels are 19 px or larger, always with the halo. Country names in tracked capitals in the body face; sea names in the display face, widely tracked.
- A pin is at least a 64 px touch target whatever its drawn size. The selected pin is distinguished by its ring and its core, not only by colour.
- Panels over the map are ordinary `panel`s with `shadow-3`; keep them off India.
- Still to do in the map style (not in the theme): a grain or relief on India so the bronze is not a flat fill, and thinner arcs where they cross India.

## High contrast

The Contrast control sets `data-contrast="high"` on `<html>` and the token values change in place (`:root[data-contrast="high"]` in `theme.css`). No component branches on it. It resets when the idle timeout returns the kiosk to the attract screen.

It stays dark: a sudden white screen in a lamp-lit hall would be glare, not help.

- Surfaces drop towards black-maroon; `ink` becomes pure white (16.1:1 on the lightest surface, 19.8:1 on the canvas); `ink-muted` 13.9:1; `accent-ink` 12.2:1; `on-accent` on `accent-strong` 14.4:1.
- Hairlines become bright brass: `line` `#c9a468`, `line-strong` `#ffe2a6` (12.8:1 on `tint`).
- `--shadow-1|2|3` become solid 2 to 3 px outlines, so every card and control has a hard edge.
- `--glow-opacity` and `--texture-opacity` go to 0: the lamp pool, the glow behind photographs, the weave and the placeholder hatching all disappear. Motif line work stays, in brighter gold.
- The scrim goes to 95%.
- For anything tokens cannot express (a thicker border, a hidden flourish) use the `hc:` variant: `class="border hc:border-2"`.

When you build a screen, toggle Contrast once and check that nothing relied on a glow to be seen.

## Do and do not

Do:

- Use tokens for every colour, shadow, radius, duration and easing. `bg-surface-raised`, `text-ink-muted`, `border-line-strong`, `shadow-2`, `duration-base ease-standard`.
- Give each screen one brightest thing (a photograph), one brass plate (the way forward) and one ornament.
- Put text on `surface`, `raised`, `sunk` or `tint`, or on the scrim. Nowhere else.
- Set paragraphs in `ink` at `text-body` or larger, at most about 60 characters a line.
- Show selection with a change of fill or a rule as well as colour.
- Read `<Media id>` for every image and lay out with placeholders first.

Do not:

- Use `#000`, a grey, or a pure white outside high contrast.
- Set text in `accent`, `ornament`, `ink-faint`, `highlight` (below 24 px) or `nature` (below 24 px).
- Put brass on anything that cannot be touched, or leave a touchable thing without it.
- Run the weave, a glow or any ornament behind a paragraph or over a photograph, or lay anything across a face or a deity.
- Use a weight under 400, a size under 19 px, an italic for a whole paragraph, or centred body text longer than two lines.
- Retype, abbreviate or break a line of the Mahamantra.
- Animate position across the screen, loop anything but the lamp's rings, or write a duration or a cubic-bezier in a component.
- Add a second framed object, a second primary button or a second standing lamp to a screen.

## Checking your work

| Check | Command |
|---|---|
| Token contrast, both sets | `npx vitest run tests/theme.test.ts` (part of `npm test`) |
| The theme on screen | `/?spike=theme`, `/?spike=theme&sheet=components`, add `&contrast=high` |
| Screenshots of the specimen, the map and the first two screens | `node scripts/theme-shots.mjs` (needs `npm run preview -- --port 4174`) |
| Every screen of the journey | `node scripts/shots.mjs http://localhost:4174/ shots` (add `CONTRAST=high` for the high-contrast set) |
| Contrast, touch targets and type size in a real browser | `node scripts/audit.mjs http://localhost:4174/` |
