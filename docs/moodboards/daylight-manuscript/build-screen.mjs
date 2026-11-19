/**
 * Writes screen.html: the Bhagavata Bhavanam page of the Madhurapuri Ashram chapter,
 * at 1920x1080, with the copy read straight from content/ so nothing is retyped.
 *
 *   node docs/moodboards/daylight-manuscript/build-screen.mjs
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { corners, dayArc, esc, head, icon, sprite, use } from './motifs.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const yaml = (p) => parse(readFileSync(join(root, p), 'utf8'));

const chapters = yaml('content/en/chapters.yaml');
const dir = 'content/en/features/madhurapuri-ashram';
const places = readdirSync(join(root, dir))
  .map((file) => yaml(`${dir}/${file}`))
  .sort((a, b) => a.order - b.order);
const place = places.find((p) => p.id === 'bhagavata-bhavanam');
const chapter = chapters.find((c) => c.id === place.chapter);
const index = places.indexOf(place);
const prev = places[index - 1];
const next = places[index + 1];

const hour = (text) => {
  const m = text.match(/(\d+)\s*(am|pm)/g).map((t) => {
    const [, n, half] = t.match(/(\d+)\s*(am|pm)/);
    return (+n % 12) + (half === 'pm' ? 12 : 0);
  });
  return { from: m[0], to: m[1] };
};
const [kirtan, ekadasi, festivalDays] = place.timings;
const deities = place.facts.find((x) => x.label === 'Presiding deities');
const centre = place.facts.find((x) => x.label === 'At the centre of the hall');
const routine = place.facts.find((x) => x.label === 'Daily routine');
const began = place.events[0];
const date = new Date(began.date);
const dayMonth = `${date.getUTCDate()} ${date.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })}`;
const sourcePage = place.pages[0];

const arc = dayArc({
  width: 372,
  outer: { ...hour(kirtan.hours), label: `${kirtan.label}: ${kirtan.hours}` },
  inner: hour(ekadasi.hours),
  centreLines: [
    {
      text: kirtan.hours.split(',')[0],
      dy: -56,
      attrs: 'font-family="var(--font-display)" font-weight="700" font-size="31" fill="var(--color-ink)"',
    },
  ],
});

const css = `
html, body { width: 1920px; height: 1080px; overflow: hidden; }
body { display: grid; grid-template-columns: 320px 1fr; grid-template-rows: var(--topbar-height) minmax(0, 1fr) var(--nav-height); }

/* Chapter rail */
.rail { grid-row: 1 / -1; position: relative; display: flex; flex-direction: column; z-index: 3; box-shadow: 1px 0 0 var(--color-line-strong); }
.rail .edge { position: absolute; top: 0; bottom: 0; right: -20px; }
.rail header { display: flex; align-items: center; gap: 14px; height: var(--topbar-height); padding: 0 24px 0 28px; }
.rail header svg { width: 46px; height: 46px; flex: none; }
.rail header .book { font-family: var(--font-accent); font-style: italic; font-weight: 600; font-size: 31px; line-height: 1; color: var(--color-ink); }
.rail ol { flex: 1; display: grid; grid-auto-rows: 1fr; padding: 6px 0 2px; border-top: 3px double var(--color-ornament); }
.rail li { position: relative; display: grid; grid-template-columns: 50px 1fr; align-items: center; gap: 8px; padding: 0 22px 0 28px; }
.rail li + li::before { content: ''; position: absolute; left: 28px; right: 22px; top: 0; border-top: 1px solid var(--color-line-strong); opacity: .55; }
.rail li .n { font-family: var(--font-display); font-weight: 600; font-size: 46px; line-height: 1; color: var(--color-accent-ink); font-variant-numeric: lining-nums; }
.rail li .t { font-family: var(--font-display); font-weight: 700; font-size: 28px; line-height: 1.05; color: var(--color-ink); }
/* The open chapter is a ribbon bookmark laid across the rail and out over the page */
.rail li.is-open { z-index: 2; }
.rail li.is-open::before, .rail li.is-open + li::before { display: none; }
.rail li.is-open::after { content: ''; position: absolute; z-index: -1; left: 0; top: 7px; bottom: 7px; width: 372px; background: var(--color-accent-strong);
  clip-path: polygon(0 0, 100% 0, calc(100% - 22px) 50%, 100% 100%, 0 100%); }
.rail li.is-open .ribbon-line { position: absolute; z-index: -1; left: 0; top: 13px; bottom: 13px; width: 352px; border-top: 1px solid color-mix(in srgb, var(--color-accent) 85%, var(--color-on-accent)); border-bottom: 1px solid color-mix(in srgb, var(--color-accent) 85%, var(--color-on-accent)); }
.rail li.is-open .n, .rail li.is-open .t { color: var(--color-on-accent); }
.rail footer { display: flex; gap: 14px; padding: 16px 24px 20px 28px; border-top: 3px double var(--color-ornament); height: var(--nav-height); align-items: center; }
.rail footer .btn { flex: 1; padding: 0 12px; }
.rail footer .btn--round { flex: none; }

/* Top bar */
.topbar { display: flex; align-items: center; gap: 22px; padding: 0 var(--space-edge) 0 72px; border-bottom: 1px solid var(--color-line-strong); position: relative; }
.topbar::after { content: ''; position: absolute; left: 0; right: 0; bottom: 3px; border-bottom: 1px solid var(--color-ornament); }
.topbar .crumb { display: flex; align-items: baseline; gap: 18px; flex: 1; min-width: 0; }
.topbar .crumb .standfirst { font-family: var(--font-accent); font-style: italic; font-weight: 500; font-size: 27px; color: var(--color-ink-muted); white-space: nowrap; }
.topbar .btn { min-height: 64px; }

/* Page */
main { display: grid; grid-template-columns: 748px 708px; justify-content: space-between; align-content: stretch; padding: 24px var(--space-edge) 22px 72px; position: relative; }
.col { display: flex; flex-direction: column; min-width: 0; }
.titleblock { position: relative; }
.titleblock h1 { margin: 6px 0 0 -5px; color: var(--color-ink); }
.titleblock .subtitle { font-size: 38px; line-height: 1.2; color: var(--color-accent-ink); margin-top: 8px; }
.titleblock .seal { position: absolute; right: 6px; top: 34px; transform: rotate(7deg); }
.titleblock .divider { width: 500px; height: 51px; margin: 2px 0 4px -4px; }
.standfirst { font-size: 25px; line-height: 1.48; color: var(--color-ink); }
.deities { display: grid; grid-template-columns: 1.7fr 1fr; gap: 0 36px; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--color-line-strong); clear: both; }
.deities dd { font-family: var(--font-accent); font-style: italic; font-weight: 600; font-size: 27px; line-height: 1.14; color: var(--color-ink); margin-top: 4px; }

.festival-panel { flex: 1; display: flex; flex-direction: column; justify-content: center; margin-top: 20px; padding: 20px 40px 16px; }
.festivals li { min-height: 54px; }
.festival-panel .heading-row { justify-content: space-between; margin-bottom: 10px; }
.festival-panel .count { display: flex; align-items: baseline; gap: 10px; color: var(--color-ink-muted); }
.festivals { grid-template-columns: repeat(3, 1fr); }

.schedule { flex: 1; align-content: center; margin-top: 22px; padding: 18px 36px 14px 26px; display: grid; grid-template-columns: 372px 1fr; gap: 6px 22px; align-items: center; }
.schedule .routine { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 14px; padding-left: 14px; }
.schedule .routine span:last-child { font-size: 20px; color: var(--color-ink); }
.schedule .key { display: grid; gap: 0; align-content: center; }
.schedule .key > div { display: grid; grid-template-columns: 18px 1fr; gap: 2px 12px; padding: 10px 0; border-top: 1px solid var(--color-line); align-items: start; }
.schedule .key > div:first-child { border-top: 0; padding-top: 0; }
.schedule .key .sw { width: 18px; height: 18px; margin-top: 5px; border-radius: 50%; }
.schedule .key dt { font-weight: 650; font-size: 18px; line-height: 1.25; color: var(--color-ink); }
.schedule .key dd { grid-column: 2; font-size: 18px; line-height: 1.3; color: var(--color-ink-muted); }

/* Pager */
.pager { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 32px; padding: 0 var(--space-edge) 0 72px; position: relative; border-top: 1px solid var(--color-line-strong); }
.pager::before { content: ''; position: absolute; left: 0; right: 0; top: 3px; border-top: 1px solid var(--color-ornament); }
.pager .btn { width: 340px; justify-self: start; justify-content: space-between; text-align: left; padding: 0 26px; }
.pager .btn--primary { justify-self: end; }
.pager .btn .two { display: grid; gap: 1px; }
.pager .btn .two small { font-size: 18px; font-weight: 500; letter-spacing: .12em; text-transform: uppercase; opacity: .92; }
.pager .where { display: grid; justify-items: center; gap: 6px; }
.pager .pips { display: flex; align-items: center; gap: 10px; }
.pager .pips i { width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--color-ornament); }
.pager .pips i.on { width: 44px; height: 14px; border-radius: 7px; background: var(--color-highlight); box-shadow: none; }
.pager .where p { font-size: 19px; color: var(--color-ink-muted); }
.watermark { position: absolute; right: -130px; top: -150px; width: 560px; height: 560px; opacity: .2; pointer-events: none; }
`;

const html = `${head('Daylight Manuscript: sample screen', `<style>${css}</style>`)}
<body class="paper">
${sprite()}

<nav class="rail palm-leaf" aria-label="Chapters">
  <div class="temple-border-v edge"></div>
  <header>
    ${use('k-mark')}
    <span class="book">In the Path of Love</span>
  </header>
  <ol>
    ${chapters
      .map(
        (c) => `<li class="${c.id === chapter.id ? 'is-open' : ''}">${c.id === chapter.id ? '<span class="ribbon-line"></span>' : ''}<span class="n">${c.order}</span><span class="t">${esc(c.title)}</span></li>`,
      )
      .join('\n    ')}
  </ol>
  <footer>
    <button class="btn btn--secondary">${icon('i-home')}Home</button>
    <button class="btn btn--quiet btn--round" aria-label="High contrast">${icon('i-contrast')}</button>
  </footer>
</nav>

<header class="topbar">
  <div class="crumb">
    <span class="label">Chapter ${chapter.order}</span>
    <span class="title">${esc(chapter.title)}</span>
    <span class="standfirst">${esc(chapter.standfirst)}</span>
  </div>
  <button class="btn btn--quiet">${icon('i-pin')}Centres on the map</button>
</header>

<main>
  <div class="col">
    <div class="titleblock">
      <div class="heading-row">
        ${use('k-mark', 'class="heading-mark"')}
        <p class="label">${esc(place.place.locality)} &middot; ${esc(place.place.state)}</p>
      </div>
      <h1 class="display-xl">${esc(place.title).replace(' ', '<br>')}</h1>
      <p class="accent-italic subtitle">${esc(place.subtitle)}</p>
      <div class="seal" role="img" aria-label="${esc(began.title)}, ${dayMonth} ${date.getUTCFullYear()}">
        <span class="small">Every day<br>since</span>
        <span class="year">${date.getUTCFullYear()}</span>
        <span class="day">${dayMonth}</span>
      </div>
      ${use('k-divider', 'class="divider"')}
    </div>
    <p class="standfirst"><span class="initial" aria-hidden="true"><span>${place.standfirst[0]}</span></span>${esc(place.standfirst.slice(1))}</p>
    <dl class="deities">
      <div><dt class="label">${esc(deities.label)}</dt><dd>${esc(deities.value)}</dd></div>
      <div><dt class="label">${esc(centre.label)}</dt><dd>${esc(centre.value)}</dd></div>
    </dl>
    <section class="panel panel--framed festival-panel">
      ${corners()}
      <div class="heading-row">
        <h2 class="label">Ashram festivals</h2>
      </div>
      <ul class="festivals">
        ${place.festivals.map((x) => `<li>${use('k-single')}<span>${esc(x.name)}${x.detail ? `<em>${esc(x.detail)}</em>` : ''}</span></li>`).join('\n        ')}
      </ul>
    </section>
  </div>

  <div class="col">
    <figure class="plate">
      <img src="samples/bhagavata-bhavanam-hall.jpg" alt="The satsang hall, Bhagavata Bhavanam" width="732" height="486">
      <figcaption><span>${esc(place.title)}, ${esc(place.subtitle.replace(/^The /, 'the '))}</span><span class="src">In the Path of Love, p. ${sourcePage}</span></figcaption>
    </figure>
    <section class="panel panel--framed schedule">
      ${corners()}
      <p class="routine"><span class="label">${esc(routine.label)}</span><span>${esc(routine.value)}</span></p>
      ${arc}
      <dl class="key">
        <div><span class="sw" style="background:var(--color-accent);box-shadow:0 0 0 1.5px var(--color-accent-strong)"></span><dt>${esc(kirtan.label)}</dt><dd>${esc(kirtan.hours)}</dd></div>
        <div><span class="sw" style="background:var(--color-highlight)"></span><dt>${esc(ekadasi.label)}</dt><dd>${esc(ekadasi.hours)}</dd></div>
        <div><span class="sw" style="box-shadow:inset 0 0 0 2px var(--color-highlight)"></span><dt>${esc(festivalDays.label)}</dt><dd>${esc(festivalDays.hours)}</dd></div>
      </dl>
    </section>
  </div>
</main>

<footer class="pager">
  <button class="btn btn--secondary">${icon('i-prev')}<span class="two" style="text-align:right"><small>Previous</small>${esc(prev.title)}</span></button>
  <div class="where">
    <div class="pips">${places.map((p) => `<i class="${p === place ? 'on' : ''}"></i>`).join('')}</div>
    <p>${index + 1} of ${places.length} in ${esc(chapter.title)}</p>
  </div>
  <button class="btn btn--primary"><span class="two"><small>Next</small>${esc(next.title)}</span>${icon('i-next')}</button>
</footer>
</body>
</html>
`;

writeFileSync(join(here, 'screen.html'), html);
console.log('screen.html');
