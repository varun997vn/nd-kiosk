/**
 * The one place that names the map scene's module. It is loaded lazily so
 * MapLibre stays out of the first paint.
 *
 * The scene is `MapScene` from src/map/MapScene.tsx. `MapSceneProps` below is
 * what the story shell hands it; the scene is cast to that shape here, at the
 * single import site, so the shell typechecks whether or not the scene has
 * yet grown every prop (one it does not know is simply ignored). If the map
 * has to be taken out (a build without WebGL, a broken map branch), change
 * the path below to './MapSceneStub.tsx': the stub has the same export and
 * the same props, and nothing else in the shell knows which one it is
 * talking to.
 */
import { lazy, type ComponentType } from 'react';
import type { MapView } from './types.ts';

export type MapSceneProps = {
  /** Leave the map; everything beneath it is as it was. */
  onExit(): void;
  /** Open with this centre selected and in view. */
  focusCentreId?: string;
  /** Open at one of chapter 5's stops rather than on the turning globe. */
  initialView?: MapView;
  /** The words on the map's way back, already complete ("Back to Tamil Nadu"). */
  returnLabel?: string;
  /** The frame's Home and Contrast, which the map covers. */
  onHome?(): void;
  onToggleContrast?(): void;
};

export const MapScene = lazy(async () => {
  const module = await import('../map/MapScene.tsx');
  return { default: module.MapScene as unknown as ComponentType<MapSceneProps> };
});
