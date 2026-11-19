/**
 * The drawn plan of Madhurapuri Ashram (beat 2.3), on a 900 x 640 grid.
 *
 * The book gives only four relative positions, and the plan honours exactly
 * those: the Nama Peetam is at the entrance; Gokulam is diagonally opposite
 * the Nama Peetam; Sri Kalyanasrinivasa Perumal Temple is adjacent to the
 * ashram; Kanyakumari Sri Jaya Hanuman is adjacent to the temple. EVERY
 * OTHER POSITION IS SCHEMATIC, which is why the beat carries the caption "A
 * sketch, not to scale", and why nothing is drawn between the places: a path
 * would claim a relationship the book does not state. The one path drawn is
 * the entrance's own, as far as the Nama Peetam that stands at it. Replace
 * this file when the owner supplies a layout (storyboard 02, request R2.1).
 */
export const PLAN = { width: 900, height: 640 };

/** The ashram boundary; the entrance is a gap in its lower edge, below the Nama Peetam. */
export const BOUNDARY = { x: 24, y: 28, width: 610, height: 532, entrance: { x: 120, width: 120 } };

/** What kind of building a place is drawn as. A drawing of a building, never of a deity or a person. */
export type Glyph = 'hall' | 'house' | 'kutir' | 'shed' | 'peetam' | 'school' | 'dining' | 'temple' | 'shrine';

/** Centre of each hotspot's disc, and its glyph, by feature id. */
export const PLACES: Record<string, { x: number; y: number; glyph: Glyph }> = {
  'nama-peetam': { x: 180, y: 425, glyph: 'peetam' },
  gokulam: { x: 520, y: 105, glyph: 'shed' },
  'bhagavata-bhavanam': { x: 215, y: 265, glyph: 'hall' },
  madhuvanam: { x: 125, y: 105, glyph: 'kutir' },
  'kunja-bhavanam': { x: 320, y: 105, glyph: 'house' },
  'sant-ekanatha-swami-dining-hall': { x: 490, y: 425, glyph: 'dining' },
  'sri-sandeepani-gurukulam': { x: 490, y: 265, glyph: 'school' },
  'sri-kalyanasrinivasa-perumal-temple': { x: 770, y: 185, glyph: 'temple' },
  'kanyakumari-sri-jaya-hanuman': { x: 770, y: 400, glyph: 'shrine' },
};
