/**
 * Peacock and Lotus: static map sample, generated from the bundled geodata.
 *
 * Reads public/geo/*.json and content/data/centres.json and returns an SVG string
 * (1920x1080, Mercator) styled only with the theme's --map-* tokens. The geometry
 * is projected and drawn as it is; nothing is simplified, moved or redrawn, and the
 * India layers are written at full precision.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const geo = join(root, 'public', 'geo');

export const W = 1920;
export const H = 1080;
const K = 1600; // px per radian
const LON0 = 83;
const X0 = 905;
const LAT_TOP = 37.6;
const Y_TOP = 52;
const rad = Math.PI / 180;
const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2));
const M_TOP = merc(LAT_TOP);
export const project = ([lon, lat]) => [X0 + (lon - LON0) * rad * K, Y_TOP + (M_TOP - merc(Math.max(-80, Math.min(84, lat)))) * K];

const read = (name) => JSON.parse(readFileSync(join(geo, `${name}.json`), 'utf8'));
function geometries(name) {
  const data = read(name);
  return data.type === 'GeometryCollection'
    ? data.geometries.map((geometry) => ({ geometry, properties: {} }))
    : data.features;
}

const PAD = 60;
/** exact = true keeps every vertex at 2 decimals (India). Otherwise off-canvas rings are dropped and far vertices clamped. */
function ringPath(ring, exact, close) {
  const pts = ring.map(project);
  if (!exact) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (maxX < -PAD || minX > W + PAD || maxY < -PAD || minY > H + PAD) return '';
  }
  let out = '';
  let last = '';
  for (const [px, py] of pts) {
    const x = exact ? px : Math.max(-PAD * 4, Math.min(W + PAD * 4, px));
    const y = exact ? py : Math.max(-PAD * 4, Math.min(H + PAD * 4, py));
    const s = exact ? `${x.toFixed(2)},${y.toFixed(2)}` : `${x.toFixed(1)},${y.toFixed(1)}`;
    if (s === last) continue;
    out += (out ? 'L' : 'M') + s;
    last = s;
  }
  return out + (close ? 'Z' : '');
}
function path(geometry, exact = false) {
  switch (geometry.type) {
    case 'Polygon':
      return geometry.coordinates.map((r) => ringPath(r, exact, true)).join('');
    case 'MultiPolygon':
      return geometry.coordinates.map((p) => p.map((r) => ringPath(r, exact, true)).join('')).join('');
    case 'LineString':
      return ringPath(geometry.coordinates, exact, false);
    case 'MultiLineString':
      return geometry.coordinates.map((r) => ringPath(r, exact, false)).join('');
    default:
      return '';
  }
}
const layer = (features, attrs, exact = false) =>
  features
    .map((f) => path(f.geometry, exact))
    .filter(Boolean)
    .map((d) => `<path d="${d}" ${attrs}/>`)
    .join('\n');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function buildMap({ selectedId = 'chitradurga', clusterRadius = 74 } = {}) {
  const centres = JSON.parse(readFileSync(join(root, 'content', 'data', 'centres.json'), 'utf8'));
  const selected = centres.find((c) => c.id === selectedId);
  const states = geometries('india-states');
  const region = states.filter((f) => f.properties.name === selected.state);

  // Greedy screen-space clustering of every centre in view except the selected one.
  const inView = centres
    .filter((c) => c.id !== selectedId)
    .map((c) => ({ c, p: project(c.coords) }))
    .filter(({ p }) => p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H);
  // Agglomerative: keep merging the two closest groups until none are closer than clusterRadius,
  // so bubbles never overlap each other at this zoom.
  const clusters = inView.map((item) => ({ x: item.p[0], y: item.p[1], items: [item] }));
  for (;;) {
    let best = null;
    for (let i = 0; i < clusters.length; i += 1) {
      for (let j = i + 1; j < clusters.length; j += 1) {
        const d = Math.hypot(clusters[i].x - clusters[j].x, clusters[i].y - clusters[j].y);
        if (d < clusterRadius && (!best || d < best.d)) best = { i, j, d };
      }
    }
    if (!best) break;
    const a = clusters[best.i];
    const [b] = clusters.splice(best.j, 1);
    a.items.push(...b.items);
    a.x = a.items.reduce((s, i) => s + i.p[0], 0) / a.items.length;
    a.y = a.items.reduce((s, i) => s + i.p[1], 0) / a.items.length;
  }
  const outOfView = centres.filter((c) => {
    const p = project(c.coords);
    return !(p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H);
  });

  // Labels
  const wanted = ['Sri Lanka', 'Nepal', 'Bhutan', 'Bangladesh', 'Myanmar', 'Pakistan', 'Afghanistan', 'China', 'Thailand'];
  const world = read('world').features;
  const countryLabels = world
    .filter((f) => wanted.includes(f.properties.name))
    .map((f) => ({ name: f.properties.name, p: project([f.properties.labelX, f.properties.labelY]) }))
    .filter(({ p }) => p[0] > 60 && p[0] < 1340 && p[1] > 60 && p[1] < H - 60 && !(p[0] < 690 && p[1] < 480));
  const seas = [
    ['Arabian Sea', 64.5, 14.2],
    ['Bay of Bengal', 89.2, 14.2],
  ];

  // Graticule every 10 degrees
  let grat = '';
  for (let lon = 40; lon <= 130; lon += 10) {
    const [x] = project([lon, 0]);
    grat += `M${x.toFixed(1)},0V${H}`;
  }
  for (let lat = 0; lat <= 40; lat += 10) {
    const [, y] = project([0, lat]);
    grat += `M0,${y.toFixed(1)}H${W}`;
  }

  // Arcs from Maharanyam: one to the centre in view to the east, others leaving the frame.
  const home = project([80.0, 12.9]);
  const arc = (to, bend) => {
    const mx = (home[0] + to[0]) / 2;
    const my = (home[1] + to[1]) / 2;
    const dx = to[0] - home[0];
    const dy = to[1] - home[1];
    const len = Math.hypot(dx, dy);
    const cx = mx - (dy / len) * bend;
    const cy = my + (dx / len) * bend;
    return `M${home[0].toFixed(1)},${home[1].toFixed(1)}Q${cx.toFixed(1)},${cy.toFixed(1)} ${to[0].toFixed(1)},${to[1].toFixed(1)}`;
  };
  const arcs = [
    arc([W + 40, 1010], -150), // east and south
    arc([1560, H + 40], -90),
    arc([-40, 500], 200), // west
    arc([-40, 500], 110),
  ];

  const sel = project(selected.coords);
  const pin = (x, y) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
  <circle r="34" fill="url(#glow)"/>
  <circle r="11" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="3.5"/>
  <circle r="3.6" fill="var(--map-label-halo)"/>
</g>`;
  const bubble = (k) => {
    const n = k.items.length;
    const r = n >= 10 ? 32 : n >= 5 ? 28 : 24;
    const petals = Math.round((2 * Math.PI * r) / 13);
    let scallop = '';
    for (let i = 0; i < petals; i += 1) {
      const a = (i / petals) * Math.PI * 2;
      scallop += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="7.4"/>`;
    }
    return `<g transform="translate(${k.x.toFixed(1)},${k.y.toFixed(1)})">
  <circle r="${r + 30}" fill="url(#glow)"/>
  <g fill="var(--map-label-halo)">${scallop.replace(/r="7.4"/g, 'r="10.4"')}</g>
  <g fill="var(--color-accent)">${scallop}<circle r="${r}"/></g>
  <circle r="${r - 6}" fill="var(--map-pin)"/>
  <text y="8.500" text-anchor="middle" class="m-count">${n}</text>
</g>`;
  };

  const svg = `<svg class="map" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of South Asia with India emphasised and the centres marked">
<defs>
  <radialGradient id="glow">
    <stop offset="0" stop-color="var(--map-pin-glow)"/>
    <stop offset=".45" stop-color="var(--map-pin-glow)" stop-opacity=".55"/>
    <stop offset="1" stop-color="var(--map-pin-glow)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glow-active">
    <stop offset="0" stop-color="var(--map-pin-active)" stop-opacity=".7"/>
    <stop offset=".5" stop-color="var(--map-pin-active)" stop-opacity=".3"/>
    <stop offset="1" stop-color="var(--map-pin-active)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="space" cx="46%" cy="52%" r="75%">
    <stop offset="0" stop-color="var(--map-ocean)"/>
    <stop offset="1" stop-color="var(--map-space)"/>
  </radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#space)"/>
<path d="${grat}" fill="none" stroke="var(--map-graticule)" stroke-width="2"/>
<g fill="var(--map-land)" fill-rule="evenodd">
${layer(geometries('land'), '')}
${layer(world, '')}
</g>
<g fill="var(--map-india)" fill-rule="evenodd">
${layer(geometries('india'), '', true)}
${layer(states, '', true)}
</g>
<g fill="var(--map-region)" fill-rule="evenodd">
${layer(region, '', true)}
</g>
<g fill="none" stroke="var(--map-border-minor)" stroke-width="1.300" stroke-opacity=".5" stroke-linejoin="round">
${layer(geometries('state-borders'), '', true)}
</g>
<g fill="none" stroke="var(--map-border)" stroke-width="1.600" stroke-linejoin="round">
${layer(geometries('country-borders'), '')}
</g>
<g fill="none" stroke="var(--map-india-outline)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
${layer(geometries('india-outline'), '', true)}
</g>
<g class="m-sea">
${seas.map(([name, lon, lat]) => { const [x, y] = project([lon, lat]); return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="middle">${name}</text>`; }).join('\n')}
</g>
<g class="m-country">
${countryLabels.map(({ name, p }) => `<text x="${p[0].toFixed(0)}" y="${p[1].toFixed(0)}" text-anchor="middle">${esc(name)}</text>`).join('\n')}
</g>
<text class="m-india" x="${project([79, 22.6])[0].toFixed(0)}" y="${project([79, 22.6])[1].toFixed(0)}" text-anchor="middle">India</text>
<text class="m-region" x="${(sel[0] - 58).toFixed(0)}" y="${(sel[1] + 30).toFixed(0)}" text-anchor="end">${esc(selected.state)}</text>
<g fill="none" stroke="var(--map-arc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 12">
${arcs.map((d) => `<path d="${d}"/>`).join('\n')}
</g>
${clusters.filter((k) => k.items.length === 1).map((k) => pin(k.x, k.y)).join('\n')}
${clusters.filter((k) => k.items.length > 1).sort((a, b) => a.items.length - b.items.length).map(bubble).join('\n')}
<g transform="translate(${sel[0].toFixed(1)},${sel[1].toFixed(1)})">
  <circle r="74" fill="url(#glow-active)"/>
  <circle r="40" fill="none" stroke="var(--map-pin-active)" stroke-width="3" stroke-opacity=".6"/>
  <circle r="31" fill="var(--map-label)"/>
  <circle r="26" fill="var(--map-label-halo)"/>
  <use href="#rosette" transform="scale(.46)"/>
</g>
</svg>`;

  return {
    svg,
    selected,
    selectedXY: sel,
    clusters: clusters.map((k) => ({ x: Math.round(k.x), y: Math.round(k.y), n: k.items.length, names: k.items.map((i) => i.c.name) })),
    outOfView: outOfView.map((c) => ({ id: c.id, name: c.name, country: c.country, coords: c.coords })),
    total: centres.length,
    india: centres.filter((c) => c.country === 'India').length,
    countries: [...new Set(centres.map((c) => c.country))].length,
  };
}
