/**
 * Stand-in for the map scene (src/map/MapScene.tsx), kept as a fallback. It has the
 * same props and is mounted the same way (full window, outside the scaled
 * canvas), so switching to the real scene is the one import line in
 * src/story/mapScene.ts.
 */
import { ArrowLeft } from 'lucide-react';
import { StandingLamp } from '../components/motifs/index.ts';
import { buttonSecondary, label as labelRecipe } from '../theme/recipes.ts';
import { centres, chapter, t } from './content.ts';

import type { MapSceneProps } from './mapScene.ts';

export function MapScene({ onExit, focusCentreId, returnLabel }: MapSceneProps) {
  const focus = centres.find((c) => c.id === focusCentreId);
  return (
    <div className="sanctum flex h-full w-full flex-col items-center justify-center gap-6 text-center [--lamp-x:50%] [--lamp-y:40%]">
      <StandingLamp height={300} />
      <p className={labelRecipe}>{chapter('namadwaars').title}</p>
      <h1 className="text-display-lg text-ink">{focus ? focus.name : t('nav.map')}</h1>
      <p className="text-body-lg text-ink-muted">{t('map.unavailable')}</p>
      <button type="button" className={buttonSecondary} onClick={onExit}>
        <ArrowLeft size={24} aria-hidden="true" />
        {returnLabel ?? t('map.backToJourney')}
      </button>
    </div>
  );
}
