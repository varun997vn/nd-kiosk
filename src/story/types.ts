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
  | { to: 'map'; centreId?: string; view?: MapView; returnLabel?: string };

/** Where the map opens: the turning globe, or one of the three guided stops of chapter 5. */
export type MapView = 'globe' | 'india' | 'tamil-nadu' | 'overseas';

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
  /** Derived figures set as the hero of a column: a large numeral over its noun (beat 1.5). */
  stats?: { value: string; label: string }[];
  /** Things that are only read, set as a plain bulleted list (beat 4.8). */
  list?: string[];
  /** The name of where the item leads, printed beside its chevron so the touch is a promise. */
  leadsTo?: string;
  /** False when the key phrase stands for the title and the title is kept for the Detail sheet (beat 2.2). */
  showTitle?: boolean;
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
  | {
      kind: 'counters';
      feature?: string;
      stats?: number[];
      note?: string;
      /** With `feature`: the panel is one tile that names that feature and leads to it. */
      link?: LinkPlate;
      /** Print what a stat's short label left off as a second, quieter line. */
      rest?: boolean;
    }
  /** The record's dated events as a strip of lamps; `skip` names dates to leave off. */
  | { kind: 'timeline'; title?: string; skip?: string[] }
  /** One date set large: an event of the record. */
  | { kind: 'date'; event: number; label?: string }
  /** Sections as tiles: heading, first line, and how many more there are (the lists stay in the Detail sheet). */
  | { kind: 'tiles'; sections: number[] }
  /** One fact set large as a plate, with its label. */
  | { kind: 'plate'; fact: number }
  | { kind: 'facts'; facts: number[]; targets?: (Target | undefined)[] }
  | { kind: 'chips'; section: number; targets?: Record<string, Target> }
  | { kind: 'columns'; sections: number[] }
  | { kind: 'cards'; items: IndexItem[] }
  /** The record's further photographs as thumbnails. `owed`: as plates that fill the panel, a slot still waiting for its photograph shown as the niche. */
  | { kind: 'gallery'; owed?: boolean }
  | { kind: 'qr'; links: string[] };

type BeatBase = {
  /** Address of the beat: "2.4" on the spine, the feature id for a branch page. Used by ?beat=. */
  id: string;
  chapter: string;
  /** Short name used on Next plates, "Back to …" and in the progress row. */
  title: string;
  /** For a branch page: the Index beat it hangs off. */
  branchOf?: string;
  /** For an Index with branch pages: what they are. Only places are counted as "Place n of N". */
  noun?: 'place' | 'item';
};

export type OpenerProps = {
  kicker?: string;
  headline: string;
  /** Absent on 1.1: the opening sentence is said once, on the attract screen. */
  standfirst?: string;
  /** Hero slot; absent when the chapter has none (the lamp and the weave carry it). */
  hero?: string;
  /** Hold the hero in a frame, whole, even where it could bleed: for a picture too soft to fill the stage. */
  framed?: boolean;
  /** The one Opener built from a grid of photographs (chapter 4). */
  mosaic?: string[];
  lightbox?: string[];
  /** Chapter 7: the standfirst's own words as doors; `note` names where each leads. */
  doors?: (LinkPlate & { note?: string })[];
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
  /** The closing beat: one code beneath the lines (a `connect.links` id). */
  qr?: string;
};

export type PlaceProps = {
  record: { type: 'feature' | 'publication'; id: string };
  hero?: string;
  kicker?: string;
  /** Replaces the stored standfirst (a reviewed short form); `false` prints none. */
  standfirst?: string | false;
  /** A paragraph of the record's body printed under the standfirst, quieter. */
  lead?: number;
  /** A rule beside a tall photograph from `bottom` to `top` (fractions of its height), headed by stat `stat`. */
  measure?: { stat: number; top: number; bottom: number };
  /** Indices of the fact rows shown beside the title (at most two). */
  facts?: number[];
  panels: PanelSpec[];
  links?: LinkPlate[];
};

export type IndexProps = {
  layout: 'grid' | 'columns' | 'plan';
  kicker?: string;
  headline: string;
  subtitle?: string;
  standfirst?: string;
  /** A derived count shown beside the headline. */
  count?: { value: number; label: string };
  items: IndexItem[];
  media?: string;
  /** grid: a rule over the first `span` cards with the heading the book groups them under (beat 4.2). */
  bracket?: { span: number; label: string };
  /** columns: a row of lamps on a thread above the cards, one a chapter (beat 1.5). */
  lamps?: boolean;
  /** plan: the caption that says what the drawing may claim. */
  caption?: string;
  detail?: DetailRef;
  links?: LinkPlate[];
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
  /** patasalas: the photograph of the gathering, with its date and printed caption. */
  cap?: { media: string; date: string; caption: string };
  /** patasalas: the line that says the cards open. */
  cue?: string;
  /** patasalas: printed where the book gives no student figure, and no founding date. */
  noStudents?: string;
  noDate?: string;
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
  /** The hero is a circle in the book (4.7): ringed, not set in a square frame. */
  heroRound?: boolean;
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
  /** The one code set large. */
  lead: string;
  /** The other codes, grouped under the opener's verbs. */
  groups: { label: string; links: string[] }[];
};

/** Beat 6.5: the programmes as a master-detail gallery (list left, selected programme right). */
export type GalleryProps = {
  kicker?: string;
  headline: string;
  standfirst?: string;
  /** Feature ids, in the order listed. */
  features: string[];
  /** The feature the list opens on. */
  open?: string;
};

/** Beats 7.2 and 7.3: a publication with the code that leads to it. */
export type PublicationProps = {
  id: string;
  /** `connect.links` ids, paired by index with `covers` where both are given. */
  links: string[];
  /** Cover slots, each shown above its own code. */
  covers?: string[];
  /** Indices of the fact rows shown beside the title. */
  facts?: number[];
  /** A fact whose date is set large. */
  plate?: number;
  /** The fact the single code belongs to (7.3: "Online"). */
  codeFact?: number;
};

/** Beat 7.4: the website code as the lead, the registered trusts as a quiet list. */
export type TrustsProps = {
  headline: string;
  standfirst?: string;
  qr: string;
  items: { name: string; tags: string[] }[];
};

/** Chapter 5: a guided stop whose main picture is the map. */
export type MapStopProps = {
  view: MapView;
  kicker?: string;
  headline: string;
  standfirst?: string;
  count?: { value: number; label: string };
  /** Derived figures (5.1). */
  derived?: { value: number; label: string }[];
  chips?: { label: string; count?: number; target?: Target }[];
  items?: IndexItem[];
  detail?: DetailRef;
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
    | { template: 'Gallery'; props: GalleryProps }
    | { template: 'Publication'; props: PublicationProps }
    | { template: 'Trusts'; props: TrustsProps }
    | { template: 'MapStop'; props: MapStopProps }
  );

export type TemplateName = Beat['template'];
