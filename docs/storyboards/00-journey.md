# 00 The journey: shell and shared grammar

Storyboard for roadmap task 5.1. Chapters 1 to 7 are in `01-…` to `07-…` and are built only from what is defined here.

Conventions used in every storyboard:

- **Field paths** name the content that feeds a thing: `feature(bhagavata-bhavanam).timings`, `renovations[]`, `connect.trusts`.
- **[new]** marks beat copy that is not a content field word for word. It restates sourced facts, but it must be entered in content with `needsReview: true` by `content-curator` before the beat is built. Nothing marked [new] may be hardcoded.
- **Derived** numbers (56 centres, 50 works, 7 patasalas, 13 trusts) are always computed from the data arrays at build time, never typed.
- Durations name tokens: `fast` (about 150 ms), `base` (about 400 ms), `slow` (about 900 ms). Longer sequences are given in seconds.

## 1. The frame (1920 x 1080)

Taken from `docs/moodboards/sanctum-lamplight/screen.png`.

| Region | Box | Holds |
|---|---|---|
| Top bar | 0,0 1920x84 | The portrait of Sri Swamiji (68 px, round; `SwamijiMark`, on every screen of the kiosk at this corner, owner's request of 2026-11-23) + `strings.app.title`; crumb "Chapter n · title"; **Home**, **Map**, **Contrast** plates, always here, always in this order |
| Chapter rail | 0,84 348x996 | Seven rows, numeral + `chapters[].title`; the current row is expanded with `chapters[].standfirst`. Each row is at least 96 px tall |
| Stage | 348,84 1572x996 | The current beat |
| Foot strip | bottom 96 px of the stage | Left: Previous plate (outline). Centre: beat dots for this chapter + "n of N". Right: **Next** plate (filled brass) labelled with where it goes |

The rail has a second state, **slim** (96 px wide, numerals only, still seven 96 px targets). It is used on the map scene only, so the map gets the width. Lightbox and the attract loop cover the whole frame.

Brass means touchable; cream means read; kumkum flame means selected. No other signal is used.

## 2. Structure: spine, places, depth

Three levels, never more.

1. **Spine.** One ordered list of beats across all seven chapters. Swiping forward or pressing Next walks it from 1.1 to 7.5. Each chapter starts with an Opener. The spine is short (38 beats in all) so a visitor who only swipes gets the whole story in about four minutes at six seconds a beat.
2. **Places.** One feature per page (an institution, an ashram place, an activity, a programme). A few "featured" places sit on the spine. The rest hang off an Index beat and are reached by tapping a card, a plan hotspot, a timeline lamp or a map pin.
3. **Depth.** One overlay above any beat: the Detail sheet (the rest of that feature's content) or the Lightbox (its photographs). Closing it returns to exactly the beat beneath.

A place is one page with one address. If it is featured, tapping it from an Index jumps along the spine to it. If it is not, it opens as a branch page (rule 3.3).

## 3. Navigation rules

1. **Next / swipe left** = next spine beat. **Previous / swipe right** = previous spine beat. From a chapter's last beat, Next goes to the next chapter's Opener and the plate says "Next chapter · title". From 7.5 the plate says `strings.nav.beginAgain` and goes Home.
2. **Rail** = one tap to any chapter's Opener, from anywhere, including from inside an overlay (the overlay closes). A chapter whose Opener has been seen shows a lit flame beside its numeral; the others show an unlit wick. The rail never scrolls.
3. **Branch pages.** A place that is not on the spine shows "Place n of N" in the centre of the foot strip and "Next place · title" where Next sits. Previous and swipe move between siblings in `feature.order`; from the first sibling Previous returns to the Index. After the last sibling, Next always leads to the spine beat that follows the Index, whichever way the visitor came in.
3a. **The way back** (owner, 2026-11-24: one behaviour everywhere, and return to source always offered). The foot strip is only the walk: Previous and Next, on every page. Every move that is not a step of the walk (a card, a plate, a chip, a hotspot, a door, a row of a sheet, a chapter of the rail, a progress dot) puts the place it left on a trail. While the trail is not empty the top bar shows "Back to <title>" before Home ("Back" alone when the title is over 30 characters); it returns to the last place left, with the sheet that was open there, and a chain of jumps unwinds in reverse order. Next, Previous and swipes leave the trail alone. An entry is used up when the visitor returns by it or walks back onto that page. Home, "Begin again" and the inactivity reset clear it. A photograph or code enlarged from a Detail sheet closes back to the sheet. `scripts/nav-crawl.mjs` presses every control of every beat and fails if any jump cannot be undone.
4. **Overlays** (Detail sheet, Lightbox) close with their own 72 px close plate, with a tap on the dimmed stage, or with a downward drag on the sheet. Swipe left and right inside the Lightbox pages photographs, not beats.
5. **Home** returns to beat 1.1 (not to the attract loop). **Contrast** toggles the high-contrast token set and holds until the inactivity reset.
6. **Map.** The Map plate, and every "See on the map" button, pushes the current location (chapter, beat, branch page, open overlay, scroll position of any track) onto a one-slot return record and opens the Map scene. While a return record exists the map shows a brass plate bottom left, "Back to <headline>", and the Map plate itself reads "Back". Either restores the recorded location exactly. Opening the map from the rail (chapter 5) or arriving by Next sets no return record; there, Previous and Next behave as on any spine beat.
7. **Swipe zones.** A horizontal swipe changes beat only when it starts on the stage outside a draggable thing. Draggable things (the map canvas, the timeline track, the plan when zoomed, the directory list) take their own drags. Every beat therefore also has the Next plate; nothing depends on swipe alone.
8. **Thresholds.** A swipe is 120 px of horizontal travel with less than 60 px vertical, or a fling. The stage follows the finger and springs back below the threshold.
9. **Progress.** Beat dots show the spine beats of the current chapter only. Branch pages replace the dots with "Place n of N". There is no global percentage.
10. Every touch target is at least 64 px in both directions, including dots (the dot row is one 64 px tall target per dot, the visible dot is smaller), lamps on timelines and pins on the map.

## 4. Scene templates

Ten templates and two overlays. Each becomes one component. Infographic templates (5 to 8) render at two sizes: **stage** (the whole beat) and **panel** (inside a Place page).

| # | Template | Shows | Fed by |
|---|---|---|---|
| 1 | **Opener** | Full-stage hero image under a scrim, the kuthuvilakku lamp motif, chapter numeral, headline, standfirst, Next plate | `chapters[].title`, `.standfirst`, `.media[0]` (see content request C1) |
| 2 | **Statement** | One image or texture and one line, optionally revealed in up to four steps | Any single `standfirst`, `facts[].value`, or `sections[].items` (the Mahamantra, the emblem words, the activities tagline) |
| 3 | **Place** | Framed hero photograph left (tap to enlarge), kicker (chapter · `place`), title, subtitle, standfirst, at most two fact rows, and one or two infographic panels below; foot buttons "Read the story" (Detail sheet) and "See on the map" when the feature has coordinates | `feature.title`, `.subtitle`, `.place`, `.standfirst`, `.media`, `.facts`, and whichever of `.timings`, `.festivals`, `.stats`, `.events` exist |
| 4 | **Index** | A set of tappable cards that lead to places or open a Detail sheet. Layouts: `grid` (up to 12 cards), `columns` (2 to 4 tall panels), `plan` (cards as hotspots on a drawn plan), `list` (drag-scrolling directory) | `features[]` filtered by chapter or parent; `sections[].items`; `patasalas[]`; `connect.trusts`; `centres[]`; `chapters[]` |
| 5 | **Timeline** | A horizontal date axis with one lamp per dated item, lit in date order; drag to pan when wider than the stage; tap a lamp for its card | `renovations[].date/.temple/.place/.work`; `feature.events[]`; `patasalas[].founded` |
| 6 | **Counters** | One to four large numerals that count up once, each with its label; `approx` renders the printed qualifier ("about", "around", "more than") from the label | `feature.stats[]`; derived array lengths |
| 7 | **DayDial** | A 24-hour band (midnight to midnight, as in the moodboard screen) with one bar per timing; non-clock timings as a text row | `feature.timings[]` (see content request C4) |
| 8 | **FestivalGarland** | Festival names as beads on a thread, in printed order. It is a garland, not a calendar: the content gives no months (content request C5) | `feature.festivals[].name/.detail` |
| 9 | **MapScene** | The MapLibre globe and flat map with layers, a left panel, a detail card and a directory | `centres[]`; later coordinates for features, `patasalas[]`, `renovations[]` (content request C2) |
| 10 | **QRWall** | QR codes generated from URLs at build time, each with its printed caption, plus contact blocks | `connect.links[]`, `connect.contact`, `connect.offices[]` |
| O1 | **Detail sheet** (overlay) | Rises from the bottom to 80 % of the stage: title, full `body`, all `sections`, all `facts`, "Book page n" chips, a strip of thumbnails | The whole `feature`, `patasala`, `renovation`, `centre` or `publication` record |
| O2 | **Lightbox** (overlay) | One photograph at full frame with caption and credit; swipe or arrows to page; pinch to zoom | `feature.media[]` resolved through the manifest: `caption`, `credit`, `focal` |

Rules shared by all templates:

- Headline at most 8 words, standfirst at most 25. A `feature.standfirst` may be up to 240 characters; several run over 25 words (content request C3).
- One hero image per beat. More photographs live in the Lightbox.
- Every media slot renders the placeholder motif (an unlit niche under an arch of flames, with the slot's `subject` as text) until filled. No layout may collapse, and no meaning may be lost, when every slot is a placeholder. Each storyboard says what carries the beat in that case.
- Printed flags are never shown to visitors. A flagged value is shown as printed.
- "Book page n" chips come from the `page` on each fact.

## 5. Transitions

| Between | Motion |
|---|---|
| Beat to beat, same chapter | Stage slides with the finger; outgoing beat dims to 60 % as it leaves; `base`, `ease-standard`. Hero images cross-fade rather than slide when both beats share one |
| Chapter to chapter | The outgoing stage dims as if a lamp were lowered (`base`), the rail's selected row moves, the new Opener's lamp motif lights and the hero brightens from 40 % (`slow`, `ease-emphasis`) |
| Index card to branch place | The card's image grows into the Place hero frame (shared element, `base`) |
| Open Detail sheet | Sheet rises from the foot strip (`base`); stage dims to 40 % |
| Open Lightbox | Photograph grows from its frame to full frame (`base`); everything else to scrim |
| To the map | Stage fades to the map's ocean colour (`base`), the rail goes slim, then the camera move runs (`slow` or longer, see chapter 5) |
| Back from the map | Reverse, straight to the recorded location, no replay of entrance animation |
| Infographic entrance | Runs once per visit to that beat, after the beat has settled; never replays on returning from an overlay |

With reduced motion set (kiosk setting, not visitor-facing), slides become cross-fades and count-ups show final values.

## 6. Attract loop

Plays whenever the kiosk is at rest. Full frame, no rail, no bar. Five cards, eight seconds each, cross-faded; the loop is about forty seconds.

| Card | Screen | Feeds |
|---|---|---|
| A1 | Cover portrait right-weighted to its focal point; title in large type | `media: sri-swamiji-cover-portrait`; `strings.app.title`; `chapters[0].standfirst` |
| A2 | The Mahamantra, four lines, one line lighting every 1.5 s over the woven pattern | `feature(mahamantra-and-nama-kirtan).sections[0].items`; `media: mahamantra-pattern` |
| A3 | The globe turning slowly, centres as lamps, two numerals | Derived `centres.length` and distinct `centres[].country`; labels [new] `strings.attract.centres`, `strings.attract.countries` |
| A4 | One wide photograph of the satsang hall with a single line | `media: bhagavata-bhavanam-hall`; `feature(bhagavata-bhavanam).standfirst` |
| A5 | The activities tagline over the nine-photo grid, tiles turning one by one | `feature(activities-overview).standfirst`; `media: activities-grid-*` |

- **Invitation.** A brass plate, bottom centre, 520x112, reads `strings.attract.cta` ("Touch to explore") with a flame that breathes on a three-second cycle. A ring of light expands from it every six seconds. It is present on every card and never moves.
- **First touch.** Anywhere on the screen. A flame flares from the touch point (`slow`), the frame (bar and rail) draws in, and beat 1.1 opens. The touch is consumed: it never also presses something on 1.1.
- **With a video.** If `video: attract-loop` is filled it replaces cards A1 to A5 behind the same plate, muted. The cards remain the fallback.
- **With placeholders.** A2 and A3 need no photographs and carry the loop alone; A1, A4 and A5 are skipped while their hero slot is a placeholder.
- **Burn-in.** The plate and the title shift by up to 12 px between loops.

## 7. Idle and inactivity reset

| After | What happens |
|---|---|
| 10 s without touch | The beat's own idle behaviour (given per beat in each storyboard) and a slow pulse on the Next plate. Nothing navigates on its own except inside a beat (an Index stepping its highlight, the plan touring, the map touring) |
| 45 s | The beat dims to 60 % and `strings.idle.prompt` ("Touch to continue") appears centre stage with a ring that empties over 15 s. Any touch dismisses it and is consumed |
| 60 s | Reset: overlays close, return record cleared, contrast back to default, audio back to its default state, map camera back to the idle globe, every infographic's "has played" flag cleared, then the attract loop from A1 |

While a video is playing because a visitor started it, the 45 s clock starts when the video ends. These timings are proposals; the existing `InactivityManager` keeps ownership of the clock and the storyboard only asks for the three stages.

## 8. Ambient audio and video

Nothing depends on either. Every slot below is new and undeclared (see the list at the end).

- **Ambient bed.** One looped track, `audio: ambient-bed`, low, from the first touch until reset. A fourth plate in the top bar, **Sound**, appears only when at least one audio slot is filled; it mutes and unmutes and its state resets at 60 s. The attract loop is silent.
- **Scene audio.** A beat may name one audio slot (1.3 names `audio: mahamantra-kirtan`). It cross-fades over the bed on entering the beat and back on leaving. One scene track at a time.
- **Video.** A video slot always sits where a hero image sits, uses the image slot as its poster, starts muted, and shows a 96 px play plate. A visitor's tap plays it with sound in the Lightbox frame; the ambient bed ducks. Video never autoplays with sound and never loops in a way that blocks Next.

## 9. Content requests that affect the shell

| Id | Request |
|---|---|
| C1 | `chapters[].media` is empty for all seven chapters. Each Opener needs one hero slot; each chapter storyboard names the declared slot it borrows. Please set `media` on each chapter |
| C2 | Only `centres[]` carry coordinates. Institutions, ashram places, `patasalas[]`, `renovations[]`, goshalas, clinics and annadhaanam koodams have none, so four of the five map layers cannot be drawn and no "See on the map" button outside chapter 5 can work. Needed: `coords`, `precision`, `verified` on each, by the same review process as roadmap 4.3 |
| C3 | Standfirsts over 25 words (for example `premika-vidya-kendra`, `sri-kalyanasrinivasa-perumal-temple`, `chaitanya-kuteeram`, `yogiramsuratkumar-nama-ashram`, `flora-and-fauna`). Either shorten them or add a short line per feature for the Place page |
| C4 | `timings[].hours` is free text ("6:30-11:30am; 4:30-7:30pm"). DayDial needs clock spans as data (start and end per span) beside the printed string, or an agreed parser with a test per string |
| C5 | `festivals[]` carry no month or date, so festivals can be shown as a garland in printed order but not on a calendar |
| C6 | UI strings missing from `strings.yaml`: next, previous, next chapter, next place, place n of N, begin again, read the story, see on the map, back to …, book page n, map (plate), sound, close, enlarge, attract counters, every map string in chapter 5 |
| C7 | All [new] headlines and standfirsts in the seven storyboards, to be entered as content and reviewed |

## 10. New slots proposed here (not yet declared)

| Slot | Kind | Aspect | Subject |
|---|---|---|---|
| `attract-loop` | video | 16:9 | Owner-supplied film for the attract loop, silent or muted |
| `ambient-bed` | audio | n/a | Owner-supplied ambient track |
| `mahamantra-kirtan` | audio | n/a | Owner-supplied recording of Mahamantra kirtan (used at 1.3) |
