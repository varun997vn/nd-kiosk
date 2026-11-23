# Clarity review, chapters 1 to 4 (2026-11-23)

Scope: beats 1.1 to 4.8, their branch pages and the three overlay shots (`shots/01` to `shots/38`), judged as a first-time member of the public would read them. Screenshots are from the 10:33 build; five interactions were checked live at 1920x1080 against `http://localhost:4173/`.

## Verdict

The gloss pass works where it lands on a standfirst or a counter, and the figures on 1.5, 4.3 and 4.4 now say what they count. It is undone in four places: "the book" is still on three chapter 1 screens, two glosses say something wrong, the 3.3 detail card runs under the foot strip, and one branch page opens on a hero-sized empty niche.

## P1: a visitor would misread or be stuck

**P1-1. "The book" is still on three screens of chapter 1.**
- 1.3, `shots/03-beat-1.3-statement.png`: "Nama Kirtan, the chanting of the Mahamantra, is heard in every ashram, temple and Namadwaar **in this book**."
- 1.4, `shots/04-beat-1.4-statement.png`: "The satsangs, workshops and service **described in this book** are carried out under the name Global Organisation for Divinity, or GOD."
- 1.5, `shots/05-beat-1.5-index.png`: "**The book gives** Bhagavata Dharma a second name, The Path of Love."
- A standing visitor has no book. These are the standfirsts of `content/en/features/the-master-and-the-name/{mahamantra-and-nama-kirtan,global-organisation-for-divinity,the-meaning-of-the-path-of-love,sri-swamiji}.yaml` (the fourth, "The institutions and activities in this book are inspired by...", and the GOD bullet "...one of the registered trusts named in this book" will surface in Read the story).
- Fix: reword without the book: "...is heard in every ashram, temple and Namadwaar."; "The satsangs, workshops and service are carried out under the name Global Organisation for Divinity, or GOD."; "Bhagavata Dharma has a second name: The Path of Love."; "...one of the registered trusts."

**P1-2. The gloss on "Kirtan" contradicts the kiosk's own definition of Nama Kirtan.**
- 1.3 defines it: "Nama Kirtan, the chanting of the Mahamantra". Two screens later, 2.3 (`shots/08-beat-2.3-index.png`) prints "Nama Kirtan **(devotional singing)**"; so do 2.4 (`shots/09-beat-2.4-place.png`, "Mahamantra kirtan (devotional singing)", twice), the YogiRamsuratkumar branch (`shots/19-...png`, twice) and Keerthanavali (`shots/20-...png`).
- The visitor is told two different things about the central practice of the whole kiosk.
- Fix: in `content/en/glossary.yaml` add the compounds ahead of the bare word so they win: `Nama Kirtan` and `Mahamantra kirtan` with the 1.3 wording ("chanting of the Mahamantra" / "chanting of the divine Name", needsReview). Keep "devotional singing" for a bare "kirtan" only. Where the sentence already explains it, print no gloss.

**P1-3. "Vaikunta Ekadasi (the 11th day of each lunar fortnight)" is wrong for a single named festival.**
- Sri Kalyanasrinivasa Perumal Temple branch, `shots/18-branch-sri-kalyanasrinivasa-perumal-temple-place.png`, Festivals: "Vaikunta Ekadasi (the 11th day of each lunar fortnight)", while the generic "Vaishnava Ekadasis" two rows below has no gloss. The gloss also runs to four lines in that narrow column.
- Fix: do not gloss "Ekadasi" when it is the second word of a festival name (exclude "Vaikunta Ekadasi"); let the gloss fall on "Vaishnava Ekadasis" as it does on 2.4 and Sri Niketan.

**P1-4. 3.3: the detail card runs under the foot strip.**
- `shots/15-beat-3.3-timeline.png`. Measured live: the card's photograph occupies y 841 to 1015; the Previous plate starts at y 996 and sits on the photograph's lower-left corner; the progress dots and "3 of 5" sit on the card's bottom edge. Above it, the lower event labels ("Chaitanya Kuteeram inaugurated", "Kumbhabhishekham", "Seetha Rama Hall", "Sri Premika Jagannatha Prasada Koodam") end at y 815 and the card starts at y 820.
- It reads as a broken layout on the screen that explains the whole chapter.
- Fix: cap the card at 150 px (thumbnail 200x130, one line of date, one of title, one of event) so it ends by y 980, and pull the lower row of lamps up 20 px; or drop the thumbnail from the card.

**P1-5. Deiva Tamizh Isai Vizha opens on a hero-sized empty niche in a plinth frame.**
- `shots/34-branch-deiva-tamizh-isai-vizha-place.png`: a 720x480 unlit niche inside the full ornamental frame is the largest thing on the screen. Wordless, it now reads as "the picture failed to load".
- Fix: when a Place hero slot is unfilled, do not draw the framed hero; use the pictureless layout already used by `sanitation-and-water` (title and standfirst full width, panels beneath). Same rule for any future unfilled hero.

## P2: unclear or untidy

**P2-1. "Place 1 of 8" under a button that says "All 10 places".**
- All eight Institutions branch pages, e.g. `shots/18-...png` to `shots/25-...png`: back plate "All 10 places", counter "Place 1 of 8". The other two places are beats 3.4 and 3.5, which the visitor cannot know.
- Same pattern in chapter 4: "All activities" (eleven cards on 4.2) beside a bare "1 of 5" (`shots/34` to `shots/38`), and in chapter 2 "Place 1 of 2" when the plan shows nine places (`shots/11`, `shots/12`).
- Fix: either count against the index the visitor came from ("Place 3 of 10", ordering the sequence as the cards are ordered and passing through 3.4 and 3.5), or drop the counter on branch pages and keep only "Next place".

**P2-2. Words still unexplained where they carry the sentence.** (Not in `glossary.yaml`; glosses would be needsReview.)
- "Namadwaar": 1.3 standfirst, chapter rail "Namadwaars", 3.2 card and `shots/25-...png` "a Namadwaar where Hanumanji is the presiding deity". Never explained before chapter 5.
- "kutir": 1.2 `shots/02-beat-1.2-place.png` "Madhuvanam, a kutir inside Madhurapuri Ashram"; `shots/11-branch-madhuvanam-place.png` "Sri Swamiji's Kutir", "the beautiful kutir Madhuvanam".
- "Nama": 2.5 `shots/10-beat-2.5-place.png` "consecrated above crores (1 crore is 10 million) of Nama written by devotees".
- "Bhagavata Dharma": 2.3 standfirst, and the 2.4 sheet "Daily pooja as per Bhagavata Dharma" (1.5 gives its second name but a visitor entering at chapter 2 has not seen it).
- "mutts and mandirs": 4.4 `shots/29-beat-4.4-timeline.png` "50 completed works at temples, mutts and mandirs".
- "kalasam", "vimaanam": `shots/23-...png` "a gold-plated kalasam on an Oriya style vimaanam".
- "Adhishtanam": `shots/19-...png` "near Sri Bodhendral's Adhishtanam".
- "Mahatmas": 2.2 `shots/07-beat-2.2-index.png` "Mahatmas say, even today...".
- "Koil", "Divyadesams": `shots/35-branch-flora-and-fauna-place.png` "Sivan Koil, Perumal Koil and Goshala at Senganoor", "Divyadesams at Thirunangur".
- "Durbar", "pooja moorthi", "jhoola", "mantap": 2.4 sheet `shots/09-beat-2.4-place--detail-sheet.png`, second paragraph.
- "Jayanti Mahotsav", "Itihasas and Puranas": `shots/28-beat-4.3-timeline--patasala-sheet.png`.
- "Thirunakshatram", "Aradhana", "Moolam Star", "Sravanam star", "Purattasi": festival lists on `shots/09`, `shots/16`, `shots/17`, `shots/18`, `shots/23`.
- Fix: add glossary entries for the first eight groups at least (kutir, Namadwaar, Nama, Bhagavata Dharma, mutt/mandir, kalasam, vimaanam, Adhishtanam, Mahatmas, Koil), owner to approve the wording. For 2.5, reword the kiosk's standfirst rather than gloss twice (see P2-4).

**P2-3. The gloss is not applied on several kinds of line, so the same word is explained on one screen and bare on the next.**
- Statement standfirst: 1.4 "The **satsangs**, workshops and service..." (glossary has "satsangs").
- Ashram plan side panel (2.3, live, tap Kunja Bhavanam): "accommodates the Ashramites and Veda **patasala** students".
- Captions: 4.3 `shots/28-beat-4.3-timeline.png` "Sri Guruji with **adhyapaks** and **vidyarthis** from all our Vedapatashalas, Hyderabad"; 3.5 "**Satsang** at Chaitanya Kuteeram, Govindapuram".
- Sheet bullets: `shots/28-...--patasala-sheet.png` "...preserve our **Vaidhika Dharma** ... conducting Veda **parayanam**/conferences".
- Subtitles: 2.5 card and `shots/12-branch-gokulam-place.png` "The ashram **goshala**"; 2.3 and 2.4 "The ashram **satsang** hall".
- 3.3 event labels: "**Kumbhabhishekham**", "Sri Premika Jagannatha Prasada **Koodam**".
- Lists: `shots/35` "**Goshala** at Senganoor"; `shots/38-branch-annadhaanam-place.png` "Sri Sridhara Ayyaval **Annadhaanakoodam**".
- Title with no glossed line beside it: `shots/37-branch-sanitation-and-water-place.png` "Contribution to **Swacch Bhaarat**" (glossary has "Clean India" but titles are never glossed and the body does not repeat the word).
- Fix: run the gloss over captions, sheet paragraphs and bullets, the plan side panel, Statement standfirsts and 3.3 event labels. Where a title carries the only occurrence, gloss it in a sub-line under the title.

**P2-4. Glosses that read badly.**
- 3.5 `shots/17-beat-3.5-place.png`: "where Akhanda **(unbroken)** Mahamantra happens **from 6 am to 6 pm** every day" reads as a contradiction. Fix: gloss as "continuous" or drop the gloss on this line and keep it on the Timings row.
- 2.5 `shots/10-...png`: "consecrated above crores **(1 crore is 10 million)** of Nama written by devotees" stops the sentence for arithmetic and leaves "Nama" bare. Fix: reword the kiosk's standfirst so the gloss trails: "...consecrated above crores of Nama, the divine Name written out by devotees (1 crore is 10 million)", wording to be checked against the source.
- 2.4 sheet: "the ashram satsang **(spiritual gathering)** hall" splits the compound. Fix: gloss after the noun phrase ("satsang hall (hall for spiritual gatherings)") or skip the gloss when the next word is "hall".
- 2.4 sheet, right column label: "SRI SWAMIJI'S POOJA MOORTHI (SACRED / IMAGE)" wraps inside the brackets. Fix: no gloss inside tracked-capital labels; gloss the value line or the paragraph instead.
- `shots/09`, `shots/18`: "Guru Poornima (full moon)" reads as if the festival means full moon, and "Purattasi Poornima" on 3.5 is bare. Acceptable, but apply consistently.

**P2-5. The same gloss two to four times on one screen.**
- 4.5 `shots/30-beat-4.5-place.png`: "(cow shelters)" / "(cow shelter)" four times (standfirst, all three counters).
- 3.4 `shots/16-beat-3.4-place.png`: "slokas (verses)" twice, "darshan (seeing the deity)" twice.
- 2.4 `shots/09-...png`: "kirtan (devotional singing)" twice on the page and twice more in the sheet. 3.5: "Akhanda (unbroken)" twice. `shots/19`: "Nama Kirtan (devotional singing)" twice. 4.4: "Kumbhabhishekam (consecration ceremony)" on the filter chip and again on the card.
- Fix: gloss once per screen (first occurrence in reading order: standfirst, then panels left to right), not once per line. The sheet may gloss once more as it covers the page.

**P2-6. Figures and short labels that are unclear standing alone.**
- 3.4 `shots/16-...png`: "**7** consecutive weeks of darshan (seeing the deity) on a specific day of the week". It says what is counted but not whose weeks or why. Fix: use the source's own framing as the label, or remove this counter and leave the fact to Read the story.
- 4.7 `shots/32-beat-4.7-counters.png`: "MORE THAN **30** locations", "AROUND **1,000** selfless volunteers". No period: each year, or in total? Fix: if the source says, add it to the second line; if not, put both under one line, "On each Clean Up Day" or "So far", only as the source supports, otherwise leave and flag for the owner.
- 4.3 `shots/28-...png`: "Founding date not stated." and "Number of students not stated." are the kiosk's bookkeeping; "stated" by whom? Fix: print nothing in those slots (an empty date head, no dot row). Also the flames and dots have no key: add one line under the kicker, "Each flame a teacher, each dot a student".
- 4.2 `shots/27-beat-4.2-index.png`: "**3 koodams (halls)**" under "Anna Dhaanam" explains neither word's purpose; "**50 completed works**"; "**Held since 2007**" under the unexplained title "Deiva Tamizh Isai Vizha". Fix: "Food served at 3 halls"; "50 temple works completed" (as 1.5 already says); "Tamil sacred music, each December since 2007" (wording from that page's own standfirst).
- 1.5 `shots/05-...png`: "**10** places" for Institutions beside "7 places in the ashram". Fix: "10 temples, ashrams and places of learning" or "10 institutions".
- 3.2 `shots/14-beat-3.2-index.png`: the location line of one card is a slogan, "**Serenity Greets at Bengaluru**"; another is "**Vrindavan (U.P.)**". Fix: "Bengaluru, Karnataka" and "Vrindavan, Uttar Pradesh" (both already printed as kickers on the branch pages).
- 3.3 `shots/15-...png`: the five upper lamps and "2013 Sri Niketan" carry no event word although the standfirst promises "consecrated, inaugurated or established"; "Seetha Rama Hall" and "Sri Premika Jagannatha Prasada Koodam" are names without a verb. Fix: one event word under every lamp ("consecrated", "established", "hall inaugurated").
- Festival sub-lines: 2.4 "Brahmotsavam / Janmashtami", 3.4 "Pratishta (consecration) day / Mahashivaratri", "Lakshadeepam / Tamil New Year", `shots/18` "Vishu / Tamil New Year". The small second line could mean "held on", "also called" or a second festival. Fix: print it on the same line with a word, as the source supports: "Lakshadeepam, on Tamil New Year".
- 2.4 `shots/09-...png`: "Chanted every day since / **2006** / 8 November" reads year first, then day. Fix: "Chanted every day since 8 November 2006" with the year enlarged in place.
- 4.6 `shots/31-beat-4.6-place.png` and `shots/34`: "Medical camps regularly conducted **since this year**", "...in Chennai **since this year**". Fix: "Regular medical camps begin", "First held".
- `shots/37-...png`: "**and 3 more in Read the story**", "and 2 more in Read the story" names a button in running text. Fix: make the line itself the touch target ("3 more" with a chevron, opening the sheet).

**P2-7. One place or thing printed under several spellings on visitor screens.**
- "Senganoor" (3.2, 4.3, 4.8, `shots/35`, `shots/36`) and "**Senganur** Village" (`shots/38`, twice; also in the sanitation sheet).
- "**Mahanyam** Village" (`shots/36-branch-educational-support-place.png`) against "Maharanyam" everywhere else.
- "Kumbhabhishek**h**am" (3.3, `shots/23`) and "Kumbhabhishekam" (4.4).
- "Veda Patasalas" (title), "Vedapatas**h**alas" (4.3 caption), "Vedapatasalas" (`shots/35`).
- "Oushadalayam" / "Oushadalaya" and "Premika Varadan Clinic" / "Sri Premika Varadan Oushadalaya (clinic)" on 4.6: the 2018 and 2022 entries read as two different buildings.
- "Jagad**guri**" (3.5 Festivals). "Sri Swamiji", "Sri Sri Swamiji" (4.7), "Sri Guruji" (4.3 caption).
- The content files record most of these as printed that way in the source. A visitor still reads two villages and two clinics. Fix: where the line is the kiosk's own sentence (the Anna Dhaanam standfirst, 4.6 date labels, 4.4 chip) use the majority spelling; for verbatim list items and captions, ask the owner for a ruling per word and record it in the glossary file as a normalisation.

**P2-8. Half-empty picture grids.**
- 4.1 `shots/26-beat-4.1-opener.png`: two of nine mosaic tiles are niches under the instruction "TOUCH A PHOTOGRAPH".
- 4.2 `shots/27-...png`: four of eleven cards are niches (Renovation, Deiva Tamizh Isai Vizha, Sanitation, Model Villages).
- 1.5 `shots/05-...png`: the Chapter 7 card is the only niche in the row.
- Fix: 4.1, build the mosaic from the filled slots only (a 7-tile layout, or 3x2). 4.2 and 1.5, give pictureless cards a text-only face (title at the top of the card on `surface-raised`, no media box) until the slot is filled.

**P2-9. Cards that are buttons but do not look it, and the reverse.**
- 3.2 `shots/14-...png` and 4.2 `shots/27-...png`: all cards are tappable (checked live) but carry no chevron and no brass, while the cards on 1.5, 2.2, 4.3 and 4.6 have a chevron.
- 2.3 `shots/08-...png`: three plan markers are outlined with no chevron (Kunja Bhavanam, Sri Sandeepani Gurukulam, Sant Ekanatha Swami Dining Hall). They are tappable and show a short note with no "Step inside"; nothing says why they differ.
- `shots/21-branch-premika-vidya-kendra-place.png` (three thumbnails) and `shots/38` (one thumbnail): no enlarge mark, unlike every hero.
- `shots/34`, `shots/36`, `shots/38`, patasala sheet: read-only items ("Thiruvarutpa", "We also sponsor education for children", "Yajur Veda") are drawn as bordered chips, the same shape as the touchable chips on 4.8.
- Fix: add the chevron to the 3.2 and 4.2 cards; add the small enlarge glyph to thumbnails; set read-only lists as plain bulleted lines; on 2.3 add a legend line under the sketch, "Filled lamp: a page to visit".

**P2-10. Text cut or crowded by a panel edge.**
- 2.4 sheet `shots/09-...--detail-sheet.png`: the right column is cut mid-line at the sheet foot ("...Ekadasi (the 11th day of each lunar fortnight) 8 am to 10"); `shots/28-...--patasala-sheet.png`: two thumbnails sliced at 20 px. Fix: fade the last 48 px of the scroll area and show a "More" chevron, so a cut reads as scroll rather than clip.
- `shots/18-...png`: the frame ornament is cut by the top bar (y 84), the three panels end at y 992, 4 px above the foot strip, and "Vaishnava Ekadasis" sits on the panel's bottom edge. Fix: shorten the hero by 40 px and give the panel row a bottom margin of at least 24 px.
- 4.3 `shots/28-...png`: the seven columns end at y 985 against the strip at 997, and "Smt. Jayanthi Janakiraman Ninaivu Dravida Veda Agama Patasala" runs to four lines. Fix: move the 5 November 2023 photograph and caption into Read the story, giving the columns 60 px more height.
- 4.4 `shots/29-...png`: the year axis is cut at the right edge ("20"), and "1998" on the overview strip sits on the brass window border. Fix: end the visible window on a whole year column; inset the overview labels 8 px.

## P3: polish

- Redundant lines: 4.7 "1st Sunday of every November" in the standfirst and again in the "CONDUCTED ON" plate 300 px lower (shorten the standfirst to the reason: "Held to commemorate Sri Sri Swamiji's Birthday."); 3.4 "24 feet tall" three times (ruler, standfirst, counter); `shots/19` "UNIQUE FEATURE" repeats the standfirst and the caption; `shots/20` "WHERE" repeats the standfirst; `shots/24` "Vrindavan (U.P.)" under the kicker "VRINDAVAN, UTTAR PRADESH"; 4.6 subtitle repeats the standfirst; 4.5 "Cow protection (Go Samrakshana)" in subtitle, standfirst and caption.
- Time formats differ on adjacent screens: "6 am to 6 pm, every day" (2.4), "6:30-10:30am; 4:30-8pm" (3.4), "6am-12noon, 4pm-8pm" (3.5), "7am-12noon, 5-9pm" (`shots/23`). Use "6.30 am to 10.30 am and 4.30 pm to 8 pm" throughout. Dates: "17th February 2002" in the `shots/18` standfirst against "17 February" beside it.
- 2.4 `shots/09-...png`: "Darshan on festival days / As per schedule": no schedule is shown. Print "Times vary" or remove the row.
- 4.6 `shots/31-...png`: "Maharanyam Village, India", "Govindapuram, India", "Senganoor, India": drop ", India"; "...Govindapuram functional" should read "opens" or "begins service" as the source supports.
- 4.4: two pairs of arrows on one screen (the card's round previous/next and the foot strip's Previous/Next). Label the card pair "Earlier work" / "Later work". "Other works" on the filter chip is vague; name the kind if the data has one.
- 4.8 `shots/33-beat-4.8-index.png`: "SEE THESE AT WORK" chips exist only under Senganoor, leaving the lower half of the Kalattipet panel empty; "Aadhaar camps" and "Food for life" are unexplained; neither village is located. 4.8 and 2.2 both leave a 200 px void between standfirst and cards; move the cards up.
- `shots/35-...png`: the Fraunces ampersand in "Agro & Social Forestry" reads as a registered-trade-mark swirl at this size; set the heading's "&" in the body face or write "and". "Rain Water harvesting" is inconsistently capitalised. No caption under the hero here or on `shots/36`.
- `shots/37-...png`: no picture and nothing in the top third; start the title at y 130. The "Sanitation" card holds one line in a 330 px box.
- `shots/25-...png` and `shots/23-...png`: cut-out photographs on a flat maroon gradient; in `shots/25` the top 40% of the hero frame is empty gradient. Crop to the building.
- Timings panels on 3.4, `shots/18` and `shots/23` are half empty below a single row; let the panel shrink to its content.
- On the eight-beat chapter 4 screens the Previous plate's arrow shrinks to about half size (`shots/28` to `shots/32`) compared with `shots/27` and `shots/33`.
- 1.2 `shots/02-...png`: "HH" is never expanded; a first-time visitor will not know it. If the source prints the long form anywhere, use it once on 1.1.
- 2.3: "A sketch, not to scale" is good, but the two temples outside the wall have no line saying they are beside the ashram, not in it.

## Could not assess

- Real touch behaviour (press feedback, drag on the 4.4 year strip, sheet scrolling by finger).
- High-contrast mode for these screens; the shots are the standard set only.
- Whether proposed gloss wordings match the source: every gloss suggested above needs the owner's approval, and every rewording of a figure needs `content-verify`.
- Idle and attract behaviour, and transitions between beats (`still=1` holds them).
