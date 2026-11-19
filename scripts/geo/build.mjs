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
 *   india-outline.json     India's boundary and coast (line)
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

India's external boundary, states and districts follow the Survey of India depiction. The Natural Earth India polygon is not used.

Known limit: the district file dates from 2023 and has 37 districts for Tamil Nadu; Mayiladuthurai (formed in 2020) is not yet separate from Nagapattinam in it.
`,
);
