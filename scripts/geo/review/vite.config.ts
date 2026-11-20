/**
 * The centre-coordinate review page: `npm run geo:review`.
 *
 * A separate Vite entry, never part of the kiosk build (the kiosk's
 * vite.config.js builds only the root index.html). It serves this folder,
 * with the repo's public/ for the bundled geodata, on 127.0.0.1 only, and
 * adds two dev-server routes:
 *
 *   GET  /__geo/data   content/data/centres.json and content/centres.candidates.json, read fresh
 *   POST /__geo/save   { id, coords?, verified, precision?, reset? } -> updates content/data/centres.json
 *
 * A pin moved by hand is saved with coordSource "manual". `reset` puts back
 * the geocoded candidate ("geocoded") or the legacy point ("legacy"). Every
 * record written is checked against the content schema first. The page makes
 * no request beyond this server.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { centre as centreSchema } from '../../../content/schema/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const centresFile = join(root, 'content', 'data', 'centres.json');
const candidatesFile = join(root, 'content', 'centres.candidates.json');
const PORT = 4179;

type LonLat = [number, number];
type Centre = {
  id: string;
  coords: LonLat;
  coordSource: 'legacy-approx' | 'geocoded' | 'manual';
  precision: 'rooftop' | 'street' | 'locality' | 'unknown';
  verified: boolean;
  [key: string]: unknown;
};
type Candidate = { id: string; legacy: LonLat | null; status: string; chosen: { coords: LonLat; precision: string } | null };

const PRECISIONS = ['rooftop', 'street', 'locality', 'unknown'] as const;

const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

const isLonLat = (v: unknown): v is LonLat =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90;
const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

function body(req: IncomingMessage): Promise<string> {
  return new Promise((ok, fail) => {
    let data = '';
    req.on('data', (chunk: Buffer) => {
      data += chunk;
      if (data.length > 10_000) fail(new Error('too large'));
    });
    req.on('end', () => ok(data));
    req.on('error', fail);
  });
}

/** Only this page may write: no other origin, and JSON only (which a plain cross-site form cannot send). */
function sameOrigin(req: IncomingMessage) {
  const origin = req.headers.origin;
  const allowed = [`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`];
  return (!origin || allowed.includes(origin)) && (req.headers['content-type'] ?? '').startsWith('application/json');
}

function writer(): Plugin {
  return {
    name: 'geo-review-writer',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__geo/data', (req, res) => {
        if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
        send(res, 200, { centres: readJson(centresFile), candidates: readJson(candidatesFile) });
      });
      server.middlewares.use('/__geo/save', async (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
        if (!sameOrigin(req)) return send(res, 403, { error: 'refused' });
        let input: { id?: unknown; coords?: unknown; verified?: unknown; precision?: unknown; reset?: unknown };
        try {
          input = JSON.parse(await body(req));
        } catch {
          return send(res, 400, { error: 'bad JSON' });
        }
        const centres = readJson<Centre[]>(centresFile);
        const index = centres.findIndex((c) => c.id === input.id);
        if (index < 0) return send(res, 404, { error: `no centre "${String(input.id)}"` });
        const before = centres[index]!;
        const next: Centre = { ...before };

        if (input.reset === 'geocoded' || input.reset === 'legacy') {
          const candidate = readJson<{ centres: Candidate[] }>(candidatesFile).centres.find((c) => c.id === before.id);
          if (input.reset === 'geocoded') {
            if (candidate?.status !== 'accepted' || !candidate.chosen) return send(res, 409, { error: 'no accepted geocoded point' });
            next.coords = candidate.chosen.coords;
            next.coordSource = 'geocoded';
            next.precision = candidate.chosen.precision as Centre['precision'];
          } else {
            if (!candidate?.legacy) return send(res, 409, { error: 'no legacy point recorded' });
            next.coords = candidate.legacy;
            next.coordSource = 'legacy-approx';
            next.precision = 'locality';
          }
          next.verified = false;
        } else {
          if (typeof input.verified !== 'boolean') return send(res, 400, { error: 'verified must be true or false' });
          if (input.coords !== undefined) {
            if (!isLonLat(input.coords)) return send(res, 400, { error: 'coords must be [lon, lat]' });
            const coords: LonLat = [round5(input.coords[0]), round5(input.coords[1])];
            if (coords[0] !== before.coords[0] || coords[1] !== before.coords[1]) {
              next.coords = coords;
              next.coordSource = 'manual';
            }
          }
          if (input.precision !== undefined) {
            if (!PRECISIONS.includes(input.precision as Centre['precision'])) return send(res, 400, { error: 'unknown precision' });
            next.precision = input.precision as Centre['precision'];
          }
          next.verified = input.verified;
        }

        const checked = centreSchema.safeParse(next);
        if (!checked.success) return send(res, 400, { error: checked.error.issues.map((i) => i.message).join('; ') });
        centres[index] = next;
        writeFileSync(centresFile, `${JSON.stringify(centres, null, 2)}\n`);
        server.config.logger.info(`geo:review  ${next.id}: ${next.coordSource} ${next.coords.join(', ')} verified=${next.verified}`);
        send(res, 200, { centre: next });
      });
    },
  };
}

export default defineConfig({
  root: here,
  publicDir: join(root, 'public'),
  base: './',
  plugins: [tailwindcss(), writer()],
  worker: { format: 'es' },
  // Dev server only: this page is never built.
  server: { host: '127.0.0.1', port: PORT, strictPort: true, open: true, fs: { allow: [root] } },
});
