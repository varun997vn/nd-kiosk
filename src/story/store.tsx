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
  | { kind: 'lightbox'; media: string[]; index: number }
  | { kind: 'qr'; link: string }
  | null;

export type State = {
  mode: 'attract' | 'story';
  beatId: string;
  /** Which way the last move went, for the direction of the scene change. */
  direction: 1 | -1;
  overlay: Overlay;
  /** The map scene, above the whole frame. Closing it leaves everything beneath as it was. */
  map: MapRequest | null;
  /** One-slot return record for a jump across the journey ("Back to Sri Swamiji"). */
  back: { beatId: string; title: string } | null;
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
    back: null,
    focus: null,
    seen: direct && openerOf(beat(beatId).chapter).id === beatId ? [beat(beatId).chapter] : [],
    contrast: query.get('contrast') === 'high',
    visit: 0,
  };
}

function arrive(state: State, beatId: string, direction: 1 | -1, back: State['back'] = null, focus: State['focus'] = null): State {
  const to = beat(beatId);
  // A chapter's flame is lit on the rail only once its Opener has been shown.
  const opened = openerOf(to.chapter).id === beatId && !state.seen.includes(to.chapter);
  return {
    ...state,
    mode: 'story',
    beatId,
    direction,
    overlay: null,
    back,
    focus,
    seen: opened ? [...state.seen, to.chapter] : state.seen,
  };
}

/** A return record survives a step between sibling branch pages, so the way back stays where it was. */
function carried(state: State, toId: string | null): State['back'] {
  const from = beat(state.beatId).branchOf;
  return state.back && toId && from && beat(toId).branchOf === from ? state.back : null;
}

export function reducer(state: State, action: Action): State {
  const here = beat(state.beatId);
  switch (action.type) {
    case 'start':
      return { ...arrive(state, firstBeat.id, 1), map: null };
    case 'reset':
      // Everything a visitor changed goes back: overlays, the return record, contrast, the map.
      return { ...initialState(''), visit: state.visit + 1 };
    case 'beginAgain':
      // Nothing of the last visit is handed to the next person: flames, contrast, overlays, the return record.
      return arrive({ ...initialState(''), visit: state.visit + 1 }, firstBeat.id, -1);
    case 'home':
      return { ...arrive(state, firstBeat.id, -1), map: null };
    case 'next': {
      const step = nextStep(here, state.back?.beatId);
      if (step.kind === 'home') return reducer(state, { type: 'beginAgain' });
      return step.beatId ? arrive(state, step.beatId, 1, carried(state, step.beatId)) : state;
    }
    case 'previous': {
      const step = previousStep(here);
      return step.beatId ? arrive(state, step.beatId, -1, carried(state, step.beatId)) : state;
    }
    case 'back':
      if (state.back && hasBeat(state.back.beatId)) return arrive(state, state.back.beatId, -1);
      return here.branchOf ? arrive(state, here.branchOf, -1) : state;
    case 'goto':
      return hasBeat(action.beatId) ? arrive(state, action.beatId, action.beatId < state.beatId ? -1 : 1) : state;
    case 'chapter':
      return { ...arrive(state, openerOf(action.id).id, 1), map: null };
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
          const to = beat(target.id);
          // A branch page reached from its own Index (or from a sibling) already
          // has its way back. A jump across chapters, or into a branch page from
          // any other beat, records where it came from: Back returns there, and
          // Next carries on from there after the last sibling.
          const jump = to.chapter !== here.chapter || (!!to.branchOf && to.branchOf !== here.id && to.branchOf !== here.branchOf);
          return arrive(state, target.id, 1, jump ? { beatId: here.id, title: here.title } : null);
        }
        case 'chapter': {
          const opener = openerOf(target.id);
          return arrive(state, opener.id, 1, opener.chapter !== here.chapter ? { beatId: here.id, title: here.title } : null);
        }
        case 'detail':
          return { ...state, overlay: { kind: 'detail', ref: target.ref } };
        case 'lightbox':
          return target.media.length ? { ...state, overlay: { kind: 'lightbox', media: target.media, index: target.index ?? 0 } } : state;
        case 'qr':
          return { ...state, overlay: { kind: 'qr', link: target.link } };
        case 'map':
          return { ...state, map: { centreId: target.centreId, view: target.view, returnLabel: target.returnLabel } };
      }
      return state;
    }
    case 'closeOverlay':
      return { ...state, overlay: null };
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
