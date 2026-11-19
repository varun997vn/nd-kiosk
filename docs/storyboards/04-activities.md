# 04 Activities

Templates, navigation and the meaning of **[new]** are in `00-journey.md`. The two central infographics are beat 4.3 (seven patasalas) and beat 4.4 (fifty completed works, 1998 to 2024). Beat order follows the book.

## The one thing

Humanity and divinity are inseparable: the same hands that restore ancient temples and teach the Vedas also run free clinics, feed people and shelter cows.

## Beats

### 4.1 Opener (template: Opener)

- **Screen.** The book's own nine-photograph grid (p. 35) on the right two thirds as a 3x3 mosaic; the tagline on the left. This is the one Opener that uses a mosaic rather than a single hero, because the book does.
- **Headline.** "Activities" (`chapters[3].title`).
- **Standfirst.** "Humanity & divinity are inseparable." (`feature(activities-overview).standfirst`, printed on p. 35).
- **Moves.** The nine tiles turn face up one at a time, 150 ms apart, in reading order.
- **Tappable.** Any tile opens the Lightbox on that photograph.
- **Hands over.** Next plate: "Activities at a glance".
- **With placeholders.** Nine niches still read as a grid; the tagline carries the beat.

### 4.2 Activities at a glance (template: Index, layout `grid`)

- **Screen.** Eleven cards. The first three sit inside one bracket labelled "Protection of National Heritage, Art and Culture" (`feature(heritage-art-and-culture).title`). Each card: thumbnail, `title`, and one figure where the data gives one.

  | Card | Goes to | Figure on the card |
  |---|---|---|
  | Veda Patasalas | 4.3 | `patasalas.length` |
  | Renovation and Maintenance of Ancient Temples | 4.4 | `renovations.length` |
  | Deiva Tamizh Isai Vizha | branch | "Since 2007" (`events[0].date`) |
  | Animal Welfare | 4.5 | `stats[0]`: 3 Goshalas |
  | Conservation of Flora and Fauna | branch | none |
  | Educational Support | branch | none |
  | Health Care | 4.6 | "since 1996" (`events[0].date`) |
  | Sanitation and Drinking Water | branch | none |
  | GOD Clean Up Day | 4.7 | `stats[1]`: around 1000 volunteers |
  | Anna Dhaanam | branch | 3 koodams (count of `sections[0].items`) |
  | Curating Model Villages | 4.8 | 2 villages (count of `sections`) |

- **Headline.** [new] "Activities at a glance".
- **Standfirst.** "Protecting heritage, teaching the Vedas, and caring for people, animals and the land." (`chapters[3].standfirst`, `needsReview`).
- **Moves.** Cards rise in order, 80 ms apart.
- **Hands over.** Next plate: "Veda Patasalas".
- **With placeholders.** Titles and figures carry it.
- **Not built.** "Traditional Value-Based Education" is listed on p. 37 but has no page in the book (flag in content); it gets no card.

### 4.3 Seven patasalas (template: Timeline, stage, with Index cards as its lamps)

Central infographic 1.

- **Screen.** A thread runs left to right across the stage. On it stand seven columns in founding order, each 196 px wide. Above the thread: the founding date. Below: the school as a small unit chart. A hero strip at the far right shows the 2023 gathering.
- **Headline.** "Veda Patasalas" (`feature(veda-patasalas).title`), with the derived numeral 7 beside it.
- **Standfirst.** "Patasalas from Madhurapuri to Gurugram preserve Vaidhika Dharma by imparting Vedic knowledge to students." (`.standfirst`).
- **Columns**, from `patasalas[]`, ordered by `founded`; the one without a date stands last, apart, with no date and no tick on the thread:

  | Order | `place.locality` | `founded` as printed | Students | Adhyapaks | `vedas` chips |
  |---|---|---|---|---|---|
  | 1 | Madhurapuri | 12 June 1995 | about 28 (`studentsApprox`) | 4 | Yajur Veda, Sama Veda |
  | 2 | Thirunangur | 26 October 2001 | 38 | 5 | Vaishnava Agama Shastra, Divya Prabandhams, Vedas |
  | 3 | Hyderabad | 8 November 2005 (flagged) | 40 | 3 | Krishna Yajur Veda |
  | 4 | Srirangam | 17 April 2006 | 16 | 3 | Yajur Veda, Rig Veda |
  | 5 | Vedaranyam | 12 May 2013 | not given | 2 | Yajur Veda |
  | 6 | Gurugram | 8 November 2016 | 6 | 2 | Sama Veda |
  | 7 | Senganoor | not given | 6 | 2 | Yajur Veda |

  The table is a reading of the data for the builder; the component reads the fields.
- **Unit chart.** One small seated figure per student, in rows of ten, in cream; one lamp per adhyapak, in brass, above them. The numerals sit beside the chart with the labels [new] "students" and "adhyapaks". Where `students` is absent (Vedaranyam) no figures are drawn and the column shows `notes[3]`: "Two adhyapaks stay in the Patasala and do parayanam". Where `founded` is absent (Senganoor) no date is drawn. No totals are shown: the book prints none (R4.2).
- **Spacing.** Columns are evenly spaced, not on a time scale (2005 and 2006 would collide). The thread carries year ticks only at the columns.
- **End cap.** The gathering photograph with the line from `feature(veda-patasalas).events[6]`: "5 November 2023 · Sri Guruji with adhyapaks and vidyarthis from all our Vedapatashalas, Hyderabad".
- **Moves.** The thread draws from 1995 (1 s). At each column in turn (500 ms apart): the date lights, the adhyapak lamps light, the students fill in one by one (30 ms each) while the numeral counts up.
- **Tappable.** A column (the whole 196 px) opens that patasala's Detail sheet: `name`, `place`, `foundedNote`, every `notes[]` line, `vedas`, its `media` as a strip into the Lightbox, "Book page n", and "See on the map".
- **Link to the map.** "See on the map" on a sheet opens MapScene on layer `patasalas`, all seven lit, camera on the chosen one, its card open, return record set to this beat with the sheet open. A plate at the foot of the beat, [new] "All seven on the map", opens the same layer fitted to India. Both are hidden until every patasala has coordinates (R4.1).
- **Hands over.** Next plate: "Completed Works".
- **With placeholders.** Entirely data-drawn; the end cap falls back to its line of text.

### 4.4 Completed Works, 1998 to 2024 (template: Timeline, stage)

Central infographic 2.

- **Screen.** A year axis from 1998 to 2024 on a draggable track. Above each year, a column of lamps, one per completed work, stacked upward. Top left: two counters. Bottom: a scrubber. Right: the selected work's card.
- **Headline.** "Completed Works" (`feature(temple-renovation).sections[1].heading`, the book's heading on p. 50).
- **Standfirst.** [new], from `sections[1].body[0]` with the derived count: "{count} works at temples, from 06 July 1998 to 21 February 2024." The two dates are the first and last `renovations[].date`, formatted as the book prints them.
- **Track.** 27 years at 80 px each: 2160 px, wider than the stage, so the track drags and flings horizontally. Lamps are 40 px discs on a 64 px vertical pitch inside the 80 px column, so every lamp has a full touch target. The tallest column is six lamps. Years with no rows are empty columns; nothing is said about them.
- **Lamp placement.** One lamp per `renovations[]` row, in the column of the year of `date`, stacked in `row` order. Rows 40 to 42 carry a year only and are stacked first in 2019.
- **Lamp style.** Filled gold where `work` is "Kumbhabhishekam"; brass ring with a flame for any other `work`. A two-item legend, [new] "Kumbhabhishekam" and "Other works", doubles as a filter: tapping one dims the other kind.
- **Counters.** Works completed (0 to `renovations.length`) and the year in view (1998 to 2024).
- **Scrubber.** A brass thumb, 64 px, on a rail the width of the stage, mapped to the track. Dragging it pans the track and sets the "lit up to" year; lamps after that year are unlit wicks.
- **Moves.** On entry: the track starts at 1998 with all lamps unlit. Over eight seconds it pans to 2024 while lamps light in `date` order and both counters run. It then rests showing 2006 to 2024, with everything lit.
- **Tappable.** A lamp selects it (kumkum ring) and fills the card: `temple`, `place`, `work`, the date in the book's form ("06 July 1998"; year alone where only a year is stored), "Book page n", and "See on the map". The card's "Next" and "Previous" step through rows in `row` order, panning the track as needed, so all fifty can be read one by one without aiming at lamps. "Read the story" opens the Detail sheet for `temple-renovation`: the nine kinds of work from `sections[0].items`.
- **Link to the map.** Two entries, both hidden until every row has coordinates (R4.1):
  - "See on the map" on the card opens MapScene on layer `temple works`, camera on that temple, its card open.
  - [new] "All works on the map" at the foot opens the same layer fitted to its lamps, with this beat's scrubber carried across: the map shows the same year scrubber along its bottom edge, and dragging it lights temples on the map up to that year. Returning brings the scrubber position back.
  Return record: this beat, the selected row and the track position.
- **Hands over.** Next plate: "Animal Welfare".
- **With placeholders.** Entirely data-drawn. The only image, `temple-gopuram-silhouette`, is a faint ornament behind the axis.

### 4.5 Animal Welfare (template: Place, with Counters)

- **Screen.** The herd photograph framed left. Right: title, subtitle, standfirst, three counters, one line.
- **Headline.** "Animal Welfare" (`.title`); subtitle "Cow protection (Go Samrakshana)".
- **Standfirst.** "Three Goshalas are dedicated for Cow protection (Go Samrakshana) in rural parts of Tamil Nadu." (`.standfirst`).
- **Counters.** "3 · Goshalas", "82 · cows and calves at Sri Gokulam Goshala, Madhurapuri Ashram", "57 · cows and calves at … Pasumadam, Senganoor" (`stats[0..2]`). Below: "Hundreds of cows have been rescued and supported." (`body[1]`).
- **Moves.** Counters run in turn.
- **Tappable.** Each goshala counter is a link: Gokulam to its page in chapter 2. A plate "Conservation of Flora and Fauna" opens that branch page. "See on the map" opens layer `goshalas and clinics` (R4.1).
- **Hands over.** Next plate: "Health Care".
- **With placeholders.** The counters carry it.

### 4.6 Health Care (template: Place, with Timeline panel and an Index `columns` row)

- **Screen.** Clinic building framed left. Right: title, subtitle, standfirst. Below: three centre cards in a row, then a four-lamp timeline strip.
- **Headline.** "Health Care" (`.title`); subtitle "Fully charitable medical centres in rural areas".
- **Standfirst.** "Fully charitable medical centres serve rural areas at Madhurapuri Ashram, Govindapuram and Senganoor." (`.standfirst`).
- **Centre cards.** Name and place from `facts[0..2]` (label and value), thumbnail from `premika-varadan-clinic-building`, `bodhendral-oushadalayam-building`, `krishnapremi-oushadalaya-building`.
- **Timeline panel.** `events[]`: 1996, 20 April 2013, 23 November 2018, June 2022, each with its `title`.
- **Tappable.** A centre card opens the Detail sheet at that centre's line in `sections[0].items`. A lamp shows its event text. Photograph opens the Lightbox (eight images, camps included).
- **Hands over.** Next plate: "GOD Clean Up Day".
- **With placeholders.** Three named cards and four dated lamps carry it.

### 4.7 GOD Clean Up Day (template: Counters, stage)

- **Screen.** The rally photograph full stage under a scrim. Two very large numerals and a date plate.
- **Headline.** "GOD Clean Up Day" (`.title`).
- **Standfirst.** "GOD Clean Up Day is conducted on the 1st Sunday of every November, to commemorate Sri Sri Swamiji's Birthday." (`.standfirst`).
- **Counters.** "more than 30 · locations" and "around 1000 · selfless volunteers" (`stats[0]`, `stats[1]`; qualifiers as printed). Date plate: "1st Sunday of every November" (`timings[0].hours`).
- **Moves.** Numerals count up, 1.2 s each.
- **Tappable.** Photograph opens the Lightbox (four images). A plate "Sanitation and Drinking Water" opens that branch page (its parent).
- **Hands over.** Next plate: "Curating Model Villages".
- **With placeholders.** Numerals over texture.

### 4.8 Curating Model Villages (template: Index, layout `columns`, two panels)

- **Screen.** Two tall panels, "Senganoor" and "Kalattipet" (`sections[].heading`), each a field of chips, one per item (ten and nine). Landscape photograph as a low band behind.
- **Headline.** "Curating Model Villages" (`.title`).
- **Standfirst.** "Sri Swamiji, in the year 2022, expressed his desire to establish model villages." (`.standfirst`).
- **Moves.** Chips settle into place one by one, 60 ms apart, left panel then right.
- **Tappable.** A chip that names something with its own page links there: "Medical centres" to 4.6, "Animal welfare shelter" to 4.5, "Educational coaching centres" to Educational Support, "Drinking water facilities" and "Well-planned waste management facilities" to Sanitation and Drinking Water. Other chips are read-only and are drawn in cream, not brass.
- **Hands over.** Next plate: "Next chapter · Namadwaars".
- **With placeholders.** Chips carry it.

### Branch pages (from 4.2; "Place n of 5", in `feature.order`)

| Page | Template and panels | Notes |
|---|---|---|
| Deiva Tamizh Isai Vizha | Place; date numeral "Since 2007"; four chips from `sections[0].items` | Hero `isai-vizha-concert`. Fact rows: "Conducted by", "When" |
| Conservation of Flora and Fauna | Place; Index `columns` with three panels: "Agro & Social Forestry" (5 places), "Solar Power Projects" (6), "Rain Water harvesting" (3), each a list of place chips | Hero `jasmine-creeper`. Standfirst over 25 words (C3) |
| Educational Support | Place; six lines from `sections[0].items` as a checklist | Hero `education-sri-swamiji-with-students`; four images in the Lightbox |
| Sanitation and Drinking Water | Place; Index `columns` with four panels, one per `sections[]` | No media declared. Thin on images: it is four lists. Link plate to 4.7 |
| Anna Dhaanam | Place led by its photographs; three name cards from `sections[0].items` | Hero `annadhaanam-serving`; five images. The standfirst is flagged as implied, not printed. Link to the dining hall plan card (2.3) and Chaitanya Kuteeram (3.5) |

After the fifth, Next returns to 4.3.

## Media slots

All declared; all photographs unless stated; 3:2 unless stated.

| Slot | Subject |
|---|---|
| `activities-grid-kalasam`, `-school-visit`, `-goshala`, `-elephant`, `-serving-food`, `-wheelchair`, `-sapling`, `-children`, `-offerings` (1:1 each) | The nine tiles of p. 35, in that order |
| `activities-divider-pillar` | The p. 33 divider; background of 4.2 at low strength |
| `patasalas-gathering-hyderabad-2023` (16:9) | The 5 Nov 2023 gathering; end cap of 4.3 |
| `sandeepani-gurukulam-students`, `sandeepani-gurukulam-library`, `thirunangur-patasala-group`, `thirunangur-patasala-building`, `srirangam-vedashramam-group`, `vedaranyam-vedashramam-building`, `shuddha-premika-vidya-kendra-shrine`, `hyderabad-vedashramam-group`, `gurugram-gurukulam-building`, `sri-swamiji-river-lotus` | Patasala Detail sheets |
| `temple-gopuram-silhouette` | Ornament behind the 4.4 axis; a generic gopuram outline, generated ornament acceptable if it depicts no particular temple |
| `goshala-herd` | 4.5 hero |
| `premika-varadan-clinic-building`, `premika-varadan-clinic-plaque`, `bodhendral-oushadalayam-building`, `krishnapremi-oushadalaya-building`, `medical-camp-hall`, `medical-camp-consultation`, `medical-camp-eye-screening`, `medical-camp-blood-pressure` | 4.6 |
| `clean-up-day-rally` (16:9), `clean-up-day-beach`, `clean-up-day-sweeping`, `clean-up-day-street-sweepers` | 4.7 |
| `model-villages-landscape` (21:9 band) | 4.8 |
| `isai-vizha-concert`, `isai-vizha-vocalist-left`, `isai-vizha-vocalist-right`; `jasmine-creeper`, `ladybird-on-leaf`; `education-*` (4); `annadhaanam-*` (5) | Branch pages |

Proposed, not yet declared:

| Slot | Kind | Aspect | Subject |
|---|---|---|---|
| `veda-parayanam` | audio | n/a | Owner-supplied Veda chanting by patasala students, for 4.3 |
| `clean-up-day-film` | video | 16:9 | Owner-supplied footage of a Clean Up Day; poster `clean-up-day-rally` |
| `sanitation-and-water` | photograph | 3:2 | One image for the Sanitation and Drinking Water page, which has none |

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| Seven patasalas in founding order with unit charts | Timeline + Index | `patasalas[].name`, `.place`, `.founded`, `.foundedNote`, `.students`, `.studentsApprox`, `.adhyapaks`, `.vedas`, `.notes`, `.media`, `.page`; `feature(veda-patasalas).events[6]` |
| Completed Works, 1998 to 2024 | Timeline | `renovations[].row`, `.date`, `.temple`, `.place`, `.work`, `.page`; derived length, first and last date |
| Goshalas | Counters | `feature(animal-welfare).stats[]` |
| Health care since 1996 | Timeline panel | `feature(health-care).events[]`, `.facts[0..2]` |
| Clean Up Day | Counters | `feature(god-clean-up-day).stats[]`, `.timings[0]` |
| Two model villages | Index `columns` | `feature(model-villages).sections[]` |
| Proposed, blocked on R4.4: "Where the work happens", a grid of places against kinds of service (goshala, clinic, annadhaanam koodam, solar, rain water harvesting, drinking water, classrooms), each filled cell a lamp | Index `grid` | Place names in `sections[].items` across `animal-welfare`, `health-care`, `annadhaanam`, `flora-and-fauna`, `sanitation-and-water`, `educational-support` |

## Idle behaviour (10 s)

- 4.1: one tile at a time brightens, three seconds each.
- 4.2: a highlight steps through the cards.
- 4.3: a highlight moves along the thread, column by column, four seconds each; the highlighted column's unit chart refills.
- 4.4: the track drifts slowly from 1998 to 2024 and back (forty seconds each way), and every five seconds one lamp in view brightens and shows its temple name as a small label. No card opens on its own. Any touch stops the drift.
- 4.5 and 4.7: counters replay every fifteen seconds.
- 4.6: timeline lamps brighten in turn.
- 4.8: one chip at a time glows.

## Depth

- Patasala Detail sheets (seven); temple-renovation Detail sheet (the nine kinds of work); the completed-work card with Next and Previous through all fifty rows.
- Detail sheets for every activity; Lightbox wherever there is more than one photograph.
- Map layers `patasalas`, `temple works`, `goshalas and clinics`, each with a return to the exact beat, selection and track position.
- Return: close plate, tap outside, drag down; branch pages offer "Back to Activities at a glance".

## Thin content and requests

| Id | Issue |
|---|---|
| R4.1 | **Blocks both map links.** `renovations[]` (50 rows) and `patasalas[]` (7) have no coordinates; goshalas (3), clinics (3) and annadhaanam koodams (3) exist only as sentences inside `sections`. Needed: coordinates with precision and verified flags for all 57 rows, and a small data file for the nine service places. Several renovation `place` values are spelled two ways (Sirgazhi/Sirkazhi, Senganoor/Senganur, Tanjore/Thanjavur) and some rows may be the same temple twice; geocoding must decide whether they share a pin |
| R4.2 | The book prints no total of students or adhyapaks. The storyboard shows none. If the owner wants totals, they must be approved as a derived figure, noting one approximate value and one missing value |
| R4.3 | Hyderabad's founding date may belong to the trust (flag). Shown as printed. Senganoor has no founding date; Vedaranyam has no student figure |
| R4.4 | The "Where the work happens" grid needs each service place recorded with a normalised place id |
| R4.5 | Row 44 is printed "5,6 March 2022" and stored as 2022-03-05; the card will read "05 March 2022" unless a printed-date field is added |
| R4.6 | Rows 40 to 42 have a year only; rows 8 and 12 and several others carry spelling flags. All shown as printed |
| R4.7 | Sanitation and Drinking Water has no media; Flora and Fauna has two small nature details only; neither can carry a spine beat, so both are branch pages |
| R4.8 | Chapter standfirst is `needsReview`. "Traditional Value-Based Education" has no content |
| R4.9 | Gokulam: 82 here (p. 56), about 80 at beat 2.5 (p. 10) |
| R4.10 | [new] copy: "Activities at a glance"; the 4.4 standfirst template; legend labels; "students", "adhyapaks"; "All seven on the map"; "All works on the map" |
