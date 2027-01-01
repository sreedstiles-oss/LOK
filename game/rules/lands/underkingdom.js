// The UnderKingdom: a kobold city under strange skies, and under that the Troll
// King's palace on one side and the Yasnaki on the other, down to the Overlord.
//
// From players' descriptions: every place and how they join up, who lives where,
// what the trolls and hobgoblins cast, Googog and his key, the princess in the
// south-west cell, the hummingbird sword in its ring of fire, the pool of
// blood, the mines in the dark corridor, and what the lairs hold. New: every
// map, the bounties, the chamberlain, the townsfolk's names but for Chap,
// Kookoo and Elvis, and the ring that leads on to Rift Glacier. Left out: that
// only a thief can reach Carfel.

import { plan } from './draw.js';

const mid = ([a, b, c, d]) => [(a + c) >> 1, (b + d) >> 1];
// Rooms, and passages between the pairs of them.
function rooms(p, list, pairs, ground, width = 2) {
  for (const [a, b] of pairs) p.road([mid(list[a]), mid(list[b])], width, ground);
  for (const r of list) p.box(...r, ground);
  return p;
}

// ---- the city above, and the plains of the wyverns ----

const plains = plan(98, 60, 61, 'alfalfa');
{
  const p = plains;
  p.blob(66, 48, 12, 6, 'moss').blob(84, 26, 8, 6, 'moss').blob(24, 48, 14, 7, 'moss').blob(74, 24, 12, 8, 'lake', 0.12);
  p.sow('weird', 0.05, 'alfalfa').sow('weird', 0.12, 'moss').sow('deadweird', 0.02, 'moss').sow('stones', 0.02, 'alfalfa').sow('bones', 0.01, 'alfalfa');
  // The way from the gate round the lake, and to the thief in the corner.
  p.road([[53, 20], [60, 34], [76, 40], [88, 54]], 2, 'path', 0.08).road([[60, 20], [70, 8], [85, 9]], 2, 'path', 0.08);
  p.house(12, 4, 52, 36, 'granite', 'stonecobble', { gaps: [[52, 19], [52, 20], [52, 21]] }).put('stone', [54, 18], [54, 22]);
  // The plaza: the ring in the north, the pool in the middle.
  p.blob(32, 21, 5, 3, 'lake', 0.06).put('stone', [30, 8], [34, 8], [30, 12], [34, 12]).box(22, 7, 23, 34, 'yellowbrick').box(41, 7, 42, 34, 'yellowbrick').box(22, 15, 42, 16, 'yellowbrick').box(22, 26, 42, 27, 'yellowbrick').box(43, 19, 53, 21, 'yellowbrick');
  p.house(14, 6, 20, 12, 'granite', 'planks', { doors: [[20, 9]] }).put('rug', [16, 9]).put('shelf', [15, 7], [16, 7]);
  p.house(14, 14, 20, 20, 'granite', 'planks', { doors: [[20, 17]] }).put('ring', [16, 16], [16, 18]);
  p.house(14, 22, 20, 27, 'granite', 'planks', { doors: [[20, 24]] }).box(16, 23, 16, 26, 'vcounter');
  p.house(14, 29, 20, 34, 'granite', 'planks', { doors: [[20, 31]] }).box(17, 30, 17, 33, 'vcounter');
  p.house(44, 6, 50, 12, 'granite', 'planks', { doors: [[44, 9]] }).put('table', [47, 7], [47, 11]).put('cask', [49, 7], [49, 11]);
  p.house(44, 13, 50, 17, 'granite', 'planks', { doors: [[44, 15]] }).put('barrel', [49, 14]);
  p.house(44, 23, 50, 28, 'granite', 'planks', { doors: [[44, 25]] }).box(47, 24, 47, 27, 'vcounter');
  p.house(44, 30, 50, 35, 'granite', 'planks', { doors: [[44, 32]] }).box(47, 31, 47, 34, 'vcounter').put('anvil', [49, 31]);
  p.house(27, 29, 36, 35, 'granite', 'planks', { doors: [[31, 29]] }).box(29, 32, 34, 32, 'counter').box(31, 27, 31, 28, 'yellowbrick');
  p.sow('yellowflowers', 0.03, 'stonecobble').put('weird', [26, 9], [38, 9], [26, 24], [38, 24]);
  // Holes in the ground, in the north-east. The thief's den, in the south-east.
  p.box(84, 4, 91, 15, 'moss').put('clear', [86, 5], [86, 9], [86, 13]).put('air', [87, 5], [87, 9], [87, 13]);
  p.box(86, 52, 94, 57, 'moss').put('campfire', [92, 54]);
  p.edge('greyrock');
}

// ---- the city below: a warren, and the caverns past its east door ----

const warren = plan(68, 48, 62, 'cave', 'brownrock');
{
  const p = warren;
  const r = [[24, 3, 40, 14], [5, 4, 17, 14], [4, 20, 16, 29], [24, 19, 39, 30], [6, 35, 18, 43], [26, 36, 38, 43]];
  rooms(p, r, [[0, 3], [1, 0], [1, 2], [2, 3], [2, 4], [4, 5], [5, 3]], 'slate');
  p.box(31, 6, 32, 14, 'carpet').put('throne', [32, 4]).put('pillar', [27, 6], [37, 6], [27, 11], [37, 11]);
  p.box(5, 4, 17, 14, 'blue').put('bluealtar', [11, 5]).put('pillar', [7, 7], [15, 7]).box(11, 7, 11, 14, 'rug');
  p.box(5, 24, 5, 28, 'vcounter').box(9, 21, 13, 21, 'counter').put('stores', [6, 36], [7, 36], [8, 36]).put('barrel', [17, 42], [17, 41]);
  p.put('table', [28, 39], [34, 39]).put('campfire', [31, 41]).put('fountain', [27, 22]);
  p.caves([46, 3, 65, 45], 'cave', 0.38).road([[39, 25], [50, 25], [58, 38]], 2, 'cave').box(56, 36, 60, 40, 'cave').box(46, 23, 52, 27, 'cave');
  p.sow('bones', 0.05, 'cave').sow('rubble', 0.04, 'cave').sow('stalagmite', 0.03, 'cave', [46, 3, 65, 22]).edge('brownrock');
}

// ---- the two jungles where the king drills his troops ----

function jungle(seed, w, h, solid, roads, clearings) {
  const p = plan(w, h, seed, 'moss', 'bigtree');
  p.caves([2, 2, w - 3, h - 3], 'forest', solid);
  for (const r of roads) p.road(r, 3, 'forest', 0.12);
  p.sow('weird', 0.12, 'forest').sow('bush', 0.05, 'forest').sow('tallgrass', 0.08, 'forest').sow('redflowers', 0.03, 'forest');
  for (const c of clearings) p.box(...c, 'moss');
  return p.edge('bigtree');
}
const goblins = jungle(63, 74, 52, 0.4, [[[8, 8], [36, 24], [64, 44]], [[36, 24], [60, 10]], [[36, 24], [12, 42]]], [[5, 5, 11, 11], [30, 19, 43, 30], [61, 41, 67, 47]]);
goblins.put('campfire', [41, 21]).put('air', [38, 23], [38, 27], [34, 27]);
const googogs = jungle(64, 64, 48, 0.42, [[[12, 10], [30, 24], [44, 38]], [[30, 24], [52, 10]], [[30, 24], [10, 38]]], [[9, 7, 15, 13], [42, 34, 60, 45]]);
googogs.house(48, 36, 58, 44, 'thicket', 'dirt', { doors: [[48, 40]] }).put('campfire', [53, 42]).put('stores', [55, 37], [56, 37]).put('cask', [57, 43]);

// ---- the Troll King's courtyard, his palace, and what is under it ----

// Reed's wish: trolls who fight as the heroes do, three or so at a time.
const COMPANY = [['trollfighter', 1, 1, 1], ['trollwizard', 1, 0, 1], ['trollthaum', 1, 0, 1], ['trollmonk', 1, 0, 1]];

// A third of the size it once was: the plan keeps its measures, for the saves,
// and the rest of it is rock. From the gate there are two ways round to the
// palace steps, north past the war engines or south through the kitchens. They
// meet in the drill yard.
const court = plan(92, 56, 65, 'floor', 'rock');
{
  const p = court;
  p.box(42, 24, 50, 34, 'cave').sow('bones', 0.06, 'cave').sow('stalagmite', 0.06, 'cave', [43, 24, 50, 26]).box(42, 28, 47, 31, 'cave');
  p.house(5, 12, 41, 44, 'sandstone', 'slabs', { gaps: [[41, 28], [41, 29]] });
  p.box(18, 13, 40, 20, 'gravel').box(18, 22, 29, 35, 'dirt').box(18, 37, 40, 43, 'cobble').box(6, 13, 16, 24, 'grass').box(6, 33, 16, 43, 'grass').box(6, 25, 16, 32, 'tiles');
  p.wall('sandstone', [17, 13, 17, 43], [18, 21, 40, 21], [18, 36, 40, 36], [30, 22, 30, 35]);
  p.put('clear', [17, 28], [17, 29], [23, 21], [24, 21], [35, 21], [36, 21], [23, 36], [24, 36], [35, 36], [36, 36]);
  // The gate, and the stocks behind it.
  p.put('banner', [39, 26], [39, 31]).box(33, 24, 37, 27, 'torn').put('stain', [34, 26]).put('stores', [32, 22], [33, 22], [38, 22], [39, 22]).put('barrel', [31, 34], [32, 34], [31, 33]).put('table', [38, 34]).put('bones', [33, 27], [36, 30]).put('rubble', [40, 35], [33, 32]).put('brazier', [31, 22], [40, 22]);
  // North: two engines, with the stones that go in them, and what the stones have done.
  p.put('engine', [21, 16], [26, 16]).put('rubble', [19, 14], [20, 14], [23, 14], [28, 14], [32, 18], [36, 15], [38, 19], [33, 14], [30, 19]).put('stones', [19, 15], [24, 14], [28, 15]).put('brazier', [31, 13], [40, 13]);
  // The middle: the drill yard, with recruits of straw.
  p.put('strawman', [19, 24], [19, 27], [19, 30], [19, 33], [28, 24], [28, 33]).box(22, 27, 25, 30, 'slabs').put('banner', [22, 23], [26, 23]).put('stain', [21, 32], [26, 26]);
  // South: the kitchens.
  p.put('cauldron', [29, 40]).put('table', [24, 39], [26, 39], [32, 39], [34, 39], [24, 42], [26, 42], [32, 42], [34, 42]).put('cask', [19, 43], [20, 43], [21, 43]).put('barrel', [18, 38], [18, 39]).put('stores', [27, 37], [28, 37], [30, 37], [31, 37]).put('bones', [28, 42], [30, 41], [37, 38]);
  // West: the steps, between a pond nobody has cleaned and a garden for a king in stone.
  p.box(14, 28, 16, 29, 'carpet').blob(11, 18, 3.6, 3, 'pool', 0.06).sow('yellowflowers', 0.07, 'grass').sow('bush', 0.05, 'grass').put('reeds', [7, 17], [15, 18], [9, 21], [13, 21], [10, 14]).put('smalltree', [6, 43], [16, 43], [6, 34], [16, 13], [6, 23]).box(10, 36, 12, 38, 'slabs').put('kingstatue', [11, 37]).put('rubble', [12, 38], [10, 38]).put('banner', [10, 26], [10, 31]).put('brazier', [16, 26], [16, 31]);
  p.edge('rock');
}

const palace = plan(58, 58, 66, 'marble', 'greyrock');
{
  const p = palace;
  p.house(2, 2, 55, 55, 'sandstone', 'marble').wall('sandstone', [3, 14, 54, 14], [3, 38, 54, 38], [18, 15, 18, 37], [38, 15, 38, 37], [40, 39, 40, 54])
    .doors('sandstone', [28, 14], [28, 38], [18, 26], [38, 26], [40, 47]);
  p.box(28, 6, 29, 13, 'carpet').put('clear', [29, 14], [29, 38]).box(28, 14, 29, 14, 'carpet').box(28, 15, 29, 50, 'carpet').put('pillar', [24, 18], [33, 18], [24, 26], [33, 26], [24, 34], [33, 34], [22, 43], [35, 43], [22, 50], [35, 50]);
  p.put('ironthrone', [28, 51]).put('fire', [25, 52], [32, 52], [6, 6], [51, 6]).put('table', [44, 20], [48, 20], [44, 32], [48, 32], [8, 20]).put('cask', [53, 16], [52, 16], [53, 17]).put('cot', [5, 34], [9, 34], [13, 34]).put('bones', [46, 25], [50, 30], [30, 48], [24, 46]);
  // The sword stands in a ring of fire, open on one side.
  for (let y = 44; y <= 50; y++) for (let x = 45; x <= 51; x++) if (Math.max(Math.abs(x - 48), Math.abs(y - 47)) === 2 && x > 46) p.put('fire', [x, y]);
}

// Tight on purpose: a hall two squares wide, with small cells along one side of
// it. The steps come down in the wardroom, where the jailers sit.
const jail = plan(31, 19, 67, 'floor', 'rock');
{
  const p = jail;
  p.house(1, 3, 9, 10, 'dungeon', 'floor').house(11, 1, 28, 10, 'dungeon', 'planks').box(2, 11, 28, 12, 'floor');
  for (let n = 0; n < 7; n++) {
    const x = 1 + n * 4;
    p.house(x, 13, x + 4, 17, 'dungeon', 'floor').doors('dungeon', [x + 2, 13]).put('cot', [x + 1, 16]);
  }
  p.doors('dungeon', [5, 10], [13, 10]).sow('bones', 0.07, 'floor').sow('stain', 0.04, 'floor');
  p.put('table', [6, 7]).put('barrel', [8, 4], [8, 5]).put('campfire', [8, 8]).put('clear', [3, 15], [5, 9], [5, 11]).put('rug', [3, 14], [4, 14], [3, 15], [4, 15]);
  // The library. The trolls keep their ale in it.
  for (const y of [4, 7]) for (let x = 16; x < 27; x++) p.put('shelf', [x, y]);
  p.put('cask', [12, 2], [13, 2]).put('table', [13, 5]).edge('rock');
}

// ---- west: the caverns of lightning, and the Yasnaki ----

const lightning = plan(70, 54, 68, 'cave', 'rock');
{
  const p = lightning;
  p.caves([2, 2, 67, 24], 'cave', 0.38).caves([2, 29, 67, 51], 'cave', 0.38).blob(24, 13, 4, 2.6, 'lake').blob(40, 41, 5, 3, 'lake');
  p.road([[8, 8], [30, 8], [54, 14], [54, 38]], 3, 'cave').road([[54, 38], [28, 36], [12, 42]], 2, 'cave').road([[54, 38], [62, 46]], 3, 'cave').box(5, 5, 11, 11, 'cave').box(59, 43, 65, 49, 'cave');
  p.sow('rubble', 0.05, 'cave').sow('bones', 0.05, 'cave').put('campfire', [32, 10], [14, 40]).edge('rock');
}

// No two rooms alike, and each a step or two from the next, with more than one
// way round. Whoever flees from one room is soon in another.
const complex = plan(48, 36, 69, 'floor', 'greyrock');
{
  const p = complex, dig = (...boxes) => { for (const b of boxes) p.box(...b, 'burnt'); }, rock = (...at) => p.put('greyrock', ...at);
  dig([37, 2, 45, 7], [41, 8, 45, 10]); // the steps from the court
  dig([35, 5, 36, 6], [25, 2, 34, 8], [28, 9, 34, 11]); // where they eat
  dig([43, 11, 44, 11], [38, 12, 45, 16]); // where the armour hangs
  dig([30, 12, 31, 13], [37, 14, 37, 15], [24, 14, 36, 21]); // where they train
  dig([41, 17, 42, 18], [37, 19, 38, 20], [39, 19, 45, 28]); // where they swear in
  dig([33, 22, 34, 23], [38, 26, 38, 27], [30, 24, 37, 32], [26, 27, 29, 31]); // the way down
  dig([24, 22, 24, 22], [25, 28, 25, 29], [17, 23, 24, 29]); // where they read
  dig([19, 30, 20, 30], [24, 32, 25, 32], [26, 32, 27, 32], [17, 31, 23, 33]); // where they ask questions
  dig([20, 20, 21, 22], [23, 17, 23, 18], [20, 12, 21, 13], [19, 14, 22, 19]); // where they sharpen
  dig([23, 4, 24, 5], [14, 3, 22, 6], [18, 7, 22, 11]); // the bent gallery
  dig([12, 4, 13, 5], [3, 2, 11, 8], [3, 9, 7, 10], [5, 11, 6, 12], [14, 11, 17, 12]); // the steps from the caverns
  // Corners fallen in, and pillars of rock where nobody would have put them.
  rock([37, 2], [38, 2], [37, 3], [45, 10], [25, 2], [25, 8], [26, 8], [34, 11], [38, 16], [39, 16], [24, 14], [25, 14], [24, 15], [36, 21], [35, 21], [45, 19], [44, 19], [45, 28], [30, 32], [31, 32], [37, 24], [26, 27], [17, 23], [18, 23], [17, 29], [23, 33], [22, 19], [14, 6], [22, 3], [11, 8], [10, 8], [3, 2],
    [30, 6], [31, 6], [27, 18], [28, 18], [28, 19], [41, 24], [33, 27], [18, 5]);
  p.put('ring', [32, 16], [33, 16], [32, 17], [33, 17], [26, 20]).put('table', [28, 4], [33, 9], [21, 26]).put('barrel', [33, 2], [34, 2], [34, 3]).put('stores', [41, 12], [42, 12], [40, 12]).put('pillar', [43, 14], [41, 21], [44, 25], [35, 26], [16, 4], [20, 9], [7, 4]);
  p.put('skullaltar', [42, 20]).put('fire', [40, 19], [43, 19], [22, 33], [36, 32]).put('shelf', [19, 24], [20, 24], [21, 24], [18, 26], [18, 27], [23, 28]).put('anvil', [20, 15]).put('cot', [17, 32]).put('bones', [18, 33], [20, 32], [21, 31]);
  // Shelob's webs, and her master's door behind them.
  p.blob(9, 17, 5.6, 4.4, 'moss', 0.1).box(5, 12, 6, 14, 'moss').box(13, 13, 15, 16, 'moss').box(9, 20, 10, 23, 'moss').sow('web', 0.3, 'moss').sow('bones', 0.1, 'moss').put('clear', [9, 23]);
  p.house(2, 24, 15, 34, 'skull', 'dirty', { doors: [[9, 24]] }).put('carpet', [9, 25], [9, 26], [9, 27]).put('pillar', [5, 27], [13, 28], [6, 32]).put('fire', [4, 25], [14, 33]).put('table', [11, 32]).put('rug', [8, 29], [9, 29], [10, 29]);
  p.sow('stain', 0.04, 'burnt').edge('greyrock');
}

// ---- those who gave up their bodies ----

const undead = plan(78, 56, 70, 'slate', 'rock');
{
  const p = undead;
  const r = [[3, 4, 15, 12], [26, 3, 50, 11], [60, 4, 73, 14], [3, 22, 13, 34], [64, 22, 74, 34], [4, 43, 18, 52], [28, 45, 48, 52], [60, 42, 74, 52]];
  p.blob(38, 28, 19, 13, 'slate', 0.08);
  rooms(p, r, [[0, 1], [1, 2], [0, 3], [2, 4], [3, 5], [5, 6], [6, 7], [4, 7]], 'slate');
  p.road([[38, 9], [38, 28], [38, 47]], 3, 'slate').road([[8, 28], [70, 28]], 2, 'slate').blob(38, 28, 11, 7, 'blood', 0.05).blob(38, 28, 7.5, 4.5, 'pool', 0.05);
  p.sow('bones', 0.06, 'slate').sow('skulls', 0.05, 'slate').put('opencoffin', [5, 45], [9, 45], [13, 45], [66, 6], [70, 6]).put('pillar', [30, 5], [46, 5], [24, 20], [52, 20], [24, 36], [52, 36]).put('fire', [27, 4], [49, 4]).edge('rock');
}

const crypt = plan(88, 48, 71, 'floor', 'rock');
{
  const p = crypt;
  const r = [[3, 4, 15, 14], [20, 3, 32, 14], [3, 20, 15, 30], [20, 20, 32, 31], [8, 36, 28, 44]];
  rooms(p, r, [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 4]], 'dirty');
  p.put('coffin', [5, 6], [9, 6], [22, 5], [26, 5], [30, 5], [5, 22], [22, 22], [30, 22], [12, 38], [18, 38], [24, 38]).put('opencoffin', [13, 6], [13, 22], [26, 22]);
  // The corridor, with the cells of the high council open on both sides.
  p.box(33, 25, 62, 27, 'floor');
  for (const x of [38, 46, 54]) p.house(x, 17, x + 6, 24, 'dungeon', 'floor', { gaps: [[x + 3, 24]] }).house(x, 28, x + 6, 35, 'dungeon', 'floor', { gaps: [[x + 3, 28]] }).put('cot', [x + 1, 19], [x + 1, 33]);
  // The Overlord's hall. The pillars stop his ice.
  p.box(63, 12, 84, 40, 'skulls').put('bonethrone', [80, 26]).put('pillar', [68, 18], [76, 18], [68, 34], [76, 34], [72, 22], [72, 30]).put('fire', [83, 13], [83, 39], [64, 13], [64, 39]);
  p.sow('bones', 0.05, 'floor').sow('stain', 0.03, 'dirty').edge('rock');
}

export default {
  id: 'underkingdom', name: 'The UnderKingdom', rose: 'Compass Rose (Underkingdom)', home: ['ukplains', 32, 14], giver: 'chamberlain', call: 'the king’s chamberlain',
  find: 'The king’s chamberlain, by the portal in Kobold City, has work for you.',
  offer: 'His Majesty wanted to give you these one at a time, for the suspense. I said you’d rather have them all, so here they are, and please don’t tell him I read them.',
  over: 'His Majesty has declared a holiday, and he has never done that before, so nobody knows how it goes. There’s a ring behind the Overlord’s throne. It leads to a glacier, and it’s colder than any of us care to look into.',
  levels: {
    ukplains: {
      name: 'Kobold City and the wyvern plains', plan: plains, safe: [[13, 5, 52, 35]],
      portals: [{ id: 'koboldcity', name: 'Kobold City', at: [32, 10], town: true }],
      npcs: [
        { id: 'chamberlain', name: 'The king’s chamberlain', sprite: 190, at: [35, 13], front: [35, 14], role: 'bounties' },
        { id: 'ukjeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [29, 10], front: [30, 10], role: 'jeweler' },
        { id: 'ukwizard', name: 'The city’s wizard', sprite: 190, at: [17, 9], front: [18, 9], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'], says: 'We built this whole world out of magic. I can spare you an hour of it.', refuse: 'You’ve no more magic in you than a turnip. Mind the shelf on your way out.' },
        { id: 'ukgym', name: 'The gym master', sprite: 188, at: [17, 17], front: [18, 17], role: 'train', skills: ['hand', 'sword', 'dagger', 'mace', 'staff', 'bow'], says: 'You’re tall. That’s a weakness. I’ll show you why.' },
        { id: 'ukhunter', name: 'Barnaby Pike', sprite: 2006, at: [34, 28], front: [34, 27], role: 'train', skills: ['bow'], only: ['hunter'],
          says: 'Mind your head, they built this place for kobolds. Wyverns, now. Aim where the neck is going, not where it’s been.', refuse: 'I teach hunters. It’s nice to see somebody my own height, though.' },
        { id: 'uklockers', name: 'Your locker', sprite: 190, at: [15, 24], front: [17, 24], role: 'locker' },
        { id: 'uktanner', name: 'The tanner', sprite: 188, at: [15, 31], front: [18, 31], role: 'shop', stock: 'hides', deep: 25 },
        { id: 'chap', name: 'Chap', sprite: 190, at: [48, 9], front: [47, 9], role: 'rest', words: 'Chap’s Bar and Grill. The bar is that. The grill is out of order, on account of wyverns. Beds are short, so bend your knees.' },
        { id: 'ukthief', name: 'The guildmaster', sprite: 209, at: [47, 15], front: [46, 15], role: 'train', skills: ['magic', 'dagger', 'bow'], only: ['thief'], says: 'Nobody looks down. Remember that, and you’ll never be caught.', refuse: 'This is a broom cupboard. We’re all brooms.' },
        { id: 'ukpawn', name: 'The pawnbroker', sprite: 188, at: [49, 25], front: [46, 25], role: 'shop', stock: 'jewels', deep: 26 },
        { id: 'uksmith', name: 'The smith', sprite: 1, at: [49, 33], front: [46, 33], role: 'shop', stock: 'armoury', deep: 25 },
        { id: 'ukbows', name: 'The bowyer and weaver', sprite: 188, at: [31, 33], front: [31, 31], role: 'shop', stock: 'bows', deep: 25 },
        { id: 'ukbalm', name: 'The vendor by the pool', sprite: 188, at: [38, 20], front: [38, 22], role: 'shop', stock: 'potions' },
        { id: 'elvis', name: 'Elvis', sprite: 190, at: [26, 21], front: [25, 21], role: 'favour',
          trade: { needs: ['bowl'], gives: { base: 'ring', name: 'Immortal sapphire ring', mods: { ac: 12, death: 20, hp: 70, str: 4, dex: 4, int: 4, wis: 4 } }, label: 'Give the bowl', done: 'The immortal sapphire ring is yours.',
            lacking: 'The Overlord took my bowl. Peanut butter and bananas, friend, and I hadn’t had but the one bite. You bring it on home, and the Immortal sapphire ring is yours.',
            words: 'Well, bless my soul. Is it still warm? It’s still warm. Here, you take this ring. I never did play guitar with it on.' } },
        { id: 'uksage', name: 'The old kobold', sprite: 190, at: [29, 14], front: [30, 14], role: 'advice', tips: [
          'The stair by the pool goes to the lower city. From there it’s east to the jungles and the Troll King, and west to the caverns of lightning and the Yasnaki.',
          'Wyverns come in colours. The red ones laugh at fire, the white ones at ice, the blue ones at lightning. The green ones are just angry.',
          'Three holes in the north-east of the plains drop you a long way down. Bring feather fall, or a cushion.',
          'Rover is a drake, and he’s quick. Nothing bites him but what glows, or is +3 or better.',
          'Googog has the key to the princess’s cell. He’s at the bottom of the second jungle, in the far south-east, and he wants 20,000 for it. He’s a kobold’s friend, but he’s a thief first.',
          'The Troll King runs at you and knocks you flat. When he raises the sword, step back two paces.',
          'They say the Troll King hid a sword in a ring of fire, off his throne room. It answers only to someone who wears his hummingbird amulet.',
          'You can’t see Carfel until he’s next to you. Stand with a pillar at your back and let him come.',
          'In the last corridor the floor is mined. The mines glow a little, violet. If you tread on one, keep walking, and fast.',
          'The Overlord’s ice flies straight. A pillar stops it. When he calls his council, see to them before you see to him.',
          'Our smith sells kobold steel to nobody but those who come here. The best of it, though, is on the ones who stole it.',
        ] },
        { id: 'venomthief', name: 'The thief of the plains', sprite: 114, at: [91, 55], front: [90, 55], role: 'train', skills: ['magic', 'dagger'], only: ['thief'], says: 'I left the city because it was crowded. Sit. We’ll talk about venom.', refuse: 'I came out here so that nobody would talk to me. Look how that’s going.' },
      ],
      critters: [[190, 26, 16, 5], [188, 36, 26, 5], [1, 40, 14, 4], [7, 33, 22, 1]],
      falls: [{ at: [87, 5], to: ['ukgoogog', 13, 12], floors: 2 }, { at: [87, 9], to: ['ukjungle', 32, 21], floors: 1 }, { at: [87, 13], to: ['ukcourt', 11, 17], floors: 3 }],
      spawns: [
        { box: [54, 2, 96, 58], packs: 20, kinds: [['greenwyvern', 3, 1, 3], ['redwyvern', 2, 1, 2], ['whitewyvern', 2, 1, 2], ['bluewyvern', 1, 1, 2]] },
        { box: [2, 38, 53, 58], packs: 12, kinds: [['greenwyvern', 3, 1, 3], ['redwyvern', 1, 1, 2], ['whitewyvern', 1, 1, 2]] },
        { box: [58, 12, 90, 36], packs: 6, water: true, kinds: [['lurker', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'rover', at: [76, 46] }],
    },
    ukcity: {
      name: 'The lower city', plan: warren, safe: [[2, 2, 41, 45]],
      npcs: [
        { id: 'kookoo', name: 'King Kookoo', sprite: 191, at: [32, 5], front: [32, 7], role: 'advice', tips: ['You’re the tall one. My chamberlain tells me everything, usually twice.', 'My daughter is in that troll’s jail. He wants a ransom. I sent him a rude letter, and now I lie awake.', 'My people were here before yours could make fire. We don’t hold it against you. Much.', 'Seven days we fought your people on the plain of Myvanyn. On the eighth morning we were gone. This is where we went.'] },
        { id: 'ukpriest', name: 'The priestess', sprite: 188, at: [12, 7], front: [12, 8], role: 'heal' },
        { id: 'ukthaum', name: 'The keeper of the temple', sprite: 190, at: [9, 7], front: [9, 8], role: 'train', skills: ['magic'], only: ['thaum'], says: 'We pray quietly here. It carries further.', refuse: 'The temple teaches only those who pray for a living.' },
        { id: 'ukstores', name: 'The storekeeper', sprite: 1, at: [4, 26], front: [6, 26], role: 'shop', stock: 'weapons', deep: 25 },
      ],
      critters: [[190, 31, 25, 5], [188, 12, 25, 5], [188, 32, 40, 4], [1, 12, 39, 4]],
      spawns: [{ box: [44, 3, 65, 45], packs: 10, kinds: [['sentryorc', 2, 1, 2], ['sentrygoblin', 2, 2, 3], ['sentryarcher', 2, 1, 3]] }],
    },
    ukjungle: {
      name: 'The goblin jungle', tint: 'rgba(20, 60, 30, .16)', plan: goblins,
      portals: [{ id: 'ukjungle', name: 'The goblin jungle', at: [33, 24], hidden: true }],
      falls: [{ at: [38, 23], to: ['ukcourt', 10, 18], floors: 2 }, { at: [38, 27], to: ['ukcourt', 12, 18], floors: 2 }, { at: [34, 27], to: ['ukcourt', 11, 19], floors: 2 }],
      spawns: [{ packs: 21, kinds: [['goblinwizard', 2, 2, 3], ['junglearcher', 2, 1, 3], ['jungletroll', 2, 1, 2], ['junglebull', 2, 1, 1], ['goblinfist', 3, 1, 1]] }, { packs: 3, together: true, kinds: COMPANY }],
    },
    ukgoogog: {
      name: 'Googog’s jungle', tint: 'rgba(20, 60, 30, .22)', plan: googogs, safe: [[48, 36, 58, 44]],
      npcs: [
        { id: 'googog', name: 'Googog', sprite: 209, at: [53, 39], front: [52, 39], role: 'favour',
          trade: { gold: 20000, gives: { base: 'cellkey' }, label: 'Buy the key', done: 'The key is in your bag. The princess’s cell is in the south-west corner of the jail.',
            words: 'Psst. I took this off the Troll King’s own belt. It opens the cell with the princess in it. I’d go myself, but I’ve a bad knee, and I’m a coward. Twenty thousand, and that’s with the discount.' } },
      ],
      spawns: [{ packs: 22, kinds: [['goblinwizard', 2, 2, 3], ['junglearcher', 1, 2, 3], ['jungletroll', 2, 1, 2], ['junglebull', 2, 1, 2], ['goblinfist', 3, 1, 2]] }, { packs: 2, together: true, kinds: COMPANY }],
    },
    ukcourt: {
      name: 'The Troll King’s courtyard', tint: 'rgba(70, 30, 10, .14)', plan: court,
      // The engines throw at whoever is in the north yard or the drill yard, for as long as anyone serves them.
      weather: 'engines', crew: 'stonecrew', range: [[18, 13, 40, 20], [18, 22, 29, 35]],
      portals: [{ id: 'ukcourt', name: 'The Troll King’s courtyard', at: [46, 29], hidden: true }],
      npcs: [
        { id: 'kingscook', name: 'Mother Crumb, the king’s cook', sprite: 1052, at: [35, 25], front: [35, 26], role: 'favour',
          trade: { needs: ['stockskey'], once: true, gives: { base: 'drakepotion', qty: 1 }, label: 'Unlock the stocks', done: 'The cook had a drake potion in her apron.', after: 'I’m only sitting here until my knees remember how. Go on. Mind the step, and don’t eat the stew.',
            lacking: 'Six days in the stocks, for an onion. He said he’d asked for no onion. The drill sergeant has the key, in the yard behind this wall. You can go round by the north, but the engines throw stones there until somebody sees to the crew. Or by the south, through my kitchen. I daren’t think what they’ve done to my kitchen.',
            words: 'Is that the key? Oh, bless you. Here, this was for the king’s birthday. He can have an onion.' } },
        { id: 'stonecutter', name: 'Pell, a stonecutter', sprite: 190, at: [13, 38], front: [13, 39], role: 'advice', tips: ['It’s the king. He wanted it bigger than he is, so I made the pond smaller.', 'I’ve done the nose four times. He says it’s not his nose. It’s his nose.', 'The sergeant can’t steer once he runs. Stand in front of a wall, and don’t be there when he comes.', 'The engines stop when nobody’s left to load them. After that it’s quite a pleasant yard.', 'The stair in the kitchen goes down to the Yasnaki. The troops think it’s the cellar. We lose a few that way.'] },
      ],
      spawns: [
        { box: [31, 28, 40, 35], packs: 2, kinds: [['trollfighter', 2, 1, 1], ['sentryarcher', 1, 2, 3]] },
        { box: [20, 13, 27, 18], packs: 3, kinds: [['stonecrew', 1, 1, 1]] },
        { box: [29, 13, 40, 20], packs: 3, kinds: [['sentryarcher', 1, 2, 3], ['trollfighter', 1, 1, 1], ['sentryorc', 1, 2, 3]] },
        { box: [18, 37, 40, 43], packs: 5, kinds: [['quickhob', 2, 1, 2], ['hammertroll', 2, 1, 2], ['lightninghob', 2, 1, 3]] },
        { box: [6, 30, 16, 43], packs: 1, together: true, kinds: COMPANY },
      ],
      bosses: [{ kind: 'drillsergeant', at: [23, 28], guards: ['trollmonk', 2] }],
    },
    ukpalace: {
      name: 'The Troll King’s palace', plan: palace,
      npcs: [
        { id: 'swordghost', name: 'The voice in the fire', sprite: 14, at: [48, 47], front: [47, 47], role: 'favour',
          trade: { needs: ['hummingbirdamulet'], keeps: ['hummingbirdamulet'], once: true, gives: { base: 'hummingbird', plus: 5 }, label: 'Take the sword', done: 'Hummingbird is yours.', after: 'It’s gone, and so is the wind that kept it. I can rest now.',
            lacking: 'Vulcan made this sword, and thieves brought it here. It stays in the fire until someone comes with the hummingbird amulet. The Troll King wears it.',
            words: 'You have the amulet. Then the whirlwinds won’t touch you. Take it, quickly. It weighs nothing at all.' } },
      ],
      spawns: [
        { box: [4, 4, 53, 13], packs: 3, kinds: [['eliteguard', 1, 1, 1]] },
        { box: [4, 15, 53, 37], packs: 3, kinds: [['eliteguard', 3, 1, 2], ['lightninghob', 1, 1, 2]] },
        { box: [4, 15, 53, 37], packs: 6, together: true, kinds: COMPANY },
        { box: [4, 39, 38, 44], packs: 1, together: true, kinds: COMPANY },
      ],
      bosses: [{ kind: 'trollking', at: [28, 49], guards: ['eliteguard', 1] }],
    },
    ukjail: {
      name: 'The jail and the library', dark: true, plan: jail, slot: [64, 44],
      npcs: [
        { id: 'princess', name: 'The kobold princess', sprite: 189, at: [2, 15], front: [3, 15], role: 'captive', key: 'cellkey', label: 'Open the cell',
          locked: 'Did my father send you? The door is good troll iron, and I’ve tried my teeth on it. A goblin called Googog stole the key. He’s in the second jungle, below the first.',
          words: 'You have the key! I’ve counted every stone in here, and there are four hundred and twelve. I know the way home. It’s the lock I was stuck on.', thanks: 'She was past the guards before you had put the key away.' },
        { id: 'ukbooks', name: 'A prisoner with a book', sprite: 192, at: [12, 15], front: [11, 15], role: 'advice', tips: ['They gave me a book to keep me quiet. It has ale on it. Most of the library has ale on it.', 'It says here that the trolls were in this land first. They were never clever. The Yasnaki put a crown on the strongest and told him he ruled the universe.', 'The Yasnaki wanted to live for ever. Some of them became ghouls, some became mummies by mistake, and one became the Overlord.', 'I’m not locked in. I just want to finish the chapter.'] },
      ],
      spawns: [
        { box: [2, 11, 28, 12], packs: 3, kinds: [['jailer', 1, 1, 1]] },
        { box: [14, 14, 28, 16], packs: 2, kinds: [['jailer', 1, 1, 1]] },
        { box: [12, 2, 27, 9], packs: 3, together: true, kinds: [['trollwizard', 1, 1, 1], ['trollthaum', 1, 0, 1]] },
      ],
    },
    uklightning: {
      name: 'The caverns of lightning', dark: true, plan: lightning,
      spawns: [
        { box: [2, 2, 67, 25], packs: 11, kinds: [['lightninghob', 3, 1, 3], ['lightningtroll', 2, 1, 2], ['hammertroll', 1, 1, 2]] },
        { box: [2, 2, 67, 25], packs: 2, together: true, kinds: COMPANY },
        { box: [2, 27, 67, 51], packs: 11, kinds: [['quickhob', 3, 1, 3], ['hammertroll', 2, 1, 2], ['lightninghob', 1, 1, 2]] },
        { box: [2, 27, 67, 51], packs: 2, together: true, kinds: COMPANY },
      ],
    },
    ukyasnaki: {
      name: 'The Yasnaki complex', dark: true, plan: complex, slot: [78, 56], redrawn: true,
      spawns: [
        { box: [14, 2, 46, 34], packs: 18, kinds: [['darkknight', 4, 1, 2], ['deepwizard', 2, 1, 2], ['deepassassin', 2, 1, 1]] },
        { box: [3, 2, 11, 10], packs: 1, kinds: [['darkknight', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'shelob', at: [9, 17] }, { kind: 'carfel', at: [9, 30] }],
    },
    ukundead: {
      name: 'The pool of blood', dark: true, tint: 'rgba(90, 0, 10, .14)', plan: undead,
      portals: [{ id: 'ukundead', name: 'The pool of blood', at: [12, 8], hidden: true }],
      spawns: [{ packs: 23, kinds: [['deepghoul', 3, 1, 2], ['deepskeleton', 3, 1, 3], ['deepbanshee', 2, 1, 2]] }],
      bosses: [{ kind: 'swordmaster', at: [38, 17], guards: ['deepskeleton', 1] }, { kind: 'kinglurker', at: [38, 28] }],
    },
    ukcrypt: {
      name: 'The Overlord’s lair', dark: true, gloom: true, plan: crypt,
      portals: [{ id: 'uklair', name: 'The Overlord’s ring', at: [82, 26], hidden: true, to: 'rifttown' }],
      mines: [[36, 26], [40, 25], [43, 27], [46, 26], [49, 25], [51, 27], [54, 26], [57, 25], [59, 27], [61, 26]],
      spawns: [
        { box: [3, 3, 32, 44], packs: 17, kinds: [['councilmummy', 2, 1, 1], ['deeparcher', 1, 1, 3]] },
        { box: [38, 17, 61, 23], packs: 2, kinds: [['deepbanshee', 1, 1, 1]] }, { box: [38, 29, 61, 35], packs: 2, kinds: [['councilmummy', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'overlord', at: [77, 26] }],
    },
  },
  links: [
    { from: ['ukplains', 32, 25], to: ['ukcity', 31, 27] },
    { from: ['ukcity', 58, 38], to: ['ukjungle', 8, 8] },
    { from: ['ukcity', 8, 40], to: ['uklightning', 8, 8] },
    { from: ['ukjungle', 40, 28], to: ['ukgoogog', 12, 10], by: 'rope' },
    { from: ['ukjungle', 64, 44], to: ['ukcourt', 47, 31] },
    { from: ['ukpalace', 28, 6], to: ['ukcourt', 14, 28] },
    { from: ['ukpalace', 8, 28], to: ['ukjail', 3, 5] },
    { from: ['ukcourt', 39, 41], to: ['ukyasnaki', 43, 4] },
    { from: ['uklightning', 62, 46], to: ['ukyasnaki', 5, 4] },
    { from: ['ukyasnaki', 35, 30], to: ['ukundead', 7, 7] },
    { from: ['ukundead', 68, 47], to: ['ukcrypt', 7, 10] },
  ],
  quests: [
    { kind: 'wyvern', count: 6, level: 25, title: 'Over the wall', where: 'The plains outside the city gate', at: ['ukplains', 60, 34],
      ask: 'You came, and in one piece! His Majesty sends his thanks and a list. First, the wyverns. The Yasnaki breed them, and they’ve learned to look over the wall at the children. Six, please. The gate is in the east.', done: 'The children are out in the plaza again. It’s dreadfully loud. Thank you.' },
    { kind: 'lightninghob', count: 5, level: 26, title: 'The caverns of lightning', where: 'West and down from the lower city', at: ['ukcity', 8, 40], lair: ['uklightning', 30, 12],
      ask: 'Under the west side of the city, somebody taught hobgoblins to throw lightning. They fell asleep in the lesson about when not to. Take the stair by the pool, go through the lower city to its south-west corner, and down. Five of the ones who throw.', done: 'My hair has lain flat all morning. You’ve done it.' },
    { kind: 'rover', count: 1, level: 27, title: 'Rover', where: 'The plains south of the lake', at: ['ukplains', 76, 46],
      ask: 'The Yasnaki tried to call a dragon. They got Rover. He’s a drake, he’s faster than your horse, if you have a horse, and he thinks the whole plain is his. You’ll need something that glows.', done: 'We should never have given him a name. It makes it harder.' },
    { kind: 'goblinfist', count: 3, level: 27, title: 'Goblins with a method', where: 'The goblin jungle, through the east caverns under the lower city', at: ['ukcity', 58, 38], lair: ['ukjungle', 36, 24],
      ask: 'The Troll King drills his army in a jungle, east and down from the lower city. Most of them only shoot. But there are goblins there who fight with bare hands, one at a time, and nobody I sent has come back to tell me how. Three.', done: 'So it can be done. I’ll tell the guard. They’ll pretend they knew.' },
    { kind: 'princess', count: 1, level: 28, title: 'The king’s daughter', where: 'The south-west cell of the jail, below the palace. Googog, at the bottom of the second jungle, has the key', at: ['ukpalace', 8, 28], lair: ['ukjail', 3, 15], item: { base: 'kookoopotion', qty: 1 },
      ask: 'Now the thing we really called you for. The Troll King has the princess, in a cell under his palace. A goblin named Googog stole the key. A rope leads down from the first jungle to his. He’ll ask 20,000 for it, and I’m told he doesn’t haggle. The palace is past the jungle, across the courtyard, and the jail stair is in its west wing.', done: 'She walked in an hour ago, told the king to stand up straight, and went to bed. He’s been crying ever since. He made this potion himself. There’s only the one.' },
    { kind: 'trollking', count: 1, level: 29, title: 'Ruler of the universe', where: 'The south end of the palace', at: ['ukcourt', 14, 28], lair: ['ukpalace', 28, 49],
      ask: 'He calls himself King of the Trolls and Ruler of the Universe. The Yasnaki thought of the title. He sits at the south end of his palace, and he’s neither slow nor kind. End it, please, and we can open the east gate again.', done: 'His Majesty asks whether the universe is vacant. I believe he was joking. One can never be sure.' },
    { kind: 'darkknight', count: 6, prey: 'Yasnaki', level: 29, title: 'The brotherhood again', where: 'The Yasnaki complex, below the caverns of lightning', at: ['uklightning', 62, 46], lair: ['ukyasnaki', 30, 17],
      ask: 'Trolls we understand. The Yasnaki are another matter. The stair in the south-east corner of the lightning caverns leads to their barracks. Dark knights, wizards, and some you won’t see at all. Six of any of them.', done: 'In our books it says we threw them out once. We should have locked the door after.' },
    { kind: 'carfel', count: 1, level: 30, title: 'The master assassin', where: 'Behind Shelob, on the west side of the complex', at: ['uklightning', 62, 46], lair: ['ukyasnaki', 9, 30],
      ask: 'The captain of the Yasnaki is Carfel, and you won’t see him coming, because nobody has. He keeps a spider named Shelob in front of his door, on the west side of the complex. She’s the friendly one.', done: 'I looked behind every curtain this morning, from habit. Now I can stop.' },
    { kind: 'swordmaster', count: 1, level: 30, title: 'The Swordmaster', where: 'North of the pool of blood', at: ['ukyasnaki', 35, 30], lair: ['ukundead', 38, 17],
      ask: 'Below the Yasnaki complex are the ones who gave up their bodies. The Swordmaster keeps them in line, by a pool I’d rather not describe. His blade is so thin that you see the cut before the sword. Don’t go wading. Something else lives in there.', done: 'Then the dead have nobody to salute. Good.' },
    { kind: 'councilmummy', count: 4, prey: 'mummies of the council', level: 31, title: 'The high council', where: 'The crypt below the pool of blood', at: ['ukundead', 68, 47], lair: ['ukcrypt', 18, 40],
      ask: 'The council of the brotherhood got the words wrong, and became mummies. They guard the way to the Overlord. Their touch takes the strength out of you, so don’t let them hold on. Four.', done: 'And you’re no older than when you left. I checked your ears. It shows there first.' },
    { kind: 'overlord', count: 1, level: 31, title: 'The Overlord', where: 'At the end of the dark corridor', at: ['ukundead', 68, 47], lair: ['ukcrypt', 77, 26], item: { base: 'drakepotion', qty: 2 },
      ask: 'And then there’s the Overlord. There’s a corridor east of the crypt that no lamp will light, and the floor of it is mined. At the end he sits. He’s hardly there at all any more, and that’s what makes him hard to hit. Come back. That’s from me, not the king.', done: 'I ran all the way down to tell him, and all the way up to tell you what he said, and I’ve forgotten it. It was very moving.' },
  ],
};
