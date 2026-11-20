# Geodata sources

Built by `scripts/geo/build.mjs`. Do not edit these files by hand.

| Layer | Source | Licence |
|---|---|---|
| World countries, land | Natural Earth 10m Admin 0 Countries, India point-of-view edition (v5.1.2), naturalearthdata.com | Public domain |
| India, states and union territories, Tamil Nadu districts | Survey of India, Online Maps Portal, as redistributed by github.com/ramSeraph/indian_admin_boundaries (and DataMeet) | Published by the redistributor as CC0 1.0 with a request to attribute DataMeet and the original government source. Survey of India's own terms should be read by the owner before public release. |
| Centre coordinates where `coordSource` is `geocoded` (content/data/centres.json) | Looked up once at authoring time from the centres' printed addresses with OpenStreetMap Nominatim (`scripts/geo/geocode.mjs`); candidates in content/centres.candidates.json. The kiosk never geocodes. | Data (c) OpenStreetMap contributors, Open Database Licence 1.0 (openstreetmap.org/copyright). The kiosk should credit "(c) OpenStreetMap contributors" wherever these pins are shown; the owner should confirm the wording and placement. |

India's external boundary, states and districts follow the Survey of India depiction. The Natural Earth India polygon is not used.

Derived files (no further source): `india-glow.json` is a subset of the vertices of the mainland ring of `india.json`, used only to draw a soft glow and never as the boundary; `india-outline.json` carries the exact outline filed as two features (mainland, islands); `places.json` holds label points and frames computed from the shapes.

Known limit: the district file dates from 2023 and has 37 districts for Tamil Nadu; Mayiladuthurai (formed in 2020) is not yet separate from Nagapattinam in it.
