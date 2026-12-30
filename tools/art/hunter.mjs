// The hunters, a woman and a man, and the ten animals that go with them. All drawn for this
// game. See build_art.mjs.

const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dot = (x, y, r, fill, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`;
const lean = (body, { turn = -40, x = 14, y = 0, size = 1 } = {}) => `<g transform="translate(${x} ${y}) rotate(${turn} 30 56) translate(30 56) scale(${size}) translate(-30 -56)">${body}</g>`;
const tilt = (body, turn = -14, size = 1, x = 0, y = 0) => `<g transform="translate(${x} ${y}) rotate(${turn} 30 34) translate(30 34) scale(${size}) translate(-30 -34)">${body}</g>`;
const defs = [];
const shade = (id, stops, [x1, y1, x2, y2] = [0, 0, 0.4, 1]) => {
  defs.push(`<linearGradient id="hun-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  return `url(#hun-${id})`;
};
const SKIN = shade('skin', ['#f2cda8', '#c89068', '#84563a'], [0, 0, 1, 0.3]), WOOD = '#8a5a2a', LEATHER = shade('leather', ['#b07a44', '#75481f', '#3a220c'], [0, 0, 1, 0.3]);

const BOW = `${line('M50 8 Q62 28 50 50', '#5a3412', 4.4)}${line('M50 8 Q62 28 50 50', '#c08a4a', 2)}${line('M50 8 L42 29 L50 50', '#f4efe2', 1)}${line('M36 29 L62 29', '#e8dcc0', 1.8)}${path('M66 29 L59 25.6 L59 32.4 Z', '#dfe8f0')}`;
function hunter(id, [light, mid, dark], hair, beard) {
  const cloth = shade(id, [light, mid, dark], [0, 0, 1, 0.3]);
  return lean(`${path('M20 18 L40 18 L47 54 L37 50 L30 55 L23 50 L13 54 Z', cloth)}
    ${path('M23 40 L29 40 L28 57 L20 57 Z M31 40 L37 40 L40 57 L32 57 Z', shade(`${id}l`, ['#8a7a5a', '#554830', '#2a2214']))}${path('M20 50 L28.6 50 L28.4 58.6 L18.6 58.6 Z M31.6 50 L40 50 L41.4 58.6 L31.8 58.6 Z', LEATHER)}
    ${path('M20 20 L40 20 L41 42 L30 45 L19 42 Z', LEATHER)}${path('M19 35 L41 35 L41 38.6 L19 38.6 Z', '#2c1a08')}${dot(30, 36.8, 2.2, '#e8c04a')}
    ${line('M23 20 L39 35', '#3a220c', 2.6)}${path('M14 12 L21 9 L25 27 L18 30 Z', '#5a3412')}${line('M15.6 11 L13.6 3 M18 10 L17 2 M20.4 9 L20.6 1.6', '#f0e6cc', 1.4)}${path('M12 4.6 L13.4 0 L15.4 4 Z M15.6 3.4 L17 -1 L18.6 3 Z', '#c8402c')}
    ${line('M22 23 L15 31 L26 30', cloth, 5)}${line('M39 23 L46 28', cloth, 5)}${BOW}${dot(27, 29.6, 2.7, SKIN)}${dot(49.6, 29, 2.9, SKIN)}
    ${dot(30, 13, 6.4, SKIN, 7.2)}${hair}${path('M21 15 Q20 2 30 1 Q40 2 39 15 Q37 6 30 6 Q23 6 21 15 Z', cloth)}${path('M30 1 L36 -4 L35 3 Z', cloth)}${dot(27.8, 12.6, 1.1, '#1c120a')}${dot(32.4, 12.6, 1.1, '#1c120a')}${beard}`, { size: 0.96 });
}

// An animal on four legs, from the side, walking to the left. `s` is its bulk.
function beast(id, [light, mid, dark], { bulk = 9, marks = '', tail, ears, muzzle = 5, belly = light, eye = '#ffd84a', extra = '', legs = 3.8, long = 0 } = {}) {
  const coat = shade(id, [light, mid, dark]), far = shade(`${id}f`, [mid, dark, dark]);
  return `${line(tail, dark, 4.4)}${line(tail, mid, 2.8)}
    ${line(`M21 38 L${19 - long} 50 L${16 - long} 51 M42 37 L44 50 L41 51.4`, dark, legs + 1.4)}${line(`M21 38 L${19 - long} 50 M42 37 L44 50`, far, legs)}
    ${path(`M14 ${31 - bulk * 0.35} Q26 ${27 - bulk * 0.7} 40 ${29 - bulk * 0.55} Q51 ${28 - bulk * 0.2} 50 37 Q48 45 38 ${35 + bulk * 0.75} Q26 ${36 + bulk * 0.8} 17 ${35 + bulk * 0.55} Q11 38 14 ${31 - bulk * 0.35} Z`, coat)}
    ${path(`M20 ${36 + bulk * 0.45} Q30 ${36 + bulk * 0.9} 40 ${35 + bulk * 0.5} Q30 ${35 + bulk * 0.4} 20 ${36 + bulk * 0.45} Z`, belly)}${marks}
    ${line(`M17 38 L${14 - long} 52 L${10 - long} 53 M47 37 L49 45 L48 53 L44 54`, coat, legs + 0.8)}${line(`M${11 - long} 54 L${9 - long} 54.6 M45 55 L43 55.4`, '#f4efe2', 1.2)}
    ${ears(coat, dark)}${dot(13, 25, bulk * 0.82, coat, bulk * 0.76)}${dot(13 - bulk * 0.72, 27.6, muzzle, belly, muzzle * 0.72)}${dot(13 - bulk * 0.72 - muzzle * 0.72, 26.6, 1.6, '#24140c', 1.2)}
    ${line(`M${13 - bulk * 0.72 - muzzle * 0.5} 29.6 L${13 - bulk * 0.5} 30`, '#24140c', 0.9)}${dot(12 - bulk * 0.16, 23.4, 1.7, '#1a0f08')}${dot(11.7 - bulk * 0.16, 23.2, 1, eye)}${extra}`;
}
const pointed = (coat, dark) => `${path('M8 20 L8 11 L15 18 Z', dark)}${path('M13 18 L18 10 L20 21 Z', coat)}`;
const round = (coat, dark) => `${dot(8.4, 18, 3.2, dark)}${dot(18, 17.6, 3.8, coat)}${dot(18, 18, 2, dark)}`;
const long = 'M48 33 Q58 32 56 22 Q55 16 59 13', stub = 'M49 33 L53 35';
const SPARKS = `${line('M20 18 L25 12 L24 18 L30 11 M36 17 L42 10 L41 17 L47 13 M50 24 L57 20 L53 26 L59 27 M22 47 L25 53 L28 49 L31 56', '#fdf6a0', 2.4)}${line('M20 18 L25 12 L24 18 L30 11 M36 17 L42 10 L41 17 L47 13 M50 24 L57 20 L53 26 L59 27 M22 47 L25 53 L28 49 L31 56', '#ffffff', 1)}`;

// A bird in the air, both wings up, seen a little from above. `w` is how far they reach.
function bird(id, [light, mid, dark], { head, beak, w = 1, tail, wing, eye = '#1a0f08', crest = '', extra = '' }) {
  const body = shade(id, [light, mid, dark]), far = shade(`${id}w`, wing ?? [light, mid, dark], [0, 1, 0.3, 0]);
  const side = `M27 33 Q${24 - 6 * w} ${20 - 4 * w} ${20 - 14 * w} ${17 - 11 * w} Q${19 - 16 * w} ${24 - 8 * w} ${17 - 12 * w} ${26 - 5 * w} L${18 - 9 * w} ${29 - 5 * w} L${19 - 9 * w} ${33 - 5 * w} L${20 - 6 * w} ${35 - 4 * w} L${21 - 5 * w} ${38 - 4 * w} L26 40 Z`;
  return `${tail ?? path('M35 42 L50 53 L45 54 L46 58 L40 55 L38 58 L31 46 Z', shade(`${id}t`, [mid, dark, dark]))}
    ${path(side, far)}<g transform="matrix(-1 0 0 1 61 1)">${path(side, far)}</g>${line(`M25 33 L${20 - 8 * w} ${25 - 8 * w} M25 36 L${20 - 7 * w} ${30 - 6 * w}`, dark, 1)}<g transform="matrix(-1 0 0 1 61 1)">${line(`M25 33 L${20 - 8 * w} ${25 - 8 * w} M25 36 L${20 - 7 * w} ${30 - 6 * w}`, dark, 1)}</g>
    ${path('M23 27 Q30 21 37 29 Q41 40 35 48 Q27 46 24 38 Z', body)}${crest}${dot(26, 24, 6.2, head ?? body, 5.8)}${dot(24, 22.6, 1.7, '#fff')}${dot(23.7, 22.6, 1.1, eye)}${path('M21 21.6 Q13 21 13.6 29 Q17 26 22 27.6 Z', beak)}${line('M29 47 L27 53 L24 54 M27 53 L29 56', '#d8a020', 1.6)}${extra}`;
}
const FLAMES = `${path('M38 44 Q52 44 57 57 Q47 52 44 58 Q42 52 36 55 Q37 49 33 47 Z', shade('flt', ['#fff3a0', '#ff9a1e', '#d42a0a']))}${path('M40 47 Q48 48 51 53 Q45 50 42 53 Z', '#fff6c0')}`;

export const CREATURES = {
  1080: hunter('h1', ['#6fae62', '#386e34', '#163816'], `${path('M23 9 Q20 20 23 27 L26 24 Q23 15 26 9 Z M37 9 Q41 20 38 28 L34 24 Q37 15 34 9 Z', '#8a4a1e')}`, line('M28.6 17 Q30 18 31.6 17', '#a04a3a', 1)),
  1081: hunter('h2', ['#a8935a', '#6b5a2e', '#332a12'], '', `${path('M24 14 Q24 23 30 24 Q36 23 36 14 Q33 18 30 17 Q27 18 24 14 Z', '#5a3416')}`),
  1082: tilt(beast('cat', ['#ffcf8a', '#d98a34', '#8a4a12'], { bulk: 7.4, legs: 2.8, muzzle: 3.4, belly: '#fff2dc', eye: '#9cff6a', tail: long, ears: pointed, marks: line('M22 24 L23 31 M29 23 L30 31 M36 24 L37 32 M43 27 L43 33', '#8a4a12', 1.8) }), -10, 0.86),
  1083: tilt(beast('puma', ['#e8c090', '#b98148', '#6a4220'], { bulk: 8.6, legs: 3.6, muzzle: 4.2, belly: '#fdf0da', tail: 'M48 33 Q60 34 57 45 Q56 50 59 52', ears: round }), -12, 0.98),
  1084: tilt(beast('tiger', ['#ffc066', '#e8801e', '#8a3a08'], { bulk: 10, legs: 4.4, muzzle: 5, belly: '#fff8ec', tail: 'M49 33 Q61 32 57 21 Q55 15 58 11', ears: round,
    marks: line('M21 22 L24 32 L21 38 M27 21 L29 33 M33 21 L35 34 L33 40 M39 22 L40 33 M45 25 L45 36 M9 18 L12 21 M15 17 L15 21 M18 25 L14 26', '#2a1206', 2.2) }), -12, 1.04),
  1085: tilt(beast('bear', ['#a87848', '#6e4420', '#33200c'], { bulk: 13, legs: 6.4, muzzle: 5.6, belly: '#c89c6a', tail: stub, ears: round, eye: '#ffb84a' }), -10, 1.04, 0, 1),
  1086: tilt(beast('storm', ['#b8e2ff', '#4a86d8', '#1a2c70'], { bulk: 13, legs: 6.4, muzzle: 5.6, belly: '#e6f6ff', tail: stub, ears: round, eye: '#ffffff', extra: SPARKS }), -10, 1.06, 0, 1),
  1087: tilt(`${line('M41 40 Q56 44 55 30 Q54 22 48 25', '#4a2c14', 3.6)}${line('M27 44 L22 54 L17 54 M36 44 L40 54 L45 55', '#5a3618', 4.6)}${path('M23 26 Q30 20 38 26 Q43 37 38 46 Q30 50 24 45 Q20 36 23 26 Z', shade('mo', ['#b07a48', '#7a4a22', '#40240e']))}${dot(30, 38, 5.4, '#e8c49a', 7)}
    ${line('M24 29 L13 22 L10 11', '#6a4120', 4.4)}${line('M37 29 L46 34 L42 41', '#6a4120', 4.4)}${dot(9.6, 8.6, 4.6, '#8f979f')}${dot(8.4, 7.4, 1.8, '#d6dce2')}
    ${dot(20.6, 18, 3.4, '#e8c49a')}${dot(38.6, 18, 3.4, '#e8c49a')}${dot(29.6, 17, 8.4, '#7a4a22', 8)}${path('M23 16 Q23 11 27 12.4 Q29.6 14 32.4 12.4 Q36 11 36 16 Q37 24 29.6 25 Q22 24 23 16 Z', '#f0d0a8')}${dot(26.6, 16.4, 1.4, '#1a0f08')}${dot(32.4, 16.4, 1.4, '#1a0f08')}${line('M26 21 Q29.6 23.6 33 21', '#5a2c14', 1.2)}`, -8, 1),
  1088: tilt(bird('macaw', ['#ff8a6a', '#e02a1e', '#7a0c0c'], { beak: '#2a2420', wing: ['#ffd83a', '#2f9ae0', '#12429a'], head: '#e8362a', tail: `${line('M36 44 L52 58', '#e02a1e', 6)}${line('M35 46 L47 60', '#2f7ad8', 3.4)}`, extra: dot(22.6, 24.6, 2.4, '#fff4e4', 2) }), -6, 0.92),
  1089: tilt(bird('raven', ['#7a7c98', '#33344a', '#0c0c16'], { beak: '#20202a', eye: '#d0202a' }), -6, 1),
  1090: tilt(bird('eagle', ['#b98a50', '#74481e', '#331c08'], { beak: '#f4b81e', head: '#fffaf0', w: 1.12, tail: path('M35 42 L50 53 L45 54 L46 58 L40 55 L38 58 L31 46 Z', '#fff6e4') }), -6, 1.04),
  1091: tilt(bird('fire', ['#fff0a0', '#ff8a1a', '#c02408'], { beak: '#fff2c0', w: 1.14, wing: ['#fff6b0', '#ff7a14', '#b81806'], tail: FLAMES, eye: '#b01004', crest: path('M27 20 Q30 11 38 11 Q34 15 37 18 Q33 18 31 23 Z', '#ffc83a') }), -6, 1.08),
};
export const TILES = {};
export const DEFS = () => defs.join('');
