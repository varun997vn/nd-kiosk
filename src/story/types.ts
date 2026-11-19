/**
 * The vocabulary of the journey: beats, the ten templates' props, and the
 * places a touch can lead. See docs/storyboards/00-journey.md.
 */

/** What a Detail sheet shows. */
export type DetailRef =
  | { kind: 'feature'; id: string; /** Section to open at. */ section?: number }
  | { kind: 'publication'; id: string }
  | { kind: 'patasala'; id: string }
  | { kind: 'renovation'; id: string }
  | { kind: 'centre'; id: string }
  | { kind: 'trust'; index: number }
  | { kind: 'offices' }
  /** A titled list of rows that lead elsewhere (beat 1.3's "Where it is chanted"). */
  | { kind: 'rows'; title: string; rows: { label: string; value: string; page?: number; target?: Target }[] };

/** Where a touch leads. */
export type Target =
  | { to: 'beat'; id: string }
  /** A feature's own page when it has one, otherwise its Detail sheet. */
  | { to: 'feature'; id: string }
  | { to: 'chapter'; id: string }
  | { to: 'detail'; ref: DetailRef }
  | { to: 'lightbox'; media: string[]; index?: number }
  | { to: 'qr'; link: string }
  | { to: 'map'; centreId?: string };

export type LinkPlate = { label: string; target: Target };

/** One card, panel, hotspot or row of an Index. */
export type IndexItem = {
  id: string;
  title: string;
  subtitle?: string;
  body?: string;
  /** A short phrase or numeral set large at the head of a column. */
  keyPhrase?: string;
  /** A derived figure on a card: "7 patasalas", "Since 2007". */
  figure?: string;
  media?: string;
  chips?: { label: string; target?: Target }[];
  tags?: string[];
  /** Directory group (a state, a country). */
  group?: string;
  target?: Target;
  /** A second place this item leads to, shown as a plate on a plan card. */
  link?: LinkPlate;
};

export type PanelSpec =
  /** The 24-hour band of the record's timings; `since` adds the date numeral of event `since`. */
  | { kind: 'dayDial'; title?: string; since?: { event: number; label: string } }
  | { kind: 'garland'; title?: string }
  /** Figures from a feature's stats (the record's own unless `feature` is given). */
  | { kind: 'counters'; feature?: string; stats?: number[]; note?: string; link?: LinkPlate }
  /** The record's dated events as a strip of lamps; `skip` names dates to leave off. */
  | { kind: 'timeline'; title?: string; skip?: string[] }
  /** One date set large: an event of the record. */
  | { kind: 'date'; event: number; label?: string }
  /** One fact set large as a plate, with its label. */
  | { kind: 'plate'; fact: number }
  | { kind: 'facts'; facts: number[]; targets?: (Target | undefined)[] }
  | { kind: 'chips'; section: number; targets?: Record<string, Target> }
  | { kind: 'columns'; sections: number[] }
  | { kind: 'cards'; items: IndexItem[] }
  | { kind: 'gallery' }
  | { kind: 'qr'; links: string[] };

type BeatBase = {
  /** Address of the beat: "2.4" on the spine, the feature id for a branch page. Used by ?beat=. */
  id: string;
  chapter: string;
  /** Short name used on Next plates, "Back to …" and in the progress row. */
  title: string;
  /** For a branch page: the Index beat it hangs off. */
  branchOf?: string;
};

export type OpenerProps = {
  kicker?: string;
  headline: string;
  standfirst: string;
  /** Hero slot; absent when the chapter has none (the lamp and the weave carry it). */
  hero?: string;
  /** The one Opener built from a grid of photographs (chapter 4). */
  mosaic?: string[];
  lightbox?: string[];
  /** Chapter 7: the standfirst's own words as doors. */
  doors?: LinkPlate[];
};

export type StatementProps = {
  kicker?: string;
  headline: string;
  subtitle?: string;
  standfirst?: string;
  /** The lines revealed one at a time, exactly as content holds them. */
  lines: string[];
  /** 'mantra' sets each line in capitals in the accent face, never broken. */
  voice: 'mantra' | 'phrases';
  media?: string;
  action?: LinkPlate;
  detail?: DetailRef;
};

export type PlaceProps = {
  record: { type: 'feature' | 'publication'; id: string };
  hero?: string;
  kicker?: string;
  /** Replaces the stored standfirst (a reviewed short form). */
  standfirst?: string;
  /** Indices of the fact rows shown beside the title (at most two). */
  facts?: number[];
  panels: PanelSpec[];
  links?: LinkPlate[];
};

export type IndexProps = {
  layout: 'grid' | 'columns' | 'plan' | 'list';
  kicker?: string;
  headline: string;
  subtitle?: string;
  standfirst?: string;
  /** A derived count shown beside the headline. */
  count?: { value: number; label: string };
  items: IndexItem[];
  media?: string;
  /** grid: filter plates over `items[].tags`. */
  filters?: { tag: string; label: string }[];
  /** grid: one QR tile beside the cards. */
  qr?: string;
  /** plan: the caption that says what the drawing may claim. */
  caption?: string;
  detail?: DetailRef;
  links?: LinkPlate[];
  /** Offers the map as this beat's main picture (chapter 5). */
  map?: boolean;
};

export type TimelineProps = {
  variant: 'events' | 'patasalas' | 'works';
  kicker?: string;
  headline: string;
  standfirst?: string;
  count?: { value: number; label: string };
  /** events: features whose dated events are plotted; `skip` leaves "featureId:date" off the axis. */
  features?: string[];
  skip?: string[];
  /** patasalas: the end cap. */
  cap?: { media: string; line: string };
  /** works: legend labels. */
  legend?: { primary: string; other: string };
  detail?: DetailRef;
};

export type CountersProps = {
  kicker?: string;
  headline: string;
  subtitle?: string;
  standfirst?: string;
  hero?: string;
  /** Figures from a feature's stats… */
  feature?: string;
  stats?: number[];
  /** …or derived at build time from the data tables. */
  derived?: { value: number; label: string }[];
  /** A printed date or rule set as a plate ("1st Sunday of every November"). */
  plate?: { label: string; value: string; page?: number };
  chips?: { label: string; count?: number; target?: Target }[];
  links?: LinkPlate[];
  detail?: DetailRef;
  map?: boolean;
};

export type GarlandProps = {
  headline: string;
  standfirst?: string;
  hero?: string;
  /** Features whose festivals can be threaded; the first opens. */
  features: string[];
};

export type DayDialProps = {
  headline: string;
  standfirst?: string;
  feature: string;
};

export type QRWallProps = {
  headline: string;
  links: string[];
  media?: string;
};

export type Beat = BeatBase &
  (
    | { template: 'Opener'; props: OpenerProps }
    | { template: 'Statement'; props: StatementProps }
    | { template: 'Place'; props: PlaceProps }
    | { template: 'Index'; props: IndexProps }
    | { template: 'Timeline'; props: TimelineProps }
    | { template: 'Counters'; props: CountersProps }
    | { template: 'DayDial'; props: DayDialProps }
    | { template: 'FestivalGarland'; props: GarlandProps }
    | { template: 'QRWall'; props: QRWallProps }
  );

export type TemplateName = Beat['template'];
