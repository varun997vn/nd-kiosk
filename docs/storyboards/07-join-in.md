# 07 Join in

Templates, navigation and the meaning of **[new]** are in `00-journey.md`.

The kiosk is offline. It never opens a link. Every way out of this chapter is a QR code the visitor scans with their own phone, or an address they read.

## The one thing

Take the journey home: point your phone at one code.

## Beats

### 7.1 Opener (template: Opener)

- **Screen.** A hero photograph (new slot `join-in-hero`; until it exists, the Mahamantra texture and the lamp motif alone).
- **Headline.** "Join in" (`chapters[6].title`).
- **Standfirst.** "Read, listen, visit and contribute." (`chapters[6].standfirst`, `needsReview`).
- **Moves.** The four verbs of the standfirst light one at a time, 400 ms apart.
- **Tappable.** Each verb is a 64 px plate: "Read" to 7.2, "listen" to the YouTube code at 7.5, "visit" to the map (chapter 5, return record set), "contribute" to 7.4. The verbs are the standfirst's own words split at the commas, not new copy.
- **Hands over.** Next plate: "Madhuramurali".
- **With placeholders.** The four verb plates carry it.

### 7.2 Madhuramurali (template: Place, with a date plate and two QR tiles)

- **Screen.** The two magazine covers, Tamil and English, side by side in one frame on the left. Right: title, standfirst, a date plate, two fact rows, two QR tiles.
- **Headline.** "Madhuramurali" (`publications[madhuramurali].title`).
- **Standfirst.** "A monthly journal named 'Madhuramurali' is being published from July 1995 onwards." (`.standfirst`).
- **Date plate.** "July 1995" over "monthly, onwards" (`facts[0].value`: "Monthly, from July 1995 onwards").
- **Fact row.** "English version · Available for free on subscription" (`facts[1]`).
- **QR tiles.** `links[magazine-english]` and `links[magazine-tamil]`, each with its printed caption.
- **Moves.** The covers settle with a slight fan (`base`); the QR tiles fade in last.
- **Tappable.** A cover opens the Lightbox. A QR tile enlarges that code (see QR rules below). "Read the story" opens the Detail sheet (`body`).
- **Hands over.** Next plate: "Madhuram Stores".
- **With placeholders.** Date plate and two codes carry it.

### 7.3 Madhuram Stores (template: Place, with one QR tile)

- **Screen.** The shop interior framed left. Right: title, standfirst, two fact rows, one QR tile.
- **Headline.** "Madhuram Stores" (`publications[madhuram-stores].title`).
- **Standfirst.** "Madhuram - The Divine Shop has a collection of Sri Swamiji's publications, audio/video recordings, kirtans and other articles of spiritual use." (`.standfirst`).
- **Fact rows.** "Shop · Jafferkhanpet, Chennai"; "Online · www.madhuramstores.com" (`facts`).
- **QR tile.** `links[store]`, caption "To buy our Publications".
- **Tappable.** Photograph opens the Lightbox (interior, signboard). QR tile enlarges. "Read the story" opens the Detail sheet.
- **Hands over.** Next plate: [new] "Registered trusts".
- **With placeholders.** Fact rows and the code carry it.

### 7.4 Registered trusts (template: Index, layout `grid`, thirteen cards)

- **Screen.** Thirteen name cards in printed order (`connect.trusts[]`), in a grid of four columns. Each card: the trust's `name` and its tag chips. On the right, one QR tile.
- **Headline.** [new] "Registered trusts".
- **Standfirst.** "Your magnanimous contributions may please be sent to our registered trusts" (`connect.trustsIntro`).
- **Tag chips.** "80G exempted" and "FCRA approved", as the book words them, from `trusts[].tags`. A trust with no tag shows none.
- **Filter.** Two filter plates above the grid, one per tag, each with its derived count. Selecting one keeps matching cards lit and dims the rest; selecting both shows trusts with both.
- **QR tile.** `links[website]`, caption "To know about our activities / to contribute towards our noble initiatives".
- **Moves.** Cards rise in printed order, 60 ms apart.
- **Tappable.** A card opens a small Detail sheet: the name, its tags in full words, "Book page 89", and, where `connect.offices[]` names the same trust, that office's address and phone (R7.2). Cards are otherwise complete as they stand.
- **Nothing more is offered.** The content has no bank details, no amounts and no instructions for giving; none appear.
- **Hands over.** Next plate: [new] "Connect with us".
- **With placeholders.** No photograph is used.

### 7.5 Connect (template: QRWall)

- **Screen.** Seven QR tiles in the book's order: four in the top row, three below, as on p. 91. Bottom left, the contact block. The emblem top right.
- **Headline.** [new] "Connect with us" (the heading printed on p. 91; not yet a content field).
- **Standfirst.** None. Each tile's caption is its own line.
- **Tiles**, from `connect.links[]`, each: the code, `label` in large type, `caption` beneath.

  | `id` | `label` | `caption` |
  |---|---|---|
  | website | Website | To know about our activities / to contribute towards our noble initiatives |
  | youtube | YouTube | To watch videos of Sri Swamiji's lectures and kirtans |
  | magazine-english | English e-magazine | To subscribe to our English e-magazine |
  | magazine-tamil | Tamil magazine | To subscribe to our Tamil magazine |
  | facebook | Facebook | To follow us on Facebook |
  | instagram | Instagram | To follow us on Instagram |
  | store | Publications | To buy our Publications |

- **Contact block.** `connect.contact.organisation`, `.address` (two lines), `.phones`, `.email`, with a plate [new] "Our offices" that opens a Detail sheet listing the four `connect.offices[]` (name, address, phones, "Book page 90").
- **Moves.** Tiles rise in order, 80 ms apart. Then, one at a time, a corner bracket draws around a tile for two seconds, moving along the wall, as a camera viewfinder would.
- **Tappable.** A tile enlarges its code.
- **Hands over.** The last beat. Next plate: [new] "Begin again", which goes Home (beat 1.1). Previous works as usual.
- **With placeholders.** Codes and captions are generated from data; only the emblem can be a placeholder.

## QR rules (all beats)

- Codes are generated at build time from `connect.links[].url`; none is an image of the printed page. `scripts/audit.mjs` decodes every one.
- A code is always dark modules on a cream plate with a four-module quiet zone, whatever the theme or contrast setting.
- On the wall each code is at least 240 px across; in a Place tile at least 200 px.
- Tapping a code opens it in the Lightbox at 640 px with its caption and the URL in text, so it can be scanned from a step back or typed. The viewfinder bracket animates around it.
- No code is animated, tinted, overlaid with a logo or placed over a photograph.

## Media slots

| Slot (declared) | Aspect | Subject | Wanted |
|---|---|---|---|
| `madhuramurali-tamil-cover` | 3:4 | A Tamil issue cover (p. 87) | Photograph or scan |
| `madhuramurali-english-cover` | 3:4 | An English issue cover (p. 87) | Photograph or scan |
| `madhuram-stores-interior` | 3:2 | Inside the shop (p. 88) | Photograph |
| `madhuram-stores-signboard` | 3:2 | The shop's signboard (p. 88) | Photograph |
| `god-emblem` | 1:1 | The emblem (shared with beat 1.4) | Owner artwork |

Proposed, not yet declared:

| Slot | Kind | Aspect | Subject |
|---|---|---|---|
| `join-in-hero` | photograph | 16:9 | Owner's choice for the chapter Opener: a gathering of devotees or volunteers. Never generated |

## Infographics

| Infographic | Template | Fields |
|---|---|---|
| Thirteen trusts with tag filter | Index `grid` | `connect.trusts[].name`, `.tags`; `connect.trustsIntro`; derived counts per tag |
| "July 1995" date plate | Counters (date plate) | `publications[madhuramurali].facts[0]` |
| The QR wall | QRWall | `connect.links[]`, `connect.contact`, `connect.offices[]` |

## Idle behaviour (10 s)

- 7.1: the four verbs light in turn, two seconds each.
- 7.2 and 7.3: the viewfinder bracket draws around each QR tile in turn.
- 7.4: a highlight walks the thirteen cards in printed order.
- 7.5: the viewfinder bracket keeps travelling the wall, three seconds a tile. This is the screen most likely to be left showing; it stays fully readable until the 45 s prompt.

## Depth

- Detail sheets: Madhuramurali, Madhuram Stores, each trust, "Our offices".
- Lightbox: covers, shop photographs, any enlarged code.
- Return: close plate, tap outside, drag down.

## Thin content and requests

| Id | Issue |
|---|---|
| R7.1 | The chapter has no hero image and `chapters[6].media` is empty. `join-in-hero` is proposed; the Opener works without it |
| R7.2 | `connect.offices[]` are not linked to `connect.trusts[]`. Three office names contain trust names (one office names three bodies). Please add a trust reference to each office so the trust card can show an address without matching on text |
| R7.3 | No information on how to contribute exists beyond the trust names and the website code. If the owner wants more on the trusts beat it must be supplied |
| R7.4 | Trust tag assignment is flagged for one row (which trust the standalone "(80G exempted)" belongs to) and one name is flagged ("Jankairaman"). Shown as stored |
| R7.5 | "Connect with us" is printed on p. 91 but is not in content; "Registered trusts" likewise. Both [new] until entered |
| R7.6 | Contact: road spelled two ways between pp. 90 and 92 (flag). The block shows `connect.contact` |
| R7.7 | [new] copy: "Registered trusts", "Connect with us", "Our offices", "Begin again" |
| R7.8 | The Tamil magazine code leads to a different domain from the others; `kiosk-qa` should confirm all seven still resolve before release, since the kiosk cannot |
