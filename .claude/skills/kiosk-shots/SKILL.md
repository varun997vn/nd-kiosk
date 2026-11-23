---
name: kiosk-shots
description: Build and run the kiosk locally and capture 1920x1080 screenshots of every screen into shots/. Use when you need to see the app, before a UX review, or to compare before and after a change.
---

# Kiosk screenshots

1. Build and serve the production bundle (closest to the kiosk):
   - `npm run build`
   - `npm run preview -- --port 4173 --strictPort` as a background command. Wait until `http://localhost:4173/` answers.
2. Capture:
   - `node scripts/shots.mjs http://localhost:4173/ shots`
   - High-contrast pass: `CONTRAST=high node scripts/shots.mjs http://localhost:4173/ shots`
3. Stop the preview server when finished.
4. Read the PNGs you need with the Read tool. Do not describe a screen you have not opened.

Notes:

- The browser is chosen by `scripts/lib/browser.mjs`: `CHROMIUM_PATH` if set, otherwise installed Microsoft Edge on Windows. If launch fails, report the exact error.
- The app has no URLs of its own: `scripts/shots.mjs` reads the beat list the app publishes on `window.__KIOSK__.beats` and opens each with `?beat=<id>&still=1`, so a new beat is captured without touching the script. Overlays are captured only where the script opens them; add one there when you add an overlay. `?debug=1` shows the book-page chips and the curator's notes on empty picture slots.
- `shots/` is gitignored. Copy a screenshot into `docs/reviews/` only if a review cites it.
