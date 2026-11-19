/**
 * Writes screen.html: the Bhagavata Bhavanam chapter opening at 1920x1080.
 * Copy is the text of content/en/features/madhurapuri-ashram/bhagavata-bhavanam.yaml
 * and content/en/chapters.yaml, transcribed below (the moodboard has no YAML
 * loader; the real screen reads the built content).
 *
 *   node docs/moodboards/sanctum-lamplight/tools/build-screen.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { corners, head, sprite, use, weave } from './motifs.mjs';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'screen.html');

export const chapters = [
  ['The Master and the Name', 'Institutions and activities inspired by HH Maharanyam Sri Sri Muralidhara Swamiji.'],
  ['Madhurapuri Ashram', 'An abode of bliss at Maharanyam, on the outskirts of Chennai.'],
  ['Institutions', 'Temples, ashrams and places of learning, from Kanyakumari to Vrindavan.'],
  ['Activities', 'Protecting heritage, teaching the Vedas, and caring for people, animals and the land.'],
  ['Namadwaars', 'Doorways to the Divine Name, in India and around the globe.'],
  ['The Path of Love', 'Bhagavata Dharma, lived through utsavs, satsangs and prayer.'],
  ['Join in', 'Read, listen, visit and contribute.'],
];

export function rail(active) {
  return `<nav class="rail">
    ${weave({ opacity: 0.11, fade: 'linear-gradient(to top, #000 0, #000 8%, transparent 15%)' })}
    <div class="rail-head label">The journey</div>
    ${chapters
      .map(([t, s], i) => {
        const cls = i === active ? 'active' : i < active ? 'done' : '';
        return `<a class="rail-item ${cls}"><span class="n">${i + 1}</span><span class="t">${t}</span>${
          i === active ? `<span class="s">${s}</span>` : use('i-chev', 'chev')
        }</a>`;
      })
      .join('\n    ')}
  </nav>`;
}

export function topbar(where) {
  return `<header class="topbar">
    <div class="brand">${use('m-flame', 'mark')}In the Path of Love</div>
    <div class="where">${where}</div>
    <div class="tools">
      <button class="tool">${use('i-home')}Home</button>
      <button class="tool">${use('i-globe')}Map</button>
      <button class="tool">${use('i-contrast')}Contrast</button>
    </div>
  </header>`;
}

export const shell = `
  html, body { width: 1920px; height: 1080px; overflow: hidden; }
  body { display: grid; grid-template: var(--topbar-height) 1fr / 348px 1fr; }
  .topbar { grid-column: 1 / -1; }
`;

const css = `${shell}
  main { --lamp-x: 27%; --lamp-y: 30%; padding: 30px var(--space-edge) 22px 52px; display: grid; grid-template-rows: 508px 1fr 72px; row-gap: 26px; min-height: 0; }

  .opening { display: grid; grid-template-columns: 680px 1fr; column-gap: 58px; min-height: 0; }
  .hero { position: relative; align-self: start; }
  .hero .shrine { width: 680px; }
  .hero figcaption { margin-top: 18px; }
  .hero .enlarge { position: absolute; right: 22px; top: 370px; background: var(--color-scrim); border-color: var(--color-accent); color: var(--color-ink); }

  .words { display: flex; flex-direction: column; min-width: 0; }
  .kicker { display: flex; align-items: center; gap: 12px; }
  .kicker .sep { width: 5px; height: 5px; border-radius: 50%; background: var(--color-ornament); }
  .words h1 { margin-top: 8px; line-height: 0.98; }
  .words .sub { margin-top: 12px; font-family: var(--font-display); font-size: var(--text-title); font-weight: 420; color: var(--color-accent-ink); }
  .words .standfirst { margin-top: 14px; }
  .facts { margin-top: auto; display: grid; grid-template-columns: 186px 1fr; column-gap: 24px; align-items: center; padding-top: 16px; border-top: 1px solid var(--color-line); }
  .facts .shrine { padding: 6px; box-shadow: var(--shadow-2); }
  .facts dl { display: grid; row-gap: 12px; }
  .facts dt { font-size: 18px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--color-accent-ink); }
  .facts dd { font-size: 23px; line-height: 1.25; font-weight: 500; }

  .lower { display: grid; grid-template-columns: 1fr 590px; column-gap: 26px; min-height: 0; }
  .lower .panel { padding: 20px 28px 16px; display: flex; flex-direction: column; min-height: 0; }
  .schedule { display: grid; grid-template-columns: 238px 1fr; column-gap: 30px; flex: 1; margin-top: 14px; min-height: 0; }
  .schedule .stat { padding-right: 26px; border-right: 1px solid var(--color-line); display: flex; flex-direction: column; justify-content: center; }
  .rows { display: grid; grid-template-columns: 1fr; align-content: space-between; }
  .day-cap { font-size: 21px; font-weight: 500; line-height: 1.2; } .day-cap b { color: var(--color-accent-ink); font-weight: 600; margin-left: 10px; }
  .day-track { height: 16px; margin-top: 7px; }
  .day-band { border-radius: 8px; }
  .routine { margin-left: auto; color: var(--color-ink-muted); font-size: 21px; }
  .routine b { color: var(--color-ink); font-weight: 600; }
  .garland { margin-top: 8px; padding-bottom: 6px; flex: 1; grid-template-columns: 1.12fr 1fr; grid-template-rows: repeat(5, 1fr); grid-auto-flow: column; }
  .garland li { font-size: 21px; } .garland li i { display: block; margin: 0; font-size: 18px; line-height: 1.1; }
  .garland li { min-height: 0; }
  .words { position: relative; } .words .lamp { position: absolute; right: 0; top: 36px; width: 176px; height: 242px; }
  .facts dd span { display: block; }
  .garland li span { display: block; }

  .actions { display: flex; align-items: center; gap: 20px; }
  .actions .mid { margin: 0 auto; display: flex; align-items: center; gap: 18px; color: var(--color-ink-muted); font-size: 21px; font-weight: 500; }
`;

// 24-hour day line: position in percent from an hour.
const at = (h) => `${((h / 24) * 100).toFixed(3)}%`;

const html = `${head('Bhagavata Bhavanam: Sanctum Lamplight sample screen', css)}
<body>
${sprite}
${topbar('Chapter 2 &nbsp;·&nbsp; Madhurapuri Ashram')}
${rail(1)}
<main class="sanctum">
  ${weave({ opacity: 0.045, fade: 'radial-gradient(ellipse 70% 80% at 100% 0%, #000 0, transparent 75%)' })}

  <section class="opening">
    <figure class="hero">
      <div class="shrine corners">
        ${corners()}
        <img src="samples/bhagavata-bhavanam-hall.jpg" width="732" height="486" alt="The satsang hall of Bhagavata Bhavanam, its polished floor reflecting the shrine at the far end.">
      </div>
      <button class="btn btn-icon enlarge" aria-label="Enlarge photograph">${use('i-expand')}</button>
      <figcaption class="caption"><b>The satsang hall</b> Touch the photograph to enlarge it <span class="source" style="margin-left:auto">Book page 12</span></figcaption>
    </figure>

    <div class="words">
      ${use('m-lamp', 'lamp')}
      <div class="kicker label">${use('m-flame', 'mark')}Madhurapuri Ashram<span class="sep"></span>Maharanyam, Tamil Nadu</div>
      <h1 class="display-xl">Bhagavata<br>Bhavanam</h1>
      <p class="sub">The ashram satsang hall</p>
      <p class="standfirst body-lg">A hall of incessant Mahamantra kirtan, where devotees have chanted from 6 am to 6 pm every day since 8 November 2006.</p>
      <div class="facts">
        <div class="shrine"><img src="samples/premika-varadan.jpg" width="1500" height="1000" alt="Madhuri Sakhi sametha Sri Premika Varadan, adorned with garlands."></div>
        <dl>
          <div><dt>Presiding deities</dt><dd>Madhuri Sakhi sametha Sri Premika Varadan <span class="muted">Sri Krishna-Sri Radha Rani</span></dd></div>
          <div><dt>At the centre of the hall</dt><dd>Namam Ketkum Perumal</dd></div>
        </dl>
      </div>
    </div>
  </section>

  <section class="lower">
    <div class="panel">
      <div class="panel-head">${use('m-flame', 'mark')}<h2 class="title">A day in the hall</h2><span class="routine"><b>Daily routine</b> &nbsp;Daily pooja as per Bhagavata Dharma</span></div>
      <div class="schedule">
        <div class="stat">
          <div class="k" style="margin:0 0 6px">Chanted every day since</div>
          <div class="v">2006</div>
          <div class="u">8 November</div>
        </div>
        <div class="day">
          <div class="rows" style="height:100%">
            <div><div class="day-cap">Mahamantra kirtan <b>6 am to 6 pm, every day</b></div><div class="day-track"><div class="day-band kirtan" style="left:${at(6)};width:${at(12)}"></div></div></div>
            <div><div class="day-cap">Darshan on Ekadasi <b>8 am to 10 am</b></div><div class="day-track"><div class="day-band darshan" style="left:${at(8)};width:${at(2)}"></div></div></div>
            <div><div class="day-cap">Darshan on festival days <b>As per schedule</b></div><div class="day-track open"><div class="day-open"></div></div></div>
            <div class="day-axis" style="margin-top:0"><span style="left:0">Midnight</span><span style="left:${at(6)}">6 am</span><span style="left:${at(12)}">Noon</span><span style="left:${at(18)}">6 pm</span><span style="left:100%">Midnight</span></div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">${use('m-flame', 'mark')}<h2 class="title">Ashram festivals</h2></div>
      <ul class="garland">
        <li>All Vaishnava Ekadasis</li>
        <li>Vasantotsavam</li>
        <li>Ram Navami</li>
        <li>Guru Poornima</li>
        <li class="major"><span>Brahmotsavam<i>Janmashtami</i></span></li>
        <li>Radhashtami</li>
        <li>Navaratri</li>
        <li>Sri Swamiji's Thirunakshatram</li>
        <li>Adhyayana Utsavam</li>
      </ul>
    </div>
  </section>

  <footer class="actions">
    <button class="btn btn-secondary">${use('i-prev')}Madhurapuri Ashram</button>
    <button class="btn btn-secondary">${use('i-book')}Read the story</button>
    <div class="mid"><div class="beads"><i></i><i class="on"></i><i></i><i></i><i></i><i></i><i></i><i></i></div>Place 2 of 8</div>
    <button class="btn btn-primary"><span class="stack"><small>Next place</small>Madhuvanam</span>${use('i-next')}</button>
  </footer>
</main>
</body>
</html>
`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(out, html);
  console.log(out);
}
