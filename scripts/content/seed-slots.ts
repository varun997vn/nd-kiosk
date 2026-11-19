/**
 * Declares every media slot the content names but content/assets.curation.yaml
 * does not yet have, as a placeholder. Existing entries are never changed.
 *
 *   node scripts/content/seed-slots.ts
 */
import { appendFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const file = join(root, 'content', 'assets.curation.yaml');

type Use = { page?: number; usedBy: string };
const uses = new Map<string, Use>();
const note = (ids: unknown, use: Use) => {
  for (const id of Array.isArray(ids) ? ids : []) if (!uses.has(id)) uses.set(id, use);
};

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const full = join(dir, n);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const en = join(root, 'content', 'en');
for (const c of parse(readFileSync(join(en, 'chapters.yaml'), 'utf8')) ?? []) {
  note(c.media, { page: c.pages?.[0], usedBy: `chapter ${c.id}` });
}
for (const f of walk(join(en, 'features')).filter((p) => /\.ya?ml$/.test(p))) {
  const d = parse(readFileSync(f, 'utf8'));
  note(d.media, { page: d.pages?.[0], usedBy: d.id });
}
const connect = parse(readFileSync(join(en, 'connect.yaml'), 'utf8'));
for (const p of connect.publications ?? []) note(p.media, { page: p.page, usedBy: `publication ${p.id}` });
for (const p of JSON.parse(readFileSync(join(root, 'content', 'data', 'patasalas.json'), 'utf8'))) {
  note(p.media, { page: p.page, usedBy: `patasala ${p.id}` });
}

if (!existsSync(file)) {
  writeFileSync(
    file,
    `# Media slots. One entry per image the kiosk shows.
#
# A slot starts as a placeholder. To fill it, set \`source\` and \`status: draft\`,
# then run the asset-ingest skill:
#   source: pdf:p012-x231.jpg     an image extracted from the book (.cache/pdf/images/)
#   source: photos:g064           a photo from the catalogue (.cache/photos/catalogue.json)
#   source: generated:<slot id>   generated illustration (needs approvedBy)
# \`subject\` says what the slot should show. \`focal\` is the point any crop must keep.
`,
  );
}

const declared = new Set<string>((parse(readFileSync(file, 'utf8')) ?? []).map((s: { id: string }) => s.id));
const words = (id: string) => id.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase());

let added = 0;
for (const [id, use] of [...uses].sort(([a], [b]) => a.localeCompare(b))) {
  if (declared.has(id)) continue;
  appendFileSync(
    file,
    `\n- id: ${id}\n  subject: ${words(id)}\n${use.page ? `  page: ${use.page}\n` : ''}  notes: Used by ${use.usedBy}.\n`,
  );
  added += 1;
}
console.log(`${added} slot(s) added, ${declared.size} already declared, ${uses.size} named by content`);
