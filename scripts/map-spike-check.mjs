/**
 * Drives the map spike (?spike=map) and records what it does.
 *
 *   node scripts/map-spike-check.mjs [baseUrl] [outDir]
 *
 * Captures the globe, a frame mid-flight, India, Tamil Nadu and a tapped
 * centre, and reports console errors, failed requests, any request that left
 * the origin, and the frame rate the page measured. This runs in a headless
 * browser on a development machine: it proves the code path, not the
 * performance or touch feel on kiosk hardware.
 */
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4173/';
const OUT = process.argv[3] || 'shots/map-spike';
mkdirSync(OUT, { recursive: true });

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const problems = [];
const origin = new URL(BASE).origin;
page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
page.on('request', (r) => {
  const url = r.url();
  if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) problems.push(`external: ${url}`);
});

await page.goto(`${BASE}?spike=map`, { waitUntil: 'load' });
await page.waitForTimeout(2500);
const shot = async (name) => {
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${OUT}/${name}.png`);
};
const status = () => page.locator('text=/fps/').innerText();

await shot('1-globe');
await page.getByRole('button', { name: 'India', exact: true }).click();
await page.waitForTimeout(1300);
await shot('2-mid-flight');
await page.waitForTimeout(2600);
await shot('3-india');
console.log('status at India:', await status());
await page.getByRole('button', { name: 'Tamil Nadu' }).click();
await page.waitForTimeout(3600);
await shot('4-tamil-nadu');
await page.getByRole('button', { name: 'Chennai' }).click();
await page.waitForTimeout(3600);
await shot('5-chennai');
// Tap 20 px off the pin nearest the middle of the screen: the 64 px hit area should still select it.
await page.mouse.click(960 + 20, 540 + 14);
await page.waitForTimeout(800);
await shot('6-tapped');
console.log('status at Chennai:', await status());
await page.getByRole('button', { name: 'North America' }).click();
await page.waitForTimeout(3800);
await shot('7-north-america');

console.log(problems.length ? `\n${problems.length} problem(s):\n  ${problems.join('\n  ')}` : '\nNo console errors, failed or external requests.');
await browser.close();
process.exit(problems.length ? 1 : 0);
