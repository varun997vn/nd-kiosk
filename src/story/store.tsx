/**
 * Navigation state of the story shell, in one reducer. There is no URL
 * routing: the kiosk has no address bar, and a location is just a beat id
 * with at most one overlay above it and, above everything, the map.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react';
import { beat, beatOfFeature, firstBeat, hasBeat, nextStep, openerOf, previousStep } from './journey.ts';
import type { DetailRef, MapView, Target } from './types.ts';

export type Overlay =
  | { kind: 'detail'; ref: DetailRef }
  /** `under`: the sheet a photograph or a code was enlarged from; closing returns to it. */
  | { kind: 'lightbox'; media: string[]; index: number; under?: DetailRef }
  | { kind: 'qr'; link: string; under?: DetailRef }
  | null;

/** A place the visitor left by a jump, and the sheet that was open there. */
export type Return = { beatId: string; title: string; sheet: DetailRef | null };

/** The trail keeps this many places; the oldest is let go first. */
const TRAIL = 8;

export type State = {
  mode: 'attract' | 'story';
  beatId: string;
  /** Which way the last move went, for the direction of the scene change. */
  direction: 1 | -1;
  overlay: Overlay;
  /** The map scene, above the whole frame. Closing it leaves everything beneath as it was. */
  map: MapRequest | null;
  /**
   * The way back: every place left by a jump (a link, a card, a chapter of the
   * rail, a dot), the latest last. "Back to ..." in the top bar returns to the
   * last of them. Next and Previous leave it alone; Home and a reset clear it.
   */
  trail: Return[];
  /**
   * The thing a jump was aimed at on the beat it landed on: a feature that is
   * told on a shared beat (a programme of the 6.5 gallery) rather than on a
   * page of its own. The beat reads it to choose what to select.
   */
  focus: { beatId: string; item: string } | null;
  /** Chapters whose Opener has been seen: a lit flame on the rail. */
  seen: string[];
  contrast: boolean;
  /** Counts resets, so per-visit memory (infographics that have played) can be cleared. */
  visit: number;
};

/** How the map is asked to open: on a centre, at a view, with a short label for its way back. */
export type MapRequest = { centreId?: string; view?: MapView; returnLabel?: string };

export type Action =
  | { type: 'start' }
  | { type: 'reset' }
  /** The end of the journey: the same reset as the idle timeout, then the first beat. */
  | { type: 'beginAgain' }
  | { type: 'home' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'back' }
  | { type: 'goto'; beatId: string }
  | { type: 'chapter'; id: string }
  | { type: 'follow'; target: Target }
  | { type: 'closeOverlay' }
  | { type: 'lightboxPage'; index: number }
  | ({ type: 'openMap' } & MapRequest)
  | { type: 'closeMap' }
  | { type: 'toggleContrast' };

export function initialState(search = typeof window === 'undefined' ? '' : window.location.search): State {
  const query = new URLSearchParams(search);
  const asked = query.get('beat');
  const direct = !!asked && hasBeat(asked);
  const beatId = direct ? asked : firstBeat.id;
  return {
    mode: direct ? 'story' : 'attract',
    beatId,
    direction: 1,
    overlay: null,
    map: null,
    trail: [],
    focus: null,
    seen: direct && openerOf(beat(beatId).chapter).id === beatId ? [beat(beatId).chapter] : [],
    contrast: query.get('contrast') === 'high',
    visit: 0,
  };
}

function arrive(state: State, beatId: string, direction: 1 | -1, focus: State['focus'] = null): State {
  const to = beat(beatId);
  // Standing on the place the trail would return to: that entry has been used.
  const trail = state.trail.at(-1)?.beatId === beatId ? state.trail.slice(0, -1) : state.trail;
  // A chapter's flame is lit on the rail only once its Opener has been shown.
  const opened = openerOf(to.chapter).id === beatId && !state.seen.includes(to.chapter);
  return {
    ...state,
    mode: 'story',
    beatId,
    direction,
    overlay: null,
    trail,
    focus,
    seen: opened ? [...state.seen, to.chapter] : state.seen,
  };
}

/** The sheet that is open, or that the enlarged photograph was opened from. */
const sheetOf = (overlay: Overlay): DetailRef | null => (overlay?.kind === 'detail' ? overlay.ref : (overlay?.under ?? null));

/** A move that is not a step along the walk: where it left from goes on the trail, so it can always be undone. */
function jump(state: State, beatId: string, direction: 1 | -1, focus: State['focus'] = null): State {
  const here = beat(state.beatId);
  // A link that leads back to where the visitor came from is the way back itself, not a new place to return from.
  const returning = state.trail.at(-1)?.beatId === beatId;
  const trail = returning ? state.trail : [...state.trail, { beatId: here.id, title: here.title, sheet: sheetOf(state.overlay) }].slice(-TRAIL);
  return arrive({ ...state, trail }, beatId, direction, focus);
}

export function reducer(state: State, action: Action): State {
  const here = beat(state.beatId);
  switch (action.type) {
    case 'start':
      return { ...arrive({ ...state, trail: [] }, firstBeat.id, 1), map: null };
    case 'reset':
      // Everything a visitor changed goes back: overlays, the return record, contrast, the map.
      return { ...initialState(''), visit: state.visit + 1 };
    case 'beginAgain':
      // Nothing of the last visit is handed to the next person: flames, contrast, overlays, the return record.
      return arrive({ ...initialState(''), visit: state.visit + 1 }, firstBeat.id, -1);
    case 'home':
      // A deliberate start over: nothing to return to.
      return { ...arrive({ ...state, trail: [] }, firstBeat.id, -1), map: null };
    case 'next': {
      const step = nextStep(here);
      if (step.kind === 'home') return reducer(state, { type: 'beginAgain' });
      return step.beatId ? arrive(state, step.beatId, 1) : state;
    }
    case 'previous': {
      const step = previousStep(here);
      return step.beatId ? arrive(state, step.beatId, -1) : state;
    }
    case 'back': {
      const last = state.trail.at(-1);
      if (!last || !hasBeat(last.beatId)) return state;
      // The place as it was left: with its sheet open, if the jump was made from a sheet.
      return { ...arrive(state, last.beatId, -1), overlay: last.sheet ? { kind: 'detail', ref: last.sheet } : null };
    }
    case 'goto':
      if (!hasBeat(action.beatId) || action.beatId === state.beatId) return state;
      return jump(state, action.beatId, action.beatId < state.beatId ? -1 : 1);
    case 'chapter': {
      const opener = openerOf(action.id).id;
      return opener === state.beatId ? { ...state, overlay: null, map: null } : { ...jump(state, opener, 1), map: null };
    }
    case 'follow': {
      const target = action.target;
      switch (target.to) {
        case 'feature': {
          const page = beatOfFeature(target.id);
          if (!page) return { ...state, overlay: { kind: 'detail', ref: { kind: 'feature', id: target.id } } };
          const focus = { beatId: page, item: target.id };
          if (page === state.beatId) return { ...state, overlay: null, focus };
          return { ...reducer(state, { type: 'follow', target: { to: 'beat', id: page } }), focus };
        }
        case 'beat': {
          if (!hasBeat(target.id) || target.id === state.beatId) return { ...state, overlay: null };
          // Every link records where it was followed from, whatever it leads to.
          return jump(state, target.id, 1);
        }
        case 'chapter': {
          const opener = openerOf(target.id);
          return opener.id === state.beatId ? { ...state, overlay: null } : jump(state, opener.id, 1);
        }
        case 'detail':
          return { ...state, overlay: { kind: 'detail', ref: target.ref } };
        case 'lightbox':
          return target.media.length
            ? { ...state, overlay: { kind: 'lightbox', media: target.media, index: target.index ?? 0, under: sheetOf(state.overlay) ?? undefined } }
            : state;
        case 'qr':
          return { ...state, overlay: { kind: 'qr', link: target.link, under: sheetOf(state.overlay) ?? undefined } };
        case 'map':
          return { ...state, map: { centreId: target.centreId, view: target.view, returnLabel: target.returnLabel } };
      }
      return state;
    }
    case 'closeOverlay': {
      // A photograph or a code enlarged from a sheet closes back to the sheet.
      const under = state.overlay && state.overlay.kind !== 'detail' ? state.overlay.under : undefined;
      return { ...state, overlay: under ? { kind: 'detail', ref: under } : null };
    }
    case 'lightboxPage':
      return state.overlay?.kind === 'lightbox' ? { ...state, overlay: { ...state.overlay, index: action.index } } : state;
    case 'openMap':
      return { ...state, map: { centreId: action.centreId, view: action.view, returnLabel: action.returnLabel } };
    case 'closeMap':
      return { ...state, map: null };
    case 'toggleContrast':
      return { ...state, contrast: !state.contrast };
  }
}

type Store = {
  state: State;
  dispatch: Dispatch<Action>;
  follow: (target: Target) => void;
  /** Keys of infographic entrances that have already run this visit. */
  played: Set<string>;
  /** Per-visit memory of what a beat had selected (see `useRemembered`). */
  memory: Map<string, unknown>;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState());
  const played = useRef(new Set<string>());
  const memory = useRef(new Map<string, unknown>());
  const visit = useRef(state.visit);
  if (visit.current !== state.visit) {
    visit.current = state.visit;
    played.current = new Set();
    memory.current = new Map();
  }

  // The whole theme is token-driven: one attribute on <html> re-themes every component.
  useEffect(() => {
    const root = document.documentElement;
    if (state.contrast) root.dataset.contrast = 'high';
    else delete root.dataset.contrast;
  }, [state.contrast]);

  const store = useMemo<Store>(
    () => ({ state, dispatch, follow: (target) => dispatch({ type: 'follow', target }), played: played.current, memory: memory.current }),
    [state],
  );
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}

/**
 * `useState` whose value outlives the beat for the rest of the visit: the lamp
 * a visitor had selected on a timeline or the plan is still selected when a
 * "Back to ..." plate returns them. Cleared by the session reset.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useRemembered<T>(key: string, initial: T | (() => T)): [T, (value: T) => void] {
  const { memory } = useStore();
  const [value, setValue] = useState<T>(() =>
    memory.has(key) ? (memory.get(key) as T) : typeof initial === 'function' ? (initial as () => T)() : initial,
  );
  const set = useCallback(
    (next: T) => {
      memory.set(key, next);
      setValue(next);
    },
    [key, memory],
  );
  return [value, set];
}
