/**
 * Draws the built geodata around India for a person to sign off the boundary.
 *
 *   node scripts/geo/render-check.mjs
 *
 * Writes .cache/geo/india-check.png (and the .svg it was made from). Plain
 * equirectangular drawing, deliberately independent of the map engine, so what
 * is checked is the data itself.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from '../lib/browser.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const geo = join(root, 'public', 'geo');
const outDir = join(root, '.cache', 'geo');
mkdirSync(outDir, { recursive: true });

const BOX = { west: 60, east: 102, south: 4, north: 40 };
const SCALE = 36; // px per degree
const W = (BOX.east - BOX.west) * SCALE;
const H = (BOX.north - BOX.south) * SCALE;
const xy = ([lon, lat]) => `${((lon - BOX.west) * SCALE).toFixed(1)},${((BOX.north - lat) * SCALE).toFixed(1)}`;

function geometries(name) {
  const data = JSON.parse(readFileSync(join(geo, `${name}.json`), 'utf8'));
  return data.type === 'GeometryCollection'
    ? data.geometries.map((geometry) => ({ geometry, properties: {} }))
    : data.features;
}

function path(geometry) {
  const ring = (r) => `M${r.map(xy).join('L')}`;
  switch (geometry.type) {
    case 'Polygon':
      return geometry.coordinates.map(ring).join('') + 'Z';
    case 'MultiPolygon':
      return geometry.coordinates.map((p) => p.map(ring).join('') + 'Z').join('');
    case 'LineString':
      return ring(geometry.coordinates);
    case 'MultiLineString':
      return geometry.coordinates.map(ring).join('');
    default:
      return '';
  }
}

const layer = (name, attrs) =>
  geometries(name)
    .map((f) => `<path d="${path(f.geometry)}" ${attrs}/>`)
    .join('\n');

const marks = [
  ['Gilgit', 74.31, 35.92],
  ['Muzaffarabad', 73.47, 34.37],
  ['Aksai Chin', 79.5, 35.0],
  ['Leh', 77.58, 34.15],
  ['Tawang', 91.87, 27.59],
  ['Kavaratti', 72.64, 10.565],
  ['Port Blair', 92.73, 11.65],
  ['Chennai', 80.27, 13.08],
]
  .map(([label, lon, lat]) => {
    const [x, y] = xy([lon, lat]).split(',');
    return `<circle cx="${x}" cy="${y}" r="5" fill="#a01d16"/><text x="${+x + 9}" y="${+y + 6}" font-size="20" font-family="Arial" fill="#2b1a0e">${label}</text>`;
  })
  .join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#cfe0ea"/>
${layer('land', 'fill="#e9e2d2" fill-rule="evenodd"')}
${layer('world', 'fill="#e9e2d2" fill-rule="evenodd"')}
${layer('india', 'fill="#f3c98b" fill-rule="evenodd"')}
${layer('india-states', 'fill="#f3c98b" fill-rule="evenodd"')}
${layer('tn-district-borders', 'fill="none" stroke="#b9853a" stroke-width="0.6"')}
${layer('state-borders', 'fill="none" stroke="#8a5a1c" stroke-width="1.2"')}
${layer('country-borders', 'fill="none" stroke="#6b6b6b" stroke-width="1.4"')}
${layer('india-outline', 'fill="none" stroke="#6e3305" stroke-width="2.6"')}
${marks}
<text x="24" y="44" font-size="28" font-family="Arial" fill="#2b1a0e">India boundary check: Survey of India depiction (public/geo)</text>
</svg>`;

const svgFile = join(outDir, 'india-check.svg');
writeFileSync(svgFile, svg);

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(pathToFileURL(svgFile).href);
await page.screenshot({ path: join(outDir, 'india-check.png') });
await browser.close();
console.log(join(outDir, 'india-check.png'));
