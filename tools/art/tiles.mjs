// The walls, grounds and things of the Ouradh Desert, drawn for this game.
//
// Everything in this world leans up and to the left: something as tall as a wall
// reaches 45 pixels that way from the 55 by 55 cell it stands on. So a wall has
// three faces, and `face` paints each from a texture given in its own terms.

const CELL = 55, TALL = 45, THICK = 9;

function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const lit = (c, by) => (typeof c === 'string' ? hex(c) : c).map((v) => Math.max(0, Math.min(255, v * by)));

function sheet(w, h) {
  const pixels = new Uint8ClampedArray(w * h * 4);
  return { w, h, pixels, set(x, y, c) { if (x < 0 || y < 0 || x >= w || y >= h || !c) return; const [r, g, b] = typeof c === 'string' ? hex(c) : c; pixels.set([r, g, b, 255], (y * w + x) * 4); } };
}

// ---- textures: a colour for a place on a face. `u` runs along it, `v` up from the ground to TALL ----

const grain = (seed, much) => { const rng = rngOf(seed), n = Array.from({ length: 4096 }, () => 1 + (rng() - 0.5) * much); return (u, v) => n[(((u * 67 + v * 131) % 4096) + 4096) % 4096]; };
const DARK = '#150d06';

// Pale limestone, with a blue frieze and suns that are only rims.
const noonGrain = grain(3, 0.16);
const noon = (u, v) => {
  const x = ((u % CELL) + CELL) % CELL, k = noonGrain(u, v);
  if (v >= 41 || v < 2) return lit('#f2dcae', k);
  if (v > 34) return v === 40 || v === 35 ? lit('#e0a92e', k) : (x + (v & 1)) % 9 < 5 ? lit('#2f62b8', k) : lit('#1d3f80', k);
  const d = Math.hypot(x - 27, v - 20);
  if (d < 10.5 && d > 7.2) return lit('#d99a28', k);
  if (d <= 7.2 && d > 6.2) return lit('#7a4a18', k);
  if (d >= 10.5 && d < 15 && Math.round((Math.atan2(v - 20, x - 27) / Math.PI) * 8) % 2 === 0) return lit('#c98f3c', k);
  if (v % 11 === 2 || (x + (Math.floor(v / 11) % 2) * 14) % 28 === 0) return lit('#b08c58', k);
  return lit('#e6cb98', k);
};
// Mud brick under a coat of whitewash that has come off in places.
const mudGrain = grain(5, 0.22), patches = grain(9, 1);
const mud = (u, v) => {
  const x = ((u % CELL) + CELL) % CELL, k = mudGrain(u, v), row = Math.floor(v / 5);
  if (v >= 42) return lit('#d8c090', k);
  const worn = patches(Math.floor(x / 7), Math.floor(v / 9) + 40) > 0.96 || v < 7;
  if (!worn) return lit(v > 36 && x % 11 > 3 && x % 11 < 8 ? '#8d6a3e' : '#e4d3ac', k);
  return v % 5 === 0 || (x + (row % 2) * 5) % 10 === 0 ? lit('#6e4a26', k) : lit('#a87844', k);
};
// The inside of the well: glass that the light never came back out of.
const glassGrain = grain(7, 0.3);
const glass = (u, v) => {
  const k = glassGrain(u, v), vein = Math.abs(Math.sin(u * 0.114 + v * 0.06 + 1.7 * Math.sin(v * 0.11)) + 0.8 * Math.sin(v * 0.09 - u * 0.23));
  return vein < 0.035 ? lit('#7a5cc0', k) : vein < 0.09 ? lit('#46327c', k) : lit('#1b1430', k);
};
const planks = (u, v) => {
  const x = ((u % CELL) + CELL) % CELL, k = mudGrain(u, v);
  if (x < 4 || x > 50 || v > 41) return lit('#5a3414', k);
  if (v === 10 || v === 11 || v === 32 || v === 33) return lit('#d09a34', k);
  return x % 9 === 0 ? lit('#3a2009', k) : lit('#96602c', k);
};
const gilt = (u, v) => {
  const x = ((u % CELL) + CELL) % CELL, k = noonGrain(u, v);
  if (x < 4 || x > 50 || v > 41) return lit('#2f62b8', k);
  if (x === 27) return lit('#5a3a08', k);
  const d = Math.hypot(x - 27, v - 21);
  if (d < 9 && d > 6) return lit('#c33b1c', k);
  return x % 8 === 3 && v % 8 === 3 ? lit('#fff0a0', k) : lit('#d9a232', k);
};

// ---- the pieces of a wall. The base lies along the lower edge of a cell, or its right edge ----

const across = (tex, order, more = {}) => { // from left to right
  const s = sheet(CELL + TALL, CELL);
  for (let v = 0; v <= TALL; v++) for (let u = 0; u < CELL; u++) s.set(u + TALL - v, CELL - 1 - v, lit(tex(u, v), 1.02)); // the front
  for (let v = 0; v <= TALL; v++) for (let t = 0; t < THICK; t++) s.set(CELL - 1 + TALL - v, CELL - 1 - v - t, lit(tex(t, v), 0.6)); // its end
  for (let t = 1; t < THICK; t++) for (let u = 0; u < CELL; u++) s.set(u, CELL - 1 - TALL - t, lit(tex(u, TALL), 1.12)); // the top
  for (let u = 0; u < CELL; u++) { s.set(u, 0, DARK); s.set(u, THICK, DARK); s.set(u + TALL, CELL - 1, DARK); }
  for (let v = 0; v <= TALL; v++) { s.set(TALL - v, CELL - 1 - v, DARK); s.set(CELL - 1 + TALL - v, CELL - 1 - v, DARK); s.set(CELL - 1 + TALL - v, CELL - THICK - v, DARK); }
  return { ...s, ox: TALL, order, ...more };
};
const down = (tex, order, more = {}) => { // from top to bottom
  const s = sheet(CELL, CELL + TALL);
  for (let v = 0; v <= TALL; v++) for (let u = 0; u < CELL; u++) s.set(CELL - 1 - v, CELL - 1 + TALL - v - u, lit(tex(CELL - 1 - u, v), 0.72));
  for (let v = 0; v <= TALL; v++) for (let t = 0; t < THICK; t++) s.set(CELL - 1 - v - t, CELL - 1 + TALL - v, lit(tex(t, v), 1.02));
  for (let t = 1; t < THICK; t++) for (let u = 0; u < CELL; u++) s.set(CELL - 1 - TALL - t, CELL - 1 - u, lit(tex(u, TALL), 1.12));
  for (let u = 0; u < CELL; u++) { s.set(0, u, DARK); s.set(THICK, u, DARK); s.set(CELL - 1, TALL + u, DARK); }
  for (let v = 0; v <= TALL; v++) { s.set(CELL - 1 - v, TALL - v, DARK); s.set(CELL - 1 - v, CELL - 1 + TALL - v, DARK); s.set(CELL - THICK - v, CELL - 1 + TALL - v, DARK); }
  for (let t = 0; t < THICK; t++) { s.set(t, 0, DARK); s.set(t, CELL - 1, DARK); s.set(CELL - 1 - t, CELL + TALL - 1, DARK); }
  return { ...s, oy: TALL, order, ...more };
};
const post = (tex, order, more = {}) => {
  const s = sheet(CELL, CELL);
  for (let v = 0; v <= TALL; v++) for (let t = 0; t < THICK; t++) { s.set(CELL - 1 - v - t, CELL - 1 - v, lit(tex(t, v), 1.02)); s.set(CELL - 1 - v, CELL - 1 - v - t, lit(tex(t, v), 0.65)); }
  for (let a = 0; a < THICK; a++) for (let b = 0; b < THICK; b++) s.set(a, b, a && b ? lit(tex(a, TALL), 1.12) : DARK);
  for (let v = 0; v <= TALL; v++) { s.set(CELL - 1 - v, CELL - 1 - v, DARK); s.set(CELL - THICK - v, CELL - 1 - v, DARK); s.set(CELL - 1 - v, CELL - THICK - v, DARK); }
  return { ...s, order, ...more };
};
// Rock that fills a whole cell.
const block = (tex, top) => {
  const s = sheet(CELL + TALL, CELL + TALL);
  for (let v = 0; v <= TALL; v++) for (let u = 0; u < CELL; u++) { s.set(u + TALL - v, CELL - 1 + TALL - v, lit(tex(u, v), 1)); s.set(CELL - 1 + TALL - v, u + TALL - v, lit(tex(u + 90, v), 0.6)); }
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) s.set(x, y, lit(top(x, y), 1.1));
  return { ...s, ox: TALL, oy: TALL, order: 5, solid: true };
};

const set = (name, wall, door) => ({
  [`${name} Wall (horz)`]: across(wall, 4, { solid: true }), [`${name} Wall (vert)`]: down(wall, 5, { solid: true }), [`${name} Wall (ul)`]: post(wall, 5, { solid: true }),
  [`${name} Wall (horz SD)`]: across(wall, 4, { solid: true, foundAs: `H ${name} Door (Open)` }), [`${name} Wall (vert SD)`]: down(wall, 5, { solid: true, foundAs: `V ${name} Door (Open)` }),
  [`H ${name} Doorframe`]: post(wall, 4), [`V ${name} Doorframe`]: post(wall, 5),
  [`H ${name} Door (Closed)`]: across(door, 7, { opensTo: `H ${name} Door (Open)` }), [`V ${name} Door (Closed)`]: down(door, 6, { opensTo: `V ${name} Door (Open)` }),
  // Open, the leaf stands along the side of the cell.
  [`H ${name} Door (Open)`]: { ...down(door, 1), ox: TALL }, [`V ${name} Door (Open)`]: { ...across(door, 2), oy: TALL },
});

// ---- grounds ----

const ground = (paint, more = {}) => {
  const s = sheet(CELL, CELL);
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) s.set(x, y, paint(x, y));
  return { ...s, order: 0, ...more };
};
const duneGrain = grain(11, 0.13), wet = grain(13, 0.2), dim = grain(17, 0.5);
const wrap = (n) => Math.sin((n / CELL) * Math.PI * 2);
const dune = (x, y) => {
  const wave = Math.sin(((y + 3 * wrap(x)) / CELL) * Math.PI * 2 * 5);
  return lit(wave > 0.75 ? '#f3dc96' : wave < -0.75 ? '#c99f56' : '#e2c276', duneGrain(x, y));
};
// Slow rings, wetter towards the middle.
const quicksand = (x, y) => {
  const d = Math.hypot(x - 27, y - 27), ring = Math.sin(d * 0.75 + Math.atan2(y - 27, x - 27));
  return lit(ring > 0.55 ? '#c49a50' : ring < -0.6 ? '#7d5a28' : '#a67c3c', wet(x, y) * (d < 14 ? 0.88 : 1));
};
const paving = (x, y) => (x % 27 === 0 || y % 27 === 0 ? lit('#a98654', noonGrain(x, y)) : lit((Math.floor(x / 27) + Math.floor(y / 27)) % 2 ? '#ecd6a6' : '#dfc490', noonGrain(x, y)));
const mosaic = (x, y) => {
  const d = Math.hypot(x - 27, y - 27), k = noonGrain(x, y), a = Math.round((Math.atan2(y - 27, x - 27) / Math.PI) * 8);
  if (x % 5 === 0 || y % 5 === 0) return lit('#8c734c', k);
  if (d < 9) return lit('#241630', k);
  if (d < 13) return lit('#e8ac34', k);
  if (d < 23 && a % 2 === 0) return lit('#d0632a', k);
  return lit(x < 5 || y < 5 || x > 49 || y > 49 ? '#2f62b8' : '#ead6a8', k);
};
const unlitFloor = (x, y) => { const k = dim(x, y); return k > 1.244 ? lit('#4a3a78', k) : lit((x % 55 === 0 || y % 55 === 0) ? '#1c152c' : '#241c38', k); };

const cliff = (u, v) => { const k = duneGrain(u, v), layer = Math.floor((v + 2 * Math.sin(u / 9)) / 6); return lit(['#b8713a', '#d08a4c', '#a55f2e', '#c67c42'][((layer % 4) + 4) % 4], k * (Math.sin(u * 0.4 + layer * 2) > 0.93 ? 0.6 : 1)); };

// ---- things, drawn like the creatures ----

const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".3">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const own = `<defs>${grad('sx', ['#fbe8bd', '#d2aa6c', '#7a5632'])}${grad('bx', ['#ffd98a', '#b5702a', '#5c3210'])}${grad('gx', ['#fff0a0', '#e0a92e', '#8a5a10'])}</defs>`;
const frond = (turn, long, c) => `<path transform="rotate(${turn} 30 32)" d="M30 32 Q${30 + long * 0.5} ${32 - 11} ${30 + long} ${32 + 3} Q${30 + long * 0.5} ${32 - 3} 30 32 Z" fill="${c}"/>`;
const palm = `${own}<path d="M81 91 Q58 70 32 31 L28 35 Q50 72 73 94 Z" fill="url(#bx)"/>
  <path d="M36 44 L41 40 M43 54 L48 49 M51 64 L56 59 M59 74 L65 69 M67 83 L73 78" stroke="#4a260c" stroke-width="1.6"/>
  ${[0, 45, 95, 140, 185, 230, 275, 320].map((a, i) => frond(a, i % 2 ? 27 : 30, '#24591d')).join('')}${[20, 70, 118, 162, 208, 252, 298, 342].map((a, i) => frond(a, i % 2 ? 21 : 25, i % 3 ? '#4f9a35' : '#7fc24e')).join('')}
  <circle cx="33" cy="36" r="2.6" fill="#a34a12"/><circle cx="28" cy="37" r="2.6" fill="#c96a1c"/><circle cx="31" cy="39.5" r="2.4" fill="#8a3a0c"/>`;
const obelisk = `${own}<path d="M20 14 L27 13 L88 78 L88 92 L72 92 Z" fill="url(#sx)"/><path d="M27 13 L88 78 L88 92 L80 92 Z" fill="#8a6238"/><path d="M12 6 L27 13 L20 14 Z" fill="#ffdf5a"/><path d="M12 6 L27 13 L20 19 Z" fill="url(#gx)"/>
  <path d="M31 28 l5 5 M39 38 l6 7 M50 51 l5 5 M58 60 l6 7 M67 72 l5 6" stroke="#2f62b8" stroke-width="3.4"/><circle cx="48" cy="48" r="2.2" fill="#c33b1c"/><circle cx="65" cy="69" r="2.2" fill="#c33b1c"/>`;
const pillar = `${own}<path d="M6 10 L17 5 L82 76 L82 88 L70 92 L62 88 Z" fill="url(#sx)"/><path d="M17 5 L82 76 L82 88 L74 91 Z" fill="#8a6238" opacity=".75"/><path d="M2 8 L14 0 L25 8 L13 19 Z" fill="url(#gx)"/><path d="M4 11 L13 19 L25 8 L25 12 L13 23 L4 15 Z" fill="#2f62b8"/>
  <path d="M58 82 L80 70 L90 80 L90 92 L68 95 L58 91 Z" fill="url(#sx)"/><path d="M21 24 L29 17 M36 41 L45 33 M51 59 L60 51" stroke="#2f62b8" stroke-width="3"/>`;
const brazier = `${own}<path d="M24 50 L34 34 M44 50 L36 34 M34 52 L35 34" stroke="#6a3c14" stroke-width="3"/><ellipse cx="34" cy="33" rx="13" ry="6.4" fill="url(#bx)"/><ellipse cx="34" cy="31" rx="10.6" ry="4.4" fill="#5a1204"/>
  <path d="M25 31 Q20 20 27 14 Q27 19 30 17 Q29 7 35 2 Q36 11 41 14 Q43 11 42 9 Q49 20 43 31 Q34 35 25 31 Z" fill="#f0661a"/><path d="M29 31 Q26 23 31 19 Q33 21 34 13 Q40 22 39 31 Q34 33 29 31 Z" fill="#ffd34d"/><path d="M32 31 Q31 26 34 22 Q37 27 36 31 Z" fill="#fffbe0"/>`;
const statue = `${own}<path d="M56 90 L88 90 L94 96 L94 82 L62 74 L52 80 Z" fill="url(#sx)"/><g transform="rotate(-42 74 84)"><path d="M64 30 L84 30 L83 58 L86 84 L76 84 L74 62 L72 84 L62 84 L65 58 Z" fill="url(#sx)"/><path d="M64 31 L57 36 L60 58 L69 52 L68 48 L64 50 Z M84 31 L91 36 L88 58 L79 52 L80 48 L84 50 Z" fill="url(#sx)"/><path d="M67 10 L81 10 L83 30 L65 30 Z" fill="url(#sx)"/><path d="M65 8 L83 8 L85 13 L63 13 Z" fill="#2f62b8"/><path d="M69 18 h3.6 v2.4 h-3.6 Z M75.4 18 h3.6 v2.4 h-3.6 Z M71 25 h6 v1.2 h-6 Z" fill="#3a2512"/><circle cx="74" cy="48" r="6" fill="url(#gx)"/><circle cx="74" cy="48" r="3" fill="#241630"/><path d="M65 62 L83 62 M64 74 L72 74 M76 74 L85 74" stroke="#7a5632" stroke-width="1.4"/></g>`;
const sarcophagus = `${own}<path d="M4 10 L34 2 L56 24 L56 40 L28 54 L4 26 Z" fill="#5a3a1c"/><path d="M4 10 L34 2 L56 24 L28 38 Z" fill="url(#gx)"/><path d="M4 10 L28 38 L28 54 L4 26 Z" fill="#b98a4a"/><path d="M10 12 L31 6 L49 24 L29 33 Z" fill="#2f62b8"/><ellipse cx="22" cy="15" rx="6" ry="4.6" fill="url(#gx)"/><path d="M19 14 h2 M24 14 h2" stroke="#241630" stroke-width="1.4"/><path d="M27 21 L40 19 M31 26 L45 23" stroke="#ffd84d" stroke-width="2"/>`;
const well = `${own}<ellipse cx="28" cy="33" rx="26" ry="21" fill="#7a5632"/><ellipse cx="25" cy="27" rx="25" ry="20" fill="url(#sx)"/><ellipse cx="25" cy="27" rx="17.6" ry="13" fill="#07040f"/><path d="M8 27 Q25 48 42 27 Q38 14 25 14 Q12 14 8 27 Z" fill="#160d2c"/><path d="M14 30 Q25 40 37 30" stroke="#5a4690" stroke-width="1.4" fill="none"/><path d="M4 20 L10 23 M2 32 L8 31 M12 43 L15 38 M27 47 L26 41 M40 41 L36 36 M50 29 L43 28 M46 17 L40 20 M32 7 L30 14 M17 8 L20 15" stroke="#7a5632" stroke-width="1.6"/>`;
const sunaltar = `${own}<path d="M2 16 L12 4 L46 4 L56 24 L56 50 L14 56 L2 38 Z" fill="#8a6238"/><path d="M2 16 L12 4 L46 4 L56 24 L14 30 Z" fill="url(#sx)"/><path d="M14 30 L56 24 L56 50 L14 56 Z" fill="url(#sx)"/><circle cx="29" cy="15.5" r="7.4" fill="url(#gx)"/><circle cx="29.6" cy="16" r="5" fill="#150a20"/><path d="M18 36 L52 31 M18 48 L52 43" stroke="#2f62b8" stroke-width="3"/>`;

const thing = (svg, w, h, ox, oy, more = {}) => ({ svg, w, h, ox, oy, order: 5, ...more });

export const TILES = {
  ...set('Noon', noon, gilt), ...set('Mudbrick', mud, planks), ...set('Black Glass', glass, gilt),
  'Red Cliff': block(cliff, (x, y) => cliff(x + y, Math.floor(y / 2))), 'Black Glass Rock': block(glass, (x, y) => glass(x, y)),
  'Dune Sand': ground(dune), 'Quicksand': ground(quicksand), 'Noon Paving': ground(paving), 'Noon Mosaic': ground(mosaic), 'Unlit Floor': ground(unlitFloor),
  'Date Palm': thing(palm, 90, 98, 33, 43), 'Noon Obelisk': thing(obelisk, 100, 100, 45, 45, { solid: true }), 'Noon Pillar': thing(pillar, 100, 100, 45, 45, { solid: true }),
  'Noon Statue': thing(statue, 100, 100, 45, 45, { solid: true }), 'Brazier': thing(brazier, 60, 60, 8, 8, { solid: true }), 'Painted Sarcophagus': thing(sarcophagus, 60, 60, 3, 3, { solid: true }),
  'The Well of Noon': thing(well, 60, 60, 3, 3), 'Noon Altar': thing(sunaltar, 60, 60, 3, 3, { solid: true }),
};
