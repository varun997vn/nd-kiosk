# 02 Madhurapuri Ashram

Templates, navigation and the meaning of **[new]** are in `00-journey.md`. The Place page for Bhagavata Bhavanam is the layout in `docs/moodboards/sanctum-lamplight/screen.png`.

## The one thing

In a village outside Chennai there is an ashram where the Mahamantra is chanted from 6 am to 6 pm every day.

## Beats

### 2.1 Opener (template: Opener)

- **Screen.** The ashram view fills the stage.
- **Headline.** "Madhurapuri Ashram" (`chapters[1].title`). Kicker above it: "An Abode of Bliss..." (`feature(madhurapuri-ashram).subtitle`).
- **Standfirst.** "An abode of bliss at Maharanyam, on the outskirts of Chennai." (`chapters[1].standfirst`).
- **Moves.** Hero brightens (`slow`); lamp motif lights.
- **Tappable.** Hero opens the Lightbox (three ashram images). "See on the map" when the feature has coordinates (C2).
- **Hands over.** Next plate: "Close to Sri Rama and Sri Krishna".
- **With placeholders.** Headline, kicker and standfirst over texture.

### 2.2 The land (template: Index, layout `columns`, three panels)

- **Screen.** Three tall panels side by side, each with a short key phrase in large type, its heading and one sentence.
- **Headline.** [new] "Close to Sri Rama and Sri Krishna".
- **Standfirst.** "Madhurapuri has a significant and close relation with the two avatars of Bhagavan - Sri Rama and Sri Krishna." (`feature(madhurapuri-ashram).body[1]`).
- **Panels.**

  | Key phrase | Heading | Sentence |
  |---|---|---|
  | "Three days" (`facts`, "Sri Rama's stay in the village, by legend") | "Sri Rama in Maharanyam" (`sections[0].heading`) | `sections[0].body[0]` |
  | "'Dwaravati'" (`facts`, "Name of the region in the stone inscriptions") | "The land called 'Dwaravati'" (`sections[1].heading`) | `sections[1].body[1]`: "The citizens of Dwaraka, from Sri Krishna's time, were settled in this village by Sage Agastya." |
  | "Rishis" (first word of the heading) | "Rishis beneath the ashram" (`sections[2].heading`) | `sections[2].body[0]` |

- **Moves.** Panels rise one after another, 300 ms apart.
- **Tappable.** Each panel opens the Detail sheet at that section, where the full text sits (including the Manimangalam inscription sentence and the Sriperumpudur fact).
- **Hands over.** Next plate: "Inside the Ashram".
- **With placeholders.** No photograph is used. Background is texture only.

### 2.3 Inside the Ashram (template: Index, layout `plan`)

- **Screen.** A drawn plan of the ashram across the left two thirds of the stage, lamp-lit line work on maroon, with seven hotspots inside the boundary and two neighbours outside it. The right third is the plan card for the selected place.
- **Headline.** "Inside the Ashram" (`feature(madhurapuri-ashram).sections[3].heading`).
- **Standfirst.** "The essence of Madhurapuri Ashram is Bhagavata Dharma, Bhagavan Sri Krishna and Nama Kirtan." (`.body[2]`).
- **Hotspots.** One per feature with `parent: madhurapuri-ashram`, each a 96 px lamp with its `title`:

  | Hotspot | Tap result |
  |---|---|
  | Nama Peetam | Goes to beat 2.5 |
  | Gokulam | Branch Place page |
  | Bhagavata Bhavanam | Goes to beat 2.4 |
  | Madhuvanam | Branch Place page |
  | Kunja Bhavanam | Plan card only (thin) |
  | Sant Ekanatha Swami Dining Hall | Plan card only (thin), with a link to Anna Dhaanam (chapter 4) |
  | Sri Sandeepani Gurukulam | Plan card only (thin), with a link to the patasalas at beat 4.3 |
  | Outside the boundary: Sri Kalyanasrinivasa Perumal Temple | Its Place page in chapter 3 |
  | Outside the boundary: Kanyakumari Sri Jaya Hanuman | Beat 3.4 |

- **Plan card.** Selecting a hotspot fills the card: thumbnail (`media[0]` or the placeholder niche), `title`, `subtitle`, `standfirst`, and a brass plate [new] "Step inside" when there is a page to go to. A second tap on the hotspot, or the plate, goes there.
- **What the plan may claim.** Content gives only four positions: Nama Peetam is "at the entrance to the Ashram"; Gokulam is "diagonally opposite the Nama Peetam"; the temple is "adjacent to Madhurapuri Ashram"; Sri Jaya Hanuman is "adjacent to Sri Kalyana Srinivasa Perumal Temple". The plan honours those four. Every other position is schematic, and the plan carries the caption [new] "A sketch, not to scale" until the owner supplies a layout (R2.1).
- **How it is drawn.** As SVG in code from the motif library, with positions read from a small data file. It is not a generated image: rule 3 forbids generated imagery of a real place. An owner-supplied drawing may later fill `ashram-plan-drawing` behind the hotspots.
- **Moves.** On entry the boundary draws itself (1.2 s), then hotspots light from the entrance inward, 200 ms apart, Nama Peetam first.
- **Hands over.** Next plate: "Bhagavata Bhavanam".
- **With placeholders.** The plan is code and the cards are text; the beat is complete with no photographs.

### 2.4 Bhagavata Bhavanam (template: Place, with DayDial and FestivalGarland panels)

- **Screen.** As in the moodboard screen: framed hall photograph left; right, kicker, title, subtitle, standfirst, two fact rows; below, "A day in the hall" (DayDial) and "Ashram festivals" (FestivalGarland).
- **Headline.** "Bhagavata Bhavanam" (`feature(bhagavata-bhavanam).title`); subtitle "The ashram satsang hall".
- **Standfirst.** "A hall of incessant Mahamantra kirtan, where devotees have chanted from 6 am to 6 pm every day since 8 November 2006." (`.standfirst`).
- **Fact rows.** "Presiding deities" and "At the centre of the hall" (`facts[0]`, `facts[1]`).
- **DayDial.** Bars for "Mahamantra kirtan · 6 am to 6 pm, every day" and "Darshan on Ekadasi · 8 am to 10 am"; "Darshan on festival days · As per schedule" as a dotted text row. Beside it the date numeral "2006" over "8 November", under [new] "Chanted every day since" (`events[0]`).
- **FestivalGarland.** The nine `festivals`, in printed order, "Brahmotsavam" carrying its detail "Janmashtami".
- **Moves.** After the page settles: the kirtan bar grows from 6 am to 6 pm over 1.5 s; the year counts up to 2006; the garland beads light in order, 120 ms apart.
- **Tappable.** Photograph opens the Lightbox. A bar or a bead shows its "Book page 12" chip. "Read the story" opens the Detail sheet (`body`, three paragraphs).
- **Hands over.** Next plate: "Nama Peetam".
- **With placeholders.** The dial, the date and the garland carry it.

### 2.5 Nama Peetam (template: Place, with a picture panel)

> Owner, 2026-11-24: Gokulam does not belong on this page; it read as a random mention filling the space. The lower right holds pictures of the Nama Peetam instead, with the niche where a photograph is still owed. Gokulam is reached from the plan (2.3) and from Animal Welfare (4.5).
- **Screen.** The Nama Peetam photograph framed left, tall. Right: title, standfirst. Below right, the second photograph (`madhurapuri-ashram-nama-peetam-view`) and one placeholder slot (`nama-peetam-second-view`).
- **Headline.** "Nama Peetam" (`feature(nama-peetam).title`).
- **Standfirst.** "The 'Nama Peetam', consecrated above crores of Nama written by devotees, greets every visitor at the entrance to the Ashram." (`.standfirst`).
- **Tappable.** Each photograph opens the Lightbox. The placeholder is read, not touched.
- **Hands over.** Next plate: "Next chapter · Institutions". Above it one line [new], cut from `feature(sri-kalyanasrinivasa-perumal-temple).body[0]`: "Adjacent to Madhurapuri Ashram: Sri Kalyanasrinivasa Perumal Temple."
- **With placeholders.** Standfirst and the two photographs carry it.

### Branch pages (reached from 2.3; "Place n of 2")

| Page | Template | Content |
|---|---|---|
| Madhuvanam | Place, no panel | Title "Madhuvanam", subtitle "Sri Swamiji's Kutir", standfirst (`.standfirst`), hero `madhuvanam-kutir-sri-swamiji`. One image, one line. Thin: one fact |
| Gokulam | Place, Counters panel | Title "Gokulam", subtitle "The ashram goshala", standfirst, the "about 80" counter, hero `gokulam-goshala-cows`. A link plate "Animal Welfare" to beat 4.5 |

After Gokulam, Next returns to 2.4.

Kunja Bhavanam, Sant Ekanatha Swami Dining Hall and Sri Sandeepani Gurukulam have one fact each and no media. They do not get pages; their plan cards show `title` and `standfirst`.

## Media slots

| Slot (declared) | Aspect | Subject | Wanted |
|---|---|---|---|
| `madhurapuri-ashram-nama-peetam-view` | 16:9 | The ashram, wide view; Opener hero | Photograph |
| `premika-varadan-deities` | 4:5 | Madhuri Sakhi Sametha Sri Premika Varadan | Photograph |
| `sri-swamiji-pooja-jhoola` | 3:2 | Sri Swamiji offering flowers before the jhoola (p. 5) | Photograph |
| `bhagavata-bhavanam-hall` | 3:2 | The satsang hall towards the durbar (p. 12); already draft | Photograph |
| `nama-peetam` | 4:5 | The Nama Peetam (p. 10) | Photograph |
| `gokulam-goshala-cows` | 3:2 | Cows in Gokulam (p. 10) | Photograph |
| `madhuvanam-kutir-sri-swamiji` | 3:2 | Madhuvanam, the kutir | Photograph |

None generated: all are real places, a real person or deities.

Proposed, not yet declared:

| Slot | Kind | Aspect | Subject |
|---|---|---|---|
| `ashram-plan-drawing` | illustration, owner-supplied or hand-drawn (not generated) | 16:10 | A plan of the ashram to sit behind the hotspots |
| `bhagavata-bhavanam-kirtan` | video | 16:9 | Owner-supplied footage of kirtan in the hall; poster `bhagavata-bhavanam-hall` |
| `kunja-bhavanam`, `sant-ekanatha-swami-dining-hall`, `sri-sandeepani-gurukulam-building` | photograph | 3:2 | One each, so the three thin plan cards have a thumbnail |

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| Tappable ashram plan | Index `plan` | `features[parent=madhurapuri-ashram].title/.subtitle/.standfirst/.media[0]`; positions from a new plan data file (R2.1) |
| A day in the hall | DayDial | `feature(bhagavata-bhavanam).timings[]`, `.events[0]` |
| Ashram festivals | FestivalGarland | `feature(bhagavata-bhavanam).festivals[]` |
| Cows and calves | Counters | `feature(gokulam).stats[0]` |

## Idle behaviour (10 s)

- 2.1: lamp rings pulse.
- 2.2: a highlight moves across the three panels, four seconds each.
- 2.3: the plan tours itself. Each hotspot in turn, starting at the Nama Peetam, brightens and fills the plan card for four seconds. Any touch stops the tour on the current hotspot.
- 2.4: the kirtan bar breathes. If the kiosk clock is between 6 am and 6 pm a small flame sits on the dial at the current hour. No text claims that kirtan "is happening now".
- 2.5: the Gokulam tile's chevron pulses.

## Depth

- Detail sheet for the ashram (all four `sections`, seven `facts`), for Bhagavata Bhavanam (`body`, `facts`, `timings`, `festivals`), and for each place.
- Lightbox: ashram images at 2.1; one image each elsewhere.
- Return: close plate, tap outside, drag down; branch pages return to 2.3 by "Back to Inside the Ashram".

## Thin content and requests

| Id | Issue |
|---|---|
| R2.1 | No layout of the ashram exists in content beyond four relative positions. Request: an owner-approved sketch, or a list of relative positions for the seven places, the entrance, the temple and Sri Jaya Hanuman |
| R2.2 | Kunja Bhavanam, the dining hall and the gurukulam have one fact and no photograph each; they are cards, not pages |
| R2.3 | Gokulam is "about 80 cows and calves" on p. 10 and "82 cows and calves" on p. 56. Each beat shows the figure from its own page (2.5 here, 4.5 there). Owner to say whether one should win |
| R2.4 | "Madhuvanam" (p. 9) or "Madhuvan" (p. 11): flagged in content; the kiosk shows the title field |
| R2.5 | [new] copy: headline at 2.2; "Chanted every day since"; "A sketch, not to scale"; "Step inside"; the hand-over line at 2.5 |
| R2.6 | DayDial needs clock spans (C4); FestivalGarland has no months (C5) |
