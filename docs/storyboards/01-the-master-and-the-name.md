# 01 The Master and the Name

Templates, navigation and the meaning of **[new]** are in `00-journey.md`.

**Content is thin here, by design.** The four features in this chapter are an introduction the book does not print; three of the four are `needsReview`. There is no biography, no date and no number for Sri Swamiji in the content, and none is written in below. The chapter therefore leans on two portraits, the Mahamantra and the emblem, and on links forward.

## The one thing

Everything in this journey is inspired by HH Maharanyam Sri Sri Muralidhara Swamiji, and at its heart is the chanting of the Mahamantra.

## Beats

### 1.1 Opener (template: Opener)

- **Screen.** The cover portrait fills the stage, cropped to its focal point; scrim on the side the type sits.
- **Headline.** "The Master and the Name" (`chapters[0].title`).
- **Standfirst.** "Institutions and activities inspired by HH Maharanyam Sri Sri Muralidhara Swamiji." (`chapters[0].standfirst`).
- **Moves.** Arriving from the attract loop, the portrait is already there (A1); only the frame draws in. Otherwise the hero brightens from 40 % (`slow`).
- **Tappable.** The portrait opens the Lightbox with the two portraits.
- **Hands over.** Next plate: "Sri Swamiji".
- **With placeholders.** Headline and standfirst over the Mahamantra texture carry it.

### 1.2 Sri Swamiji (template: Place)

- **Screen.** Seated portrait framed left. Right: title, standfirst, three fact rows as brass link plates.
- **Headline.** "HH Maharanyam Sri Sri Muralidhara Swamiji" (`feature(sri-swamiji).title`).
- **Standfirst.** "The institutions and activities in this book are inspired by HH Maharanyam Sri Sri Muralidhara Swamiji." (`.standfirst`).
- **Moves.** The three fact rows light one after another, 400 ms apart, once.
- **Tappable.** Each fact row is a door to where that fact lives:
  - "Abode · Madhuvanam, a kutir inside Madhurapuri Ashram" opens the Madhuvanam page (chapter 2).
  - "Divine Compositions · Madhurageetham" opens the Madhurageetham Festival page (chapter 6).
  - "Monthly journal · Madhuramurali" opens beat 7.2.

  Each jump sets a return record as the map does, so "Back to Sri Swamiji" is offered there. "Read the story" opens the Detail sheet with the three `body` paragraphs.
- **Hands over.** Next plate: "The Mahamantra".
- **Fed by.** `feature(sri-swamiji).facts`, `.body`, `.media`.
- **With placeholders.** The three link plates carry it.

### 1.3 The Mahamantra (template: Statement, four steps)

- **Screen.** The woven Mahamantra pattern as a slow-drifting texture. Centre stage, the four lines of `feature(mahamantra-and-nama-kirtan).sections[0].items` in the largest type the kiosk uses, one item per line. The component renders the content items; the text is never typed into a component, reflowed, abbreviated or paraphrased.
- **Headline.** "The Mahamantra" (`sections[0].heading`), small, above the lines.
- **Standfirst.** "Nama Kirtan, the chanting of the Mahamantra, is heard in every ashram, temple and Namadwaar in this book." (`.standfirst`, flagged editorial, `needsReview`).
- **Moves.** The lines light one at a time, 1.5 s apart, then hold. The texture drifts 20 px every ten seconds.
- **Tappable.** One plate, [new] "Where it is chanted", opens a Detail sheet with four rows, each a link to its place:
  - Bhagavata Bhavanam: "6 am to 6 pm, every day" (`feature(bhagavata-bhavanam).timings[0]`).
  - Chaitanya Kuteeram: "Akhanda Mahamantra · 6 am to 6 pm, every day" (`feature(chaitanya-kuteeram).timings[0]`).
  - Keerthanavali Mandapam: "Mahamantra kirtan is performed incessantly here" (`feature(keerthanavali-mandapam).facts`, "Daily routine").
  - Namadwaars: "Mahamantra chanting takes place in these centres" (from `feature(namadwaar).body[1]`).
- **Audio.** `audio: mahamantra-kirtan` if filled; silent otherwise.
- **Hands over.** Next plate: "Global Organisation for Divinity".
- **With placeholders.** This beat needs no photograph. It is the strongest beat in the chapter with every slot empty.

### 1.4 Global Organisation for Divinity (template: Statement, four steps)

- **Screen.** The emblem, large, left of centre. Right, the four phrases from the emblem.
- **Headline.** "Global Organisation for Divinity" (`feature(global-organisation-for-divinity).title`), with the subtitle "GOD".
- **Standfirst.** "The satsangs, workshops and service described in this book are carried out under the name Global Organisation for Divinity, or GOD." (`.standfirst`, editorial inference, `needsReview`).
- **Moves.** "No self-interest." "No name." "No fame." "Only God." appear one at a time, 900 ms apart (`facts[0].value`, split at the full stops).
- **Tappable.** "Read the story" opens the Detail sheet (`body`). Its second sentence links to GOD Clean Up Day (beat 4.7) and Motivational Workshops (chapter 6).
- **Hands over.** Next plate: "The Path of Love".
- **With placeholders.** The four phrases carry it.

### 1.5 The Path of Love (template: Index, layout `columns`, six panels as a path of lamps)

- **Screen.** The book cover small at the left. One line of six lamps runs across the stage, one per remaining chapter, each above a tall card: numeral, `chapters[n].title`, `chapters[n].standfirst`, and one derived figure where the data gives one.
- **Headline.** "The Path of Love" (`feature(the-meaning-of-the-path-of-love).title`), subtitle "Bhagavata Dharma".
- **Standfirst.** "The book gives Bhagavata Dharma a second name, The Path of Love." (`.standfirst`).
- **Moves.** The lamps light left to right, 300 ms apart, and a thread of light joins them.
- **Tappable.** Each card goes to that chapter's Opener. "Read the story" opens the Detail sheet (`body`; its last sentence is flagged editorial).
- **Derived figures on the cards.** Chapter 2: count of features with `parent: madhurapuri-ashram`. Chapter 3: count of `kind: institution` in chapter `institutions`. Chapter 4: `patasalas.length` and `renovations.length`. Chapter 5: `centres.length` and distinct countries. Chapter 7: `connect.trusts.length`. Chapter 6 shows none.
- **Hands over.** Next plate: "Next chapter · Madhurapuri Ashram".
- **With placeholders.** Six titled cards carry it.

## Media slots

| Slot (declared) | Aspect | Subject | Wanted |
|---|---|---|---|
| `sri-swamiji-cover-portrait` | 16:9 crop, focal on the face | Sri Swamiji, the cover photograph (p. 1) | Photograph |
| `sri-swamiji-seated-portrait` | 4:5 | Sri Swamiji seated; the asset curator to choose the source | Photograph |
| `mahamantra-pattern` | tileable | The woven Mahamantra rows of the divider pages | Ornament built in code from the content text, not an image of a page |
| `god-emblem` | 1:1 | The Global Organisation for Divinity emblem (pp. 66, 91) | Owner-supplied artwork; the print is too small to extract well |
| `in-the-path-of-love-cover` | 3:2 | The book's cover (p. 1) | The page render |

Never generated: both portraits, the emblem.

Proposed, not yet declared: `mahamantra-kirtan` (audio; listed in `00-journey.md`).

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| The Mahamantra in four lit lines | Statement | `feature(mahamantra-and-nama-kirtan).sections[0].items` |
| The emblem's four phrases | Statement | `feature(global-organisation-for-divinity).facts[0].value` |
| The path of six lamps with derived figures | Index `columns` | `chapters[]` and the array lengths listed in 1.5 |

## Idle behaviour (10 s)

- 1.1: the lamp motif's rings of light pulse; Next plate pulses.
- 1.2: the three fact rows light in turn, three seconds each, on a loop.
- 1.3: the four lines dim and light again in order, on a twelve-second cycle.
- 1.4: the four phrases repeat their entrance every ten seconds.
- 1.5: a highlight walks along the six lamps, three seconds each.

## Depth

- Detail sheets for all four features (their `body`).
- "Where it is chanted" sheet at 1.3.
- Lightbox with the two portraits.
- Return: close plate, tap outside, or drag down. Jumps made from the fact rows at 1.2 return with "Back to Sri Swamiji".

## Thin content and requests

| Id | Issue |
|---|---|
| R1.1 | No biography of Sri Swamiji exists in content (the features say so). If the owner wants one line of life story or a year, it must be supplied and approved; none is implied here |
| R1.2 | Three of four features and the chapter itself are `needsReview`. 1.3 and 1.4 show editorial standfirsts; if not approved, both beats still work with the headline and the stepped lines alone |
| R1.3 | The Mahamantra's last line differs between the back cover and the pattern pages (flag in content). The kiosk shows the pattern wording held in content; owner to confirm |
| R1.4 | [new] copy: the plate "Where it is chanted" |
| R1.5 | `god-emblem` needs clean artwork from the owner |
