/**
 * The journey, as data: every beat of the spine and every branch page,
 * assembled from content records. docs/storyboards/ is the specification;
 * the beat numbers here are the storyboards' numbers.
 *
 * A beat is { id, chapter, template, props }. Props name content (feature
 * ids, section and fact indices, media slots, beat copy ids) and the template
 * reads the rest, so a chapter changes by editing content or this list, never
 * by writing a page. Derived numbers (counts, first and last dates) are
 * computed here from the data tables and are never typed.
 */
import {
  centreCountries,
  centreStates,
  centres,
  chapter,
  chapters,
  childrenOf,
  connect,
  copy,
  feature,
  featuresOf,
  featuresWithFestivals,
  fill,
  formatDate,
  formatNumber,
  homeCountry,
  link as linkOf,
  patasalas,
  publication,
  renovations,
  t,
  yearOf,
} from './content.ts';
import { isFilled } from '../components/ui/Media.tsx';
import type { Beat, IndexItem, LinkPlate, PanelSpec, PlaceProps, Target } from './types.ts';

const CH = {
  master: 'the-master-and-the-name',
  ashram: 'madhurapuri-ashram',
  institutions: 'institutions',
  activities: 'activities',
  namadwaars: 'namadwaars',
  path: 'the-path-of-love',
  join: 'join-in',
} as const;

/** Chapter 2's opening picture while the chapter names none of its own. */
const ASHRAM_HERO = 'premika-varadan-deities';

/** Throws at start-up (and in tests) when the content a beat needs has gone. */
function need<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null) throw new Error(`journey: content is missing ${what}`);
  return value;
}
const toFeature = (id: string): Target => ({ to: 'feature', id });
const toBeat = (id: string): Target => ({ to: 'beat', id });
const plate = (label: string, target: Target): LinkPlate => ({ label, target });
const featurePlate = (id: string): LinkPlate => plate(feature(id).title, toFeature(id));
const section = (id: string, index: number) => need(feature(id).sections[index], `${id}.sections[${index}]`);
const factNamed = (id: string, label: string) =>
  need(feature(id).facts.find((f) => f.label === label), `${id}.facts "${label}"`);
/** Indices of the named facts, for the two rows beside a title; falls back to the first two. */
function factRows(id: string, ...labels: string[]): number[] {
  const facts = feature(id).facts;
  const found = labels.map((l) => facts.findIndex((f) => f.label === l)).filter((i) => i >= 0);
  return found.length ? found : facts.slice(0, 2).map((_, i) => i);
}
const count = (value: number, labelKey: string) => `${formatNumber(value)} ${t(labelKey)}`;

/** A Place page for a feature. */
function place(
  id: string,
  chapterId: string,
  featureId: string,
  props: Omit<PlaceProps, 'record' | 'panels'> & { panels?: PanelSpec[] } = {},
  branchOf?: string,
): Beat {
  return {
    id,
    chapter: chapterId,
    title: feature(featureId).title,
    branchOf,
    template: 'Place',
    props: { record: { type: 'feature', id: featureId }, panels: [], ...props },
  };
}

/* ==========================================================================
   1 The Master and the Name
   ========================================================================== */

function chapterOne(): Beat[] {
  const c = chapter(CH.master);
  const mantra = feature('mahamantra-and-nama-kirtan');
  const mantraSection = need(mantra.sections.find((s) => s.items.length === 4), 'the four lines of the Mahamantra');
  const god = feature('global-organisation-for-divinity');
  const meaning = feature('the-meaning-of-the-path-of-love');
  const hall = feature('bhagavata-bhavanam');
  const kuteeram = feature('chaitanya-kuteeram');
  const namadwaar = feature('namadwaar');
  const institutions = featuresOf(CH.institutions).filter((f) => f.kind === 'institution');
  const countries = centreCountries();

  /** The derived figures each chapter shows on the path of lamps (beat 1.5): a numeral over its noun. */
  const stat = (value: number, labelKey: string) => ({ value: formatNumber(value), label: t(labelKey) });
  const figures: Record<string, { value: string; label: string }[] | undefined> = {
    [CH.ashram]: [stat(childrenOf('madhurapuri-ashram').length, 'label.placesInAshram')],
    [CH.institutions]: [stat(institutions.length, 'label.institutions')],
    [CH.activities]: [stat(patasalas.length, 'label.vedaSchools'), stat(renovations.length, 'label.templeWorks')],
    [CH.namadwaars]: [stat(centres.length, 'label.centres'), stat(countries.length, 'attract.countries')],
    [CH.path]: [stat(childrenOf('utsavs-and-satsangs').length, 'label.youthProgrammes')],
    [CH.join]: [stat(connect.trusts.length, 'label.registeredTrusts')],
  };

  return [
    {
      id: '1.1',
      chapter: c.id,
      title: c.title,
      template: 'Opener',
      props: {
        headline: c.title,
        standfirst: c.standfirst,
        hero: c.media[0] ?? 'sri-swamiji-cover-portrait',
        lightbox: feature('sri-swamiji').media,
      },
    },
    place('1.2', c.id, 'sri-swamiji', {
      hero: 'sri-swamiji-seated-portrait',
      // The opening sentence is said once, on the attract screen and the Opener; here the doors lead.
      standfirst: false,
      facts: [],
      panels: [
        {
          kind: 'facts',
          facts: [0, 1, 2],
          // Each fact is a door to where that fact lives.
          targets: [toFeature('madhuvanam'), toFeature('madhurageetham-festival'), toBeat('7.2')],
        },
      ],
    }),
    {
      id: '1.3',
      chapter: c.id,
      title: mantraSection.heading,
      template: 'Statement',
      props: {
        headline: mantraSection.heading,
        standfirst: mantra.standfirst,
        lines: mantraSection.items,
        voice: 'mantra',
        action: plate(need(copy(c.id, 'where-it-is-chanted').headline, 'copy where-it-is-chanted'), {
          to: 'detail',
          ref: {
            kind: 'rows',
            title: need(copy(c.id, 'where-it-is-chanted').headline, 'copy where-it-is-chanted'),
            rows: [
              { label: hall.title, value: need(hall.timings[0], 'hall timing').hours, page: hall.timings[0]!.page, target: toFeature(hall.id) },
              {
                label: kuteeram.title,
                value: `${need(kuteeram.timings[0], 'kuteeram timing').label} · ${kuteeram.timings[0]!.hours}`,
                page: kuteeram.timings[0]!.page,
                target: toFeature(kuteeram.id),
              },
              {
                label: feature('keerthanavali-mandapam').title,
                value: factNamed('keerthanavali-mandapam', 'Daily routine').value,
                page: factNamed('keerthanavali-mandapam', 'Daily routine').page,
                target: toFeature('keerthanavali-mandapam'),
              },
              {
                label: chapter(CH.namadwaars).title,
                value: need(namadwaar.body[1], 'namadwaar.body[1]'),
                target: { to: 'chapter', id: CH.namadwaars },
              },
            ],
          },
        }),
        detail: { kind: 'feature', id: mantra.id },
      },
    },
    {
      id: '1.4',
      chapter: c.id,
      title: god.title,
      template: 'Statement',
      props: {
        headline: god.title,
        subtitle: god.subtitle,
        standfirst: god.standfirst,
        // "No self-interest. No name. No fame. Only God.", split at the full stops.
        lines: need(god.facts[0], 'the words on the emblem').value.match(/[^.]+\./g)?.map((s) => s.trim()) ?? [god.facts[0]!.value],
        voice: 'phrases',
        media: god.media[0],
        detail: { kind: 'feature', id: god.id },
      },
    },
    {
      id: '1.5',
      chapter: c.id,
      title: meaning.title,
      template: 'Index',
      props: {
        layout: 'columns',
        headline: meaning.title,
        subtitle: meaning.subtitle,
        standfirst: meaning.standfirst,
        lamps: true,
        // Each card: the chapter's numeral, its picture (filled in below from its Opener), its title and its figures.
        // The standfirst is left to the Opener, so the rail and this page do not print it a second time.
        items: chapters
          .filter((other) => other.order > c.order)
          .map((other) => ({
            id: other.id,
            keyPhrase: t('nav.chapter', { n: other.order }),
            title: other.title,
            stats: figures[other.id],
            target: { to: 'chapter', id: other.id },
          })),
        detail: { kind: 'feature', id: meaning.id },
      },
    },
  ];
}

/* ==========================================================================
   2 Madhurapuri Ashram
   ========================================================================== */

function chapterTwo(): Beat[] {
  const c = chapter(CH.ashram);
  const ashram = feature('madhurapuri-ashram');
  const gokulam = feature('gokulam');

  const land: IndexItem[] = [
    { phrase: factNamed(ashram.id, "Sri Rama's stay in the village, by legend").value, index: 0, sentence: 0 },
    {
      // "'Dwaravati' which means 'Dwaraka'": the name itself is the key phrase.
      phrase: factNamed(ashram.id, 'Name of the region in the stone inscriptions').value.match(/^'[^']+'/)?.[0] ?? section(ashram.id, 1).heading,
      index: 1,
      sentence: 1,
    },
    { phrase: section(ashram.id, 2).heading.split(' ')[0]!, index: 2, sentence: 0 },
  ].map(({ phrase, index, sentence }) => ({
    id: `land-${index}`,
    keyPhrase: phrase,
    // The heading says the key phrase again; it stays the section title of the Detail sheet.
    showTitle: false,
    title: section(ashram.id, index).heading,
    body: need(section(ashram.id, index).body[sentence], `${ashram.id}.sections[${index}].body[${sentence}]`),
    target: { to: 'detail', ref: { kind: 'feature', id: ashram.id, section: index } },
  }));

  // Places inside the boundary, then the two neighbours the book places beside it.
  const inside = childrenOf(ashram.id);
  const neighbours = [feature('sri-kalyanasrinivasa-perumal-temple'), feature('kanyakumari-sri-jaya-hanuman')];
  const planLinks: Record<string, LinkPlate> = {
    'sant-ekanatha-swami-dining-hall': featurePlate('annadhaanam'),
    'sri-sandeepani-gurukulam': featurePlate('veda-patasalas'),
  };
  const plan: IndexItem[] = [...inside, ...neighbours].map((f) => ({
    id: f.id,
    title: f.title,
    subtitle: f.subtitle,
    body: f.standfirst,
    media: f.media[0],
    group: f.parent === ashram.id ? 'inside' : 'outside',
    target: toFeature(f.id), // dropped below for places that have no page
    link: planLinks[f.id],
  }));

  return [
    {
      id: '2.1',
      chapter: c.id,
      title: c.title,
      template: 'Opener',
      props: {
        headline: c.title,
        standfirst: c.standfirst,
        // The presiding deities of the ashram (p. 8), sharp at full bleed. The soft video still of the
        // Nama Peetam stays in the Lightbox.
        hero: c.media[0] ?? ASHRAM_HERO,
        lightbox: [ASHRAM_HERO, ...ashram.media.filter((m) => m !== ASHRAM_HERO)],
      },
    },
    {
      id: '2.2',
      chapter: c.id,
      title: need(copy(c.id, 'the-land').headline, 'copy the-land'),
      template: 'Index',
      props: {
        layout: 'columns',
        headline: copy(c.id, 'the-land').headline!,
        standfirst: need(ashram.body[1], 'madhurapuri-ashram.body[1]'),
        items: land,
        detail: { kind: 'feature', id: ashram.id },
      },
    },
    {
      id: '2.3',
      chapter: c.id,
      title: section(ashram.id, 3).heading,
      returnLabel: t('nav.allPlaces', { n: plan.length }),
      template: 'Index',
      props: {
        layout: 'plan',
        headline: section(ashram.id, 3).heading,
        standfirst: need(ashram.body[2], 'madhurapuri-ashram.body[2]'),
        caption: copy(c.id, 'plan-caption').standfirst,
        items: plan,
      },
    },
    place('2.4', c.id, 'bhagavata-bhavanam', {
      facts: [0, 1],
      panels: [
        { kind: 'dayDial', since: { event: 0, label: need(copy(c.id, 'chanted-since').headline, 'copy chanted-since') } },
        { kind: 'garland' },
      ],
    }),
    place('2.5', c.id, 'nama-peetam', {
      facts: [0, 1],
      panels: [
        {
          kind: 'counters',
          feature: gokulam.id,
          stats: [0],
          note: need(gokulam.facts[0], 'gokulam.facts[0]').value,
          link: featurePlate(gokulam.id),
        },
      ],
    }),
    place('madhuvanam', c.id, 'madhuvanam', { facts: [0, 1] }, '2.3'),
    place('gokulam', c.id, 'gokulam', { facts: [0], panels: [{ kind: 'counters', stats: [0] }], links: [featurePlate('animal-welfare')] }, '2.3'),
  ];
}

/* ==========================================================================
   3 Institutions
   ========================================================================== */

/** Places that sit on the spine; every other institution is a branch page of 3.2. */
const FEATURED_INSTITUTIONS: Record<string, string> = {
  'kanyakumari-sri-jaya-hanuman': '3.4',
  'chaitanya-kuteeram': '3.5',
};

function chapterThree(): Beat[] {
  const c = chapter(CH.institutions);
  const institutions = featuresOf(c.id).filter((f) => f.kind === 'institution');
  const temple = feature('sri-kalyanasrinivasa-perumal-temple');

  /** What each branch page can draw from its content (storyboard 03, "Branch pages"). */
  const branchProps: Record<string, Omit<PlaceProps, 'record' | 'panels'> & { panels?: PanelSpec[] }> = {
    'sri-kalyanasrinivasa-perumal-temple': {
      facts: factRows(temple.id, 'Perumal faces', 'Theertham'),
      // The consecration date has its own panel: it is not a timing.
      panels: [{ kind: 'date', event: 0 }, { kind: 'dayDial' }, { kind: 'garland' }],
    },
    'yogiramsuratkumar-nama-ashram': {
      facts: factRows('yogiramsuratkumar-nama-ashram', 'Unique feature', 'Daily routine'),
      panels: [{ kind: 'date', event: 0 }],
    },
    'keerthanavali-mandapam': {
      facts: factRows('keerthanavali-mandapam', 'Where', 'Daily routine'),
      panels: [{ kind: 'date', event: 0 }],
    },
    'premika-vidya-kendra': {
      facts: [],
      panels: [{ kind: 'date', event: 0 }, { kind: 'gallery' }],
      links: [featurePlate('veda-patasalas')],
    },
    'sri-premika-janmasthan': { facts: [0, 1] },
    'sri-sundara-anjaneya-swami-temple': {
      facts: [],
      // The 2023 "first kumbhabhishekam" contradicts 2008 (content flag); left
      // off the axis until the owner resolves it. It stays in the Detail sheet.
      panels: [{ kind: 'dayDial' }, { kind: 'garland' }, { kind: 'timeline', skip: ['2023'] }],
    },
    'sri-niketan': { facts: [], panels: [{ kind: 'dayDial' }, { kind: 'garland' }, { kind: 'date', event: 0 }] },
    'sri-vanararajasimhan-namadwaar': {
      facts: [0, 1],
      links: [plate(chapter(CH.namadwaars).title, { to: 'chapter', id: CH.namadwaars })],
    },
  };

  return [
    {
      id: '3.1',
      chapter: c.id,
      title: c.title,
      template: 'Opener',
      props: {
        headline: c.title,
        standfirst: c.standfirst,
        hero: c.media[0] ?? 'kalyanasrinivasa-perumal-temple-mandapam',
        lightbox: ['kalyanasrinivasa-perumal-temple-mandapam'],
      },
    },
    {
      id: '3.2',
      chapter: c.id,
      title: need(copy(c.id, 'from-maharanyam-to-vrindavan').headline, 'copy from-maharanyam-to-vrindavan'),
      returnLabel: t('nav.allPlaces', { n: institutions.length }),
      template: 'Index',
      props: {
        layout: 'grid',
        headline: copy(c.id, 'from-maharanyam-to-vrindavan').headline!,
        count: { value: institutions.length, label: t('label.places') },
        items: institutions.map((f) => ({
          id: f.id,
          title: f.title,
          // Where it is: the town and the state, not the page's tagline.
          subtitle: f.place ? [f.place.locality.split(',').at(-1)!.trim(), f.place.state].filter(Boolean).join(', ') : f.subtitle,
          media: f.media[0],
          target: toFeature(f.id),
        })),
      },
    },
    {
      id: '3.3',
      chapter: c.id,
      title: need(copy(c.id, 'year-by-year').headline, 'copy year-by-year'),
      template: 'Timeline',
      props: {
        variant: 'events',
        headline: copy(c.id, 'year-by-year').headline!,
        standfirst: copy(c.id, 'year-by-year').standfirst,
        features: institutions.map((f) => f.id),
        skip: ['sri-sundara-anjaneya-swami-temple:2023'],
      },
    },
    place('3.4', c.id, 'kanyakumari-sri-jaya-hanuman', {
      facts: [],
      // The rule runs from the feet to the crown of the figure in `jaya-hanuman-full-figure`.
      measure: { stat: 0, top: 0.155, bottom: 0.745 },
      // `rest` keeps what each short label left off: on which day the seven weeks are counted.
      panels: [{ kind: 'counters', stats: [0, 1, 2], rest: true }, { kind: 'dayDial' }, { kind: 'garland' }],
    }),
    place('3.5', c.id, 'chaitanya-kuteeram', {
      standfirst: copy(c.id, 'chaitanya-kuteeram-short').standfirst,
      facts: [0],
      panels: [{ kind: 'dayDial' }, { kind: 'garland' }, { kind: 'timeline' }],
      links: [featurePlate('yogiramsuratkumar-nama-ashram')],
    }),
    ...institutions
      .filter((f) => !(f.id in FEATURED_INSTITUTIONS))
      .map((f) => place(f.id, c.id, f.id, branchProps[f.id] ?? {}, '3.2')),
  ];
}

/* ==========================================================================
   4 Activities
   ========================================================================== */

function chapterFour(): Beat[] {
  const c = chapter(CH.activities);
  const overview = feature('activities-overview');
  const veda = feature('veda-patasalas');
  const works = feature('temple-renovation');
  const welfare = feature('animal-welfare');
  const health = feature('health-care');
  const cleanUp = feature('god-clean-up-day');
  const villages = feature('model-villages');
  const isai = feature('deiva-tamizh-isai-vizha');

  const firstWork = need(renovations.map((r) => r.date).sort()[0], 'a first renovation');
  const lastWork = need(renovations.map((r) => r.date).sort().at(-1), 'a last renovation');
  // The legend's first entry is the commonest kind of work, by count, in the book's own word.
  const kinds = new Map<string, number>();
  for (const r of renovations) if (r.work) kinds.set(r.work, (kinds.get(r.work) ?? 0) + 1);
  const commonest = need([...kinds].sort((a, b) => b[1] - a[1])[0], 'a kind of work')[0];

  /** The derived figure on each card of 4.2, where the data gives one. */
  const cardFigure: Record<string, string | undefined> = {
    'veda-patasalas': count(patasalas.length, 'label.patasalas'),
    'temple-renovation': count(renovations.length, 'label.works'),
    'deiva-tamizh-isai-vizha': isai.events[0] && t('label.heldSince', { year: yearOf(isai.events[0].date) }),
    'animal-welfare': welfare.stats[0] && `${welfare.stats[0].value} ${welfare.stats[0].label.split(' ')[0]}`,
    'health-care': health.events[0] && t('label.campsSince', { year: yearOf(health.events[0].date) }),
    'god-clean-up-day': cleanUp.timings[0]?.hours,
    annadhaanam: count(section('annadhaanam', 0).items.length, 'label.koodams'),
    'model-villages': count(villages.sections.length, 'label.villages'),
  };
  // Every activity with a page of its own; the two headings without one
  // (the overview and its heritage bracket) are not cards.
  const cards = featuresOf(c.id).filter((f) => f.id !== overview.id && f.id !== 'heritage-art-and-culture');
  const heritageSpan = Math.max(0, cards.findIndex((f) => f.parent !== 'heritage-art-and-culture'));

  const chipTargets: Record<string, Target> = {
    'Medical centres': toFeature('health-care'),
    'Animal welfare shelter': toFeature('animal-welfare'),
    'Educational coaching centres': toFeature('educational-support'),
    'Drinking water facilities': toFeature('sanitation-and-water'),
    'Well-planned waste management facilities': toFeature('sanitation-and-water'),
  };

  const centreCards: IndexItem[] = health.facts.slice(0, 3).map((fact, i) => ({
    id: `clinic-${i}`,
    title: fact.label,
    subtitle: fact.value,
    media: health.media[[0, 2, 3][i]!],
    target: { to: 'detail', ref: { kind: 'feature', id: health.id, section: 0 } },
  }));

  const branch = (id: string, props: Omit<PlaceProps, 'record' | 'panels'> & { panels?: PanelSpec[] }) => place(id, c.id, id, props, '4.2');

  return [
    {
      id: '4.1',
      chapter: c.id,
      title: c.title,
      template: 'Opener',
      props: {
        headline: c.title,
        standfirst: overview.standfirst,
        mosaic: overview.media.filter((m) => m.startsWith('activities-grid-')),
      },
    },
    {
      id: '4.2',
      chapter: c.id,
      title: need(copy(c.id, 'at-a-glance').headline, 'copy at-a-glance'),
      returnLabel: t('nav.allActivities', { n: cards.length }),
      // Its branch pages are activities, not places: "4 of 5", not "Place 4 of 5".
      noun: 'item',
      template: 'Index',
      props: {
        layout: 'grid',
        headline: copy(c.id, 'at-a-glance').headline!,
        standfirst: c.standfirst,
        // The book groups the first cards under one heading: a rule over them.
        bracket: heritageSpan > 0 ? { span: heritageSpan, label: feature('heritage-art-and-culture').title } : undefined,
        items: cards.map((f) => ({
          id: f.id,
          title: f.title,
          figure: cardFigure[f.id],
          media: f.media[0],
          target: toFeature(f.id),
        })),
      },
    },
    {
      id: '4.3',
      chapter: c.id,
      title: veda.title,
      template: 'Timeline',
      props: {
        variant: 'patasalas',
        headline: veda.title,
        standfirst: veda.standfirst,
        count: { value: patasalas.length, label: t('label.patasalas') },
        cap: veda.events.at(-1) && {
          media: need(veda.media[0], 'veda-patasalas.media[0]'),
          date: formatDate(veda.events.at(-1)!.date),
          caption: veda.events.at(-1)!.title,
        },
        cue: t('timeline.touchPatasala'),
        noStudents: copy(c.id, 'patasala-no-students').standfirst,
        noDate: copy(c.id, 'patasala-no-date').standfirst,
        detail: { kind: 'feature', id: veda.id },
      },
    },
    {
      id: '4.4',
      chapter: c.id,
      title: section(works.id, 1).heading,
      template: 'Timeline',
      props: {
        variant: 'works',
        headline: section(works.id, 1).heading,
        standfirst: fill(need(copy(c.id, 'completed-works').standfirst, 'copy completed-works'), {
          count: renovations.length,
          first: formatDate(firstWork),
          last: formatDate(lastWork),
        }),
        legend: { primary: commonest, other: need(copy(c.id, 'other-works').headline, 'copy other-works') },
        detail: { kind: 'feature', id: works.id },
      },
    },
    place('4.5', c.id, welfare.id, {
      facts: [],
      panels: [{ kind: 'counters', stats: [0, 1, 2], note: welfare.body[1], rest: true }],
      links: [featurePlate('gokulam'), featurePlate('flora-and-fauna')],
    }),
    place('4.6', c.id, health.id, {
      // A daylight picture leads; the three clinic buildings are the cards beneath, so none is shown twice.
      hero: 'medical-camp-hall',
      facts: [],
      panels: [{ kind: 'cards', items: centreCards }, { kind: 'timeline' }],
    }),
    {
      id: '4.7',
      chapter: c.id,
      title: cleanUp.title,
      template: 'Counters',
      props: {
        // "GOD" is said in full once on this screen.
        kicker: feature('global-organisation-for-divinity').title,
        headline: cleanUp.title,
        standfirst: cleanUp.standfirst,
        hero: cleanUp.media[0],
        // The book cuts this photograph to a circle.
        heroRound: true,
        feature: cleanUp.id,
        stats: [0, 1],
        plate: cleanUp.timings[0] && { label: cleanUp.timings[0].label, value: cleanUp.timings[0].hours, page: cleanUp.timings[0].page },
        links: cleanUp.parent ? [featurePlate(cleanUp.parent)] : [],
        detail: { kind: 'feature', id: cleanUp.id },
      },
    },
    {
      id: '4.8',
      chapter: c.id,
      title: villages.title,
      template: 'Index',
      props: {
        layout: 'columns',
        headline: villages.title,
        standfirst: villages.standfirst,
        media: villages.media[0],
        // What is only read is a plain list; the few things that lead somewhere are the brass chips beneath it.
        // An item both villages share comes first in each, so the two lists line up where they agree.
        items: villages.sections.map((s, i) => {
          const shared = (label: string) => villages.sections.every((other) => other.items.includes(label));
          const ordered = [...s.items.filter(shared), ...s.items.filter((label) => !shared(label))];
          const links = ordered.filter((label) => chipTargets[label]);
          return {
            id: `village-${i}`,
            title: s.heading,
            list: ordered.filter((label) => !chipTargets[label]),
            chips: links.length ? links.map((label) => ({ label, target: chipTargets[label] })) : undefined,
          };
        }),
      },
    },
    branch('deiva-tamizh-isai-vizha', { facts: [0, 1], panels: [{ kind: 'date', event: 0 }, { kind: 'chips', section: 0 }] }),
    branch('flora-and-fauna', { facts: [], panels: [{ kind: 'columns', sections: [0, 1, 2] }] }),
    branch('educational-support', { facts: [], panels: [{ kind: 'chips', section: 0 }] }),
    branch('sanitation-and-water', { facts: [], panels: [{ kind: 'tiles', sections: [0, 1, 2, 3] }], links: [featurePlate(cleanUp.id)] }),
    branch('annadhaanam', {
      facts: [],
      panels: [{ kind: 'chips', section: 0 }, { kind: 'gallery' }],
      links: [featurePlate('chaitanya-kuteeram')],
    }),
  ];
}

/* ==========================================================================
   5 Namadwaars
   The four guided stops. The globe itself is the Map scene, mounted outside
   the scaled canvas; each stop shows a still of the map at its own view (the
   globe, India, the largest state, overseas) as one large button that opens
   the scene there, and also stands without it: figures, states, centres.
   ========================================================================== */

function chapterFive(): Beat[] {
  const c = chapter(CH.namadwaars);
  const namadwaar = feature('namadwaar');
  const countries = centreCountries();
  const home = homeCountry();
  const states = centreStates(home);
  const topState = need(states[0], 'a state with centres');
  const centreRow = (id: string, name: string, subtitle: string | undefined, group?: string): IndexItem => ({
    id,
    title: name,
    subtitle,
    group,
    target: { to: 'detail', ref: { kind: 'centre', id } },
  });
  const around = need(copy(c.id, 'around-the-globe').headline, 'copy around-the-globe');

  return [
    {
      id: '5.1',
      chapter: c.id,
      title: c.title,
      template: 'MapStop',
      props: {
        view: 'globe',
        kicker: namadwaar.subtitle,
        headline: c.title,
        standfirst: c.standfirst,
        derived: [
          { value: centres.length, label: t('attract.centres') },
          { value: countries.length, label: t('attract.countries') },
        ],
        chips: countries.map((country) => ({
          label: country.name,
          count: country.count,
          target: toBeat(country.name === home ? '5.2' : '5.4'),
        })),
        detail: { kind: 'feature', id: namadwaar.id },
      },
    },
    {
      id: '5.2',
      chapter: c.id,
      title: home,
      template: 'MapStop',
      props: {
        view: 'india',
        headline: home,
        count: { value: countries[0]!.count, label: t('label.centres') },
        standfirst: namadwaar.standfirst,
        items: states.map((state) => {
          const inState = centres.filter((x) => x.country === home && x.state === state.name);
          return {
            id: `state-${state.name}`,
            keyPhrase: String(state.count),
            title: state.name,
            subtitle: t(state.count === 1 ? 'label.centre' : 'label.centres'),
            // A short list is shown whole; the largest state has its own stop.
            chips:
              state.name === topState.name
                ? undefined
                : inState.map((x) => ({ label: x.name, target: { to: 'detail', ref: { kind: 'centre', id: x.id } } as Target })),
            target: state.name === topState.name ? toBeat('5.3') : undefined,
          };
        }),
      },
    },
    {
      id: '5.3',
      chapter: c.id,
      title: topState.name,
      template: 'MapStop',
      props: {
        // The map has a view of its own for the state the book lists most centres in.
        view: topState.name === 'Tamil Nadu' ? 'tamil-nadu' : 'india',
        headline: topState.name,
        count: { value: topState.count, label: t('label.centres') },
        standfirst: need(namadwaar.body[1], 'namadwaar.body[1]'),
        items: centres
          .filter((x) => x.country === home && x.state === topState.name)
          // Two centres that share a name are told apart by the first line of their printed address.
          .map((x, _, all) => centreRow(x.id, x.name, all.filter((y) => y.name === x.name).length > 1 ? x.address?.split(',')[0]?.trim() : undefined)),
      },
    },
    {
      id: '5.4',
      chapter: c.id,
      title: around,
      template: 'MapStop',
      props: {
        view: 'overseas',
        headline: around,
        count: { value: centres.filter((x) => x.country !== home).length, label: t('label.centres') },
        standfirst: need(namadwaar.body[0], 'namadwaar.body[0]'),
        items: centres.filter((x) => x.country !== home).map((x) => centreRow(x.id, x.name, undefined, x.country)),
      },
    },
  ];
}

/* ==========================================================================
   6 The Path of Love
   ========================================================================== */

function chapterSix(): Beat[] {
  const c = chapter(CH.path);
  const dharma = feature('bhagavata-dharma');
  const utsavs = feature('utsavs-and-satsangs');
  // The programmes for students and children, Mass Prayers among them: one gallery beat, no pages of their own.
  const programmes = childrenOf(utsavs.id);
  const students = copy(c.id, 'for-students-and-children');
  // Where each strand of 6.2 leads: a beat where the journey has one. A strand with nothing more
  // behind it than its own sentence is only read: no brass, no chevron.
  const strandTargets: (string | undefined)[] = [undefined, '6.4', undefined, '6.3'];
  // The picture of each strand, from slots already filled; GOD satsangs has none yet (the niche).
  const strandMedia: (string | undefined)[] = [
    'sri-swamiji-discourse-night-gathering',
    'utsav-procession',
    undefined,
    'kalpatharu-day-sri-swamiji-among-devotees',
  ];
  // Printed beside the chevron, in the destination's own title, so the touch is a promise.
  const strandLeadsTo: Record<string, string> = { '6.4': utsavs.title, '6.3': feature('kalpatharu-day').title };
  // The gallery opens on the programme the book says most about.
  const weight = (f: (typeof programmes)[number]) =>
    f.body.length + f.facts.length + f.stats.length + f.sections.reduce((n, x) => n + x.items.length, 0);
  const richest = [...programmes].sort((x, y) => weight(y) - weight(x))[0];

  return [
    {
      id: '6.1',
      chapter: c.id,
      title: c.title,
      template: 'Opener',
      props: {
        kicker: dharma.title,
        headline: c.title,
        standfirst: c.standfirst,
        hero: c.media[0] ?? dharma.media[0],
        lightbox: dharma.media,
      },
    },
    {
      id: '6.2',
      chapter: c.id,
      title: dharma.title,
      template: 'Index',
      props: {
        layout: 'columns',
        headline: dharma.title,
        subtitle: dharma.subtitle,
        // No standfirst: the four cards are the standfirst, and the room goes to their pictures.
        items: dharma.sections.map((s, i) => {
          const to = strandTargets[i];
          return {
            id: `strand-${i}`,
            title: s.heading,
            body: s.body[0],
            media: strandMedia[i],
            target: to ? toBeat(to) : undefined,
            leadsTo: to ? strandLeadsTo[to] : undefined,
          };
        }),
      },
    },
    place('6.3', c.id, 'kalpatharu-day', { facts: [], lead: 0, panels: [{ kind: 'plate', fact: 0 }, { kind: 'facts', facts: [1, 2] }] }),
    {
      id: '6.4',
      chapter: c.id,
      title: utsavs.title,
      template: 'FestivalGarland',
      props: {
        headline: utsavs.title,
        standfirst: utsavs.standfirst,
        hero: utsavs.media[0],
        features: featuresWithFestivals().map((f) => f.id),
      },
    },
    {
      id: '6.5',
      chapter: c.id,
      title: need(students.headline, 'copy for-students-and-children'),
      template: 'Gallery',
      props: {
        headline: students.headline!,
        standfirst: students.standfirst && fill(students.standfirst, { count: programmes.length }),
        features: programmes.map((f) => f.id),
        open: richest?.id,
      },
    },
  ];
}

/* ==========================================================================
   7 Join in
   The kiosk is offline: every way out is a QR code or an address.
   ========================================================================== */

function chapterSeven(): Beat[] {
  const c = chapter(CH.join);
  const journal = publication('madhuramurali');
  const stores = publication('madhuram-stores');
  // The standfirst's own words, split at the commas: "Read, listen, visit and contribute."
  const verbs = c.standfirst
    .replace(/\.$/, '')
    .split(/,\s*|\s+and\s+/)
    .map((v) => v.trim())
    .filter(Boolean);
  const doors: Target[] = [toBeat('7.2'), { to: 'qr', link: 'youtube' }, { to: 'map' }, toBeat('7.4')];
  // Where each verb leads, in the destination's own existing title.
  const trustsTitle = need(copy(c.id, 'registered-trusts').headline, 'copy registered-trusts');
  const destinations = [journal.title, linkOf('youtube').label, t('action.openMap'), trustsTitle];
  const mantra = need(
    feature('mahamantra-and-nama-kirtan').sections.find((x) => x.items.length === 4),
    'the four lines of the Mahamantra',
  );

  return [
    {
      id: '7.1',
      chapter: c.id,
      title: c.title,
      template: 'Opener',
      props: {
        headline: c.title,
        standfirst: c.standfirst,
        hero: c.media[0],
        doors: verbs.length === doors.length ? verbs.map((v, i) => ({ ...plate(v, doors[i]!), note: destinations[i] })) : undefined,
      },
    },
    {
      id: '7.2',
      chapter: c.id,
      title: journal.title,
      template: 'Publication',
      // Each cover stands above the code that subscribes to it.
      props: { id: journal.id, covers: journal.media, links: ['magazine-tamil', 'magazine-english'], facts: [1], plate: 0 },
    },
    {
      id: '7.3',
      chapter: c.id,
      title: stores.title,
      template: 'Publication',
      props: { id: stores.id, links: ['store'], facts: [0, 1], codeFact: 2 },
    },
    {
      id: '7.4',
      chapter: c.id,
      title: trustsTitle,
      template: 'Trusts',
      props: {
        headline: trustsTitle,
        standfirst: connect.trustsIntro,
        qr: 'website',
        items: connect.trusts.map((trust) => ({ name: trust.name, tags: trust.tags })),
      },
    },
    {
      id: '7.5',
      chapter: c.id,
      title: need(copy(c.id, 'connect-with-us').headline, 'copy connect-with-us'),
      template: 'QRWall',
      props: {
        headline: copy(c.id, 'connect-with-us').headline!,
        lead: 'website',
        // Grouped under the opener's own verbs; the two "follow us" codes stand together.
        groups: [
          { label: need(verbs[0], 'the verb "read"'), links: ['magazine-english', 'magazine-tamil', 'store'] },
          { label: need(verbs[1], 'the verb "listen"'), links: ['youtube'] },
          { label: t('qr.follow'), links: ['facebook', 'instagram'] },
        ],
      },
    },
    {
      // The journey ends where it began at 1.3: the Name, and one way to carry on.
      id: '7.6',
      chapter: c.id,
      title: mantra.heading,
      template: 'Statement',
      props: { headline: mantra.heading, lines: mantra.items, voice: 'mantra', qr: 'website' },
    },
  ];
}

/* ==========================================================================
   The assembled journey
   ========================================================================== */

const built: Beat[] = [
  ...chapterOne(),
  ...chapterTwo(),
  ...chapterThree(),
  ...chapterFour(),
  ...chapterFive(),
  ...chapterSix(),
  ...chapterSeven(),
];

const byId = new Map(built.map((b) => [b.id, b]));
if (byId.size !== built.length) throw new Error('journey: duplicate beat id');

/** The page of a feature: the Place beat whose record it is, or the stage beat that tells it. */
const pageOfFeature = new Map<string, string>();
for (const b of built) {
  if (b.template === 'Place' && b.props.record.type === 'feature') pageOfFeature.set(b.props.record.id, b.id);
}
for (const [featureId, beatId] of [
  ['veda-patasalas', '4.3'],
  ['temple-renovation', '4.4'],
  ['god-clean-up-day', '4.7'],
  ['model-villages', '4.8'],
  ['bhagavata-dharma', '6.2'],
  ['utsavs-and-satsangs', '6.4'],
  ['madhurapuri-ashram', '2.3'],
  ['namadwaar', '5.1'],
] as const) {
  if (byId.has(beatId)) pageOfFeature.set(featureId, beatId);
}

// The programmes of the 6.5 gallery are told there; a jump to one selects its row (store: `focus`).
if (byId.has('6.5')) for (const f of childrenOf('utsavs-and-satsangs')) pageOfFeature.set(f.id, '6.5');

// The path of lamps (1.5): each chapter's card carries the picture its Opener opens on, or the first of its mosaic.
{
  const openingPicture = (chapterId: string): string | undefined => {
    const opener = built.find((b) => b.chapter === chapterId && !b.branchOf);
    if (opener?.template === 'Opener' && (opener.props.hero || opener.props.mosaic)) return opener.props.hero ?? opener.props.mosaic?.find(isFilled);
    const told = opener && 'detail' in opener.props && opener.props.detail?.kind === 'feature' ? feature(opener.props.detail.id).media : [];
    return [...chapter(chapterId).media, ...told].find(isFilled);
  };
  const path = byId.get('1.5');
  if (path?.template === 'Index') for (const item of path.props.items) item.media = openingPicture(item.id);
}

// On the ashram plan a place without a page is a card only: no "Step inside".
for (const b of built) {
  if (b.template !== 'Index' || b.props.layout !== 'plan') continue;
  for (const item of b.props.items) {
    if (item.target?.to === 'feature' && !pageOfFeature.has(item.target.id)) delete item.target;
  }
}

/** Every beat: the spine in order, with each chapter's branch pages after its spine beats. */
export const beats: readonly Beat[] = built;
/** The one ordered list a visitor walks with Next. */
export const spine: readonly Beat[] = built.filter((b) => !b.branchOf);

export function beat(id: string): Beat {
  const found = byId.get(id);
  if (!found) throw new Error(`journey: no beat "${id}"`);
  return found;
}
export const hasBeat = (id: string) => byId.has(id);
export const firstBeat = spine[0]!;

export const spineOf = (chapterId: string): Beat[] => spine.filter((b) => b.chapter === chapterId);
export const openerOf = (chapterId: string): Beat => need(spineOf(chapterId)[0], `an opener for ${chapterId}`);
export const branchesOf = (indexId: string): Beat[] => built.filter((b) => b.branchOf === indexId);
export const beatOfFeature = (featureId: string): string | undefined => pageOfFeature.get(featureId);

export type Step = {
  /** null: there is nowhere to go (the first beat has no Previous). */
  beatId: string | null;
  kind: 'beat' | 'chapter' | 'place' | 'index' | 'home';
  /** The name of where the step leads. */
  title: string;
};

/**
 * Where Next and a swipe forward lead (storyboard 00, rules 3.1 and 3.3).
 * `cameFrom` is the beat of the return record: a branch page entered from a
 * later beat of its chapter than its Index carries on from there after its
 * last sibling, so a side door never sends the visitor backwards.
 */
export function nextStep(from: Beat, cameFrom?: string): Step {
  if (from.branchOf) {
    const siblings = branchesOf(from.branchOf);
    const next = siblings[siblings.findIndex((b) => b.id === from.id) + 1];
    if (next) return { beatId: next.id, kind: 'place', title: next.title };
    // After the last sibling: the spine beat that follows the Index, or the one that follows where the visitor came from.
    const origin = cameFrom ? byId.get(cameFrom) : undefined;
    const anchor = origin && !origin.branchOf && origin.chapter === from.chapter ? origin.id : from.branchOf;
    const after = spine[spine.findIndex((b) => b.id === anchor) + 1];
    if (after) return { beatId: after.id, kind: after.chapter === from.chapter ? 'beat' : 'chapter', title: after.title };
  } else {
    const next = spine[spine.findIndex((b) => b.id === from.id) + 1];
    if (next) return { beatId: next.id, kind: next.chapter === from.chapter ? 'beat' : 'chapter', title: next.title };
  }
  return { beatId: firstBeat.id, kind: 'home', title: firstBeat.title };
}

/** Where a swipe back leads: the previous beat, or the previous sibling of a branch page. */
export function previousStep(from: Beat): Step {
  if (from.branchOf) {
    const siblings = branchesOf(from.branchOf);
    const previous = siblings[siblings.findIndex((b) => b.id === from.id) - 1];
    if (previous) return { beatId: previous.id, kind: 'place', title: previous.title };
    return { beatId: from.branchOf, kind: 'index', title: beat(from.branchOf).title };
  }
  const previous = spine[spine.findIndex((b) => b.id === from.id) - 1];
  if (!previous) return { beatId: null, kind: 'beat', title: '' };
  return { beatId: previous.id, kind: previous.chapter === from.chapter ? 'beat' : 'chapter', title: previous.title };
}

/**
 * Position for the progress row. A spine beat is counted within its chapter.
 * A branch page is counted among the cards of its Index, in the order the
 * cards are drawn there: the fourth of ten places says "Place 4 of 10", the
 * same ten its way back names ("All 10 places"), whether or not the other
 * cards have branch pages of their own.
 */
export function progress(of: Beat): { index: number; total: number; siblings: Beat[]; branch: boolean; cards?: { id: string; page: boolean }[] } {
  if (!of.branchOf) {
    const siblings = spineOf(of.chapter);
    return { index: siblings.findIndex((b) => b.id === of.id), total: siblings.length, siblings, branch: false };
  }
  const siblings = branchesOf(of.branchOf);
  const cards = (beat(of.branchOf).props as { items?: { id: string }[] }).items ?? [];
  const card = cards.findIndex((item) => pageOfFeature.get(item.id) === of.id);
  if (card < 0) return { index: siblings.findIndex((b) => b.id === of.id), total: siblings.length, siblings, branch: true };
  // which cards have a page in this walk: the others are told on the main path, and Next passes over them
  const walked = new Set(siblings.map((b) => b.id));
  return { index: card, total: cards.length, siblings, branch: true, cards: cards.map((item) => ({ id: item.id, page: walked.has(pageOfFeature.get(item.id) ?? '') })) };
}

/** For tooling (scripts/shots.mjs, scripts/audit.mjs): every address ?beat= accepts. */
export const beatList = () =>
  built.map((b) => ({ id: b.id, chapter: b.chapter, template: b.template, title: b.title, branchOf: b.branchOf ?? null }));
