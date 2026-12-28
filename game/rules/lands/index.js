// The lands beyond Kesmai. Each is a file of its own here. This puts their
// levels on the big map, in rows below everything that was there before, and
// turns their own coordinates into the big map's.
//
// The original files hold no map of these lands. The maps are new, laid out
// after what players wrote down about each place.

import { tilesOf } from './draw.js';
import leng from './leng.js';
import oakvael from './oakvael.js';
import axe from './axe.js';
import underkingdom from './underkingdom.js';
import rift from './rift.js';
import ouradh from './ouradh.js';

// Add new lands at the end: a land's place on the map depends on those before it.
export const LANDS = [leng, oakvael, axe, underkingdom, rift, ouradh];

export const WIDTH = 145;
export const FIRST_ROW = 118; // right below the underworld

const STAIRS = {
  stair: ['Down Stairs (NS)', 'Up Stairs (NS)'],
  rope: ['Rope Climb Down (south)', 'Climb up rope (north)'],
  pit: ['Pit', 'Climb up rope (north)'],
  gate: ['Moongate portal (horz) Palette animating, pale wh', 'Moongate portal (horz) Palette animating, pale wh'],
  trail: ['Worn cobbled stone road.', 'Worn cobbled stone road.'], // on from one stretch of open country to the next
  well: ['The Well of Noon', 'Climb up rope (north)'],
  bones: ['Floor littered with crushed and splintered bones.', 'Floor littered with crushed and splintered bones.'],
};
const FLAT = new Set(['stair', 'pit', 'trail']); // drawn in place of the ground

export const rows = []; // rows[y][x] is a list of tile names, where a land has drawn something
export const parts = { levels: {}, links: [], npcs: [], spawns: [], bosses: [], portals: [], critters: [], safe: [], falls: [], mines: [], homes: {}, quests: {} };

let left = 0, top = 0, tall = 0;
for (const land of LANDS) {
  // Every land starts on a row of its own, so a change in one moves only those after it.
  top += tall;
  left = tall = 0;
  const places = {};
  for (const [id, level] of Object.entries(land.levels)) {
    // A level that has become smaller keeps the room it had, so that the others stay where they are.
    const [width, height] = level.slot ?? [level.plan.width, level.plan.height];
    if (left + width > WIDTH) { top += tall; left = tall = 0; }
    places[id] = { x: left, y: FIRST_ROW + top };
    left += width;
    tall = Math.max(tall, height);
  }
  const at = (id, [x, y]) => [places[id].x + x, places[id].y + y];

  for (const { from, to, by = 'stair', only } of land.links) {
    const [upper, lower] = STAIRS[by];
    for (const [end, tile, there] of [[from, upper, only !== 'up'], [to, lower, only !== 'down']]) {
      if (!there) continue;
      const cell = land.levels[end[0]].plan.cells[end[2]][end[1]];
      cell.thing = null;
      cell.extra = by === 'rope' ? ['Open ground covered with stones.', tile] : [tile];
      cell.flat = FLAT.has(by) && !tile.startsWith('Climb');
    }
    parts.links.push([at(from[0], from.slice(1)), at(to[0], to.slice(1)), ...(only ? [only] : [])]);
  }
  for (const [id, level] of Object.entries(land.levels)) {
    const { plan, npcs = [], spawns = [], bosses = [], portals = [], critters = [], safe = [], falls = [], mines = [], ...about } = level;
    const o = places[id];
    for (const p of portals) {
      const cell = plan.cells[p.at[1]][p.at[0]];
      cell.thing = null;
      cell.extra = [p.rose ?? land.rose];
      cell.flat = true;
    }
    tilesOf(plan).forEach((row, y) => row.forEach((names, x) => {
      const { flat, extra } = plan.cells[y][x];
      (rows[o.y - FIRST_ROW + y] ??= [])[o.x + x] = flat ? extra : names;
    }));
    parts.levels[id] = { ...about, land: land.id, x0: o.x, y0: o.y, x1: o.x + plan.width - 1, y1: o.y + plan.height - 1,
      // With the room it once took: a save from then can still hold a place there.
      room: [o.x + (level.slot?.[0] ?? plan.width) - 1, o.y + (level.slot?.[1] ?? plan.height) - 1] };
    parts.npcs.push(...npcs.map((n) => ({ ...n, at: at(id, n.at), front: at(id, n.front) })));
    parts.spawns.push(...spawns.map((s) => ({ ...s, box: [...at(id, s.box ?? [1, 1]), ...at(id, s.box?.slice(2) ?? [plan.width - 2, plan.height - 2])] })));
    parts.bosses.push(...bosses.map((b) => ({ guards: null, ...b, at: at(id, b.at) })));
    parts.portals.push(...portals.map((p) => ({ ...p, land: land.id, at: at(id, p.at) })));
    parts.critters.push(...critters.map(([sprite, x, y, roam]) => [sprite, ...at(id, [x, y]), roam]));
    parts.falls.push(...falls.map((f) => ({ ...f, at: at(id, f.at), to: at(f.to[0], f.to.slice(1)) })));
    parts.mines.push(...mines.map((m) => at(id, m)));
    parts.safe.push(...safe.map((b) => [...at(id, b), ...at(id, b.slice(2))]));
  }
  const spot = ([id, x, y]) => at(id, [x, y]);
  parts.homes[land.id] = spot(land.home);
  parts.quests[land.id] = land.quests.map((q) => ({ ...q, at: spot(q.at), ...(q.lair && { lair: spot(q.lair) }) }));
}
export const HEIGHT = top + tall;
