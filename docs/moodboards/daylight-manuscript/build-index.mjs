/**
 * Writes index.html: the moodboard itself. Palette figures come from contrast.mjs,
 * and every line of sample copy is read from content/.
 *
 *   node docs/moodboards/daylight-manuscript/build-index.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { ratio, tokens } from './contrast.mjs';
import { corners, dayArc, esc, head, icon, sprite, use } from './motifs.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const yaml = (p) => parse(readFileSync(join(root, p), 'utf8'));
const { normal, high } = tokens();

const chapters = yaml('content/en/chapters.yaml');
const place = yaml('content/en/features/madhurapuri-ashram/bhagavata-bhavanam.yaml');
const mantra = yaml('content/en/features/the-master-and-the-name/mahamantra-and-nama-kirtan.yaml').sections[0].items;
const centres = JSON.parse(readFileSync(join(root, 'content/data/centres.json'), 'utf8'));
const ashram = chapters.find((c) => c.id === 'madhurapuri-ashram');
const pathOfLove = chapters.find((c) => c.id === 'the-path-of-love');

const events = [
  'content/en/features/activities/veda-patasalas.yaml',
  'content/en/features/institutions/sri-kalyanasrinivasa-perumal-temple.yaml',
  'content/en/features/madhurapuri-ashram/bhagavata-bhavanam.yaml',
  'content/en/features/institutions/chaitanya-kuteeram.yaml',
].map((file) => {
  const feature = yaml(file);
  const e = feature.events[0];
  const d = new Date(e.date);
  return { year: d.getUTCFullYear(), when: `${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })}`, title: e.title, where: feature.title, page: e.page };
});

// ---------- Palette ----------
const sunk = normal['--color-surface-sunk'];
const fig = (r) => `${r.toFixed(1)}:1`;
const dark = (hex) => ratio(hex, '#ffffff') > 4;
const chip = (name, role, note = '', set = normal) => {
  const value = set[name];
  const solid = value.startsWith('#');
  return `<li class="chip">
    <div class="sw" style="background:${value};color:${solid && !dark(value) ? normal['--color-ink'] : normal['--color-on-accent']}">${note ? `<span>${note}</span>` : ''}</div>
    <div class="meta"><b>${name.replace(/^--(color|map)-/, '')}</b><code>${esc(value)}</code><span>${role}</span></div>
  </li>`;
};
const onSunk = (name) => `${fig(ratio(normal[name], sunk))} on sunk`;
const surfaces = [
  chip('--color-surface', 'Page canvas: sandal paper'),
  chip('--color-surface-raised', 'Cards, panels, plate mats'),
  chip('--color-surface-sunk', 'Rails and wells: palm leaf'),
  chip('--color-surface-tint', 'Selected or pressed rows'),
  chip('--color-line', 'Hairline dividers'),
  chip('--color-line-strong', 'Card borders, framing rules'),
];
const inks = [
  chip('--color-ink', 'Body and headings: lamp-black', onSunk('--color-ink')),
  chip('--color-ink-muted', 'Secondary text', onSunk('--color-ink-muted')),
  chip('--color-ink-faint', 'Decoration only, never prose', onSunk('--color-ink-faint')),
  chip('--color-accent-ink', 'Rubric: red-ink labels', onSunk('--color-accent-ink')),
  chip('--color-accent-strong', 'Primary button, ribbon, seal', `${fig(ratio(normal['--color-on-accent'], normal['--color-accent-strong']))} with on-accent`),
  chip('--color-on-accent', 'Text on accent-strong'),
];
const pigments = [
  chip('--color-accent', 'Saffron: fills, never text'),
  chip('--color-highlight', 'Kumkum: selection, active pin', `${fig(ratio(normal['--color-on-accent'], normal['--color-highlight']))} with on-accent`),
  chip('--color-ornament', 'Antique gold: kolam line work'),
  chip('--color-nature', 'Tulsi: nature and service chapters', `${fig(ratio(normal['--color-on-accent'], normal['--color-nature']))} with on-accent`),
  chip('--color-scrim', 'Behind text on photographs', 'over a photograph'),
];
const mapNames = ['space', 'ocean', 'land', 'india', 'region', 'border', 'border-minor', 'india-outline', 'label', 'label-halo', 'pin', 'pin-active', 'pin-glow', 'arc', 'graticule'];
const mapChips = mapNames.map((n) => `<li><i style="background:${normal[`--map-${n}`]}"></i><b>${n}</b><code>${normal[`--map-${n}`]}</code></li>`).join('');
const highNames = ['surface', 'surface-raised', 'surface-sunk', 'surface-tint', 'line', 'line-strong', 'ink', 'ink-muted', 'ink-faint', 'accent', 'accent-strong', 'accent-ink', 'on-accent', 'highlight', 'ornament', 'nature'];
const highChips = highNames.map((n) => `<li><i style="background:${high[`--color-${n}`]}"></i><b>${n}</b><code>${high[`--color-${n}`]}</code></li>`).join('');

// ---------- Type ----------
const px = (name) => normal[name];
const scale = [
  ['--text-display-xl', 'display-xl', 'Cormorant Garamond 600', place.title],
  ['--text-display-lg', 'display-lg', 'Cormorant Garamond 600', chapters[4].title],
  ['--text-headline', 'headline', 'Cormorant Garamond 600', chapters[0].title],
  ['--text-title', 'title', 'Cormorant Garamond 700', place.subtitle],
  ['--text-body-lg', 'body-lg', 'Noto Serif 400', place.standfirst],
  ['--text-body', 'body', 'Noto Serif 400', place.body[0]],
  ['--text-label', 'label', 'Noto Serif 650, tracked capitals', 'Presiding deities'],
]
  .map(([token, cls, face, sample]) => `<div class="row"><div class="spec"><b>${token.replace('--text-', '')}</b><span>${px(token)} &middot; ${face}</span></div><p class="${cls}">${esc(sample)}</p></div>`)
  .join('');

const hour = (text) => {
  const m = [...text.matchAll(/(\d+)\s*(am|pm)/g)].map(([, n, half]) => (+n % 12) + (half === 'pm' ? 12 : 0));
  return { from: m[0], to: m[1] };
};
const [kirtan, ekadasi, festivalDays] = place.timings;
const arc = dayArc({
  width: 372,
  outer: { ...hour(kirtan.hours), label: `${kirtan.label}: ${kirtan.hours}` },
  inner: hour(ekadasi.hours),
  centreLines: [{ text: kirtan.hours.split(',')[0], dy: -56, attrs: 'font-family="var(--font-display)" font-weight="700" font-size="31" fill="var(--color-ink)"' }],
});

const css = `
body { width: 1920px; }
.board { padding: 0 96px 96px; }
section { margin-top: 88px; }
section > header { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 6px 28px; margin-bottom: 36px; }
section > header .n { grid-row: span 2; font-family: var(--font-display); font-weight: 600; font-size: 104px; line-height: .8; color: var(--color-accent-ink); font-variant-numeric: lining-nums; }
section > header p { font-size: var(--text-body); color: var(--color-ink-muted); max-width: 1100px; }

.mast { position: relative; margin: 0 -96px; padding: 84px 96px 0; overflow: hidden; }
.mast .inner { display: grid; grid-template-columns: 1fr 420px; gap: 64px; align-items: center; padding-bottom: 72px; }
.mast h1 { font-size: 168px; line-height: .86; margin: 18px 0 0 -8px; letter-spacing: -.02em; }
.mast .idea { font-family: var(--font-accent); font-style: italic; font-weight: 500; font-size: 44px; line-height: 1.16; color: var(--color-accent-ink); margin-top: 34px; max-width: 1180px; }
.mast .ornament { width: 420px; height: 420px; }
.mast .divider { width: 608px; height: 62px; margin-top: 30px; }
.mast .words { display: flex; flex-wrap: wrap; gap: 10px 34px; margin-top: 26px; }
.mast .words span { display: flex; align-items: center; gap: 10px; }
.mast .words svg { width: 22px; height: 22px; }

.chips { display: grid; grid-template-columns: repeat(6, 1fr); gap: 24px; }
.chips + .chips { margin-top: 24px; }
.chips.five { grid-template-columns: repeat(5, 1fr); }
.chip { background: var(--color-surface-raised); border: 1px solid var(--color-line-strong); box-shadow: var(--shadow-1); padding: 10px 10px 0; }
.chip .sw { height: 132px; display: flex; align-items: flex-end; padding: 10px 12px; font-size: 18px; font-weight: 600; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-ink) 22%, transparent); }
.chip .meta { display: grid; gap: 1px; padding: 12px 4px 14px; }
.chip .meta b { font-family: var(--font-display); font-weight: 700; font-size: 28px; line-height: 1.1; }
.chip .meta code, .mini code { font-family: var(--font-body); font-size: 18px; letter-spacing: .04em; color: var(--color-accent-ink); text-transform: uppercase; }
.chip .meta span { font-size: 18px; line-height: 1.35; color: var(--color-ink-muted); }
.mini { display: grid; grid-template-columns: repeat(8, 1fr); gap: 14px 20px; margin-top: 14px; }
.mini li { display: grid; grid-template-columns: 44px 1fr; gap: 0 12px; align-items: center; }
.mini i { grid-row: span 2; width: 44px; height: 44px; border-radius: 50%; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-ink) 30%, transparent), 0 0 0 3px var(--color-surface-raised), 0 0 0 4px var(--color-line-strong); }
.mini b { font-size: 18px; font-weight: 650; line-height: 1.2; }
.sub { margin: 44px 0 6px; }

.type { display: grid; grid-template-columns: 1.25fr 1fr; gap: 56px; align-items: start; }
.type .row { display: grid; grid-template-columns: 250px 1fr; gap: 28px; align-items: baseline; padding: 16px 0; border-top: 1px solid var(--color-line-strong); }
.type .row .spec { display: grid; gap: 2px; }
.type .row .spec b { font-size: 18px; font-weight: 650; letter-spacing: .12em; text-transform: uppercase; color: var(--color-accent-ink); }
.type .row .spec span { font-size: 18px; color: var(--color-ink-muted); line-height: 1.3; }
.faces { display: grid; gap: 28px; }
.face { padding: 34px 40px 30px; }
.face .big { font-family: var(--font-display); font-weight: 600; font-size: 150px; line-height: .9; }
.face .big i { font-weight: 500; color: var(--color-accent-ink); }
.face .glyphs { font-family: var(--font-display); font-weight: 600; font-size: 46px; line-height: 1.2; margin-top: 14px; letter-spacing: .04em; }
.face .glyphs.body-face { font-family: var(--font-body); font-weight: 400; font-size: 30px; }
.face p.note { font-size: 18px; color: var(--color-ink-muted); margin-top: 10px; }
.mantra { background: var(--color-accent-strong); color: var(--color-on-accent); padding: 40px 40px 36px; text-align: center; position: relative; box-shadow: var(--shadow-2); --k-line: color-mix(in srgb, var(--color-accent) 85%, var(--color-on-accent)); --k-dot: var(--color-on-accent); }
.mantra::before { content: ''; position: absolute; inset: 8px; border: 1px solid color-mix(in srgb, var(--color-accent) 85%, var(--color-on-accent)); }
.mantra .lines { font-family: var(--font-accent); font-weight: 600; font-size: 32px; line-height: 1.34; letter-spacing: .1em; white-space: nowrap; }
.mantra .divider { width: 420px; height: 43px; margin: 0 auto 14px; }
.mantra .label { color: var(--color-on-accent); margin-top: 16px; }

.motifs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
.motif { padding: 30px 34px 26px; display: grid; grid-template-rows: 280px auto; gap: 18px; }
.motif .stage { display: grid; place-items: center; position: relative; }
.motif h3 { font-family: var(--font-display); font-weight: 700; font-size: 30px; line-height: 1.1; }
.motif p { font-size: 18px; line-height: 1.45; color: var(--color-ink-muted); margin-top: 4px; }
.motif .cap { border-top: 1px solid var(--color-line-strong); padding-top: 14px; }
.tex { display: grid; grid-template-columns: 1fr 1fr; width: 100%; height: 100%; box-shadow: inset 0 0 0 1px var(--color-line-strong); position: relative; }
.tex > div { display: grid; place-items: end start; padding: 12px 16px; font-size: 18px; font-weight: 650; color: var(--color-ink-muted); }
.tex .temple-border { position: absolute; left: 0; right: 0; top: 0; }

.components { display: grid; grid-template-columns: 560px 1fr; gap: 40px 48px; align-items: start; }
.stack { display: grid; gap: 40px; }
.demo-label { font-size: 18px; color: var(--color-ink-muted); margin-bottom: 14px; display: flex; align-items: center; gap: 10px; }
.demo-label svg { width: 22px; height: 22px; }
.buttons { display: flex; flex-wrap: wrap; gap: 20px; align-items: center; }
.ccard { display: grid; }
.ccard .plate { border: 0; box-shadow: none; padding: 14px 14px 0; }
.ccard .foot { display: grid; grid-template-columns: 1fr auto; gap: 6px 20px; align-items: end; padding: 18px 26px 24px; }
.ccard .foot .standfirst { font-size: 20px; line-height: 1.45; color: var(--color-ink-muted); margin-top: 4px; }
.ccard .foot .btn { grid-row: 1 / span 3; grid-column: 2; }
.chead { padding: 8px 0 0; }
.chead .row { display: grid; grid-template-columns: 150px 1fr; gap: 30px; align-items: center; }
.chead .row > svg { width: 150px; height: 150px; }
.chead .standfirst { font-family: var(--font-accent); font-style: italic; font-weight: 500; font-size: 34px; line-height: 1.15; color: var(--color-accent-ink); margin-top: 8px; }
.chead .divider { width: 608px; height: 62px; margin-top: 10px; }
.detail { padding: 30px 40px 28px; display: grid; grid-template-columns: 372px 1fr; gap: 14px 40px; align-items: start; }
.detail .key > div { display: grid; grid-template-columns: 18px 1fr; gap: 2px 12px; padding: 10px 0; border-top: 1px solid var(--color-line); }
.detail .key > div:first-child { border-top: 0; padding-top: 0; }
.detail .key .sw { width: 18px; height: 18px; margin-top: 6px; border-radius: 50%; }
.detail .key dt { font-weight: 650; font-size: 19px; line-height: 1.3; }
.detail .key dd { grid-column: 2; font-size: 19px; color: var(--color-ink-muted); }
.detail .festivals { grid-template-columns: 1fr 1fr; margin-top: 10px; }
.detail .festivals li { min-height: 50px; font-size: 24px; }
.stats3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 28px; }
.shots { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
.shots .plate img { width: 100%; }
.risk { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; }
.risk .panel { padding: 34px 40px; }
.risk p { margin-top: 10px; }
`;

const html = `${head('Daylight Manuscript: moodboard', `<style>${css}</style>`)}
<body class="paper">
${sprite()}
<div class="board">

<div class="mast">
  <div class="inner">
    <div>
      <div class="heading-row">${use('k-mark', 'class="heading-mark"')}<p class="label">In the Path of Love &middot; theme direction A</p></div>
      <h1 class="display-xl">Daylight<br>Manuscript</h1>
      <p class="idea">An illuminated devotional manuscript read in daylight: sandal paper and palm leaf, lamp-black ink, saffron and kumkum pigment, gold kolam line work, and photographs tipped in like plates in a fine printed book.</p>
      ${use('k-divider', 'class="divider"')}
      <div class="words body-lg">${['Reverent', 'Warm', 'Joyful', 'Hand-made', 'Legible in a bright hall'].map((w) => `<span>${use('k-single')}${w}</span>`).join('')}</div>
    </div>
    <svg class="ornament" aria-hidden="true"><use href="#k-chapter-lg"/></svg>
  </div>
  <div class="temple-border"></div>
</div>

<section>
  <header><span class="n">1</span><h2 class="display-lg">Palette</h2><p>Five materials: paper, ink, saffron, kumkum and gold. Every figure is a WCAG contrast ratio measured against <b>surface-sunk</b>, the darkest surface text can land on.</p></header>
  <ul class="chips">${surfaces.join('')}</ul>
  <ul class="chips">${inks.join('')}</ul>
  <ul class="chips five">${pigments.join('')}</ul>
  <p class="label sub">Map</p>
  <ul class="mini">${mapChips}</ul>
  <p class="label sub">High-contrast set</p>
  <ul class="mini">${highChips}</ul>
</section>

<section>
  <header><span class="n">2</span><h2 class="display-lg">Type</h2><p>Cormorant Garamond for display and for italics; Noto Serif for everything read at length. Two families, both serif, both with the full set of transliteration diacritics. Nothing is set below 18 px.</p></header>
  <div class="type">
    <div>${scale}</div>
    <div class="faces">
      <div class="panel face">
        <p class="label">Display and accent</p>
        <p class="big">Aa <i>Rr</i></p>
        <p class="glyphs">ā ī ū ṛ ṅ ñ ṭ ḍ ṇ ś ṣ ḥ ṁ &nbsp; 0123456789</p>
        <p class="glyphs body-face">ā ī ū ṛ ṅ ñ ṭ ḍ ṇ ś ṣ ḥ ṁ &nbsp; 0123456789</p>
        <p class="note">Glyph coverage in Cormorant Garamond (above) and Noto Serif (below).</p>
      </div>
      <div class="mantra">
        ${use('k-divider', 'class="divider"')}
        <p class="lines">${mantra.map(esc).join('<br>')}</p>
        <p class="label">The Mahamantra, set in the accent face</p>
      </div>
    </div>
  </div>
</section>

<section>
  <header><span class="n">3</span><h2 class="display-lg">Motifs</h2><p>Every kolam here is generated, not traced: a set of pulli (dots) goes in and the knotted line that encloses each dot comes out, so any size or shape of ornament belongs to the same hand. All SVG and CSS, coloured by tokens.</p></header>
  <div class="motifs">
    <div class="panel motif"><div class="stage">${use('k-divider', 'style="width:500px;height:51px"')}</div><div class="cap"><h3>Divider</h3><p>A braided row of pulli with a three-dot knot, running out to a double hairline. Sits under titles.</p></div></div>
    <div class="panel motif"><div class="stage"><div class="panel panel--framed" style="width:380px;height:210px;display:grid;place-items:center">${corners()}<span class="accent-italic" style="font-size:30px;color:var(--color-ink-muted)">Framed panel</span></div></div><div class="cap"><h3>Frame and corner</h3><p>Double rule, the inner one in gold, with a five-dot kolam knotted into each corner.</p></div></div>
    <div class="panel motif"><div class="stage"><div style="display:grid;gap:26px;justify-items:start"><div class="heading-row">${use('k-mark', 'class="heading-mark"')}<span class="label">Presiding deities</span></div><div class="heading-row">${use('k-mark', 'style="width:64px;height:64px"')}<span class="headline">Ashram festivals</span></div><div class="heading-row" style="gap:16px">${use('k-single', 'style="width:24px;height:24px"')}<span class="body-lg">List marker: a single pulli</span></div></div></div><div class="cap"><h3>Heading mark</h3><p>The smallest kolam, five dots. It announces a rubric label or a section head.</p></div></div>
    <div class="panel motif"><div class="stage"><div class="tex"><div class="paper">Sandal paper</div><div class="palm-leaf">Palm leaf</div><div class="temple-border"></div></div></div><div class="cap"><h3>Surface texture</h3><p>A gold pulli lattice over fine grain for the page; long fibres for rails; the temple border of a silk sari for edges.</p></div></div>
    <div class="panel motif"><div class="stage">${use('k-chapter', 'style="width:270px;height:270px"')}</div><div class="cap"><h3>Chapter-opening ornament</h3><p>A diamond kolam of twenty-five pulli. It grows by a ring for the title screen.</p></div></div>
    <div class="panel motif"><div class="stage"><figure class="plate plate--empty" style="width:400px;padding-bottom:16px"><div class="slot"><div class="well">${use('k-mark', 'style="width:40px;height:40px"')}<span class="label label--quiet">Photograph to come</span></div></div></figure></div><div class="cap"><h3>Media placeholder</h3><p>An empty plate: cross-hatched like an unprinted block, with the slot named.</p></div></div>
  </div>
</section>

<section>
  <header><span class="n">4</span><h2 class="display-lg">Components</h2><p>Sized for a finger at arm's length: buttons are 72 px tall, nothing interactive is under 64 px, and every label is real copy from the book.</p></header>
  <div class="components">
    <div class="stack">
      <div>
        <p class="demo-label">${use('k-single')}Card, with a primary touch target</p>
        <article class="panel panel--framed ccard">
          <figure class="plate"><img src="samples/ashram-jasmine.jpg" alt="A jasmine flower on a painted figure at Madhurapuri Ashram" width="1770" height="1029"></figure>
          <div class="foot">
            <p class="label">Chapter ${ashram.order}</p>
            <h3 class="headline">${esc(ashram.title)}</h3>
            <p class="standfirst">${esc(ashram.standfirst)}</p>
            <button class="btn btn--primary btn--round" aria-label="Open">${icon('i-next')}</button>
          </div>
        </article>
      </div>
      <div>
        <p class="demo-label">${use('k-single')}Stat counters</p>
        <div class="stats3">
          <div class="stat"><span class="num">${centres.length}</span><span class="what">centres in the directory</span></div>
          <div class="stat"><span class="num">${centres.filter((c) => c.country === 'India').length}</span><span class="what">in India</span></div>
          <div class="stat"><span class="num">${new Set(centres.map((c) => c.country)).size}</span><span class="what">countries</span></div>
        </div>
      </div>
    </div>
    <div class="stack">
      <div>
        <p class="demo-label">${use('k-single')}Touch buttons: primary, secondary, quiet, round; then the pressed states</p>
        <div class="buttons">
          <button class="btn btn--primary">Begin the journey${icon('i-next')}</button>
          <button class="btn btn--secondary">${icon('i-pin')}Centres on the map</button>
          <button class="btn btn--quiet">${icon('i-home')}Home</button>
          <button class="btn btn--secondary btn--round" aria-label="Closer">${icon('i-plus')}</button>
          <button class="btn btn--primary is-pressed">Begin the journey${icon('i-next')}</button>
          <button class="btn btn--secondary is-pressed">${icon('i-pin')}Centres on the map</button>
        </div>
      </div>
      <div>
        <p class="demo-label">${use('k-single')}Chapter header</p>
        <div class="chead">
          <div class="row">
            ${use('k-chapter')}
            <div>
              <p class="label">Chapter ${pathOfLove.order}</p>
              <h3 class="display-xl">${esc(pathOfLove.title)}</h3>
              <p class="standfirst">${esc(pathOfLove.standfirst)}</p>
            </div>
          </div>
        </div>
      </div>
      <div>
        <p class="demo-label">${use('k-single')}Detail panel: timings as the sun's arc, festivals as a ruled list</p>
        <section class="panel panel--framed detail" style="margin:0">
          ${corners()}
          <div>
            <div class="heading-row" style="margin-bottom:6px">${use('k-mark', 'class="heading-mark"')}<h3 class="label">Timings</h3></div>
            ${arc}
            <dl class="key">
              <div><span class="sw" style="background:var(--color-accent);box-shadow:0 0 0 1.500px var(--color-accent-strong)"></span><dt>${esc(kirtan.label)}</dt><dd>${esc(kirtan.hours)}</dd></div>
              <div><span class="sw" style="background:var(--color-highlight)"></span><dt>${esc(ekadasi.label)}</dt><dd>${esc(ekadasi.hours)}</dd></div>
              <div><span class="sw" style="box-shadow:inset 0 0 0 2px var(--color-highlight)"></span><dt>${esc(festivalDays.label)}</dt><dd>${esc(festivalDays.hours)}</dd></div>
            </dl>
          </div>
          <div>
            <div class="heading-row">${use('k-mark', 'class="heading-mark"')}<h3 class="label">Ashram festivals</h3></div>
            <ul class="festivals">${place.festivals.map((x) => `<li>${use('k-single')}<span>${esc(x.name)}${x.detail ? `<em>${esc(x.detail)}</em>` : ''}</span></li>`).join('')}</ul>
          </div>
        </section>
      </div>
    </div>
  </div>
  <div style="margin-top:48px">
    <p class="demo-label">${use('k-single')}Timeline fragment</p>
    <ol class="timeline">${events.map((e) => `<li><span class="year">${e.year}</span><span class="when">${e.when}</span><span class="body">${esc(e.title)}</span><span class="body muted">${esc(e.where)} &middot; p. ${e.page}</span></li>`).join('')}</ol>
  </div>
</section>

<section>
  <header><span class="n">5</span><h2 class="display-lg">In use</h2><p>The two sample screens, each built at exactly 1920 &times; 1080 from the same tokens: <b>screen.html</b> and <b>map.html</b>.</p></header>
  <div class="shots">
    <figure class="plate"><img src="screen.png" alt="Sample screen: Bhagavata Bhavanam" width="1920" height="1080"><figcaption><span>A chapter page: Bhagavata Bhavanam</span><span class="src">screen.html</span></figcaption></figure>
    <figure class="plate"><img src="map.png" alt="Sample map: centres in India" width="1920" height="1080"><figcaption><span>The map as a hand-coloured atlas plate</span><span class="src">map.html</span></figcaption></figure>
  </div>
</section>

<section class="risk">
  <div class="panel panel--framed">${corners()}<p class="label">What makes it distinct</p><p class="body-lg">Colour is treated as pigment on paper, not as interface chrome: one saffron, one kumkum, one gold, used the way a scribe uses rubric and gilding. The ornament is real kolam geometry, generated from dots, so it scales from a list marker to a title page without ever becoming clip art.</p></div>
  <div class="panel panel--framed">${corners()}<p class="label">The main risk</p><p class="body-lg">Refinement can read as quiet. On a large screen across a bright hall, fine gold line work and a high-contrast display serif lose presence before bolder directions do, and a page of ivory depends on strong photographs to carry the joy.</p></div>
</section>

</div>
</body>
</html>
`;

writeFileSync(join(here, 'index.html'), html);
console.log('index.html');
