/**
 * Writes map.html: a static 1920x1080 map sample drawn from the real geodata in
 * public/geo and the real centres in content/data/centres.json, coloured only
 * with the theme's map tokens.
 *
 *   node docs/moodboards/sanctum-lamplight/tools/build-map.mjs
 *
 * The geometry is only projected and rounded to a tenth of a pixel for drawing.
 * India's boundary is the Survey of India depiction from public/geo, unaltered.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { head, sprite, use, weave } from './motifs.mjs';
import { topbar } from './build-screen.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const geo = join(root, 'public', 'geo');
const out = join(here, '..', 'map.html');

// ---------- Projection: azimuthal equidistant about central India ----------
const W = 1920;
const H = 996; // below the top bar
const CENTRE = [82.5, 22.4];
const ORIGIN = [1000, 482];
const R = 1700; // px per radian, about 30 px per degree
const rad = Math.PI / 180;
const [l0, p0] = [CENTRE[0] * rad, CENTRE[1] * rad];

function project([lon, lat]) {
  const l = lon * rad - l0;
  const p = lat * rad;
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  const c = Math.acos(Math.max(-1, Math.min(1, cosc)));
  const k = c < 1e-9 ? 1 : c / Math.sin(c);
  return [
    ORIGIN[0] + R * k * Math.cos(p) * Math.sin(l),
    ORIGIN[1] - R * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)),
  ];
}

const PAD = 320;
const inside = ([x, y], pad = PAD) => x > -pad && x < W + pad && y > -pad && y < H + pad;

/** Projects a ring or line for drawing; thins points that are off screen or closer than 0.4 px. */
function trace(coords) {
  const pts = coords.map(project);
  if (!pts.some((p) => inside(p, 20))) return '';
  let d = '';
  let last = null;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (last) {
      const dist = Math.hypot(p[0] - last[0], p[1] - last[1]);
      const min = inside(p) || inside(last) ? 0.4 : 150;
      if (dist < min && i !== pts.length - 1) continue;
    }
    d += `${last ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    last = p;
  }
  return d;
}

function load(name) {
  const data = JSON.parse(readFileSync(join(geo, `${name}.json`), 'utf8'));
  return data.type === 'GeometryCollection'
    ? data.geometries.map((geometry) => ({ geometry, properties: {} }))
    : data.features;
}

function pathData(geometry) {
  const g = geometry;
  if (g.type === 'Polygon') return g.coordinates.map(trace).filter(Boolean).map((d) => d + 'Z').join('');
  if (g.type === 'MultiPolygon') return g.coordinates.flatMap((poly) => poly.map(trace).filter(Boolean).map((d) => d + 'Z')).join('');
  if (g.type === 'LineString') return trace(g.coordinates);
  if (g.type === 'MultiLineString') return g.coordinates.map(trace).filter(Boolean).join('');
  return '';
}

const layer = (features, attrs) => {
  const d = features.map((f) => pathData(f.geometry)).join('');
  return d ? `<path d="${d}" ${attrs}/>` : '';
};

// ---------- Data ----------
const world = load('world');
const states = load('india-states');
const centres = JSON.parse(readFileSync(join(root, 'content', 'data', 'centres.json'), 'utf8'));
const SELECTED = 'chitradurga';
const selected = centres.find((c) => c.id === SELECTED);
const region = states.filter((f) => f.properties.name === selected.state);
if (!region.length) throw new Error(`No state named ${selected.state}`);

const byCountry = {};
for (const c of centres) byCountry[c.country] = (byCountry[c.country] || 0) + 1;
const countries = Object.entries(byCountry).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const inState = centres.filter((c) => c.state === selected.state).length;

// Greedy clustering of the pins that fall on screen.
const CLUSTER = Number(process.env.CLUSTER || 46);
const onScreen = centres.map((c) => ({ c, xy: project(c.coords) })).filter((p) => inside(p.xy, -40));
const pool = onScreen.filter((p) => p.c.id !== SELECTED);
const groups = [];
while (pool.length) {
  // Seed with the pin that has the most neighbours, so bubbles sit on the dense places.
  let best = 0;
  let bestN = -1;
  pool.forEach((p, i) => {
    const n = pool.filter((q) => Math.hypot(q.xy[0] - p.xy[0], q.xy[1] - p.xy[1]) < CLUSTER).length;
    if (n > bestN) [best, bestN] = [i, n];
  });
  const seed = pool[best];
  const members = pool.filter((q) => Math.hypot(q.xy[0] - seed.xy[0], q.xy[1] - seed.xy[1]) < CLUSTER);
  for (const m of members) pool.splice(pool.indexOf(m), 1);
  groups.push({
    members,
    xy: [members.reduce((s, m) => s + m.xy[0], 0) / members.length, members.reduce((s, m) => s + m.xy[1], 0) / members.length],
  });
}
const radius = (g) => (g.members.length === 1 ? 14 : 19 + Math.sqrt(g.members.length) * 3.6);
// Declutter: nudge bubbles apart so none overlaps another or the selected pin (display only).
const fixed = [{ xy: project(selected.coords), r: 34, pinned: true }];
for (let pass = 0; pass < 40; pass++) {
  const all = [...groups.map((g) => ({ g, xy: g.xy, r: radius(g) })), ...fixed];
  for (const a of all) for (const b of all) {
    if (a === b || !a.g) continue;
    const dx = a.xy[0] - b.xy[0];
    const dy = a.xy[1] - b.xy[1];
    const d = Math.hypot(dx, dy) || 1;
    const want = a.r + b.r + 9;
    if (d < want) {
      const push = ((want - d) / d) * (b.g ? 0.5 : 1) * 0.5;
      a.g.xy = [a.g.xy[0] + dx * push, a.g.xy[1] + dy * push];
      a.xy = a.g.xy;
    }
  }
}
const singles = groups.filter((g) => g.members.length === 1);
const clusters = groups.filter((g) => g.members.length > 1);

// ---------- Drawing ----------
const f1 = (n) => n.toFixed(1);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function graticule() {
  let d = '';
  for (let lon = 40; lon <= 130; lon += 10) {
    const line = [];
    for (let lat = -20; lat <= 60; lat += 2) line.push([lon, lat]);
    d += trace(line);
  }
  for (let lat = -10; lat <= 50; lat += 10) {
    const line = [];
    for (let lon = 30; lon <= 135; lon += 2) line.push([lon, lat]);
    d += trace(line);
  }
  return `<path d="${d}" fill="none" stroke="var(--map-graticule)" stroke-width="1.2"/>`;
}

const label = (text, [x, y], cls, anchor = 'middle') =>
  `<text class="${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}">${esc(text)}</text>`;

const countryLabels = world
  .filter((f) => ['PAK', 'NPL', 'LKA', 'MMR', 'CHN', 'BGD', 'BTN', 'AFG', 'THA', 'LKA'].includes(f.properties.iso))
  .map((f) => {
    // China's label point is far north of this view; set it on the Tibetan plateau instead.
    const at = f.properties.iso === 'CHN' ? [88, 33.2] : f.properties.iso === 'THA' ? [100.2, 16] : f.properties.iso === 'MMR' ? [94.9, 21.6] : f.properties.iso === 'LKA' ? [83.6, 7.6] : [f.properties.labelX, f.properties.labelY];
    return label(f.properties.name.toUpperCase(), project(at), 'lbl-country');
  })
  .join('\n');

const seaLabels = [
  ['ARABIAN SEA', [67.9, 16.6]],
  ['BAY OF BENGAL', [88.6, 15.2]],
  
]
  .map(([t, at]) => label(t, project(at), 'lbl-sea'))
  .join('\n');

// Arcs from Madhurapuri Ashram towards the centres overseas, fading as they leave.
const home = project(centres.find((c) => c.id === 'kalyanasrinivasa').coords);
const arcs = centres
  .filter((c) => c.country !== 'India')
  .map((c, i) => {
    const far = project(c.coords);
    const len = Math.hypot(far[0] - home[0], far[1] - home[1]);
    const reach = Math.min(len, 560) / len;
    const end = [home[0] + (far[0] - home[0]) * reach, home[1] + (far[1] - home[1]) * reach];
    const nx = -(end[1] - home[1]);
    const ny = end[0] - home[0];
    const bend = far[0] > home[0] ? -0.1 : 0.1;
    const mid = [(home[0] + end[0]) / 2 + nx * bend, (home[1] + end[1]) / 2 + ny * bend];
    return `<linearGradient id="arc-${i}" gradientUnits="userSpaceOnUse" x1="${f1(home[0])}" y1="${f1(home[1])}" x2="${f1(end[0])}" y2="${f1(end[1])}"><stop offset="0" stop-color="var(--map-arc)" stop-opacity="0"/><stop offset=".12" stop-color="var(--map-arc)" stop-opacity=".7"/><stop offset="1" stop-color="var(--map-arc)" stop-opacity="0"/></linearGradient>
<path d="M${f1(home[0])},${f1(home[1])}Q${f1(mid[0])},${f1(mid[1])} ${f1(end[0])},${f1(end[1])}" fill="none" stroke="url(#arc-${i})" stroke-width="1.8" stroke-linecap="round"/>`;
  })
  .join('\n');

const pin = ({ xy, members }) => {
  const name = members[0].c.name;
  const left = true;
  const crowded = clusters.some((c) => Math.hypot(c.xy[0] - xy[0], c.xy[1] - xy[1]) < 90); // label away from the crowded south-east
  return `<g class="pin"><circle cx="${f1(xy[0])}" cy="${f1(xy[1])}" r="32" fill="url(#g-pin)"/>
<circle cx="${f1(xy[0])}" cy="${f1(xy[1])}" r="8" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="2.5"/>
<circle cx="${f1(xy[0] - 2)}" cy="${f1(xy[1] - 2)}" r="2.2" fill="var(--map-pin-active)"/>
${crowded ? '' : label(name, [xy[0] + (left ? -16 : 16), xy[1] + 7], 'lbl-pin', left ? 'end' : 'start')}</g>`;
};

const bubble = ({ xy, members }) => {
  const n = members.length;
  const r = radius({ members });
  return `<g class="cluster"><circle cx="${f1(xy[0])}" cy="${f1(xy[1])}" r="${f1(r + 22)}" fill="url(#g-pin)"/>
<circle cx="${f1(xy[0])}" cy="${f1(xy[1])}" r="${f1(r + 5)}" fill="none" stroke="var(--map-pin)" stroke-width="1.4" opacity=".8"/>
<circle cx="${f1(xy[0])}" cy="${f1(xy[1])}" r="${f1(r)}" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="3"/>
<text class="lbl-count" x="${f1(xy[0])}" y="${f1(xy[1] + 9)}" text-anchor="middle">${n}</text></g>`;
};

const sel = project(selected.coords);
const CARD = { x: 1404, y: 356, w: 468 };
const selectedPin = `<g class="pin-active">
<circle cx="${f1(sel[0])}" cy="${f1(sel[1])}" r="62" fill="url(#g-active)"/>
<circle cx="${f1(sel[0])}" cy="${f1(sel[1])}" r="32" fill="none" stroke="var(--color-highlight)" stroke-width="1.6" stroke-dasharray="1.5 7" stroke-linecap="round"/>
<circle cx="${f1(sel[0])}" cy="${f1(sel[1])}" r="21" fill="none" stroke="var(--color-highlight)" stroke-width="3"/>
<circle cx="${f1(sel[0])}" cy="${f1(sel[1])}" r="11" fill="var(--map-pin-active)" stroke="var(--map-label-halo)" stroke-width="3"/>
${label(selected.name, [sel[0] - 40, sel[1] + 8], 'lbl-pin lbl-active', 'end')}
</g>`;

const indiaOutline = layer(load('india-outline'), 'fill="none"');
const indiaAt = project([79.2, 23.4]);

const svg = `<svg class="map" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Map of South Asia with centres marked across India">
<defs>
  <radialGradient id="g-sheen" cx="50%" cy="46%" r="62%">
    <stop offset="0" stop-color="var(--color-accent)" stop-opacity=".17"/>
    <stop offset=".55" stop-color="var(--color-accent)" stop-opacity=".04"/>
    <stop offset="1" stop-color="var(--map-space)" stop-opacity=".0"/>
  </radialGradient>
  <radialGradient id="g-vignette" cx="52%" cy="50%" r="72%">
    <stop offset=".55" stop-color="var(--map-space)" stop-opacity="0"/>
    <stop offset="1" stop-color="var(--map-space)" stop-opacity=".92"/>
  </radialGradient>
  <radialGradient id="g-pin"><stop offset="0" stop-color="var(--map-pin-glow)"/><stop offset=".35" stop-color="var(--map-pin-glow)" stop-opacity=".45"/><stop offset="1" stop-color="var(--map-pin-glow)" stop-opacity="0"/></radialGradient>
  <radialGradient id="g-active"><stop offset="0" stop-color="var(--color-highlight)" stop-opacity=".7"/><stop offset=".4" stop-color="var(--color-highlight)" stop-opacity=".28"/><stop offset="1" stop-color="var(--color-highlight)" stop-opacity="0"/></radialGradient>
  <filter id="f-glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="var(--map-ocean)"/>
<rect width="${W}" height="${H}" fill="url(#g-sheen)" opacity="var(--glow-opacity)"/>
${graticule()}
${layer(load('land'), 'fill="var(--map-land)" fill-rule="evenodd"')}
${layer(world, 'fill="var(--map-land)" fill-rule="evenodd"')}
${layer(load('country-borders'), 'fill="none" stroke="var(--map-border)" stroke-width="1.5" stroke-linejoin="round"')}
<g opacity="var(--glow-opacity)"><g filter="url(#f-glow)" opacity=".75">${indiaOutline.replace('fill="none"', 'fill="none" stroke="var(--map-india-outline)" stroke-width="7"')}</g></g>
${layer(load('india'), 'fill="var(--map-india)" fill-rule="evenodd"')}
${layer(states, 'fill="var(--map-india)" fill-rule="evenodd"')}
${layer(region, 'fill="var(--map-region)" fill-rule="evenodd"')}
${layer(load('tn-district-borders'), 'fill="none" stroke="var(--map-border-minor)" stroke-width="0.7" opacity=".4"')}
${layer(load('state-borders'), 'fill="none" stroke="var(--map-border-minor)" stroke-width="1.2" opacity=".85" stroke-linejoin="round"')}
${indiaOutline.replace('fill="none"', 'fill="none" stroke="var(--map-india-outline)" stroke-width="2.4" stroke-linejoin="round"')}
<rect width="${W}" height="${H}" fill="url(#g-vignette)"/>
${countryLabels}
${seaLabels}
${label('INDIA', indiaAt, 'lbl-india')}
${label(selected.state.toUpperCase(), project([74.3, 12.9]), 'lbl-region', 'end')}
${arcs}
${singles.map(pin).join('\n')}
${clusters.map(bubble).join('\n')}
${selectedPin}
</svg>`;

const css = `
  html, body { width: 1920px; height: 1080px; overflow: hidden; }
  body { display: grid; grid-template-rows: var(--topbar-height) 1fr; background: var(--map-space); }
  .stage { position: relative; overflow: hidden; }
  .map { position: absolute; inset: 0; }
  .map text { font-family: var(--font-body); fill: var(--map-label); paint-order: stroke; stroke: var(--map-label-halo); stroke-linejoin: round; }
  .lbl-country { font-size: 19px; font-weight: 600; letter-spacing: 0.2em; stroke-width: 5px; opacity: 0.86; }
  .lbl-sea { font-family: var(--font-display) !important; font-size: 21px; font-weight: 420; letter-spacing: 0.34em; stroke-width: 0; fill: var(--color-ink-muted) !important; opacity: 0.8; }
  .lbl-india { font-family: var(--font-display) !important; font-size: 64px; font-weight: 520; letter-spacing: 0.3em; stroke-width: 0; opacity: 0.93; }
  .lbl-region { font-size: 18px; font-weight: 600; letter-spacing: 0.22em; stroke-width: 5px; }
  .lbl-pin { font-size: 21px; font-weight: 600; stroke-width: 6px; }
  .lbl-active { font-size: 24px; }
  .lbl-count { font-family: var(--font-display) !important; font-size: 26px; font-weight: 640; fill: var(--color-on-accent) !important; stroke: none !important; font-feature-settings: 'lnum'; }

  .side { position: absolute; left: var(--space-edge); top: 36px; bottom: 36px; width: 408px; padding: 30px 30px 26px; display: flex; flex-direction: column; isolation: isolate; overflow: hidden; }
  .side h1 { margin-top: 8px; }
  .side .standfirst { margin-top: 12px; color: var(--color-ink); }
  .stats { display: grid; grid-template-columns: 1fr 1fr; margin: 22px 0 6px; padding: 20px 0; border-top: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line); }
  .stats .stat + .stat { padding-left: 26px; border-left: 1px solid var(--color-line); }
  .stats .v { font-size: 68px; }
  .where-list { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
  .where-list button { min-height: 64px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border: 1px solid var(--color-line-strong); border-radius: var(--radius-md); font-size: 21px; font-weight: 500; color: var(--color-ink); background: var(--color-surface-sunk); }
  .where-list button b { font-family: var(--font-display); font-size: 25px; font-weight: 600; color: var(--color-accent-ink); font-feature-settings: 'lnum'; }
  .where-list button.on { background: var(--color-surface-tint); border-color: var(--color-accent); box-shadow: inset 5px 0 0 var(--color-accent); }
  .legend { margin-top: auto; display: grid; row-gap: 10px; padding-top: 18px; border-top: 1px solid var(--color-line); font-size: var(--text-label); color: var(--color-ink-muted); }
  .legend div { display: flex; align-items: center; gap: 14px; }
  .legend svg { width: 44px; height: 44px; flex: none; }

  .detail { position: absolute; left: ${CARD.x}px; top: ${CARD.y}px; width: ${CARD.w}px; padding: 28px 30px 30px; border-color: var(--color-line-strong); box-shadow: var(--shadow-3); }
  .detail .close { position: absolute; right: 16px; top: 16px; width: 64px; min-height: 64px; }
  .detail .badge { display: inline-flex; align-items: center; gap: 10px; height: 36px; padding: 0 14px; border-radius: 999px; background: var(--color-highlight); color: var(--color-on-accent); font-size: 18px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; }
  .detail h2 { margin-top: 16px; }
  .detail .place { margin-top: 4px; font-family: var(--font-display); font-size: 25px; color: var(--color-accent-ink); }
  .detail dl { margin-top: 18px; display: grid; row-gap: 14px; }
  .detail dt { font-size: 18px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--color-accent-ink); }
  .detail dd { margin-top: 2px; font-size: var(--text-body); line-height: 1.38; }
  .detail .row { display: flex; gap: 12px; margin-top: 24px; }
  .detail .btn { flex: 1; padding: 0 18px; } .detail .btn-primary { flex: 0 0 132px; }
  .detail .meta { display: flex; align-items: center; gap: 12px; margin-top: 18px; font-size: 18px; color: var(--color-ink-muted); }

  .zoom { position: absolute; right: var(--space-edge); top: 36px; display: flex; gap: 14px; align-items: center; }
  .hint { position: absolute; right: var(--space-edge); bottom: 36px; display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 24px; border-radius: 999px; background: var(--color-scrim); border: 1px solid var(--color-line-strong); font-size: 21px; font-weight: 500; color: var(--color-ink); }
`;

const legendPin = `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="url(#g-pin)"/><circle cx="22" cy="22" r="8" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="2.5"/></svg>`;
const legendBubble = `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="2.5"/><text x="22" y="29" text-anchor="middle" style="font-family:var(--font-display);font-size:20px;font-weight:640;fill:var(--color-on-accent)">9</text></svg>`;

const html = `${head('Map: Sanctum Lamplight sample', css)}
<body>
${sprite}
${topbar('Chapter 5 &nbsp;·&nbsp; Namadwaars')}
<div class="stage">
  ${svg}

  <aside class="side panel">
    ${weave({ opacity: 0.04, fade: 'linear-gradient(to top, #000 0, transparent 30%)' })}
    <div class="label" style="display:flex;gap:12px;align-items:center">${use('m-flame', 'mark')}Chapter 5</div>
    <h1 class="display-lg">Namadwaars</h1>
    <p class="standfirst body-lg">Doorways to the Divine Name, in India and around the globe.</p>
    <div class="stats">
      <div class="stat"><div class="v">${centres.length}</div><div class="k">centres in the book's directory</div></div>
      <div class="stat"><div class="v">${countries.length}</div><div class="k">countries</div></div>
    </div>
    <div class="where-list">
      ${countries.map(([name, n], i) => `<button class="${i === 0 ? 'on' : ''}">${esc(name)}<b>${n}</b></button>`).join('\n      ')}
    </div>
    <div class="legend">
      <div>${legendPin}One centre. Touch it for the address.</div>
      <div>${legendBubble}Several close together. Touch to open them out.</div>
    </div>
  </aside>

  <article class="detail panel">
    <button class="btn btn-icon close" aria-label="Close">${use('i-close')}</button>
    <span class="badge">Selected</span>
    <h2 class="headline">${esc(selected.name)}</h2>
    <p class="place">${esc(selected.state)}, ${esc(selected.country)}</p>
    <dl>
      <div><dt>Address</dt><dd>${esc(selected.address)}</dd></div>
    </dl>
    <div class="meta"><span class="source">Book page ${selected.page}</span>Pin placed at the locality</div>
    <div class="row">
      <button class="btn btn-secondary">All ${inState} in ${esc(selected.state)}</button>
      <button class="btn btn-primary">Next ${use('i-next')}</button>
    </div>
  </article>

  <div class="hint">${use('m-flame', 'mark')}Drag to turn the globe &nbsp;·&nbsp; touch a light to visit</div>

  <div class="zoom">
    <button class="btn btn-secondary">${use('i-globe')}Whole globe</button>
    <button class="btn btn-icon" aria-label="Zoom out">${use('i-minus')}</button>
    <button class="btn btn-icon" aria-label="Zoom in">${use('i-plus')}</button>
  </div>
</div>
</body>
</html>
`;

writeFileSync(out, html);
console.log(out, `${(html.length / 1024).toFixed(0)} KB`, `pins on screen: ${onScreen.length}, singles: ${singles.length}, clusters: ${clusters.map((c) => c.members.length).join(',')}`);
