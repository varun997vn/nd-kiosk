# Content

Everything the kiosk says lives here, validated by `content/schema/index.ts` and compiled by `npm run content:build` into `src/content/content.<locale>.json`. Components never hardcode copy.

## Layout

```
content/
  schema/index.ts                 zod schemas (the contract)
  en/chapters.yaml                the seven chapters
  en/features/<chapter>/<id>.yaml one institution, ashram place, activity or outreach programme per file
  en/connect.yaml                 publications, trusts, QR links, contact
  en/strings.yaml                 UI strings
  data/patasalas.json             Veda patasalas (locale-neutral)
  data/renovations.json           the Completed Works table, row by row
  data/centres.json               Namadwaar centres with coordinates
```

`en/features/madhurapuri-ashram/bhagavata-bhavanam.yaml` is the reference example.

## Rules

1. **Every fact is sourced.** A record lists the PDF `pages` it draws on. Each structured fact (`facts`, `timings`, `festivals`, `events`, `stats`, `sections`) carries its own `page`.
2. **Check the page render, not only the text.** `.cache/pdf/pages/page-NNN.png` is the reference; `.cache/pdf/text/page-NNN.txt` is for searching. Tables lose their columns in text extraction and 13 pages have text only inside images. Create the cache with `python -I scripts/assets/extract_pdf.py`.
3. **Copy names, honorifics, dates, numbers and timings exactly as printed.** Fix only obvious typesetting breaks (a word split across lines).
4. **Printed oddities are flagged, not fixed.** Keep the printed value and add `flags: [{ field, note }]`. The build lists every flag for the owner.
5. **Nothing from outside the book without review.** Set `source` (`source-md`, `namadwaar-org`) and `needsReview: true`. When the owner approves, set `source: owner` and remove `needsReview`.
6. **Write for someone standing.** `standfirst` is one sentence (max 240 characters). `body` paragraphs are short, close to the book's wording, at most about 90 words in total per feature. Put detail in the structured fields so the UI can draw it: a schedule, a list of festivals, a number, a date on a timeline.
7. **Dates** are `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, as precise as the book.
8. **Media** entries are slot ids (kebab-case, named for the subject, e.g. `bhagavata-bhavanam-hall`), not filenames. The first is the hero. Slots are declared in `content/assets.curation.yaml`.

## Page map of the book

| Pages | Content | Chapter id |
|---|---|---|
| 1 | Cover | the-master-and-the-name |
| 3-5 | Institutions divider | institutions |
| 7-12 | Madhurapuri Ashram, Nama Peetam, Gokulam, Bhagavata Bhavanam | madhurapuri-ashram |
| 13-14 | Sri Kalyanasrinivasa Perumal Temple | institutions |
| 15-17 | Kanyakumari Sri Jaya Hanuman | institutions |
| 19-21 | Chaitanya Kuteeram; YogiRamsuratkumar Nama Ashram | institutions |
| 22 | Keerthanavali Mandapam | institutions |
| 23-25 | Premika Vidya Kendra; Sri Premika Janmasthan | institutions |
| 26-28 | Sri Sundara Anjaneya Swami Temple | institutions |
| 29-31 | Sri Niketan; Sri Vanararajasimhan Namadwaar | institutions |
| 33-37 | Activities divider and overview | activities |
| 39-47 | Veda patasalas | activities (`data/patasalas.json`) |
| 49-53 | Heritage protection; Completed Works table | activities (`data/renovations.json`) |
| 54 | Deiva Tamizh Isai Vizha | activities |
| 55-58 | Animal welfare, flora and fauna | activities |
| 59-60 | Educational support | activities |
| 61-65 | Health care | activities |
| 66-67 | Sanitation, drinking water, Clean Up Day | activities |
| 68-69 | Annadhaanam | activities |
| 70-71 | Model villages | activities |
| 73-79 | Namadwaar; address tables | namadwaars (`data/centres.json`) |
| 80 | Kalpatharu Day | the-path-of-love |
| 81-86 | Bhagavata Dharma; utsavs and satsangs | the-path-of-love |
| 87-88 | Madhuramurali; Madhuram Stores | join-in (`connect.yaml`) |
| 89 | Registered trusts | join-in (`connect.yaml`) |
| 91-92 | QR codes; contact | join-in (`connect.yaml`) |

Pages 2, 4, 6, 18, 32, 34, 36, 38, 48, 72, 74 are Mahamantra pattern dividers.

## QR codes on p. 91

Decoded with `scripts/assets/render_qr_clips.py` and `decode_qr.mjs`:

| Caption as printed | Payload |
|---|---|
| To know about our activities / to contribute towards our noble initiatives | https://namadwaar.org/ |
| To watch videos of Sri Swamiji's lectures and kirtans | https://www.youtube.com/@namadwaargod |
| To subscribe to our English e-magazine | https://namadwaar.org/madhuramurali/ |
| To subscribe to our Tamil magazine | https://www.gurujisrimuralidharaswamigalmission.org/subscribe.php |
| To follow us on Facebook | https://www.facebook.com/globalorganisationfordivinity/ |
| To follow us on Instagram | https://www.instagram.com/namadwaar/ |
| To buy our Publications | https://madhuramstores.com/ |
