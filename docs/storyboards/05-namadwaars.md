# 05 Namadwaars worldwide

Templates, navigation and the meaning of **[new]** are in `00-journey.md`. The look is `docs/moodboards/sanctum-lamplight/map.png`. This chapter is one template, MapScene, in four guided stops (the spine beats) plus the behaviours any visitor can use at any stop. The same scene, with the same behaviours, opens from the Map plate and from every "See on the map" button.

## The one thing

A Namadwaar is a doorway to the Divine Name, and the kiosk lists fifty-six of them, in eight countries.

(Both numbers are derived from `centres[]`.)

## Layout of the scene

| Element | Box | Holds |
|---|---|---|
| Map canvas | Whole frame, under everything | MapLibre, mounted outside the scaled canvas as in the spike |
| Rail | Slim, 96 px | Seven numerals |
| Left panel | 408 px wide, 48 px right of the rail | Kicker, headline, standfirst, counters, chips, legend; or the directory |
| Layer switch | Top centre of the map | One segment per available layer |
| Camera controls | Top right | "Whole globe", minus, plus; 72 px each |
| Detail card | Right, 468 px wide | The selected item |
| Hint pill | Bottom right, above the foot strip | One line on how to touch |
| Foot strip | As everywhere | Previous, four dots, Next; and "Back to …" when a return record exists |

Swiping does not change beat on the map canvas (the canvas takes drags). Swipes on the left panel do. Next is always available.

## Guided stops (spine beats)

### 5.1 The globe (MapScene, camera: globe)

- **Screen.** The globe, turning slowly. Every centre is a lamp. Fine arcs run from India to each overseas centre (ornament; they claim nothing).
- **Headline.** "Namadwaars" (`chapters[4].title`).
- **Standfirst.** "Doorways to the Divine Name, in India and around the globe." (`chapters[4].standfirst`).
- **Panel.** Counters: `centres.length` with [new] "centres in the book's directory", and the number of distinct `centres[].country` with [new] "countries". Below, the country chips (M2).
- **Moves.** The globe turns once every ninety seconds and eases to a four-second rest each time India faces front. On entry, lamps light in a wave outward from India (1.5 s), then the arcs draw (1 s), then the counters run.
- **Tappable.** Everything in M1 to M7.
- **Hands over.** Next plate: "India".

### 5.2 India (MapScene, camera: India fitted)

- **Screen.** The camera flies in and the globe unrolls into the flat map as India fills the frame. India in lit bronze inside its gold boundary (the Survey of India depiction, rule 7), state lines faint, neighbours labelled. Centres appear as numbered clusters.
- **Headline.** "India" (`centres[].country`), with its derived count as a numeral beside it.
- **Standfirst.** "Namadwaar, meaning 'doorway to the Divine Name', is a centre for Nama Kirtan." (`feature(namadwaar).standfirst`).
- **Panel.** State chips with derived counts from `centres[].state` (today: Tamil Nadu, Karnataka, Kerala).
- **Moves.** Fly-in of 2.8 s: rotate to India, zoom, unroll (the projection changes while India grows from a third of the frame to all of it). Clusters fade in during the last 400 ms. Arcs fade out as the globe flattens.
- **Hands over.** Next plate: the name of the state with the most centres (today "Tamil Nadu"; chosen by count, not typed).

### 5.3 The state with the most centres (MapScene, camera: that state fitted)

- **Screen.** The state fills the frame, its district lines faint; clusters break into smaller clusters and single lamps with name labels.
- **Headline.** The state name (`centres[].state`), with its derived count beside it.
- **Standfirst.** "Prayers from devotees are submitted at the sanctum sanctorum and Mahamantra chanting takes place in these centres." (`feature(namadwaar).body[1]`).
- **Panel.** The directory (M5), filtered to this state.
- **Moves.** Camera move of 1.8 s; labels appear for single lamps once the camera settles.
- **Hands over.** Next plate: [new] "Around the globe".

### 5.4 Around the globe (MapScene, camera: globe, overseas)

- **Screen.** The camera pulls back; the map rolls up into the globe; the arcs redraw. The globe then steps through the overseas countries, resting four seconds on each, that country's lamps bright and labelled.
- **Headline.** [new] "Around the globe".
- **Standfirst.** "Numerous Namadwaars have been established round the globe with Madhuri Sakhi Sametha Sri Premika Varadan as the presiding deity." (`feature(namadwaar).body[0]`).
- **Panel.** Country chips without India, each with its derived count; the chip for the country in view is selected.
- **Moves.** Pull-back of 2.8 s (the reverse of 5.2). Countries are visited by longitude, eastward from India, so the globe turns one way.
- **Hands over.** Next plate: "Next chapter · The Path of Love". Above it: "These centres also organize social and cultural events in their respective localities." (`feature(namadwaar).body[2]`).

## Behaviours (at every stop and whenever the map is open)

### M1 Idle globe

Globe camera, slow turn as in 5.1, lamps breathing out of phase so the globe glitters. Drag turns the globe; it keeps a little momentum and resumes its own turn after three seconds. Pinch zooms. The map stays north-up; two-finger rotation is off. Hint pill: [new] "Drag to turn the globe · touch a light to visit". "Whole globe" returns here from anywhere.

### M2 Country and region choices

- Country chips (two columns, 64 px tall, name and count) from distinct `centres[].country`, ordered by count then name. Tap: fly to that country fitted to its centres with at least 120 px of margin, unrolling if the camera ends closer than the unroll threshold. A country with one centre flies to it and opens its card.
- Inside India, state chips from `centres[].state`. Tap: fit the state and switch the panel to the directory for that state.
- A selected chip shows the kumkum edge. Tapping it again clears it and returns to the level above (state to India, country to globe).
- A breadcrumb at the top of the panel, for example "Globe › India › Tamil Nadu", each part a 64 px target.

### M3 Clustering and fan-out

- Lamps within 72 px of each other merge into a cluster: a gold disc at least 72 px across with the count. Clusters are recomputed as the camera moves.
- Tap a cluster: the camera fits its members (`slow`). Repeat until lamps separate.
- Zoom stops at the level where a town fills the frame. Pins are placed at the locality, not the door, and the map must not suggest otherwise.
- **Fan-out.** If members still overlap at the zoom limit (several centres share a locality or identical coordinates, such as Sri Kalyanasrinivasa Perumal Koil and Malaipattu), a tap opens them as a ring: each member a 64 px lamp on a circle of 120 px radius around the cluster, joined to the centre by a fine line, each with its name. Tapping a member selects it. Tapping elsewhere closes the ring.
- Single lamps are 28 px discs with a 64 px hit area, and carry a name label once fewer than twelve are in view.

### M4 Centre detail card

Tapping a lamp, a fanned member or a directory row selects that centre: the lamp turns white inside a flame ring, the camera eases so the lamp sits clear of the panel and the card, and the card opens on the right.

| Card line | Field |
|---|---|
| Chip "Selected" | string |
| Name | `centre.name` |
| Region | `centre.state`, `centre.country` |
| "Address" and the address | `centre.address`, as printed. When `address` is null (Fiji) the block is omitted; nothing is put in its place |
| "Book page n" | `centre.page` |
| Pin note | For `precision: locality`, [new] "Pin placed at the locality" |
| "Visit this place" plate | Only when `centre.institution` is set; opens that Place page with a return record |
| "All n in <state or country>" | Opens the directory with that filter |
| "Next" | The next centre in directory order within the current filter; the camera follows |
| Close | 72 px; clears the selection; the camera stays |

The content has no photograph, phone number, timing or QR code per centre, so the card has none (R5.3). One QR code, the website link with its printed caption (`connect.links[website]`), sits at the foot of the left panel instead.

### M5 Directory

- Index, layout `list`, in the left panel: rows 72 px tall with `name` and, under it, `state` or `country`. Order: as in `centres[]`, which is the book's printed order.
- Filtered by the current breadcrumb. The header reads the place and its derived count.
- Drag to scroll with momentum; a brass thumb shows position. No letter index is needed: the longest list is one state's.
- Two-way sync. Tapping a row selects the centre (M4). Selecting a lamp scrolls its row into view and marks it. Rows for centres outside the current view still work: the camera flies.
- A plate at the top of the panel toggles between the directory and the counters-and-chips view.

### M6 Layer switch

- A segmented control, single choice: Namadwaars · Institutions · Patasalas · Temple works · Goshalas and clinics. Segments at least 64 px tall. A layer whose data has no coordinates is left out of the control, not greyed.
- **Today only Namadwaars can be drawn** (C2, R5.1). The control is hidden while there is a single layer.
- Switching cross-fades lamps (`base`), swaps the left panel's headline, standfirst and counters to that layer's, and refits the camera to the layer's extent. Selection is cleared.

  | Layer | Source | Pin glyph | Panel text | Card |
  |---|---|---|---|---|
  | Namadwaars | `centres[]` | Lamp | As 5.1 | M4 |
  | Institutions | `features[kind=institution]` | Plinth with flame | `chapters[2].title`, `.standfirst` | Thumbnail, `title`, `place`, `standfirst`, "Visit this place" |
  | Patasalas | `patasalas[]` | Palm-leaf book | `feature(veda-patasalas).title`, `.standfirst` | `name`, `place`, `founded`, students and adhyapaks, "Open" to its Detail sheet (beat 4.3) |
  | Temple works | `renovations[]` | Gopuram | `feature(temple-renovation).sections[1].heading`; derived count and date range | `temple`, `place`, `work`, date as printed, "Book page n". A year scrubber (1998 to 2024) along the bottom lights temples up to the chosen year, shared with beat 4.4 |
  | Goshalas and clinics | New data (R4.1) | Two glyphs, one per kind, to be drawn (R5.9) | `feature(animal-welfare).title`, `feature(health-care).title` | Name, place, the stat where one exists |

- Opening the map from a "See on the map" button preselects that item's layer and item.

### M7 Idle tour

After ten seconds without touch, at any camera position, the map tours itself:

1. Ease to India fitted (rest six seconds).
2. Fly to the state with the most centres and open the card of one centre (rest six seconds). The centre is the next in directory order after the last one toured, so the tour differs each time.
3. Close the card; pull back to the globe.
4. Turn to one overseas country, the next in the eastward order; brighten and label its lamps (rest six seconds).
5. Return to step 1.

The tour never changes layer and never opens the directory. The hint pill reads [new] "Touch anywhere to explore". Any touch stops it at once and leaves the camera where it is; the touch is consumed. The 45 s prompt and the 60 s reset apply as everywhere, so a tour runs for about five stops before the kiosk returns to the attract loop.

### Return

- Arrived by Next or from the rail: Previous goes to 4.8; Next walks 5.1 to 5.4 and on to chapter 6.
- Arrived from the Map plate or a "See on the map" button: the brass plate "Back to <headline>" sits at the left of the foot strip and the Map plate reads "Back". Either restores the recorded beat, branch page, open sheet, selection and track position. Using the rail from here discards the record.
- The return record is one slot. Leaving the map for a Place page ("Visit this place") replaces it with "Back to the map", which restores the map's camera, layer and selection.
- On reset the camera returns to M1, the layer to Namadwaars, the filter to none.

### Without WebGL2, or after a lost context that cannot be recovered

A still image of the India map with lamps (built by the map pipeline) fills the canvas, and the left panel shows the directory with country chips. Selecting a row opens the card. The four guided stops become: counters; India directory; the largest state's directory; overseas directory.

## Media slots

| Slot (declared) | Aspect | Subject | Wanted |
|---|---|---|---|
| `madhuri-sakhi-premika-varadan-moorthis` | 4:5 | The presiding deity of the Namadwaars; small framed image at the head of the left panel at 5.1 and 5.4 | Photograph, never generated |
| `sri-swamiji-terrace-prayer` | 3:2 | Sri Swamiji (p. 73); in the Detail sheet for `namadwaar` | Photograph, never generated |

The map is the picture. No beat here needs a photograph; with both slots as placeholders the left panel omits the small frame.

Proposed, not yet declared:

| Slot | Kind | Aspect | Subject |
|---|---|---|---|
| `namadwaar-interior` | photograph | 3:2 | One Namadwaar's sanctum and hall, for the `namadwaar` Detail sheet |
| `centre-<id>` (56, optional) | photograph | 3:2 | One per centre for the detail card, if the owner wants photographs there |

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| Centres and countries | Counters (in the panel) | `centres.length`; distinct `centres[].country` |
| Country and state chips with counts | Index `grid` (in the panel) | `centres[].country`, `.state` |
| The lit globe and map | MapScene | `centres[].coords`, `.name`, `.precision`, `.verified` |
| Directory | Index `list` | `centres[].name`, `.state`, `.country`, `.address`, `.page` |

## Idle behaviour (10 s)

M7, at every stop.

## Depth

- The centre card (M4) and the directory (M5) are this chapter's detail layer.
- "Read the story" in the left panel opens the Detail sheet for `feature(namadwaar)`: three `body` sentences, two `facts`, two photographs.
- Other layers lead out to Place pages and Detail sheets in chapters 2 to 4, and back.

## Thin content and requests

| Id | Issue |
|---|---|
| R5.1 | Four of the five layers have no coordinates (C2, R3.1, R4.1). Until then the layer switch is hidden and this is the Namadwaar map only |
| R5.2 | Every centre is `coordSource: legacy-approx`, `verified: false`, rounded to 0.1 degree; several coincide. Roadmap 4.3 must finish before this chapter is called done. The fan-out is for true co-location, not for rounding |
| R5.3 | Centres carry name, address and page only. If the card should show a photograph, phone number, timings or a centre's own link, that data is needed |
| R5.4 | Fiji has no address (the printed one is Sydney's). The card shows none. Owner to supply |
| R5.5 | Two rows are both named "Senganoor". They fan out with identical labels; only the address tells them apart, once selected. Settled 2026-11-23: the owner decided they are one centre |
| R5.6 | `centre.institution` is unset on the rows that are also institutions (R3.1). Sri Chaitanya Kuteeram's centre address says Aduthurai where the institution page says Govindapuram (flag) |
| R5.7 | Some printed addresses are flagged as garbled or cut short (Sivakasi, Mannargudi, Seattle's ZIP code). Shown as printed |
| R5.8 | [new] copy: counter labels, "Around the globe", hint lines, "Pin placed at the locality", layer names, chip and breadcrumb strings, "All n in …", "Visit this place", "Back to the map" |
| R5.9 | Pin glyphs for patasalas, temple works, goshalas and clinics are needed from `theme-director` |
