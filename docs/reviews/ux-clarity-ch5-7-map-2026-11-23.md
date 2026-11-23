# Clarity review: attract, chapters 5 to 7, map and overlays (2026-11-23)

Reviewed at 1920x1080 from `shots/00-attract.png` and `shots/39` to `53`, and live against `http://localhost:4173/` (private Edge session, passcode pre-seeded as in `scripts/shots.mjs`). Reader assumed: a member of the public who has never heard of the organisation.

**Verdict.** The clarity pass landed: "Back to Back to" is gone from every entry, "Next centre" and "Contrast: standard / high" read correctly, no "book" wording or page chips remain, and the new headings on 5.1, 5.2, 6.4 and the note on 7.4 do their job. What is left is one misleading button on the map, a cluster of map labels and counts that still stand alone, glosses that vanish or mislead on 6.4, and an empty hero frame on 6.5 that looks like a failed picture.

## What the map exit button read (live)

| Entry | Exit button text | Returned to |
|---|---|---|
| Top-bar "Map" (from 5.1 and from 6.2) | "Back to the journey" | the beat it was opened from |
| Map picture "Explore the map" on 5.1 | "Back to Namadwaars" | 5.1 |
| Map picture on 5.2 | "Back to India" | 5.2 |
| Map picture on 5.3 | "Back to Tamil Nadu" | 5.3 |
| Map picture on 5.4 | "Back to Around the globe" | 5.4 |
| "See on the map" on a 5.3 centre sheet | "Back to the journey" | 5.3, sheet still open |
| "Visit" door on 7.1 | "Back to the journey" | 7.1 |

No entry reads "Back to Back to". The wording is grammatical everywhere; finding 1 is about what it means on the map.

## P1: a visitor would misread or be stuck

**1. Map, entered from the picture on 5.2 and 5.3 (live): the exit button reads as map navigation.**
"Back to India" sits under a breadcrumb "GLOBE > INDIA" and a headline "India 45"; "Back to Tamil Nadu" sits under "GLOBE > INDIA > TAMIL NADU" and "Tamil Nadu 38". The visitor is already at India or Tamil Nadu on the map, so the button reads as "zoom back to Tamil Nadu"; pressing it closes the map instead. The same beat gives two different labels (5.3 picture: "Back to Tamil Nadu"; 5.3 centre sheet: "Back to the journey"), and "journey" is a word the visitor has not met (the rail says "Chapters"). "Back to Around the globe" also has a stray capital.
Fix: one constant label from every entry, "Close the map", with the same left arrow or a cross. Drop the beat title from it.

## P2: unclear or untidy

**2. 6.4 (`shots/46-beat-6.4-festivalgarland.png`, and live on the other place chips): the small second line under a festival reads as a translation.**
"Brahmotsavam" over "Janmashtami"; "Lakshadeepam" over "Tamil New Year"; "Vishu" over "Tamil New Year"; "Pratishta day" over "Mahashivaratri" at one place and over "Vasanta Panchami" at another. Now that brackets and secondary text mean "this is what the word means", a visitor reads "Lakshadeepam means Tamil New Year". The content field is a bare `detail`.
Fix: check pages 12 and 16 for how the two are joined and print them on one line at one size with that joining word or an en dash ("Lakshadeepam – Tamil New Year"); never in brackets and never as a smaller line beneath. If the relation cannot be stated from the source, drop the detail line.

**3. 6.4 (live: touch "Sri Kalyanasrinivasa Perumal Temple", "Sri Niketan", "Kanyakumari Sri Jaya Hanuman"): glosses appear only on the first place.**
Bhagavata Bhavanam shows "All Vaishnava Ekadasis (the 11th day of each lunar fortnight)"; the other places show "Vaishnava Ekadasis", "Poornima", "Amavasya", "Pratishta day" with no gloss, although all four are in `glossary.yaml`. Each chip is a new screen to the visitor.
Fix: apply the first-in-line rule per displayed list, not per beat.

**4. 6.4 (`shots/46`): two glosses read badly.**
"Guru Poornima (full moon)" reads as if the festival's name means "full moon". "All Vaishnava Ekadasis (the 11th day of each lunar fortnight)" makes a three-line label on a garland of one-line names and pushes it off the baseline.
Fix: do not gloss a match inside a longer festival name ("Guru Poornima"); for Ekadasis, move the gloss out of the garland to a single note line under it ("Ekadasi: the 11th day of each lunar fortnight").

**5. 6.4: festival words still unexplained.** "Thirunakshatram", "Monthly Moolam Star", "Monthly Sravanam star" (also inconsistent capital), "Saturdays in the month of Purattasi", "Lakshadeepam", "Brahmotsavam", "Vasantotsavam", "Adhyayana Utsavam".
Fix: add the ones the owner can gloss to `glossary.yaml` as `needsReview`; print "Sravanam Star" and "Moolam Star" in one casing.

**6. 6.5 (`shots/47-beat-6.5-gallery.png`, and live on Udyog, Retreat Camps, Mass Prayers): the empty niche is the hero of the screen for all eight programmes.**
The plinth frame, the brightest and most ornate object, holds a hatched, dashed box with a small arch. It reads as a picture that failed to load, and it does so on every row the visitor touches.
Fix: when no item in the gallery has a picture, do not render the frame column at all; give its width to the text (title and standfirst at the left of the detail area, facts beside them). Restore the frame only for items that have a picture.

**7. 6.5 Mass Prayers (live): "AROUND / 1.5 lakh / students benefit from the mass prayers held before the board exams / 1 lakh is 100,000".**
The gloss makes the visitor do the sum.
Fix: print the converted figure for this number: "1.5 lakh (150,000)". Keep the generic "1 lakh is 100,000" only where no figure is attached.

**8. Map card (`shots/41-beat-5.3-mapstop--map.png`, and live on Salem, Sattur, Senganoor): "All 38 in Tamil ..." is clipped.**
The secondary button truncates the one word that says where.
Fix: stack the two card buttons full width ("All 38 centres in Tamil Nadu" above "Next centre"), or shorten to "All 38 centres".

**9. Map panel and chips (live, every level): counts stand alone.**
"India 45", "Tamil Nadu 38", "Fiji 1" as headlines; "Tamil Nadu 38", "Karnataka 6", "Kerala 1" and "India 45 / USA 5 ..." as chips. Only the globe level says "57 Namadwaar centres". A visitor arriving from the 5.2 or 5.3 picture never sees the noun. The story screens were fixed ("45 CENTRES"); the map was not.
Fix: add the same tracked "CENTRES" after the headline numeral, and head the chip lists "CENTRES IN EACH STATE" / "CENTRES IN EACH COUNTRY" as 5.1 now does.

**10. Map, single-centre countries (live: 7.1 "Visit", then "Fiji"): the card contradicts itself and its main button does nothing.**
"ADDRESS / No address is recorded for this centre. / The pin marks the town, not the exact address", then a brass "Next centre" that leaves the card on Fiji when pressed. (Tested on Fiji; Canada, Malaysia, New Zealand and Singapore have one centre each and are built the same way.)
Fix: hide the "pin marks the town" note when there is no address; hide "Next centre" when the scope has one centre, or let it go on to the next country's centre.

**11. Map, Tamil Nadu overview (live): district names sit under cluster numbers and look like centre names.**
"9" above "Chengalpattu", "7" above "Nagapattinam", "5" beside "Tenkasi" read as "nine centres in Chengalpattu". "Namakkal", "Dharmapuri", "Villupuram", "Teni" are set almost like the centre labels "Salem", "Trichy", "Cuddalore" but have no lamp, so they look like centres one cannot touch.
Fix: hide district labels while any cluster bubble is on screen, and set them in the tracked small capitals used for "KERALA", at lower contrast, so only centres carry mixed-case labels.

**12. Map (live): the map starts touring itself 10 s after the last touch, including straight after entry.**
Twelve seconds after opening from 5.2 the hint read "Touch anywhere to explore" and the panel moved on by itself: "India 45" at 12 s, "Tamil Nadu 38" with an Ambasamudram card at 21 s, "Namadwaars" at 30 s. A visitor reading the four-line Tamil Nadu paragraph has it replaced under their eyes.
Fix: raise `IDLE_MS` in `src/map/MapScene.tsx` from 10 s to the 25 s already used while a card is open.

**13. Map panel (live, India level): the gloss given on 5.2 is missing here.**
Map: "Namadwaar, meaning 'doorway to the Divine Name', is a centre for Nama Kirtan." 5.2: "... Nama Kirtan (devotional singing)." Visitors who come by the top-bar Map button or the 7.1 door see only the unglossed one.
Fix: run the map panel copy through the same gloss function.

**14. 5.2 (`shots/40-beat-5.2-mapstop.png`): "1 Kerala CENTRES".**
Fix: singular "CENTRE" when the count is 1.

**15. 5.3 (live, list scrolled to S): the two Senganoor rows are distinguished, but untidily.**
"Senganoor / Mahathma Sri Sri Krishnapremi Swamigal theru" wraps to three lines (row 118 px against 73 px for its neighbours) and "Senganoor / sri sri anna bhajanai madam" is all lower case and reads as a typing slip; the tall rows leave a hole under "Sattur". "theru" and "madam" are unexplained.
Fix: let each Senganoor row span both columns so its second line fits on one line; print the line in the capitals the source uses for names ("Sri Sri Anna Bhajanai Madam").

**16. Centre sheet (`shots/41-beat-5.3-mapstop--centre-sheet.png`, and live for Senganoor and Ernakulam): two-thirds of the sheet is empty.**
Title and "See on the map" at the top, a three-line address in the far right column, a blank slab between, and two close controls (the round cross and "Close").
Fix: put the address directly under the title on the left, make the sheet as tall as its content, keep one close control. Add the word "Namadwaar centre" as the kicker above the title so the sheet says what the place is.

**17. 6.2 (`shots/44-beat-6.2-index.png`): "GOD satsangs" and "Nama bhiksha" are unexplained.**
"GOD satsangs (spiritual gatherings) take Mahamantra to every door by receiving Nama bhiksha." "GOD" is the organisation's abbreviation and reads as the word God in capitals; "Nama bhiksha" has no gloss.
Fix: spell out the organisation's name once in this card's line as the source prints it; add "Nama bhiksha" to the glossary for the owner's wording.

**18. 6.2 (`shots/44`, and live): two of four identical cards are buttons.**
"Utsavs" and "Mahamantra prayers" are whole-card buttons; "Spiritual discourses" and "GOD satsangs" are not, yet all four have the same outline.
Fix: give the two tappable cards the brass outline and a chevron beside the title; give the other two the plain `line` border.

**19. 7.1 (`shots/48-beat-7.1-opener.png`): the first door reads "Read / Madhuramurali".**
The visitor learns only on the next screen that it is a journal.
Fix: "Read / Madhuramurali, the monthly journal" (wording already on 7.2).

## P3: polish

20. Map foot legend (live, India level): the sample bubble "9" with "Several close together. Touch to open them out." does not describe the state bubbles "38", "6" and a "1" for Kerala. At that level say "Centres in the state. Touch to open."
21. Map panel (live): the heading "STATES" sits beside a button "Directory", and "DIRECTORY" beside "Overview"; heading and button name opposite things. Label the buttons by action: "List all centres" / "Show states".
22. Map card addresses are raw: "81 GANDHI ROAD, OPP TVN KALYANA MANDAPAM, Tamil Nadu 636007"; "Ammaiyappa Sannadhi Street,, NELLAI DIST, PIN:-627401"; "Senganur main road,, PIN:-612504". Tidy double commas, "PIN:-" and capitals without changing a word.
23. Map contrast button changes width between "Contrast: standard" and "Contrast: high" and shifts nothing else, but give it a fixed width so it does not twitch.
24. 6.5 Gopa Kuteeram (`shots/47`): the "SYLLABUS" fact repeats the paragraph above it item for item; remove one. The screen opens with the seventh row selected; open on the first row, or move Gopa Kuteeram to the top since the standfirst leads with it.
25. 6.5: "Puranas" unexplained; "board exams" may not travel. Add to the glossary list for the owner.
26. 6.1 and 6.2: "Bhagavata Dharma" is never explained; 6.2 sets "Bhagavata Dharma" and "The Path of Love" side by side without saying one glosses the other.
27. 6.2 (`shots/44`): one empty niche among three photographs reads as a failed image; in a card, collapse an empty slot to a plain brass rule.
28. 6.4: the title is "Utsavs and Satsangs" but the screen shows only festivals. The garland's line implies calendar order, yet holds recurring items ("Poornima", "First day of every Tamil month"). Consider wrapping chips rather than a line for places whose items recur.
29. 7.2 (`shots/49`): "July 1995" is said three times ("from July 1995 onwards", the numeral, "MONTHLY, FROM JULY 1995 ONWARDS"). Keep the numeral with the label "PUBLISHED MONTHLY SINCE" and shorten the standfirst.
30. 7.3 (`shots/50`): "SHOP / Jafferkhanpet, Chennai" is repeated inside the signboard address beneath it; keep one. "To buy our Publications" has a stray capital. The QR tile has an empty caption strip under the code; put "www.madhuramstores.com" there.
31. 7.3, 7.5 and "Our offices": the same road is "Nethaji Nagar" (7.3, offices sheet) and "Netaji Nagar" (7.5 foot line). Use one spelling.
32. 7.4 (`shots/51`): the note explaining "80G exempted" and "FCRA approved" is clear, but it comes after thirteen tags, in the smallest type on the screen. Move it above the list. The three columns end at different heights; balance to 5/4/4 with equal row heights.
33. 7.5 "Our offices" (live) and 5.3 (`shots/41-beat-5.3-mapstop.png`): the last visible row is cut through its letters ("NRI Layout, Kalkare Village...", "Madurai"). Add the fade the map directory already has. "Malaipattu B.O." is unexplained.
34. 5.4 (`shots/42`): rows mix "Atlanta (USA)" with bare "Fiji", "Malaysia", "New Zealand", "Singapore"; group under country headings as 5.2 does.
35. 5.3: the list of towns opens with two temple names, "Sri Kalyanasrinivasa Perumal Koil" and "Sri Chaitanya Kuteeram"; "Koil" is unexplained.
36. QR overlay from 7.1 "Listen" (live): "To watch videos of Sri Swamiji's lectures and kirtans" has no gloss for "kirtans" although the glossary has one.
37. Attract (`shots/00-attract.png`): clear, one action, nothing clipped. "HH" is unexplained; if the owner allows, the source's longer form of the honorific would help a first-time reader.

## Not assessed

Reach, glare, phone scanning and real touch hardware (out of scope). Pinch and drag gestures on the map were not exercised; taps were made with a mouse in headless Edge. Single-centre behaviour was tested on Fiji only. The high-contrast set was checked on the map only.
