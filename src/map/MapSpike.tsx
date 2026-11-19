/**
 * Roadmap task 4.1: a throwaway harness for proving the globe-to-flat map on
 * real kiosk hardware. Open the app with `?spike=map`.
 *
 * What to judge here: the smoothness of the fly-in as the globe unrolls, pinch
 * and drag on the touch panel, tap accuracy on pins and clusters, and the
 * frame rate read-out. Styling is provisional until a theme is chosen.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import content from '../content/content.en.json';
import { MapStage, type Camera, type CentrePoint, type MapStageHandle } from './MapStage.tsx';

const VIEWS: Record<string, Camera> = {
  Globe: { center: [62, 16], zoom: 2.45 },
  India: { center: [80.5, 22.5], zoom: 4.25 },
  'Tamil Nadu': { center: [78.6, 10.9], zoom: 6.5 },
  Chennai: { center: [80.1, 12.95], zoom: 9.2 },
  'North America': { center: [-98, 39], zoom: 3.3 },
  'Australia and Pacific': { center: [150, -25], zoom: 3 },
};

export default function MapSpike() {
  const stage = useRef<MapStageHandle>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(VIEWS.Globe!.zoom);
  const [fps, setFps] = useState(0);

  const centres = useMemo<CentrePoint[]>(
    () =>
      content.centres.map((c) => ({
        id: c.id,
        name: c.name,
        country: c.country,
        coords: c.coords as [number, number],
      })),
    [],
  );
  const centre = content.centres.find((c) => c.id === selected);

  useEffect(() => {
    stage.current?.setIdleSpin(true);
    let frames = 0;
    let since = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      frames += 1;
      if (now - since >= 1000) {
        setFps(Math.round((frames * 1000) / (now - since)));
        frames = 0;
        since = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'var(--map-space)' }}>
      <MapStage ref={stage} centres={centres} initial={VIEWS.Globe!} onSelect={setSelected} onCamera={setZoom} />

      <div className="absolute left-8 top-8 flex flex-col gap-3">
        {Object.entries(VIEWS).map(([label, camera]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              stage.current?.flyTo(camera);
              if (label === 'Globe') stage.current?.setIdleSpin(true);
            }}
            className="touch-target rounded-xl bg-surface-raised px-6 text-left text-body font-semibold text-ink shadow-2"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="absolute bottom-8 left-8 rounded-xl bg-surface-raised px-5 py-3 text-label text-ink shadow-2">
        {fps} fps · zoom {zoom.toFixed(2)} · {centres.length} centres
      </div>

      {centre && (
        <div className="absolute bottom-8 right-8 w-[520px] rounded-2xl bg-surface-raised p-8 shadow-3">
          <p className="text-label uppercase text-saffron-ink">{centre.country}</p>
          <h2 className="mt-1 font-serif text-headline text-ink">{centre.name}</h2>
          {centre.address && <p className="mt-3 text-body text-ink-muted">{centre.address}</p>}
        </div>
      )}
    </div>
  );
}
