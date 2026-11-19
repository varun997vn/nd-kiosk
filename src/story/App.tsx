/**
 * The kiosk: the fixed 1920x1080 canvas, the attendant's passcode, then the
 * attract loop and the journey.
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import KioskViewport from '../components/ui/KioskViewport.tsx';
import { installKioskGuards } from '../lib/kioskRuntime.ts';
import { Attract } from './Attract.tsx';
import { Gateway } from './Gateway.tsx';
import { IdleWatch } from './Idle.tsx';
import { beatList } from './journey.ts';
import { MapOverlay } from './MapOverlay.tsx';
import { motionTokens } from './motion.ts';
import { Ripple } from './Ripple.tsx';
import { Shell } from './Shell.tsx';
import { StoreProvider, useStore } from './store.tsx';

const AUTH_KEY = 'nd-kiosk-auth';

declare global {
  interface Window {
    /** For tooling (scripts/shots.mjs, scripts/audit.mjs): every address `?beat=` accepts. */
    __KIOSK__?: { beats: ReturnType<typeof beatList> };
  }
}
window.__KIOSK__ = { beats: beatList() };

function Journey() {
  const { state } = useStore();
  const m = motionTokens();
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${state.mode}-${state.visit}`}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: m.base, ease: m.standard }}
        >
          {state.mode === 'attract' ? <Attract /> : <Shell />}
        </motion.div>
      </AnimatePresence>
      <Ripple />
      <IdleWatch />
      <MapOverlay />
    </>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem(AUTH_KEY) === 'true');

  useEffect(() => installKioskGuards(), []);

  return (
    <KioskViewport>
      {isAuthenticated ? (
        <StoreProvider>
          <Journey />
        </StoreProvider>
      ) : (
        <Gateway
          onAuthenticated={() => {
            sessionStorage.setItem(AUTH_KEY, 'true');
            setIsAuthenticated(true);
          }}
        />
      )}
    </KioskViewport>
  );
}
