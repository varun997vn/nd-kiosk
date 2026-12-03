/**
 * End-to-end checks of the story shell, driven as a visitor drives it: by
 * touch, on the built kiosk, at its native 1920x1080.
 *
 * scripts/audit.mjs measures every screen (targets, text size, contrast, QR,
 * offline). This script follows the ways through them, which nothing else
 * does:
 *
 *   1. every beat in both contrast modes: no page error, no request off the
 *      kiosk, no curator's note or mention of "the book" in what is read
 *   2. the map: its way back reads properly from all four entries and returns
 *      the visitor to exactly the screen they left
 *   3. the photograph viewer never pages into an empty slot
 *   4. side doors and their "Back to ..." plates
 *   5. the Completed Works track: filter, paging, the two-day date
 *   6. the gallery of programmes opens on the one a door aimed at
 *   7. the chapter rail, a swipe, a swipe inside a well, "Begin again"
 *   8. idle: the prompt, the docked prompt over a code, the reset
 *   9. the wording decided with the owner (2026-11-23)
 *
 *   node scripts/e2e.mjs [baseUrl]        default http://localhost:4173/
 *   ONLY=map,idle node scripts/e2e.mjs    just these groups
 */
import { launchBrowser } from './lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4173/';
const ONLY = process.env.ONLY?.split(',').filter(Boolean);
const origin = new URL(BASE).origin;

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addInitScript(() => sessionStorage.setItem('nd-kiosk-auth', 'true'));
const page = await context.newPage();

const problems = [];
let checks = 0;
let group = '';
function expect(ok, what) {
  checks += 1;
  if (ok) return;
  problems.push(`[${group}] ${what}`);
  console.log(`  FAIL ${what}`);
}
const pageErrors = [];
const external = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => m.type() === 'error' && pageErrors.push(m.text()));
page.on('request', (r) => {
  const url = r.url();
  if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) external.push(url);
});

const url = (params = {}) => `${BASE}?${new URLSearchParams(params)}`;
const beatNow = () => page.evaluate(() => document.querySelector('[data-beat]')?.getAttribute('data-beat') ?? null);
async function open(beat, extra = {}) {
  await page.goto(url({ beat, still: '1', ...extra }), { waitUntil: 'networkidle' });
  await page.waitForSelector(`[data-beat="${beat}"]`);
  await page.evaluate(() => document.fonts.ready);
}
/** The portrait every screen carries: how many are in sight, where it stands, and whether its picture has loaded. */
const markNow = () =>
  page.evaluate(() => {
    const marks = [...document.querySelectorAll('[data-swamiji-mark]')].filter((el) => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return box.width > 0 && !!top && (el.contains(top) || getComputedStyle(el).pointerEvents === 'none');
    });
    // a mark that takes no touch cannot be found by a hit test: the last one drawn is the one in sight
    const el = marks.at(-1);
    if (!el) return { count: 0 };
    const box = el.getBoundingClientRect();
    const img = el.querySelector('img');
    return { count: marks.length, x: Math.round(box.x), y: Math.round(box.y), size: Math.round(box.width), loaded: !!img && img.complete && img.naturalWidth > 0 };
  });
const present = (mark) => mark.count >= 1 && mark.loaded && mark.size === 68;
const atCorner = (mark) => present(mark) && mark.x === 36 && mark.y === 8;
/** Spellings the book prints a second way; the owner chose one of each on 2026-11-23. */
const REPLACED = /Senganur|Mahanyam|Kumbhabhishekham|Kalkare|Netaji|Namabhiksha|Sridhar Ayyaval|Oushadalayam|Jagadguri/;
const waitBeat =(id) => page.waitForSelector(`[data-beat="${id}"]`, { timeout: 8000 }).then(() => true, () => false);
const button = (name, exact = false) => page.getByRole('button', { name, exact });
async function run(name, fn) {
  if (ONLY && !ONLY.includes(name)) return;
  group = name;
  console.log(`--- ${name} ---`);
  try {
    await fn();
  } catch (e) {
    expect(false, `the check itself stopped: ${e.message.split('\n').slice(0, 4).join(' / ')}`);
  }
}

await page.goto(url({ still: '1' }), { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__KIOSK__?.beats?.length > 0);
const beats = await page.evaluate(() => window.__KIOSK__.beats);
const spine = beats.filter((b) => !b.branchOf);

/* 1 ----------------------------------------------------------------------- */
await run('screens', async () => {
  for (const contrast of [null, 'high']) {
    for (const beat of beats) {
      const before = pageErrors.length;
      await open(beat.id, contrast ? { contrast } : {});
      const where = `${beat.id}${contrast ? ' (high contrast)' : ''}`;
      const seen = await page.evaluate(() => ({
        text: document.body.innerText,
        notes: [...document.querySelectorAll('[data-media-placeholder]')].map((el) => el.textContent.trim()).filter(Boolean),
      }));
      expect(pageErrors.length === before, `${where}: page error: ${pageErrors.slice(before).join(' | ')}`);
      expect(seen.notes.length === 0, `${where}: an empty picture slot shows a curator's note: "${seen.notes[0]}"`);
      expect(!/\bbook page\b|\b(the|this) book\b|book's/i.test(seen.text), `${where}: the screen mentions "the book"`);
      expect(!/back to back/i.test(seen.text), `${where}: "Back to Back"`);
      expect(!/\bundefined\b|\bNaN\b|\[object /.test(seen.text), `${where}: a raw value is printed`);
      const mark = await markNow();
      expect(atCorner(mark), `${where}: the portrait of Sri Swamiji is at the top-left corner (${JSON.stringify(mark)})`);
      expect(!REPLACED.test(seen.text), `${where}: a spelling the owner set aside is printed: ${seen.text.match(REPLACED)?.[0]}`);
    }
  }
  expect(external.length === 0, `requests left the kiosk: ${[...new Set(external)].slice(0, 3).join(', ')}`);
});

/* 2 ----------------------------------------------------------------------- */
await run('map', async () => {
  const exit = page.locator('[data-testid="map-exit"]');
  const entries = [
    ['the top bar', '3.4', () => button('Map', true).click(), /^Close the map$/],
    ['the map picture', '5.2', () => button(/Explore the map/).first().click(), /^Close the map$/],
    [
      'a centre sheet',
      '5.3',
      async () => {
        await page.locator('main ul button').first().click();
        await button('See on the map').click();
      },
      /^Close the map$/,
    ],
    ['the Visit door', '7.1', () => page.locator('main button', { hasText: 'Explore the map' }).click(), /^Close the map$/],
  ];
  for (const [from, beat, enter, label] of entries) {
    await open(beat);
    await enter();
    await page.waitForSelector('[data-map-overlay]');
    await exit.waitFor();
    const words = (await exit.innerText()).trim();
    expect(label.test(words), `from ${from}: the way back reads "${words}"`);
    await exit.click();
    await page.waitForSelector('[data-map-overlay]', { state: 'detached' });
    expect((await beatNow()) === beat, `from ${from}: leaving the map returns to ${beat}, not ${await beatNow()}`);
  }
  // The contrast plate on the map says which state it is in, and Home leaves for 1.1.
  await open('5.1');
  await button(/Explore the map/).first().click();
  const plate = page.locator('[data-testid="map-contrast"]');
  await plate.waitFor();
  expect(/standard/i.test(await plate.innerText()), `the map's contrast plate reads "${(await plate.innerText()).trim()}"`);
  await plate.click();
  expect(/high/i.test(await plate.innerText()), 'the map\'s contrast plate reads "high" once pressed');
  await plate.click();
  await page.locator('[data-testid="map-home"]').click();
  expect(await waitBeat('1.1'), 'Home on the map leads to 1.1');
});

/* 3 ----------------------------------------------------------------------- */
await run('lightbox', async () => {
  for (const beat of ['4.6', '4.7', 'flora-and-fauna', '2.1', '4.1']) {
    await open(beat);
    const enlarge = page.locator('button[aria-label="Enlarge the photograph"]:enabled').first();
    if ((await enlarge.count()) === 0) {
      expect(false, `${beat}: no photograph can be enlarged`);
      continue;
    }
    await enlarge.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const forward = dialog.getByRole('button', { name: 'Next photograph' });
    for (let i = 0; i < 12; i += 1) {
      const empty = await dialog.locator('[data-media-placeholder]').count();
      expect(empty === 0, `${beat}: photograph ${i + 1} of the viewer is an empty slot`);
      if ((await forward.count()) === 0) break;
      await forward.click();
      await page.waitForTimeout(120);
    }
  }
});

/* 4 ----------------------------------------------------------------------- */
await run('doors', async () => {
  // the way back has one place on every screen: the top bar
  const back = () => page.locator('header button[data-return]').first();
  // 1.2: each fact is a door; the first leads to Madhuvanam and back.
  await open('1.2');
  await page.locator('main ul button').nth(0).click();
  expect(await waitBeat('madhuvanam'), '1.2, first door leads to Madhuvanam');
  await back().click();
  expect(await waitBeat('1.2'), 'the way back from Madhuvanam returns to 1.2');
  // 2.5: the page is the Nama Peetam's alone; Gokulam is reached from the plan (2.3) and from 4.5.
  await open('2.5');
  expect(!/Gokulam/i.test(await page.locator('main').innerText()), '2.5 does not mention Gokulam');
  // 4.5: "See also" Gokulam, a jump across chapters.
  await open('4.5');
  await button('Gokulam', true).click();
  expect(await waitBeat('gokulam'), '4.5, "See also" leads to Gokulam');
  await back().click();
  expect(await waitBeat('4.5'), 'the way back from Gokulam returns to 4.5');
  // 3.3: the selected lamp's card leads to its place.
  await open('3.3');
  await button('Go to this place', true).click();
  await page.waitForFunction(() => document.querySelector('[data-beat]')?.getAttribute('data-beat') !== '3.3');
  await back().click();
  expect(await waitBeat('3.3'), 'the way back from a place on the timeline returns to 3.3');
  // 3.2 and 4.2: a branch page returns to its index.
  for (const [index, card] of [['3.2', 'Sri Niketan'], ['4.2', 'Anna Dhaanam']]) {
    await open(index);
    await page.locator('main button', { hasText: card }).first().click();
    await page.waitForFunction((id) => document.querySelector('[data-beat]')?.getAttribute('data-beat') !== id, index);
    const words = (await back().innerText()).trim();
    expect(/^Back( to .+)?$/.test(words), `a branch page of ${index} has the way back "${words}"`);
    // Previous and the way back stand together: the foot strip is always the walk.
    expect((await page.locator('footer button', { hasText: 'Previous' }).count()) === 1, `a branch page of ${index} keeps Previous in the foot strip`);
    await back().click();
    expect(await waitBeat(index), `the way back from a branch page returns to ${index}`);
  }
  // A jump inside a chapter, then a step along the walk: the way back is still there.
  await open('4.2');
  await page.locator('main button', { hasText: 'Health Care' }).first().click();
  expect(await waitBeat('4.6'), '4.2, the Health Care card leads to 4.6');
  await page.locator('footer button').last().click();
  expect(await waitBeat('4.7'), 'Next from 4.6 leads to 4.7');
  await back().click();
  expect(await waitBeat('4.2'), 'the way back after a jump and a step returns to 4.2');
  expect((await back().count()) === 0, 'no way back is offered once it has been used');
});

/* 5 ----------------------------------------------------------------------- */
await run('works', async () => {
  await open('4.4');
  const text = () => page.locator('main').innerText();
  expect(/Work 1 of 50/i.test(await text()), '4.4 opens on work 1 of 50');
  const next = page.locator('button[aria-label="Next work"]');
  await next.click();
  expect(/Work 2 of 50/i.test(await text()), '"Next work" moves to work 2 of 50');
  const chip = button(/Kumbhabhishekam/).first();
  await chip.click();
  expect((await chip.getAttribute('aria-pressed')) === 'true', 'the Kumbhabhishekam filter shows itself pressed');
  expect(/works completed by the end of \d{4}: Kumbhabhishekam/i.test(await text()), 'the counter sentence names the kind of work it counts');
  await chip.click();
  for (let i = 2; i < 44; i += 1) await next.click();
  expect(/Work 44 of 50/i.test(await text()), 'paging reaches work 44 of 50');
  expect((await text()).includes('5,6 March 2022'), 'work 44 shows both printed days: "5,6 March 2022"');
  expect(!/\b0\d (January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(await text()), 'no date is zero-padded');
});

/* 6 ----------------------------------------------------------------------- */
await run('gallery', async () => {
  await open('1.2');
  await page.locator('main ul button').nth(1).click();
  expect(await waitBeat('6.5'), '1.2, second door leads to the programmes (6.5)');
  const selected = (await page.locator('main li button[aria-pressed="true"]').innerText()).trim();
  expect(/Madhurageetham/i.test(selected), `6.5 opens on the programme the door named, not "${selected.split('\n')[0]}"`);
  const rows = page.locator('main li button[aria-pressed]');
  const count = await rows.count();
  for (let i = 0; i < count; i += 1) {
    await rows.nth(i).click();
    const title = (await rows.nth(i).innerText()).split('\n')[0].trim();
    await page.waitForTimeout(250);
    expect((await page.locator('main h2').first().innerText()).trim() === title, `6.5: touching "${title}" tells that programme`);
  }
});

/* 7 ----------------------------------------------------------------------- */
await run('moving', async () => {
  // The rail: one touch to any chapter's opener.
  await open('2.3');
  const rows = page.locator('nav[aria-label="Chapters"] button');
  expect((await rows.count()) === 7, 'the rail has seven chapters');
  for (const n of [5, 7, 1, 4, 6, 3, 2]) {
    await rows.nth(n - 1).click();
    expect(await waitBeat(`${n}.1`), `the rail's row ${n} leads to ${n}.1`);
  }
  // A swipe forward and back; a short drag does nothing.
  const swipe = async (fromX, toX, y = 520) => {
    await page.mouse.move(fromX, y);
    await page.mouse.down();
    await page.mouse.move((fromX + toX) / 2, y, { steps: 6 });
    await page.mouse.move(toX, y, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(700);
  };
  await open('2.1', { still: '0' });
  await swipe(1500, 1000);
  expect((await beatNow()) === '2.2', `a swipe to the left leads on to 2.2 (at ${await beatNow()})`);
  await swipe(1000, 1500);
  expect((await beatNow()) === '2.1', `a swipe to the right leads back to 2.1 (at ${await beatNow()})`);
  await swipe(1200, 1150);
  expect((await beatNow()) === '2.1', 'a 50 px drag is not a swipe');
  // A drag inside a well that scrolls by itself does not change the beat.
  await open('4.4', { still: '0' });
  await swipe(1300, 700, 620);
  expect((await beatNow()) === '4.4', 'dragging the year track does not leave 4.4');
  // The whole spine by Next, then "Begin again".
  await open(spine[0].id);
  for (const next of spine.slice(1)) {
    await page.locator('footer button').last().click();
    if (!(await waitBeat(next.id))) {
      expect(false, `Next does not reach ${next.id}`);
      break;
    }
  }
  expect((await beatNow()) === spine.at(-1).id, `Next walks the whole spine to ${spine.at(-1).id}`);
  await button('Begin again').click();
  expect(await waitBeat(spine[0].id), '"Begin again" returns to the first beat');
});

/* 8 ----------------------------------------------------------------------- */
await run('idle', async () => {
  const attract = () => page.getByRole('button', { name: 'Touch to explore' });
  // An ordinary screen: the prompt in the centre, then the reset to the attract loop.
  await page.goto(url({ beat: '2.2', idle: '2,5' }), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-beat="2.2"]');
  await page.waitForSelector('[data-idle-prompt="centre"]', { timeout: 5000 }).then(
    () => expect(true, ''),
    () => expect(false, '2.2: no idle prompt after the first threshold'),
  );
  await page.locator('[data-idle-prompt="centre"]').click();
  await page.waitForSelector('[data-idle-prompt]', { state: 'detached', timeout: 3000 }).catch(() => {});
  expect((await page.locator('[data-idle-prompt]').count()) === 0 && (await beatNow()) === '2.2', 'touching the prompt dismisses it and keeps the screen');
  await attract().waitFor({ timeout: 9000 }).then(
    () => expect(true, ''),
    () => expect(false, '2.2: no reset to the attract loop after the second threshold'),
  );
  // A screen with a code: the prompt docks, so it never covers a code being scanned.
  await page.goto(url({ beat: '7.5', idle: '2,5' }), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-beat="7.5"]');
  await page.waitForSelector('[data-idle-prompt]', { timeout: 5000 });
  expect((await page.locator('[data-idle-prompt="dock"]').count()) === 1, '7.5: the idle prompt is docked while a code is on screen');
  // The closing beat: nothing to continue to, so it resets at the first threshold without a prompt.
  await page.goto(url({ beat: '7.6', idle: '2,30' }), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-beat="7.6"]');
  await attract().waitFor({ timeout: 6000 }).then(
    () => expect(true, ''),
    () => expect(false, '7.6: the closing beat does not reset at the first threshold'),
  );
  // The first touch on the attract loop starts the journey at its first beat.
  await attract().click();
  expect(await waitBeat(spine[0].id), 'a touch on the attract loop starts the journey');
});

/* 9 ----------------------------------------------------------------------- */
await run('wording', async () => {
  const text = async (beat) => {
    await open(beat);
    return page.locator('main').innerText();
  };
  const welfare = await text('4.5');
  expect(/about/i.test(welfare) && /\b80\b/.test(welfare) && !/\b82\b/.test(welfare), '4.5: Gokulam is "about 80 cows and calves", never 82');
  expect(/Goshalas \(cow shelters\)/.test(welfare), '4.5: "Goshalas" is explained where it first stands');
  expect(/about/i.test(await text('gokulam')), 'Gokulam: the figure keeps its "about"');
  const schools = await text('4.3');
  expect(/nearly/.test(schools), '4.3: Madhurapuri has "nearly" 28 students, as printed');
  expect(/\b7\s+schools/i.test(schools), '4.3: the count says what it counts ("7 schools")');
  await page.locator('main ol button').nth(1).click();
  const sheet = await page.getByRole('dialog').innerText();
  expect(/Sri Periya Vachan Pillai Thirumaligai, Thirunangur/.test(sheet) && !/Heading continues/.test(sheet), 'the Thirunangur sheet names its building without an editor\'s note');
  expect((await text('7.3')).includes('4/11, Nethaji Nagar Main Road, Jafferkhanpet, Chennai 600 083'), '7.3: the shop\'s signboard address is shown');
  expect(/80G exempted: .*FCRA approved: /s.test(await text('7.4')), '7.4: the two registrations are explained');
  const fiji = await text('5.4');
  expect(/Fiji/.test(fiji), '5.4 lists Fiji');
  await page.locator('main ul button', { hasText: 'Fiji' }).click();
  expect(!/Winston Hills/.test(await page.getByRole('dialog').innerText()), 'the Fiji sheet shows no address');
  const tn = await text('5.3');
  expect((tn.match(/Senganoor/g) ?? []).length === 1, '5.3: one centre in Senganoor (the owner decided on 2026-11-23)');
  expect(/Global Organisation for Divinity/i.test(await text('4.7')), '4.7: "GOD" is said in full');
  expect(/Namadwaar centres/i.test(await text('5.1')), '5.1: the figure says "Namadwaar centres"');
});

/* 10 ---------------------------------------------------------------------- */
await run('portrait', async () => {
  // the attract loop (its block drifts a few pixels against burn-in)
  await page.goto(url({ still: '1' }), { waitUntil: 'networkidle' });
  let mark = await markNow();
  expect(present(mark) && Math.abs(mark.x - 36) <= 12 && Math.abs(mark.y - 8) <= 12, `the attract loop carries the portrait (${JSON.stringify(mark)})`);
  // the photograph viewer covers the top bar and carries its own
  await open('1.1');
  await page.getByRole('button', { name: /enlarge/i }).first().click();
  await page.getByRole('dialog').waitFor();
  await page.waitForTimeout(600);
  mark = await markNow();
  expect(atCorner(mark) && (await page.locator('[role="dialog"] [data-swamiji-mark]').count()) === 1, `the photograph viewer carries the portrait (${JSON.stringify(mark)})`);
  // a detail sheet leaves the top bar in sight
  await open('5.3');
  await page.locator('main ul button').first().click();
  await page.getByRole('dialog').waitFor();
  expect(atCorner(await markNow()), 'a detail sheet leaves the portrait in sight');
  const sheet = await page.getByRole('dialog').innerText();
  expect(/NAMADWAAR/i.test(sheet) && /is a centre for Nama Kirtan/.test(sheet), "a centre's sheet says the place is a Namadwaar");
  // the map: the portrait heads the panel
  await open('5.1');
  await button('Map', true).click();
  await page.waitForSelector('[data-testid="map-scene"][data-ready="true"]', { timeout: 30000 });
  const onMap = await page.locator('[data-testid="map-panel"] [data-swamiji-mark]').boundingBox();
  expect(!!onMap && onMap.x < 120 && onMap.y < 200 && Math.round(onMap.width) === 68, `the map carries the portrait at the head of its panel (${JSON.stringify(onMap)})`);
  await page.locator('[data-chip="India"]').click();
  await page.waitForTimeout(3000);
  expect((await page.locator('[data-testid="map-count"]').innerText()) === '44 centres', 'the map panel says "44 centres" under India');
  const panel = await page.locator('[data-testid="map-panel"]').innerText();
  expect(/centres in each state/i.test(panel), 'the state chips say what they count');
  // the passcode screen, before the kiosk is unlocked
  const locked = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const gate = await locked.newPage();
  await gate.goto(url({ still: '1' }), { waitUntil: 'networkidle' });
  const box = await gate.locator('[data-swamiji-mark]').boundingBox();
  expect(!!box && Math.round(box.x) === 36 && Math.round(box.y) === 8 && Math.round(box.width) === 68, `the passcode screen carries the portrait (${JSON.stringify(box)})`);
  await locked.close();
});

/* 11 ---------------------------------------------------------------------- */
await run('counts', async () => {
  // A branch page is counted among the pages Next walks: 1 of N, 2 of N ... with no number passed over.
  // Its way back names every card of the index, which may be more.
  for (const index of ['2.3', '3.2', '4.2']) {
    const walk = beats.filter((b) => b.branchOf === index);
    for (const [n, branch] of walk.entries()) {
      await open(branch.id);
      const text = (await page.locator('main footer').innerText()).replace(/\s+/g, ' ');
      const of = text.match(/(\d+) of (\d+)/i);
      expect(!!of && Number(of[1]) === n + 1 && Number(of[2]) === walk.length, `${branch.id}: the counter runs ${n + 1} of ${walk.length} ("${text}")`);
      expect(/Previous/.test(text), `${branch.id}: the foot strip keeps Previous, which walks back to the index ("${text}")`);
    }
  }
  await open('3.2');
  expect((await page.locator('main button svg.lucide-chevron-right').count()) >= 10, '3.2: every card that opens carries a chevron');
  await open('5.1');
  expect(/\b56\b/.test(await page.locator('main').innerText()), '5.1 counts 56 centres');
});

await browser.close();

console.log(`\n--- results ---\n${checks} checks`);
if (problems.length) {
  console.log(`FAIL: ${problems.length}`);
  for (const p of problems) console.log(`  ${p}`);
  process.exit(1);
}
console.log('PASS');
