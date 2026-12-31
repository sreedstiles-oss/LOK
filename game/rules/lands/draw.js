// Draws the levels of the lands that have no map in the original files. A level
// is painted onto a plan: ground first, then what stands on it. Every plan has
// a seed, so a level comes out the same each time and saves keep their place.
// Changing a plan's size, seed or the order of its strokes moves things that
// heroes have already explored.

const GROUND = {
  sand: 'Sand', grass: 'Short Grass', forest: 'Forest Floor', dirt: 'Dirt', path: 'Beaten Path', cobble: 'Worn cobbled stone road.', torn: 'Torn up Cobblestones',
  floor: 'Dungeon Floor', cave: 'Dusty cave floor', moss: 'Mossy Cave Floor', burnt: 'Burnt Stone Floor', slate: 'Slate flagstone', slab: 'Granite slab with moss growing from cracks',
  town: 'Town Floor', planks: 'Town Floor 2', logs: 'Floor made of giant logs.', temple: 'Temple Floor', tiles: 'Gray Tile Floor', marble: 'Fine marble plates. The snow white marble shows a',
  dirty: 'Dirty marble floor', blue: 'Bluish Marble Floor', rose: 'White granite with rose colored viens', skulls: 'Floor of Skulls', blood: 'Dark red liquid', mud: 'Tidal mud flats',
  snow: 'Snow', ice: 'Ice', gravel: 'Gravel Road', slabs: 'Sandstone Slabs',
  water: 'Water', lake: 'Clear fresh water', pool: 'Dark and cloudy water (dungeon water, greenish ti', lava: 'Lava', air: 'Open Air', dark: 'Darkness', alfalfa: 'Green Alfalfa', stonecobble: 'Sandstone Cobblestones', yellowbrick: 'Yellow Brick Road',
  dune: 'Dune Sand', trodden: 'Trodden Sand', quicksand: 'Quicksand', paving: 'Noon Paving', mosaic: 'Noon Mosaic', unlit: 'Unlit Floor',
  summitstone: 'Summit Stone', summitring: 'Summit Ring', summitdrop: 'Summit Drop: Open Air',
};
const THING = {
  rock: 'Solid Rock Cube', yellowrock: 'Yellow Solid Rock', greyrock: 'Dark Grey Solid Rock', brownrock: 'Dark Brown Solid Rock',
  tree: 'Large Tree', smalltree: 'Small Tree', bush: 'Bush', burnttree: 'Large Burnt Tree', smallburnt: 'Small Burnt Tree', pine: 'Large Pine Tree', smallpine: 'Medium Pine Tree',
  snowpine: ['Large Pine Tree', 'Large Pine Tree Snow Decoration'], bigtree: 'Impassable Tree', fig: 'Fig Trees', creosote: 'Creosote bush', weird: 'Wierd Tree', deadweird: 'Dead wierd tree',
  tallgrass: 'Early Tall Grass', reeds: 'Early Reeds', redflowers: 'Red flowers', yellowflowers: 'Yellow Flowers', stones: 'Open ground covered with stones.',
  pillar: 'Pillar', stone: 'Portal Pillar', stalagmite: 'Stalagmite', trunk: 'Trunk of a large oak tree with thick black bark m',
  hbridge: 'H Bridge', vbridge: 'V Bridge', reef: 'Reef', spring: 'Small spring of fresh water', campfire: 'Campfire', fire: 'Fire', web: 'Web',
  counter: 'H Counter', vcounter: 'V Counter', barrel: 'Barrel', cask: 'Wine Cask', anvil: 'A massive anvil.', table: 'Stone Table (horz)', cot: 'Jail Cot (horz)', ring: 'Boxing Ring',
  altar: 'A granite altar.', bluealtar: 'Bluish Altar', skullaltar: 'Altar of made of skulls', woodaltar: 'Elaborately carved wooden altar.', coffin: 'Closed Sarcophagus (horz)', opencoffin: 'Open Sarcophagus (horz)',
  throne: 'An oak throne (facing south)', ironthrone: 'A large iron throne (facing south)', bonethrone: 'A throne made of the bones of a dragon (facing so', carpet: 'Red Carpet', rug: 'Oriental Rug',
  shelf: 'Bookshelf (horz)', stores: 'Storage Shelves (horz)',
  bones: 'Floor littered with crushed and splintered bones.', stain: 'Blood Stains', rubble: 'Dungeon Rubble', grave: ['An overgrown grave.', 'Tombstone 2'], freshgrave: ['A fresh grave.', 'Tombstone 1'],
  fountain: ['Fountain Pool', 'Fountain Center Piece (vertical)'], bars: 'Black Metal Bars (horz)', vbars: 'Black Metal Bars (vert)', falls: 'Waterfall (horz)',
  engine: 'War Engine', cauldron: 'Cauldron', strawman: 'Straw Recruit', trainingpost: 'Camp Training Post', camppot: 'Camp Cauldron', banner: 'Troll Banner', kingstatue: 'Unfinished King',
  palm: 'Date Palm', cliff: 'Red Cliff', blackrock: 'Black Glass Rock', obelisk: 'Noon Obelisk', noonpillar: 'Noon Pillar', statue: 'Noon Statue', brazier: 'Brazier', summitaltar: 'Summit Altar', summitpillar: 'Summit Pillar', sarcophagus: 'Painted Sarcophagus', sunaltar: 'Noon Altar',
  // A drop four cells wide and two deep, seen from above, and the ground that breaks off before it.
  ...Object.fromEntries([0, 1, 2, 3].flatMap((i) => [[`drop${i},0`, `Cliff Drop ${i},0`], [`drop${i},1`, `Cliff Drop ${i},1: Open Air`], [`brink${i}`, `Cliff Edge ${i}`]])),
  // Each cell of the sphinx has its own piece of her: `sphinx3,0` is the fourth of the top row.
  ...Object.fromEntries(Array.from({ length: 132 }, (_, i) => `${i % 11},${Math.floor(i / 11)}`).map((at) => [`sphinx${at}`, `Sphinx ${at}`])),
  // So has a tent: `tentred0,0` is its top left one. The inn is three cells wide.
  ...Object.fromEntries(['red', 'blue', 'green', 'sand', 'purple', 'inn'].flatMap((cloth) => ['0,0', '1,0', '2,0', '0,1', '1,1', '2,1'].map((at) => [`tent${cloth}${at}`, `Tent ${cloth} ${at}`]))),
};
// Each way of building a wall: along, down and corner pieces, its doors, and
// the wall that hides one.
const plain = (name, base = name) => ({
  h: `${name} (horz)`, v: `${name} (vert)`, corner: `${name} (ul)`,
  door: (d) => [`${d} Secret ${base} Doorframe`, `${d} Secret ${base} Door (Closed)`],
  secret: (d) => `${base} Wall (${d === 'H' ? 'horz' : 'vert'} SD)`,
});
const old = (name) => ({
  h: `H ${name} Wall`, v: `V ${name} Wall`, corner: `${name} Wall Upper Left`,
  door: (d) => [`${d} ${name} Door Frame`, `${name} Door Knob (${d === 'H' ? 'horz' : 'vert'})`, `${d} ${name} Door (Closed)`],
  secret: (d) => `${d} ${name} Wall (Secret Door)`,
});
// The game's own, from tools/art/tiles.mjs.
const ours = (name) => ({
  h: `${name} Wall (horz)`, v: `${name} Wall (vert)`, corner: `${name} Wall (ul)`,
  door: (d) => [`${d} ${name} Doorframe`, `${d} ${name} Door (Closed)`],
  secret: (d) => `${name} Wall (${d === 'H' ? 'horz' : 'vert'} SD)`,
});
const WALLS = {
  noon: ours('Noon'), mudbrick: ours('Mudbrick'), blackglass: ours('Black Glass'),
  town: old('Town'), dungeon: old('Dungeon'), temple: { ...old('Temple'), secret: (d) => `Dirty Marble Wall (${d === 'H' ? 'horz' : 'vert'} SD)` },
  sandstone: plain('Sandstone Wall', 'Sandstone'), granite: plain('Granite Wall', 'Granite'), dirt: plain('Dirt Wall', 'Dirt'), bluish: plain('Bluish Marble Wall', 'Bluish Marble'),
  log: { ...plain('', 'Log'), h: 'Wall constructed of giant logs. (horz)', v: 'Wall constructed of giant logs. (vert)', corner: 'Wall constructed of giant logs. (upper left)' },
  thicket: { ...plain('', 'Thicket'), h: 'Wall made of thicket (horz)', v: 'Wall made of thicket (vert)', corner: 'Wall made of thicket (upper left)' },
  mountain: { ...plain('Mountain Wall', 'Mountain'), corner: 'Mountain Wall (upper left)' },
  sooty: { ...plain('Marble walls stained with soot and dust.', 'Dirty Marble'), corner: 'Dirty Marble (ul)' },
  dragon: { ...plain('', 'Dragon'), h: 'Wall of polished marble (Dragon lair). (horz)', v: 'Wall of polished marble (Drake lair). (vert)', corner: 'Wall of polished marble (Drake lair). (upper left' },
  skull: { ...plain('Wall of Skulls', 'Skull Wall'), secret: (d) => `Skull Wall (${d === 'H' ? 'horz' : 'vert'} SD)` },
};

function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function plan(width, height, seed, ground, thing = null) {
  const rng = rngOf(seed);
  const cells = Array.from({ length: height }, () => Array.from({ length: width }, () => ({ ground, thing })));
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const whole = [0, 0, width - 1, height - 1];

  // The name of a ground replaces what is there, that of a thing stands on it,
  // and 'clear' takes away what stands there.
  function paint(x, y, key) {
    if (!inside(x, y)) return;
    if (GROUND[key]) cells[y][x] = { ground: key, thing: null };
    else if (THING[key] || key === 'clear') cells[y][x].thing = key === 'clear' ? null : key;
    else throw new Error(`Nothing is called ${key}`);
  }
  const p = {
    width, height, cells,
    put(key, ...at) { for (const [x, y] of at) paint(x, y, key); return p; },
    box(x0, y0, x1, y1, key) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) paint(x, y, key); return p; },

    // A round patch with an uneven edge.
    blob(cx, cy, rx, ry, key, uneven = 0.18) {
      const waves = [2, 3, 5].map((n) => [n, rng() * 7, rng() * uneven]);
      for (let y = Math.floor(cy - ry * 1.5); y <= cy + ry * 1.5; y++)
        for (let x = Math.floor(cx - rx * 1.5); x <= cx + rx * 1.5; x++) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry, a = Math.atan2(dy, dx);
          if (Math.hypot(dx, dy) <= 1 + waves.reduce((s, [n, turn, size]) => s + Math.sin(a * n + turn) * size, 0)) paint(x, y, key);
        }
      return p;
    },

    // A way through the points, one side step at a time, so it can be walked.
    // `stray` is how often it wanders off the straight line.
    road(points, size, key, stray = 0) {
      const brush = (x, y) => p.box(x - Math.floor((size - 1) / 2), y - Math.floor((size - 1) / 2), x + Math.floor(size / 2), y + Math.floor(size / 2), key);
      let [x, y] = points[0];
      brush(x, y);
      for (const [gx, gy] of points.slice(1))
        for (let n = 0; (x !== gx || y !== gy) && n < 2000; n++) {
          const dx = gx - x, dy = gy - y;
          if (rng() < stray) {
            const [sx, sy] = SIDES[Math.floor(rng() * 4)];
            if (x + sx > 1 && y + sy > 1 && x + sx < width - 2 && y + sy < height - 2) { x += sx; y += sy; }
          } else if (rng() * (Math.abs(dx) + Math.abs(dy)) < Math.abs(dx)) x += Math.sign(dx);
          else y += Math.sign(dy);
          brush(x, y);
        }
      return p;
    },

    // Scatters things over free cells of one ground.
    sow(key, share, on, [x0, y0, x1, y1] = whole) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y) && cells[y][x].ground === on && !cells[y][x].thing && rng() < share) paint(x, y, key);
      return p;
    },

    // Four walls around a floor. Doors and secret doors are cells of the walls.
    house(x0, y0, x1, y1, wall, floor, { doors = [], secrets = [], gaps = [] } = {}) {
      p.box(x0, y0, x1, y1, floor);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || y === y0 || y === y1) cells[y][x].thing = { wall };
      p.doors(wall, ...doors);
      p.secrets(wall, ...secrets);
      for (const [x, y] of gaps) cells[y][x].thing = null;
      return p;
    },
    wall(wall, ...lines) {
      for (const [x0, y0, x1, y1] of lines) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y][x].thing = { wall };
      return p;
    },
    doors(wall, ...at) { for (const [x, y] of at) cells[y][x].thing = { wall, door: true }; return p; },
    secrets(wall, ...at) { for (const [x, y] of at) cells[y][x].thing = { wall, secret: true }; return p; },

    // Hollows out caves inside a box and joins them all up.
    caves([x0, y0, x1, y1], key, solid = 0.44) {
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      let full = Array.from({ length: h }, () => Array.from({ length: w }, () => rng() < solid));
      const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? true : full[y][x]);
      for (let n = 0; n < 4; n++)
        full = full.map((row, y) => row.map((_, x) => {
          let count = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy)) count++;
          return count >= 5;
        }));
      const seen = new Set(), rooms = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (full[y][x] || seen.has(y * w + x)) continue;
        const room = [], todo = [[x, y]];
        seen.add(y * w + x);
        while (todo.length) {
          const [a, b] = todo.pop();
          room.push([a, b]);
          for (const [dx, dy] of SIDES) if (!at(a + dx, b + dy) && !seen.has((b + dy) * w + a + dx)) { seen.add((b + dy) * w + a + dx); todo.push([a + dx, b + dy]); }
        }
        if (room.length >= 10) rooms.push(room);
      }
      for (const room of rooms) for (const [x, y] of room) paint(x + x0, y + y0, key);
      const joined = rooms.splice(0, 1);
      while (rooms.length) {
        let best = null;
        rooms.forEach((room, i) => {
          for (let k = 0; k < room.length; k += 3) for (const other of joined) for (let j = 0; j < other.length; j += 3) {
            const d = Math.abs(room[k][0] - other[j][0]) + Math.abs(room[k][1] - other[j][1]);
            if (!best || d < best.d) best = { d, i, a: room[k], b: other[j] };
          }
        });
        p.road([best.a, best.b].map(([x, y]) => [x + x0, y + y0]), 2, key);
        joined.push(...rooms.splice(best.i, 1));
      }
      return p;
    },
    // Nobody walks off a level.
    edge(key, size = 1) {
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (Math.min(x, y, width - 1 - x, height - 1 - y) < size) paint(x, y, key);
      return p;
    },
  };
  return p;
}

// The names of the tiles in each cell of a finished plan.
export function tilesOf({ cells }) {
  const wallAt = (x, y) => !!cells[y]?.[x]?.thing?.wall;
  return cells.map((row, y) => row.map(({ ground, thing, extra }, x) => {
    const names = [GROUND[ground]];
    if (thing?.wall) {
      const w = WALLS[thing.wall], [n, e, s, west] = SIDES.map(([dx, dy]) => wallAt(x + dx, y + dy));
      const d = e || west ? (thing.door || thing.secret) && n && s ? 'V' : 'H' : 'V';
      if (thing.door) names.push(...w.door(d));
      else if (thing.secret) names.push(w.secret(d));
      else {
        // A wall piece reaches back to the west or up to the north.
        if (west) names.push(w.h);
        if (n) names.push(w.v);
        if (!west && !n) names.push(e && s ? w.corner : e ? w.h : s ? w.v : w.corner);
      }
    } else if (thing) {
      const own = [THING[thing]].flat();
      if (/bridge$/.test(thing)) return own; // water under a bridge would make it a place to swim
      names.push(...own);
    }
    return extra ? [...names, ...extra] : names;
  }));
}
