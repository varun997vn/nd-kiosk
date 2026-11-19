/**
 * Picks the browser for the Playwright scripts.
 *
 *   1. CHROMIUM_PATH, when set.
 *   2. The Chromium baked into the cloud sandbox, when present.
 *   3. Installed Microsoft Edge on Windows, Chrome elsewhere. Edge is also what
 *      the kiosk itself runs, so this is the most representative choice.
 *
 * Using an installed browser avoids a Playwright browser download.
 */
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const SANDBOX_CHROMIUM = '/opt/pw-browsers/chromium';

export function launchBrowser(options = {}) {
  if (process.env.CHROMIUM_PATH) {
    return chromium.launch({ ...options, executablePath: process.env.CHROMIUM_PATH });
  }
  if (existsSync(SANDBOX_CHROMIUM)) {
    return chromium.launch({ ...options, executablePath: SANDBOX_CHROMIUM });
  }
  const channel = process.platform === 'win32' ? 'msedge' : 'chrome';
  return chromium.launch({ ...options, channel });
}
