/**
 * The journey definition (src/story/journey.ts) against the storyboards'
 * structure and against content: every beat is reachable, every reference
 * resolves, and the counts the screens quote are derived from the data.
 */
import { describe, expect, it } from 'vitest';
import centres from '../content/data/centres.json';
import manifest from '../src/content/assets.manifest.json';
import { chapters, hasFeature, link, patasalas, renovations } from '../src/story/content.ts';
import { beat, beatOfFeature, beats, branchesOf, firstBeat, hasBeat, nextStep, openerOf, previousStep, spine, spineOf } from '../src/story/journey.ts';
import { sheetModel } from '../src/story/detail.ts';
import { initialState, reducer } from '../src/story/store.tsx';
import type { Beat, DetailRef, Target } from '../src/story/types.ts';

/** Every Target and media slot a beat names, wherever it sits in the props. */
function walk(value: unknown, found: { targets: Target[]; details: DetailRef[] }) {
  if (Array.isArray(value)) return value.forEach((v) => walk(v, found));
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  if (typeof record.to === 'string') found.targets.push(record as unknown as Target);
  if (typeof record.kind === 'string' && ['feature', 'publication', 'patasala', 'renovation', 'centre', 'trust', 'offices', 'rows'].includes(record.kind)) {
    found.details.push(record as unknown as DetailRef);
  }
  Object.values(record).forEach((v) => walk(v, found));
}
const mediaOf = (b: Beat): string[] => {
  const p = b.props as Record<string, unknown>;
  const items = (Array.isArray(p.items) ? p.items : []) as { media?: string }[];
  return [p.hero, p.media, ...((p.mosaic as string[]) ?? []), ...((p.lightbox as string[]) ?? []), ...items.map((i) => i.media)].filter(
    (m): m is string => typeof m === 'string',
  );
};

describe('the spine', () => {
  // Chapter 6's eight programmes are one gallery beat (6.5) and chapter 7 ends on a closing beat (UX review, 2026-11-19).
  it('has the beats per chapter: 5, 5, 5, 8, 4, 5, 6', () => {
    expect(chapters.map((c) => spineOf(c.id).length)).toEqual([5, 5, 5, 8, 4, 5, 6]);
    expect(spine).toHaveLength(38);
  });

  it('opens every chapter with an Opener, except the map chapter, whose first stop is the globe', () => {
    for (const c of chapters) expect(openerOf(c.id).template, c.id).toBe(c.id === 'namadwaars' ? 'MapStop' : 'Opener');
  });

  it('walks from 1.1 to the last beat with Next, then begins again', () => {
    const seen: string[] = [];
    let at = firstBeat;
    for (let i = 0; i < spine.length; i++) {
      seen.push(at.id);
      const step = nextStep(at);
      if (i === spine.length - 1) {
        expect(step.kind).toBe('home');
        expect(step.beatId).toBe(firstBeat.id);
      } else at = beat(step.beatId!);
    }
    expect(seen).toEqual(spine.map((b) => b.id));
    expect(previousStep(firstBeat).beatId).toBeNull();
  });

  it('announces a change of chapter on the Next plate', () => {
    for (const c of chapters.slice(0, -1)) {
      expect(nextStep(spineOf(c.id).at(-1)!).kind, c.id).toBe('chapter');
    }
  });
});

describe('branch pages', () => {
  const branches = beats.filter((b) => b.branchOf);

  it('hang off an Index beat of their own chapter: 2, 8 and 5 places', () => {
    expect(branchesOf('2.3')).toHaveLength(2);
    expect(branchesOf('3.2')).toHaveLength(8);
    expect(branchesOf('4.2')).toHaveLength(5);
    expect(branchesOf('6.5')).toHaveLength(0);
    expect(branches).toHaveLength(15);
    for (const b of branches) {
      const index = beat(b.branchOf!);
      expect(index.template, b.id).toBe('Index');
      expect(index.chapter, b.id).toBe(b.chapter);
    }
  });

  it('return to the spine beat after their Index when the last sibling is passed', () => {
    for (const indexId of ['2.3', '3.2', '4.2']) {
      const last = branchesOf(indexId).at(-1)!;
      const after = spine[spine.findIndex((b) => b.id === indexId) + 1]!;
      expect(nextStep(last).beatId, indexId).toBe(after.id);
      expect(previousStep(branchesOf(indexId)[0]!).beatId, indexId).toBe(indexId);
    }
  });

  it('can be reached from their Index', () => {
    for (const b of branches) {
      const found = { targets: [] as Target[], details: [] as DetailRef[] };
      walk(beat(b.branchOf!).props, found);
      const leads = found.targets.some((t) => (t.to === 'feature' && beatOfFeature(t.id) === b.id) || (t.to === 'beat' && t.id === b.id));
      expect(leads, `${b.branchOf} leads to ${b.id}`).toBe(true);
    }
  });
});

describe('references', () => {
  it('has unique beat ids', () => {
    expect(new Set(beats.map((b) => b.id)).size).toBe(beats.length);
  });

  it('resolve: every target, Detail sheet and media slot a beat names exists', () => {
    const slots = manifest as Record<string, unknown>;
    for (const b of beats) {
      const found = { targets: [] as Target[], details: [] as DetailRef[] };
      walk(b.props, found);
      for (const t of found.targets) {
        if (t.to === 'beat') expect(hasBeat(t.id), `${b.id} -> beat ${t.id}`).toBe(true);
        if (t.to === 'feature') expect(hasFeature(t.id), `${b.id} -> feature ${t.id}`).toBe(true);
        if (t.to === 'chapter') expect(chapters.some((c) => c.id === t.id), `${b.id} -> chapter ${t.id}`).toBe(true);
        if (t.to === 'qr') expect(() => link(t.link), `${b.id} -> link ${t.link}`).not.toThrow();
      }
      for (const d of found.details) expect(() => sheetModel(d), `${b.id} -> sheet ${d.kind}`).not.toThrow();
      for (const m of mediaOf(b)) expect(m in slots, `${b.id} -> media ${m}`).toBe(true);
    }
  });

  it('offer "See on the map" only for records with coordinates (today: centres)', () => {
    for (const b of beats) {
      const found = { targets: [] as Target[], details: [] as DetailRef[] };
      walk(b.props, found);
      for (const d of found.details) {
        const model = sheetModel(d);
        if (d.kind === 'centre') expect(model.mapCentreId).toBe(d.id);
        else expect(model.mapCentreId, `${b.id} ${d.kind}`).toBeUndefined();
      }
    }
  });
});

describe('navigation state', () => {
  it('starts on the attract loop and opens on 1.1; ?beat= opens a beat directly', () => {
    expect(initialState('').mode).toBe('attract');
    expect(reducer(initialState(''), { type: 'start' })).toMatchObject({ mode: 'story', beatId: firstBeat.id });
    expect(initialState('?beat=4.4')).toMatchObject({ mode: 'story', beatId: '4.4' });
    expect(initialState('?beat=nonsense').mode).toBe('attract');
  });

  it('can undo every link of every beat: follow, then back, is where it started', () => {
    for (const b of beats) {
      const found = { targets: [] as Target[], details: [] as DetailRef[] };
      walk(b.props, found);
      const from = initialState(`?beat=${b.id}`);
      for (const target of found.targets) {
        const there = reducer(from, { type: 'follow', target });
        if (there.beatId === b.id) continue; // a sheet, a photograph, the map: nothing was left
        expect(there.trail.at(-1), `${b.id} -> ${there.beatId}`).toEqual({ beatId: b.id, title: b.title, sheet: null });
        expect(reducer(there, { type: 'back' }), `${b.id} -> ${there.beatId} -> back`).toMatchObject({ beatId: b.id, trail: [] });
      }
    }
  });

  it('unwinds a chain of jumps in reverse order, and keeps the trail along the walk', () => {
    let state = initialState('?beat=1.2');
    state = reducer(state, { type: 'follow', target: { to: 'feature', id: 'madhuvanam' } });
    state = reducer(state, { type: 'next' }); // Gokulam, a sibling
    expect(state.beatId).toBe('gokulam');
    state = reducer(state, { type: 'follow', target: { to: 'feature', id: 'animal-welfare' } });
    expect(state.trail.map((r) => r.beatId)).toEqual(['1.2', 'gokulam']);
    state = reducer(state, { type: 'next' });
    state = reducer(state, { type: 'previous' });
    expect(state.trail.map((r) => r.beatId)).toEqual(['1.2', 'gokulam']);
    state = reducer(state, { type: 'back' });
    expect(state.beatId).toBe('gokulam');
    state = reducer(state, { type: 'back' });
    expect(state).toMatchObject({ beatId: '1.2', trail: [] });
    expect(reducer(state, { type: 'back' })).toBe(state);
  });

  it('records the rail and the dots, uses up an entry the visitor walks back onto, and clears on Home', () => {
    const railed = reducer(initialState('?beat=4.5'), { type: 'chapter', id: 'join-in' });
    expect(railed).toMatchObject({ beatId: '7.1', trail: [{ beatId: '4.5' }] });
    const dotted = reducer(railed, { type: 'goto', beatId: '7.4' });
    expect(dotted.trail.map((r) => r.beatId)).toEqual(['4.5', '7.1']);
    // a link that leads to where the visitor came from is the way back, not a new entry
    expect(reducer(dotted, { type: 'follow', target: { to: 'beat', id: '7.1' } }).trail.map((r) => r.beatId)).toEqual(['4.5']);
    const walked = reducer(reducer(initialState('?beat=6.2'), { type: 'follow', target: { to: 'beat', id: '6.3' } }), { type: 'previous' });
    expect(walked).toMatchObject({ beatId: '6.2', trail: [] });
    expect(reducer(dotted, { type: 'home' })).toMatchObject({ beatId: firstBeat.id, trail: [] });
    expect(reducer(dotted, { type: 'beginAgain' }).trail).toEqual([]);
  });

  it('returns to a sheet: from a row of it, and from a photograph enlarged from it', () => {
    const ref: DetailRef = { kind: 'feature', id: 'kunja-bhavanam' };
    const sheet = reducer(initialState('?beat=2.3'), { type: 'follow', target: { to: 'detail', ref } });
    const away = reducer(sheet, { type: 'follow', target: { to: 'beat', id: '3.5' } });
    expect(away).toMatchObject({ beatId: '3.5', overlay: null });
    expect(reducer(away, { type: 'back' })).toMatchObject({ beatId: '2.3', overlay: { kind: 'detail', ref } });

    const enlarged = reducer(sheet, { type: 'follow', target: { to: 'lightbox', media: ['nama-peetam'] } });
    expect(enlarged.overlay?.kind).toBe('lightbox');
    expect(reducer(enlarged, { type: 'closeOverlay' }).overlay).toEqual({ kind: 'detail', ref });
    expect(reducer(reducer(sheet, { type: 'closeOverlay' }), { type: 'closeOverlay' }).overlay).toBeNull();
  });

  it('leads on from the last branch page to the beat after its Index, however it was reached', () => {
    for (const index of ['2.3', '3.2', '4.2']) {
      const last = branchesOf(index).at(-1)!;
      const after = spine[spine.findIndex((b) => b.id === index) + 1]!;
      expect(nextStep(last).beatId, `after ${last.id}`).toBe(after.id);
      const sideDoor = reducer(initialState('?beat=6.4'), { type: 'follow', target: { to: 'beat', id: last.id } });
      expect(reducer(sideDoor, { type: 'next' }).beatId).toBe(after.id);
    }
  });

  it('opens a Detail sheet for a feature that has no page, and the map above everything', () => {
    const sheet = reducer(initialState('?beat=2.3'), { type: 'follow', target: { to: 'feature', id: 'kunja-bhavanam' } });
    expect(sheet.beatId).toBe('2.3');
    expect(sheet.overlay).toEqual({ kind: 'detail', ref: { kind: 'feature', id: 'kunja-bhavanam' } });

    const mapped = reducer(sheet, { type: 'openMap', centreId: 'kalyanasrinivasa' });
    expect(mapped.map).toEqual({ centreId: 'kalyanasrinivasa' });
    // Leaving the map restores exactly what was beneath it.
    expect(reducer(mapped, { type: 'closeMap' })).toEqual(sheet);
  });

  it('resets everything a visitor changed', () => {
    let state = reducer(initialState('?beat=5.3'), { type: 'toggleContrast' });
    state = reducer(state, { type: 'openMap' });
    const reset = reducer(state, { type: 'reset' });
    expect(reset).toMatchObject({ mode: 'attract', beatId: firstBeat.id, overlay: null, map: null, trail: [], contrast: false, seen: [] });
    expect(reset.visit).toBe(state.visit + 1);
  });
});

describe('derived counts', () => {
  type Row = { id: string; country: string; coords: number[] };
  const rows = centres as Row[];

  it('lists 44 Indian and 12 overseas centres (pp. 76-79; the two Senganoor rows are one centre the owner decided)', () => {
    expect(rows.filter((c) => c.country === 'India')).toHaveLength(44);
    expect(rows.filter((c) => c.country !== 'India')).toHaveLength(12);
    expect(new Set(rows.map((c) => c.id)).size).toBe(rows.length);
  });

  it('has [longitude, latitude] coordinates in range', () => {
    for (const c of rows) {
      expect(c.coords, c.id).toHaveLength(2);
      const [lon = NaN, lat = NaN] = c.coords;
      expect(Math.abs(lon), c.id).toBeLessThanOrEqual(180);
      expect(Math.abs(lat), c.id).toBeLessThanOrEqual(90);
    }
  });

  it('quotes counts from the tables, never typed', () => {
    const works = beat('4.4');
    expect(works.template === 'Timeline' && works.props.standfirst).toContain(String(renovations.length));
    const schools = beat('4.3');
    expect(schools.template === 'Timeline' && schools.props.count?.value).toBe(patasalas.length);
    const globe = beat('5.1');
    expect(globe.template === 'MapStop' && globe.props.derived?.map((d) => d.value)).toEqual([rows.length, new Set(rows.map((c) => c.country)).size]);
  });
});
