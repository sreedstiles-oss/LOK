// The pictures of the Final Test: its three guardians, and the floor, the pillars and the
// altar of the summit. All drawn for this game. See build_art.mjs.

const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dot = (x, y, r, fill, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`;
const lean = (body, { turn = -40, x = 14, y = 0, size = 1 } = {}) => `<g transform="translate(${x} ${y}) rotate(${turn} 30 56) translate(30 56) scale(${size}) translate(-30 -56)">${body}</g>`;
const defs = [];
const shade = (id, stops, [x1, y1, x2, y2] = [0, 0, 1, 0.35]) => {
  defs.push(`<linearGradient id="fin-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  return `url(#fin-${id})`;
};
const STEEL = shade('steel', ['#ffffff', '#b9c8d8', '#56687c']), BRONZE = shade('bronze', ['#ffe0a0', '#c8863a', '#6a3c12']), SKIN = shade('skin', ['#f0c8a4', '#c48a60', '#7a4c30']);
const FUR = shade('fur', ['#fbf6ea', '#c8bca4', '#6e6250']), WOOD = '#6b431f';

// A broad fighter in mail, fur at the shoulders, eyes that have gone pale.
function guardian(id, [light, mid, dark], { head, front, behind = '' }) {
  const cloth = shade(`${id}c`, [light, mid, dark]);
  return `${behind}
    ${path('M22 40 L29 40 L28 58 L19 58 Z M31 40 L38 40 L41 58 L32 58 Z', shade(`${id}l`, ['#8a7a68', '#54463a', '#2a2018']))}
    ${path('M19 53 L28 53 L28 59 L18 59 Z M32 53 L41 53 L42 59 L32 59 Z', FUR)}
    ${path('M18 20 L42 20 L43 45 L36 43 L30 47 L24 43 L17 45 Z', cloth)}
    ${path('M20 21 L40 21 L38 34 L22 34 Z', STEEL)}${line('M22 25 L38 25 M22 29 L38 29', '#6d7f92', 1)}${path('M18 35 L42 35 L42 39 L18 39 Z', '#3a2210')}${dot(30, 37, 2.6, BRONZE)}
    ${line('M18 23 L11 33 L13 41', cloth, 5.6)}${line('M42 23 L49 32 L47 40', cloth, 5.6)}${dot(13, 42, 3, SKIN)}${dot(47, 41, 3, SKIN)}
    ${path('M13 21 Q20 14 28 20 L24 27 Q17 29 13 25 Z M47 21 Q40 14 32 20 L36 27 Q43 29 47 25 Z', FUR)}
    ${dot(30, 13, 6.6, SKIN, 7.4)}${dot(27.6, 12.4, 1.3, '#bdf2ff')}${dot(32.4, 12.4, 1.3, '#bdf2ff')}${head}${front}`;
}
export const CREATURES = {
  // Hadrec, behind a round shield.
  1070: lean(guardian('ha', ['#6a90c8', '#355488', '#152544'], {
    head: `${path('M22 13 Q22 3 30 3 Q38 3 38 13 L35 11 L31 11 L30 17 L29 11 L25 11 Z', BRONZE)}${path('M24 17 Q30 26 36 17 L34 23 L30 27 L26 23 Z', '#c87a34')}${line('M30 3 L30 0', '#c03020', 3)}${path('M24 2 Q30 -7 40 1 L31 4 Z', '#c03020')}`,
    front: `${line('M47 40 L56 11', '#e8f2fb', 4.6)}${line('M48 39 L56 13', '#7f92a6', 1)}${line('M42 36 L53 40', BRONZE, 2.8)}
      ${dot(11, 37, 13, '#5a2c0e')}${dot(11, 37, 12, BRONZE)}${dot(11, 37, 9.4, shade('hs', ['#4f7cc0', '#274a86', '#122750']))}${line('M11 28 L11 46 M2 37 L20 37 M5 31 L17 43 M17 31 L5 43', '#e6c070', 1.3)}${dot(11, 37, 3.4, STEEL)}` }), { size: 0.98 }),
  // Sunniva, an axe in each hand and two braids.
  1071: lean(guardian('su', ['#d86a50', '#962c22', '#460f0c'], {
    head: `${path('M22 14 Q21 3 30 4 Q39 3 38 14 Q34 7 30 8 Q26 7 22 14 Z', '#f2c454')}${line('M23 13 Q19 22 23 31 M37 13 Q41 22 37 31', '#e0a92e', 3.4)}${line('M21.6 18 L24 18 M21 23 L23.6 23 M36 18 L38.6 18 M36.4 23 L39 23', '#8a5a10', 1)}${line('M23 9 Q30 6 37 9', '#dfe6ec', 1.8)}`,
    front: `${line('M13 45 L5 20', WOOD, 3)}${path('M2 24 Q-8 18 -3 8 Q4 9 8 16 L9 20 Z', STEEL)}${line('M-3 8 Q-8 18 2 24', '#ffffff', 1.2)}${line('M47 44 L55 19', WOOD, 3)}${path('M58 23 Q68 17 63 7 Q56 8 52 15 L51 19 Z', STEEL)}${line('M63 7 Q68 17 58 23', '#ffffff', 1.2)}` }), { size: 0.96 }),
  // Orm, bald and bearded, with a poleaxe taller than he is.
  1072: lean(guardian('or', ['#78b488', '#38704a', '#143020'], {
    behind: path('M17 20 L43 20 L50 54 L38 50 L30 56 L22 50 L10 54 Z', shade('ok', ['#e6eef4', '#93a6b6', '#3c4c5a'])),
    head: `${path('M23.4 14 Q22 24 26 30 L30 34 L34 30 Q38 24 36.6 14 Q33 19 30 18 Q27 19 23.4 14 Z', shade('ob', ['#ffffff', '#cdd6de', '#76828e']))}${line('M25 10 L28.6 10.8 M35 10 L31.4 10.8', '#e8eef2', 1.8)}${line('M26 5 Q30 3 34 5', '#5cd0ff', 1.4)}`,
    front: `${line('M43 60 L56 -4', WOOD, 3.2)}${path('M53 8 Q41 9 39 -1 Q46 -7 55 -4 Z', STEEL)}${path('M55 9 L65 4 L57 -1 Z', STEEL)}${line('M39 -1 Q41 9 53 8', '#ffffff', 1.3)}${line('M55.6 -4 L58 -14', '#e8f2fb', 3)}${dot(47, 40, 3, SKIN)}${dot(51, 21, 3, SKIN)}${line('M42 23 L51 21', shade('oa', ['#78b488', '#38704a', '#143020']), 4.6)}` }), { size: 0.96 }),
};

// ---- floors, seen from above ----

function rngOf(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const CELL = 55;
function floor(seed, colourAt) {
  const pixels = new Uint8ClampedArray(CELL * CELL * 4), rng = rngOf(seed);
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const [r, g, b] = colourAt(x, y, rng); pixels.set([r, g, b, 255], (y * CELL + x) * 4); }
  return { pixels, w: CELL, h: CELL };
}
const grey = (n, blue = 1.1) => [n * 0.94, n, Math.min(255, n * blue)];
// Old flagstones with snow in the joints.
const stone = floor(11, (x, y, rng) => {
  const row = Math.floor(y / 18.4), u = (x + row * 13) % 27.5, v = y % 18.4;
  if (u < 1.6 || v < 1.6) return grey(222 + rng() * 26, 1.03);
  return grey(126 + ((row * 7 + Math.floor((x + row * 13) / 27.5) * 5) % 4) * 7 + rng() * 14 - (u > 25 || v > 16.8 ? 26 : 0) + (rng() < 0.05 ? 70 : 0));
});
// The rings: darker, with a groove that has ice in it.
const ring = floor(12, (x, y, rng) => {
  const u = x % 27.5, v = y % 27.5, d = Math.abs(u - 13.7) + Math.abs(v - 13.7);
  if (u < 1.2 || v < 1.2) return grey(58 + rng() * 10);
  if (d > 6.6 && d < 9) return [120 + rng() * 30, 206 + rng() * 24, 240];
  return grey(84 + rng() * 14 - (u > 25.4 || v > 25.4 ? 20 : 0));
});
// Air, a long way down: cloud over blue.
const drop = floor(13, (x, y, rng) => {
  const t = (Math.PI * 2) / CELL, n = Math.sin(x * t) * Math.cos(y * t * 2) + 0.6 * Math.sin((x + y * 2) * t + 1) + 0.4 * Math.cos((x * 2 - y) * t + 2), k = Math.max(0, Math.min(1, (n + 0.7) / 2.2)) + rng() * 0.05;
  return [54 + k * 78, 78 + k * 80, 116 + k * 74];
});

const PILLAR = `${path('M50 62 L80 62 L88 74 L76 90 L46 88 L40 74 Z', shade('pb', ['#c3ced8', '#8391a0', '#3f4a56']))}
  ${path('M8 12 L38 10 L82 62 L52 78 L46 70 Z', shade('pc', ['#eaf2f8', '#9dacba', '#46525f'], [0, 0.2, 0.7, 0.9]))}${line('M22 12 L64 70 M31 12 L74 66', '#5d6b79', 1.8)}
  ${line('M27 36 L48 27 M42 56 L63 44', '#4c5966', 2)}${path('M4 14 L12 3 L38 2 L47 12 L36 22 L10 23 Z', shade('pt', ['#ffffff', '#dfeaf3', '#a8b9c8']))}${path('M44 80 Q58 72 84 78 L78 90 L48 89 Z', '#f3f8fc')}${path('M34 42 L40 38 L45 44 L38 49 Z', '#7fdcff')}`;
const ALTAR = `${path('M14 40 L58 34 L70 48 L64 66 L20 70 L10 56 Z', shade('ab', ['#a9b8c6', '#66758a', '#2c3644']))}${path('M8 26 L52 20 L66 34 L20 42 Z', shade('at', ['#f2f8fc', '#b8c8d6', '#7a8b9c']))}
  ${path('M8 26 L20 42 L20 49 L8 33 Z M20 42 L66 34 L66 41 L20 49 Z', '#4a5868')}${path('M24 30 L46 26.6 L52 32 L28 36.4 Z', '#1b3550')}${path('M27 30.6 L45 27.8 L49 31.6 L29.6 35 Z', '#8ff0ff')}${path('M33 31 L42 29.6 L44 31.4 L35 33 Z', '#ffffff')}
  ${line('M27 54 L31 62 L36 53 L41 61 L46 51 L51 59 L56 50', '#8ff0ff', 1.8)}`;
export const TILES = {
  'Summit Stone': { ...stone }, 'Summit Ring': { ...ring }, 'Summit Drop: Open Air': { ...drop, solid: true },
  'Summit Pillar': { svg: PILLAR, w: 92, h: 94, ox: 39, oy: 38, order: 5, solid: true }, 'Summit Altar': { svg: ALTAR, w: 76, h: 74, ox: 13, oy: 17, order: 5, solid: true },
};
export const DEFS = () => defs.join('');
