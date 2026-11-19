/**
 * Navigation state of the story shell, in one reducer. There is no URL
 * routing: the kiosk has no address bar, and a location is just a beat id
 * with at most one overlay above it and, above everything, the map.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type Dispatch, type ReactNode } from 'react';
import { beat, beatOfFeature, firstBeat, hasBeat, nextStep, openerOf, previousStep } from './journey.ts';
import type { DetailRef, Target } from './types.ts';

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
  map: { centreId?: string } | null;
  /** One-slot return record for a jump across the journey ("Back to Sri Swamiji"). */
  back: { beatId: string; title: string } | null;
  /** Chapters whose Opener has been seen: a lit flame on the rail. */
  seen: string[];
  contrast: boolean;
  /** Counts resets, so per-visit memory (infographics that have played) can be cleared. */
  visit: number;
};

export type Action =
  | { type: 'start' }
  | { type: 'reset' }
  | { type: 'home' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'back' }
  | { type: 'goto'; beatId: string }
  | { type: 'chapter'; id: string }
  | { type: 'follow'; target: Target }
  | { type: 'closeOverlay' }
  | { type: 'lightboxPage'; index: number }
  | { type: 'openMap'; centreId?: string }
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
    seen: direct ? [beat(beatId).chapter] : [],
    contrast: query.get('contrast') === 'high',
    visit: 0,
  };
}

function arrive(state: State, beatId: string, direction: 1 | -1, back: State['back'] = null): State {
  const to = beat(beatId);
  return {
    ...state,
    mode: 'story',
    beatId,
    direction,
    overlay: null,
    back,
    seen: state.seen.includes(to.chapter) ? state.seen : [...state.seen, to.chapter],
  };
}

export function reducer(state: State, action: Action): State {
  const here = beat(state.beatId);
  switch (action.type) {
    case 'start':
      return { ...arrive(state, firstBeat.id, 1), map: null };
    case 'reset':
      // Everything a visitor changed goes back: overlays, the return record, contrast, the map.
      return { ...initialState(''), visit: state.visit + 1 };
    case 'home':
      return { ...arrive(state, firstBeat.id, -1), map: null };
    case 'next': {
      const step = nextStep(here);
      return step.beatId ? arrive(state, step.beatId, step.kind === 'home' ? -1 : 1) : state;
    }
    case 'previous': {
      const step = previousStep(here);
      return step.beatId ? arrive(state, step.beatId, -1) : state;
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
          return reducer(state, { type: 'follow', target: { to: 'beat', id: page } });
        }
        case 'beat': {
          if (!hasBeat(target.id) || target.id === state.beatId) return { ...state, overlay: null };
          const to = beat(target.id);
          // A branch page reached from its own Index already has its way back;
          // a jump across chapters records where it came from.
          const jump = to.chapter !== here.chapter;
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
          return { ...state, map: { centreId: target.centreId } };
      }
      return state;
    }
    case 'closeOverlay':
      return { ...state, overlay: null };
    case 'lightboxPage':
      return state.overlay?.kind === 'lightbox' ? { ...state, overlay: { ...state.overlay, index: action.index } } : state;
    case 'openMap':
      return { ...state, map: { centreId: action.centreId } };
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
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState());
  const played = useRef(new Set<string>());
  const visit = useRef(state.visit);
  if (visit.current !== state.visit) {
    visit.current = state.visit;
    played.current = new Set();
  }

  // The whole theme is token-driven: one attribute on <html> re-themes every component.
  useEffect(() => {
    const root = document.documentElement;
    if (state.contrast) root.dataset.contrast = 'high';
    else delete root.dataset.contrast;
  }, [state.contrast]);

  const store = useMemo<Store>(
    () => ({ state, dispatch, follow: (target) => dispatch({ type: 'follow', target }), played: played.current }),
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
