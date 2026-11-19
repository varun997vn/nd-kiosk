/**
 * Writes index.html, the moodboard page. Swatches and contrast figures are read
 * from tokens.css, so the board cannot drift from the tokens.
 *
 *   node docs/moodboards/sanctum-lamplight/tools/build-board.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MANTRA, corners, head, rule, sprite, use, weave } from './motifs.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(join(here, '..', 'tokens.css'), 'utf8');

function block(selector) {
  const start = tokensCss.indexOf(selector + ' {');
  const end = tokensCss.indexOf('\n}', start);
  const t = {};
  for (const m of tokensCss.slice(start, end).matchAll(/(--[\w-]+):\s*([^;]+);/g)) t[m[1]] = m[2].trim();
  return t;
}
const T = block(':root');
const HC = { ...T, ...block(":root[data-contrast='high']") };

const rgb = (v) => {
  if (v.startsWith('#')) {
    const n = parseInt(v.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return v.match(/\d+/g).slice(0, 3).map(Number);
};
const lum = (v) => {
  const [r, g, b] = rgb(v).map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return ((hi + 0.05) / (lo + 0.05)).toFixed(1) + ':1';
};
const c = (name, set = T) => set[`--${name}`];
const worst = (fg, set = T) =>
  ['color-surface', 'color-surface-raised', 'color-surface-sunk', 'color-surface-tint']
    .map((s) => parseFloat(ratio(c(fg, set), c(s, set))))
    .sort((a, b) => a - b)[0]
    .toFixed(1) + ':1';

const swatch = (token, name, note) => {
  const v = c(token);
  const light = lum(v) > 0.25;
  return `<div class="sw"><div class="chip" style="background:var(--${token});color:${light ? 'var(--color-on-accent)' : 'var(--color-ink)'}"><span>${v.startsWith('#') ? v.toUpperCase() : v}</span></div>
  <div class="sw-name">${name}</div><code>${token.replace('color-', '')}</code><div class="sw-note">${note}</div></div>`;
};

const groups = [
  ['Sanctum walls', 'Surfaces. Every dark is a maroon or an umber from the book; none is neutral black.', [
    ['color-surface', 'Sanctum maroon', `ink on it ${ratio(c('color-ink'), c('color-surface'))}`],
    ['color-surface-raised', 'Rosewood', `ink on it ${ratio(c('color-ink'), c('color-surface-raised'))}`],
    ['color-surface-sunk', 'Lamplit stone', `ink on it ${ratio(c('color-ink'), c('color-surface-sunk'))}`],
    ['color-surface-tint', 'Stone by the lamp', `ink on it ${ratio(c('color-ink'), c('color-surface-tint'))}`],
    ['color-line', 'Mortar line', 'hairline dividers'],
    ['color-line-strong', 'Dull brass rule', `${worst('color-line-strong')} worst case, non-text`],
  ]],
  ['Lamplit ink', 'Text. Cream, never pure white, so the screen does not flare in a bright hall.', [
    ['color-ink', 'Sandal cream', `${worst('color-ink')} on the lightest surface`],
    ['color-ink-muted', 'Aged parchment', `${worst('color-ink-muted')} on the lightest surface`],
    ['color-ink-faint', 'Incense ash', `${worst('color-ink-faint')}; decoration only`],
    ['color-accent-ink', 'Gold leaf', `${worst('color-accent-ink')} on the lightest surface`],
    ['color-on-accent', 'Wick black-maroon', `${ratio(c('color-on-accent'), c('color-accent-strong'))} on accent-strong`],
    ['color-scrim', 'Sanctum shadow', 'ink on it over a white photo 12.8:1'],
  ]],
  ['Brass and flame', 'Accents. Brass for what can be touched, kumkum flame for what is selected.', [
    ['color-accent', 'Polished brass', 'fills only, never text'],
    ['color-accent-strong', 'Brass in full light', 'primary button fill'],
    ['color-highlight', 'Kumkum flame', `${worst('color-highlight')}; selection, badges`],
    ['color-ornament', 'Antique gold', `${worst('color-ornament')}; motif line work`],
    ['color-nature', 'Tulsi leaf', `${worst('color-nature')}; nature and service`],
  ]],
  ['The dark jewel', 'Map. Maroon sea, umber land, India in lit bronze, centres as points of light.', [
    ['map-space', 'Space', 'behind the globe'],
    ['map-ocean', 'Ocean', `label on it ${ratio(c('map-label'), c('map-ocean'))}`],
    ['map-land', 'Other countries', `label on it ${ratio(c('map-label'), c('map-land'))}`],
    ['map-india', 'India', `label on it ${ratio(c('map-label'), c('map-india'))}`],
    ['map-region', 'Focused state', `label on it ${ratio(c('map-label'), c('map-region'))}`],
    ['map-india-outline', "India's boundary", `${ratio(c('map-india-outline'), c('map-ocean'))} on ocean`],
    ['map-border-minor', 'State borders', 'drawn at 85% on India'],
    ['map-pin', 'A centre', `${ratio(c('map-pin'), c('map-india'))} on India`],
    ['map-pin-active', 'Selected centre', `${ratio(c('map-pin-active'), c('map-region'))} on focused state`],
    ['map-arc', 'Arcs from India', `${ratio(c('map-arc'), c('map-ocean'))} on ocean`],
  ]],
];

const hcStrip = ['color-surface', 'color-surface-raised', 'color-surface-sunk', 'color-surface-tint', 'color-line', 'color-line-strong', 'color-ink', 'color-ink-muted', 'color-accent-ink', 'color-accent-strong', 'color-highlight', 'color-nature']
  .map((t) => `<div class="hc-chip" style="background:${c(t, HC)}" title="${t}"><span style="color:${lum(c(t, HC)) > 0.25 ? '#000' : '#fff'}">${t.replace('color-', '')}<br>${c(t, HC).toUpperCase()}</span></div>`)
  .join('');

const css = `
  body { width: 1920px; overflow-x: hidden; }
  section { overflow: clip; }
  section { padding: 84px 96px; position: relative; }
  section + section { border-top: 1px solid var(--color-line); }
  .sec-head { display: grid; grid-template-columns: 420px 1fr; column-gap: 64px; align-items: end; margin-bottom: 48px; }
  .sec-head .label { display: flex; gap: 12px; align-items: center; margin-bottom: 10px; }
  .sec-head p { color: var(--color-ink-muted); font-size: var(--text-body-lg); max-width: 900px; }

  .mast { min-height: 1000px; padding-top: 96px; display: grid; grid-template-columns: 1fr 800px; column-gap: 88px; align-items: center; --lamp-x: 74%; --lamp-y: 46%; }
  .mast h1 { font-family: var(--font-display); font-size: 148px; line-height: 0.94; font-weight: 560; letter-spacing: -0.02em; margin: 18px 0 30px; }
  .mast .idea { font-family: var(--font-display); font-size: 37px; line-height: 1.26; font-weight: 420; color: var(--color-ink); max-width: 800px; }
  .mast .idea em { font-style: normal; color: var(--color-accent-ink); }
  .tenets { display: grid; grid-template-columns: repeat(3, 1fr); gap: 34px; margin-top: 52px; }
  .tenets div { border-top: 2px solid var(--color-ornament); padding-top: 16px; }
  .tenets b { display: block; font-family: var(--font-display); font-size: var(--text-title); font-weight: 540; color: var(--color-accent-ink); margin-bottom: 6px; }
  .tenets p { color: var(--color-ink-muted); line-height: 1.4; }
  .mast figure .caption { margin-top: 22px; justify-content: space-between; }

  .pal { display: grid; grid-template-columns: 420px 1fr; column-gap: 64px; padding: 30px 0; border-top: 1px solid var(--color-line); }
  .pal h3 { margin-bottom: 8px; }
  .pal > div > p { color: var(--color-ink-muted); max-width: 380px; }
  .sws { display: grid; grid-template-columns: repeat(6, 1fr); gap: 18px 18px; }
  .chip { height: 118px; border-radius: var(--radius-sm); border: 1px solid var(--color-line-strong); display: flex; align-items: flex-end; padding: 10px 12px; font-size: 18px; font-weight: 600; letter-spacing: 0.04em; box-shadow: var(--shadow-1); }
  .sw-name { margin-top: 10px; font-weight: 600; font-size: 21px; line-height: 1.2; }
  .sw code { font-family: var(--font-body); font-size: 18px; color: var(--color-accent-ink); }
  .sw-note { font-size: 18px; color: var(--color-ink-muted); line-height: 1.3; }
  .hc { margin-top: 34px; display: grid; grid-template-columns: 420px 1fr; column-gap: 64px; padding-top: 30px; border-top: 1px solid var(--color-line); }
  .hc-row { display: grid; grid-template-columns: repeat(12, 1fr); border: 2px solid var(--color-line-strong); border-radius: var(--radius-sm); overflow: hidden; }
  .hc-chip { height: 118px; display: flex; align-items: flex-end; padding: 8px; }
  .hc-chip span { font-size: 18px; line-height: 1.15; font-weight: 600; word-break: break-word; }

  .type { display: grid; grid-template-columns: 1fr 560px; column-gap: 80px; }
  .spec { display: grid; grid-template-columns: 190px 1fr; column-gap: 24px; align-items: baseline; padding: 20px 0; border-top: 1px solid var(--color-line); }
  .spec small { font-size: 18px; color: var(--color-ink-muted); line-height: 1.3; }
  .spec small b { display: block; color: var(--color-accent-ink); font-weight: 600; }
  .faces .panel { padding: 30px 34px; margin-bottom: 26px; }
  .faces .big { font-size: 132px; line-height: 1; color: var(--color-accent-ink); }
  .faces .abc { margin-top: 10px; font-size: 25px; line-height: 1.4; color: var(--color-ink); word-spacing: 0.2em; }
  .mantra { font-family: var(--font-accent); font-weight: 600; font-size: 25px; line-height: 1.75; letter-spacing: 0.14em; color: var(--color-accent-ink); text-align: center; }

  .motifs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; }
  .motif { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
  .motif .show { height: 300px; display: grid; place-items: center; position: relative; isolation: isolate; background: var(--color-surface); border-bottom: 1px solid var(--color-line); }
  .motif .txt { padding: 22px 28px 26px; }
  .motif .rule svg { width: 198px; height: 54px; }
  .motif .rule::before, .motif .rule::after { height: 3px; }
  .motif .txt p { color: var(--color-ink-muted); margin-top: 4px; line-height: 1.4; }

  .comp { display: grid; grid-template-columns: 300px 1fr; column-gap: 64px; padding: 44px 0; border-top: 1px solid var(--color-line); align-items: start; }
  .comp > div:first-child p { color: var(--color-ink-muted); margin-top: 8px; line-height: 1.4; }
  .btn-row { display: flex; flex-wrap: wrap; gap: 24px; align-items: center; }
  .cards { display: grid; grid-template-columns: 430px 430px 430px; gap: 30px; align-items: stretch; }
  .card .placeholder { height: 285px; border-width: 0 0 2px 0; border-radius: 0; }
  .card .placeholder svg { width: 180px; height: 135px; }
  .card .placeholder code { position: absolute; left: 14px; bottom: 10px; font-family: var(--font-body); font-size: 18px; color: var(--color-ink-muted); }
  .chapter-head { padding: 44px 52px; display: grid; grid-template-columns: 200px 1fr; column-gap: 40px; align-items: center; isolation: isolate; overflow: hidden; position: relative; }
  .chapter-head .lampbox { position: relative; }
  .chapter-head .lampbox svg { width: 200px; height: 275px; }
  .chapter-head .no { font-family: var(--font-display); font-size: 31px; color: var(--color-accent-ink); letter-spacing: 0.08em; }
  .detail-demo { width: 720px; padding: 34px 38px 34px; }
  .rows-t { margin-top: 18px; }
  .rows-t div { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; padding: 13px 0; border-top: 1px solid var(--color-line); font-size: var(--text-body); }
  .rows-t div b { color: var(--color-accent-ink); font-weight: 600; text-align: right; }
  .two { display: flex; gap: 40px; align-items: flex-start; }
  .stat-demo { display: flex; gap: 0; }
  .stat-demo .stat { padding: 30px 44px; min-width: 280px; }
  .stat-demo .stat + .stat { border-left: 1px solid var(--color-line); }
  .shots { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
  .shots img { width: 100%; height: auto; display: block; }
  .shots figcaption { margin-top: 16px; }
  footer { padding: 40px 96px 72px; color: var(--color-ink-muted); font-size: var(--text-label); }
`;

const html = `${head('Sanctum Lamplight: moodboard, direction B', css)}
<body>
${sprite}

<section class="mast sanctum">
  ${weave({ opacity: 0.07, fade: 'linear-gradient(to bottom, #000 0, transparent 22%, transparent 90%, #000 100%)' })}
  <div>
    <div class="label" style="display:flex;gap:12px;align-items:center">${use('m-flame', 'mark')}In the Path of Love &nbsp;·&nbsp; Moodboard, direction B</div>
    <h1>Sanctum<br>Lamplight</h1>
    <p class="idea">The kiosk is the inner sanctum at the hour of the evening lamp: <em>maroon darkness taken from the book's own pages, brass and gold lit by oil flame,</em> and every photograph glowing like a shrine.</p>
    <div class="tenets">
      <div><b>Dark, but never black</b><p>Every surface is a maroon or an umber. Nothing mirrors the hall, and nothing reads as a screen that is switched off.</p></div>
      <div><b>Light is the hierarchy</b><p>What matters is what the lamp falls on: the photograph first, then gold, then cream text.</p></div>
      <div><b>The Name is the fabric</b><p>The Mahamantra runs through the walls as a woven texture, as it does on the book's divider pages.</p></div>
    </div>
  </div>
  <figure>
    <div class="shrine corners">${corners()}<img src="samples/premika-varadan.jpg" width="1500" height="1000" alt="Madhuri Sakhi sametha Sri Premika Varadan, adorned with garlands of jasmine and rose."></div>
    <figcaption class="caption"><b>Madhuri Sakhi Sametha Sri Premika Varadan</b><span class="source">Book page 8</span></figcaption>
  </figure>
</section>

<section>
  <div class="sec-head"><div><div class="label">${use('m-flame', 'mark')}Palette</div><h2 class="display-lg">Maroon, brass and flame</h2></div>
  <p>The darks start from the book's maroons, #651001 and #400502, and its browns. Contrast figures are WCAG ratios measured by tools/contrast.mjs; text tokens are quoted against the lightest surface they can land on.</p></div>
  ${groups
    .map(([name, note, items]) => `<div class="pal"><div><h3 class="title">${name}</h3><p>${note}</p></div><div class="sws">${items.map((i) => swatch(...i)).join('')}</div></div>`)
    .join('\n  ')}
  <div class="hc"><div><h3 class="title">High-contrast set</h3><p class="muted" style="max-width:380px">The same roles, pushed apart: near-black maroon, white ink, bright rules. Texture and glow switch off.</p></div><div class="hc-row">${hcStrip}</div></div>
</section>

<section>
  <div class="sec-head"><div><div class="label">${use('m-flame', 'mark')}Type</div><h2 class="display-lg">A soft serif and an Indian sans</h2></div>
  <p>Fraunces, softened, for headings: old-style warmth with rounded terminals, like letters worn into brass. Mukta for everything read at length: an open humanist sans from Ek Type, sturdy enough for glare at two metres. Nothing is set below 18 px, and no text weight is lighter than regular.</p></div>
  <div class="type">
    <div>
      <div class="spec"><small><b>display-xl</b>84 / 86 Fraunces 560</small><div class="display-xl">Bhagavata Bhavanam</div></div>
      <div class="spec"><small><b>display-lg</b>60 / 65 Fraunces 560</small><div class="display-lg">Madhurapuri Ashram</div></div>
      <div class="spec"><small><b>headline</b>42 / 48 Fraunces 560</small><div class="headline">Doorways to the Divine Name</div></div>
      <div class="spec"><small><b>title</b>31 / 38 Fraunces 520</small><div class="title gold">The ashram satsang hall</div></div>
      <div class="spec"><small><b>body-lg</b>25 / 36 Mukta 400</small><div class="body-lg">A hall of incessant Mahamantra kirtan, where devotees have chanted from 6 am to 6 pm every day since 8 November 2006.</div></div>
      <div class="spec"><small><b>body</b>22 / 32 Mukta 400</small><div class="body">Aptly named by Sri Swamiji, Bhagavata Bhavanam, the ashram satsang hall, is a place for incessant Mahamantra kirtan and satsangs. <span class="muted">Secondary text is set in ink-muted, like this.</span></div></div>
      <div class="spec"><small><b>label</b>19 / 25 Mukta 600, tracked</small><div class="label">Darshan on Ekadasi &nbsp;·&nbsp; Book page 12</div></div>
    </div>
    <div class="faces">
      <div class="panel"><div class="label">Display and accent &nbsp;·&nbsp; Fraunces Soft</div><div class="display-xl big">Aa Śr</div><div class="abc" style="font-family:var(--font-display)">Śrī Kṛṣṇa · Rādhā Rāṇī · Bhāgavata<br>ā ī ū ṛ ṇ ś ṣ ṭ ḍ ḥ ṃ ñ &nbsp; 0123456789</div></div>
      <div class="panel"><div class="label">Body and interface &nbsp;·&nbsp; Mukta</div><div class="big" style="font-weight:600;font-size:120px">Aa Śr</div><div class="abc">Nāma saṅkīrtana · Tiruvaṇṇāmalai<br>ā ī ū ṛ ṅ ṇ ś ṣ ṭ ḍ ḥ ṃ ñ &nbsp; 0123456789</div></div>
      <div class="panel"><div class="label" style="text-align:center;margin-bottom:10px">The Mahamantra, in the accent setting</div><div class="mantra">${[0, 4, 8, 12].map((i) => MANTRA.split(' ').slice(i, i + 4).join(' ')).join('<br>')}</div></div>
    </div>
  </div>
</section>

<section>
  <div class="sec-head"><div><div class="label">${use('m-flame', 'mark')}Motifs</div><h2 class="display-lg">Drawn from the lamp</h2></div>
  <p>Six motifs, all SVG or CSS in token colours. Each comes from an object in the sanctum: the flame, the bowl lamp, the standing lamp, the plinth, the arch of flames behind the deity, and the chanted Name.</p></div>
  <div class="motifs">
    <div class="panel motif"><div class="show"><div style="width:74%">${rule()}</div></div><div class="txt"><h3 class="title">Divider: the agal vilakku</h3><p>A small bowl lamp between two strings of beads; the rules fade out like light along a wall.</p></div></div>
    <div class="panel motif"><div class="show"><div class="shrine corners" style="width:300px;height:170px;display:grid;place-items:center">${corners()}<span class="label">Frame</span></div></div><div class="txt"><h3 class="title">Frame: the stepped plinth</h3><p>Corners step in three courses like the moulding of a temple base. They sit outside the picture, never over it.</p></div></div>
    <div class="panel motif"><div class="show"><div style="display:flex;align-items:center;gap:18px">${use('m-flame', '', 'style="width:36px;height:48px"')}<span class="headline">Ashram festivals</span></div></div><div class="txt"><h3 class="title">Heading mark: one flame</h3><p>Stands before a heading, a kicker or the book's name. Also the lit bead on a timeline.</p></div></div>
    <div class="panel motif"><div class="show">${weave({ opacity: 0.2 })}</div><div class="txt"><h3 class="title">Texture: the woven Mahamantra</h3><p>The book's divider page, set in alternate offset rows like a weave. Used at 5 to 11 percent; shown here at 20.</p></div></div>
    <div class="panel motif"><div class="show">${use('m-lamp', '', 'style="width:200px;height:275px"')}</div><div class="txt"><h3 class="title">Chapter opening: the kuthuvilakku</h3><p>The standing brass lamp with its rings of light. One per chapter opening; the rings can breathe slowly.</p></div></div>
    <div class="panel motif"><div class="show"><div class="placeholder" style="width:76%;height:76%">${use('m-niche', '', 'style="width:200px;height:150px"')}<code style="position:absolute;left:12px;bottom:8px;font-family:var(--font-body);font-size:18px">gokulam-goshala-cows</code></div></div><div class="txt"><h3 class="title">Empty media slot: the unlit niche</h3><p>A niche under an arch of flames with the lamp not yet lit, and the slot id. Plainly a placeholder, never mistaken for content.</p></div></div>
  </div>
</section>

<section>
  <div class="sec-head"><div><div class="label">${use('m-flame', 'mark')}Components</div><h2 class="display-lg">Things to touch</h2></div>
  <p>Whatever can be touched is brass: a filled plate for the main action, a brass outline for the others. Whatever is only read stays cream on maroon. Touch targets are 64 px or more; these buttons are 72.</p></div>

  <div class="comp"><div><h3 class="title">Buttons</h3><p>Primary, secondary, pressed, and round controls.</p></div>
    <div class="btn-row">
      <button class="btn btn-primary">Begin the journey ${use('i-next')}</button>
      <button class="btn btn-primary"><span class="stack"><small>Next place</small>Madhuvanam</span>${use('i-next')}</button>
      <button class="btn btn-secondary">${use('i-book')}Read the story</button>
      <button class="btn btn-secondary btn-pressed">${use('i-pin')}Find on the map</button>
      <button class="btn btn-icon" aria-label="Enlarge">${use('i-expand')}</button>
      <button class="btn btn-icon" aria-label="Close">${use('i-close')}</button>
    </div>
  </div>

  <div class="comp"><div><h3 class="title">Chapter header</h3><p>Opens each of the seven chapters. The lamp is the only large ornament on the screen.</p></div>
    <div class="panel chapter-head sanctum" style="--lamp-x:12%;--lamp-y:50%">
      ${weave({ opacity: 0.06, fade: 'linear-gradient(to left, #000 0, transparent 60%)' })}
      <div class="lampbox">${use('m-lamp')}</div>
      <div>
        <div class="no">Chapter 2 of 7</div>
        <h3 class="display-xl" style="margin:6px 0 14px">Madhurapuri Ashram</h3>
        <p class="body-lg" style="max-width:820px">An abode of bliss at Maharanyam, on the outskirts of Chennai.</p>
        <div style="margin-top:26px;max-width:820px">${rule('left')}</div>
      </div>
    </div>
  </div>

  <div class="comp"><div><h3 class="title">Cards</h3><p>The photograph is the lit part; the title sits on a plate beneath it, never over a face. An empty slot shows the unlit niche.</p></div>
    <div class="cards">
      <div class="card"><img src="samples/bhagavata-bhavanam-hall.jpg" width="732" height="486" alt="The satsang hall of Bhagavata Bhavanam."><div class="card-body"><div class="label">Place 2 of 8</div><h4 class="title">Bhagavata Bhavanam</h4><p class="muted">The ashram satsang hall</p><div class="card-foot">Open ${use('i-next')}</div></div></div>
      <div class="card"><div class="placeholder">${use('m-niche')}<code>madhuvanam-kutir-sri-swamiji</code></div><div class="card-body"><div class="label">Place 3 of 8</div><h4 class="title">Madhuvanam</h4><p class="muted">Sri Swamiji's Kutir</p><div class="card-foot">Open ${use('i-next')}</div></div></div>
      <div class="card"><img src="samples/premika-varadan.jpg" width="1500" height="1000" alt="Madhuri Sakhi sametha Sri Premika Varadan."><div class="card-body"><div class="label">Presiding deities</div><h4 class="title">Madhuri Sakhi sametha Sri Premika Varadan</h4><p class="muted">Sri Krishna-Sri Radha Rani</p><div class="card-foot">Open ${use('i-next')}</div></div></div>
    </div>
  </div>

  <div class="comp"><div><h3 class="title">Stat counter</h3><p>A number in gold, its unit in cream, and where the book says it. Counts up once when it comes into view.</p></div>
    <div style="display:flex">
      <div class="panel stat-demo">
        <div class="stat"><div class="k" style="margin:0 0 6px">Chanted every day since</div><div class="v">2006</div><div class="u">8 November</div><div class="k">Bhagavata Bhavanam, book page 12</div></div>
        <div class="stat"><div class="k" style="margin:0 0 6px">At Gokulam, about</div><div class="v">80</div><div class="u">cows and calves</div><div class="k">The ashram goshala, book page 10</div></div>
      </div>
    </div>
  </div>

  <div class="comp"><div><h3 class="title">Detail panel</h3><p>Timings are drawn on a line of the day; festivals hang as beads on a thread. Facts keep their page reference.</p></div>
    <div class="two">
      <div class="panel detail-demo">
        <div class="label">Madhurapuri Ashram &nbsp;·&nbsp; Maharanyam</div>
        <h4 class="headline" style="margin-top:6px">Bhagavata Bhavanam</h4>
        <p class="title gold" style="margin-top:2px">The ashram satsang hall</p>
        <div class="rows-t">
          <div><span>Mahamantra kirtan</span><b>6 am to 6 pm, every day</b></div>
          <div><span>Darshan on Ekadasi</span><b>8 am to 10 am</b></div>
          <div><span>Darshan on festival days</span><b>As per schedule</b></div>
        </div>
        <div class="day" style="margin-top:8px">
          <div class="day-track" style="height:18px"><div class="day-band kirtan" style="left:25%;width:50%"></div><div class="day-band darshan" style="left:33.333%;width:8.333%;top:3px;bottom:3px"></div></div>
          <div class="day-axis"><span style="left:0">Midnight</span><span style="left:25%">6 am</span><span style="left:50%">Noon</span><span style="left:75%">6 pm</span><span style="left:100%">Midnight</span></div>
        </div>
        <div style="display:flex;gap:16px;margin-top:26px"><button class="btn btn-primary" style="flex:1">${use('i-pin')}Find on the map</button><button class="btn btn-secondary">${use('i-book')}Read the story</button></div>
      </div>
      <div class="panel" style="padding:34px 38px;flex:1">
        <div class="panel-head">${use('m-flame', 'mark')}<h4 class="title">Ashram festivals</h4><span class="source" style="margin-left:auto">Book page 12</span></div>
        <ul class="garland" style="margin-top:18px;grid-template-rows:repeat(5,auto);grid-auto-flow:column;row-gap:10px">
          <li>All Vaishnava Ekadasis</li><li>Vasantotsavam</li><li>Ram Navami</li><li>Guru Poornima</li><li class="major">Brahmotsavam <i>Janmashtami</i></li>
          <li>Radhashtami</li><li>Navaratri</li><li>Sri Swamiji's Thirunakshatram</li><li>Adhyayana Utsavam</li>
        </ul>
      </div>
    </div>
  </div>

  <div class="comp"><div><h3 class="title">Timeline</h3><p>Dated events from the book, each a lamp on a brass thread; the current one burns in the highlight colour.</p></div>
    <div class="timeline">
      <div class="ev"><div class="yr">1995</div><div class="dt">12 June &nbsp;·&nbsp; page 40</div><div class="tx">Sri Sandeepani Gurukulam, Madhurapuri inaugurated</div></div>
      <div class="ev now"><div class="yr">2006</div><div class="dt">8 November &nbsp;·&nbsp; page 12</div><div class="tx">Daily Mahamantra chanting commenced</div></div>
      <div class="ev"><div class="yr">2007</div><div class="dt">26 September &nbsp;·&nbsp; page 19</div><div class="tx">Chaitanya Kuteeram inaugurated by Paranur Mahatma Sri Sri Krishna Premi Maharaj</div></div>
      <div class="ev"><div class="yr">2014</div><div class="dt">3 August &nbsp;·&nbsp; page 21</div><div class="tx">YogiRamsuratkumar Nama Ashram established</div></div>
    </div>
  </div>
</section>

<section>
  <div class="sec-head"><div><div class="label">${use('m-flame', 'mark')}Sample screens</div><h2 class="display-lg">At 1920 by 1080</h2></div>
  <p>A chapter opening and the map, both built from the repository's real content and geodata. Open screen.html and map.html for the full-size pages.</p></div>
  <div class="shots">
    <figure><div class="shrine"><img src="screen.png" width="1920" height="1080" alt="Sample screen: Bhagavata Bhavanam chapter opening."></div><figcaption class="caption"><b>screen.html</b> Bhagavata Bhavanam, Madhurapuri Ashram</figcaption></figure>
    <figure><div class="shrine"><img src="map.png" width="1920" height="1080" alt="Sample map: South Asia with centres as points of light."></div><figcaption class="caption"><b>map.html</b> The dark jewel: India lit, centres as lamps</figcaption></figure>
    <figure><div class="shrine"><img src="screen-high-contrast.png" width="1920" height="1080" alt="The sample screen in the high-contrast set."></div><figcaption class="caption"><b>High contrast</b> The same screen with data-contrast="high"</figcaption></figure>
    <div class="panel" style="padding:36px 40px;align-self:start">
      <h3 class="title">Main risk</h3>
      <p class="body-lg" style="margin-top:10px">A dark screen in a daylit hall. The palette is built against it (maroon rather than black, cream ink at 11:1 or more, no thin type), but it must be tried on the real display in the real hall before this direction is chosen.</p>
    </div>
  </div>
</section>

<footer>Sanctum Lamplight &nbsp;·&nbsp; direction B of three &nbsp;·&nbsp; Fraunces and Mukta under the SIL Open Font License &nbsp;·&nbsp; photographs from the book, pages 8 and 12</footer>
</body>
</html>
`;

writeFileSync(join(here, '..', 'index.html'), html);
console.log('index.html');
