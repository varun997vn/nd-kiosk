/**
 * The shape of everything the kiosk says.
 *
 * Rule: every fact is traceable. A record lists the PDF pages it was taken
 * from, and each structured fact (a timing, a date, a number) carries its own
 * page. Anything that does not come from the book sets `source` to something
 * other than `pdf` and must be `needsReview` until the owner approves it.
 *
 * Prose lives per locale under content/<locale>/; tables of proper nouns and
 * numbers live under content/data/ and are shared by every locale.
 */
import { z } from 'zod';

export const PDF_PAGES = 92;

const page = z.number().int().min(1).max(PDF_PAGES);
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'kebab-case id');
const text = z.string().trim().min(1);
/** YYYY, YYYY-MM or YYYY-MM-DD, as precise as the book is. */
const partialDate = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, 'YYYY[-MM[-DD]]');

const source = z.enum(['pdf', 'source-md', 'namadwaar-org', 'owner']).default('pdf');

/** Something printed that looks wrong or inconsistent; kept as printed and raised with the owner. */
const flag = z.strictObject({ field: text, note: text });

const provenance = {
  pages: z.array(page).default([]),
  source,
  needsReview: z.boolean().default(false),
  flags: z.array(flag).default([]),
};

function checkProvenance(
  value: { pages: number[]; source: string; needsReview: boolean },
  ctx: z.RefinementCtx,
) {
  if (value.source === 'pdf' && value.pages.length === 0) {
    ctx.addIssue({ code: 'custom', message: 'a record sourced from the PDF must list its pages' });
  }
  if (value.source !== 'pdf' && value.source !== 'owner' && !value.needsReview) {
    ctx.addIssue({
      code: 'custom',
      message: `content from "${value.source}" must be needsReview until the owner approves it (then set source: owner)`,
    });
  }
}

const fact = z.strictObject({ label: text, value: text, page });
const timing = z.strictObject({ label: text, hours: text, page });
const festival = z.strictObject({ name: text, detail: text.optional(), page });
const event = z.strictObject({ date: partialDate, title: text, page });
const stat = z.strictObject({
  value: z.number(),
  label: text,
  approx: z.boolean().default(false),
  asOf: text.optional(),
  page,
});
const section = z.strictObject({
  heading: text,
  body: z.array(text).default([]),
  items: z.array(text).default([]),
  page,
});
const place = z.strictObject({
  locality: text,
  district: text.optional(),
  state: text.optional(),
  country: text.default('India'),
});

/** An institution, a place within the ashram, an activity or an outreach programme. */
export const feature = z
  .strictObject({
    id,
    kind: z.enum(['institution', 'ashram-place', 'activity', 'outreach']),
    chapter: id,
    order: z.number().int().min(0),
    parent: id.optional(),
    title: text,
    subtitle: text.optional(),
    place: place.optional(),
    /** One sentence a standing visitor will actually read. */
    standfirst: text.max(240),
    body: z.array(text).default([]),
    sections: z.array(section).default([]),
    facts: z.array(fact).default([]),
    timings: z.array(timing).default([]),
    festivals: z.array(festival).default([]),
    events: z.array(event).default([]),
    stats: z.array(stat).default([]),
    /** Media slot ids, declared in content/assets.curation.yaml. First is the hero. */
    media: z.array(id).default([]),
    ...provenance,
  })
  .superRefine(checkProvenance);

export const chapter = z
  .strictObject({
    id,
    order: z.number().int().min(1),
    title: text,
    standfirst: text.max(240),
    body: z.array(text).default([]),
    media: z.array(id).default([]),
    ...provenance,
  })
  .superRefine(checkProvenance);

export const patasala = z.strictObject({
  id,
  name: text,
  place,
  founded: partialDate.optional(),
  foundedNote: text.optional(),
  students: z.number().int().positive().optional(),
  adhyapaks: z.number().int().positive().optional(),
  studentsApprox: z.boolean().default(false),
  vedas: z.array(text).default([]),
  notes: z.array(text).default([]),
  media: z.array(id).default([]),
  page,
  flags: z.array(flag).default([]),
});

export const renovation = z.strictObject({
  id,
  /** Row order as printed, so the table can be checked against the page. */
  row: z.number().int().positive(),
  date: partialDate,
  temple: text,
  place: text.optional(),
  work: text.optional(),
  page,
  flags: z.array(flag).default([]),
});

const lonLat = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);

export const centre = z.strictObject({
  id,
  name: text,
  country: text,
  state: text.optional(),
  /** Exactly as printed; null where the book gives none or the printed one is flagged as wrong. */
  address: text.nullable(),
  coords: lonLat,
  coordSource: z.enum(['legacy-approx', 'geocoded', 'manual']),
  precision: z.enum(['rooftop', 'street', 'locality', 'unknown']),
  verified: z.boolean(),
  /** Feature id when this centre is also an institution in the book. */
  institution: id.optional(),
  page,
  flags: z.array(flag).default([]),
});

const link = z.strictObject({
  id,
  label: text,
  caption: text,
  url: z.url(),
  page,
});
const trust = z.strictObject({
  name: text,
  tags: z.array(z.enum(['80G', 'FCRA'])).default([]),
  page,
});
const publication = z.strictObject({
  id,
  title: text,
  standfirst: text.max(240),
  body: z.array(text).default([]),
  facts: z.array(fact).default([]),
  media: z.array(id).default([]),
  page,
});

export const connect = z.strictObject({
  publications: z.array(publication),
  trustsIntro: text,
  trusts: z.array(trust),
  links: z.array(link),
  contact: z.strictObject({
    organisation: text,
    address: z.array(text),
    phones: z.array(text),
    email: z.email(),
    page,
  }),
  /** The offices listed on the book's "Contact Us" page. */
  offices: z
    .array(z.strictObject({ name: text, address: z.array(text), phones: z.array(text), page }))
    .default([]),
  flags: z.array(flag).default([]),
});

/** UI strings: chapter rail labels, buttons, hints. Flat key to string. */
export const strings = z.record(z.string().regex(/^[a-z][a-zA-Z0-9.]*$/), text);

export const content = z.strictObject({
  locale: z.string(),
  chapters: z.array(chapter),
  features: z.array(feature),
  patasalas: z.array(patasala),
  renovations: z.array(renovation),
  centres: z.array(centre),
  connect,
  strings,
});

export type Feature = z.infer<typeof feature>;
export type Chapter = z.infer<typeof chapter>;
export type Patasala = z.infer<typeof patasala>;
export type Renovation = z.infer<typeof renovation>;
export type Centre = z.infer<typeof centre>;
export type Connect = z.infer<typeof connect>;
export type Content = z.infer<typeof content>;
