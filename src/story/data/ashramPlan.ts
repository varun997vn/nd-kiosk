/**
 * Positions for the drawn plan of Madhurapuri Ashram (beat 2.3), on a
 * 960 x 620 grid.
 *
 * The book gives only four relative positions, and the plan honours exactly
 * those: the Nama Peetam is at the entrance; Gokulam is diagonally opposite
 * the Nama Peetam; Sri Kalyanasrinivasa Perumal Temple is adjacent to the
 * ashram; Kanyakumari Sri Jaya Hanuman is adjacent to the temple. EVERY
 * OTHER POSITION IS SCHEMATIC, which is why the beat carries the caption "A
 * sketch, not to scale". Replace this file when the owner supplies a layout
 * (storyboard 02, request R2.1).
 */
export const PLAN = { width: 960, height: 620 };

/** The ashram boundary; the entrance is a gap in its lower edge. */
export const BOUNDARY = { x: 36, y: 40, width: 600, height: 540, entrance: { x: 150, width: 110 } };

/** Centre of each hotspot, by feature id. */
export const POSITIONS: Record<string, { x: number; y: number }> = {
  'nama-peetam': { x: 205, y: 470 },
  gokulam: { x: 365, y: 345 },
  'bhagavata-bhavanam': { x: 205, y: 250 },
  madhuvanam: { x: 520, y: 130 },
  'kunja-bhavanam': { x: 345, y: 130 },
  'sant-ekanatha-swami-dining-hall': { x: 530, y: 470 },
  'sri-sandeepani-gurukulam': { x: 530, y: 290 },
  'sri-kalyanasrinivasa-perumal-temple': { x: 800, y: 215 },
  'kanyakumari-sri-jaya-hanuman': { x: 800, y: 430 },
};
