# Layout-standard review: chapters 5 to 7 and the map (2026-11-23)

Reviewed at 1920x1080 from `shots/39` to `shots/53` (standard set, plus the `-hc` files named below) and live against `http://localhost:4173/` in a private headless Edge session (passcode pre-seeded, as `scripts/shots.mjs` does). Live steps are given where a finding has no file in `shots/`. Sizes quoted in px were measured in the browser, not read from the code.

**Verdict.** The standard has done its main job: across the eleven content pages the title sits at the same place (x 396, y 150, 60 px), the footer never moves, no text is under 19 px, every control is 64 px or more, and nothing on the map overlaps or is clipped after the size changes. What it has not fixed, and in places has made more visible, is that fixed containers are now often two-thirds empty (6.3, 7.1), that the QR codes are presented four different ways and the wall codes are too small to scan from a step back, and that on 6.2 two of four identical cards do nothing when touched.

## P1: broken or misleading

**1. 6.2 `shots/44-beat-6.2-index.png`: half the cards are dead, and one has no picture.**
Four cards of the same size, frame and type fill the body. "Utsavs" and "Mahamantra prayers" are whole-card buttons; "Spiritual discourses" and "GOD satsangs" do nothing (live: tapped the middle of card 1, the beat did not change and nothing lit). The only difference is a slightly brighter 1 px border and a 22 px gold link line at the foot, which cannot be told apart at 2 m. The first card a visitor reaches for is the leftmost, and it is dead. The third card shows the dashed empty niche where its photograph should be, so the page also reads as unfinished (`shots/44-beat-6.2-index-hc.png` makes the dashed box brighter still). The cards' lower 180 px are empty on all four.
Change: (a) give only the two linked cards the brass `tile` outline and put the link in a full-width 72 px row at the card foot with a brass top rule, so the foot of the card reads as a button; give the two unlinked cards the plain `line` border and no brass. (b) Do not show a niche in a shipped card: until the slot is filled, drop the media area for that card and start its title plate at the top with a `LampRule`, or reuse an approved photograph. (c) If two cards will never link, consider the 6-column `Place`-style pair for the two linked ones and a text row for the others, instead of four look-alike cards.

## P2: clearly worse than it should be

**2. 7.5 `shots/52-beat-7.5-qrwall.png`, 7.2 `shots/49-beat-7.2-publication.png`: the wall codes are too small for the instruction they carry.**
Each wall code is a 180 px cream square including its quiet zone. The Tamil magazine code is 45 units across, so one module is 4.0 px; Facebook 4.4 px; the others 4.9 px. On a 55 inch 1080p panel a pixel is about 0.63 mm, so the Tamil module is about 2.5 mm (2.0 mm on a 43 inch panel). By the usual ten-to-one rule that scans from roughly 0.7 to 0.8 m at best: arm's length works, one step back or a second person behind does not. (Estimate only; see "Not assessed".) Yet the only instruction on the page is "Point your phone's camera at the code", set small at the top right corner (x 1472 to 1872, y 197), far from the tiles, so visitors are told to scan the small codes and never told that touching one enlarges it. The tiles have room: each is 309 px wide with 64 px of maroon either side of the code. Meanwhile the three-line address block is squeezed into the 16 px left between the tiles and the footer (y 893 to 972), while the left column under the Website caption is empty from y 830 to 984.
Change: (a) move the address block and "Our offices" to the left column under the Website caption; (b) with that height back, make every wall tile 313 px tall with a 225 px cream square (Tamil at exactly 5 px a module, the 37-unit codes at 6 px, Facebook at 5 px, each centred; integer module sizes also remove the soft edges 180/37 gives); (c) replace the corner line with one instruction directly above the tiles in `label` style, with wording from content along the lines of "Point your phone's camera at a code, or touch it to enlarge"; (d) on 7.2 move the two code tiles to the empty lower half of the right column (x 1146 to 1872, y 580 to 968) at 300 px each and let the covers take the left column's full height.

**3. Map, every level (`shots/41-beat-5.3-mapstop--map.png`, bottom left of the panel): a 96 px QR code that cannot be enlarged.**
The Website code in the panel foot is 96 px (about 2.9 px a module, 1.8 mm on a 55 inch panel), sits at y 840 to 935 at the far left, and is not a button (no control is reported for it live). It is the least scannable code in the kiosk and the only one without an enlarge.
Change: make the code and its caption one `tile` button that opens the same enlarged QR overlay as 7.5, with the enlarge mark; or remove it from the panel and add a 72 px "Website" plate to the foot bar beside Home that opens the overlay.

**4. 7.2 to 7.6 (`shots/49`, `50`, `51`, `52`, `53`): the same object, a QR code, is built four ways, and its instruction sits in four places.**
- Wall tile (7.2, 7.5): code, then a row with the name left and the mark right.
- 7.3: a 240 px code, then an empty 70 px strip holding only the mark at its right; the name ("ONLINE / www.madhuramstores.com") is outside the tile to the right.
- 7.6: a 240 px code with "WEBSITE" and the mark stacked to its right inside a 396 px tile, with no instruction at all.
- Hero (7.4, 7.5): plinth frame, name and mark below, outside the frame.
The instruction is a flame kicker between the title and the magazine covers on 7.2 (so it reads as a caption to the covers, the codes being 450 px lower); a gold label after the body text on 7.3; a flame kicker above the hero on 7.4, where it wraps and leaves "CODE" alone on a second line; plain body text right-aligned in the header band on 7.5. Five pages in a row and the visitor has to find the instruction again on each.
Change: two anatomies only. Hero: plinth frame, name and mark below. Tile: code, then name left and mark right, as on the wall. Rebuild 7.3 and 7.6 as the tile (7.3: name "Publications" with the URL as the caption line; 7.6: name "Website"). One instruction, `label` style without a flame, always immediately above the first code on the page, one line (shorten or widen so it never wraps on 7.4).

**5. 5.2 `shots/40-beat-5.2-mapstop.png`, 5.3 `shots/41-beat-5.3-mapstop.png`: the "Explore the map" plate sits on the part of the picture that matters.**
The plate (x 422 to 718, y 872 to 942) covers the southern tip of India on 5.2 and the Kanyakumari end of Tamil Nadu on 5.3; pins at about (650 to 700, 860) on 5.2 and (685, 868) on 5.3 are half under its top edge. On 5.2 all 44 pins lie in the bottom fifth of the picture, right above the plate, so the one place the eye is sent is the one place that is obstructed.
Change: anchor the plate to the bottom right corner of the picture (right edge at x 1098, same y). That corner is open sea on all four beats (5.1 space beside the globe, 5.2 Andaman Sea, 5.3 east of Sri Lanka, 5.4 South America's coast). On 5.2 also raise the picture's centre about 60 px so the tip of India clears the foot of the frame.

**6. 6.3 `shots/45-beat-6.3-place.png`: a hollow page.**
The photograph is 396 x 264 in a 420 px frame at the top left; under it two panels 726 x 352 hold about 100 px of content each ("1st January / EVERY YEAR"; two fact rows), leaving 250 px of empty maroon in both. More than half the body is blank panel, and the best picture in the chapter (Sri Swamiji on the red walkway) is shown at a quarter of the size it has in the Lightbox. The text column starts at x 896, 80 px from the frame, where 7.3 leaves 41 px and chapter 5 leaves 24 px.
Change: this page has little else to show, so by the standard's own rule it should be the *large* arrangement: photograph in the left six columns for the full body height (about 726 x 484, whole, top aligned), standfirst and second paragraph beside it from x 1146, and one panel under the text holding When, Where and Attended by as three fact rows. Remove the second panel.

**7. 6.4 `shots/46-beat-6.4-festivalgarland.png`: the banner cuts through faces and hides that it enlarges.**
The picture is shown as a 1450 x 190 strip (7.6 to 1). Heads along the top edge are cut at the forehead and those along the bottom at the chin; there is no subject, only a band of crowd. The whole strip is a button ("Enlarge the photograph", 1476 x 216) but carries no enlarge mark, unlike every other enlargeable picture in scope. Under it, the gap to the festival thread (65 px), the band below the thread (60 px) and the chip rows are spaced unevenly, and "Go to Bhagavata Bhavanam" sits 28 px above the brass Next plate at the same right edge, so two forward buttons are stacked.
Change: show the photograph whole in a four-column slot at the top left (as the compact Place does) with the standfirst beside it and the mark at the caption's right; give the thread the full width beneath. Move "Go to ..." to the left, at the end of the chip rows, so the bottom right corner holds only Next.

**8. 6.5 `shots/47-beat-6.5-gallery.png`: the page for students and children has no picture, and opens on the seventh row.**
The empty hero frame is gone, which is right, but what is left is a list and paragraphs: the only page in chapter 6 with nothing to look at. It opens (live as well as in the still) with "Gopa Kuteeram", row seven of eight, selected, so the eye lands at the bottom left and the six rows above read as already passed. The detail column's lower third (y 800 to 968) is empty for both items I opened (Udyog, Gopa Kuteeram).
Change: open on row one, or move Gopa Kuteeram to the top of the list since the standfirst leads with it. Give the detail column a fixed four-column picture slot at its top right for the items that have an approved photograph and leave it out (text full width) for those that do not; ask `asset-curator` whether the source has pictures for Gopa Kuteeram and Puranava.

**9. 7.1 `shots/48-beat-7.1-opener.png`: the last chapter's opener is the emptiest screen in scope.**
Numeral, lamp, title and standfirst cluster at the top left (x 396 to 1000, y 290 to 490); the area to their right is blank; the four doors are 250 px tall and stop at y 782; the 200 px below them is blank. The numeral's foot (y 465) lines up with neither the title (foot at 375) nor the standfirst. Compared with 6.1 (`shots/43`), which fills the stage, this reads as a page waiting for content, at the moment the kiosk asks the visitor to act.
Change: stand the doors on the foot of the stage (y 718 to 968) or make them half the body tall (352 px) with the icon at 64 px and the label at `text-headline`; centre the numeral, lamp and title block vertically in the space above; set the numeral's baseline on the title's baseline.

**10. Overlays (`shots/41-beat-5.3-mapstop--centre-sheet.png`, `shots/52-beat-7.5-qrwall--qr-enlarged.png`, `shots/41-beat-5.3-mapstop--map.png`; live: 7.2, touch the Tamil cover): Close is in four places.**
Detail sheet: bottom left (x 397 to 553). QR overlay and a one-picture Lightbox: bottom centre (882 to 1037). A Lightbox with two pictures: pushed right of the pager (1112 to 1267). Map centre card: a round cross at the top right of the card (1687 to 1759, y 65 to 137), the highest control in the kiosk. Each has one close control, as the standard says, but a visitor who learned "Close is bottom left" on a sheet hunts for it on the next overlay.
Change: one position. Bottom left at x 396, the same spot as Previous and the sheet's Close, for the QR overlay and the Lightbox too (pager stays centred). On the map card, add nothing, but move the cross to the card's foot as a full-width "Close" row under "Next centre", or accept "All N centres in ..." as the way back and drop the cross.

**11. Map, USA level (live: Map, then "USA 5"): six pins and no names.**
The view shows five pins in the USA and one in Canada, crossed by four arc lines, with only "USA" and "CANADA" as labels. At Karnataka level every single pin carries its town ("Hubbali", "Chitradurga"). Here a visitor cannot tell Dallas from Houston without touching each 18 px dot, and the arcs draw more attention than the pins.
Change: label single pins at country level exactly as at state level (the six do not collide at this zoom), and hide or fade the arcs once the camera has left the globe.

**12. Map, state level (live: Map, India, Karnataka; also Tamil Nadu): the lit button names the view you are not in.**
Entering a state swaps the panel to a list headed "DIRECTORY" with a button "Overview" drawn in the pressed style (bright border, tint fill, grid icon). It reads as "Overview is on". At country level the same slot holds an unlit "Directory" button beside the heading "CENTRES IN EACH STATE", which also wraps to two lines against it.
Change: a two-segment control, each segment 72 px tall, "States | All centres" (wording from content), with the current segment lit and carrying the `selectedBar`; put the heading on its own line above it so it never wraps.

**13. 7.4 `shots/51-beat-7.4-trusts.png`: the trust list looks like a table whose rows slipped.**
Three columns of 5, 4 and 4 entries with rows of 104 to 120 px, so the hairlines fall at different heights in each column (first rules at y 427, 432, 432; then 531, 541, 536). "80G EXEMPTED · FCRA APPROVED" wraps to two lines in column one only. The hero code sits 146 px lower than the identical hero on the next page (y 422 against 276), because of the lede and the two-line kicker, so the same object jumps between consecutive screens.
Change: one fixed row height for all thirteen (116 px fits two name lines and one tag line), tags on one line (set the pair as two tags on a row, not a joined string), and the hero at the same y as on 7.5 by moving the instruction beside or below it.

## P3: polish

14. 5.3 `shots/41-beat-5.3-mapstop.png`: the list ends mid-row (tops of "Madurai" and "Malaipattu" at y 962). The 5 px brass scrollbar is the only sign of more. Add the bottom fade the map directory uses, or size the well to a whole number of 73 px rows.
15. 5.1 `shots/39-beat-5.1-mapstop.png`: the right column is empty from y 722 to 968; the chips could be 72 px with a line of space, or the two numerals could sit lower. Live: "USA 5" (and every chip but India) jumps to 5.4, a twelve-row list with nothing about the USA marked; either select that country's rows on arrival or open the map on that country.
16. 5.2 `shots/40`: the Tamil Nadu tile sets its numeral beside a stacked name and "CENTRES"; the Karnataka and Kerala panels set numeral, name and "CENTRES" on one baseline. Use one head. The Kerala panel is half empty; let Kerala share a row with the Tamil Nadu tile.
17. 6.1 `shots/43-beat-6.1-opener.png`: the enlarge mark floats at the top left of the photograph (x 1023, y 137), on the picture, where every other page puts it under the picture at the right. Move it to the bottom right corner on the scrim, or under the standfirst.
18. 7.3 `shots/50-beat-7.3-publication.png`: the shop photograph looks upscaled (the signboard lettering is soft at 560 px wide). Show it in the compact four-column slot so it is not enlarged past its pixels. The body ends at y 852 and leaves 116 px empty above the footer.
19. 7.2 `shots/49`: the two covers are unframed and float 45 px in from the column edges, while the code tiles under them are full width; give them the `thumb` or `shrine` frame and align their outer edges with the tiles.
20. 7.5 "Our offices" (live): the flame of a three-line office title is centred on the middle line, so it looks detached; align it to the first line. The sheet's last visible item is cut mid-title.
21. 7.6 `shots/53-beat-7.6-statement.png`: "Begin again" is an outline plate, so the last screen has no brass way forward. Make it the primary plate here.
22. Map, India level (live: Map, India): the Kerala "1" and Tamil Nadu "37" bubbles touch (x 935 to 995 and 1000 to 1080), so their touch targets overlap; offset the Kerala bubble west. The Malaysia pin sits at y 960, 24 px above the foot bar, so the lower half of its target is under the bar; pad the camera's bottom by the bar height.
23. Map, Karnataka level (live): Tamil Nadu's district names ("Tiruvannamalai District", "Dharmapuri District") are printed although Tamil Nadu is dimmed and Karnataka's own districts are not named. Show district labels only for the state in focus.
24. Map (live: Karnataka, Hubbali, Zoom in twice): the view becomes one pin on flat bronze with a single state label. Cap zoom-in one step earlier, or bring in district names at that level.
25. Map panel (live, globe): "New Zealand" wraps, making that chip row 71 px against 64; allow the chip grid's last row the same fixed height with a smaller letter-space, or abbreviate from content.
26. Map idle (live: Tamil Nadu, leave 28 s): the tour selects a centre whose pin is still inside a cluster, so the selection ring is drawn round a "3" bubble while the card says "Ambasamudram", and the card covers pins on the east coast. In the tour, pan so the selected pin is left of x 1280 and open its cluster.
27. Centre sheet `shots/41-beat-5.3-mapstop--centre-sheet.png`: the title prints "Sri Kalyanasrinivasa Perumal Koil" and the address "Sri KalyanaSrinivasa Perumal Koil". For `content-verify`.
28. 6.3 "Read the story" (live): the sheet repeats the page's two paragraphs, three facts and single photograph with one sentence added. Either drop the button here or move the second paragraph off the page into the sheet.

Carried over from `ux-clarity-ch5-7-map-2026-11-23.md` and still on screen, not re-argued here: the small second line under a festival on 6.4 ("Lakshadeepam / Tamil New Year"), the repeated "July 1995" on 7.2, the duplicated syllabus on 6.5.

## Three things that work and should be kept

1. **The frame.** Title at the same spot and size on all eleven content pages, Previous always at x 396, Next always at the right edge, pager centred, "Read the story" always second. Walking 5.1 to 7.6 the chrome never moves; only the body does.
2. **The map after the size changes.** Panel (x 48 to 456), centre card (1308 to 1776), zoom column (1800 to 1872), hint pill and foot bar never touch at any level I visited (globe, India, Karnataka, Tamil Nadu, USA, Fiji; a centre card open; zoomed in and out), in both contrast sets (`shots/41-beat-5.3-mapstop--map-hc.png`). Every control is 72 px, "All 37 centres in Tamil Nadu" now fits, and the Fiji card no longer shows a dead "Next centre".
3. **The enlarged QR view** (`shots/52-beat-7.5-qrwall--qr-enlarged.png`). A 640 px code with a generous quiet zone, the instruction, the name, what it is for and the printed URL, and one Close. This is the screen that actually gets a phone to the website; findings 2 to 4 are about getting visitors to it.

Also good: chips with count badges read clearly as controls on 5.1 and 6.4; the selected chip changes fill and badge colour, not colour alone; high contrast holds on every page opened (`40`, `44`, `45`, `46`, `49`, `52` `-hc`).

## What I could not assess

- **Scanning with a real phone.** The distances in finding 2 and 3 are arithmetic from module size and an assumed 43 or 55 inch panel, not a test. Scan each code from 0.5, 1 and 1.5 m on the real panel before and after any size change.
- **Real touch hardware**: reach to the map card's cross, glare on the dark surfaces, finger occlusion, pinch and drag on the map. Taps were mouse clicks in headless Edge.
- **Motion**: most screens were held with `?still=1`; transitions, the globe-to-flat move as it feels on the kiosk PC, and the return to the attract loop were not judged.
- **The map entered from 5.1, 5.2, 5.4 pictures and the 7.1 "Visit" door**: walked only from the top-bar Map button and from the 5.3 centre sheet.
- **High contrast** on 5.1, 5.4, 6.1, 6.5, 7.1, 7.3, 7.4 (files not opened), and on map levels other than the globe and one Tamil Nadu centre.
- Audio: none in scope.
