/**
 * Harness for the map scene: open the app with `?spike=map`. It mounts the
 * real MapScene full-window, as the story shell will, with a dummy exit.
 *
 *   ?spike=map&focus=<centre id>   open on one centre
 *   ?spike=map&nowebgl=1           the still fallback
 *   ?spike=map&maptour=3000        start the idle tour after 3 s
 *   ?spike=map&mappx=8.3           canvas pixel budget in megapixels
 *   ?spike=map&testlayer=1         adds a second, harness-only layer so the
 *                                  layer switch can be exercised. It reuses
 *                                  stored centre coordinates (the centres
 *                                  outside India); it is not content and the
 *                                  kiosk never shows it.
 *
 * What to judge on the real panel: the fly-in as the globe unrolls, pinch
 * and drag, tap accuracy on lamps and discs, and the frame rate.
 */
import { useMemo, useState } from 'react';
import { MapScene } from './MapScene.tsx';
import { buildLayers, type MapLayer } from './model.ts';

export default function MapSpike() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const [exits, setExits] = useState(0);

  const layers = useMemo<MapLayer[] | undefined>(() => {
    if (!params.has('testlayer')) return undefined;
    const real = buildLayers();
    const base = real[0];
    if (!base) return undefined;
    const abroad = base.items.filter((i) => i.country !== base.home);
    return [
      ...real,
      {
        ...base,
        id: 'harness-abroad',
        label: 'Harness layer',
        headline: 'Harness layer',
        standfirst: 'A second layer for testing the switch. Not content.',
        scopeStandfirst: {},
        items: abroad,
        home: null,
        arcOrigin: null,
        counters: [{ value: abroad.length, label: base.counters[0]?.label ?? '' }],
      },
    ];
  }, [params]);

  return (
    <>
      <MapScene onExit={() => setExits((n) => n + 1)} focusCentreId={params.get('focus') ?? undefined} layers={layers} />
      {/* The dummy exit only counts, so the check script can see that the control works. */}
      <output data-testid="spike-exits" hidden>
        {exits}
      </output>
    </>
  );
}
