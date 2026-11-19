import React from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// Development harnesses, opened with a query string: ?spike=map (the globe)
// and ?spike=theme (the theme specimen).
const spike = new URLSearchParams(window.location.search).get('spike');
const HARNESSES = {
  map: () => import('./map/MapSpike.tsx'),
  theme: () => import('./theme/ThemeSpecimen.tsx'),
};
const Harness = Object.hasOwn(HARNESSES, spike ?? '') ? React.lazy(HARNESSES[spike]) : null;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* Using MemoryRouter for a kiosk app to avoid exposing browser history/URL bar */}
    {Harness ? (
      <React.Suspense fallback={null}>
        <Harness />
      </React.Suspense>
    ) : (
      <MemoryRouter>
        <App />
      </MemoryRouter>
    )}
  </React.StrictMode>,
);
