# Token contract

The names and roles below are fixed. A theme supplies the values. Components, the map style and infographics use only these tokens, so changing theme means changing `src/styles/theme.css` and nothing else.

Tokens are named for their role, never for a pigment (`accent`, not `saffron`). Each theme provides a normal and a high-contrast set.

## Colour

| Token | Role | Rule |
|---|---|---|
| `--color-surface` | Page canvas | |
| `--color-surface-raised` | Cards, panels | |
| `--color-surface-sunk` | Wells, rails, directory columns | Darkest (or, in a dark theme, lightest) surface; contrast is measured against it |
| `--color-surface-tint` | Selected or pressed rows | |
| `--color-line` | Hairline dividers | |
| `--color-line-strong` | Card borders, framing rules | |
| `--color-ink` | Body and headings | At least 7:1 on every surface |
| `--color-ink-muted` | Secondary text | At least 7:1 on every surface |
| `--color-ink-faint` | Decoration only | Never prose |
| `--color-accent` | Fills: pins, progress, ornament | Never carries text |
| `--color-accent-strong` | Primary button fill | `on-accent` on it is at least 7:1 |
| `--color-accent-ink` | Accent-coloured text and icons | At least 7:1 on every surface |
| `--color-on-accent` | Text on `accent-strong` | |
| `--color-highlight` | Selection, active pin, badges | Distinct from accent in hue and lightness |
| `--color-ornament` | Motif line work | Never text |
| `--color-nature` | Secondary accent for the nature and service chapters | |
| `--color-scrim` | Behind text on photographs | Text on it at least 7:1 |

## Map

| Token | Role |
|---|---|
| `--map-space` | Behind the globe |
| `--map-ocean` | Water |
| `--map-land` | Other countries |
| `--map-india` | India |
| `--map-region` | The focused state or district |
| `--map-border` | Country borders |
| `--map-border-minor` | State and district borders |
| `--map-india-outline` | India's boundary and coast |
| `--map-label` / `--map-label-halo` | Label text and its halo |
| `--map-pin` | A centre |
| `--map-pin-active` | The selected centre |
| `--map-pin-glow` | Halo around pins and clusters |
| `--map-arc` | Arcs radiating from India |
| `--map-graticule` | Globe grid, if the theme uses one |

## Type

`--font-display` (headings), `--font-body` (UI and prose), `--font-accent` (optional: pull quotes, the Mahamantra).

Scale, in px at the 1920x1080 canvas: `--text-display-xl` 72+, `--text-display-lg` 56, `--text-headline` 40, `--text-title` 30, `--text-body-lg` 22, `--text-body` 20, `--text-label` 18. A theme may enlarge these but nothing may be smaller than 18.

Fonts are self-hosted under an open licence and must cover Latin with the diacritics used in transliteration.

## Shape, depth, motion

`--radius-sm|md|lg|xl`, `--shadow-1|2|3`, `--ease-standard`, `--ease-emphasis`, `--duration-fast` (about 150 ms), `--duration-base` (about 400 ms), `--duration-slow` (about 900 ms, scene changes and camera moves).

## Layout constants (not themed)

`--space-gutter` 32px, `--space-edge` 48px, `--touch-min` 64px, `--nav-height`, `--topbar-height`.

## Motifs

A theme supplies, as SVG or CSS only: a divider rule, a corner or frame treatment, a small heading mark, a surface texture, a chapter-opening ornament, and a placeholder treatment for empty media slots.
