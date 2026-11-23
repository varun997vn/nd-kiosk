/**
 * Harness for the map scene: open the app with `?spike=map`. It mounts the
 * real MapScene full-window, as the story shell will, with a dummy exit.
 *
 *   ?spike=map&focus=<centre id>   open on one centre
 *   ?spike=map&nowebgl=1           the still fallback
 *   ?spike=map&maptour=3000        start the idle tour after 3 s
 *   ?spike=map&mappx=8.3           canvas pixel budget in megapixels
 *   ?spike=map&view=india          initialView: globe | india | tamil-nadu | overseas
 *   ?spike=map&return=Namadwaars   returnLabel ("Back to Namadwaars")
 *   ?spike=map&kiosk=1             passes onHome and onToggleContrast, as the story shell does;
 *                                  Contrast toggles data-contrast on <html> exactly as the shell's does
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
import { MapScene, type MapView } from './MapScene.tsx';
import { buildLayers, t, type MapLayer } from './model.ts';

export default function MapSpike() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const [exits, setExits] = useState(0);
  const [homes, setHomes] = useState(0);
  const kiosk = params.has('kiosk');
  const toggleContrast = () => {
    const root = document.documentElement;
    if (root.dataset.contrast === 'high') delete root.dataset.contrast;
    else root.dataset.contrast = 'high';
  };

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
      <MapScene
        onExit={() => setExits((n) => n + 1)}
        focusCentreId={params.get('focus') ?? undefined}
        initialView={(params.get('view') as MapView | null) ?? undefined}
        returnLabel={params.get('return') ? t('nav.backTo', { title: params.get('return')! }) : undefined}
        onHome={kiosk ? () => setHomes((n) => n + 1) : undefined}
        onToggleContrast={kiosk ? toggleContrast : undefined}
        layers={layers}
      />
      {/* The dummy exit and home only count, so the check script can see that the controls work. */}
      <output data-testid="spike-exits" hidden>
        {exits}
      </output>
      <output data-testid="spike-homes" hidden>
        {homes}
      </output>
    </>
  );
}
