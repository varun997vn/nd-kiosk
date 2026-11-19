/**
 * Peacock and Lotus: the motif set as SVG strings. Flat fields, no fine line work.
 * Every fill refers to a token (or a mix of tokens defined in board.css).
 */

const PINK = 'var(--color-highlight)';
const PINK_PALE = 'var(--mix-highlight-pale)';
const PINK_DEEP = 'var(--mix-highlight-deep)';
const YELLOW = 'var(--color-accent-strong)';
const ORANGE = 'var(--color-accent)';
const GOLD = 'var(--color-ornament)';
const GREEN = 'var(--color-nature)';
const TURQ = 'var(--color-ink-faint)';
const DEEP = 'var(--color-on-accent)';

const PETAL = 'M0,0C-24,-30 -22,-70 0,-96C22,-70 24,-30 0,0Z';
const SMALL_PETAL = 'M0,0C-13,-16 -12,-36 0,-50C12,-36 13,-16 0,0Z';

const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

/** Hidden sprite: shapes drawn around their own origin, reused with <use>. */
export const SPRITE = `<svg class="sprite" aria-hidden="true"><defs>
<g id="eye">
  <path d="M0,-66C36,-66 50,-34 45,-4C41,24 17,48 0,68C-17,48 -41,24 -45,-4C-50,-34 -36,-66 0,-66Z" fill="${GREEN}"/>
  <path d="M0,-53C27,-53 37,-28 33,-6C30,14 12,30 0,43C-12,30 -30,14 -33,-6C-37,-28 -27,-53 0,-53Z" fill="${GOLD}"/>
  <ellipse cx="0" cy="-16" rx="24" ry="26" fill="${TURQ}"/>
  <path d="M0,-35C15,-35 20,-22 18,-11C16,1 6,5 0,-2C-6,5 -16,1 -18,-11C-20,-22 -15,-35 0,-35Z" fill="${DEEP}"/>
</g>
<g id="lotus">
  <path d="${PETAL}" transform="rotate(-82) scale(.84)" fill="${PINK_DEEP}"/>
  <path d="${PETAL}" transform="rotate(82) scale(.84)" fill="${PINK_DEEP}"/>
  <path d="${PETAL}" transform="rotate(-58) scale(.94)" fill="${PINK_PALE}"/>
  <path d="${PETAL}" transform="rotate(58) scale(.94)" fill="${PINK_PALE}"/>
  <path d="${PETAL}" transform="rotate(-36)" fill="${PINK}"/>
  <path d="${PETAL}" transform="rotate(36)" fill="${PINK}"/>
  <path d="${PETAL}" transform="rotate(-17) scale(1.04)" fill="${PINK_PALE}"/>
  <path d="${PETAL}" transform="rotate(17) scale(1.04)" fill="${PINK_PALE}"/>
  <path d="${PETAL}" transform="scale(1.02 1.1)" fill="${PINK}"/>
  <path d="M-34,0C-20,10 20,10 34,0C20,-8 -20,-8 -34,0Z" fill="${GREEN}"/>
</g>
<g id="rosette">
  ${ring(8, (i) => `<path d="${SMALL_PETAL}" transform="rotate(${i * 45})" fill="${PINK}"/>`)}
  ${ring(8, (i) => `<path d="${SMALL_PETAL}" transform="rotate(${22.5 + i * 45}) scale(.7)" fill="${PINK_PALE}"/>`)}
  <circle r="10" fill="${YELLOW}"/>
</g>
<g id="rosette-line" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round">
  ${ring(8, (i) => `<path d="${SMALL_PETAL}" transform="rotate(${i * 45})"/>`)}
  <circle r="9" fill="currentColor" stroke="none"/>
</g>
<g id="marigold">
  ${ring(10, (i) => `<circle cx="${(12 * Math.cos((i * Math.PI) / 5)).toFixed(2)}" cy="${(12 * Math.sin((i * Math.PI) / 5)).toFixed(2)}" r="5.6" fill="${ORANGE}"/>`)}
  <circle r="12" fill="${ORANGE}"/>
  <circle r="7.5" fill="${YELLOW}"/>
</g>
<g id="bud">
  <circle r="9" fill="${PINK}"/>
  <circle r="4" fill="${PINK_PALE}"/>
</g>
<g id="leaf">
  <path d="M0,0C8,-8 22,-8 30,0C22,8 8,8 0,0Z" fill="${GREEN}"/>
</g>
<g id="corner">
  <path d="M0,0H128A128,128 0 0 1 0,128Z" fill="var(--corner-field, ${DEEP})"/>
  <path d="${PETAL}" transform="rotate(99) scale(1.08)" fill="${PINK_PALE}"/>
  <path d="${PETAL}" transform="rotate(171) scale(1.08)" fill="${PINK_PALE}"/>
  <path d="${PETAL}" transform="rotate(117) scale(1.14)" fill="${PINK}"/>
  <path d="${PETAL}" transform="rotate(153) scale(1.14)" fill="${PINK}"/>
  <path d="${PETAL}" transform="rotate(135) scale(1.2)" fill="${PINK_PALE}"/>
  <path d="M0,0H30A30,30 0 0 1 0,30Z" fill="${YELLOW}"/>
</g>
<pattern id="silk" width="32" height="32" patternUnits="userSpaceOnUse">
  <rect width="32" height="32" fill="${PINK}"/>
  <path d="M0,27L16,7L32,27Z" fill="${YELLOW}"/>
  <path d="M8,27L16,17L24,27Z" fill="${PINK_DEEP}"/>
  <rect y="0" width="32" height="4" fill="${GOLD}"/>
  <rect y="27" width="32" height="5" fill="${GOLD}"/>
</pattern>
<g id="i-next" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></g>
<g id="i-back" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></g>
<g id="i-home" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8"/></g>
<g id="i-pin" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.5s-6.8-6.4-6.8-11.6a6.8 6.8 0 0 1 13.6 0C18.800 15.100 12 21.500 12 21.500Z"/><circle cx="12" cy="9.800" r="2.300" fill="currentColor" stroke="none"/></g>
<g id="i-contrast"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17Z" fill="currentColor"/></g>
<g id="i-expand" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.500 10V4.500H10M19.500 14v5.500H14M5 5l5.500 5.500M19 19l-5.500-5.500"/></g>
<g id="i-close" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></g>
<g id="i-clock" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.500"/><path d="M12 7.200V12l3.200 2"/></g>
<g id="i-plus" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></g>
<g id="i-minus" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"><path d="M5 12h14"/></g>
<g id="i-globe" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3.400 3 3.400 14 0 17M12 3.500c-3.400 3-3.400 14 0 17"/></g>
</defs></svg>`;

export const icon = (name, size = 28) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/** Heading mark: one small feather eye. */
export const eyeMark = (h = 34) =>
  `<svg width="${(h * 100) / 140}" height="${h}" viewBox="-50 -70 100 140" aria-hidden="true"><use href="#eye"/></svg>`;

export const rosette = (size = 40, line = false) =>
  `<svg width="${size}" height="${size}" viewBox="-54 -54 108 108" aria-hidden="true"><use href="#rosette${line ? '-line' : ''}"/></svg>`;

export const marigold = (size = 40) =>
  `<svg width="${size}" height="${size}" viewBox="-19 -19 38 38" aria-hidden="true"><use href="#marigold"/></svg>`;

export const lotus = (width = 200) =>
  `<svg width="${width}" height="${width * 0.56}" viewBox="-104 -108 208 118" aria-hidden="true"><use href="#lotus"/></svg>`;

/**
 * Chapter-opening ornament: a fan of peacock feathers behind a lotus.
 * Drawn around the base point; returns the inner markup so callers can place it.
 */
export function fanMarkup({ n = 7, spread = 156, radius = 250, eye = 0.78, plume = true } = {}) {
  const feather = (angle, r, s) => `<g transform="rotate(${angle.toFixed(1)})">
    ${plume ? `<path d="M0,-30C-${46 * s},-${r * 0.5} -${58 * s},-${r * 0.9} 0,-${r + 84 * s}C${58 * s},-${r * 0.9} ${46 * s},-${r * 0.5} 0,-30Z" fill="var(--mix-plume)"/>` : ''}
    <path d="M0,0V-${r}" stroke="${GOLD}" stroke-width="${5 * s + 1}" stroke-linecap="round"/>
    <use href="#eye" transform="translate(0,-${r}) scale(${s})"/>
  </g>`;
  const step = spread / (n - 1);
  const outer = ring(n, (i) => feather(-spread / 2 + i * step, radius, eye));
  const inner = ring(n - 1, (i) => feather(-spread / 2 + step / 2 + i * step, radius * 0.6, eye * 0.66));
  return `${outer}${inner}`;
}

export function fan({ width = 640, lotusScale = 1, ...opts } = {}) {
  const r = opts.radius ?? 250;
  const vb = r + 90;
  return `<svg width="${width}" height="${(width * (vb + 16)) / (vb * 2)}" viewBox="${-vb} ${-vb} ${vb * 2} ${vb + 16}" aria-hidden="true">
  ${fanMarkup(opts)}
  <use href="#lotus" transform="translate(0,6) scale(${lotusScale})"/>
</svg>`;
}

/** Divider: a strung garland, marigolds and lotus buds, a rosette at the centre. */
export function garland(width = 560, { centre = true, height = 44 } = {}) {
  const cy = height / 2;
  const half = width / 2;
  const beads = [];
  const start = centre ? 46 : 14;
  let x = start;
  let i = 0;
  while (x < half - 34) {
    const t = (x - start) / (half - 34 - start);
    const s = 1 - 0.42 * t;
    const kind = i % 2 === 0 ? 'marigold' : 'bud';
    for (const side of [-1, 1]) {
      beads.push(`<use href="#${kind}" transform="translate(${(half + side * x).toFixed(1)},${cy}) scale(${(kind === 'marigold' ? 0.82 * s : 0.9 * s).toFixed(2)})"/>`);
    }
    x += kind === 'marigold' ? 30 * s + 4 : 26 * s + 4;
    i += 1;
  }
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
  <path d="M26,${cy}H${width - 26}" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>
  <use href="#leaf" transform="translate(${width},${cy}) rotate(180) scale(.9)"/>
  <use href="#leaf" transform="translate(0,${cy}) scale(.9)"/>
  ${beads.join('')}
  ${centre ? `<use href="#rosette" transform="translate(${half},${cy}) scale(.42)"/>` : ''}
</svg>`;
}

/** Frame treatment: a woven silk-border band with temple points. */
export function silk(length, { thick = 32, vertical = false } = {}) {
  const k = thick / 32;
  const inner = `<rect width="${length / k}" height="32" fill="url(#silk)" transform="scale(${k})"/>`;
  return vertical
    ? `<svg width="${thick}" height="${length}" viewBox="0 0 ${thick} ${length}" aria-hidden="true"><g transform="translate(${thick},0) rotate(90)">${inner}</g></svg>`
    : `<svg width="${length}" height="${thick}" viewBox="0 0 ${length} ${thick}" aria-hidden="true">${inner}</svg>`;
}

/** Corner treatment: a quarter lotus. rot: 0 top-left, 90 top-right, 180 bottom-right, 270 bottom-left. */
export const corner = (size = 128, rot = 0, field = '') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 128 128" aria-hidden="true" style="${field ? `--corner-field:${field}` : ''}"><use href="#corner" transform="rotate(${rot} 64 64)"/></svg>`;
