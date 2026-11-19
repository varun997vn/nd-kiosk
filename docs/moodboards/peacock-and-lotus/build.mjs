/**
 * Peacock and Lotus: builds index.html, screen.html and map.html.
 *
 *   node docs/moodboards/peacock-and-lotus/build.mjs
 *
 * Copy comes from content/ (never retyped here), colour figures from tokens.css,
 * and the map from public/geo through map.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { measure, parseTokens, ratio } from './contrast.mjs';
import { buildMap } from './map.mjs';
import { SPRITE, corner, eyeMark, fan, fanMarkup, garland, icon, lotus, marigold, rosette, silk } from './motifs.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const yaml = (p) => YAML.parse(readFileSync(join(root, 'content', p), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const chapters = yaml('en/chapters.yaml');
const place = yaml('en/features/madhurapuri-ashram/bhagavata-bhavanam.yaml');
const ashram = yaml('en/features/madhurapuri-ashram/madhurapuri-ashram.yaml');
const madhuvanam = yaml('en/features/madhurapuri-ashram/madhuvanam.yaml');
const temple = yaml('en/features/institutions/sri-kalyanasrinivasa-perumal-temple.yaml');
const mahamantra = yaml('en/features/the-master-and-the-name/mahamantra-and-nama-kirtan.yaml');
const chapter = chapters.find((c) => c.id === place.chapter);
const namadwaars = chapters.find((c) => c.id === 'namadwaars');
const placesInChapter = 8; // files in content/en/features/madhurapuri-ashram

const { normal, high } = parseTokens();
const rowsNormal = measure(normal);
const rowsHigh = measure(high);

const head = (title, extra = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=1920">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="board.css">
<style>${extra}</style>
</head>`;

const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return { day: `${d} ${months[m - 1]}`, year: String(y) };
};
const began = longDate(place.events[0].date);

/* ------------------------------------------------------------------ */
/* Shared fragments                                                    */
/* ------------------------------------------------------------------ */

function dayRibbon() {
  const [kirtan, ekadasi, festival] = place.timings;
  return `<div class="day">
  <div class="day__axis"><span style="left:0">6 am</span><span style="left:25%">9 am</span><span style="left:50%">12 noon</span><span style="left:75%">3 pm</span><span style="left:100%">6 pm</span></div>
  <div class="day__name">${esc(kirtan.label)}</div>
  <div class="day__track"><div class="day__bar day__bar--a" style="left:0;right:0">${esc(kirtan.hours)}</div></div>
  <div class="day__name">${esc(ekadasi.label)}</div>
  <div class="day__track"><div class="day__bar day__bar--b" style="left:16.667%;width:16.667%"></div><div class="day__after" style="left:calc(33.333% + 12px)">${esc(ekadasi.hours)}</div></div>
  <div class="day__name">${esc(festival.label)}</div>
  <div class="day__track"><div class="day__open">${esc(festival.hours)}</div></div>
</div>`;
}

function festivalStrands() {
  const cols = [0, 1, 2].map((c) => place.festivals.slice(c * 3, c * 3 + 3));
  return `<div class="strands">${cols
    .map(
      (col, c) => `<ul class="strand">${col
        .map(
          (f, i) => `<li>${(c + i) % 2 === 0 ? marigold(40) : `<svg width="40" height="40" viewBox="-20 -20 40 40" aria-hidden="true"><use href="#bud" transform="scale(1.5)"/></svg>`}<span>${esc(f.name)}${f.detail ? `<small>${esc(f.detail)}</small>` : ''}</span></li>`,
        )
        .join('')}</ul>`,
    )
    .join('')}</div>`;
}

const statBlock = () => `<div class="stat">
  <p class="stat__lead">Every day since</p>
  <p class="stat__day">${began.day}</p>
  <p class="stat__num">${began.year}</p>
  <p class="stat__tail">${esc(place.events[0].title)}</p>
</div>`;

/* ------------------------------------------------------------------ */
/* screen.html                                                         */
/* ------------------------------------------------------------------ */

const screenCss = `
body { width: 1920px; height: 1080px; overflow: hidden; position: relative; }
.rail { position: absolute; inset: 0 auto 0 0; width: 316px; padding: 40px 0 0; }
.rail__brand { padding: 0 28px; display: flex; align-items: center; gap: 14px; height: 124px; }
.rail__brand p { font: 400 31px/1.08 var(--font-display); }
.rail__brand span { display: block; color: var(--color-accent-ink); }
.rail__list { margin-top: 28px; }
.rail__tools { position: absolute; left: 24px; right: 24px; bottom: 48px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.selvedge { position: absolute; left: 316px; top: 0; }
main { position: absolute; inset: 0 0 0 336px; padding: 44px 48px 48px 56px; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: 572px 284px 84px; row-gap: 24px; }
.hero { display: grid; grid-template-columns: 640px minmax(0, 1fr); grid-template-rows: 100%; column-gap: 56px; min-height: 0; }
.hero__text { position: relative; }
.hero__fan { position: absolute; right: -46px; top: -36px; }
.hero h1 { margin-top: 16px; font-size: 90px; }
.hero__sub { display: flex; align-items: center; gap: 22px; margin-top: 12px; white-space: nowrap; }
.hero__sub .title { color: var(--color-accent-ink); }
.hero__rule { margin: 16px 0 14px -4px; }
.hero__body { margin-top: 12px; color: var(--color-ink-muted); }
.door { position: relative; background: var(--color-accent-strong); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-3); }
.door__corner { position: absolute; top: 0; }
.door__photo { position: absolute; left: 18px; right: 18px; top: 18px; height: calc(100% - 104px); width: calc(100% - 36px); object-fit: cover; object-position: 50% 42%; border-radius: 374px 374px 10px 10px / 190px 190px 10px 10px; background: var(--color-on-accent); }
.door__cap { position: absolute; left: 26px; right: 18px; bottom: 0; height: 86px; display: flex; align-items: center; justify-content: space-between; color: var(--color-on-accent); }
.door__cap strong { display: block; font-size: 23px; font-weight: 750; line-height: 1.15; }
.door__cap span { font-size: var(--text-label); font-weight: 650; }
.door__zoom { display: flex; align-items: center; gap: 14px; height: 64px; padding: 0 8px 0 26px; border-radius: var(--radius-xl); background: var(--color-on-accent); color: var(--color-accent-strong); font-size: 21px; font-weight: 700; }
.door__zoom i { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--color-accent-strong); color: var(--color-on-accent); }
.info { display: grid; grid-template-columns: 544px minmax(0, 1fr) 228px; column-gap: 24px; }
.info .panel { padding: 20px 26px 0; }
.info__head { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 14px; height: 46px; }
.info__head h2 { font: 400 28px/1.1 var(--font-display); color: var(--color-ink); white-space: nowrap; }
.info__head p { font-size: var(--text-label); font-weight: 600; color: var(--color-ink-muted); text-align: right; line-height: 1.2; }
.day { --day-label: 186px; }
.strands { margin-top: 22px; }
.strand { --strand-row: 58px; }
.stat { padding: 22px 24px 0; }
.stat__day { font-size: 27px; font-weight: 800; line-height: 1.1; margin-top: 10px; }
.stat__num { margin-top: 6px; font-size: 78px; }
.stat__tail { margin-top: 12px; font-size: 21px; }
.nav { display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.nav .btn { min-height: 76px; }
.nav__right { display: flex; gap: 20px; align-items: center; }
.nav__where { display: flex; align-items: center; gap: 18px; font-size: 21px; font-weight: 650; color: var(--color-ink-muted); }
.nav__dots { display: flex; align-items: center; gap: 9px; }
.nav__dots i { width: 12px; height: 12px; border-radius: 50%; background: var(--color-line-strong); }
`;

const screenHtml = `${head('Peacock and Lotus: sample screen', screenCss)}
<body class="tex">
${SPRITE}
<nav class="rail" aria-label="Chapters">
  <div class="rail__brand">${rosette(58)}<p>In the Path <span>of Love</span></p></div>
  <ol class="rail__list">
    ${chapters
      .map(
        (c) =>
          `<li class="rail__item${c.id === chapter.id ? ' is-active' : ''}"><span class="rail__num">${c.order}</span><span>${esc(c.title)}</span></li>`,
      )
      .join('\n    ')}
  </ol>
  <div class="rail__tools">
    <div class="rail__tool">${icon('home', 30)}Home</div>
    <div class="rail__tool">${icon('globe', 30)}Map</div>
    <div class="rail__tool">${icon('contrast', 30)}Contrast</div>
  </div>
</nav>
<div class="selvedge">${silk(1080, { thick: 20, vertical: true })}</div>

<main>
  <section class="hero">
    <div class="hero__text">
      <div class="hero__fan">${fan({ width: 196, n: 5, spread: 112, radius: 190, eye: 0.78, lotusScale: 0.62 })}</div>
      <p class="crumb label">${eyeMark(38)}Chapter ${chapter.order} &middot; ${esc(chapter.title)}</p>
      <h1 class="display-xl">${esc(place.title).replace(' ', '<br>')}</h1>
      <div class="hero__sub"><p class="title">${esc(place.subtitle)}</p><span class="chip">${icon('pin', 24)}${esc(place.place.locality)}, ${esc(place.place.state)}</span></div>
      <div class="hero__rule">${garland(420, { height: 40 })}</div>
      <p class="body-lg">${esc(place.standfirst)}</p>
      <p class="body hero__body">${esc(place.body[0])}</p>
    </div>
    <figure class="door">
      <div class="door__corner" style="left:0">${corner(132, 0)}</div>
      <div class="door__corner" style="right:0">${corner(132, 90)}</div>
      <img class="door__photo" src="samples/p012-x145.jpg" alt="The satsang hall, looking towards the mantap">
      <figcaption class="door__cap">
        <div><strong>${esc(place.title)}</strong><span>${esc(place.subtitle)} &middot; Book, page ${place.pages[0]}</span></div>
        <div class="door__zoom">Enlarge<i>${icon('expand', 26)}</i></div>
      </figcaption>
    </figure>
  </section>

  <section class="info">
    <div class="panel">
      <div class="info__head"><h2>Daily routine</h2><p>${esc(place.facts[2].value)}</p></div>
      ${dayRibbon()}
    </div>
    <div class="panel">
      <div class="info__head"><h2>Ashram festivals</h2><p>Through the year</p></div>
      ${festivalStrands()}
    </div>
    ${statBlock()}
  </section>

  <section class="nav">
    <div class="btn btn--secondary">${icon('back', 30)}${esc(ashram.title)}</div>
    <div class="nav__where"><span class="nav__dots">${Array.from({ length: placesInChapter }, (_, i) => (i === place.order - 1 ? rosette(34) : '<i></i>')).join('')}</span><span style="white-space:nowrap">Place ${place.order} of ${placesInChapter}</span></div>
    <div class="nav__right">
      <div class="btn btn--quiet">${icon('pin', 30)}See it on the map</div>
      <div class="btn btn--primary">Next: ${esc(madhuvanam.title)}<span class="btn__go">${icon('next', 30)}</span></div>
    </div>
  </section>
</main>
</body>
</html>
`;
writeFileSync(join(here, 'screen.html'), screenHtml);

/* ------------------------------------------------------------------ */
/* map.html                                                            */
/* ------------------------------------------------------------------ */

const map = buildMap({ selectedId: 'chitradurga' });
const west = map.outOfView.filter((c) => c.coords[0] < 0);
const east = map.outOfView.filter((c) => c.coords[0] > 0);
const countriesOf = (list) => [...new Set(list.map((c) => c.country))].join(', ');
const mapCss = `
body { width: 1920px; height: 1080px; overflow: hidden; position: relative; background: var(--map-space); }
.map { position: absolute; inset: 0; }
.map text { font-family: var(--font-body); paint-order: stroke; stroke: var(--map-label-halo); stroke-linejoin: round; fill: var(--map-label); }
.m-country text { font-size: 20px; font-weight: 650; letter-spacing: .1em; text-transform: uppercase; stroke-width: 5px; }
.m-sea text { font: 400 25px var(--font-display); fill: var(--color-ink-muted); stroke-width: 0; opacity: .8; }
.map .m-india { font: 400 46px var(--font-display); stroke-width: 7px; letter-spacing: .02em; }
.map .m-region { font-size: 22px; font-weight: 750; stroke-width: 6px; }
.map .m-count { font-size: 25px; font-weight: 800; fill: var(--color-on-accent); stroke: none; }
.top { position: absolute; left: 48px; top: 44px; width: 548px; padding: 30px 34px 0; background: var(--color-surface-sunk); border-radius: var(--radius-lg); box-shadow: var(--shadow-3); overflow: hidden; }
.top__band { margin: 28px -34px 0; }
.top h1 { margin-top: 14px; }
.top .body-lg { margin-top: 14px; }
.counts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 24px; }
.count { padding: 14px 20px 14px; border-radius: var(--radius-md); background: var(--color-surface-raised); box-shadow: inset 0 0 0 2px var(--color-line); }
.count b { display: block; font: 400 46px/1 var(--font-display); color: var(--color-accent-ink); }
.count span { display: block; margin-top: 6px; font-size: var(--text-label); font-weight: 600; color: var(--color-ink-muted); line-height: 1.15; }
.count--hot { background: var(--color-accent-strong); box-shadow: none; }
.count--hot b, .count--hot span { color: var(--color-on-accent); }
.dock { position: absolute; left: 48px; bottom: 48px; display: flex; gap: 16px; align-items: center; }
.seg { display: flex; padding: 6px; border-radius: var(--radius-xl); background: var(--color-surface-sunk); box-shadow: inset 0 0 0 2px var(--color-line-strong); }
.seg div { display: flex; align-items: center; justify-content: center; min-width: 118px; height: 64px; padding: 0 26px; border-radius: var(--radius-xl); font-size: 23px; font-weight: 700; color: var(--color-ink); }
.seg .is-on { background: var(--color-accent-strong); color: var(--color-on-accent); }
.zoom { display: grid; gap: 12px; position: absolute; left: 48px; bottom: 156px; }
.edge { position: absolute; display: flex; align-items: center; gap: 14px; min-height: 68px; padding: 0 24px 0 16px; border-radius: var(--radius-xl); background: var(--color-surface-sunk); box-shadow: inset 0 0 0 3px var(--map-arc); font-size: 21px; font-weight: 700; color: var(--color-ink); line-height: 1.1; }
.edge small { display: block; font-size: 18px; font-weight: 550; color: var(--color-ink-muted); }
.edge i { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--map-arc); color: var(--color-on-accent); flex: none; }
.legend { position: absolute; left: 330px; bottom: 48px; height: 76px; display: flex; gap: 26px; align-items: center; font-size: var(--text-label); font-weight: 600; color: var(--color-ink-muted); }
.legend span { display: flex; align-items: center; gap: 10px; }
.sheet { position: absolute; right: 48px; top: 44px; width: 468px; background: var(--color-surface-raised); border-radius: var(--radius-lg); box-shadow: var(--shadow-3); overflow: hidden; }
.sheet__top { position: relative; background: var(--color-highlight); color: var(--color-on-accent); padding: 26px 104px 26px 30px; }
.sheet__top .label { font-size: 20px; }
.sheet__top h2 { margin-top: 8px; font: 400 50px/1 var(--font-display); }
.sheet__close { position: absolute; right: 20px; top: 20px; display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; background: var(--color-on-accent); color: var(--color-ink); }
.sheet__body { padding: 24px 30px 30px; }
.sheet dl { margin: 0; display: grid; row-gap: 18px; }
.sheet dt { font-size: var(--text-label); font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--color-accent-ink); }
.sheet dd { margin: 5px 0 0; font-size: 23px; line-height: 1.34; color: var(--color-ink); }
.sheet__note { display: flex; gap: 12px; align-items: center; margin-top: 20px; padding-top: 18px; border-top: 2px solid var(--color-line); font-size: var(--text-label); color: var(--color-ink-muted); line-height: 1.25; }
.sheet .btn { width: 100%; justify-content: space-between; margin-top: 22px; padding-left: 30px; }
.link { position: absolute; }
`;
const sel = map.selectedXY;
const mapHtml = `${head('Peacock and Lotus: map sample', mapCss)}
<body>
${SPRITE}
${map.svg}

<header class="top">
  <p class="crumb label">${eyeMark(38)}Chapter ${namadwaars.order} &middot; ${esc(namadwaars.title)}</p>
  <h1 class="display-lg">Find a centre</h1>
  <p class="body-lg">${esc(namadwaars.standfirst)}</p>
  <div class="counts">
    <div class="count count--hot"><b>${map.total}</b><span>centres<br>in all</span></div>
    <div class="count"><b>${map.india}</b><span>in<br>India</span></div>
    <div class="count"><b>${map.total - map.india}</b><span>in ${map.countries - 1} other<br>countries</span></div>
  </div>
  <div class="top__band">${silk(548, { thick: 22 })}</div>
</header>

<div class="edge" style="left:48px;top:466px"><i>${icon('back', 26)}</i><span>${west.length} centres to the west<small>${countriesOf(west)}</small></span></div>
<div class="edge" style="right:48px;bottom:48px"><span>${east.length} centres to the east and south<small>${countriesOf(east)}</small></span><i>${icon('next', 26)}</i></div>

<div class="zoom">
  <div class="btn btn--secondary btn--icon" aria-label="Zoom in">${icon('plus', 30)}</div>
  <div class="btn btn--secondary btn--icon" aria-label="Zoom out">${icon('minus', 30)}</div>
</div>
<div class="dock">
  <div class="seg"><div class="is-on">India</div><div>World</div></div>
</div>
<div class="legend">
  <span><svg width="30" height="30" viewBox="-15 -15 30 30"><circle r="11" fill="var(--map-pin)" stroke="var(--map-label-halo)" stroke-width="3.500"/><circle r="3.600" fill="var(--map-label-halo)"/></svg>One centre</span>
  <span>${marigold(34)}Several close together: touch to open</span>
</div>

<aside class="sheet">
  <div class="sheet__top">
    <p class="label">Selected centre</p>
    <h2>${esc(map.selected.name)}</h2>
    <div class="sheet__close" aria-label="Close">${icon('close', 30)}</div>
  </div>
  ${silk(468, { thick: 22 })}
  <div class="sheet__body">
    <dl>
      <div><dt>Where</dt><dd>${esc(map.selected.state)}, ${esc(map.selected.country)}</dd></div>
      <div><dt>Address</dt><dd>${esc(map.selected.address)}</dd></div>
      <div><dt>In the book</dt><dd>Page ${map.selected.page}</dd></div>
    </dl>
    <p class="sheet__note">${icon('pin', 26)}The pin marks the locality, not the door.</p>
    <div class="btn btn--primary">More about this centre<span class="btn__go">${icon('next', 30)}</span></div>
  </div>
</aside>
</body>
</html>
`;
writeFileSync(join(here, 'map.html'), mapHtml);

/* ------------------------------------------------------------------ */
/* index.html                                                          */
/* ------------------------------------------------------------------ */

const hex = (t, k) => t[k];
const fmt = (r) => `${r.toFixed(2)}:1`;
const SURF = ['--color-surface', '--color-surface-raised', '--color-surface-sunk', '--color-surface-tint'];
const worst = (t, k) => Math.min(...SURF.map((s) => ratio(t[k], t[s])));
const lightText = (t, k) => ratio(t[k], t['--color-ink']) > ratio(t[k], t['--color-on-accent']);

function swatch(k, role, note) {
  const v = hex(normal, k);
  const fg = lightText(normal, k) ? 'var(--color-ink)' : 'var(--color-on-accent)';
  return `<div class="sw"><div class="sw__chip" style="background:var(${k});color:${fg}"><span>${esc(note)}</span></div><p class="sw__name">${k.replace('--color-', '').replace('--', '')}</p><p class="sw__hex">${esc(v)}</p><p class="sw__role">${esc(role)}</p></div>`;
}
const inkOn = (k) => `ink ${fmt(ratio(normal['--color-ink'], normal[k]))}`;
const onWorst = (k) => `${fmt(worst(normal, k))} on the lightest surface`;

const palette = `
<div class="sw-row">
  ${swatch('--color-surface', 'Page canvas', inkOn('--color-surface'))}
  ${swatch('--color-surface-raised', 'Cards, panels', inkOn('--color-surface-raised'))}
  ${swatch('--color-surface-sunk', 'Rail, wells', inkOn('--color-surface-sunk'))}
  ${swatch('--color-surface-tint', 'Selected rows', inkOn('--color-surface-tint'))}
  ${swatch('--color-line', 'Hairlines', 'decorative')}
  ${swatch('--color-line-strong', 'Card borders', onWorst('--color-line-strong'))}
</div>
<div class="sw-row">
  ${swatch('--color-ink', 'Body, headings', onWorst('--color-ink'))}
  ${swatch('--color-ink-muted', 'Secondary text', onWorst('--color-ink-muted'))}
  ${swatch('--color-accent-ink', 'Accent text, icons', onWorst('--color-accent-ink'))}
  ${swatch('--color-ink-faint', 'Decoration only', 'never prose')}
  ${swatch('--color-ornament', 'Motif work', 'never text')}
  ${swatch('--color-nature', 'Nature, service chapters', `on-accent ${fmt(ratio(normal['--color-on-accent'], normal['--color-nature']))}`)}
</div>
<div class="sw-row">
  ${swatch('--color-accent-strong', 'Primary button fill', `on-accent ${fmt(ratio(normal['--color-on-accent'], normal['--color-accent-strong']))}`)}
  ${swatch('--color-accent', 'Fills: progress, clusters', 'never carries text')}
  ${swatch('--color-highlight', 'Selection, active pin, badges', `on-accent ${fmt(ratio(normal['--color-on-accent'], normal['--color-highlight']))}, large bold only`)}
  ${swatch('--color-on-accent', 'Text on accent-strong', fmt(ratio(normal['--color-on-accent'], normal['--color-accent-strong'])))}
  <div class="sw"><div class="sw__chip sw__chip--scrim"><span>ink ${fmt(rowsNormal.find((r) => r.pair.startsWith('ink on scrim')).ratio)} over white</span></div><p class="sw__name">scrim</p><p class="sw__hex">${esc(normal['--color-scrim'])}</p><p class="sw__role">Behind text on photographs</p></div>
</div>
<h3 class="sub">Map</h3>
<div class="sw-row sw-row--map">
  ${['space', 'ocean', 'land', 'india', 'region', 'border', 'border-minor', 'india-outline', 'label', 'label-halo', 'pin', 'pin-active', 'arc', 'graticule']
    .map((n) => swatch(`--map-${n}`, '', ''))
    .join('')}
</div>`;

const contrastTable = `<table class="ct">
<thead><tr><th>Pair</th><th>Rule</th><th>Normal</th><th>High contrast</th></tr></thead>
<tbody>
${rowsNormal
  .map((r, i) => {
    const h = rowsHigh[i];
    const cell = (x) => `<td class="${x.pass === false ? 'bad' : ''}">${fmt(x.ratio)}</td>`;
    return `<tr><td>${esc(r.pair)}${r.note ? ` <em>${esc(r.note)}</em>` : ''}</td><td>${r.need ? `${r.need}:1` : 'none'}</td>${cell(r)}${cell(h)}</tr>`;
  })
  .join('\n')}
</tbody></table>`;

const highStyle = Object.entries(high)
  .filter(([k]) => k.startsWith('--color') || k.startsWith('--shadow') || k.startsWith('--texture'))
  .map(([k, v]) => `${k}:${v}`)
  .join(';');

const scale = [
  ['display-xl', '--text-display-xl', 'display-xl', place.title],
  ['display-lg', '--text-display-lg', 'display-lg', chapter.title],
  ['headline', '--text-headline', 'headline', namadwaars.standfirst],
  ['title', '--text-title', 'title', place.subtitle],
  ['body-lg', '--text-body-lg', 'body-lg', place.standfirst],
  ['body', '--text-body', 'body', place.body[1]],
  ['label', '--text-label', 'label', `Chapter ${chapter.order} · ${chapter.title}`],
];

const PROPORTION = [
  ['Peacock ground', '--color-surface', 62],
  ['Turmeric', '--color-accent-strong', 14],
  ['Lotus white', '--color-ink', 9],
  ['Lotus pink', '--color-highlight', 8],
  ['Marigold and zari', '--color-accent', 4],
  ['Feather green', '--color-nature', 3],
];

const indexCss = `
body { width: 1920px; }
section { position: relative; padding: 104px 120px; }
section > .label { color: var(--color-accent-ink); display: flex; align-items: center; gap: 14px; }
section > h2 { margin-top: 16px; max-width: 1200px; }
section > .lede { margin-top: 20px; max-width: 1040px; color: var(--color-ink-muted); }
.sub { font: 400 var(--text-title)/1.2 var(--font-display); margin: 56px 0 20px; }
.band { display: block; }

.mast { height: 1000px; padding: 0; overflow: hidden; background: var(--color-surface); }
.mast__text { position: absolute; left: 120px; top: 104px; width: 900px; }
.mast__text .label { color: var(--color-accent-ink); display: flex; gap: 14px; align-items: center; }
.mast h1 { font: 400 168px/0.9 var(--font-display); letter-spacing: -0.02em; margin-top: 28px; }
.mast h1 span { color: var(--color-accent-strong); }
.mast__idea { margin-top: 40px; font: 400 36px/1.26 var(--font-display); max-width: 860px; }
.mast__why { margin-top: 30px; max-width: 800px; color: var(--color-ink-muted); }
.mast__sun { position: absolute; right: -70px; top: 150px; width: 860px; height: 860px; border-radius: 50%; background: var(--color-accent-strong); }
.mast__fan { position: absolute; right: -20px; bottom: 30px; }
.mast__silk { position: absolute; left: 0; bottom: 0; }

.sw-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 24px; margin-top: 36px; }
.sw-row--map { grid-template-columns: repeat(7, 1fr); margin-top: 0; }
.sw__chip { height: 132px; border-radius: var(--radius-md); box-shadow: inset 0 0 0 2px var(--color-line); display: flex; align-items: flex-end; padding: 14px 16px; font-size: 18px; font-weight: 650; line-height: 1.2; }
.sw-row--map .sw__chip { height: 84px; }
.sw__chip--scrim { background: linear-gradient(var(--color-scrim), var(--color-scrim)), repeating-linear-gradient(45deg, var(--color-ink) 0 16px, var(--color-highlight) 16px 32px); color: var(--color-ink); }
.sw__name { margin-top: 12px; font-size: 22px; font-weight: 700; }
.sw__hex { font-size: 19px; font-weight: 500; color: var(--color-accent-ink); font-variant-numeric: tabular-nums; }
.sw__role { font-size: 18px; color: var(--color-ink-muted); line-height: 1.25; }

.ct { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 20px; }
.ct th { text-align: left; font-size: 18px; letter-spacing: .09em; text-transform: uppercase; color: var(--color-accent-ink); padding: 12px 16px; border-bottom: 3px solid var(--color-line-strong); }
.ct td { padding: 10px 16px; border-bottom: 2px solid var(--color-line); font-variant-numeric: tabular-nums; }
.ct td em { font-style: normal; color: var(--color-ink-muted); font-size: 18px; margin-left: 8px; }
.ct td.bad { color: var(--color-highlight); font-weight: 800; }
.cols { display: grid; grid-template-columns: 1.25fr 1fr; gap: 64px; align-items: start; }

.hc { margin-top: 76px; padding: 36px 40px; border-radius: var(--radius-lg); background: var(--color-surface); color: var(--color-ink); box-shadow: var(--shadow-3); }
.hc__row { display: flex; gap: 24px; align-items: center; flex-wrap: wrap; margin-top: 24px; }
.hc .panel { padding: 20px 24px; background: var(--color-surface-raised); box-shadow: inset 0 0 0 2px var(--color-line); }
.hc .stat { padding: 18px 24px; }

.prop { margin-top: 64px; }
.prop__bar { display: flex; height: 190px; border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-3); }
.prop__bar i { display: block; }
.prop__key { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 32px; margin-top: 26px; font-size: 20px; }
.prop__key li { display: flex; align-items: center; gap: 12px; }
.prop__key b { width: 26px; height: 26px; border-radius: 50%; flex: none; box-shadow: inset 0 0 0 2px var(--color-line-strong); }
.type { background: var(--color-surface-sunk); }
.spec { display: grid; grid-template-columns: 1fr 1fr; gap: 72px; margin-top: 48px; }
.spec__face { padding: 40px 44px; border-radius: var(--radius-lg); background: var(--color-surface-raised); box-shadow: inset 0 0 0 2px var(--color-line); }
.spec__big { font: 400 150px/1 var(--font-display); color: var(--color-accent-strong); }
.spec__big--body { font: 700 150px/1 var(--font-body); color: var(--color-highlight); }
.spec__glyphs { margin-top: 18px; font-size: 40px; line-height: 1.25; }
.spec__dia { margin-top: 14px; font-size: 30px; color: var(--color-accent-ink); }
.spec__meta { margin-top: 18px; color: var(--color-ink-muted); }
.scale { margin-top: 56px; display: grid; row-gap: 22px; }
.scale__row { display: grid; grid-template-columns: 230px 1fr; column-gap: 32px; align-items: baseline; padding-top: 22px; border-top: 2px solid var(--color-line); }
.scale__row > p:first-child { font-size: 19px; font-weight: 650; color: var(--color-accent-ink); }
.scale__row > p:first-child small { display: block; font-size: 18px; font-weight: 500; color: var(--color-ink-muted); }
.mantra { margin-top: 64px; padding: 48px; border-radius: var(--radius-lg); background: var(--color-accent-strong); color: var(--color-on-accent); display: grid; grid-template-columns: auto 1fr; column-gap: 56px; align-items: center; }
.mantra__lines { font: 400 46px/1.24 var(--font-accent); letter-spacing: .04em; }
.mantra__note { font-size: 22px; font-weight: 600; max-width: 560px; justify-self: end; }

.motifs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; margin-top: 48px; }
.motif { border-radius: var(--radius-lg); background: var(--color-surface-raised); box-shadow: inset 0 0 0 2px var(--color-line); overflow: hidden; display: grid; grid-template-rows: 340px auto; }
.motif__stage { position: relative; display: grid; place-items: center; overflow: hidden; }
.motif__cap { padding: 22px 28px 26px; background: var(--color-surface-sunk); }
.motif__cap p:last-child { margin-top: 6px; color: var(--color-ink-muted); font-size: 20px; line-height: 1.35; }
.frame { position: relative; width: 420px; height: 250px; background: var(--color-accent-strong); border-radius: var(--radius-md); overflow: hidden; }
.frame > svg { position: absolute; }
.frame__band { position: absolute; left: 0; bottom: 0; }

.comp { background: var(--color-surface-sunk); }
.comp__grid { display: grid; grid-template-columns: 440px 1fr; gap: 56px 64px; margin-top: 48px; align-items: start; }
.comp__label { font-size: 19px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--color-ink-muted); margin-bottom: 18px; }
.btn-row { display: flex; flex-wrap: wrap; gap: 24px 22px; align-items: center; }
.btn-note { margin-top: 18px; color: var(--color-ink-muted); font-size: 20px; }
.chead { position: relative; padding: 44px 48px 40px; border-radius: var(--radius-lg); background: var(--color-surface); overflow: hidden; box-shadow: inset 0 0 0 2px var(--color-line); }
.chead__fan { position: absolute; right: 28px; bottom: -6px; }
.chead__num { font: 400 150px/0.8 var(--font-display); color: var(--color-accent-strong); float: left; margin-right: 28px; }
.chead h3 { margin-top: 10px; }
.chead .body-lg { margin-top: 12px; max-width: 520px; color: var(--color-ink-muted); clear: both; padding-top: 18px; }
.detail { padding: 30px 34px 30px; }
.detail__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 44px; margin-top: 8px; }
.detail h4 { font: 400 28px/1.1 var(--font-display); margin: 0 0 18px; }
.detail .strands { margin-top: 30px; }
.detail .day { --day-label: 150px; }
.pair { display: grid; grid-template-columns: 300px 1fr; gap: 40px; align-items: stretch; }
.pair .stat { padding: 26px 28px; }
.pair .stat__day { font-size: 30px; font-weight: 800; margin-top: 10px; }
.tl { padding: 30px 36px 32px; }

.shots { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 48px; }
.shots img { display: block; width: 100%; border-radius: var(--radius-md); box-shadow: var(--shadow-3); }
.shots p { margin-top: 16px; color: var(--color-ink-muted); }
.close { background: var(--color-accent-strong); color: var(--color-on-accent); }
.close h2 { max-width: 1300px; }
.close__cols { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 56px; margin-top: 44px; font-size: 23px; font-weight: 600; line-height: 1.4; }
.close__cols h3 { font: 400 30px/1.2 var(--font-display); margin-bottom: 10px; }
`;

const idea =
  'The joy of Krishna bhakti, in flat jewel colour: a deep peacock ground, turmeric and marigold light, lotus pink, and bold ornament cut from the peacock feather, the lotus, the festival garland and the silk border.';

const indexHtml = `${head('Peacock and Lotus: moodboard', indexCss)}
<body>
${SPRITE}

<section class="mast tex">
  <div class="mast__sun"></div>
  <div class="mast__fan">${fan({ width: 900, n: 9, spread: 164, radius: 300, eye: 0.98, lotusScale: 1.6 })}</div>
  <div class="mast__text">
    <p class="label">${eyeMark(40)}Moodboard &middot; Direction C</p>
    <h1>Peacock<br><span>and</span> Lotus</h1>
    <p class="mast__idea">${idea}</p>
    <p class="body-lg mast__why">The surfaces are deep-toned, not light. Yellow, pink and marigold only look like festival colour against a saturated ground, and the book's own Namadwaar page (p. 75) already sets blue against yellow. Deep peacock keeps the photographs glowing and leaves every bright colour free to be a flat field with dark type on it.</p>
  </div>
  <div class="mast__silk">${silk(1920, { thick: 32 })}</div>
</section>

<section>
  <p class="label">${rosette(36)}Palette</p>
  <h2 class="display-lg">Six colours, each a flat field</h2>
  <p class="body-lg lede">Peacock for every surface. Lotus white for words. Turmeric for what you touch, marigold and zari gold for ornament, lotus pink for what is selected, feather green for the nature and service chapters. Figures on the swatches are measured contrast ratios.</p>
  ${palette}
  <div class="cols" style="margin-top:72px">
    <div>
      <h3 class="sub" style="margin-top:0">Measured contrast</h3>
      ${contrastTable}
    </div>
    <div>
      <h3 class="sub" style="margin-top:0">High-contrast set</h3>
      <p class="body muted">The same tokens, overridden in place. Surfaces fall to near-black peacock, text goes to pure white, flat shadows become white outlines and the feather-scale texture switches off.</p>
      <div class="hc scope" style="${highStyle}">
        <p class="label" style="color:var(--color-accent-ink)">Chapter ${chapter.order} &middot; ${esc(chapter.title)}</p>
        <p class="headline" style="margin-top:8px">${esc(place.title)}</p>
        <p class="body" style="margin-top:10px;color:var(--color-ink-muted)">${esc(place.standfirst)}</p>
        <div class="hc__row">
          <div class="btn btn--primary">Next<span class="btn__go">${icon('next', 30)}</span></div>
          <div class="btn btn--secondary">${icon('back', 30)}Back</div>
          <span class="chip">${icon('pin', 24)}${esc(place.place.locality)}</span>
        </div>
        <div class="hc__row">
          <div class="stat"><p class="stat__lead">Every day since</p><p class="stat__num" style="font-size:60px;margin-top:6px">${began.year}</p></div>
          <div class="panel" style="flex:1"><p class="label" style="color:var(--color-accent-ink)">${esc(place.timings[1].label)}</p><p class="title" style="margin-top:6px">${esc(place.timings[1].hours)}</p></div>
        </div>
      </div>
      <div class="prop">
        <h3 class="sub" style="margin-top:0">Colour in proportion</h3>
        <p class="body muted" style="margin-bottom:26px">A guide for any screen: peacock holds the room; one turmeric field, one touch of pink; everything else is seasoning.</p>
        <div class="prop__bar">${PROPORTION.map(([, token, share]) => `<i style="flex:${share};background:var(${token})"></i>`).join('')}</div>
        <ul class="prop__key">${PROPORTION.map(([name, token, share]) => `<li><b style="background:var(${token})"></b>${name}, about ${share}%</li>`).join('')}</ul>
      </div>
    </div>
  </div>
</section>

${silk(1920, { thick: 32 })}

<section class="type tex">
  <p class="label">${rosette(36)}Type</p>
  <h2 class="display-lg">A warm, heavy serif and an Indian sans</h2>
  <p class="body-lg lede">Young Serif gives headings the weight of a festival poster without shouting. Anek Latin, drawn by Ek Type in India as part of a family that spans ten Indian scripts, carries everything else. Both are open-licensed, self-hosted, and cover the diacritics of transliterated Sanskrit and Tamil.</p>
  <div class="spec">
    <div class="spec__face">
      <p class="spec__big">Aa</p>
      <p class="spec__glyphs" style="font-family:var(--font-display)">Madhuri Sakhi sametha Sri Premika Varadan</p>
      <p class="spec__dia" style="font-family:var(--font-display)">ā ī ū ṛ ṇ ś ṣ ṭ ḍ ṃ ḥ ñ ṅ &nbsp; Ā Ī Ū Ś Ṣ</p>
      <p class="spec__meta">Young Serif Regular &middot; display, headings, the Mahamantra &middot; SIL OFL 1.1</p>
    </div>
    <div class="spec__face">
      <p class="spec__big spec__big--body">Aa</p>
      <p class="spec__glyphs" style="font-weight:650">Mahamantra kirtan, 6 am to 6 pm, every day</p>
      <p class="spec__dia">ā ī ū ṛ ṇ ś ṣ ṭ ḍ ṃ ḥ ñ ṅ &nbsp; Ā Ī Ū Ś Ṣ &nbsp; 0123456789</p>
      <p class="spec__meta">Anek Latin Variable, 450 to 800 &middot; body, labels, interface &middot; SIL OFL 1.1</p>
    </div>
  </div>
  <div class="scale">
    ${scale
      .map(
        ([name, token, cls, text]) =>
          `<div class="scale__row"><p>${name}<small>${normal[token]}</small></p><p class="${cls}">${esc(text)}</p></div>`,
      )
      .join('\n    ')}
  </div>
  <div class="mantra">
    <p class="mantra__lines">${mahamantra.sections[0].items.map(esc).join('<br>')}</p>
    <p class="mantra__note">The Mahamantra, set in the accent face on a turmeric field, exactly as the book's pattern pages print it (p. ${mahamantra.sections[0].page}).</p>
  </div>
</section>

${silk(1920, { thick: 32 })}

<section>
  <p class="label">${rosette(36)}Motifs</p>
  <h2 class="display-lg">Cut shapes, not fine lines</h2>
  <p class="body-lg lede">Every motif is a flat SVG shape filled from the tokens, so it recolours with the theme and survives a daylit hall from two metres. None is ever placed over a face or a deity.</p>
  <div class="motifs">
    <div class="motif"><div class="motif__stage tex">${garland(480)}</div><div class="motif__cap"><p class="title">Divider: the garland</p><p>Marigolds and lotus buds on a zari string, a lotus at the centre. Sits under titles and between sections.</p></div></div>
    <div class="motif"><div class="motif__stage tex"><div class="frame"><div style="position:absolute;left:0;top:0">${corner(120, 0)}</div><div style="position:absolute;right:0;top:0">${corner(120, 90)}</div><div class="frame__band">${silk(420, { thick: 30 })}</div></div></div><div class="motif__cap"><p class="title">Frame: silk border and quarter lotus</p><p>A temple-point silk band edges rails, sheets and photographs. Quarter lotuses fill the corners of a doorway frame.</p></div></div>
    <div class="motif"><div class="motif__stage tex"><p class="crumb label" style="font-size:24px">${eyeMark(64)}Chapter ${chapter.order} &middot; ${esc(chapter.title)}</p></div><div class="motif__cap"><p class="title">Heading mark: the feather eye</p><p>One eye of the peacock feather leads every overline and marks where you are.</p></div></div>
    <div class="motif"><div class="motif__stage tex" style="background:var(--color-surface)"></div><div class="motif__cap"><p class="title">Texture: feather scale</p><p>Overlapping scallops in CSS, barely lighter than the ground. Off in high contrast.</p></div></div>
    <div class="motif"><div class="motif__stage tex" style="place-items:end center">${fan({ width: 470, n: 7, spread: 150, radius: 230, eye: 0.84, lotusScale: 1.05 })}</div><div class="motif__cap"><p class="title">Chapter opening: the fan</p><p>Feathers fanned behind an opening lotus. It unfolds once, feather by feather, when a chapter begins.</p></div></div>
    <div class="motif"><div class="motif__stage" style="padding:28px"><div class="placeholder tex" style="width:100%;height:100%"><span style="color:var(--color-line-strong)">${rosette(96, true)}</span><p class="label">Photograph to come</p><p style="font-size:19px">bhagavata-bhavanam-hall</p></div></div><div class="motif__cap"><p class="title">Empty media slot</p><p>A tinted field, a lotus in outline and the slot's id, so a missing photograph looks intended.</p></div></div>
  </div>
</section>

${silk(1920, { thick: 32 })}

<section class="comp tex">
  <p class="label">${rosette(36)}Components</p>
  <h2 class="display-lg">Built for a hand, at arm's length</h2>
  <p class="body-lg lede">Touch targets are 72 px tall or more. A flat drop under each button says "press me" without gloss; pressed, the button sinks onto its shadow.</p>
  <div class="comp__grid">
    <div>
      <p class="comp__label">Card</p>
      <div class="card">
        <img class="card__photo" src="samples/p013-x149.jpg" alt="${esc(temple.title)}">
        ${silk(440, { thick: 20 })}
        <div class="card__body">
          <p class="label">${esc(temple.place.locality)}, ${esc(temple.place.state)}</p>
          <p class="title card__title">${esc(temple.title)}</p>
          <p class="body card__text">${esc(temple.body[0])}</p>
          <div class="card__foot"><span>Open</span><span class="card__go">${icon('next', 30)}</span></div>
        </div>
      </div>
    </div>
    <div style="display:grid;gap:52px">
      <div>
        <p class="comp__label">Touch buttons</p>
        <div class="btn-row">
          <div class="btn btn--primary">Next: ${esc(madhuvanam.title)}<span class="btn__go">${icon('next', 30)}</span></div>
          <div class="btn btn--secondary">${icon('back', 30)}${esc(ashram.title)}</div>
          <div class="btn btn--quiet">${icon('pin', 30)}See it on the map</div>
          <div class="btn btn--secondary btn--icon">${icon('home', 32)}</div>
        </div>
        <div class="btn-row" style="margin-top:26px">
          <div class="btn btn--primary is-pressed">Pressed<span class="btn__go">${icon('next', 30)}</span></div>
          <div class="btn btn--secondary is-pressed">${icon('back', 30)}Pressed</div>
          <span class="chip">${icon('pin', 24)}${esc(place.place.locality)}, ${esc(place.place.state)}</span>
        </div>
        <p class="btn-note">Primary 72 px, secondary 72 px, icon 72 by 72 px. Minimum anywhere: 64 px.</p>
      </div>
      <div>
        <p class="comp__label">Chapter header</p>
        <div class="chead tex">
          <div class="chead__fan">${fan({ width: 400, n: 7, spread: 150, radius: 230, eye: 0.84, lotusScale: 1.05 })}</div>
          <p class="chead__num">${chapter.order}</p>
          <p class="crumb label" style="padding-top:8px">${eyeMark(34)}Chapter ${chapter.order} of ${chapters.length}</p>
          <h3 class="display-lg">${esc(chapter.title)}</h3>
          <p class="body-lg">${esc(chapter.standfirst)}</p>
          <div style="margin-top:22px">${garland(440, { height: 40 })}</div>
        </div>
      </div>
    </div>

    <div>
      <p class="comp__label">Stat counter</p>
      <div class="stat" style="padding:28px 30px 30px">
        <p class="stat__lead">Every day since</p>
        <p class="stat__lead" style="font-size:30px;font-weight:800;margin-top:10px">${began.day}</p>
        <p class="stat__num" style="font-size:132px;margin-top:6px">${began.year}</p>
        <p class="stat__tail" style="margin-top:14px">${esc(place.events[0].title)}</p>
      </div>
    </div>
    <div>
      <p class="comp__label">Detail panel: timings and festivals</p>
      <div class="panel detail">
        <div class="detail__grid">
          <div><h4>Daily routine</h4>${dayRibbon()}</div>
          <div><h4>Ashram festivals</h4>${festivalStrands()}</div>
        </div>
      </div>
    </div>

    <div style="grid-column:1 / -1">
      <p class="comp__label">Timeline fragment</p>
      <div class="panel tl">
        <ol class="timeline">
          <li>${marigold(52)}<time>17 February 2002</time><p>${esc(temple.title)} consecrated by Sri Swamiji</p><small>Book, page ${temple.pages?.[0] ?? 13}</small></li>
          <li>${rosette(60)}<time>${began.day} ${began.year}</time><p>${esc(place.events[0].title)} at ${esc(place.title)}</p><small>Book, page ${place.events[0].page}</small></li>
          <li style="opacity:.0"></li>
        </ol>
      </div>
    </div>
  </div>
</section>

${silk(1920, { thick: 32 })}

<section>
  <p class="label">${rosette(36)}Sample screens</p>
  <h2 class="display-lg">The chapter opening and the map</h2>
  <div class="shots">
    <div><img src="screen.png" alt="Sample screen: Bhagavata Bhavanam"><p>screen.html, 1920 by 1080: ${esc(place.title)}, with the real copy from the content files.</p></div>
    <div><img src="map.png" alt="Sample map"><p>map.html, 1920 by 1080: drawn from the bundled Survey of India based geodata with the theme's map tokens.</p></div>
  </div>
</section>

<section class="close">
  <p class="label" style="color:var(--color-on-accent)">In one sentence</p>
  <h2 class="display-lg">${idea}</h2>
  <div class="close__cols">
    <div><h3>What sets it apart</h3><p>Colour does the work that gold leaf and paper grain do elsewhere. It is the only direction a child will cross the hall for, and the only one that takes its cue from Sri Krishna rather than from the printed page or the lamp.</p></div>
    <div><h3>The main risk</h3><p>Saturated colour beside photographs. The temple and deity photographs are already vivid; pink and turmeric must stay off them and keep to the frame, or the screen turns loud. The book's earthy pages will also sit less naturally here.</p></div>
    <div><h3>Fonts and licences</h3><p>Young Serif (SIL OFL 1.1) and Anek Latin Variable (SIL OFL 1.1), about 125 KB together as WOFF2, both in this folder's fonts directory with their licence texts.</p></div>
  </div>
</section>
</body>
</html>
`;
writeFileSync(join(here, 'index.html'), indexHtml);

console.log('built index.html, screen.html, map.html');
console.log('clusters:', JSON.stringify(map.clusters));
console.log('out of view:', map.outOfView.map((c) => c.name).join(', '));
