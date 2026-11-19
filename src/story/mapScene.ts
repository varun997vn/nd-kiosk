/**
 * The one place that names the map scene's module. It is loaded lazily so
 * MapLibre stays out of the first paint.
 *
 * The scene is `MapScene` from src/map/MapScene.tsx, with props
 * `{ onExit(): void; focusCentreId?: string }`. If the map has to be taken
 * out (a build without WebGL, a broken map branch), change the path below to
 * './MapSceneStub.tsx': the stub has the same export and the same props, and
 * nothing else in the shell knows which one it is talking to.
 */
import { lazy } from 'react';

export const MapScene = lazy(() => import('../map/MapScene.tsx').then((module) => ({ default: module.MapScene })));
