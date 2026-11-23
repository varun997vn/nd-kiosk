/**
 * The map, above the whole frame.
 *
 * It is mounted through a portal on <body>, OUTSIDE the CSS-scaled 1920x1080
 * canvas: WebGL drawn inside `transform: scale()` is resampled and renders
 * soft. The story beneath stays mounted and untouched, so leaving the map
 * returns the visitor to exactly where they were: the same beat, the same
 * open sheet, the same scroll position.
 *
 * The request that opened it (`state.map`) says where it opens (a centre, or
 * the view of one of chapter 5's stops) and what its way back is called. The
 * map covers the top bar, so Home and Contrast are handed to it as well.
 */
import { Suspense } from 'react';
import { createPortal } from 'react-dom';
import { MARK_CORNER, SwamijiMark } from '../components/ui/SwamijiMark.tsx';
import { t } from './content.ts';
import { MapScene } from './mapScene.ts';
import { useStore } from './store.tsx';

export function MapOverlay() {
  const { state, dispatch } = useStore();
  if (!state.map) return null;
  return createPortal(
    <div className="lamp-raise fixed inset-0 z-50 bg-[var(--map-ocean)]" data-map-overlay>
      <Suspense
        fallback={
          <>
            <SwamijiMark className={MARK_CORNER} />
            <p className="grid h-full place-items-center text-body-lg text-ink-muted">{t('map.loading')}</p>
          </>
        }
      >
        <MapScene
          onExit={() => dispatch({ type: 'closeMap' })}
          focusCentreId={state.map.centreId}
          initialView={state.map.view}
          returnLabel={state.map.returnLabel ?? t('map.backToJourney')}
          onHome={() => dispatch({ type: 'home' })}
          onToggleContrast={() => dispatch({ type: 'toggleContrast' })}
        />
      </Suspense>
    </div>,
    document.body,
  );
}
