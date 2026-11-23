# Layout-standard review: shell, attract loop, chapters 1 and 2 (2026-11-23)

Scope: the story shell, the attract loop, beats 1.1 to 1.5 and 2.1 to 2.5, the branch pages Madhuvanam and Gokulam, and the Detail sheet and Lightbox reached from them. Judged from `shots/00` to `shots/12` (standard and `-hc`), all opened, and from a live walk at 1920x1080 against `http://localhost:4173/` in a private headless Edge with touch emulation (taps, swipes, drags, an idle run with `?idle=4,10`). Copy and media selection were not reviewed again; see `ux-clarity-ch1-4-2026-11-23.md` for those.

## Verdict

The frame holds: on every content page the title, the foot strip and the controls are where the last page left them, nothing on a main page is cut off or overlapping, and the set now reads as one system. What the standard has not solved is thin content: fixed slots are filled with one sentence or one figure, so several pages are framed emptiness, and the Detail sheet still hides about half of what it holds behind a hard clip.

## P1: broken or misleading

**P1-1. The Detail sheet clips its content mid-line, top and bottom, with no cue that there is more.**
- `shots/09-beat-2.4-place--detail-sheet.png` (and `-hc`): the right column ends on half a line, "Darshan on festival days As per schedule", sliced at y 980 by the Close bar. Measured live, the scroll area is 520 px tall and the content 904 px: 42% is out of sight. The only cue is a 6 px brass scrollbar at x 1910, the last pixels of the screen.
- Live, tapping the 'Dwaravati' panel on 2.2 opens the sheet already scrolled to that section. The facts column scrolls with the body, so it opens on "Rajagopalaswami Temple" with its label cut off above it, and the body ends on a sliced bullet ("Kunja Bhavanam, which accommodates..."). Scrolled to the end on 2.4, the left column is a thumbnail sliced under the header and 350 px of nothing, while the right column carries on.
- A standing visitor does not hunt for a scrollbar. Half of "Read the story" is never read, and what is seen looks like a rendering fault.
- Change: (1) make the sheet a fixed height, from y 108 to the foot of the screen, on every beat (today it starts at y 285 on 2.4 and y 368 on 1.2); that gives the scroll area about 180 px more. (2) Pin the facts column: only the body column scrolls; if the facts are taller than the area, they scroll on their own. (3) Fade the last 48 px of each scrolling column into `surface-raised`, and the first 48 px once scrolled. (4) While there is more below, show a 72 px round "More" icon button (chevron down) at the right of the Close bar that scrolls one screenful; remove it at the end.

## P2: clearly worse than it should be

**P2-1. Madhuvanam and Gokulam: a full-height column or panel holding one line.**
- `shots/11-branch-madhuvanam-place.png`: right of the photograph there is one two-line sentence at y 245 to 310 and then nothing to y 960, across 850 px. More than half the stage is empty maroon.
- `shots/12-branch-gokulam-place.png`: the counter panel is 726 x 352 and holds "ABOUT / 80 / cows and calves" in its top-left 150 x 110. The rest of the frame is empty, and 180 px of nothing separates it from the "Animal Welfare" plate above.
- These look unfinished, not quiet. A frame round emptiness says "something failed to load".
- Change, Madhuvanam: set the standfirst at `text-title` (31 px) and centre it vertically against the photograph, with a `LampRule align="start"` above it, as the Opener does; this page is a poster with a picture, not a Place page with missing panels. Change, Gokulam: drop the panel frame; set the figure as `numeral.large` (84 px) with "about" and "cows and calves" on its baseline, directly under the standfirst, then the "See also" plate. No bordered slot for a single figure anywhere: a panel needs at least three lines of content to earn a frame.

**P2-2. 2.2: three half-empty panels over a 250 px void filled with a rule.**
- `shots/07-beat-2.2-index.png`: the panels end at y 745; from there to the foot strip at y 996 there is only a lamp rule at y 868, used as filler. Inside each panel the lower 190 px is empty apart from a chevron.
- The page reads as the top half of a page. The eye lands on "Three days" and then falls into nothing.
- Change: give the panels the whole body (646 px) and use the height: key phrase at `numeral.large` (84 px), then the section heading from content in `text-title` ("Sri Rama in Maharanyam", "The land called 'Dwaravati'", "Rishis beneath the ashram"), then the sentence at `text-body-lg`, chevron at the foot. Remove the lamp rule.

**P2-3. 1.2: the first page about Sri Swamiji says nothing, and a third of it is empty.**
- `shots/02-beat-1.2-place.png`: a name, a photograph and three doors that all lead out of the chapter (checked live: to Madhuvanam in chapter 2, to chapter 6, to chapter 7). No sentence. The standfirst band is empty; the right column is empty from y 644 to 964; a 120 px band under the caption is empty across the whole width. The three doors are 124, 112 and 112 px tall, so the stack looks hand-placed.
- A visitor who does not press "Read the story" learns nothing here about who this is.
- Change: put the feature's standfirst in the standfirst band under the title (it then matches 1.5, 2.2 and 2.3). Make the three doors one height (124 px, or clamp the first label to one line). Under them, in the free 320 px, set the first two sentences of the sheet body ("Spiritual discourses are conducted by Sri Swamiji and his disciples in different parts of the world." is already in content).

**P2-4. 2.4: the hall, the subject of the chapter, has the smallest photograph in the scope.**
- `shots/09-beat-2.4-place.png`: the picture is 398 x 264. On the screen before, the plan card shows the same hall at 550 x 320 (`shots/08-beat-2.3-index.png`), so "Step inside" makes the hall shrink. From two metres the eye lands on the title, then "2006"; the photograph is third. Its two-line caption repeats the title and subtitle word for word.
- Light is supposed to be the hierarchy; here the brightest object is a thumbnail.
- Change: on a compact Place page drop the caption when it only restates title and subtitle, keep the enlarge mark at the frame's lower right corner, and give the photograph five columns: about 492 x 328, half as large again. The text column moves to x 1021, which also lines it up with 2.5 (see P2-6).

**P2-5. 2.1: the opener's photograph has no caption, and its enlarge mark is on the picture, top left.**
- `shots/06-beat-2.1-opener.png`: the picture fills the right half and nothing says what it is. The Lightbox knows ("Madhuri Sakhi Sametha Sri Premika Varadan"). 1.1 captions its picture (`shots/01-beat-1.1-opener.png`).
- The enlarge mark sits at (1024, 138), on the feathered left edge of the photograph and 54 px under the top bar; on every other page it is below the picture at the right. A visitor who has learnt the mark on 1.1 will not find it here, and the design rule is that no ornament sits on a photograph.
- Change: in the left column, 24 px under the standfirst, add a caption line in `caption` style with the Lightbox caption, and put the enlarge mark at the end of that line. Remove the mark from the photograph.

**P2-6. Place pages do not share a text column, and the upright photographs float off the left edge.**
- The standfirst starts at x 896 on 2.4 (`shots/09`), x 1021 on 2.5 and Madhuvanam (`shots/10`, `shots/11`) and x 1146 on Gokulam and the doors of 1.2 (`shots/12`, `shots/02`). Paging 2.4, 2.5, Gokulam, the text jumps right twice.
- On 2.5 and Madhuvanam the upright photograph is centred in its five columns: the frame starts at x 470 and the caption at x 490, while the title above starts at x 396. Every other page hangs title, photograph and caption from one left edge.
- The standard promises "found in the same place"; this is the one place where it is visibly not so.
- Change: left-align the upright photograph and its caption to x 396. Fix the text column of every Place page at one of two edges only: x 1021 (photograph of four or five columns) or x 1146 (six columns).

**P2-7. 1.5: "56 8" reads as 568, and the numerals do not line up across the cards.**
- `shots/05-beat-1.5-index.png` (and `-hc`): on the Namadwaars card "56" and "8" stand 20 px apart in the same 60 px face. Activities ("7", "50") has the same problem less severely. Where a title wraps to two lines (Madhurapuri Ashram, The Path of Love) the numeral starts 40 px lower than on its neighbours, and below the figures every card is empty for 150 to 250 px down to a lone chevron.
- A figure misread at a distance is worse than no figure.
- Change: stack the figures, one per row, each with its label to the right on the numeral's baseline ("56 centres" / "8 countries"). Reserve two title lines on every card so the first numeral starts at the same y on all six. This uses the empty lower half and removes both faults.

**P2-8. 2.3: the "Step inside" plate moves with the text and nearly leaves the card.**
- Live, selecting Sri Kalyanasrinivasa Perumal Temple: the plate sits at y 886 to 958 in a card that ends at y 962, 4 px from the border where the padding everywhere else is 24. For the other places it sits at y 865 to 937 (`shots/08-beat-2.3-index.png`). The plate a visitor aims for is not in a fixed place and, in the longest case, looks about to overflow.
- Change: pin the plate to the foot of the card (24 px above the border, y 866 to 938) for every place, and clamp the description to three lines with the rest left to the page it opens. Give the two link plates of the thin places ("Anna Dhaanam", "Veda Patasalas") the same position.

**P2-9. Branch pages count nine places and visit two; their dots look like the tappable ones and are not.**
- `shots/11-branch-madhuvanam-place.png`, `shots/12-branch-gokulam-place.png`: "Place 2 of 9", Next place "Gokulam", then "Place 7 of 9", then plain "Next: Bhagavata Bhavanam", which leaves the sequence. Nine dots, some hollow, some filled, one small and filled; nothing explains them. Checked live: these dots are not controls, while the five dots in the same position on spine beats are 64 px buttons.
- The counter tells a visitor there are seven more pages to turn; there is one.
- Change: on branch pages remove the dot row and print the counter only, counted over the pages that exist ("Place 1 of 2"); or, if nine is kept, make each filled dot a 64 px button to its page and drop the hollow ones. Label the last Next "Back to the tour: Bhagavata Bhavanam".

**P2-10. The Close control is in three places.**
- Detail sheet: bottom left at x 397 (`shots/09-...--detail-sheet.png`). Lightbox with one photograph: bottom centre at x 882 (`shots/09-...--lightbox.png`). Lightbox with several photographs (live, 1.2 and 2.1): pushed right to x 1112 by the pager.
- The way back should be found without looking. Bottom left is also where Previous and Back stand in the foot strip.
- Change: put the Lightbox Close plate at x 396, y 996, the same box as the sheet's Close and the strip's Previous. Centre the pager ("Photograph 2 of 2" with its two round buttons) on its own.

## P3: polish

- **Sheet title doubles the page title.** `shots/09-...--detail-sheet.png`: the dimmed "Bhagavata Bhavanam / The ashram satsang hall" at y 185 and the lit one at y 377 are both legible. The fixed full-height sheet of P1-1 removes this.
- **2.4 details** (`shots/09-beat-2.4-place.png`): the tracked-capital label "SRI SWAMIJI'S POOJA MOORTHI (SACRED / IDOL)" wraps inside its gloss (flagged on 23 November, still there; gloss the value line instead). The right column is empty from y 460 to 600. The festival thread's right-hand line runs 40 px past its last bead. The kirtan bar, the infographic of the page, is 12 px thick; make it 20.
- **2.3 plan** (`shots/08-beat-2.3-index.png`): the plan frame starts at x 420, 24 px inside the title's edge; align it to 396. The touch boxes of the top row overlap by about 40 px (Madhuvanam 403 to 639, Kunja Bhavanam 598 to 834, Gokulam from 798); narrow them to the label width plus 16 px. Filled and outlined lamps still have no key; one line beside "A sketch, not to scale": "Filled lamp: a page to visit". A place without a photograph shows a 120 px icon in a 550 x 320 well; use a third-height well for those.
- **2.5** (`shots/10-beat-2.5-place.png`): 290 px of nothing between the standfirst and the Gokulam tile; move the tile up to sit 24 px under the standfirst, or set the standfirst at `text-title`.
- **Statement screens order their parts differently.** 1.3 (`shots/03`) runs kicker, statement, rule, sentence; 1.4 (`shots/04`) runs title, sentence, rule, statement, and its 60 px cream title competes with the gold lines below. Use the 1.3 order on both: a kicker "GLOBAL ORGANISATION FOR DIVINITY", the four gold lines, the rule, the sentence.
- **Top bar.** The three 72 px plates stand in an 84 px bar with 6 px above and below, so they look wedged in; and in high contrast "Contrast: high" is shorter, so Home and Map move 41 px left (`shots/05-beat-1.5-index-hc.png` against `shots/05-beat-1.5-index.png`). Give the Contrast plate a fixed width. Home sits in the top right corner, the hardest reach on a large panel; the rail's foot (y 936 to 1080) is empty and could hold it.
- **Rail flame.** The active chapter's flame is filled on the opener (`shots/01`) and hollow on every later beat (`shots/02`); a state with no meaning a visitor can read. Keep it filled for the active chapter.
- **Portrait twice.** On the attract cover and on 1.1 (`shots/00-attract.png`, `shots/01-beat-1.1-opener.png`) the corner medallion repeats the large portrait beside it. Hide the medallion on those two only, if the owner agrees.
- **Motion.** After the first touch the screen is fully blank for a moment (frame at about 450 ms) before the shell lights; cross-fade so something is always on screen. On 2.3 and 2.4 nothing moved in 18 s of watching: no plan tour, no bar growing. Until the 45 s prompt the pages are still.
- **Lightbox sharpness.** The hall photograph on 2.4 is served from a 732 px file and shown 952 px wide, and it is soft (`shots/09-...--lightbox.png`). Show it at its own size or build a larger derivative. Other lightbox pictures are at or under native size.
- **1.2 door lands oddly.** "Divine compositions: Madhurageetham" opens chapter 6 on "For students and children", with the Madhurageetham Festival selected. The door promised compositions and delivers a school competition.

## What works and should be kept

1. **The header band and the foot strip.** Measured live on all seven content pages: title at x 396, y 150 to 216, 60 px, with or without a kicker; Previous, Read the story, the dots and Next in one place; every plate 72 px and every dot a 64 px target. Paging through, the eye stays put. The inline gold subtitle beside the title ("Bhagavata Bhavanam  The ashram satsang hall") is the best single piece of typography in the set.
2. **Touch behaviour.** The whole photograph and its caption are one button, so the 44 px enlarge mark never has to be hit. A pressed card shrinks and lights. The sheet closes by its plate, a tap outside and a drag down; a swipe turns the beat; after stepping through a door, Back becomes the filled plate. The idle prompt ("Touch to continue" in a draining ring) is clear and calm.
3. **The poster screens and the plan.** The attract cover and its Mahamantra scene, the 1.1 opener and the 1.3 statement are legible from across a hall and the "Touch to explore" plate cannot be missed. On 2.3 the plan with its card (coral ring on the lamp, lit label, picture and plate in the card) is the most inviting screen in the two chapters.

## Could not assess

- Real touch hardware, finger reach on the actual panel, and glare on a dark theme in daylight.
- The idle reset at its real 45 s and 60 s thresholds (only `?idle=4,10` was run), and the full length of the attract loop (four scenes seen in 35 s).
- Whether entry sequences exist and were simply finished before the first capture at 500 ms.
- The Map button and overlay (out of scope), and the chapter 6 and 7 pages the 1.2 doors lead to, beyond where they land.
- Audio, if any.
