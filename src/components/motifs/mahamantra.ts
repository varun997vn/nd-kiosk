/**
 * The Mahamantra for the woven texture, read from content so the wording is
 * never retyped in a component (CLAUDE.md rule 2). The source of truth is the
 * section "The Mahamantra" of
 * content/en/features/the-master-and-the-name/mahamantra-and-nama-kirtan.yaml,
 * which copies the book's pattern pages (for example page 74).
 */
import content from '../../content/content.en.json';

const FEATURE_ID = 'mahamantra-and-nama-kirtan';

function read(): readonly string[] {
  const feature = content.features.find((f) => f.id === FEATURE_ID);
  const lines = feature?.sections.find((s) => s.items && s.items.length > 0)?.items;
  if (!lines || lines.length !== 4) {
    throw new Error(`The Mahamantra is missing from content feature "${FEATURE_ID}"`);
  }
  return lines;
}

/** The four lines, exactly as the content file holds them. */
export const MAHAMANTRA_LINES: readonly string[] = read();

/** One unbroken row for the weave: the four lines in order. */
export const MAHAMANTRA_ROW: string = MAHAMANTRA_LINES.join(' ');
