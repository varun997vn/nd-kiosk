/**
 * The Sanctum Lamplight motif set, as inline SVG. Everything is line work or
 * flat fills in token colours (currentColor or CSS custom properties).
 */

// The Mahamantra exactly as the book prints it on its divider pages (page 74).
export const MANTRA =
  'HARE RAMA HARE RAMA RAMA RAMA HARE HARE HARE KRISHNA HARE KRISHNA KRISHNA KRISHNA HARE HARE';

const FLAME = 'M12.4 1C12.6 8.5 21 12.6 21 21a9 9 0 0 1-18 0C3 15 8.4 11.6 12.4 1Z';
const FLAME_CORE = 'M12 15.2c.2 3.6 4.2 4.6 4.2 8.2a4.2 4.2 0 0 1-8.4 0c0-2.9 2.9-4.2 4.2-8.2Z';

/** A ring of small flames along an arch: the prabhavali behind a deity, abstracted. */
export function flameArch({ cx, cy, rx, ry, count, from = 180, to = 360, size = 1 }) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    const x = cx + rx * Math.cos(a);
    const y = cy + ry * Math.sin(a);
    const rot = (Math.atan2(ry * Math.sin(a), rx * Math.cos(a)) * 180) / Math.PI + 90;
    out += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${size}) translate(-12 -30)" d="${FLAME}"/>`;
  }
  return out;
}

export const sprite = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <radialGradient id="g-lamp" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="var(--color-accent)" stop-opacity=".55"/>
      <stop offset=".45" stop-color="var(--color-accent)" stop-opacity=".16"/>
      <stop offset="1" stop-color="var(--color-accent)" stop-opacity="0"/>
    </radialGradient>

    <!-- Heading mark: a single lamp flame -->
    <symbol id="m-flame" viewBox="0 0 24 32">
      <path d="${FLAME}" fill="var(--color-accent)"/>
      <path d="${FLAME_CORE}" fill="var(--color-ink)"/>
    </symbol>

    <!-- Divider: an agal vilakku (the small bowl lamp) between two strings of beads -->
    <symbol id="m-divider" viewBox="0 0 132 36">
      <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M0 22h30M102 22h30"/>
        <path d="M44 20h44c-1.5 8-10 13-22 13S45.5 28 44 20Z" fill="var(--color-surface)"/>
        <path d="M58 33h16"/>
      </g>
      <g fill="currentColor">
        <circle cx="36" cy="22" r="2.6"/><circle cx="96" cy="22" r="2.6"/>
        <path d="M12 18l4 4-4 4-4-4zM120 18l4 4-4 4-4-4z"/>
      </g>
      <g transform="translate(57 -1) scale(.75)">
        <path d="${FLAME}" fill="var(--color-accent)"/>
        <path d="${FLAME_CORE}" fill="var(--color-ink)"/>
      </g>
    </symbol>

    <!-- Corner: the stepped plinth moulding of a temple base -->
    <symbol id="m-corner" viewBox="0 0 46 46">
      <g fill="none" stroke-linecap="square">
        <path d="M1.5 45V17.500h8v-8h8v-8H45" stroke="var(--color-accent)" stroke-width="2.5"/>
        <path d="M9.5 45V25.500h8v-8h8v-8H45" stroke="var(--color-ornament)" stroke-width="1.2"/>
      </g>
      <path d="M13.5 9.500l4 4-4 4-4-4z" fill="var(--color-accent)"/>
    </symbol>

    <!-- Chapter-opening ornament: the kuthuvilakku, the standing brass lamp -->
    <symbol id="m-lamp" viewBox="0 0 240 330">
      <circle cx="120" cy="96" r="118" fill="url(#g-lamp)" opacity="var(--glow-opacity)"/>
      <g fill="none" stroke="var(--color-ornament)" stroke-width="1.4" opacity=".8">
        <circle cx="120" cy="96" r="64" stroke-dasharray="1.5 9" stroke-linecap="round" stroke-width="3"/>
        <circle cx="120" cy="96" r="86"/>
        <circle cx="120" cy="96" r="104" stroke-dasharray="1.5 12" stroke-linecap="round" stroke-width="3"/>
      </g>
      <g fill="var(--color-surface-raised)" stroke="var(--color-accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
        <path d="M120 56c-7 12-7 21 0 30 7-9 7-18 0-30Z"/>
        <path d="M116 86h8v14h-8z"/>
        <path d="M70 100h100c-4 13-24 20-50 20s-46-7-50-20Z"/>
        <path d="M114 120h12l-2 22h-8z"/>
        <ellipse cx="120" cy="148" rx="15" ry="7.5"/>
        <path d="M115 155.500h10l2 30h-14z"/>
        <ellipse cx="120" cy="192" rx="21" ry="9.5"/>
        <path d="M113 201.500h14l1 26h-16z"/>
        <ellipse cx="120" cy="232" rx="13" ry="6"/>
        <path d="M112 238h16c2 10 16 12 26 24H86c10-12 24-14 26-24Z"/>
        <path d="M76 262h88l8 12H68z"/>
        <path d="M60 274h120v10H60z"/>
      </g>
      <g>
        <g transform="translate(56 71)"><path d="${FLAME}" fill="var(--color-accent)"/><path d="${FLAME_CORE}" fill="var(--color-ink)"/></g>
        <g transform="translate(160 71)"><path d="${FLAME}" fill="var(--color-accent)"/><path d="${FLAME_CORE}" fill="var(--color-ink)"/></g>
        <g transform="translate(84 76) scale(.8)"><path d="${FLAME}" fill="var(--color-accent)"/><path d="${FLAME_CORE}" fill="var(--color-ink)"/></g>
        <g transform="translate(137 76) scale(.8)"><path d="${FLAME}" fill="var(--color-accent)"/><path d="${FLAME_CORE}" fill="var(--color-ink)"/></g>
      </g>
    </symbol>

    <!-- Media placeholder: an empty niche under a flame arch, lamp unlit -->
    <symbol id="m-niche" viewBox="0 0 200 150">
      <g fill="var(--color-ornament)" opacity=".85">${flameArch({ cx: 100, cy: 96, rx: 58, ry: 62, count: 13, size: 0.42 })}</g>
      <g fill="none" stroke="var(--color-ornament)" stroke-width="2" stroke-linejoin="round">
        <path d="M52 132V96a48 52 0 0 1 96 0v36"/>
        <path d="M40 132h120M34 140h132"/>
        <path d="M84 112h32c-1 6-7 10-16 10s-15-4-16-10Z"/>
        <path d="M100 100v8" stroke-linecap="round"/>
      </g>
    </symbol>

    <!-- Icons: one weight, round caps -->
    <symbol id="i-next" viewBox="0 0 24 24"><path d="M4 12h15M13 5.5 19.5 12 13 18.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-prev" viewBox="0 0 24 24"><path d="M20 12H5M11 5.5 4.5 12 11 18.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-chev" viewBox="0 0 24 24"><path d="M9 4.5 16.5 12 9 19.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-home" viewBox="0 0 24 24"><path d="M3.5 11.5 12 4l8.5 7.500M6 10v9.500h12V10M10 19.500v-5h4v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-globe" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c-5 5-5 12 0 17M12 3.500c5 5 5 12 0 17"/></g></symbol>
    <symbol id="i-contrast" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 3.500a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></symbol>
    <symbol id="i-expand" viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-book" viewBox="0 0 24 24"><path d="M12 6.500C9.5 4.8 6.5 4.5 3.5 5v13c3-.5 6-.2 8.5 1.5 2.5-1.7 5.5-2 8.5-1.500V5c-3-.5-6-.2-8.5 1.500Zm0 0v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>
    <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>
    <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21c-4-5-6.5-8-6.5-11.500a6.5 6.5 0 0 1 13 0C18.5 13 16 16 12 21Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="9.5" r="2.2" fill="currentColor"/></symbol>
  </defs>
</svg>`;

export const use = (id, cls = '', extra = '') => `<svg class="${cls}" ${extra} aria-hidden="true"><use href="#${id}"/></svg>`;
export const corners = () => ['tl', 'tr', 'bl', 'br'].map((c) => use('m-corner', `corner ${c}`)).join('');
export const rule = (cls = '') => `<div class="rule ${cls}">${use('m-divider')}</div>`;

let weaveCount = 0;
/** The woven Mahamantra texture. `fade` is an optional CSS mask-image. */
export function weave({ opacity = 0.075, fade = '' } = {}) {
  const id = `weave-${++weaveCount}`;
  const row = (x, y) => `<text x="${x}" y="${y}" textLength="1720" lengthAdjust="spacing">${MANTRA}</text>`;
  return `<svg class="weave" aria-hidden="true" style="${fade ? `-webkit-mask-image:${fade};mask-image:${fade}` : ''}">
  <defs><pattern id="${id}" width="1760" height="84" patternUnits="userSpaceOnUse">${row(20, 28)}${row(-860, 70)}${row(900, 70)}</pattern></defs>
  <rect width="100%" height="100%" fill="url(#${id})" opacity="${opacity}"/></svg>`;
}

export const head = (title, extraCss = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=1920">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="lamplight.css">
<style>${extraCss}</style>
</head>`;
