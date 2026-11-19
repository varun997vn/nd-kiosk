/**
 * Motifs for the Daylight Manuscript boards, all drawn as SVG from tokens.
 *
 * The kolams are real sikku (knot) kolams, not hand-traced curves: give `kolam()`
 * a set of pulli (dots) on a square grid and it runs the line the way it is
 * drawn on a threshold. The strands cross midway between neighbouring dots and
 * loop around a dot wherever it has no neighbour.
 */

const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]; // N, E, S, W: clockwise on screen
const f = (n) => (Math.round(n * 100) / 100).toString();
const pt = (p) => `${f(p[0])},${f(p[1])}`;

/**
 * @param {Array<[number, number]>} cells grid positions of the dots
 * @param {number} d spacing between dots, in px
 * @returns {{ d: string, dots: Array<[number, number]>, box: [number, number, number, number] }}
 */
export function kolam(cells, d, { reach = 0.4, tension = 0.4 } = {}) {
  const has = new Set(cells.map(([c, r]) => `${c},${r}`));
  const h = d / 2;
  let path = '';
  for (const [c, r] of cells) {
    const cx = c * d;
    const cy = r * d;
    const present = DIRS.map(([dx, dy]) => has.has(`${c + dx},${r + dy}`));
    const start = present.indexOf(true);
    if (start === -1) {
      const R = reach * d;
      path += `M${pt([cx - R, cy])}a${f(R)},${f(R)} 0 1 0 ${f(2 * R)},0a${f(R)},${f(R)} 0 1 0 ${f(-2 * R)},0Z`;
      continue;
    }
    const nodes = [];
    for (let i = 0; i < 4; i += 1) {
      const idx = (start + i) % 4;
      const [dx, dy] = DIRS[idx];
      nodes.push(
        present[idx]
          ? { mid: true, idx, p: [cx + dx * h, cy + dy * h] }
          : { mid: false, idx, p: [cx + dx * reach * d, cy + dy * reach * d], t: [-dy, dx] },
      );
    }
    nodes.push(nodes[0]);
    const diag = (a, b) => {
      const v = [DIRS[b][0] - DIRS[a][0], DIRS[b][1] - DIRS[a][1]];
      const n = Math.hypot(v[0], v[1]);
      return [v[0] / n, v[1] / n];
    };
    path += `M${pt(nodes[0].p)}`;
    for (let i = 0; i < 4; i += 1) {
      const A = nodes[i];
      const B = nodes[i + 1];
      if (A.mid && B.mid) {
        path += `L${pt(B.p)}`;
        continue;
      }
      const out = A.mid ? diag(A.idx, (A.idx + 1) % 4) : A.t;
      const inn = B.mid ? diag((B.idx + 3) % 4, B.idx) : B.t;
      const len = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) * tension;
      const c1 = [A.p[0] + out[0] * len, A.p[1] + out[1] * len];
      const c2 = [B.p[0] - inn[0] * len, B.p[1] - inn[1] * len];
      path += `C${pt(c1)} ${pt(c2)} ${pt(B.p)}`;
    }
    path += 'Z';
  }
  const xs = cells.map(([c]) => c * d);
  const ys = cells.map(([, r]) => r * d);
  const pad = d * 0.56;
  const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
  return { d: path, dots: cells.map(([c, r]) => [c * d, r * d]), box };
}

/** The drawing for a kolam: gold line, kumkum dots. Both can be overridden with --k-line / --k-dot. */
export function kolamMarkup(k, d, { stroke = 0.075, dot = 0.085 } = {}) {
  return (
    `<path d="${k.d}" fill="none" stroke="var(--k-line, var(--color-ornament))" stroke-width="${f(d * stroke)}" stroke-linejoin="round"/>` +
    k.dots.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(d * dot)}" fill="var(--k-dot, var(--color-highlight))"/>`).join('')
  );
}

export const diamond = (n) => {
  const cells = [];
  for (let r = -n; r <= n; r += 1) for (let c = -n; c <= n; c += 1) if (Math.abs(r) + Math.abs(c) <= n) cells.push([c, r]);
  return cells;
};

const symbol = (id, cells, d, opts) => {
  const k = kolam(cells, d);
  return `<symbol id="${id}" viewBox="${k.box.map(f).join(' ')}">${kolamMarkup(k, d, opts)}</symbol>`;
};

/** Divider: a braided row of dots with a three-dot knot at its centre, running out to hairlines. */
function dividerSymbol() {
  const d = 20;
  const n = 4;
  const cells = [];
  for (let c = -n; c <= n; c += 1) cells.push([c, 0]);
  cells.push([0, -1], [0, 1]);
  const k = kolam(cells, d);
  const edge = n * d + d * 0.4;
  const W = 300;
  const rule = (s) =>
    `<path d="M${s * (edge + 8)},0H${s * W}" stroke="var(--k-line, var(--color-ornament))" stroke-width="1.5"/>` +
    `<path d="M${s * (edge + 8)},4H${s * (W - 60)}" stroke="var(--k-line, var(--color-ornament))" stroke-width="0.8"/>` +
    `<circle cx="${s * W}" cy="0" r="2.6" fill="var(--k-dot, var(--color-highlight))"/>`;
  return `<symbol id="k-divider" viewBox="${-W - 4} -31 ${2 * W + 8} 62">${rule(-1)}${rule(1)}${kolamMarkup(k, d, { stroke: 0.08, dot: 0.1 })}</symbol>`;
}

/** Corner: an L of five dots, knotted, for the corners of a framed panel. */
function cornerSymbol() {
  const d = 15;
  return symbol('k-corner', [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], d, { stroke: 0.1, dot: 0.12 });
}

const icons = {
  'i-next': '<path d="M9 5l8 9-8 9"/>',
  'i-prev': '<path d="M19 5l-8 9 8 9"/>',
  'i-pin': '<path d="M14 25s8-7.6 8-13.5a8 8 0 0 0-16 0C6 17.4 14 25 14 25z"/><circle cx="14" cy="11.5" r="2.8"/>',
  'i-home': '<path d="M4 13.5L14 5l10 8.5"/><path d="M7 12v11h14V12"/><path d="M12 23v-6h4v6"/>',
  'i-plus': '<path d="M14 6v16M6 14h16"/>',
  'i-minus': '<path d="M6 14h16"/>',
  'i-contrast': '<circle cx="14" cy="14" r="9"/><path d="M14 5v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  'i-close': '<path d="M7 7l14 14M21 7L7 21"/>',
  'i-book': '<path d="M14 8c-2.5-2-6-2.4-9-2v15c3-.4 6.500 0 9 2 2.500-2 6-2.400 9-2V6c-3-.4-6.500 0-9 2z"/><path d="M14 8v15"/>',
  'i-globe': '<circle cx="14" cy="14" r="9.500"/><path d="M4.500 14h19M14 4.500c-5 5.500-5 13.500 0 19M14 4.500c5 5.500 5 13.500 0 19"/>',
};

/** One hidden sprite per page. */
export function sprite() {
  const iconSymbols = Object.entries(icons)
    .map(([id, body]) => `<symbol id="${id}" viewBox="0 0 28 28">${body}</symbol>`)
    .join('');
  return (
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true">` +
    symbol('k-chapter', diamond(3), 30) +
    symbol('k-chapter-lg', diamond(4), 30, { stroke: 0.06, dot: 0.08 }) +
    symbol('k-mark', diamond(1), 30, { stroke: 0.1, dot: 0.13 }) +
    symbol('k-single', [[0, 0]], 30, { stroke: 0.12, dot: 0.17 }) +
    dividerSymbol() +
    cornerSymbol() +
    iconSymbols +
    `</svg>`
  );
}

export const use = (id, attrs = '') => `<svg ${attrs} aria-hidden="true"><use href="#${id}"/></svg>`;
export const icon = (id) => `<svg class="icon" viewBox="0 0 28 28" aria-hidden="true"><use href="#${id}"/></svg>`;
export const corners = () => ['tl', 'tr', 'bl', 'br'].map((c) => `<svg class="corner corner--${c}" aria-hidden="true"><use href="#k-corner"/></svg>`).join('');
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The day as the sun's arc: 6 am on the left horizon, 6 pm on the right.
 * `bands` are [startHour, endHour] in 24-hour time; the first is the outer band.
 */
export function dayArc({ width = 440, outer, inner, centreLines }) {
  const cx = width / 2;
  const R = Math.round((width - 96) / 2);
  const cy = R + 62;
  const height = cy + 34;
  const at = (hour, r) => {
    const a = Math.PI * (1 - (hour - 6) / 12);
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const arc = (from, to, r) => `M${pt(at(from, r))}A${r},${r} 0 0 1 ${pt(at(to, r))}`;
  let ticks = '';
  for (let hour = 6; hour <= 18; hour += 1) {
    const major = hour % 2 === 0;
    ticks += `<path d="M${pt(at(hour, R + 16))}L${pt(at(hour, R + (major ? 27 : 22)))}" stroke="var(--color-line-strong)" stroke-width="${major ? 2 : 1.2}"/>`;
  }
  const names = { 6: '6 am', 8: '8', 10: '10', 12: '12', 14: '2', 16: '4', 18: '6 pm' };
  const labels = Object.entries(names)
    .map(([hour, text]) => {
      const end = +hour === 6 || +hour === 18;
      const [x, y] = end ? [at(+hour, R)[0], cy + 30] : [at(+hour, R + 44)[0], at(+hour, R + 44)[1] + 6];
      return `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-family="var(--font-body)" font-size="18" font-weight="600" fill="var(--color-ink-muted)">${text}</text>`;
    })
    .join('');
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = (Math.PI * (i + 0.5)) / 9;
    const p1 = [cx + 28 * Math.cos(a), cy - 28 * Math.sin(a)];
    const p2 = [cx + (i % 2 ? 35 : 39) * Math.cos(a), cy - (i % 2 ? 35 : 39) * Math.sin(a)];
    return `<path d="M${pt(p1)}L${pt(p2)}" stroke="var(--color-ornament)" stroke-width="2" stroke-linecap="round"/>`;
  }).join('');
  const centre = centreLines
    .map((line) => `<text x="${cx}" y="${cy + line.dy}" text-anchor="middle" ${line.attrs}>${esc(line.text)}</text>`)
    .join('');
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(outer.label)}">
  <path d="${arc(6, 18, R)}" fill="none" stroke="var(--color-surface-sunk)" stroke-width="26"/>
  <path d="${arc(outer.from, outer.to, R)}" fill="none" stroke="var(--color-accent)" stroke-width="26"/>
  <path d="${arc(6, 18, R + 13)}" fill="none" stroke="var(--color-accent-strong)" stroke-width="1.5"/>
  <path d="${arc(6, 18, R - 13)}" fill="none" stroke="var(--color-accent-strong)" stroke-width="1.5"/>
  ${inner ? `<path d="${arc(inner.from, inner.to, R - 6)}" fill="none" stroke="var(--color-surface-raised)" stroke-width="17"/><path d="${arc(inner.from + 0.07, inner.to - 0.07, R - 6)}" fill="none" stroke="var(--color-highlight)" stroke-width="11"/>` : ''}
  ${ticks}${labels}
  <path d="M${cx - 22},${cy}A22,22 0 0 1 ${cx + 22},${cy}Z" fill="var(--color-accent)" stroke="var(--color-accent-strong)" stroke-width="1.5"/>
  ${rays}
  <path d="M${cx - R - 36},${cy}H${cx + R + 36}" stroke="var(--color-accent-strong)" stroke-width="2"/>
  <path d="M${cx - R - 36},${cy + 5}H${cx + R + 36}" stroke="var(--color-ornament)" stroke-width="1"/>
  ${centre}
</svg>`;
}

export const head = (title, extra = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="theme.css">
${extra}
</head>`;
