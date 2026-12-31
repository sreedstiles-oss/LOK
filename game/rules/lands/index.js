// The lands beyond Kesmai. Each is a file of its own here. This puts their
// levels on the big map, in rows below everything that was there before, and
// turns their own coordinates into the big map's.
//
// The original files hold no map of these lands. The maps are new, laid out
// after what players wrote down about each place.
//
// They were first drawn larger than they are played. The rows and columns listed
// in cuts.js are taken out of a finished plan, and everything in it moves up.
// The files of the lands, and `moved` below, count in the plan as it was drawn.

import { tilesOf } from './draw.js';
import { CUTS } from './cuts.js';
import leng from './leng.js';
import oakvael from './oakvael.js';
import axe from './axe.js';
import underkingdom from './underkingdom.js';
import rift from './rift.js';
import ouradh from './ouradh.js';
import trial from './trial.js';

// Add new lands at the end: a land's place on the map depends on those before it.
export const LANDS = [leng, oakvael, axe, underkingdom, rift, ouradh, trial];

export const WIDTH = 145;
export const FIRST_ROW = 118; // right below the underworld

const STAIRS = {
  stair: ['Down Stairs (NS)', 'Up Stairs (NS)'],
  rope: ['Rope Climb Down (south)', 'Climb up rope (north)'],
  pit: ['Pit', 'Climb up rope (north)'],
  gate: ['Moongate portal (horz) Palette animating, pale wh', 'Moongate portal (horz) Palette animating, pale wh'],
  sandhole: ['Sand Hole', 'Climb up rope (north)'], // through the desert's floor, and on to what has run down
  cliff: ['Rope over the cliff', 'Rope up the cliff'], // over the edge of a drop, and down a rock at its foot
  blackpit: ['The Black Pit', 'Climb up rope (north)'], // two cells wide, and both go down
  blackpitwest: ['The Black Pit, its other half', 'Climb up rope (north)'],
  sphinx: ['Sphinx 5,6', 'Way Out of the Sphinx'], // the door in her breast
  bones: ['Floor littered with crushed and splintered bones.', 'Floor littered with crushed and splintered bones.'],
};
// A smaller level has fewer creatures, but not as many fewer as it has less room: 0 would keep them all, 1 the old distance between them.
const CROWDING = 0.5;
const FLAT = new Set(['stair', 'pit']); // drawn in place of the ground

export const rows = []; // rows[y][x] is a list of tile names, where a land has drawn something
export const parts = { levels: {}, links: [], npcs: [], spawns: [], bosses: [], portals: [], critters: [], safe: [], falls: [], mines: [], homes: {}, quests: {}, locks: [] };

const drawn = {}; // where each level's plan is on the big map, and what is cut from it
const kept = (cuts, n) => n - cuts.filter((c) => c < n).length;
const cutTo = ({ x, y }, [px, py]) => [kept(x, px), kept(y, py)];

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
    drawn[id] = { x0: left, y0: FIRST_ROW + top, x1: left + width - 1, y1: FIRST_ROW + top + height - 1, cuts: { x: [], y: [], ...CUTS[id] }, redrawn: level.redrawn };
    left += width;
    tall = Math.max(tall, height);
  }
  const at = (id, spot) => { const [x, y] = cutTo(drawn[id].cuts, spot); return [places[id].x + x, places[id].y + y]; };
  // The far corner of a box is the last cell in it that is left.
  const boxOf = (id, [x0, y0, x1, y1]) => { const [x, y] = at(id, [x1 + 1, y1 + 1]); return [...at(id, [x0, y0]), x - 1, y - 1]; };

  for (const { from, to, by = 'stair', only, needs } of land.links) {
    const [upper, lower] = STAIRS[by];
    for (const [end, tile, there] of [[from, upper, only !== 'up'], [to, lower, only !== 'down']]) {
      if (!there) continue;
      const cell = land.levels[end[0]].plan.cells[end[2]][end[1]];
      cell.thing = null;
      cell.extra = by === 'rope' ? ['Open ground covered with stones.', tile] : tile === 'Rope over the cliff' ? ['Cliff Edge 1', tile] : by === 'sandhole' && end === to ? ['Heap of Fallen Sand', tile] : [tile];
      cell.flat = FLAT.has(by) && !tile.startsWith('Climb');
    }
    parts.links.push([at(from[0], from.slice(1)), at(to[0], to.slice(1)), ...(only ? [only] : [])]);
    if (needs) parts.locks.push([at(from[0], from.slice(1)), needs]); // shut until that lord has fallen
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
    const { cuts } = drawn[id];
    const cells = plan.cells.filter((_, y) => !cuts.y.includes(y)).map((row) => row.filter((_, x) => !cuts.x.includes(x)));
    const share = (cells.length * cells[0].length) / (plan.width * plan.height);
    tilesOf({ cells }).forEach((row, y) => row.forEach((names, x) => {
      const { flat, extra } = cells[y][x];
      (rows[o.y - FIRST_ROW + y] ??= [])[o.x + x] = flat ? extra : names;
    }));
    parts.levels[id] = { ...about, land: land.id, x0: o.x, y0: o.y, x1: o.x + cells[0].length - 1, y1: o.y + cells.length - 1,
      // With the room it once took: a save from then can still hold a place there.
      room: [drawn[id].x1, drawn[id].y1] };
    parts.npcs.push(...npcs.map((n) => ({ ...n, at: at(id, n.at), front: at(id, n.front) })));
    parts.spawns.push(...spawns.map((s) => ({ ...s, packs: Math.ceil(s.packs * share ** CROWDING), box: boxOf(id, s.box ?? [1, 1, plan.width - 2, plan.height - 2]) })));
    parts.bosses.push(...bosses.map((b) => ({ guards: null, ...b, at: at(id, b.at), ...(b.room && { room: boxOf(id, b.room) }) })));
    parts.portals.push(...portals.map((p) => ({ ...p, land: land.id, at: at(id, p.at) })));
    parts.critters.push(...critters.map(([sprite, x, y, roam]) => [sprite, ...at(id, [x, y]), roam]));
    parts.falls.push(...falls.map((f) => ({ ...f, at: at(id, f.at), to: at(f.to[0], f.to.slice(1)) })));
    parts.mines.push(...mines.map((m) => at(id, m)));
    parts.safe.push(...safe.map((b) => boxOf(id, b)));
  }
  const spot = ([id, x, y]) => at(id, [x, y]);
  parts.homes[land.id] = spot(land.home);
  parts.quests[land.id] = land.quests.map((q) => ({ ...q, at: spot(q.at), ...(q.lair && { lair: spot(q.lair) }) }));
}
export const HEIGHT = top + tall;

// Where a spot on the big map of before the cuts is now. Nothing says so for a
// level that was drawn anew: it is `anew`, and what a hero knew of it no longer holds.
export function moved({ x, y }) {
  const d = Object.values(drawn).find((l) => x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1);
  if (!d) return { x, y };
  const [nx, ny] = cutTo(d.cuts, [x - d.x0, y - d.y0]);
  return { x: d.x0 + nx, y: d.y0 + ny, ...(d.redrawn && { anew: true }) };
}
