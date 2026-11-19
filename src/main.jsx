import React from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// Development harnesses, opened with a query string (for example ?spike=map).
const spike = new URLSearchParams(window.location.search).get('spike');
const MapSpike = spike === 'map' ? React.lazy(() => import('./map/MapSpike.tsx')) : null;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* Using MemoryRouter for a kiosk app to avoid exposing browser history/URL bar */}
    {MapSpike ? (
      <React.Suspense fallback={null}>
        <MapSpike />
      </React.Suspense>
    ) : (
      <MemoryRouter>
        <App />
      </MemoryRouter>
    )}
  </React.StrictMode>,
);
