/**
 * Geocodes the centres' printed addresses once, at authoring time, into
 * content/centres.candidates.json for a person to review. The kiosk never
 * geocodes: it only reads the stored coordinates.
 *
 *   node scripts/geo/geocode.mjs           query (or read the cache), write the candidates
 *   node scripts/geo/geocode.mjs --apply   also write accepted candidates into content/data/centres.json
 *   node scripts/geo/geocode.mjs --offline only use the cache; never query
 *
 * Service: OpenStreetMap Nominatim (https://nominatim.openstreetmap.org/search).
 * Usage policy (https://operations.osmfoundation.org/policies/nominatim/),
 * followed here: one thread on one machine, at most one request per second
 * (we wait 1.1 s), an identifying User-Agent, every response cached in
 * data-src/geo/geocode-cache.json so a rerun sends nothing it has sent
 * before, a small one-off job, and nothing but the centres' public printed
 * addresses is ever sent. Results are OpenStreetMap data (ODbL); see
 * public/geo/ATTRIBUTION.md.
 *
 * For each centre, progressively simpler queries derived from the printed
 * address are tried in order:
 *
 *   1. full      the address, cleaned for the query only (doubled commas,
 *                "PIN:-", a leading lowercase "l" read for "I")
 *   2. street    street + locality + postcode
 *   3. postcode  locality + postcode
 *   4. locality  locality + district/state
 *
 * The locality is the last place name in the address; when the address
 * carries none (Tiruttani prints only a street and a PIN), the centre's own
 * printed name is used and the query records that. Nothing else is supplied.
 *
 * A candidate passes when it lies in the centre's country, in its Indian state
 * where one is set, and within 25 km of the legacy approximate point. Of the
 * passing candidates the most precise wins; ties go to the earlier query and
 * then Nominatim's own ranking. A centre whose only candidates fail is
 * `suspicious` (its legacy point is kept); one with no result at all is
 * `not-found`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const centresFile = join(root, 'content', 'data', 'centres.json');
const candidatesFile = join(root, 'content', 'centres.candidates.json');
const cacheFile = join(root, 'data-src', 'geo', 'geocode-cache.json');

const ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'nd-kiosk-geocoder/1.0 (offline kiosk content build)';
const GAP_MS = 1100;
const MAX_KM = 25;
/** A locality match this far from the legacy point must name the printed place itself. */
const LOCALITY_KM = 15;

const apply = process.argv.includes('--apply');
const offline = process.argv.includes('--offline');

const COUNTRY_CODES = {
  India: 'in',
  USA: 'us',
  Canada: 'ca',
  Fiji: 'fj',
  Malaysia: 'my',
  Australia: 'au',
  'New Zealand': 'nz',
  Singapore: 'sg',
};

/* --- Cache and rate limit ------------------------------------------------- */

const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
let lastRequest = 0;
let sent = 0;

async function search(q, countrycodes) {
  const params = new URLSearchParams({ q, format: 'jsonv2', addressdetails: '1', limit: '3', 'accept-language': 'en' });
  if (countrycodes) params.set('countrycodes', countrycodes);
  const url = `${ENDPOINT}?${params}`;
  if (url in cache) return cache[url];
  if (offline) return null;
  const wait = lastRequest + GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest = Date.now();
  sent += 1;
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Nominatim answered ${response.status} for a query; stopping (cache kept).`);
  const body = await response.json();
  cache[url] = body;
  mkdirSync(dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
  return body;
}

/* --- Queries from the printed address ------------------------------------- */

const POSTCODE = /\b(\d{6})\b/;
const STREET = /\b(st|street|rd|road|theru|veedhi|avenue|ave|lane|cross|court|main|bazar|mada|car st|koil st|kovil st)\b/i;
const NOISE = /^(no\s*[:.,]?\s*\d|plot|door|unit|level|\d+[a-z]?(\s*[-/]\s*\d+)*$|\(|opp|near\b|c\s*\d|#)/i;
const STATES = ['tamil nadu', 'tamilnadu', 'karnataka', 'kerala', 'india'];

/** For the query only: the stored address is never changed. */
export function clean(address) {
  return address
    .replace(/PIN\s*:?\s*-?\s*(\d{6})/gi, '$1')
    .replace(/Pincode\s*-?\s*(\d{6})/gi, '$1')
    .replace(/,(\s*,)+/g, ',')
    .replace(/\b[lI]l(?=[a-z])/g, 'Il') // "llamaiyakkinar": OCR read the capital I as l
    .replace(/\bly(?=er\b)/g, 'Iy') // "lyer Bungalow"
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/[.,\s]+$/, '')
    .trim();
}

const POSTCODE_ABROAD = /\b[A-Z]\d[A-Z]\s*\d[A-Z]\d\b|\b\d{4,6}\b/g;
const strip = (p) => p.replace(/^[\s\-–:]+|[\s\-–:]+$/g, '').trim();

/**
 * The printed address read into its parts, most specific first, for building
 * simpler queries. Every word returned is a word of the printed address.
 */
export function parse(centre) {
  const india = centre.country === 'India';
  let ps = clean(centre.address)
    .replace(/\([^)]*\)/g, '')
    .split(',')
    .map(strip)
    .filter((p) => p && !new RegExp(`^(${centre.country}|india)$`, 'i').test(p));
  const postcode = india ? (centre.address.match(POSTCODE)?.[1] ?? null) : (ps.at(-1)?.match(POSTCODE_ABROAD)?.[0] ?? null);

  // Abroad, the last part carries the region ("GA 30040", "AB T6W 1A6", "Victoria", "47600 Selangor").
  let region = null;
  if (!india && ps.length > 1) {
    const tail = strip(ps.at(-1).replace(POSTCODE_ABROAD, ''));
    const known = /^([A-Z]{2}|Victoria|New South Wales|Washington|Virginia|Selangor|Singapore)$/;
    if (known.test(tail)) {
      region = tail;
      ps = ps.slice(0, -1);
    } else {
      ps = [...ps.slice(0, -1), tail];
    }
  }

  let street = null;
  let village = null;
  let taluk = null;
  let district = null;
  const places = [];
  for (const raw of ps) {
    let p = strip(raw.replace(POSTCODE, ''));
    for (const s of STATES) p = strip(p.replace(new RegExp(`\\b${s}\\b`, 'i'), ''));
    if (!p || p.length < 3 || NOISE.test(p)) continue;
    if (/\b(dist|district)\b\.?$/i.test(p)) district ??= strip(p.replace(/\bDIST\b\.?$/i, 'District'));
    else if (/\b(taluk|t\.?k)\.?$/i.test(p)) taluk ??= strip(p.replace(/\b(taluk|t\.?k)\.?$/i, ''));
    else if (/\bvillage$/i.test(p)) village ??= strip(p.replace(/\bvillage$/i, ''));
    else if (STREET.test(p) || /\bjalan\b/i.test(p)) street ??= p;
    else places.push({ p: strip(p.replace(/\bpanchayat$/i, '')), afterStreet: street !== null });
  }

  // Addresses run from specific to general: the locality is the last place after the street.
  const pool = street ? places.filter((x) => x.afterStreet) : places;
  let locality = null;
  let from = 'address';
  if (taluk && village) locality = village;
  else if (taluk) locality = taluk;
  else locality = pool.at(-1)?.p ?? null;
  if (!locality && village) locality = village;
  if (!locality) {
    locality = centre.name.replace(/\s*\(.*\)\s*$/, '');
    from = 'name';
  }
  const before = places.map((x) => x.p).filter((p) => p !== locality);
  const area = (taluk ? null : before.at(-1)) ?? (taluk && village ? null : village) ?? null;
  const context = taluk && village ? taluk : (district ?? region);
  return { postcode, street, area, locality, from, context, region, taluk: taluk && village ? taluk : null };
}

function queries(centre) {
  const { postcode, street, area, locality, from, context, region } = parse(centre);
  const where = centre.state ?? (region ? null : centre.country);
  const out = [];
  const add = (level, list, usesName = false) => {
    const q = list
      .filter(Boolean)
      .join(', ')
      .replace(/\s*,\s*/g, ', ')
      .replace(/(, )+$/, '')
      .trim();
    if (q && !out.some((o) => o.q.toLowerCase() === q.toLowerCase())) out.push({ level, q, ...(usesName ? { localityFrom: 'name' } : {}) });
  };
  const named = from === 'name';
  add('full', [clean(centre.address.replace(/\([^)]*\)/g, ''))]);
  if (street) add('street', [street, locality, region, postcode], named);
  if (area) add('area', [area, locality, region]);
  if (area && postcode) add('area', [area, postcode]);
  if (postcode) add('postcode', [locality, postcode], named);
  add('locality', [locality, context, where], named);
  if (context && context !== region) add('locality', [locality, region ?? where], named);
  // The PIN alone: Nominatim's postcode area, for a town whose OSM spelling differs from the print.
  if (postcode && centre.country === 'India') add('pin', [postcode]);
  return out;
}

/** Last resort when the address yields nothing that passes: the centre's printed name, as a place. */
function nameQuery(centre, tried) {
  const name = centre.name.replace(/\s*\(.*\)\s*$/, '');
  const q = [name, centre.state ?? centre.country].join(', ');
  if (tried.some((t) => t.q.toLowerCase().startsWith(name.toLowerCase()))) return null;
  return { level: 'name', q, localityFrom: 'name' };
}

/* --- Judging a result ----------------------------------------------------- */

const LOCALITY_TYPES = new Set([
  'city', 'town', 'village', 'hamlet', 'suburb', 'neighbourhood', 'quarter', 'city_district', 'borough',
  'municipality', 'locality', 'isolated_dwelling', 'postcode', 'residential',
]);

/**
 * What the result itself is: a numbered house or building (rooftop), a road
 * (street), a named place or postcode area (locality), some other point of
 * interest (poi), or a district or larger (region).
 */
function natureOf(result) {
  const rank = Number(result.place_rank);
  const kind = result.addresstype ?? result.type;
  if (['house', 'building'].includes(kind) || (result.address?.house_number && rank >= 28)) return 'rooftop';
  if (result.category === 'highway' || kind === 'road') return 'street';
  if (LOCALITY_TYPES.has(kind) || LOCALITY_TYPES.has(result.type)) return 'locality';
  if (rank >= 26) return 'poi';
  if (rank >= 13) return 'locality';
  return 'region';
}

const ORDER = { rooftop: 0, street: 1, locality: 2, region: 3 };
const words = (s) =>
  (s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !/^(street|road|theru|veedhi|avenue|lane|cross|court|south|north|east|west|koil|kovil|the)$/.test(w) && !/^\d+$/.test(w));
const has = (hay, needle) => !!needle && norm(hay).includes(norm(needle));

function km([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

const norm = (s) => (s ?? '').toLowerCase().replace(/[^a-z]/g, '');

/**
 * One result judged against the printed address. The precision is what the
 * result is, capped by what the query asked: a railway station named after
 * the town, found by asking for the town, places the centre no better than
 * the town does.
 */
function judge(centre, result, info, query) {
  const coords = [Number(result.lon), Number(result.lat)];
  const distanceKm = Math.round(km(centre.coords, coords) * 10) / 10;
  const display = result.display_name ?? '';
  const problems = [];
  const notes = [];
  const nature = natureOf(result);
  const asksForStreet = query.level === 'full' || query.level === 'street';
  let precision = nature;

  if (nature === 'poi') {
    // A named place of the address itself ("Sri KalyanaSrinivasa Perumal Koil") is a rooftop; any other is only near the locality.
    const placeNames = [info.area, info.locality, info.region, info.taluk, info.context].filter(Boolean);
    const named =
      query.level === 'full' && result.name?.length > 6 && has(query.q, result.name) && !placeNames.some((p) => norm(p) === norm(result.name));
    precision = named ? 'rooftop' : 'locality';
    if (!named) notes.push(`a point of interest ("${result.name || result.type}"), taken as the locality only`);
  }
  if (precision === 'rooftop' && nature === 'rooftop') {
    const number = result.address?.house_number;
    if (!number || !query.q.includes(number)) {
      precision = 'street';
      notes.push('a building, but not the printed number: taken as the street');
    }
  }
  if ((precision === 'rooftop' || precision === 'street') && !asksForStreet && nature !== 'poi') {
    precision = 'locality';
    notes.push(`found by a ${query.level} query: taken as the locality`);
  }
  if (precision === 'street' || (precision === 'rooftop' && nature === 'rooftop')) {
    // The road must be the printed one, and in the printed neighbourhood.
    const road = result.address?.road ?? result.name ?? '';
    const printed = words(info.street).filter((w) => !/^\d+(st|nd|rd|th)$/.test(w));
    if (!printed.length) {
      // "2nd St": every neighbourhood has one. It does not say which.
      precision = 'locality';
      notes.push('the printed street name is not distinctive: taken as the locality');
    } else if (!printed.some((w) => road.toLowerCase().replace(/[^a-z0-9]/g, '').includes(w))) problems.push(`on "${road}", not the printed street`);
    const where = info.area ?? (info.from === 'address' ? info.locality : null);
    const pinOk = info.postcode && display.replace(/\s/g, '').includes(info.postcode.replace(/\s/g, ''));
    if (!pinOk && where && !has(display, where)) problems.push(`not in ${where}${info.postcode ? ` or ${info.postcode}` : ''}`);
  }
  if (precision === 'locality' && distanceKm > LOCALITY_KM) {
    // Further than the legacy point's own rounding allows, and not the most specific printed place: the enclosing town, not the centre's.
    const most = info.area ?? info.locality;
    if (!has(display, most)) problems.push(`only the enclosing town (${result.name ?? '?'}), ${distanceKm} km from the legacy point; ${most} itself was not found`);
  }
  if (info.taluk && !has(display, info.taluk)) problems.push(`not in ${info.taluk} taluk`);

  const cc = COUNTRY_CODES[centre.country];
  if (cc && result.address?.country_code !== cc) problems.push(`in ${result.address?.country_code ?? 'no country'}, not ${cc}`);
  if (centre.country === 'India' && centre.state && norm(result.address?.state) !== norm(centre.state)) {
    problems.push(`in state "${result.address?.state ?? 'none'}", not ${centre.state}`);
  }
  if (precision === 'region') problems.push('only a district or region');
  if (distanceKm > MAX_KM) problems.push(`${distanceKm} km from the legacy point`);
  return {
    name: result.name || null,
    notes,
    coords: [Math.round(coords[0] * 1e5) / 1e5, Math.round(coords[1] * 1e5) / 1e5],
    precision,
    displayName: result.display_name,
    addresstype: result.addresstype ?? null,
    type: result.type ?? null,
    placeRank: Number(result.place_rank),
    osm: result.osm_type && result.osm_id ? `${result.osm_type}/${result.osm_id}` : null,
    distanceKm,
    passes: problems.length === 0,
    problems,
  };
}

/**
 * The more precise wins; at the same precision a named place beats a point of
 * interest, which beats a postcode area's estimated middle; then the earlier
 * query, then Nominatim's own order.
 */
const kindOf = (c) => (c.addresstype === 'postcode' ? 2 : c.notes.some((n) => n.includes('taken as the')) ? 1 : 0);
const better = (a, b) =>
  ORDER[a.precision] - ORDER[b.precision] || kindOf(a) - kindOf(b) || a.query - b.query || a.rank - b.rank;

/* --- Run ------------------------------------------------------------------ */

const centres = JSON.parse(readFileSync(centresFile, 'utf8'));

if (process.argv.includes('--queries')) {
  for (const c of centres) if (c.address) for (const q of queries(c)) console.log(`${c.id.padEnd(18)} ${q.level.padEnd(9)} ${q.q}${q.localityFrom ? "   [name]" : ""}`);
  process.exit(0);
}

const previous = existsSync(candidatesFile) ? JSON.parse(readFileSync(candidatesFile, 'utf8')) : null;
const legacyOf = new Map((previous?.centres ?? []).map((c) => [c.id, c.legacy]));
const records = [];

for (const centre of centres) {
  // The legacy point is the one the content carried before any geocoding; keep it across reruns.
  const legacy = legacyOf.get(centre.id) ?? (centre.coordSource === 'legacy-approx' ? centre.coords : null);
  const record = { id: centre.id, name: centre.name, country: centre.country, state: centre.state ?? null, address: centre.address, legacy, tried: [], chosen: null, status: 'not-found', note: null };
  records.push(record);
  if (!centre.address) {
    record.note = 'No printed address; nothing to geocode.';
    continue;
  }
  if (!legacy) {
    record.note = 'No legacy point to check against; not geocoded.';
    continue;
  }
  const subject = { ...centre, coords: legacy };
  let best = null;
  let anyResult = null;
  const list = queries(centre);
  const info = parse(centre);
  for (let i = 0; i < list.length; i += 1) {
    const query = list[i];
    const results = await search(query.q, COUNTRY_CODES[centre.country]);
    if (results === null) {
      record.tried.push({ ...query, results: null, note: 'not in the cache (--offline)' });
      continue;
    }
    const judged = results.map((r) => judge(subject, r, info, query));
    record.tried.push({ ...query, results: judged });
    for (const [j, c] of judged.entries()) {
      const cand = { ...c, query: i, level: query.level, q: query.q, rank: j };
      if (!anyResult || cand.distanceKm < anyResult.distanceKm) anyResult = cand;
      if (!c.passes) continue;
      if (!best || better(cand, best) < 0) best = cand;
    }
    // A rooftop that passes cannot be bettered by a simpler query.
    if (best?.precision === 'rooftop') break;
    if (i === list.length - 1 && !best) {
      const last = nameQuery(centre, list);
      if (last) list.push(last);
    }
  }
  if (best) {
    record.chosen = best;
    record.status = 'accepted';
  } else if (anyResult) {
    record.chosen = anyResult;
    record.status = 'suspicious';
    record.note = `Nearest result fails: ${anyResult.problems.join('; ')}. Legacy point kept.`;
  } else {
    record.note = 'No query returned a result. Legacy point kept.';
  }
}

const summary = {};
for (const r of records) {
  const key = r.status === 'accepted' ? `accepted ${r.chosen.precision}` : r.status;
  summary[key] = (summary[key] ?? 0) + 1;
}

writeFileSync(
  candidatesFile,
  `${JSON.stringify(
    {
      about:
        'Geocoding candidates for content/data/centres.json, written by scripts/geo/geocode.mjs from OpenStreetMap Nominatim (data (c) OpenStreetMap contributors, ODbL). Review with npm run geo:review.',
      service: ENDPOINT,
      maxKmFromLegacy: MAX_KM,
      localityKmFromLegacy: LOCALITY_KM,
      summary,
      centres: records,
    },
    null,
    2,
  )}\n`,
);

if (apply) {
  let changed = 0;
  for (const centre of centres) {
    const r = records.find((x) => x.id === centre.id);
    // A pin a person has placed or confirmed is never overwritten.
    if (centre.verified || centre.coordSource === 'manual') continue;
    if (r?.status === 'accepted') {
      centre.coords = r.chosen.coords;
      centre.coordSource = 'geocoded';
      centre.precision = r.chosen.precision;
      changed += 1;
    } else if (r?.legacy) {
      centre.coords = r.legacy;
      centre.coordSource = 'legacy-approx';
      centre.precision = 'locality';
    }
  }
  writeFileSync(centresFile, `${JSON.stringify(centres, null, 2)}\n`);
  console.log(`applied ${changed} geocoded coordinates to content/data/centres.json`);
}

console.log(`${sent} requests sent, ${Object.keys(cache).length} cached`);
console.log(summary);
