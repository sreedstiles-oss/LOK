// Works out which rows and columns to take out of the levels of the other lands
// to make them smaller, and writes them to game/rules/lands/cuts.js.
// Run: node tools/cut_lands.mjs. Needs game/area, like the tests.
//
// Run it again only for a level that nobody has a save in, or raise LAYOUT in
// game/save.js and move those saves along: a cut moves everything beyond it.
//
// It takes the row or column that is missed the least, again and again: where the
// ground is wide and nothing stands on it, or where a passage is long. Whatever
// was joined stays joined and whatever was apart stays apart, and nobody and
// nothing with a place of its own is cut.

import { readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../game/rules/lands/cuts.js', import.meta.url);
const SHARE = 0.24; // of the rows and of the columns
const MORE = { underkingdom: 0.3, ukpalace: 0.34 }; // where a land or a level is to be tighter than that
const SMALL = 0.15; // for sides shorter than 34
const LEAVE = new Set(['lenggarden', 'axeabyss', 'ukcourt', 'ukjail', 'ukyasnaki', 'wellbottom', 'riftglacier', 'riftbridge', 'rifthoard', 'riftcrypt', 'riftclouds', 'ouradhtombs', 'noontemple', 'queenshalls', 'darkpit', 'tamarisk']); // a garden, two floors made for one fight, and those drawn anew
const ARENA = 5; // squares left alone around a boss
const TOO_MUCH = 60; // what no cut may cost
const NATURAL = /^(rock|yellowrock|greyrock|brownrock|blackrock|cliff|.*tree|.*pine|bush|fig|creosote|.*weird|tallgrass|reeds|.*flowers|stones|stalagmite|bones|stain|rubble|web|reef|palm|spring)$/;

// With nothing cut, the world comes out as it was drawn.
const { CUTS } = await import(OUT);
for (const id of Object.keys(CUTS)) delete CUTS[id];
const { LANDS, parts } = await import('../game/rules/lands/index.js');
const { createWorld, furnish } = await import('../game/rules/world.js');
const world = createWorld(furnish(JSON.parse(readFileSync(new URL('../game/area/area.json', import.meta.url)))));

const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// Four ways to get about: every door open, no hidden door found, no door opened, and dry feet.
const WAYS = [(c) => c.open || c.secret, (c) => c.open, (c) => c.open && !c.door, (c) => c.open && !c.wet];

// Which cells hang together, as a number for each.
function joined(grid, pass) {
  const mark = new Map();
  let n = 0;
  grid.forEach((row, y) => row.forEach((cell, x) => {
    if (mark.has(cell) || !pass(cell)) return;
    const todo = [[x, y]];
    mark.set(cell, ++n);
    while (todo.length) {
      const [a, b] = todo.pop();
      for (const [dx, dy] of SIDES) {
        const next = grid[b + dy]?.[a + dx];
        if (next && !mark.has(next) && pass(next)) { mark.set(next, n); todo.push([a + dx, b + dy]); }
      }
    }
  }));
  return mark;
}
// Is everything that is left as joined, and as apart, as it was? A few cells
// that nothing leads to may be lost behind a tree.
function same(grid, old) {
  return WAYS.every((pass, i) => {
    const now = joined(grid, pass), to = new Map(), from = new Map();
    const count = new Map();
    for (const [cell, n] of now) { const c = count.get(n) ?? { size: 0, keep: false }; c.size++; c.keep ||= cell.keep; count.set(n, c); }
    for (const [cell, n] of now) {
      const was = old[i].get(cell);
      if (from.has(n) && from.get(n) !== was) return false;
      from.set(n, was);
      const c = count.get(n);
      if (c.size <= 3 && !c.keep) continue;
      if (to.has(was) && to.get(was) !== n) return false;
      to.set(was, n);
    }
    return true;
  });
}

// What it costs to take out one line of cells, given its neighbours on both sides.
function cost(line, prev, next, grid, n) {
  let sum = 0;
  for (let i = 0; i < line.length; i++) {
    const c = line[i], a = prev[i], b = next[i];
    if (c.keep) return Infinity;
    const like = (o) => o.thing === c.thing;
    if (c.wall) { if (!(a.wall || b.wall)) return Infinity; continue; }
    if (c.thing && !NATURAL.test(c.thing)) sum += like(a) || like(b) ? 0.5 : /^(pillar|stone|fire|fountain)$/.test(c.thing) ? 30 : 12;
    else if (c.thing && c.thing !== a.thing && c.thing !== b.thing) sum += 0.15;
    if (c.solid && !c.air) { if (!a.solid && !b.solid) sum += 1.5; continue; }
    // How wide the open ground, or the open air, is here, across the cut.
    const on = (o) => (c.air ? o.air : !o.solid && !o.door);
    let wide = 1;
    for (let k = n - 1; k >= 0 && wide < 12 && on(grid[k][i]); k--) wide++;
    for (let k = n + 1; k < grid.length && wide < 12 && on(grid[k][i]); k++) wide++;
    sum += wide <= 1 ? 6 : wide === 2 ? 4 : wide === 3 ? 1.5 : 3 / wide;
    if (c.ground !== a.ground && c.ground !== b.ground) sum += 0.3;
  }
  return sum;
}
const turn = (grid) => grid[0].map((_, x) => grid.map((row) => row[x]));

function shrink(id, level) {
  const L = parts.levels[id], keep = new Set();
  const local = ([x, y], round = 0) => { for (let dy = -round; dy <= round; dy++) for (let dx = -round; dx <= round; dx++) keep.add(`${x - L.x0 + dx},${y - L.y0 + dy}`); };
  for (const p of parts.npcs) { local(p.at, 1); local(p.front); }
  for (const p of [...parts.portals, ...parts.falls]) local(p.at, 1);
  for (const f of parts.falls) local(f.to);
  for (const b of parts.bosses) { local(b.at, ARENA); if (b.guards?.[2]) local(b.guards[2]); }
  for (const [a, b] of parts.links) { local(a, 1); local(b, 1); }
  for (const [, x, y] of parts.critters) local([x, y]);
  for (const m of parts.mines) local(m);
  for (const h of Object.values(parts.homes)) local(h);
  for (const q of Object.values(parts.quests).flat()) { local(q.at); if (q.lair) local(q.lair); }

  const { width, height, cells } = level.plan;
  let grid = cells.map((row, y) => row.map(({ ground, thing }, x) => {
    const t = world.at(L.x0 + x, L.y0 + y);
    return {
      x, y, ground, thing: thing?.wall ? 'wall' : thing, wall: !!thing?.wall && !thing.door && !thing.secret,
      open: !t.solid && !t.air, solid: !!t.solid, door: !!t.door, secret: !!t.secret, air: ground === 'air' && !thing, wet: !!t.water || !!t.lava,
      keep: keep.has(`${x},${y}`) || !!t.door || !!t.secret,
    };
  }));
  const old = WAYS.map((pass) => joined(grid, pass));
  const cuts = { x: [], y: [] }, share = MORE[id] ?? MORE[L.land] ?? SHARE, goal = { x: Math.round(width * (width < 34 ? SMALL : share)), y: Math.round(height * (height < 34 ? SMALL : share)) };
  for (const stuck = new Set(); stuck.size < 2;) {
    // The side that is furthest from its goal goes first.
    const [side] = ['x', 'y'].filter((s) => !stuck.has(s)).sort((a, b) => cuts[a].length / goal[a] - cuts[b].length / goal[b]);
    if (cuts[side].length >= goal[side]) { stuck.add(side); continue; }
    const lines = side === 'y' ? grid : turn(grid);
    const best = lines.map((line, n) => [n && n < lines.length - 1 ? cost(line, lines[n - 1], lines[n + 1], lines, n) : Infinity, n]).filter(([c]) => c < TOO_MUCH).sort((a, b) => a[0] - b[0]);
    const pick = best.map(([, n]) => [n, lines.filter((_, k) => k !== n)]).find(([, rest]) => same(side === 'y' ? rest : turn(rest), old));
    if (!pick) { stuck.add(side); continue; }
    cuts[side].push(lines[pick[0]][0][side]);
    grid = side === 'y' ? pick[1] : turn(pick[1]);
  }
  for (const s of ['x', 'y']) cuts[s].sort((a, b) => a - b);
  const open = (g) => g.flat().filter((c) => c.open).length;
  console.log(`${id}: ${width}x${height} to ${grid[0].length}x${grid.length}, open ground ${Math.round((100 * open(grid)) / old[0].size)}%`);
  return cuts;
}

const list = LANDS.flatMap((land) => Object.entries(land.levels)).filter(([id]) => !LEAVE.has(id)).map(([id, level]) => `  ${id}: { ${Object.entries(shrink(id, level)).map(([s, c]) => `${s}: [${c.join(', ')}]`).join(', ')} },`);
writeFileSync(OUT, `// Written by tools/cut_lands.mjs: the columns (x) and rows (y) taken out of each\n// level of the other lands, counted in the plan as it is drawn. See index.js.\nexport const CUTS = {\n${list.join('\n')}\n};\n`);
