/**
 * Writes map.html: a static 1920x1080 map sample drawn from the built geodata in
 * public/geo and the centres in content/data/centres.json, coloured only with the
 * theme's map tokens.
 *
 *   node docs/moodboards/daylight-manuscript/build-map.mjs
 *
 * India's boundary (india.json, india-outline.json, and the focused state) is
 * projected point for point: no simplification, no smoothing. Other layers are
 * thinned only below a third of a pixel.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { corners, esc, head, icon, sprite, use } from './motifs.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const geo = (name) => JSON.parse(readFileSync(join(root, 'public', 'geo', `${name}.json`), 'utf8'));
const centres = JSON.parse(readFileSync(join(root, 'content', 'data', 'centres.json'), 'utf8'));
const chapters = parse(readFileSync(join(root, 'content', 'en', 'chapters.yaml'), 'utf8'));
const chapter = chapters.find((c) => c.id === 'namadwaars');
// The book's own definition of a Namadwaar (p. 75), as restated in the content files.
const lede = parse(readFileSync(join(root, 'content/en/features/the-master-and-the-name/mahamantra-and-nama-kirtan.yaml'), 'utf8')).body.find((line) => line.includes('Namadwaar'));

// ---------- Projection: Mercator, India a little right of centre ----------
const W = 1920;
const H = 1080;
const K = 28.6; // px per degree of longitude
const LON0 = 82.6;
const X0 = 1226;
const mercator = (lat) => (Math.log(Math.tan(Math.PI / 4 + (Math.max(-80, Math.min(80, lat)) * Math.PI) / 360)) * 180) / Math.PI;
const Y_TOP = 46; // where India's northern tip sits
const NORTH = 37.1;
const project = ([lon, lat]) => [X0 + (lon - LON0) * K, Y_TOP + (mercator(NORTH) - mercator(lat)) * K];
const PAD = 120;
const clamp = ([x, y]) => [Math.max(-PAD, Math.min(W + PAD, x)), Math.max(-PAD, Math.min(H + PAD, y))];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const n2 = (v) => (Math.round(v * 100) / 100).toString();

function ring(coords, { exact, close }) {
  let out = '';
  let last = null;
  let count = 0;
  for (const c of coords) {
    const p = exact ? project(c) : clamp(project(c));
    if (!exact && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.35) continue;
    out += `${count ? 'L' : 'M'}${exact ? n2(p[0]) : n1(p[0])},${exact ? n2(p[1]) : n1(p[1])}`;
    last = p;
    count += 1;
  }
  if (count < 2) return '';
  return out + (close ? 'Z' : '');
}
function inView(coords) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of coords) {
    const [x, y] = project(c);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return maxX > -40 && minX < W + 40 && maxY > -40 && minY < H + 40;
}
function pathOf(geometry, { exact = false } = {}) {
  const poly = (p) => (exact || inView(p[0]) ? p.map((r) => ring(r, { exact, close: true })).join('') : '');
  const line = (l) => (exact || inView(l) ? ring(l, { exact, close: false }) : '');
  switch (geometry.type) {
    case 'Polygon':
      return poly(geometry.coordinates);
    case 'MultiPolygon':
      return geometry.coordinates.map(poly).join('');
    case 'LineString':
      return line(geometry.coordinates);
    case 'MultiLineString':
      return geometry.coordinates.map(line).join('');
    default:
      return '';
  }
}
const geometries = (data) => (data.type === 'GeometryCollection' ? data.geometries : data.features.map((f) => f.geometry));
const layer = (name, opts) => geometries(geo(name)).map((g) => pathOf(g, opts)).join('');

const world = geo('world');
const landPath = layer('land');
const worldPath = world.features.map((f) => pathOf(f.geometry)).join('');
const countryBorders = layer('country-borders');
const indiaPath = layer('india', { exact: true });
const indiaOutline = layer('india-outline', { exact: true });
const stateBorders = layer('state-borders');

// ---------- Centres: singles and clusters ----------
const india = centres.filter((c) => c.country === 'India');
const abroad = centres.filter((c) => c.country !== 'India');
const countries = new Set(centres.map((c) => c.country));
const CLUSTER = 24;
const SELECT = ['hubbali', 'ernakulam', 'chitradurga'];
const radius = (g) => (g.members.length > 1 ? 18 + Math.sqrt(g.members.length) * 2.6 : 11);
const groups = [];
for (const c of india.filter((x) => x.id !== SELECT[0])) {
  const [x, y] = project(c.coords);
  const g = groups.find((q) => Math.hypot(q.x - x, q.y - y) < CLUSTER);
  if (g) {
    g.members.push(c);
    g.x = (g.x * (g.members.length - 1) + x) / g.members.length;
    g.y = (g.y * (g.members.length - 1) + y) / g.members.length;
  } else groups.push({ x, y, members: [c] });
}
// Second pass: bubbles that would touch become one.
for (let merged = true; merged; ) {
  merged = false;
  for (const a of groups) {
    const b = groups.find((q) => q !== a && Math.hypot(q.x - a.x, q.y - a.y) < radius(q) + radius(a) - 1);
    if (!b) continue;
    const n = a.members.length + b.members.length;
    a.x = (a.x * a.members.length + b.x * b.members.length) / n;
    a.y = (a.y * a.members.length + b.y * b.members.length) / n;
    a.members.push(...b.members);
    groups.splice(groups.indexOf(b), 1);
    merged = true;
    break;
  }
}
{
  const c = india.find((x) => x.id === SELECT[0]);
  const [x, y] = project(c.coords);
  groups.push({ x, y, members: [c] });
}
const singles = groups.filter((g) => g.members.length === 1);
const clusters = groups.filter((g) => g.members.length > 1);
const selected = SELECT.map((id) => singles.find((g) => g.members[0].id === id)).find(Boolean) ?? singles[0];
const centre = selected.members[0];
const states = geo('india-states');
const region = states.features.find((f) => f.properties.name === centre.state);
const regionPath = pathOf(region.geometry, { exact: true });

// ---------- Drawing ----------
const graticule = (() => {
  let d = '';
  for (let lon = 40; lon <= 115; lon += 5) d += `M${n1(project([lon, 0])[0])},0V${H}`;
  for (let lat = 0; lat <= 40; lat += 5) d += `M0,${n1(project([0, lat])[1])}H${W}`;
  return d;
})();
const degreeLabels = (() => {
  let out = '';
  for (const lat of [20, 30]) out += `<text x="${W - 34}" y="${n1(project([0, lat])[1] - 8)}" text-anchor="end" class="deg">${lat}&deg; N</text>`;
  for (const lon of [70, 90]) out += `<text x="${n1(project([lon, 0])[0] + 8)}" y="${H - 34}" class="deg">${lon}&deg; E</text>`;
  return out;
})();

const neighbours = { PAK: null, AFG: null, NPL: null, BTN: [90.45, 27.45], BGD: [90.3, 23.9], LKA: [80.7, 7.75], MMR: [96.2, 21.3], CHN: [93, 33.6], THA: [101.2, 15.6] };
const countryLabels = world.features
  .filter((f) => f.properties.iso in neighbours)
  .map((f) => {
    const [x, y] = project(neighbours[f.properties.iso] ?? [f.properties.labelX, f.properties.labelY]);
    return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" class="country">${esc(f.properties.name)}</text>`;
  })
  .join('');
const sea = (text, lon, lat, lines = [text]) => {
  const [x, y] = project([lon, lat]);
  return lines.map((t, i) => `<text x="${n1(x)}" y="${n1(y + i * 40)}" text-anchor="middle" class="sea">${t}</text>`).join('');
};

const home = centres.find((c) => c.id === 'kalyanasrinivasa');
const arcs = ['singapore', 'malaysia']
  .map((id) => abroad.find((c) => c.id === id))
  .concat(abroad.filter((c) => c.country === 'Australia').slice(0, 1))
  .filter(Boolean)
  .map((c, i) => {
    const [x1, y1] = project(home.coords);
    const [x2, y2] = project(c.coords);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * (0.1 + i * 0.1);
    return `<path d="M${n1(x1)},${n1(y1)}Q${n1(mx)},${n1(my)} ${n1(x2)},${n1(y2)}"/>`;
  })
  .join('');

const pin = (g) => {
  const c = g.members[0];
  const lonely = groups.every((q) => q === g || q === selected || Math.hypot(q.x - g.x, q.y - g.y) > 62);
    return `<g class="pin" transform="translate(${n1(g.x)},${n1(g.y)})">
    <circle r="32" fill="transparent"/>
    <circle r="27" fill="url(#glow)"/>
    <circle r="14" fill="none" stroke="var(--map-pin-glow)" stroke-width="2"/>
    <circle r="8.500" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="2.500"/>
    <circle r="2.800" fill="var(--map-label-halo)"/>
    ${lonely ? `<text x="17" y="-11" class="place">${esc(c.name)}</text>` : ''}
  </g>`;
};
const bubble = (g) => {
  const r = radius(g);
  return `<g class="cluster" transform="translate(${n1(g.x)},${n1(g.y)})">
    <circle r="${n1(r + 17)}" fill="url(#glow)"/>
    <circle r="${n1(r)}" fill="var(--map-pin-glow)" stroke="var(--map-india-outline)" stroke-width="2"/>
    <circle r="${n1(r - 4)}" fill="none" stroke="var(--map-label-halo)" stroke-width="1.500"/>
    <text y="9" text-anchor="middle" class="count">${g.members.length}</text>
  </g>`;
};
const active = `<g transform="translate(${n1(selected.x)},${n1(selected.y)})">
    <circle r="46" fill="url(#glow-active)"/>
    <circle r="30" fill="none" stroke="var(--map-pin-active)" stroke-width="1.500" opacity=".55"/>
    <circle r="22" fill="none" stroke="var(--map-pin-active)" stroke-width="2"/>
    <path d="M0,0C-15,-19 -19,-28 -19,-36a19,19 0 0 1 38,0C19,-28 15,-19 0,0Z" fill="var(--map-pin-active)" stroke="var(--map-label-halo)" stroke-width="2.500"/>
    <circle cy="-36" r="7" fill="var(--map-label-halo)"/>
    <circle cy="-36" r="3" fill="var(--map-pin-active)"/>
  </g>`;

// The card sits in the sea to the west of the pin, joined to it by a leader line.
const card = { w: 400, x: Math.round(selected.x - 84 - 400), y: Math.round(selected.y - 132) };

const svg = `<svg class="map" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of South Asia showing centres in India">
  <defs>
    <radialGradient id="glow"><stop offset="0" stop-color="var(--map-pin-glow)" stop-opacity="1"/><stop offset=".5" stop-color="var(--map-pin-glow)" stop-opacity=".55"/><stop offset="1" stop-color="var(--map-pin-glow)" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow-active"><stop offset="0" stop-color="var(--map-pin-active)" stop-opacity=".5"/><stop offset=".6" stop-color="var(--map-pin-glow)" stop-opacity=".4"/><stop offset="1" stop-color="var(--map-pin-glow)" stop-opacity="0"/></radialGradient>
    <filter id="lift" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
    <path id="land" d="${landPath}"/>
    <path id="india" d="${indiaPath}"/>
  </defs>
  <rect width="${W}" height="${H}" fill="var(--map-ocean)"/>
  <path d="${graticule}" fill="none" stroke="var(--map-graticule)" stroke-width="1"/>
  <g fill="none" stroke="var(--map-graticule)" stroke-linejoin="round">
    <use href="#land" stroke-width="26" opacity=".3"/><use href="#india" stroke-width="26" opacity=".3"/>
    <use href="#land" stroke-width="15" opacity=".45"/><use href="#india" stroke-width="15" opacity=".45"/>
    <use href="#land" stroke-width="6" opacity=".9"/><use href="#india" stroke-width="6" opacity=".9"/>
  </g>
  <use href="#land" fill="var(--map-land)" fill-rule="evenodd"/>
  <path d="${worldPath}" fill="var(--map-land)" fill-rule="evenodd"/>
  <path d="${countryBorders}" fill="none" stroke="var(--map-border)" stroke-width="1.300" stroke-dasharray="7 4"/>
  <use href="#india" fill="var(--map-india-outline)" opacity=".34" filter="url(#lift)" transform="translate(0 8)"/>
  <use href="#india" fill="var(--map-india)" fill-rule="evenodd"/>
  <path d="${regionPath}" fill="var(--map-region)" fill-rule="evenodd"/>
  <path d="${stateBorders}" fill="none" stroke="var(--map-border-minor)" stroke-width="1.200" stroke-linejoin="round"/>
  <path d="${indiaOutline}" fill="none" stroke="var(--map-india-outline)" stroke-width="2.400" stroke-linejoin="round"/>
  ${degreeLabels}
  ${countryLabels}
  ${sea('Arabian Sea', 65.2, 23.6, ['Arabian', 'Sea'])}
  ${sea('Bay of Bengal', 89.2, 15.6, ['Bay of', 'Bengal'])}
  <text x="${n1(project([79, 23.2])[0])}" y="${n1(project([79, 23.2])[1])}" text-anchor="middle" class="india-name">India</text>
  <g fill="none" stroke="var(--map-arc)" stroke-width="2.500" stroke-dasharray="2 9" stroke-linecap="round">${arcs}</g>
  ${clusters.map(bubble).join('\n  ')}
  ${singles.filter((g) => g !== selected).map(pin).join('\n  ')}
  <path d="M${card.x + card.w},${n1(selected.y - 36)}H${n1(selected.x - 22)}" fill="none" stroke="var(--map-pin-active)" stroke-width="2"/><circle cx="${card.x + card.w}" cy="${n1(selected.y - 36)}" r="5" fill="var(--map-pin-active)"/>
  ${active}
</svg>`;

const css = `
html, body { width: ${W}px; height: ${H}px; overflow: hidden; }
body { position: relative; background: var(--map-space); }
.map { position: absolute; inset: 0; display: block; }
.map text { font-family: var(--font-body); }
.map .deg { font-size: 18px; fill: var(--color-ink-muted); paint-order: stroke; stroke: var(--map-ocean); stroke-width: 5px; }
.map .country { font-size: 19px; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; fill: var(--color-ink-muted); paint-order: stroke; stroke: var(--map-land); stroke-width: 5px; stroke-linejoin: round; }
.map .sea { font-family: var(--font-accent); font-style: italic; font-weight: 500; font-size: 38px; letter-spacing: .06em; fill: var(--color-ink-muted); opacity: .8; }
.map .india-name { font-family: var(--font-display); font-weight: 600; font-size: 76px; letter-spacing: .34em; text-transform: uppercase; fill: var(--map-india-outline); opacity: .36; }
.map .place { font-size: 20px; font-weight: 650; fill: var(--map-label); paint-order: stroke; stroke: var(--map-label-halo); stroke-width: 6px; stroke-linejoin: round; }
.map .count { font-family: var(--font-display); font-weight: 700; font-size: 28px; fill: var(--color-ink); font-variant-numeric: lining-nums; }

/* The sheet's own border: a double rule inside the bezel-safe edge */
.sheet { position: absolute; inset: 16px; border: 2px solid var(--color-accent-strong); pointer-events: none; }
.sheet::before { content: ''; position: absolute; inset: 5px; border: 1px solid var(--color-ornament); }

.cartouche { position: absolute; left: var(--space-edge); top: var(--space-edge); bottom: var(--space-edge); width: 424px; padding: 30px 36px 28px; display: flex; flex-direction: column; box-shadow: var(--shadow-3); }
.cartouche h1 { margin-top: 10px; }
.cartouche .standfirst { font-size: 30px; line-height: 1.18; color: var(--color-accent-ink); margin-top: 8px; }
.cartouche > * { flex: none; }
.cartouche .divider { width: 352px; height: 36px; margin: 10px 0 8px; }
.cartouche .lede { font-size: 20px; line-height: 1.5; color: var(--color-ink); margin-bottom: 16px; }
.stats { display: grid; grid-template-columns: 1.2fr 1fr 1.05fr; gap: 0 14px; }
.stats .stat { padding: 10px 0 8px; }
.stats .stat .num { font-size: 66px; }
.stats .stat .what { font-size: 18px; line-height: 1.3; }
.seg { display: grid; grid-template-columns: 1fr 1.3fr; margin-top: 18px; border-radius: var(--radius-md); box-shadow: inset 0 0 0 2px var(--color-accent-strong); background: var(--color-surface); padding: 5px; gap: 5px; }
.seg .btn { min-height: 64px; box-shadow: none; padding: 0 12px; }
.seg .btn:not(.btn--primary) { background: transparent; color: var(--color-accent-ink); }
.seg .btn:not(.btn--primary)::after { display: none; }
.legend { margin-top: 10px; display: grid; gap: 4px; }
.legend li { display: grid; grid-template-columns: 56px 1fr; align-items: center; gap: 12px; min-height: 50px; padding: 4px 0; font-size: 18px; line-height: 1.35; color: var(--color-ink); border-top: 1px solid var(--color-line); }
.legend li:first-child { border-top: 0; }
.legend svg { width: 56px; height: 48px; }
.cartouche .foot { margin-top: auto; display: flex; gap: 14px; }
.cartouche .foot .btn { flex: 1; }

.card { position: absolute; left: ${card.x}px; top: ${card.y}px; width: ${card.w}px; padding: 26px 32px 24px; box-shadow: var(--shadow-3); }
.card .state { display: flex; justify-content: space-between; align-items: center; }
.card h2 { margin-top: 2px; }
.card address { font-style: normal; font-size: 20px; line-height: 1.5; color: var(--color-ink); margin-top: 10px; padding-top: 12px; border-top: 1px solid var(--color-line-strong); }
.card .src { font-size: 18px; color: var(--color-ink-muted); margin-top: 8px; }
.card .actions { display: flex; gap: 12px; margin-top: 18px; }
.card .actions .btn--primary { flex: 1; padding: 0 24px; white-space: nowrap; }

.zoom { position: absolute; right: 52px; bottom: 52px; display: grid; gap: 12px; }
.zoom .btn { background: var(--color-surface-raised); box-shadow: var(--shadow-2), inset 0 0 0 2px var(--color-accent-strong); color: var(--color-accent-ink); }
.abroad { position: absolute; right: 148px; bottom: 52px; }
`;

const legendPin = `<svg viewBox="-28 -24 56 48"><circle r="21" fill="url(#glow)"/><circle r="9.500" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="2.500"/><circle r="2.800" fill="var(--map-label-halo)"/></svg>`;
const legendCluster = `<svg viewBox="-28 -24 56 48"><circle r="24" fill="url(#glow)"/><circle r="18" fill="var(--map-pin-glow)" stroke="var(--map-india-outline)" stroke-width="2"/><circle r="13.500" fill="none" stroke="var(--map-label-halo)" stroke-width="1.500"/></svg>`;
const legendArc = `<svg viewBox="-28 -24 56 48"><path d="M-24,12Q0,-24 24,6" fill="none" stroke="var(--map-arc)" stroke-width="2.500" stroke-dasharray="2 9" stroke-linecap="round"/></svg>`;

const html = `${head('Daylight Manuscript: map sample', `<style>${css}</style>`)}
<body>
${sprite()}
${svg}
<div class="sheet"></div>

<aside class="panel panel--framed cartouche paper">
  ${corners()}
  <div class="heading-row">${use('k-mark', 'class="heading-mark"')}<p class="label">Chapter ${chapter.order}</p></div>
  <h1 class="display-lg">${esc(chapter.title)}</h1>
  <p class="accent-italic standfirst">${esc(chapter.standfirst)}</p>
  ${use('k-divider', 'class="divider"')}
  <p class="lede">${esc(lede)}</p>
  <div class="stats">
    <div class="stat"><span class="num">${centres.length}</span><span class="what">centres in the directory</span></div>
    <div class="stat"><span class="num">${india.length}</span><span class="what">in India</span></div>
    <div class="stat"><span class="num">${countries.size}</span><span class="what">countries</span></div>
  </div>
  <div class="seg" role="tablist">
    <button class="btn btn--primary" role="tab" aria-selected="true">India</button>
    <button class="btn" role="tab">${icon('i-globe')}The world</button>
  </div>
  <ul class="legend">
    <li>${legendPin}<span>A centre. Touch it for the address.</span></li>
    <li>${legendCluster}<span>Several centres close together. Touch to move closer.</span></li>
    <li>${legendArc}<span>Towards the centres overseas.</span></li>
  </ul>
  <div class="foot">
    <button class="btn btn--secondary">${icon('i-prev')}Chapters</button>
    <button class="btn btn--secondary">${icon('i-home')}Home</button>
  </div>
</aside>

<article class="panel panel--framed card">
  ${corners()}
  <div class="state"><p class="label">${esc(centre.state)}</p></div>
  <h2 class="headline">${esc(centre.name)}</h2>
  <address>${esc(centre.address)}</address>
  <p class="src">In the Path of Love, p. ${centre.page}</p>
  <div class="actions">
    <button class="btn btn--primary" style="justify-content:space-between">Open this centre${icon('i-next')}</button>
    <button class="btn btn--quiet btn--round" aria-label="Close">${icon('i-close')}</button>
  </div>
</article>

<button class="btn btn--secondary abroad">${icon('i-globe')}${abroad.length} centres overseas</button>
<div class="zoom">
  <button class="btn btn--round" aria-label="Closer">${icon('i-plus')}</button>
  <button class="btn btn--round" aria-label="Further">${icon('i-minus')}</button>
</div>
</body>
</html>
`;

writeFileSync(join(here, 'map.html'), html);
console.log('map.html', `${Math.round(html.length / 1024)} KB`, `singles ${singles.length}, clusters ${clusters.map((c) => c.members.length).join('/')}, selected ${centre.id}`);
