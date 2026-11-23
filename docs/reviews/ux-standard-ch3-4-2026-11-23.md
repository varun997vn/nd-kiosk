# Layout-standard review, chapters 3 and 4 (2026-11-23)

Scope: beats 3.1 to 3.5 and the eight institution branch pages, beats 4.1 to 4.8 and the five activity branch pages, and the patasala sheet (`shots/13` to `shots/38`). Every standard-contrast screenshot in that range was opened; high contrast was sampled on five (`15`, `18`, `27`, `28`, `29` `-hc`). Checked live at 1920x1080 against `http://localhost:4173/`: paging through all eight institution pages with Next, the 3.2 grid to a place and back, the 3.4 Lightbox, the Thirunangur sheet scrolled to its foot, and the 4.4 card stepped to work 25.

## Verdict

The frame holds: the title, the foot strip and the panel edges are in the same place on every page, nothing is cut by the foot strip any more, and the portrait Place pages are the best screens in the kiosk. Inside the frame the pages do not yet read as one system, because the header is filled four different ways, the compact arrangement makes the photograph the smallest thing on the page, and fixed-size panels are drawn around one line of content; and the branch counter now tells a visitor they skipped places.

## P1: broken or misleading

**P1-1. The branch counter skips numbers, so Next appears to jump over places.**
- Seen: `shots/18-...png` reads "Place 1 of 10"; its Next plate is "YogiRamsuratkumar Nama Ashram", and that page (`shots/19-...png`) reads "Place 4 of 10". Confirmed live: 1, 4, 5, 6, 7, 8, 9, 10, then "Year by year". Chapter 4 does the same with no noun: `shots/34` "3 of 11", then 5, 6, 8, 10 (`shots/35` to `shots/38`), then Next goes to "Veda Patasalas". The row of dots mixes filled and hollow dots with no key (the hollow ones are the spine beats, which a visitor cannot know).
- Why it matters: a visitor who pressed "Next place" on place 1 and lands on place 4 concludes the kiosk skipped two, and it did: Kanyakumari Sri Jaya Hanuman and Chaitanya Kuteeram are never reached by this route. In chapter 4 six of the eleven are skipped. The previous review asked for the count to match the index; the count now matches, the path does not.
- Change: make "Next place" walk the index in card order, passing through the spine beats (1, 2 = beat 3.4, 3 = beat 3.5, 4 ...), and show the same "Place n of 10" counter and "All 10 places" back plate on 3.4 and 3.5 when they are reached this way. If the spine beats must stay out of the branch walk, count only what the walk visits ("Place 1 of 8", back plate "All places") and draw eight dots of one kind. Do the same in chapter 4 and give its counter a noun ("Activity 3 of 11").

## P2: clearly worse than it should be

**P2-1. The Place header is filled four different ways across thirteen consecutive pages.**
- Seen, paging in order: kicker only (`shots/18`, `shots/34`); gold subtitle beside the title only (`shots/19`, `20`, `21`, `22`, and beats `shots/17`, `30`, `31`); both, saying the same thing twice (`shots/24`: kicker "VRINDAVAN, UTTAR PRADESH", subtitle "Vrindavan (U.P.)"; `shots/25`: "KANGEYAM, TAMIL NADU", "Olapalayam, Kangeyam"); kicker plus a slogan as subtitle (`shots/23`: "Serenity Greets at Bengaluru"); neither (`shots/35`, `36`, `37`, `38`). The subtitle is sometimes a town, sometimes a description ("Cow protection (Go Samrakshana)"), sometimes a repeat of the standfirst (`shots/31`: "Fully charitable medical centres in rural areas" directly above "Fully charitable medical centres serve rural areas...").
- Why it matters: the title is fixed, so the eye notices everything around it changing. On the two pages that carry both, a third of the header is a repeated place name.
- Change: one rule for every Place page. Kicker = where (town, state) whenever the content has a place; nothing beside the title. Move descriptive subtitles ("Serenity Greets at Bengaluru", "Cow protection (Go Samrakshana)") out of the band, or drop them where the standfirst already says it (`shots/31`, `shots/30`).

**P2-2. Sri Niketan uses a third arrangement.**
- Seen: `shots/24-branch-sri-niketan-place.png`. The standfirst sits under the title at full width, so the body starts 82 px lower than on every other Place page (photograph top at y 346; y 240 or 264 on the others, measured live). Timings is a full-width panel with a five-tick dial ("Midnight, 6 am, Noon, 6 pm, Midnight") and label and hours on one line; on `shots/16`, `17`, `18`, `23` the dial has three ticks and two lines.
- Why it matters: it is page 9 of 10 in a run where the photograph and standfirst have been in the same two places eight times.
- Change: put the standfirst beside the photograph as on `shots/20` (large, upright), and use one dial. The five-tick dial is the better one (a visitor can read "6 am" off it); adopt it on the other four.

**P2-3. In the compact arrangement the photograph is the smallest thing on the page and a dead band sits beside it.**
- Seen: the hero is 396 x 264 on `shots/18`, `shots/21` and `shots/17`, 347 x 285 on `shots/23` (measured live); the cards on the 3.2 index are 275 x 197, so a visitor who touched a card gets a picture barely larger. To its right the standfirst takes two lines and the column is then empty down to the panel row: about y 420 to 600 on `shots/18`, y 310 to 600 across 975 px on `shots/23` and on `shots/31`, y 440 to 600 on `shots/30`, y 350 to 600 on `shots/35`. The eye lands on the "2002" numeral or on an empty panel, not on the place.
- Why it matters: DESIGN.md's own rule is that the photograph is the brightest thing on the screen. On these pages it is a thumbnail, and the largest area on screen is unlit maroon.
- Change: give the compact photograph six columns of the top half (3:2 gives about 528 x 352 in the 352 px row) and the text the other six; stack the fact rows and the See also plate under the standfirst so the column is filled from the top. Where a page has one panel or none worth a half-height row, use the large arrangement.

**P2-4. Fixed-size panels drawn round one line of content read as missing content.**
- Seen: Timings holds one dial and is then empty for 150 px on `shots/16`, `shots/18`, `shots/23`. The date panel holds a year and one line in a 725 x 350 or 850 x 350 box on `shots/19` and `shots/20`, and in a full-width box on `shots/34` (where its line repeats the standfirst). Counters on `shots/30` end at y 860 in a panel that runs to y 967. Kalattipet on `shots/33` is empty below y 630; the "Sanitation" column on `shots/37` is one sentence in a 440 px tall column; Dates on `shots/17` is empty below y 860.
- Why it matters: a bordered, lit box promises content. Six or seven half-empty boxes in a row look like placeholders that were meant to be filled.
- Change: let a panel that holds a single fact (one date, one dial) take the one-third row step, and give the freed rows to the photograph (see P2-3). On the thin pages (`shots/19`, `20`) set the date as a fact row under the others ("ESTABLISHED / 3 August 2014") and drop the panel. On `shots/33` set both village lists in two columns of equal length and move "See these at work" to a band across both panels.

**P2-5. Two panels hold a lone strip of thumbnails in a field of empty maroon.**
- Seen: `shots/38-branch-annadhaanam-place.png`: the right panel (600 x 350) contains one 212 px thumbnail in its top-left corner and nothing else, no label, no enlarge mark. `shots/21-branch-premika-vidya-kendra-place.png`: three thumbnails occupy the left 60% of an 1100 x 350 panel, the rest is empty, no label, no enlarge mark. Live, each thumbnail is a 212 x 146 button that opens the Lightbox.
- Why it matters: it reads as "the other pictures failed to load", and nothing says these pictures can be touched while the hero beside them carries the mark.
- Change: on `shots/21` (the museum is the story) drop the panel border, enlarge the three to fill the row (three at about 350 x 233) under a kicker "MORE PHOTOGRAPHS", each with the enlarge mark. On `shots/38` remove the panel and let the hero's Lightbox carry the second picture ("Photograph 1 of 2" already tells the visitor).

**P2-6. 4.3: the seven columns are cramped where they have text and empty where they do not.**
- Seen: `shots/28-beat-4.3-timeline.png`. "Madhurapuri" is 191 px wide in a 201 px column: 5 px from each border (measured live; "Thirunangur" 8 px, "Vedaranyam" 9 px), inside a declared 12 px padding. In the Thirunangur column the four-line school name runs straight into the four-line subject list with a 16 px gap and the same size, told apart only by colour. In the other six columns there is a blank of about 100 px between school name and subjects. "Founding date not stated." and "Number of students not stated." are still printed.
- Why it matters: this is the chapter's central infographic and the town names, its largest words, touch the frames.
- Change: set the town at `text-body-lg` in the display face (about 155 px for "Madhurapuri"); put a hairline under the school name and start the subjects directly beneath it in every column, so the slack gathers in one place above the unit chart; print nothing where a date or a count is absent (keep the hollow tick for Senganoor).

**P2-7. 4.4: the filter legend is the heaviest thing above the chart, and the track slices its ends.**
- Seen: `shots/29-beat-4.4-timeline.png`. The first chip is 651 px wide on two lines ("Kumbhabhishekam (ceremony that consecrates or renews a temple)"), which squeezes "Other works" and the "SHOW ONLY" label onto two lines each. At rest the track ends on half a year: "200" and a ghost lamp at the right edge; live at work 25, "03" and half a lamp on the left and "20" on the right. "1998" on the overview strip sits on the window's left border. The card on the right is empty from y 670 to y 870.
- Why it matters: a visitor reads the chips before the chart and gets a dictionary entry; the sliced numerals look like a rendering fault.
- Change: label the chip "Kumbhabhishekam" only, and print the gloss once in the card under the work type, where there is 200 px of room. Rest and snap the track on whole year columns, with the fade starting outside the last whole label. Inset the overview labels 8 px.

**P2-8. Patasala sheet: the photographs are below the fold and nothing says so.**
- Seen: `shots/28-beat-4.3-timeline--patasala-sheet.png`: the last bullet is cut mid-line at the sheet foot (y 980), and the only scroll cue is a 4 px bar at the far right edge (x 1910). Live, the Thirunangur sheet scrolls 217 px further to two thumbnails with no enlarge mark. The right column (430 px wide) holds two small fact rows and is empty below y 700. "Yajur Veda" and "Sama Veda" are bordered boxes that look pressable and are not.
- Why it matters: most visitors will not discover the photographs, and the cut line looks clipped, not scrollable.
- Change: put the thumbnails in the right column under Teachers, where they are visible on opening. Fade the last 48 px of the text column and show a "More" chevron when there is more below. Set the subjects as a plain fact row ("TAUGHT / Yajur Veda, Sama Veda").

**P2-9. Read-only items are drawn as boxes with borders.**
- Seen: `shots/34` ("Tamil compositions of legendary composers", "Thiruvarutpa" ...), `shots/36` (six boxed sentences under "What is provided"), `shots/38` (three boxed koodam names), and the sheet above. Carried over from the 23 November clarity review, unchanged.
- Why it matters: brass-edged rectangles the height of a control invite a press that does nothing; on `shots/36` a visitor can press six times with no response.
- Change: set them as bulleted lines, as `shots/35` and `shots/33` already do.

**P2-10. 4.2: the standfirst is in the twelfth card slot, and four cards are niches.**
- Seen: `shots/27-beat-4.2-index.png`. The page's standfirst is a six-line column 190 px wide at the lower right (x 1662, y 695 to 905), where the twelfth card would be; it is read last and looks like a card that lost its frame. Four of eleven cards show the empty niche. On "Renovation and Maintenance of Ancient Temples" the figure "50 completed works" ends 16 px from the chevron on the same line.
- Why it matters: the sentence that explains the grid is in the place the eye reaches last; a third of the grid looks unloaded (4.1, `shots/26`, still has two niches of nine under "TOUCH A PHOTOGRAPH").
- Change: put the standfirst in the header's standfirst line, as on `shots/28`, `29` and `33`, and leave the twelfth slot empty. Give pictureless cards a text-only face until the slot is filled, and build the 4.1 mosaic from the seven filled tiles. Reserve the chevron's row so a three-line title cannot push the figure into it.

**P2-11. Footer: the way back changes meaning, and the Previous arrow is squashed.**
- Seen live: on 3.2, touching "Kanyakumari Sri Jaya Hanuman" opens beat 3.4; its back plate is "Previous", which goes to "Year by year", a page the visitor has not seen, not back to the grid. Touching "Sri Niketan" gives "All 10 places", which does return to the grid. On `shots/28` to `shots/32` the arrow in the Previous plate is 11 x 24 px (measured), about half its size on `shots/27` and `shots/33`.
- Why it matters: the same gesture (touch a card) gives two different ways back, and one of them loses the visitor's place.
- Change: when a spine beat is entered from an index card, label the back plate "All 10 places" and return to the index. Give the arrow `shrink-0`.

## P3: polish

- Photograph frames are of three kinds on Place pages: plinth frame with mat (`shots/16`, `19`, `20`, `22`, `24`, `36`), plain mat (`shots/17`, `18`, `21`, `30`, `31`, `35`, `38`), and no mat at all on the two cut-outs (`shots/23`; `shots/25`, where the plinth corners hang on a bare edge). Give the cut-outs the same mat; on `shots/25` crop the top 40% of flat gradient.
- 3.3 `shots/15`: the standfirst is right-aligned in the header band, the only page that puts it there; set it under the title. The lower-left quarter (2002 to 2006, y 530 to 790) is empty while five labels crowd the right. "Chaitanya Kuteeram / Chaitanya Kuteeram inaugurated" says the name twice; the upper five lamps have no event word. Event lines are 19 px, centred, three lines deep.
- Repeats that the new fixed slots make more visible: "24 feet tall" three times on `shots/16`; "1st Sunday of every November" twice on `shots/32`; "UNIQUE FEATURE" repeating the standfirst on `shots/19`; "WHERE" repeating it on `shots/20`.
- `shots/18`: the rule beside the second Festivals column runs 100 px past its last item; "Vaishnava Ekadasis" ends 20 px above the panel edge. Balance the two columns five and four.
- `shots/35` and `shots/36`: no caption, so the enlarge mark floats alone under the frame. `shots/35`: the Fraunces ampersand in "Agro & Social Forestry" still reads as a swirl.
- `shots/23` and `shots/31` Dates panels: centred 19 px text five and six lines deep in 190 px columns ("Kumbhabhishekam (ceremony that consecrates or renews a temple) performed"). Left-align, and keep the gloss out of the narrow column.
- `shots/32`: the caption and enlarge mark sit 40 px below and outside the circle, detached from it; the circular crop cuts the rally at both sides, the one place a Place-family photograph is not whole.
- `shots/13`: the enlarge mark floats on the faded edge of the photograph at the top (x 1024, y 138), far from the hand and from any caption; put it at the lower right of the picture.
- `shots/37`: "and 3 more in Read the story" is 19 px running text naming a button at the foot of a tall column; make the line a control or drop it.
- Captions are 19 px regular in `ink-muted` (measured): within the rules, but the faintest text on every Place page at two metres. Consider weight 500.

## Three things to keep

1. **The header and the foot strip.** The title is at the same x and baseline on every content page (measured identical on nine consecutive pages), and the foot strip always reads back plate, Read the story, 64 px dots, brass Next plate naming where it goes. A visitor learns it once.
2. **The large arrangement with an upright photograph** (`shots/16`, `shots/20`, `shots/36`): the picture is whole, framed, the brightest thing on the screen, and the text beside it is short. This is the model for the rest.
3. **3.2 and 3.3 as rebuilt** (`shots/14`, `shots/15`): ten even cards with a chevron each and plain place lines; a timeline whose selected lamp, pointer and detail card are all visible together and clear of the foot strip. The Lightbox (checked live) is equally clean: one picture, a count, one Close.

## Could not assess

- Real touch hardware: press feedback under a finger, drag and fling on the 4.4 track, dragging a sheet closed, reach at the top of a tall panel.
- Daylight legibility on the actual display.
- Entrance sequences, idle behaviour and the attract return: every page was viewed with `still=1`, except one live pass through 3.2.
- High contrast beyond the five `-hc` shots opened; nothing in those five differed in layout from the standard set.
- Whether any copy or figure is correct; this review reads layout only.
