/**
 * Decodes the QR clips written by render_qr_clips.py.
 *
 *   node scripts/assets/decode_qr.mjs
 *
 * Prints each clip's position on the page and its payload, and writes
 * .cache/pdf/qr/decoded.json. Nothing is fetched: the payloads are only read.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../.cache/pdf/qr');
const clips = JSON.parse(readFileSync(resolve(dir, 'clips.json'), 'utf8'));

const decoded = clips.map((clip) => {
  const png = PNG.sync.read(readFileSync(resolve(dir, clip.file)));
  const hit = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  return { ...clip, payload: hit ? hit.data : null };
});

writeFileSync(resolve(dir, 'decoded.json'), JSON.stringify(decoded, null, 2));
for (const d of decoded) {
  console.log(`${d.file}  x=${d.bboxPt[0]} y=${d.bboxPt[1]}  ${d.payload ?? 'NOT DECODED'}`);
}
