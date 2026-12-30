// The map as the rules see it: what blocks, what hides, what leads elsewhere.
// Nothing here touches the page, so it runs under Node as well.

import { furniture } from './furniture.js';
import { ADDED, FALLS, GAPS, LINKS, NPCS } from './places.js';
import { FIRST_ROW, HEIGHT, rows } from './lands/index.js';
import { LEGEND, ROWS, TOP } from './underworld.js';
import { SPRITES, TILES } from '../art/sheet.js';

export const DIRS = [
  [0, -1], [1, 0], [0, 1], [-1, 0],
  [1, -1], [1, 1], [-1, 1], [-1, -1],
];
const WATER = /^(Water$|Clear fresh water|Dark and cloudy water)/;
const LOW = /Counter|counter|ltar|Reef|Open Air|Darkness|Fountain|anvil|Lava|Metal Bars|Table|Sarcophagus|Cask|Stalagmite|Brazier|War Engine|Cauldron|Straw Recruit|Camp Training Post|Troll Banner|Sphinx/; // blocks the way but not the view

const OWN = 20000; // the first number of the game's own tiles, past all of the original's

export const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// The original map with the game's own additions: tiles laid over it, and the
// underworld and the other lands in new rows below it.
// The game's own pictures are on a sheet of their own, which the page joins to the
// original's, `below` so many pixels.
export function furnish(original, below = 0) {
  const own = Object.fromEntries(TILES.map((t, i) => [OWN + i, t])), numberOf = (name) => OWN + TILES.findIndex((t) => t.name === name);
  const lower = ([x, y, ...rest]) => [x, y + below, ...rest];
  const area = {
    ...original,
    sprites: { ...original.sprites, ...Object.fromEntries(Object.entries(SPRITES).map(([id, s]) => [id, lower(s)])) },
    tiles: { ...original.tiles, ...Object.fromEntries(Object.entries(own).map(([id, t]) => [id, { ...t, sprite: lower(t.sprite), ...(t.opensTo && { opensTo: numberOf(t.opensTo) }), ...(t.foundAs && { foundAs: numberOf(t.foundAs) }) }])) },
  };
  const stacks = [...area.stacks], cells = area.cells.map((row) => [...row]);
  // Some of the original's names have a space too many.
  const tidy = (name) => name.replace(/\s+/g, ' ').trim();
  const ids = new Map();
  for (const [id, t] of Object.entries(area.tiles)) if (!ids.has(tidy(t.name))) ids.set(tidy(t.name), Number(id));
  const tile = (name) => {
    const id = ids.get(tidy(name));
    if (!id) throw new Error(`The area has no tile called ${name}. Build it again with tools/build_area.py`);
    return id;
  };
  for (const { at: [x, y], tile: name, alone } of ADDED) cells[y][x] = stacks.push([...(alone ? [] : stacks[cells[y][x]]), tile(name)]) - 1;
  const stackOf = Object.fromEntries(Object.entries(LEGEND).map(([sign, names]) => [sign, stacks.push(names.map(tile)) - 1]));
  ROWS.forEach((row, i) => { cells[TOP + i] = Array.from({ length: area.width }, (_, x) => stackOf[row[x] ?? '#']); });
  const known = new Map();
  const stackFor = (names) => {
    const key = names.join('|');
    if (!known.has(key)) known.set(key, stacks.push(names.map(tile)) - 1);
    return known.get(key);
  };
  for (let y = 0; y < HEIGHT; y++) cells[FIRST_ROW + y] = Array.from({ length: area.width }, (_, x) => stackFor(rows[y]?.[x] ?? ['Solid Rock Cube']));
  // Last, for it stands in every land.
  for (const { at: [x, y], tile: name } of furniture(NPCS)) cells[y][x] = stacks.push([...stacks[cells[y][x]], tile(name)]) - 1;
  return { ...area, height: cells.length, stacks, cells };
}

export function createWorld(area, links = LINKS) {
  const { width, height } = area;
  const key = (x, y) => y * width + x;
  const traits = area.stacks.map((ids) => {
    const tiles = ids.map((id) => area.tiles[id]);
    const some = (test) => tiles.some(test);
    const blockers = tiles.filter((t) => t.solid && !WATER.test(t.name));
    return {
      solid: blockers.length > 0,
      opaque: blockers.some((t) => !LOW.test(t.name)),
      // The original draws its bridges over water. They are ground to walk on.
      water: !blockers.length && some((t) => WATER.test(t.name)) && !some((t) => /bridge/i.test(t.name)),
      door: some((t) => t.opensTo),
      trees: some((t) => /Tree$|Palm$/.test(t.name)),
      fire: some((t) => t.name === 'Fire'),
      lava: some((t) => t.name === 'Lava'),
      mire: some((t) => t.name === 'Quicksand'),
      ice: some((t) => t.name === 'Ice'),
      secret: some((t) => t.foundAs),
    };
  });
  const outside = { solid: true, opaque: true };
  const opened = { solid: false, opaque: false };
  const air = { solid: false, opaque: false, air: true };
  const falls = new Map(FALLS.map((f) => [key(...f.at), f]));

  const found = new Set(); // secret doors the hero has opened
  const at = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return outside;
    if (falls.has(key(x, y))) return air;
    const t = traits[area.cells[y][x]];
    return t.secret && found.has(key(x, y)) ? opened : t;
  };
  const open = (x, y) => !at(x, y).solid;

  // A diagonal step needs both neighbours clear, so nobody slips through the
  // corner where two walls meet. The caves in GAPS are drawn that way.
  const slips = (x, y, dx, dy) => GAPS.some(([x0, y0, x1, y1]) =>
    Math.min(x, x + dx) >= x0 && Math.max(x, x + dx) <= x1 && Math.min(y, y + dy) >= y0 && Math.max(y, y + dy) <= y1);
  const canStep = (x, y, dx, dy) =>
    open(x + dx, y + dy) && (!dx || !dy || (open(x + dx, y) && open(x, y + dy)) || slips(x, y, dx, dy));

  const stairs = new Map();
  for (const [a, b, only] of links) {
    if (only !== 'up') stairs.set(key(...a), { x: b[0], y: b[1], way: 'down' });
    if (only !== 'down') stairs.set(key(...b), { x: a[0], y: a[1], way: 'up' });
  }

  // How much a route avoids a cell. Fire and water are only used on purpose.
  const cost = (x, y) => {
    const t = at(x, y);
    return t.fire ? 40 : t.water ? 5 : t.mire ? 3 : t.trees ? 1.4 : 1;
  };

  // A straight look from one cell to another. `doors` are the ones standing open.
  function sees(ax, ay, bx, by, doors) {
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = 1; i < steps; i++) {
      const x = Math.round(ax + ((bx - ax) * i) / steps), y = Math.round(ay + ((by - ay) * i) / steps);
      const t = at(x, y);
      if (t.opaque || (t.door && !doors?.has(key(x, y)))) return false;
    }
    return true;
  }

  function view(x0, y0, radius, doors) {
    const seen = new Set([key(x0, y0)]);
    const clear = [[x0, y0]];
    for (let y = y0 - radius; y <= y0 + radius; y++)
      for (let x = x0 - radius; x <= x0 + radius; x++) {
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        if ((x - x0) ** 2 + (y - y0) ** 2 > (radius + 0.5) ** 2 || !sees(x0, y0, x, y, doors)) continue;
        seen.add(key(x, y));
        const t = at(x, y);
        if (!t.opaque && !(t.door && !doors?.has(key(x, y)))) clear.push([x, y]);
      }
    // Walls beside a cell in view are in view too.
    for (const [x, y] of clear)
      for (const [dx, dy] of DIRS)
        if (at(x + dx, y + dy).opaque && x + dx >= 0 && y + dy >= 0 && x + dx < width && y + dy < height) seen.add(key(x + dx, y + dy));
    return seen;
  }

  // Steps from every nearby cell to (x0, y0), for creatures closing in.
  function field(x0, y0, radius, allowed) {
    const steps = new Map([[key(x0, y0), 0]]);
    let edge = [[x0, y0]];
    for (let n = 1; edge.length && n <= radius * 2; n++) {
      const next = [];
      for (const [x, y] of edge)
        for (const [dx, dy] of DIRS) {
          const nx = x + dx, ny = y + dy, k = key(nx, ny);
          if (steps.has(k) || Math.abs(nx - x0) > radius || Math.abs(ny - y0) > radius) continue;
          if (!canStep(x, y, dx, dy) || !allowed(nx, ny)) continue;
          steps.set(k, n);
          next.push([nx, ny]);
        }
      edge = next;
    }
    return steps;
  }

  return { width, height, at, open, canStep, slips, key, stairs, falls, cost, sees, view, field, found };
}

// A* over the eight directions. If the goal can't be reached, the path leads to
// the reachable cell nearest to it. `extra` adds cost to cells, for example
// where someone is standing. Nobody is led into open air, unless it is the goal.
export function findPath(world, from, goal, extra = () => 0, limit = 5000) {
  const guess = (x, y) => {
    const dx = Math.abs(x - goal.x), dy = Math.abs(y - goal.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const start = { x: from.x, y: from.y, g: 0, h: guess(from.x, from.y), prev: null };
  start.f = start.h;
  const best = new Map([[world.key(from.x, from.y), start]]);
  const done = new Set();
  const heap = [start];
  let nearest = start;

  while (heap.length && done.size < limit) {
    const node = pop(heap);
    const key = world.key(node.x, node.y);
    if (done.has(key)) continue;
    done.add(key);
    if (node.h < nearest.h || (node.h === nearest.h && node.g < nearest.g)) nearest = node;
    if (node.h === 0) break;
    for (const [dx, dy] of DIRS) {
      if (!world.canStep(node.x, node.y, dx, dy)) continue;
      const x = node.x + dx, y = node.y + dy, k = world.key(x, y);
      if (world.at(x, y).air && !(x === goal.x && y === goal.y)) continue;
      const g = node.g + (dx && dy ? Math.SQRT2 : 1) * (world.cost(x, y) + extra(x, y));
      if (done.has(k) || g >= (best.get(k)?.g ?? Infinity)) continue;
      const h = guess(x, y);
      const next = { x, y, g, h, f: g + h, prev: node };
      best.set(k, next);
      push(heap, next);
    }
  }

  const path = [];
  for (let n = nearest; n.prev; n = n.prev) path.push({ x: n.x, y: n.y });
  return path.reverse();
}

function push(heap, node) {
  let i = heap.push(node) - 1;
  while (i) {
    const up = (i - 1) >> 1;
    if (heap[up].f <= node.f) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = node;
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length) {
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && heap[child + 1].f < heap[child].f) child++;
      if (heap[child].f >= last.f) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = last;
  }
  return top;
}
