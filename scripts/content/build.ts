/**
 * Validates content/ and writes src/content/content.<locale>.json.
 *
 *   node scripts/content/build.ts            build, fail on any error
 *   node scripts/content/build.ts --release  also fail on unverified
 *                                            coordinates and needsReview items
 *
 * Layout read:
 *
 *   content/<locale>/chapters.yaml          list of chapters
 *   content/<locale>/features/**\/*.yaml     one feature per file
 *   content/<locale>/connect.yaml
 *   content/<locale>/strings.yaml
 *   content/<locale>/glossary.yaml          words explained in brackets on screen
 *   content/data/patasalas.json
 *   content/data/renovations.json
 *   content/data/centres.json
 *   content/assets.curation.yaml           media slots
 *
 * Also writes src/content/assets.manifest.json (slots joined with whatever
 * derivatives exist under public/media/) and .cache/assets.curation.json for
 * the Python asset scripts.
 *
 * Beyond the schema it checks ids are unique, parents and chapters exist, and
 * prints the review list: every needsReview record and every flag.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { chapter, centre, connect, content, feature, glossaryEntry, mediaSlot, patasala, renovation, strings } from '../../content/schema/index.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const contentDir = join(root, 'content');
const outDir = join(root, 'src', 'content');
const release = process.argv.includes('--release');

const errors: string[] = [];
const rel = (p: string) => relative(root, p).replaceAll('\\', '/');

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const full = join(dir, name);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
}

function load<T extends z.ZodType>(file: string, schema: T, fallback: z.input<T>): z.output<T> {
  let raw: unknown = fallback;
  if (existsSync(file)) {
    const body = readFileSync(file, 'utf8');
    try {
      raw = file.endsWith('.json') ? JSON.parse(body) : parseYaml(body);
    } catch (e) {
      errors.push(`${rel(file)}: cannot parse: ${(e as Error).message}`);
    }
  }
  const result = schema.safeParse(raw ?? fallback);
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${rel(file)}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    }
    return schema.parse(fallback);
  }
  return result.data;
}

function unique(kind: string, ids: string[]) {
  const seen = new Set<string>();
  for (const i of ids) {
    if (seen.has(i)) errors.push(`${kind}: duplicate id "${i}"`);
    seen.add(i);
  }
}

const emptyConnect = {
  offices: [],
  flags: [],
  publications: [],
  trustsIntro: 'pending',
  trusts: [],
  links: [],
  contact: { organisation: 'pending', address: [], phones: [], email: 'pending@example.org', page: 92 },
};

const patasalas = load(join(contentDir, 'data', 'patasalas.json'), z.array(patasala), []);
const renovations = load(join(contentDir, 'data', 'renovations.json'), z.array(renovation), []);
const centres = load(join(contentDir, 'data', 'centres.json'), z.array(centre), []);
unique('patasalas', patasalas.map((p) => p.id));
unique('renovations', renovations.map((r) => r.id));
unique('centres', centres.map((c) => c.id));

// Media slots and the manifest pages read through <Media id>.
const slots = load(join(contentDir, 'assets.curation.yaml'), z.array(mediaSlot), []);
unique('media slots', slots.map((s) => s.id));
const slotIds = new Set(slots.map((s) => s.id));
function checkMedia(owner: string, ids: string[]) {
  for (const m of ids) {
    if (!slotIds.has(m)) errors.push(`${owner}: media slot "${m}" is not declared in content/assets.curation.yaml (run node scripts/content/seed-slots.ts)`);
  }
}
for (const p of patasalas) checkMedia(`patasala ${p.id}`, p.media);

const mediaDir = join(root, 'public', 'media');
const manifest = Object.fromEntries(
  slots.map((slot) => {
    const metaFile = join(mediaDir, slot.id, 'meta.json');
    const built = slot.status !== 'placeholder' && existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')) : null;
    return [
      slot.id,
      {
        subject: slot.subject,
        caption: slot.caption ?? null,
        credit: slot.credit ?? null,
        focal: slot.focal,
        trim: slot.trim ?? null,
        status: built ? slot.status : 'placeholder',
        kind: slot.source?.split(':')[0] ?? null,
        ...(built ?? {}),
      },
    ];
  }),
);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'assets.manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
mkdirSync(join(root, '.cache'), { recursive: true });
writeFileSync(join(root, '.cache', 'assets.curation.json'), JSON.stringify(slots, null, 1) + '\n');
const filled = Object.values(manifest).filter((m) => m.status !== 'placeholder').length;
console.log(`media: ${slots.length} slots, ${filled} filled, ${slots.length - filled} placeholders`);

const locales = readdirSync(contentDir).filter(
  (d) => !['schema', 'data'].includes(d) && statSync(join(contentDir, d)).isDirectory(),
);
if (locales.length === 0) errors.push('content/: no locale directory (expected content/en/)');

const review: string[] = [];

for (const locale of locales) {
  const dir = join(contentDir, locale);
  const chapters = load(join(dir, 'chapters.yaml'), z.array(chapter), []);
  const features = walk(join(dir, 'features'))
    .filter((f) => /\.ya?ml$/.test(f))
    .flatMap((f) => {
      const before = errors.length;
      const parsed = load(f, feature.optional(), undefined);
      return parsed && errors.length === before ? [parsed] : [];
    });
  const connectData = load(join(dir, 'connect.yaml'), connect, emptyConnect);
  const uiStrings = load(join(dir, 'strings.yaml'), strings, {});
  const glossary = load(join(dir, 'glossary.yaml'), z.array(glossaryEntry), []);
  unique(`${locale} glossary`, glossary.flatMap((g) => g.match.map((m) => m.toLowerCase())));
  for (const g of glossary) {
    if (g.needsReview) review.push(`needsReview  ${locale}/glossary "${g.match[0]}" = "${g.gloss}" (source: ${g.source})`);
  }

  unique(`${locale} chapters`, chapters.map((c) => c.id));
  unique(`${locale} features`, features.map((f) => f.id));
  unique(`${locale} links`, connectData.links.map((l) => l.id));

  const chapterIds = new Set(chapters.map((c) => c.id));
  const featureIds = new Set(features.map((f) => f.id));
  for (const c of chapters) checkMedia(`chapter ${c.id}`, c.media);
  for (const p of connectData.publications) checkMedia(`publication ${p.id}`, p.media);
  for (const f of features) {
    checkMedia(`feature ${f.id}`, f.media);
    if (!chapterIds.has(f.chapter)) errors.push(`feature ${f.id}: unknown chapter "${f.chapter}"`);
    if (f.parent && !featureIds.has(f.parent)) errors.push(`feature ${f.id}: unknown parent "${f.parent}"`);
  }
  for (const c of centres) {
    if (c.institution && !featureIds.has(c.institution)) {
      errors.push(`centre ${c.id}: unknown institution "${c.institution}"`);
    }
  }

  features.sort((a, b) => a.chapter.localeCompare(b.chapter) || a.order - b.order);
  chapters.sort((a, b) => a.order - b.order);

  for (const c of chapters) {
    unique(`${locale} chapter ${c.id} copy`, c.copy.map((k) => k.id));
    for (const k of c.copy) {
      if (k.needsReview) review.push(`needsReview  ${locale}/${c.id}.copy.${k.id} (editorial beat copy)`);
    }
  }
  for (const r of [...chapters, ...features]) {
    if (r.needsReview) review.push(`needsReview  ${locale}/${r.id} (source: ${r.source})`);
    for (const f of r.flags) review.push(`flag         ${locale}/${r.id}.${f.field}: ${f.note}`);
  }

  for (const f of connectData.flags) review.push(`flag         ${locale}/connect.${f.field}: ${f.note}`);

  const built = content.safeParse({
    locale,
    chapters,
    features,
    patasalas,
    renovations,
    centres,
    connect: connectData,
    strings: uiStrings,
    glossary,
  });
  if (!built.success) {
    errors.push(...built.error.issues.map((i) => `${locale}: ${i.path.join('.')}: ${i.message}`));
    continue;
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `content.${locale}.json`), JSON.stringify(built.data, null, 1) + '\n');
  console.log(
    `${locale}: ${chapters.length} chapters, ${features.length} features, ${patasalas.length} patasalas, ` +
      `${renovations.length} renovations, ${centres.length} centres, ${connectData.trusts.length} trusts, ` +
      `${connectData.links.length} links`,
  );
}

for (const r of [...patasalas, ...renovations, ...centres]) {
  for (const f of r.flags) review.push(`flag         data/${r.id}.${f.field}: ${f.note}`);
}
const unverified = centres.filter((c) => !c.verified);
if (unverified.length) review.push(`unverified   ${unverified.length} of ${centres.length} centre coordinates`);

if (review.length) {
  console.log(`\nFor the owner (${review.length}):`);
  for (const line of review) console.log(`  ${line}`);
}
if (release) {
  if (unverified.length) errors.push(`release: ${unverified.length} centres have unverified coordinates`);
  const pending = review.filter((l) => l.startsWith('needsReview')).length;
  if (pending) errors.push(`release: ${pending} records still need review`);
}

if (errors.length) {
  console.error(`\n${errors.length} content error(s):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
