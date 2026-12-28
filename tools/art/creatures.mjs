// The pictures of the creatures and people of the Ouradh Desert, drawn for this
// game. Each is an SVG on a field of 60 by 60. Whoever stands is drawn upright,
// feet at (30, 58), and `lean` lays them back the way everyone in this world leans.
// tools/build_art.mjs turns them into pixels, and adds outlines and shadows.

const lean = (body, { turn = -40, x = 14, y = 0, size = 1 } = {}) => `<g transform="translate(${x} ${y}) rotate(${turn} 30 56) translate(30 56) scale(${size}) translate(-30 -56)">${body}</g>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dot = (x, y, r, fill, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`;
// A gradient from the lit left to the shaded right, or along any other line.
const defs = [];
const shade = (id, stops, [x1, y1, x2, y2] = [0, 0, 1, 0.35]) => {
  defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
};
const glow = (id, stops) => {
  defs.push(`<radialGradient id="${id}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`);
  return `url(#${id})`;
};

const SKIN = shade('skin', ['#d79a63', '#a8683a', '#6d3f20']);
const GOLD = shade('gold', ['#fff0a0', '#e0a92e', '#8a5a10']);
const STEEL = shade('steel', ['#ffffff', '#b9c3cc', '#5d6871']);
const LINEN = shade('linen', ['#fffbe8', '#d9cda8', '#8b7c56']);
const STONE = shade('stone', ['#f3dcae', '#c49a62', '#74522f']);

// Long robes, a wrapped head, and whatever is in the hands.
function robed(id, [light, mid, dark], { wrap = [light, mid, dark], sash = '#6b2d1c', veil, hands = '', face = SKIN } = {}) {
  const robe = shade(`${id}r`, [light, mid, dark]), cloth = shade(`${id}w`, wrap);
  return `${path('M22 24 L38 24 L42 57 L34 55 L30 58 L25 55 L18 57 Z', robe)}
    ${line('M27 32 L25 54 M33 32 L35 54', dark, 1.1, 'opacity=".7"')}
    ${path('M22 24 L16 40 L20 42 L26 30 Z', robe)}${path('M38 24 L44 39 L40 42 L34 30 Z', robe)}
    ${dot(18, 42, 2.2, face)}${dot(42, 41, 2.2, face)}
    ${path('M23 35 L37 35 L38 39 L22 39 Z', sash)}
    ${dot(30, 16, 6, face, 6.8)}
    ${path('M22 17 Q21 7 30 6 Q39 7 38 17 L36 14 Q30 11 24 14 Z', cloth)}${path('M37 12 L42 24 L38 26 L35 18 Z', cloth)}
    ${line('M23 11 Q30 7 37 12', dark, 0.9, 'opacity=".6"')}
    ${veil ? path('M24 17 L36 17 L35 25 L30 27 L25 25 Z', cloth) : ''}
    ${dot(27.7, 15.6, 1, '#1a0f08')}${dot(32.3, 15.6, 1, '#1a0f08')}${hands}`;
}
const scimitar = `${line('M42 41 L45 36', '#5b3516', 2.6)}${path('M45 37 Q54 28 50 12 Q58 26 47 39 Z', STEEL)}`;
const townsman = (id, colours, wrap, sash) => lean(robed(id, colours, { wrap, sash }), { size: 0.95 });

// Someone wound in strips of linen from head to foot.
function wound(id, stops, { eyes = '#ffb43a', more = '' } = {}) {
  const c = shade(`${id}c`, stops), dark = stops.at(-1);
  const strips = [];
  for (let y = 20; y < 38; y += 3.4) strips.push(`M22 ${y} L38 ${y + 2.2}`);
  for (let y = 40; y < 57; y += 3.6) strips.push(`M22 ${y} L29 ${y + 1.6}`, `M31 ${y + 1.6} L38 ${y}`);
  return `${path('M23 19 L37 19 L36 38 L38 57 L32 57 L30 42 L28 57 L22 57 L24 38 Z', c)}
    ${line('M24 21 L14 25 L6 21', c, 4.6)}${line('M36 21 L45 27 L52 22', c, 4.6)}
    ${line('M12 27 L10 33 M47 28 L49 36', stops[1], 1.3)}
    ${dot(30, 12, 5.6, c, 6.8)}${line(`${strips.join(' ')} M25 9 L35 11 M25 15.6 L35 14.6 M18 22 L17 26 M41 22 L40 27`, dark, 0.9)}
    ${path('M25 11.6 L35 11.6 L35 14 L25 14 Z', '#241a10')}${dot(27.8, 12.8, 1, eyes)}${dot(32.2, 12.8, 1, eyes)}${more}`;
}

// Hewn of one block, with a door for a chest if it is the keeper of one.
function hewn(id, keeper) {
  const s = shade(`${id}s`, ['#f6e2b8', '#cda468', '#7a5632']), side = '#7a5632', lapis = '#2f5fb0';
  return `${path('M20 40 L29 40 L29 58 L18 58 Z', s)}${path('M31 40 L40 40 L42 58 L31 58 Z', s)}
    ${path('M16 18 L44 18 L41 41 L19 41 Z', s)}
    ${path('M16 18 L9 22 L7 40 L13 42 L18 28 Z', s)}${path('M44 18 L51 22 L53 40 L47 42 L42 28 Z', s)}
    ${path('M6 40 L14 41 L13 48 L6 47 Z', s)}${path('M46 41 L54 40 L54 47 L47 48 Z', s)}
    ${path('M23 5 L37 5 L39 18 L21 18 Z', s)}${path('M21 5 L39 5 L40 8 L20 8 Z', lapis)}
    ${path('M25 11 L29 11 L29 13 L25 13 Z M31 11 L35 11 L35 13 L31 13 Z', keeper ? '#ffdf5a' : '#3a2512')}
    ${line('M27 16 L33 16 M20 48 L28 48 M32 48 L40 48 M10 30 L15 31 M45 31 L50 30', side, 1)}
    ${keeper ? `${path('M22 21 L38 21 L36 39 L24 39 Z', '#3a2210')}${path('M23.6 22.4 L29.6 22.4 L29.6 38 L25 38 Z M30.4 22.4 L36.4 22.4 L35 38 L30.4 38 Z', '#8a4a1c')}${dot(30, 29, 5, GOLD)}${dot(30, 29, 2.6, '#c33b1c')}`
    : `${line('M22 24 L38 24 M22 36 L38 36', lapis, 1.8)}${dot(30, 30, 3.6, GOLD)}${line('M37 9 L33 20 L36 27', side, 0.9)}`}`;
}

// A troll: more belly than legs, long arms, and a head that sits low.
function troll(id, [light, mid, dark], { shirt = '', head = '', hands = '' } = {}) {
  const hide = shade(`${id}t`, [light, mid, dark]);
  return `${path('M21 42 L29 42 L28 58 L17 58 Z', hide)}${path('M31 42 L40 42 L43 58 L32 58 Z', hide)}
    ${path('M17 21 Q30 15 43 21 Q50 36 41 46 Q30 51 19 46 Q10 36 17 21 Z', hide)}
    ${shirt}
    ${line('M17 23 Q8 30 9 42', hide, 5.6)}${line('M43 23 Q52 30 51 42', hide, 5.6)}${dot(9, 43, 3.4, mid)}${dot(51, 43, 3.4, mid)}
    ${path('M20 13 L13 8 L18 17 Z M40 13 L47 8 L42 17 Z', hide)}${dot(30, 13, 9.4, hide, 8.4)}
    ${path('M24 15 Q30 13 36 15 L35 20 Q30 22 25 20 Z', light)}${path('M26 18 L27.4 13.6 L28.6 18 Z M31.4 18 L32.6 13.6 L34 18 Z', '#fff6dc')}${line('M25.4 18.2 L34.6 18.2', '#2a120a', 1)}
    ${line('M24 8.6 L28.6 10.4 M36 8.6 L31.4 10.4', dark, 1.5)}${dot(26.6, 11.4, 1.1, '#ffd23a')}${dot(33.4, 11.4, 1.1, '#ffd23a')}
    ${head}${hands}`;
}

// ---- those on all fours, or none: drawn as they lie ----

const crocodile = (id, [light, mid, dark], belly, eye) => {
  const hide = shade(`${id}h`, [light, mid, dark], [0.2, 0, 0.7, 1]);
  return `${line('M20 41 L14 35 M27 48 L29 55 M36 27 L31 21 M42 35 L49 38', dark, 3.4)}
    ${path('M50 4 Q59 14 50 25 Q46 34 37 40 Q30 47 21 50 L8 58 Q2 58 3 53 L13 43 Q17 35 25 29 Q35 23 43 19 Q52 14 50 4 Z', hide)}
    ${path('M21 50 L8 58 Q3 58 3 54.6 L18 45.6 Z', belly)}
    ${line('M4 54.6 L18 46', '#2a1c0c', 0.9)}
    ${line('M7 53.2 l.6 1.8 M10 51.4 l.6 1.8 M13 49.6 l.6 1.8', '#fffbe0', 1.1)}
    ${line('M51 9 Q53 14 47 19 Q38 26 29 31 Q23 35 20 40', dark, 1.2, 'stroke-dasharray=".2 3"')}
    ${line('M53 12 Q53 20 46 25 Q38 32 28 37', light, 2.2, 'stroke-dasharray=".2 3.6"')}
    ${line('M31 32 L36 38 M25 36 L30 43 M37 28 L42 33', dark, 0.8, 'opacity=".7"')}
    ${dot(17, 41.4, 2.1, light)}${dot(16.6, 41.6, 1.1, eye)}${dot(6, 52, 0.9, dark)}`;
};

const jackal = () => {
  const fur = shade('jf', ['#f0c274', '#b9793a', '#5f3718'], [0, 0, 0.6, 1]), dark = '#3a2010';
  return `${line('M19 40 L14 56 M24 42 L22 58 M36 36 L40 53 M41 33 L47 49', fur, 3)}
    ${path('M46 22 Q56 20 57 32 Q52 27 46 29 Z', dark)}
    ${path('M17 28 Q24 24 33 23 Q44 19 47 26 Q47 35 38 38 Q28 43 20 42 Q14 38 17 28 Z', fur)}
    ${path('M17 27 Q26 23 34 22 Q44 18 47 25 Q36 25 28 29 Q22 32 18 32 Z', dark, 'opacity=".55"')}
    ${path('M21 33 L10 26 L2 30 L3 33 L11 36 L16 41 Z', fur)}${path('M10 27 L9 12 L15 24 Z M15 26 L18 13 L21 27 Z', fur)}${path('M10.6 24 L10.4 16 L13.4 24 Z', dark)}
    ${dot(3, 31, 1.5, '#120a05')}${dot(10, 29.4, 1.1, '#ffe14d')}${line('M4 33 L11 35', dark, 0.8)}`;
};

const scorpion = () => {
  const glass = shade('sg', ['#d8fff6', '#4fc7b4', '#12564f'], [0, 0, 0.7, 1]), dark = '#0c3b37';
  return `${line('M22 34 L10 28 M23 38 L9 38 M27 42 L17 51 M36 28 L43 18 M39 31 L51 27 M40 36 L53 40', dark, 2)}
    ${line('M38 26 Q50 18 47 9 Q43 2 34 5 Q28 8 31 14', glass, 5.4)}${line('M44 20 L49 22 M46 12 L51 11 M41 6 L43 2', dark, 1)}
    ${path('M30 13 L35 14 L29 22 Z', '#ffcf4a')}
    ${path('M38 24 Q46 30 40 37 Q33 44 24 44 Q17 41 20 34 Q27 24 38 24 Z', glass)}
    ${line('M35 26 Q40 32 37 38 M30 28 Q35 34 31 42 M26 31 Q30 36 26 43', dark, 1.1)}
    ${line('M20 42 Q10 44 8 50', glass, 3.6)}${line('M25 45 Q22 54 26 56', glass, 3.6)}
    ${path('M8 47 L2 50 L5 58 L8 53 L13 56 L12 49 Z', glass)}${path('M25 52 L20 57 L28 59.4 L34 57 L29 54 Z', glass)}
    ${dot(21.6, 38, 1.1, '#ffcf4a')}${dot(24, 41, 1.1, '#ffcf4a')}`;
};

// A worm that stands out of the sand, all throat.
const worm = (id, [light, mid, dark], big) => {
  const hide = shade(`${id}h`, [light, mid, dark], [0, 0.2, 1, 0.8]);
  const teeth = [];
  for (let n = 0; n < 11; n++) {
    const a = (n / 11) * Math.PI * 2, x = 20 + Math.cos(a) * 11.6, y = 18 + Math.sin(a) * 12, w = 0.24;
    teeth.push(`M${20 + Math.cos(a - w) * 12} ${18 + Math.sin(a - w) * 12.6} L${20 + Math.cos(a) * 5.4} ${18 + Math.sin(a) * 5.6} L${20 + Math.cos(a + w) * 12} ${18 + Math.sin(a + w) * 12.6} Z`, x && y ? '' : '');
  }
  return `${dot(43, 52, 15, '#c9a24e', 6.4)}${dot(43, 51, 11, '#8a6424', 4)}
    ${path('M10 26 Q20 40 29 42 Q35 46 34 53 L53 52 Q55 36 44 25 Q36 16 29 10 Z', hide)}
    ${line('M15 33 Q28 30 33 14 M22 38 Q35 34 40 21 M29 42 Q41 39 47 29 M33 47 Q45 46 51 37', dark, 1.5)}
    ${line('M17 34 Q29 32 35 17 M31 43 Q43 40 48 31', light, 0.9, 'opacity=".8"')}
    ${dot(20, 18, 14.6, hide, 15)}${dot(20, 18, 12.4, '#5a1420', 12.8)}${dot(20, 18, 7.4, '#1b0508', 7.6)}
    ${path(teeth.join(' '), '#fff4d2')}
    ${big ? `${path('M7 10 L1 3 L11 6 Z M15 3 L15 -3 L21 3 Z M29 6 L36 1 L33 10 Z M5 21 L-2 22 L7 27 Z', GOLD)}` : ''}`;
};

const bat = () => {
  const fur = shade('bf', ['#8a5a5c', '#4e2a30', '#1f0e14'], [0, 0, 0.6, 1]), skin = shade('bw', ['#b04a4a', '#6e2030', '#2c0a14'], [0, 0, 0.8, 1]), bone = '#d99a8a';
  return `${path('M27 28 Q22 12 6 8 Q0 18 1 34 Q6 29 11 34 Q14 30 18 36 Q22 32 27 38 Z', skin)}${path('M33 28 Q38 12 54 8 Q60 18 59 34 Q54 29 49 34 Q46 30 42 36 Q38 32 33 38 Z', skin)}
    ${line('M27 28 Q22 13 6 8 L11 34 M6 8 L1 34 M6 8 Q14 20 18 36 M33 28 Q38 13 54 8 L49 34 M54 8 L59 34 M54 8 Q46 20 42 36', bone, 1.1)}
    ${path('M30 22 Q37 25 36 36 Q34 46 30 49 Q26 46 24 36 Q23 25 30 22 Z', fur)}${line('M28 48 L26 54 M32 48 L34 54', '#1f0e14', 1.8)}
    ${path('M24 17 L21 5 L29 13 Z M36 17 L39 5 L31 13 Z', fur)}${dot(30, 19, 6.8, fur, 6.4)}
    ${dot(27.2, 17.6, 1.5, '#ffd23a')}${dot(32.8, 17.6, 1.5, '#ffd23a')}${path('M26.6 21.6 L33.4 21.6 L32.2 23.4 L31.6 26 L30.8 23.4 L29.2 23.4 L28.4 26 L27.8 23.4 Z', '#fff6dc')}`;
};

const goat = () => `${line('M22 38 L20 52 M27 40 L27 54 M38 35 L40 49 M42 33 L46 46', '#6b5a48', 2.4)}${path('M20 28 Q30 22 43 24 Q48 30 43 36 Q30 43 21 39 Q17 34 20 28 Z', shade('gt', ['#fff8ea', '#cbbca2', '#7a6a54']))}
  ${path('M22 31 L14 22 L8 27 L10 31 L17 37 Z', '#e8dcc4')}${line('M15 22 Q18 14 25 15 M12 23 Q13 16 19 13', '#5b4630', 1.9)}${dot(12, 26.4, 1, '#120a05')}${line('M10 31 L10 36', '#a89878', 1.8)}`;
const heron = () => `${line('M29 40 L28 56 M33 40 L35 55', '#3d3a30', 1.5)}${path('M20 32 Q30 24 46 30 L53 37 Q38 43 27 40 Q21 38 20 32 Z', shade('hr', ['#f2f6fa', '#9fb1c2', '#50647a']))}${line('M23 34 Q14 28 19 20 Q23 14 17 10', '#dfe7ee', 3)}${dot(17, 9, 3, '#eef3f7')}${path('M15 8 L4 12 L15 11.4 Z', '#e0a92e')}${line('M18 7 L26 6', '#24313f', 1.4)}${dot(16.6, 8.6, 0.8, '#120a05')}`;

// Someone cut out of the dark.
const unlit = () => `${path('M30 3 Q39 4 39 14 Q40 20 46 26 Q50 38 47 58 Q43 50 40 57 Q36 48 32 58 Q28 49 24 57 Q20 50 14 58 Q11 38 15 26 Q20 20 21 13 Q22 4 30 3 Z', shade('un', ['#4b3a78', '#1c1236', '#07040f']))}
  ${line('M16 28 L6 38 L4 46 M44 28 L54 37 L57 45', '#1c1236', 3)}${line('M4 46 L1 51 M4 46 L5 52 M57 45 L55 52 M57 45 L60 50', '#4b3a78', 1.3)}
  ${dot(26.4, 13, 2, '#fff6d0', 1.5)}${dot(33.6, 13, 2, '#fff6d0', 1.5)}${line('M20 30 Q24 42 20 52 M38 28 Q35 40 39 52', '#5d4a90', 0.8, 'opacity=".8"')}`;

const creeper = () => {
  const c = shade('cr', ['#6a5aa0', '#241a44', '#08050f'], [0, 0, 0.6, 1]), legs = [];
  for (let n = 0; n < 6; n++) { const x = 14 + n * 6.4, y = 45 - n * 5.4; legs.push(`M${x} ${y} Q${x - 9} ${y - 10} ${x - 13} ${y - 2}`, `M${x + 3} ${y + 2} Q${x + 12} ${y + 5} ${x + 9} ${y + 14}`); }
  return `${line(legs.join(' '), '#120b24', 1.9)}${line('M11 49 Q22 44 30 33 Q38 21 51 15', c, 11.5)}${line('M17 41 L23 48 M23 35 L30 42 M29 28 L36 35 M35 21 L42 28 M42 16 L48 22', '#07040f', 1.3)}
    ${[[8, 48], [11, 45], [10, 51.4], [14, 48.6]].map(([x, y]) => dot(x, y, 1.25, '#fff6d0')).join('')}${line('M7 53 L3 57 M11 55 L10 60', '#6a5aa0', 1.8)}`;
};

// The sun that was sold. What is left is the rim.
const hollow = () => {
  const rays = [];
  for (let n = 0; n < 16; n++) {
    const a = (n / 16) * Math.PI * 2, r = n % 2 ? 24 : 29.4, w = 0.13;
    const at = (t, d) => `${30 + Math.cos(t) * d} ${30 + Math.sin(t) * d}`;
    rays.push(`M${at(a - w, 17)} Q${at(a - w * 0.2, 22)} ${at(a + w, r)} Q${at(a + w, 21)} ${at(a + w * 1.5, 17)} Z`);
  }
  return `${path(rays.join(' '), glow('ray', [[0, '#fff6c0'], [0.6, '#ffb52e'], [1, '#d4380e']]), 'transform="rotate(8 30 30)"')}
    ${dot(30, 30, 20, glow('rim', [[0, '#fff'], [0.8, '#fff3b0'], [0.92, '#ffc23a'], [1, '#e8590c']]))}
    ${dot(30.8, 30.8, 16.4, glow('void', [[0, '#000'], [0.75, '#05020c'], [1, '#2a1650']]))}
    ${path('M19 26 Q25 20 31 25 Q26 28 19 26 Z M33 25 Q38 21 43 27 Q37 29 33 25 Z', '#ff7a1c')}${dot(26, 24.8, 1.3, '#fff6c0')}${dot(37.4, 25.8, 1.3, '#fff6c0')}
    ${line('M21 37 Q31 45 41 36', '#ff7a1c', 1.4)}`;
};
const mote = () => `${dot(30, 34, 15, glow('mo', [[0, '#fffbe0'], [0.3, '#ffd34d'], [0.62, '#f0791a'], [1, '#a82a08']]))}${path('M30 5 L33 21 L47 13 L41 27 L56 33 L41 38 L46 52 L33 46 L29 59 L25 46 L12 52 L18 38 L4 34 L18 28 L13 14 L26 21 Z', glow('mr', [[0, '#fffbe0'], [0.4, '#ffd34d'], [1, '#e0560f']]))}${dot(26, 33, 1.7, '#4a1204')}${dot(34, 33, 1.7, '#4a1204')}`;

const sunstaff = (x) => `${line(`M${x} 58 L${x} 8`, '#7a4a1a', 2)}${dot(x, 6, 5.2, GOLD)}${dot(x, 6, 2.6, '#c33b1c')}`;

// By number, as the rules name them.
export const CREATURES = {
  1001: jackal(),
  1002: scorpion(),
  1003: crocodile('cc', ['#c9c07a', '#7f8238', '#363c14'], '#e6dcae', '#ffcf2e'),
  1004: crocodile('op', ['#fbf3dc', '#b9a98a', '#5a4b38'], '#fff8e6', '#ff3b1c'),
  1005: lean(robed('ra', ['#d8634a', '#94301f', '#4a120c'], { veil: true, sash: '#e0b34a', hands: scimitar })),
  1006: lean(robed('rb', ['#e0c48a', '#a37b3e', '#54391a'], { veil: true, sash: '#94301f', wrap: ['#d8634a', '#94301f', '#4a120c'] })),
  1007: lean(robed('rm', ['#5fa8b8', '#25606f', '#0f2f3a'], { veil: true, sash: '#e0b34a', hands: `${dot(18, 40, 4.4, glow('sm', [[0, '#fff'], [0.4, '#ffe9a0'], [1, '#c98a2a']]))}${line('M42 56 L43 20', '#5b3516', 2)}${path('M39 20 Q43 9 47 20 Q43 17 39 20 Z', GOLD)}` })),
  1008: lean(wound('wd', ['#f6edcf', '#c3b383', '#6e5d38'])),
  1009: lean(wound('wa', ['#b9c7a4', '#73835f', '#36402a'], { eyes: '#9dff6a', more: path('M24 8 Q30 1 36 8 L37 11 L23 11 Z', '#2f5fb0') })),
  // The embalmer: a bronze mask, an apron, and his hook.
  1010: lean(`${robed('em', ['#efe5cc', '#a89a7c', '#4c4230'], { sash: '#7a1a12', wrap: ['#3d5a48', '#1f3529', '#0c1812'] })}
    ${path('M24 28 L36 28 L38 54 L22 54 Z', shade('ap', ['#c9583f', '#8a2417', '#45100a']))}${line('M27 38 L26 50 M32 34 L33 46', '#3a0c06', 1.4)}
    ${path('M24 11 L36 11 L35 21 L30 25 L25 21 Z', shade('mk', ['#ffd98a', '#b5702a', '#5c3210']))}${path('M25.6 14 L29 15 L26 16.4 Z M34.4 14 L31 15 L34 16.4 Z', '#0a1a10')}${line('M28 20.6 L32 20.6', '#3a1c08', 0.9)}
    ${line('M42 41 L45 22 Q47 13 40 14 Q36 16 39 20', STEEL, 2)}${path('M14 40 L21 40 L22 50 L13 50 Z', shade('jr', ['#bfe0d6', '#4c8f80', '#1d4a40']))}${line('M14 42 L21 42', '#e0a92e', 1.4)}`, { size: 1.02 }),
  1011: lean(hewn('st'), { size: 0.98 }),
  1012: lean(hewn('dk', true), { size: 1.04 }),
  // The queen's guard: gilded scales, a tall shield and a spear.
  1013: lean(`${path('M24 38 L36 38 L37 57 L32 57 L30 45 L28 57 L23 57 Z', SKIN)}${path('M22 34 L38 34 L40 47 L20 47 Z', LINEN)}${path('M22 19 L38 19 L38 36 L22 36 Z', GOLD)}
    ${line('M23 23 Q26 26 30 23 Q34 26 37 23 M23 28 Q26 31 30 28 Q34 31 37 28 M23 33 Q26 36 30 33 Q34 36 37 33', '#7a4d0e', 0.9)}
    ${line('M38 21 L45 30', SKIN, 3.6)}${line('M46 58 L45 2', '#7a4a1a', 1.8)}${path('M45 -3 L49 6 L45 10 L41 6 Z', STEEL)}
    ${path('M8 22 Q15 17 22 22 L22 47 Q15 52 8 47 Z', shade('sh', ['#4f86d8', '#234a94', '#0f2350']))}${dot(15, 34, 4.6, GOLD)}${line('M8 22 Q15 17 22 22 L22 47 Q15 52 8 47 Z', '#e0a92e', 1.2)}
    ${dot(30, 12, 5.4, SKIN, 6.2)}${path('M23 13 Q22 3 30 3 Q38 3 37 13 L38 21 L34 19 L34 10 L26 10 L26 19 L22 21 Z', shade('hd', ['#4f86d8', '#234a94', '#0f2350']))}${line('M24 9 L36 9', '#ffd84d', 1.6)}${dot(28, 13, 0.9, '#1a0f08')}${dot(32, 13, 0.9, '#1a0f08')}`),
  1014: lean(`${path('M23 20 L37 20 L42 57 L18 57 Z', LINEN)}${line('M27 30 L24 55 M33 30 L36 55', '#a8986c', 1)}${path('M21 19 Q30 27 39 19 L38 25 Q30 31 22 25 Z', GOLD)}
    ${line('M23 22 L15 32 L22 36', SKIN, 3.4)}${line('M37 22 L45 32', SKIN, 3.4)}${sunstaff(46)}${path('M27 30 L33 30 L34 57 L26 57 Z', '#c33b1c')}
    ${dot(30, 12, 5.6, SKIN, 6.8)}${line('M25 8 Q30 5 35 8', '#ffd84d', 1.5)}${dot(28, 12.4, 1, '#1a0f08')}${dot(32, 12.4, 1, '#1a0f08')}${path('M28.6 17 L31.4 17 L30.6 22 L29.4 22 Z', '#1a0f08')}`),
  // The queen: black hair, a crown with the sun in it, and gold that has outlived her.
  1015: lean(`${path('M22 21 Q14 38 12 58 Q21 53 30 58 Q39 53 48 58 Q46 38 38 21 Z', shade('qg', ['#fffdf0', '#e6d6a4', '#8c7440']))}${line('M26 34 Q22 46 21 55 M34 34 Q38 46 39 55 M30 36 L30 57', '#b39a5c', 0.9)}
    ${path('M24 32 L36 32 L38 38 L31 38 L32 57 L28 57 L29 38 L22 38 Z', shade('qs', ['#4f86d8', '#234a94', '#0f2350']))}
    ${path('M20 20 Q30 31 40 20 L41 25 Q30 37 19 25 Z', GOLD)}${line('M21 23 Q30 33 39 23', '#c33b1c', 1.1)}
    ${line('M23 23 L13 31 L8 24', SKIN, 3.2)}${line('M37 23 L46 32 L51 26', SKIN, 3.2)}${line('M12 30 L10.6 28 M47.4 31 L49 29.4', '#ffd84d', 3.4)}
    ${dot(7, 20, 4.4, glow('ql', [[0, '#fff'], [0.45, '#fff0a0'], [1, '#ff9a1c']]))}
    ${path('M22 12 Q21 4 30 4 Q39 4 38 12 L41 26 L35 24 L35 11 L25 11 L25 24 L19 26 Z', shade('qh', ['#4a4660', '#17141f', '#050408']))}${dot(30, 13.4, 5, shade('qf', ['#e8c79a', '#b98a58', '#7a5230']), 6)}
    ${path('M22 8 L38 8 L37 5 L33 5 L30 -1 L27 5 L23 5 Z', GOLD)}${dot(30, 0, 4.6, GOLD)}${dot(30, 0, 2.6, '#15080a')}
    ${line('M26 12.6 L29 13 M34 12.6 L31 13', '#120a14', 1.5)}${dot(27.8, 13.3, 0.8, '#fff6c0')}${dot(32.2, 13.3, 0.8, '#fff6c0')}${line('M28.8 17 L31.2 17', '#8a2417', 1)}`, { size: 1.02 }),
  1016: worm('wm', ['#ffe0a0', '#cf8f45', '#6a3c18'], true),
  1017: lean(unlit(), { size: 0.98 }),
  1018: creeper(),
  1019: hollow(),
  1020: mote(),
  1021: worm('sl', ['#f2dcb0', '#b98a58', '#5f3c20']),
  // Pazuzu's, under the haunted house of Rift Glacier.
  1060: bat(),
  // The people of Tamarisk, and what they keep.
  1030: townsman('t0', ['#8fc4e8', '#3d78a8', '#1b3c5c'], ['#fffbe8', '#d9cda8', '#8b7c56'], '#e0b34a'),
  1031: townsman('t1', ['#f3d9a0', '#c0914a', '#6b4a1e'], ['#d8634a', '#94301f', '#4a120c'], '#3d78a8'),
  1032: townsman('t2', ['#b7d69a', '#6a9150', '#324a24'], ['#f3d9a0', '#c0914a', '#6b4a1e'], '#6b2d1c'),
  1033: townsman('t3', ['#e6b0c4', '#a85a78', '#582a3c'], ['#fff0d0', '#d8b078', '#80603a'], '#f3d9a0'),
  1034: townsman('t4', ['#fffbe8', '#d9cda8', '#8b7c56'], ['#8fc4e8', '#3d78a8', '#1b3c5c'], '#a85a78'),
  1035: townsman('t5', ['#8a7ab0', '#4d3e74', '#241a3c'], ['#8a7ab0', '#4d3e74', '#241a3c'], '#e0b34a'),
  1040: goat(),
  // The Troll King's courtyard: the sergeant, an engine hand, and the cook in the stocks.
  1050: lean(troll('ds', ['#a9c07a', '#647f42', '#2e3f1e'], {
    shirt: `${path('M18 21 Q30 27 42 21 Q48 34 42 42 L18 42 Q12 34 18 21 Z', shade('dc', ['#d8503a', '#982418', '#4c0e0a']))}${line('M19 23 L40 41 M41 23 L20 41', '#e8d8a8', 2)}${path('M17 40 L43 40 L43 44 L17 44 Z', '#3a2210')}${dot(30, 42, 2.6, GOLD)}${line('M38 43 L39 49', '#e0a92e', 1.6)}${dot(39, 50, 1.8, GOLD)}`,
    head: `${path('M20 9 Q21 0 30 0 Q39 0 40 9 L43 10 L17 10 Z', STEEL)}${path('M29 -4 L31 -4 L33 1 L27 1 Z', '#d8503a')}${line('M27 20 L25 26', '#e8d8a8', 0.8)}${dot(25, 27, 1.8, GOLD)}`,
    hands: `${line('M51 46 L54 14', '#6b431f', 3.2)}${path('M49 16 L52 2 L58 3 L59 16 L55 20 Z', shade('db', ['#a87844', '#6e4a26', '#38220e']))}${line('M51 6 L48 4 M50 12 L47 11 M58 7 L61 6 M59 13 L62 13', '#dfe6ec', 1.8)}` }), { size: 1 }),
  1051: lean(troll('eh', ['#b8a68a', '#7c6a50', '#3c3022'], {
    shirt: `${path('M20 24 L40 24 L43 48 L17 48 Z', shade('ea', ['#9a6a38', '#6a431e', '#33200e']))}${line('M20 24 L18 20 M40 24 L42 20', '#33200e', 1.6)}${path('M24 34 L36 34 L36 41 L24 41 Z', '#4a2e14')}`,
    head: `${path('M20 10 Q22 3 30 3 Q38 3 40 10 Q30 6 20 10 Z', '#6a431e')}${line('M20 10 Q30 6 40 10', '#d0a060', 1.2)}`,
    hands: `${dot(30, 45, 10.6, shade('es', ['#e6e6e0', '#9a9a94', '#4a4a48'], [0.1, 0, 0.8, 1]), 9)}${line('M25 41 L29 44 L27 49 M34 40 L36 45', '#5a5a56', 1)}${line('M10 42 L20 47 M50 42 L40 47', '#7c6a50', 5)}` }), { size: 0.98 }),
  // Trolls who have learned a hero's trade: fighter, wizard, thaumaturge, martial artist.
  1054: lean(troll('tf', ['#9fb48a', '#5c7650', '#283a26'], {
    shirt: `${path('M18 20 Q30 26 42 20 Q47 34 42 44 L18 44 Q13 34 18 20 Z', STEEL)}${line('M30 24 L30 43 M19 33 Q30 38 41 33', '#454d54', 1.3)}${path('M12 20 Q18 14 23 21 L19 29 L10 27 Z M48 20 Q42 14 37 21 L41 29 L50 27 Z', STEEL)}`,
    head: `${path('M20 12 Q20 1 30 1 Q40 1 40 12 L37 12 L35 8 L25 8 L23 12 Z', STEEL)}${path('M20 6 L12 -1 L21 2 Z M40 6 L48 -1 L39 2 Z', '#efe2c0')}`,
    hands: `${line('M50 47 L57 14', '#dfe6ec', 4.4)}${line('M51 45 L57 16', '#7d8890', 1)}${line('M45 41 L56 44', GOLD, 2.6)}${path('M-1 28 Q8 23 18 28 L17 44 Q9 54 0 44 Z', shade('tg', ['#e0604a', '#a02a1c', '#520f0a']))}${path('M8 31 L10.6 37 L16 37 L11.6 40.6 L13 46 L8 43 L3.4 46 L5 40.6 L1 37 L5.6 37 Z', GOLD)}` }), { size: 1 }),
  1055: lean(troll('tw', ['#8fc0c8', '#4d808c', '#203c46'], {
    shirt: `${path('M17 20 Q30 26 43 20 L50 58 Q30 63 10 58 Z', shade('tx', ['#6a7af0', '#3340a8', '#141a52']))}${line('M30 24 L30 59', '#ffd34d', 1.8)}${line('M12 54 Q30 59 48 54', '#ffd34d', 1.8)}${path('M20 36 l1.4 3 3 .4 -2.2 2 .6 3 -2.8 -1.4 -2.8 1.4 .6 -3 -2.2 -2 3 -.4 Z M40 42 l1.2 2.6 2.6 .4 -2 1.8 .6 2.6 -2.4 -1.2 -2.4 1.2 .6 -2.6 -2 -1.8 2.6 -.4 Z', '#ffd34d')}`,
    head: `${path('M14 9 Q30 15 46 9 Q38 4 36 0 L28 -14 L25 -1 Q22 5 14 9 Z', shade('ty', ['#6a7af0', '#3340a8', '#141a52']))}${line('M21 5 Q30 9 39 5', '#ffd34d', 2)}`,
    hands: `${line('M51 58 L53 12', '#6b431f', 3)}${dot(53, 8, 6, shade('tz', ['#fff3c0', '#ff9a2e', '#c22a10']))}${dot(51.4, 6, 1.6, '#fffbe8')}${dot(8, 44, 5, shade('tb', ['#ffffff', '#9fe4ff', '#3a8ac8']))}` }), { size: 1 }),
  1056: lean(troll('tt', ['#b7a6c8', '#75628e', '#362a48'], {
    shirt: `${path('M17 20 Q30 26 43 20 L49 58 Q30 63 11 58 Z', shade('tc', ['#fffaf0', '#d8ccb4', '#80745e']))}${path('M20 21 L26 23 L25 60 L18 59 Z M40 21 L34 23 L35 60 L42 59 Z', shade('td', ['#5fd08a', '#238a4c', '#0c4422']))}${line('M30 28 L30 40 M25.6 32.6 L34.4 32.6', GOLD, 2.4)}`,
    head: `${line('M23 5 L18 -4 L12 -7 M18 -4 L19 -11 M37 5 L42 -4 L48 -7 M42 -4 L41 -11', '#e8dcc0', 2.4)}${path('M20 11 Q21 2 30 2 Q39 2 40 11 Q30 6 20 11 Z', shade('te', ['#5fd08a', '#238a4c', '#0c4422']))}`,
    hands: `${line('M9 59 L8 16', '#8a6a3a', 3)}${path('M8 0 Q15 8 12 14 Q8 19 4 14 Q1 8 8 0 Z', '#4be08a')}${path('M8 6 Q11.4 10 8.4 14 Q4.6 11 8 6 Z', '#e6fff0')}${dot(51, 43, 5.4, '#8dff9a', undefined)}${dot(51, 43, 2.6, '#f0fff4')}` }), { size: 1 }),
  1058: lean(troll('tj', ['#c0a99a', '#86695a', '#3e2c24'], {
    shirt: `${path('M18 21 Q30 27 42 21 Q48 34 43 50 L17 50 Q12 34 18 21 Z', shade('tk', ['#7a6a5c', '#453a32', '#1c1713']))}${line('M20 22 L38 44', '#1c1713', 3)}${dot(29, 33, 2.4, STEEL)}${path('M16 41 L44 41 L44 46 L16 46 Z', '#6a431e')}${dot(37, 49, 4.4, GOLD)}${dot(37, 49, 2.4, '#453a32')}${line('M35 53 L33 59 M37 54 L37.6 60 M40 52 L43 58', GOLD, 1.8)}`,
    head: `${path('M19 13 Q18 1 30 1 Q42 1 41 13 L41 17 L34 12 L30 14 L26 12 L19 17 Z', shade('tl', ['#5a4a40', '#2e2520', '#120e0b']))}`,
    hands: `${line('M51 44 L56 34 L51 27 L56 19 L51 12', '#454d54', 3.6)}${line('M51 44 L56 34 L51 27 L56 19 L51 12', '#dfe6ec', 1.6, 'stroke-dasharray="3 2"')}${line('M51 12 Q46 3 54 1 Q61 2 58 9', '#dfe6ec', 3)}${dot(8, 46, 4.6, STEEL)}` }), { size: 1.02 }),
  1057: lean(troll('tm', ['#d6b06a', '#96702e', '#4a3210'], {
    shirt: `${path('M18 21 L30 36 L42 21 Q48 34 42 45 L18 45 Q12 34 18 21 Z', shade('tn', ['#ffffff', '#d8d8d4', '#7c7c78']))}${path('M17 40 L43 40 L43 45 L17 45 Z', '#1c1c20')}${line('M27 44 L23 54 M29 44 L30 53', '#1c1c20', 2.6)}${path('M17 47 L43 47 L43 53 L32 52 L30 48 L28 52 L16 53 Z', '#d8d8d4')}`,
    head: `${line('M20.6 8 Q30 4 39.4 8', '#d8281c', 3.2)}${line('M39 8 L48 4 M39 8 L49 10', '#d8281c', 2.2)}${dot(30, 0, 3.4, '#2a1a10')}`,
    hands: `${line('M8 38 L10 44 M52 38 L50 44', '#ffffff', 6)}${line('M5.6 40 L11.6 39 M6.4 43 L12.6 42 M48 39 L54.4 40 M47.4 42 L53.6 43', '#a8a8a2', 1)}` }), { size: 1 }),
  1052: `${path('M16 40 L26 34 L44 38 L48 57 L18 58 Z', shade('ck', ['#fff8ea', '#d6c8a8', '#7e6e50']))}${path('M26 42 L38 43 L40 57 L24 57 Z', shade('cl', ['#e88a6a', '#b0492c', '#5c1e10']))}
    ${path('M4 22 L52 14 L56 20 L56 33 L8 42 L4 36 Z', shade('cs', ['#c08a4c', '#8a5a2a', '#4a2c12']))}${line('M5 30 L55 21.6', '#2c1806', 1.4)}${line('M9 25 L20 23 M12 37 L20 35.6 M42 18 L51 16.6 M43 31 L52 29.4', '#5c3614', 1)}
    ${line('M8 40 L10 57 M53 32 L55 53', '#6a431e', 3.6)}
    ${path('M20 20 L12 14 L21 25 Z M38 17 L47 9 L39 22 Z', '#c99a5c')}${dot(30, 23, 9, shade('cf', ['#eec48a', '#c0884c', '#6e4520']), 8.4)}${path('M24 26 L20 31 L30 31.6 L36 27 Z', '#eec48a')}${dot(21.4, 30, 1.3, '#1a0f08')}
    ${dot(26, 21.6, 1.3, '#1a0f08')}${dot(34, 20.6, 1.3, '#1a0f08')}${line('M24 18.6 L28 19.4 M36 17.4 L32 18.8', '#6e4520', 1.1)}
    ${path('M22 16 Q18 8 25 8 Q27 2 33 6 Q41 5 39 14 Z', '#fffdf4')}${line('M22 16 Q30 12 39 14', '#b8ac90', 1.4)}
    ${dot(12, 30, 2.8, '#c0884c')}${dot(47, 24, 2.8, '#c0884c')}${line('M12 30 L10 34 M12 30 L13 35 M47 24 L46 29 M47 24 L49 28', '#c0884c', 1.6)}${dot(52, 26, 2.2, '#dfe6ec')}`,
  1041: heron(),
};
export const DEFS = () => defs.join('');
