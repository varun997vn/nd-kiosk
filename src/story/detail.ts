/**
 * What a Detail sheet shows for each kind of record: "the rest of that
 * record's content", normalised to one shape so the sheet is one component.
 * Nothing is added here that the record does not hold.
 */
import {
  centre,
  connect,
  feature,
  figure,
  formatDate,
  patasala,
  proseOf,
  publication,
  renovation,
  t,
  type DatedEvent,
  type Renovation,
  type Festival,
  type Figure,
  type Timing,
} from './content.ts';
import type { DetailRef, Target } from './types.ts';

export type SheetModel = {
  kicker?: string;
  title: string;
  subtitle?: string;
  paragraphs: string[];
  sections: { heading: string; body: string[]; items: string[]; page?: number }[];
  facts: { label: string; value: string; page?: number }[];
  rows: { label: string; value: string; page?: number; target?: Target }[];
  timings: readonly Timing[];
  festivals: readonly Festival[];
  events: readonly DatedEvent[];
  figures: Figure[];
  tags: string[];
  media: string[];
  pages: number[];
  note?: string;
  /** Section to bring into view on opening. */
  openAt?: number;
  /** A centre the map can fly to: only records with coordinates have one. */
  mapCentreId?: string;
};

const empty = (title: string): SheetModel => ({
  title,
  paragraphs: [],
  sections: [],
  facts: [],
  rows: [],
  timings: [],
  festivals: [],
  events: [],
  figures: [],
  tags: [],
  media: [],
  pages: [],
});

export function sheetModel(ref: DetailRef): SheetModel {
  switch (ref.kind) {
    case 'feature': {
      const f = feature(ref.id);
      const prose = proseOf(f);
      return {
        ...empty(f.title),
        subtitle: f.subtitle,
        kicker: f.place ? [f.place.locality, f.place.state].filter(Boolean).join(', ') : undefined,
        paragraphs: f.body.length ? f.body : [f.standfirst],
        sections: f.sections,
        facts: f.facts,
        timings: f.timings,
        festivals: f.festivals,
        events: f.events,
        figures: f.stats.map((s) => figure(s, prose)),
        media: f.media,
        pages: f.pages,
        openAt: ref.section,
      };
    }
    case 'publication': {
      const p = publication(ref.id);
      return { ...empty(p.title), paragraphs: [p.standfirst, ...p.body], facts: p.facts, media: p.media, pages: [p.page] };
    }
    case 'patasala': {
      const p = patasala(ref.id);
      const facts: SheetModel['facts'] = [];
      if (p.students !== undefined) {
        facts.push({ label: t('label.students'), value: p.studentsQualifier ? `${p.studentsQualifier} ${p.students}` : String(p.students) });
      }
      if (p.adhyapaks !== undefined) facts.push({ label: t('label.adhyapaks'), value: String(p.adhyapaks) });
      return {
        ...empty(p.name),
        kicker: p.founded ? t('label.sinceDate', { date: formatDate(p.founded) }) : undefined,
        // Where the school is, as far as its page says: the building, the town, the district, the state.
        subtitle: [p.premises, p.place.locality, p.place.district && t('label.district', { name: p.place.district }), p.place.state].filter(Boolean).join(', '),
        paragraphs: p.foundedNote ? [p.foundedNote] : [],
        sections: p.notes.length ? [{ heading: '', body: [], items: p.notes }] : [],
        facts,
        tags: p.vedas,
        media: p.media,
        pages: [p.page],
      };
    }
    case 'renovation': {
      const r = renovation(ref.id);
      return {
        ...empty(r.temple),
        kicker: workDate(r),
        subtitle: r.place,
        paragraphs: r.work ? [r.work] : [],
        pages: [r.page],
      };
    }
    case 'centre': {
      const c = centre(ref.id);
      return {
        ...empty(c.name),
        // What the place is, in the book's own words (p. 75): every centre in the directory is a Namadwaar.
        kicker: feature('namadwaar').title,
        // a country or state the name already says is not said again beneath it ("Fiji", "Atlanta (USA)")
        subtitle: [c.state, c.country].filter((part): part is string => !!part && !c.name.includes(part)).join(', ') || undefined,
        paragraphs: [feature('namadwaar').standfirst],
        // Where the book prints no address nothing is put in its place: the sheet says so.
        facts: c.address ? [{ label: t('label.address'), value: c.address }] : [],
        note: c.address ? undefined : t('map.card.noAddress'),
        pages: [c.page],
        mapCentreId: c.id,
      };
    }
    case 'trust': {
      const trust = connect.trusts[ref.index];
      if (!trust) throw new Error(`detail: no trust ${ref.index}`);
      // An office is shown only when the book's contact page names this trust in its heading.
      // (The trusts page adds a state to a name the contact page prints without one: "..., AP".)
      const offices = connect.offices.filter((o) => o.name.includes(trust.name.replace(/,\s*[A-Z.]{2,4}$/, '')));
      return {
        ...empty(trust.name),
        tags: trust.tags.map((tag) => t(`tag.${tag}`)),
        sections: offices.map(officeSection),
        pages: [...new Set([trust.page, ...offices.map((o) => o.page)])],
      };
    }
    case 'offices':
      return {
        ...empty(t('action.ourOffices')),
        sections: connect.offices.map(officeSection),
        pages: [...new Set(connect.offices.map((o) => o.page))],
      };
    case 'rows':
      return { ...empty(ref.title), rows: ref.rows, pages: [...new Set(ref.rows.flatMap((r) => (r.page ? [r.page] : [])))] };
  }
}

/** The date of a completed work as its page prints it. */
export const workDate = (r: Renovation) => r.datePrinted ?? formatDate(r.date);

function officeSection(office: (typeof connect.offices)[number]) {
  return { heading: office.name, body: [office.address.join(' ')], items: office.phones, page: office.page };
}

/** Whether a sheet would add anything to what the page already shows. */
export function hasStory(ref: DetailRef): boolean {
  const model = sheetModel(ref);
  return model.paragraphs.length + model.sections.length + model.facts.length + model.rows.length > 0;
}