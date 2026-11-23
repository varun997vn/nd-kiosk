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
/** `label` is a short form of `title` for a lamp on a timeline: a cut of the same printed words, never new ones. */
const event = z.strictObject({ date: partialDate, title: text, label: text.optional(), page });
const stat = z.strictObject({
  value: z.number(),
  label: text,
  /** A short form of `label` for a counter on a page: a cut of the same printed words. */
  short: text.optional(),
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

/**
 * Editorial copy for one beat of a chapter that is not a content field word
 * for word: a headline or a line that restates sourced facts (the storyboards
 * mark these [new]). It stays `needsReview` until the owner approves it, at
 * which point `source` becomes `owner`. `{count}`, `{first}` and `{last}` are
 * filled from the data at run time, never typed.
 */
const words = (s: string) => s.trim().split(/\s+/).length;
export const beatCopy = z
  .strictObject({
    id,
    /** At most eight words (storyboard rule). */
    headline: text.optional(),
    standfirst: text.max(240).optional(),
    pages: z.array(page).default([]),
    source,
    needsReview: z.boolean().default(true),
  })
  .superRefine((value, ctx) => {
    if (!value.headline && !value.standfirst) {
      ctx.addIssue({ code: 'custom', message: 'beat copy needs a headline or a standfirst' });
    }
    if (value.headline && words(value.headline) > 8) {
      ctx.addIssue({ code: 'custom', message: 'a headline is at most eight words' });
    }
    if (value.source !== 'owner' && !value.needsReview) {
      ctx.addIssue({ code: 'custom', message: 'editorial beat copy must be needsReview until the owner approves it (then set source: owner)' });
    }
  });

export const chapter = z
  .strictObject({
    id,
    order: z.number().int().min(1),
    title: text,
    standfirst: text.max(240),
    body: z.array(text).default([]),
    media: z.array(id).default([]),
    /** Editorial headlines and lines for this chapter's beats; see beatCopy. */
    copy: z.array(beatCopy).default([]),
    ...provenance,
  })
  .superRefine(checkProvenance);

export const patasala = z.strictObject({
  id,
  name: text,
  /** The line of the printed heading that names the building the school is in (p. 41). */
  premises: text.optional(),
  place,
  founded: partialDate.optional(),
  foundedNote: text.optional(),
  students: z.number().int().positive().optional(),
  adhyapaks: z.number().int().positive().optional(),
  /** The qualifier the book prints before the figure ("nearly 28 students"), in its own word. */
  studentsQualifier: text.optional(),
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
  /** The date as the page prints it, where a single stored date cannot say it ("5,6 March 2022"). */
  datePrinted: text.optional(),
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

/**
 * A word a first-time visitor may not know, and the few plain words printed
 * in brackets after it where it first stands on a screen. `match` lists the
 * exact forms the word takes in content (singular, plural, spellings). A gloss
 * the book prints itself cites its page; any other is the kiosk's own wording
 * and stays `needsReview` until the owner approves it (then `source: owner`).
 */
export const glossaryEntry = z
  .strictObject({
    match: z.array(text).min(1),
    gloss: text.max(48),
    pages: z.array(page).default([]),
    source: z.enum(['pdf', 'owner', 'editorial']).default('editorial'),
    needsReview: z.boolean().default(true),
  })
  .superRefine((value, ctx) => {
    if (value.source === 'pdf' && value.pages.length === 0) ctx.addIssue({ code: 'custom', message: 'a gloss the book prints must cite its page' });
    if (value.source === 'editorial' && !value.needsReview) {
      ctx.addIssue({ code: 'custom', message: 'an editorial gloss must be needsReview until the owner approves it (then set source: owner)' });
    }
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
  glossary: z.array(glossaryEntry).default([]),
});

/**
 * A media slot (content/assets.curation.yaml). Every slot a feature names is
 * declared here from the start as a placeholder; assigning a `source` and
 * running the asset pipeline fills it without touching any page.
 *
 * `source` is `pdf:<file in .cache/pdf/images>`, `photos:<catalogue id>` or
 * `generated:<slot id>`. Generated art needs `approvedBy` before it builds.
 */
export const mediaSlot = z
  .strictObject({
    id,
    /** What the slot should show; drawn on the placeholder. */
    subject: text,
    page: page.optional(),
    source: z.string().regex(/^(pdf|photos|generated):[\w .()@-]+$/).optional(),
    caption: text.optional(),
    credit: text.optional(),
    /** Point that must survive any crop, 0 to 1 from the top left. */
    focal: z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).default({ x: 0.5, y: 0.5 }),
    /**
     * Fractions of the built image to cut from each edge wherever it is shown:
     * a title band printed into a slide, the empty margin of a cut-out. The
     * derivative is not rebuilt; <Media> shows only the remaining box.
     */
    trim: z
      .strictObject({
        top: z.number().min(0).max(0.8).default(0),
        right: z.number().min(0).max(0.8).default(0),
        bottom: z.number().min(0).max(0.8).default(0),
        left: z.number().min(0).max(0.8).default(0),
      })
      .optional(),
    /**
     * Boxes of a cut-out made fully transparent when the derivative is built,
     * as fractions of the original (x0, y0 top left; x1, y1 bottom right): stray
     * pixels left in its sky, such as overhead wires. Ignored for opaque images.
     */
    erase: z
      .array(
        z
          .strictObject({ x0: z.number().min(0).max(1), y0: z.number().min(0).max(1), x1: z.number().min(0).max(1), y1: z.number().min(0).max(1) })
          .refine((b) => b.x1 > b.x0 && b.y1 > b.y0, 'an erase box needs x1 > x0 and y1 > y0'),
      )
      .optional(),
    status: z.enum(['placeholder', 'draft', 'approved']).default('placeholder'),
    approvedBy: text.optional(),
    notes: text.optional(),
  })
  .superRefine((slot, ctx) => {
    if (slot.status !== 'placeholder' && !slot.source) {
      ctx.addIssue({ code: 'custom', message: 'a slot that is not a placeholder needs a source' });
    }
    if (slot.source?.startsWith('generated:') && slot.status === 'approved' && !slot.approvedBy) {
      ctx.addIssue({ code: 'custom', message: 'generated art needs approvedBy before it is approved' });
    }
  });

export type MediaSlot = z.infer<typeof mediaSlot>;

export type Feature = z.infer<typeof feature>;
export type Chapter = z.infer<typeof chapter>;
export type BeatCopy = z.infer<typeof beatCopy>;
export type Patasala = z.infer<typeof patasala>;
export type Renovation = z.infer<typeof renovation>;
export type Centre = z.infer<typeof centre>;
export type Connect = z.infer<typeof connect>;
export type GlossaryEntry = z.infer<typeof glossaryEntry>;
export type Content = z.infer<typeof content>;
