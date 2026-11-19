# 06 The Path of Love

Templates, navigation and the meaning of **[new]** are in `00-journey.md`.

## The one thing

Bhagavata Dharma, the Path of Love, is lived all year round: in discourses, utsavs, satsangs that take the Mahamantra to every door, and prayer.

## Beats

### 6.1 Opener (template: Opener)

- **Screen.** The night gathering at a discourse fills the stage.
- **Headline.** "The Path of Love" (`chapters[5].title`). Kicker: "Bhagavata Dharma" (`feature(bhagavata-dharma).title`).
- **Standfirst.** "Bhagavata Dharma, lived through utsavs, satsangs and prayer." (`chapters[5].standfirst`, `needsReview`).
- **Moves.** Hero brightens; lamp lights.
- **Hands over.** Next plate: "Bhagavata Dharma".
- **With placeholders.** Kicker, headline and standfirst over the Mahamantra texture.

### 6.2 Bhagavata Dharma (template: Index, layout `columns`, four panels)

- **Screen.** Four tall panels, one per `feature(bhagavata-dharma).sections[]`: heading in large type, its single sentence beneath.

  | Heading | Sentence (`sections[n].body[0]`) | Tap goes to |
  |---|---|---|
  | Spiritual discourses | "Spiritual discourses are conducted by Sri Swamiji and his disciples in different parts of the world." | Detail sheet |
  | Utsavs | "Utsavs are celebrated all round the year at Madhurapuri Ashram, and all our temples and Namadwaars." | Beat 6.4 |
  | GOD satsangs | "GOD satsangs take Mahamantra to every door by receiving Nama bhiksha." | Detail sheet; link to chapter 5 |
  | Mahamantra prayers | "Mahamantra prayers are done at old age homes, homes for the destitute and in hospitals around the globe." | Beat 6.3 |

- **Headline.** "Bhagavata Dharma" (`.title`); subtitle "The Path of Love" (`.subtitle`).
- **Standfirst.** "Discourses, utsavs, satsangs that take the Mahamantra to every door, and Mahamantra prayers around the globe." (`.standfirst`).
- **Moves.** Panels rise in order, 300 ms apart; a thread of light joins them, echoing beat 1.5.
- **Hands over.** Next plate: "Kalpatharu Day".
- **With placeholders.** No photograph is used on the panels.

### 6.3 Kalpatharu Day (template: Place, with a date plate in the Counters panel)

- **Screen.** Sri Swamiji among devotees, framed left. Right: title, subtitle, standfirst. Below right, a large date plate and two fact rows.
- **Headline.** "Kalpatharu Day" (`.title`); subtitle "Mahamantra Mass Prayers".
- **Standfirst.** "Kalpatharu Day Mahamantra Mass Prayers are conducted on the 1st of January every year, in the divine presence of Sri Swamiji." (`.standfirst`).
- **Date plate.** A very large "1" over "January", with "every year" (`facts[0].value`: "The 1st of January every year"). A wish-fulfilling-tree ornament grows behind it.
- **Fact rows.** "Where · In different places every year"; "Attended by · Thousands of devotees across the globe, in person and online" (`facts[1]`, `facts[2]`).
- **Moves.** The tree ornament draws upward from the plate (1.5 s), once.
- **Tappable.** Photograph opens the Lightbox. "Read the story" opens the Detail sheet (`body`: Swami Ramakrishna Paramahamsa and the wish-fulfilling tree).
- **Hands over.** Next plate: "Utsavs and Satsangs".
- **With placeholders.** The date plate and tree carry it.

### 6.4 Utsavs all round the year (template: FestivalGarland, stage)

- **Screen.** The procession photograph as a band across the top third. Below it, one long garland of beads across the stage; under the garland a row of six place chips.
- **Headline.** "Utsavs and Satsangs" (`feature(utsavs-and-satsangs).title`).
- **Standfirst.** "Utsavs are celebrated all round the year at Madhurapuri Ashram, and all our temples and Namadwaars." (`.standfirst`).
- **Garland.** The `festivals[]` of the selected place, in printed order, each bead with `name` and, smaller, `detail`. It opens on Bhagavata Bhavanam's nine.
- **Place chips**, one per feature that has `festivals[]`, labelled with the feature `title` and its derived bead count: Bhagavata Bhavanam, Sri Kalyanasrinivasa Perumal Temple, Kanyakumari Sri Jaya Hanuman, Chaitanya Kuteeram, Sri Sundara Anjaneya Swami Temple, Sri Niketan.
- **Moves.** Beads light along the thread, 120 ms apart. Changing place: old beads slide off the thread to the left, new ones thread on from the right (`base`).
- **Tappable.** A place chip swaps the garland. A bead shows "Book page n". A plate "Visit <place>" under the garland opens that Place page.
- **It is not a calendar.** Beads are evenly spaced in printed order. No bead is placed by month, because the content has no months (C5).
- **Hands over.** Next plate: [new] "For students and children".
- **With placeholders.** The garland carries it.

### 6.5 For students and children (template: Index, layout `grid`, eight cards)

- **Screen.** Eight cards in two rows of four, in `feature.order`: Udyog, Samskruti, Motivational Workshops, Retreat Camps, Puranava, Madhurageetham Festival, Gopa Kuteeram, Mass Prayers. Each card: thumbnail, `title`, `subtitle` where there is one.
- **Headline.** [new] "For students and children".
- **Standfirst.** [new], with the derived count: "{count} programmes, from weekend heritage classes to an inter-school heritage quiz."
- **Moves.** Cards rise in order, 80 ms apart.
- **Tappable.** A card opens its page: Mass Prayers jumps to 6.6; the other seven are branch pages.
- **Hands over.** Next plate: "Mass Prayers".
- **With placeholders.** Titles and subtitles carry it ("Career guidance workshop", "Annual art and craft festival", "Annual Inter-School Indian Heritage Quiz", "Learn Krishna; Learn Yourself").
- **Caution.** Content flags that the book places these eight under "Utsavs and Satsangs" by position only. The grouping and this headline need the owner's word (R6.2).

### 6.6 Mass Prayers (template: Counters, stage)

- **Screen.** The student gathering full stage under a scrim; one very large figure.
- **Headline.** "Mass Prayers" (`.title`); subtitle "For students giving board exams".
- **Standfirst.** "Around 1.5 lakh students benefit from the mass prayers held before the board exams." (`.standfirst`).
- **Counter.** The figure is shown as the book prints it, "1.5 lakh", with "Around" above and "students" below (`stats[0]`, `approx: true`). It counts from 0 to 1.5 in tenths. It is not rewritten as 150,000.
- **Moves.** Count-up over 1.5 s; rows of small lamps fill the lower third behind the scrim as it runs (ornament, not a unit chart).
- **Tappable.** Photograph opens the Lightbox (two images). "Read the story" opens the Detail sheet (`body`).
- **Hands over.** Next plate: "Next chapter · Join in". Above it: "Read, listen, visit and contribute." (`chapters[6].standfirst`).
- **With placeholders.** The figure carries it.

### Branch pages (from 6.5; "Place n of 7", in `feature.order`)

All use the Place template: one image, title, subtitle, standfirst, one panel.

| Page | Hero slot | Panel | Notes |
|---|---|---|---|
| Udyog | `udyog-speakers` | Two fact rows: "Meaning · Effort in the right direction"; "Motto · Stand on your own thoughts" | Standfirst as stored |
| Samskruti | `samskruti-children-drawing` | None | Thin: one image, one line, one body sentence in the Detail sheet |
| Motivational Workshops | `motivational-workshop-classroom` | Six chips from `sections[0].items`; subtitle "Invigorate \| Inculcate \| Inspire" as three stepped words (Statement style) | Two images |
| Retreat Camps | `retreat-camp-group-on-beach` | None | Thin. Link plate to Gopa Kuteeram |
| Puranava | `puranava-auditorium` | None | Three images into the Lightbox |
| Madhurageetham Festival | `madhurageetham-festival-stage` | None | Reached also from beat 1.2 ("Divine Compositions"). Audio slot proposed |
| Gopa Kuteeram | `gopa-kuteeram-class` | Nine chips from `sections[0].items`; emblem beside the title | Link plate to chapter 5: "in our centres round the globe" (`.standfirst`) |

After the seventh, Next returns to 6.6.

## Media slots

All declared; photographs; 3:2 unless stated. None generated (people and events).

| Slot | Subject |
|---|---|
| `sri-swamiji-discourse-night-gathering` (16:9) | A discourse at night (p. 81); Opener hero |
| `kalpatharu-day-sri-swamiji-among-devotees` | Kalpatharu Day (p. 80) |
| `utsav-procession` (21:9 band) | An utsav procession (p. 82) |
| `mass-prayer-student-gathering` (16:9), `mass-prayer-speakers` | Mass prayers (p. 86) |
| `udyog-speakers`; `samskruti-children-drawing`; `motivational-workshop-classroom`, `motivational-workshop-veranda`; `retreat-camp-group-at-pavilion`, `retreat-camp-group-on-beach`; `puranava-auditorium`, `puranava-audience-hands-raised`, `puranava-quiz-teams`; `madhurageetham-festival-stage`; `gopa-kuteeram-class`, `gopa-kuteeram-class-storytelling` | Programme pages (pp. 83 to 86) |
| `gopa-kuteeram-emblem` (1:1) | The Gopa Kuteeram emblem; owner artwork preferred |

Proposed, not yet declared:

| Slot | Kind | Aspect | Subject |
|---|---|---|---|
| `kalpatharu-tree-ornament` | generated ornament (or SVG in code) | 1:1 | A stylised wish-fulfilling tree in brass line; no figure, no deity, no place |
| `madhurageetham-kirtan` | audio | n/a | Owner-supplied recording of one Madhurageetham kirtan |
| `sri-swamiji-discourse` | video | 16:9 | Owner-supplied excerpt of a discourse; poster `sri-swamiji-discourse-night-gathering` |
| `utsav-procession-film` | video | 16:9 | Owner-supplied footage of an utsav; poster `utsav-procession` |

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| Four strands of Bhagavata Dharma | Index `columns` | `feature(bhagavata-dharma).sections[]` |
| 1 January, every year | Counters (date plate) | `feature(kalpatharu-day).facts[]` |
| Festival garland by place | FestivalGarland | `festivals[]` of `bhagavata-bhavanam`, `sri-kalyanasrinivasa-perumal-temple`, `kanyakumari-sri-jaya-hanuman`, `chaitanya-kuteeram`, `sri-sundara-anjaneya-swami-temple`, `sri-niketan`; each feature's `title` |
| Around 1.5 lakh students | Counters | `feature(mass-prayers).stats[0]` |
| Workshop themes; Gopa Kuteeram syllabus | chips inside Place | `sections[0].items` of each |

## Idle behaviour (10 s)

- 6.1: lamp rings pulse.
- 6.2: a highlight moves across the four panels, four seconds each.
- 6.3: the tree ornament's leaves shimmer; the date plate breathes.
- 6.4: the garland changes place by itself every eight seconds, stepping through the six chips. Any touch stops it on the current place.
- 6.5: a highlight steps through the eight cards.
- 6.6: the count-up replays every fifteen seconds.

## Depth

- Detail sheets for Bhagavata Dharma (four sections), Kalpatharu Day (`body`), and each programme.
- The garland's six places, each leading to its Place page in chapter 2 or 3 with a return record.
- Lightbox wherever a feature has more than one photograph.
- Return: close plate, tap outside, drag down; branch pages offer "Back to For students and children".

## Thin content and requests

| Id | Issue |
|---|---|
| R6.1 | Festivals have no months (C5). If the owner supplies a month or a tithi season for each, 6.4 can become a true ring of the year; until then it is a garland in printed order |
| R6.2 | The eight programmes are filed under Utsavs and Satsangs by their position in the book only (flag). Owner to confirm the grouping and the [new] headline "For students and children" |
| R6.3 | "Spiritual discourses" and "GOD satsangs" are one sentence each; neither can carry a beat alone, so both live as panels at 6.2 |
| R6.4 | Samskruti, Retreat Camps, Puranava and Madhurageetham Festival have no structured data: each is one image and one line, and with a placeholder a title and a line |
| R6.5 | The mass-prayers figure has no year or period (flag). Shown as printed |
| R6.6 | Chapter standfirst is `needsReview` |
| R6.7 | [new] copy: headline and standfirst at 6.5; "Visit <place>" |
