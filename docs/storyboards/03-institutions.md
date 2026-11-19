# 03 Institutions

Templates, navigation and the meaning of **[new]** are in `00-journey.md`.

## The one thing

From Maharanyam to Vrindavan there are ten temples, ashrams and places of learning, and a visitor can step into any of them.

("Ten" is derived: features of `kind: institution` in this chapter. With Madhurapuri Ashram the count is eleven.)

## Beats

### 3.1 Opener (template: Opener)

- **Screen.** The temple mandapam fills the stage.
- **Headline.** "Institutions" (`chapters[2].title`).
- **Standfirst.** "Temples, ashrams and places of learning, from Maharanyam to Vrindavan." (`chapters[2].standfirst`, `needsReview`).
- **Moves.** Hero brightens; lamp lights.
- **Hands over.** Next plate: "From Maharanyam to Vrindavan".
- **With placeholders.** Headline and standfirst over texture.

### 3.2 From Maharanyam to Vrindavan (template: Index, layout `grid`; becomes MapScene when coordinates exist)

- **Screen, today.** Ten cards in two rows of five, in `feature.order`, so that neighbours share a place: Maharanyam (2), Govindapuram (2), Kanchipuram, Gurugram, Senganoor, Bengaluru, Vrindavan, Kangeyam. Each card: thumbnail (`media[0]`), `title`, and `subtitle` or `place.locality`.
- **Screen, once C2 is met.** The same ten as lamps on the flat India map (MapScene, layer `institutions`, camera fitted to India, rail slim), with the cards as one row along the bottom. Selecting a card flies to its lamp; selecting a lamp raises its card. Madhurapuri Ashram is an eleventh lamp that links back to chapter 2.
- **Headline.** [new] "From Maharanyam to Vrindavan" (a phrase of the chapter standfirst), with the derived count beside it.
- **Standfirst.** None on the grid; the cards are the content. On the map variant, the selected card's `standfirst`.
- **Moves.** Cards rise in order, 80 ms apart. On the map variant, lamps light south to north.
- **Tappable.** A card opens its Place page: featured places (3.4, 3.5) by jumping along the spine, the other eight as branch pages.
- **Hands over.** Next plate: "Year by year".
- **With placeholders.** Cards show the niche motif and the title; the grid still reads as ten named places.

### 3.3 Year by year (template: Timeline, stage)

- **Screen.** One horizontal axis from 2002 to 2018 across the stage. A lamp for each dated event, its date below, the place's name above.
- **Headline.** [new] "Year by year".
- **Standfirst.** None; the first and last lamps speak.
- **Lamps**, from `events[]` of the features in this chapter, in date order (ten today):

  | Date | `events[].title` | Feature |
  |---|---|---|
  | 2002-02-17 | Temple consecrated by Sri Swamiji | sri-kalyanasrinivasa-perumal-temple |
  | 2007-09-26 | Chaitanya Kuteeram inaugurated by Paranur Mahatma Sri Sri Krishna Premi Maharaj | chaitanya-kuteeram |
  | 2008 | Premika Vidya Kendra established | premika-vidya-kendra |
  | 2008-04-25 | Kumbhabhishekham performed by Sri Swamiji | sri-sundara-anjaneya-swami-temple |
  | 2009-02-26 | Consecration, on Mahashivaratri Day | kanyakumari-sri-jaya-hanuman |
  | 2013 | Prema Madhuri sametha Sri Vrindavana Vihari consecrated | sri-niketan |
  | 2014-08-03 | YogiRamsuratkumar Nama Ashram established | yogiramsuratkumar-nama-ashram |
  | 2014-09-24 | Seetha Rama Hall inaugurated | sri-sundara-anjaneya-swami-temple |
  | 2015-01-21 | Keerthanavali Mandapam inaugurated | keerthanavali-mandapam |
  | 2018-09-24 | Sri Premika Jagannatha Prasada Koodam inaugurated by Paranur Mahatma Sri Krishna Premi Swamigal | chaitanya-kuteeram |

  On the axis each lamp shows the feature `title` and the date; the full event title is on its card. The eleventh event in content, the 2023 "first kumbhabhishekam" at Bengaluru, is flagged as inconsistent with 2008 and is left off the axis until the owner resolves it (R3.2). Year-only dates sit at the start of their year and print the year alone.
- **Moves.** The axis draws left to right (1 s); lamps light in date order, 250 ms apart; a year counter above the axis ticks with them.
- **Tappable.** A lamp raises a card (thumbnail, feature title, the event's full `title`, the date in the book's form, "Book page n") with a plate [new] "Visit" to the Place page. Lamps are spaced on a time scale; where two fall within 64 px (2008, 2014) they stack vertically so each keeps a 64 px target.
- **Hands over.** Next plate: "Kanyakumari Sri Jaya Hanuman".
- **With placeholders.** Built entirely from data; no photograph needed.

### 3.4 Kanyakumari Sri Jaya Hanuman (template: Place, with Counters, DayDial, FestivalGarland)

- **Screen.** The full-figure photograph framed tall on the left, the full height of the stage. Right: title, standfirst, three counters in a row, then DayDial and FestivalGarland side by side.
- **Headline.** "Kanyakumari Sri Jaya Hanuman" (`.title`).
- **Standfirst.** "A 24 feet tall Hanumanji, symbolizing the 24,000 slokas of Valmiki Ramayana, stands majestically adjacent to Sri Kalyana Srinivasa Perumal Temple." (`.standfirst`).
- **Counters.** "24 · feet tall", "24,000 · slokas of Valmiki Ramayana", "7 · consecutive weeks of darshan" (`stats[0..2]`; the second and third labels are shortened from the stat labels, [new]).
- **DayDial.** "Darshan, daily · 6:30-10:30am; 4:30-8pm" (`timings[0]`), two bars.
- **FestivalGarland.** Five beads (`festivals[]`), with details "Mahashivaratri" and "Tamil New Year".
- **Moves.** A measuring line rises beside the photograph as the first counter runs to 24; the second runs to 24,000; then the bars and beads.
- **Tappable.** Photograph opens the Lightbox (two images). The "7" counter opens the Detail sheet at "Seven weeks of darshan" and "Offerings for fulfillment of prayers" (`sections`).
- **Hands over.** Next plate: "Chaitanya Kuteeram".
- **With placeholders.** The three counters carry it.

### 3.5 Chaitanya Kuteeram (template: Place, with DayDial, FestivalGarland, Timeline panel)

- **Screen.** Satsang photograph framed left. Right: kicker "Govindapuram", title, standfirst, two fact rows. Below: DayDial, FestivalGarland, and a two-lamp Timeline strip.
- **Headline.** "Chaitanya Kuteeram" (`.title`).
- **Standfirst.** Over 25 words as stored (C3). Until shortened, use [new], cut from the same sentence: "Named after Sri Chaitanya Mahaprabhu, where Akhanda Mahamantra happens from 6 am to 6 pm every day."
- **Fact rows.** "Presiding Deities" (`facts[0]`) and "Govindapuram" (`facts[1]`, the town on the banks of the holy Kaveri river).
- **DayDial.** "Akhanda Mahamantra · 6 am to 6 pm, every day" and "Darshan · 6am-12noon, 4pm-8pm" (`timings`).
- **FestivalGarland.** Four beads (`festivals[]`).
- **Timeline panel.** 2007-09-26 and 2018-09-24 (`events[]`).
- **Tappable.** Photograph opens the Lightbox (satsang; Ratha Yatra crowd). "Read the story" opens the Detail sheet (`body`, both `sections`, all `facts`). A link plate to YogiRamsuratkumar Nama Ashram, the other Govindapuram place.
- **Hands over.** Next plate: "Next chapter · Activities". Above it, from `body[2]`: "Annadhaanam is performed here."
- **With placeholders.** The dial carries it; it shows the same 6 am to 6 pm as beat 2.4.

### Branch pages (from 3.2 and 3.3; "Place n of 8", in `feature.order`)

All use the Place template. The panel column says what the content can draw.

| Page | Hero slot | Panels | Notes |
|---|---|---|---|
| Sri Kalyanasrinivasa Perumal Temple | `kalyanasrinivasa-perumal-temple-mandapam` | DayDial (darshan 6:30-11:30am; 4:30-7:30pm), FestivalGarland (9), date numeral 17 February 2002 | Fact rows: "Perumal faces" and "Theertham". A compass rose turning from East to North-East illustrates the fact "Perumal faces"; it is an ornament drawn in code. Detail sheet: other shrines, annadhaanam |
| YogiRamsuratkumar Nama Ashram | `yogiramsuratkumar-miniature-mountain-shrine` | Date numeral 3 August 2014 | Thin: one image, one line. Fact rows: "Unique feature", "Daily routine". Standfirst needs a short form (C3) |
| Keerthanavali Mandapam | `keerthanavali-mandapam-facade-and-moorthis` | Date numeral 21 January 2015 | Thin. Fact rows: "Where", "Daily routine" |
| Premika Vidya Kendra | `premika-vidya-kendra-museum-gallery` | Date numeral 2008; a four-image strip that opens the Lightbox | The museum is the story: the only page here led by its gallery. Link plate to the Gurugram patasala at 4.3 |
| Sri Premika Janmasthan | `premika-janmasthan-shrine` | None | Thinnest page: two facts. Built as image and one line. The book gives no district or state |
| Sri Sundara Anjaneya Swami Temple | `sundara-anjaneya-temple-vimaanam` | DayDial (7am-12noon, 5-9pm), FestivalGarland (6), Timeline panel (2008, 2014) | Detail sheet: Veda Vyasa Purana Patasala, Seetha Rama Hall. 2023 is withheld from the timeline (R3.2) but stays in the Detail sheet's facts as printed |
| Sri Niketan | `sri-niketan-vrindavana-vihari-deities` | DayDial (6 am to 11 am; 5 pm to 9 pm), FestivalGarland (4), date numeral 2013 | Second image: the proposed complex model, captioned from `sections[0]`: "A temple/Veda patasala complex is proposed to be built here." |
| Sri Vanararajasimhan Namadwaar | `vanararajasimhan-namadwaar-entrance` | None | Thin: three facts. Link plate "Namadwaars" to chapter 5 |

After the eighth branch page, Next returns to 3.3.

## Media slots

All declared. Aspect 3:2 unless stated; all photographs; none generated (deities and real places).

| Slot | Subject |
|---|---|
| `kalyanasrinivasa-perumal-temple-mandapam` (Opener hero, 16:9) | The temple mandapam |
| `kalyanasrinivasa-perumal-deity` (4:5), `kalyanasrinivasa-perumal-utsava-moorthi` (4:5) | Perumal; the Utsava Moorthi |
| `jaya-hanuman-full-figure` (2:3 tall), `jaya-hanuman-feet-worship` | Hanumanji full height; worship at the feet |
| `chaitanya-kuteeram-satsang`, `premika-jagannatha-ratha-yatra-crowd` | Satsang; the Ratha Yatra |
| `yogiramsuratkumar-miniature-mountain-shrine` | The miniature Tiruvannamalai mountain |
| `keerthanavali-mandapam-facade-and-moorthis` | Facade and moorthis |
| `premika-vidya-kendra-museum-gallery`, `-shrine`, `-museum-alcove`, `-museum-panels` | The museum and shrine |
| `premika-janmasthan-shrine` | The shrine at Senganoor |
| `sundara-anjaneya-temple-vimaanam`, `sundara-anjaneya-swami-deity` (4:5), `seetha-rama-hall-interior`, `seetha-rama-hall-stage` | Vimaanam, deity, hall |
| `sri-niketan-vrindavana-vihari-deities` (4:5), `sri-niketan-proposed-complex-model` | Thakurji; the scale model |
| `vanararajasimhan-namadwaar-entrance`, `vanararajasimhan-hanuman-deity` (4:5) | Entrance; deity |

Proposed, not yet declared: `premika-jagannatha-ratha-yatra-film` (video, 16:9, owner-supplied footage of the Ratha Yatra; poster `premika-jagannatha-ratha-yatra-crowd`).

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| Ten places (grid now, map later) | Index / MapScene | `features[chapter=institutions]`: `title`, `subtitle`, `place`, `media[0]`, `standfirst`; coordinates (C2) |
| Year by year, 2002 to 2018 | Timeline | `features[chapter=institutions].events[]` |
| 24 feet, 24,000 slokas, 7 weeks | Counters | `feature(kanyakumari-sri-jaya-hanuman).stats[]` |
| Darshan hours, one dial per temple | DayDial | `timings[]` of the five features that have them |
| Festival garlands | FestivalGarland | `festivals[]` of the five features that have them |
| Perumal turns to the North-East | Ornament in code | `feature(sri-kalyanasrinivasa-perumal-temple).facts` "Perumal faces" |

## Idle behaviour (10 s)

- 3.1: lamp rings pulse.
- 3.2: a highlight steps through the ten cards, three seconds each; on the map variant the camera stays still and lamps brighten in turn.
- 3.3: the lighting sequence replays every twenty seconds; between replays the last lamp breathes.
- 3.4: the measuring line and the first two counters replay every fifteen seconds.
- 3.5 and branch pages with a dial: the bars breathe. No "open now" claim is made.

## Depth

- Detail sheet per institution: full `body`, `sections`, every `fact`, `timings`, `festivals`, page chips.
- Lightbox per institution with all its `media`.
- "See on the map" on every page once C2 is met: opens MapScene, layer `institutions`, camera on that place, return record set.
- Return: close plate, tap outside, drag down; branch pages offer "Back to From Maharanyam to Vrindavan".

## Thin content and requests

| Id | Issue |
|---|---|
| R3.1 | No institution has coordinates (C2). Until then 3.2 is a grid and no page has "See on the map". The two institutions that are also rows in `centres[]` (`kalyanasrinivasa`, `chaitanya`) do not have `centre.institution` set; please set it so the map card can link to the page |
| R3.2 | Bengaluru: "Kumbhabhishekham … 25th April 2008" and "first kumbhabhishekam … 2023" (flag). Withheld from timelines until resolved |
| R3.3 | Sri Jaya Hanuman's consecration date is flagged (26 February 2009 against Mahashivaratri). Shown as printed |
| R3.4 | Four pages are thin (YogiRamsuratkumar Nama Ashram, Keerthanavali Mandapam, Sri Premika Janmasthan, Sri Vanararajasimhan Namadwaar): no timings, no festivals. Each is one image and one line; with a placeholder, a title and a line. A darshan time or one more photograph each would help |
| R3.5 | Chapter standfirst is `needsReview` |
| R3.6 | [new] copy: "From Maharanyam to Vrindavan" as a headline, "Year by year", "Visit", the short standfirst at 3.5, the shortened counter labels at 3.4 |
| R3.7 | Standfirsts over 25 words: the temple, Chaitanya Kuteeram, YogiRamsuratkumar Nama Ashram, Premika Vidya Kendra (C3) |
