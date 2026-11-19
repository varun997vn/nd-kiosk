import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// Development harnesses, opened with a query string: ?spike=map (the globe)
// and ?spike=theme (the theme specimen). Everything else is the kiosk, where
// ?beat=<id> opens directly on a beat and ?still=1 holds every sequence in
// its final state (see src/story/motion.ts).
const spike = new URLSearchParams(window.location.search).get('spike') ?? '';
const HARNESSES: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  map: () => import('./map/MapSpike.tsx'),
  theme: () => import('./theme/ThemeSpecimen.tsx'),
};
const Root = React.lazy((Object.hasOwn(HARNESSES, spike) && HARNESSES[spike]) || (() => import('./story/App.tsx')));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <React.Suspense fallback={null}>
      <Root />
    </React.Suspense>
  </React.StrictMode>,
);
