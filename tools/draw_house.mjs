// Draws the ground floor of the haunted house in Rift Glacier: a maze of small
// rooms, no two alike in a row, with one way through them. The way goes through
// every room but a few closets, which are dead ends, and it ends at the stair
// down, right behind the wall of the hall it began in. The idea is Reed's.
//
// Writes game/rules/lands/house.js. A new seed or size makes a new house, and
// then LAYOUT in save.js has to go up. Run: node tools/draw_house.mjs [seed]

import { writeFileSync } from 'node:fs';

const BOX = [16, 3, 56, 36]; // the outer walls, on the plan in rift.js
const FRONT = 25; // the row of the front door, in the west wall
const CLOSETS = 6;
const first = Number(process.argv[2] ?? 1);

function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const key = (x, y) => `${x},${y}`;
const inner = ([x0, y0, x1, y1]) => [x1 - x0 - 1, y1 - y0 - 1];

// Cuts a room in two, never in the middle, until all are small. Rooms share their walls.
function split(room, rng) {
  const [x0, y0, x1, y1] = room, [w, h] = inner(room);
  const [wide, high] = [6 + Math.floor(rng() * 2), 5 + Math.floor(rng() * 2)];
  if (w <= wide && h <= high) return [room];
  const across = w > wide && (h <= high || w * 0.8 + rng() * 6 > h);
  const size = across ? w : h, least = 3;
  const at = least + 1 + Math.floor(rng() * (size - 2 * least));
  return size < 2 * least + 1 ? [room] : across
    ? [...split([x0, y0, x0 + at, y1], rng), ...split([x0 + at, y0, x1, y1], rng)]
    : [...split([x0, y0, x1, y0 + at], rng), ...split([x0, y0 + at, x1, y1], rng)];
}

function house(seed) {
  const rng = rngOf(seed), pick = (list) => list[Math.floor(rng() * list.length)];
  const rooms = split(BOX, rng);
  const roomAt = new Map();
  rooms.forEach(([x0, y0, x1, y1], i) => { for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) roomAt.set(key(x, y), i); });
  // Where two rooms could have a door: a cell of wall with one of them on either side.
  const ways = rooms.map(() => new Map());
  for (let y = BOX[1] + 1; y < BOX[3]; y++) for (let x = BOX[0] + 1; x < BOX[2]; x++) {
    if (roomAt.has(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const a = roomAt.get(key(x - dx, y - dy)), b = roomAt.get(key(x + dx, y + dy));
      if (a === undefined || b === undefined || a === b) continue;
      for (const [p, q] of [[a, b], [b, a]]) ways[p].set(q, [...(ways[p].get(q) ?? []), [x, y]]);
    }
  }
  const start = roomAt.get(key(BOX[0] + 1, FRONT));
  if (start === undefined || rooms.length < 44 || rooms.length > 52) return null;
  // The smallest rooms at hand are the closets.
  const area = (i) => inner(rooms[i]).reduce((a, b) => a * b);
  const closets = new Set(rooms.map((_, i) => i).filter((i) => i !== start && !ways[start].has(i)).sort((a, b) => area(a) + rng() * 4 - area(b) - rng() * 4).slice(0, CLOSETS));
  const need = rooms.length - closets.size, ends = new Set([...ways[start].keys()].filter((i) => !closets.has(i)));
  const route = [start], on = new Set(route);
  let tries = 0;
  const free = (i) => [...ways[i].keys()].filter((j) => !on.has(j) && !closets.has(j));
  const go = () => {
    if (route.length === need) return ends.has(route.at(-1));
    if (++tries > 3000) return false;
    // Whoever has the fewest ways on goes first, or it would be cut off.
    for (const j of free(route.at(-1)).map((j) => [free(j).length + rng() * 1.5, j]).sort(([a], [b]) => a - b).map(([, j]) => j)) {
      if (ends.has(j) && route.length < need - 1 && ![...ends].some((e) => e !== j && !on.has(e))) continue;
      route.push(j); on.add(j);
      if (go()) return true;
      route.pop(); on.delete(j);
    }
    return false;
  };
  if (!go()) return null;

  const doors = [], taken = new Set();
  // Doors keep apart, and from the corners where they can.
  const open = (a, b) => {
    const spots = ways[a].get(b).filter(([x, y]) => !doors.some(([u, v]) => Math.max(Math.abs(u - x), Math.abs(v - y)) < 2));
    if (!spots.length) return false;
    const door = pick(spots);
    doors.push(door);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) taken.add(key(door[0] + dx, door[1] + dy));
    return true;
  };
  for (let n = 1; n < route.length; n++) if (!open(route[n - 1], route[n])) return null;
  const off = [];
  for (const c of closets) {
    // Not off the last few rooms, where it would give the stair away.
    const hosts = [...ways[c].keys()].filter((i) => !closets.has(i) && i !== start && route.indexOf(i) < route.length - 3 && !off.some(([, h]) => h === i));
    const host = pick(hosts);
    if (host === undefined || !open(host, c)) return null;
    off.push([c, host]);
  }
  taken.add(key(BOX[0] + 1, FRONT));
  // How often the way turns, and how evenly: a good house never goes straight for long.
  const mid = (i) => [(rooms[i][0] + rooms[i][2]) / 2, (rooms[i][1] + rooms[i][3]) / 2];
  let straight = 0;
  for (let n = 2; n < route.length; n++) {
    const [a, b, c] = [mid(route[n - 2]), mid(route[n - 1]), mid(route[n])];
    const [u, v] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]];
    if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) > 0.7) straight++;
  }
  return { seed, rooms: [...route, ...closets].map((i) => rooms[i]), closets: closets.size, doors, taken, straight, rng };
}

let best = null;
for (let seed = first; seed < first + 4000; seed++) {
  const h = house(seed);
  if (h && (!best || h.straight < best.straight)) best = h;
}
const { rooms, closets, doors, taken, rng } = best;

// What each room was. Nothing stands in front of a door, or in the way.
const KINDS = [
  ['kitchen', ['campfire', 'table', 'barrel']], ['pantry', ['barrel', 'cask', 'stores']], ['library', ['shelf', 'shelf', 'shelf', 'table']],
  ['bedroom', ['cot', 'rug', 'rug']], ['laundry', ['spring', 'barrel']], ['trophies', ['skulls', 'bones', 'pillar']], ['parlour', ['table', 'rug', 'rug', 'fire']],
  ['sickroom', ['cot', 'cot', 'stain']], ['chapel', ['altar', 'stain', 'fire']], ['vault', ['coffin', 'opencoffin', 'bones']], ['cobwebs', ['web', 'web', 'bones']],
];
const FLAT = new Set(['rug', 'skulls', 'bones', 'stain']);
const things = {};
const last = rooms.length - closets - 1;
let was = -1;
rooms.forEach((room, n) => {
  if (n === 0 || n === last) return;
  let k;
  do k = Math.floor(rng() * KINDS.length); while (k === was);
  was = k;
  const [x0, y0, x1, y1] = room, cells = [];
  for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) if (!taken.has(key(x, y))) cells.push([x, y]);
  const corner = ([x, y]) => (x === x0 + 1 || x === x1 - 1) + (y === y0 + 1 || y === y1 - 1);
  const [w, h] = inner(room), full = new Set();
  for (const thing of KINDS[k][1].slice(0, w * h < 12 ? 2 : 4)) {
    // What blocks the way stands in the corners or, in larger rooms, along the walls. The way between the doors stays clear.
    const spots = cells.filter((c) => !full.has(key(...c)) && (FLAT.has(thing) || corner(c) === 2 || (corner(c) === 1 && w * h >= 20 && ![...full].some((f) => { const [u, v] = f.split(',').map(Number); return Math.max(Math.abs(u - c[0]), Math.abs(v - c[1])) === 1; }))));
    if (!spots.length) continue;
    const spot = spots[Math.floor(rng() * spots.length)];
    full.add(key(...spot));
    (things[thing] ??= []).push(spot);
  }
});
const [ex0, ey0, ex1, ey1] = rooms[last];
// The stair: as far from the last door as the room allows.
const [dx, dy] = doors[last - 1];
const stair = [ex0 + 1, ex1 - 1].flatMap((x) => [ey0 + 1, ey1 - 1].map((y) => [x, y])).sort((a, b) => Math.hypot(b[0] - dx, b[1] - dy) - Math.hypot(a[0] - dx, a[1] - dy))[0];

const flat = (list) => list.map((l) => `[${l.join(', ')}]`).join(', ');
writeFileSync(new URL('../game/rules/lands/house.js', import.meta.url), `// Written by tools/draw_house.mjs, seed ${best.seed}: the haunted house of Rift Glacier.
// \`rooms\` are its rooms with their walls, in the order of the only way through
// them. The last ${closets} are closets, off that way.
export default {
  box: [${BOX.join(', ')}], front: [${BOX[0]}, ${FRONT}], stair: [${stair.join(', ')}], closets: ${closets},
  rooms: [${flat(rooms)}],
  doors: [${flat(doors)}],
  things: {
${Object.entries(things).map(([k, list]) => `    ${k}: [${flat(list)}],`).join('\n')}
  },
};
`);
console.log(`seed ${best.seed}: ${rooms.length} rooms, ${closets} closets, ${best.straight} straight on`);
