/**
 * Builds the kiosk's bundled geodata into public/geo/.
 *
 *   node scripts/geo/build.mjs
 *
 * Sources (downloaded once into data-src/geo/, checksummed):
 *
 *   - Natural Earth 10m countries, India point-of-view edition. A whole world
 *     drawn with India's claimed boundary, so India's neighbours already meet
 *     the right line. Public domain.
 *   - Survey of India states and districts, as redistributed by
 *     ramSeraph/indian_admin_boundaries (from the SOI Online Maps Portal).
 *
 * India itself, its states and Tamil Nadu's districts come from the Survey of
 * India data. The Natural Earth India polygon is discarded and the SOI outline
 * is cut out of the world layer, so nothing overlaps. `land` is the undivided
 * landmass drawn underneath, which fills any hairline between the two sources.
 * Borders are exported as lines so each is stroked exactly once.
 *
 * Output layers:
 *
 *   land.json              all land, one shape (base fill)
 *   world.json             countries except India: name, iso, continent, label point
 *   india.json             India, one shape (SOI)
 *   india-states.json      states and union territories: name, lgd
 *   tn-districts.json      Tamil Nadu districts: name
 *   country-borders.json   borders between countries (lines)
 *   india-outline.json     India's boundary and coast (lines): the exact SOI geometry,
 *                          filed as two features, part "mainland" and part "island"
 *   india-glow.json        the mainland's outer ring only, heavily simplified: a soft
 *                          line to draw a glow from. Never drawn as the boundary.
 *   places.json            label points and frames computed from the layers above:
 *                          India, each state, each Tamil Nadu district, each country
 *   state-borders.json     borders between states (lines)
 *   tn-district-borders.json
 *
 * tests/geo.test.ts asserts the result; scripts/geo/render-check.mjs draws it
 * for a person to sign off.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sevenZip from '7zip-min';
import mapshaper from 'mapshaper';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const src = join(root, 'data-src', 'geo');
const tmp = join(src, 'tmp');
const out = join(root, 'public', 'geo');

const SOURCES = [
  {
    file: 'ne_10m_admin_0_countries_ind.geojson',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries_ind.geojson',
    sha256: '3e67a5a6ddeff3247ca8400cd2514fd4a5ac6e5432823b25d610a7028597d45f',
  },
  {
    file: 'SOI_States.geojsonl.7z',
    url: 'https://github.com/ramSeraph/indian_admin_boundaries/releases/download/states/SOI_States.geojsonl.7z',
    sha256: '210bbb0d95d7e1b2a7ecd358d855c184521ef8f3cb2cdc566420b6384060f5ce',
  },
  {
    file: 'SOI_Districts.geojsonl.7z',
    url: 'https://github.com/ramSeraph/indian_admin_boundaries/releases/download/districts/SOI_Districts.geojsonl.7z',
    sha256: 'd160bc8cab093d58ba7f400a4ae44bd3d0ff521b7955bedfb0ff5dc5e8cc72ba',
  },
];

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

async function fetchSources() {
  mkdirSync(src, { recursive: true });
  for (const s of SOURCES) {
    const file = join(src, s.file);
    if (!existsSync(file)) {
      console.log(`downloading ${s.file}`);
      const res = await fetch(s.url);
      if (!res.ok) throw new Error(`${s.url}: HTTP ${res.status}`);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    const digest = sha256(file);
    if (digest !== s.sha256) {
      throw new Error(`${s.file}: checksum ${digest} does not match the pinned ${s.sha256}. Review the new source before updating the pin.`);
    }
  }
}

function unpack(archive) {
  return new Promise((ok, fail) => sevenZip.unpack(join(src, archive), src, (e) => (e ? fail(e) : ok())));
}

/** Newline-delimited GeoJSON to a FeatureCollection. */
function readLines(file) {
  return readFileSync(join(src, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

const collection = (features) => JSON.stringify({ type: 'FeatureCollection', features });

/** "TAMIL NADU" -> "Tamil Nadu"; keeps "and"/"&" readable. */
function titleCase(name) {
  return name
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/(^|[\s(-])([a-z])/g, (_, lead, ch) => lead + ch.toUpperCase())
    .replace(/\bAnd\b/g, 'and')
    .replace(/ & /g, ' and ');
}

await fetchSources();
for (const name of ['SOI_States', 'SOI_Districts']) {
  if (!existsSync(join(src, `${name}.geojsonl`))) await unpack(`${name}.geojsonl.7z`);
}

rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

// States: inter-state "DISPUTED (…)" slivers stay in so India's outline has no
// holes, but carry no name and are not drawn as states.
const states = readLines('SOI_States.geojsonl').map((f) => {
  const interState = f.properties.STATE.startsWith('DISPUTED');
  return {
    ...f,
    properties: {
      name: interState ? '' : titleCase(f.properties.STATE_C),
      lgd: interState ? 0 : f.properties.State_LGD,
    },
  };
});
writeFileSync(join(tmp, 'states.json'), collection(states));

const districts = readLines('SOI_Districts.geojsonl')
  .filter((f) => f.properties.STATE_C === 'TAMIL NADU')
  .map((f) => ({ ...f, properties: { name: titleCase(f.properties.District_C) } }));
writeFileSync(join(tmp, 'districts.json'), collection(districts));

const ne = JSON.parse(readFileSync(join(src, SOURCES[0].file), 'utf8'));
for (const f of ne.features) {
  const p = f.properties;
  f.properties = {
    name: p.NAME,
    iso: p.ADM0_A3,
    continent: p.CONTINENT,
    labelX: p.LABEL_X,
    labelY: p.LABEL_Y,
    labelRank: p.LABELRANK,
  };
}
writeFileSync(join(tmp, 'world.json'), JSON.stringify(ne));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const t = (f) => `"${join(tmp, f)}"`;

// Simplify each source on its own: mapshaper simplifies a whole dataset at
// once, so doing it after combining would compound the three settings.
for (const [name, keep] of [
  ['states', '3%'],
  ['districts', '6%'],
  ['world', '14%'],
]) {
  await mapshaper.runCommands(
    `-i ${t(`${name}.json`)} -simplify ${keep} keep-shapes -clean -o ${t(`${name}-s.json`)} format=geojson precision=0.0001`,
  );
}

await mapshaper.runCommands(
  [
    `-i ${t('states-s.json')} ${t('districts-s.json')} ${t('world-s.json')} combine-files`,
    '-rename-layers states,districts,world',

    // India from the Survey of India states.
    '-dissolve target=states + name=india',
    '-innerlines target=states + name=state-borders',
    '-lines target=india + name=india-outline',
    '-innerlines target=districts + name=tn-district-borders',

    // The rest of the world from Natural Earth, with SOI India cut out of it.
    '-dissolve target=world + name=land',
    '-erase target=world source=india',
    `-filter target=world "iso != 'IND'"`,
    '-innerlines target=world + name=country-borders',

    `-filter target=states "name != ''"`,
    '-rename-layers india-states target=states',
    '-rename-layers tn-districts target=districts',
    `-o target=* "${out}" format=geojson precision=0.0001 extension=json`,
  ].join(' '),
);

/* --- Derived layers -------------------------------------------------------
   Nothing below moves a vertex of the boundary. The outline is re-filed into
   two features with its coordinates untouched; the glow line is a subset of
   the mainland ring's own vertices; places.json holds points and boxes
   computed from the shapes, for labels and camera frames. */

const readGeo = (f) => JSON.parse(readFileSync(join(out, f), 'utf8'));
const geometriesOf = (data) => (data.type === 'GeometryCollection' ? data.geometries : data.features.map((f) => f.geometry));
const polygonsOf = (geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates);
const round = (n, places = 4) => Math.round(n * 10 ** places) / 10 ** places;

/** Planar area of a ring in square degrees, narrowed by latitude. */
function ringArea(ring) {
  let sum = 0;
  let lat = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
    lat += ring[i][1];
  }
  return Math.abs(sum / 2) * Math.cos(((lat / ring.length) * Math.PI) / 180);
}

/** Polygons largest first, each with the shift that brings it within 180 degrees of the largest one. */
function parts(geometry) {
  const sorted = polygonsOf(geometry)
    .map((rings) => ({ rings, area: ringArea(rings[0]), shift: 0 }))
    .sort((a, b) => b.area - a.area);
  const ref = sorted[0].rings[0][0][0];
  for (const part of sorted) {
    const lon = part.rings[0][0][0];
    part.shift = lon - ref > 180 ? -360 : lon - ref < -180 ? 360 : 0;
  }
  return sorted;
}

function boxOf(partsList) {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const part of partsList) {
    for (const [lon, lat] of part.rings[0]) {
      w = Math.min(w, lon + part.shift);
      e = Math.max(e, lon + part.shift);
      s = Math.min(s, lat);
      n = Math.max(n, lat);
    }
  }
  return [round(w, 3), round(s, 3), round(e, 3), round(n, 3)];
}

/**
 * A point well inside a polygon, for its name: on the parallel through the
 * middle of its height, the middle of the widest stretch that is inside.
 */
function innerPoint(rings) {
  const lats = rings[0].map((c) => c[1]);
  const lat = (Math.min(...lats) + Math.max(...lats)) / 2 + 1e-7;
  const crossings = [];
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > lat !== yj > lat) crossings.push(((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    }
  }
  crossings.sort((a, b) => a - b);
  let best = [crossings[0], crossings[1]];
  for (let i = 0; i + 1 < crossings.length; i += 2) {
    if (crossings[i + 1] - crossings[i] > best[1] - best[0]) best = [crossings[i], crossings[i + 1]];
  }
  return [round((best[0] + best[1]) / 2, 3), round(lat, 3)];
}

/** Douglas-Peucker: keeps a subset of the line's own vertices, so no point is invented. */
function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const len = Math.hypot(bx - ax, by - ay) || 1e-12;
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i += 1) {
      const d = Math.abs((by - ay) * points[i][0] - (bx - ax) * points[i][1] + bx * ay - by * ax) / len;
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    if (worst > tolerance && at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const indiaParts = parts(geometriesOf(readGeo('india.json'))[0]);
const mainland = indiaParts[0];

// The outline, re-filed: which of its lines belong to the mainland and which to islands.
{
  const mainlandVertices = new Set(mainland.rings.flatMap((ring) => ring.map((c) => c.join(','))));
  const lines = geometriesOf(readGeo('india-outline.json')).flatMap((g) =>
    g.type === 'LineString' ? [g.coordinates] : g.coordinates,
  );
  const isMainland = (line) => line.every((c) => mainlandVertices.has(c.join(',')));
  const feature = (part, coordinates) => ({
    type: 'Feature',
    properties: { part },
    geometry: { type: 'MultiLineString', coordinates },
  });
  const main = lines.filter(isMainland);
  const islands = lines.filter((line) => !isMainland(line));
  if (!main.length || !islands.length) throw new Error('india-outline: could not tell the mainland from the islands');
  writeFileSync(join(out, 'india-outline.json'), collection([feature('mainland', main), feature('island', islands)]));
  console.log(`india-outline: ${main.length} mainland line(s), ${islands.length} island lines, coordinates untouched`);
}

// The glow line: the mainland's outer ring at a tolerance of 0.05 degrees. One closed line, no islands, no holes.
{
  const TOLERANCE = 0.05;
  const ring = mainland.rings[0];
  // In two halves, because a closed ring has no chord to measure from.
  const half = Math.floor(ring.length / 2);
  const glow = [...simplify(ring.slice(0, half + 1), TOLERANCE), ...simplify(ring.slice(half), TOLERANCE).slice(1)];
  writeFileSync(
    join(out, 'india-glow.json'),
    collection([
      {
        type: 'Feature',
        properties: { use: 'glow only, not the boundary' },
        geometry: { type: 'LineString', coordinates: glow },
      },
    ]),
  );
  console.log(`india-glow: ${ring.length} -> ${glow.length} vertices`);
}

// Label points and frames.
{
  /** A part counts towards a country's frame when it is at least this share of its largest part. */
  const MAJOR = 0.25;
  const major = (list) => list.filter((p) => p.area >= list[0].area * MAJOR);
  const places = {
    // `box` is the mainland; `extent` takes in Lakshadweep and the Andaman and Nicobar Islands.
    india: { box: boxOf([mainland]), extent: boxOf(indiaParts), point: innerPoint(mainland.rings) },
    states: readGeo('india-states.json').features.map((f) => {
      const list = parts(f.geometry);
      return { name: f.properties.name, box: boxOf(major(list)), point: innerPoint(list[0].rings) };
    }),
    districts: readGeo('tn-districts.json').features.map((f) => {
      const list = parts(f.geometry);
      return { name: f.properties.name, point: innerPoint(list[0].rings) };
    }),
    countries: Object.fromEntries(
      readGeo('world.json').features.map((f) => {
        const list = parts(f.geometry);
        return [f.properties.iso, { name: f.properties.name, box: boxOf(major(list)), point: innerPoint(list[0].rings) }];
      }),
    ),
  };
  writeFileSync(join(out, 'places.json'), JSON.stringify(places));
}

const sizes = readdirSync(out)
  .filter((f) => f.endsWith('.json'))
  .map((f) => [f, statSync(join(out, f)).size]);
for (const [f, bytes] of sizes) console.log(`${f.padEnd(28)} ${(bytes / 1024).toFixed(0).padStart(6)} KB`);
console.log(`${'total'.padEnd(28)} ${(sizes.reduce((n, [, b]) => n + b, 0) / 1024).toFixed(0).padStart(6)} KB`);

const count = (f) => JSON.parse(readFileSync(join(out, f), 'utf8')).features.length;
console.log(`states and UTs: ${count('india-states.json')}, Tamil Nadu districts: ${count('tn-districts.json')}, countries: ${count('world.json')}`);

writeFileSync(
  join(out, 'ATTRIBUTION.md'),
  `# Geodata sources

Built by \`scripts/geo/build.mjs\`. Do not edit these files by hand.

| Layer | Source | Licence |
|---|---|---|
| World countries, land | Natural Earth 10m Admin 0 Countries, India point-of-view edition (v5.1.2), naturalearthdata.com | Public domain |
| India, states and union territories, Tamil Nadu districts | Survey of India, Online Maps Portal, as redistributed by github.com/ramSeraph/indian_admin_boundaries (and DataMeet) | Published by the redistributor as CC0 1.0 with a request to attribute DataMeet and the original government source. Survey of India's own terms should be read by the owner before public release. |
| Centre coordinates where \`coordSource\` is \`geocoded\` (content/data/centres.json) | Looked up once at authoring time from the centres' printed addresses with OpenStreetMap Nominatim (\`scripts/geo/geocode.mjs\`); candidates in content/centres.candidates.json. The kiosk never geocodes. | Data (c) OpenStreetMap contributors, Open Database Licence 1.0 (openstreetmap.org/copyright). The kiosk should credit "(c) OpenStreetMap contributors" wherever these pins are shown; the owner should confirm the wording and placement. |

India's external boundary, states and districts follow the Survey of India depiction. The Natural Earth India polygon is not used.

Derived files (no further source): \`india-glow.json\` is a subset of the vertices of the mainland ring of \`india.json\`, used only to draw a soft glow and never as the boundary; \`india-outline.json\` carries the exact outline filed as two features (mainland, islands); \`places.json\` holds label points and frames computed from the shapes.

Known limit: the district file dates from 2023 and has 37 districts for Tamil Nadu; Mayiladuthurai (formed in 2020) is not yet separate from Nagapattinam in it.
`,
);
