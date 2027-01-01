// Leng: a town on the desert's edge, a great rift, and above it all the dark
// city, the cliffs of the griffins and the mountain wilderness.
//
// From players' descriptions: the places and how they lie to each other, who
// lives where, the lairs and what most of their owners carry. New: every map,
// the bounties, the teleporter in the town, and the Autocrat's seat in the dungeons.

import { plan } from './draw.js';

// ---- the plains and the town ----

const plains = plan(84, 56, 11, 'sand');
{
  const p = plains;
  p.blob(8, 48, 7, 5, 'dirt').blob(64, 20, 9, 6, 'dirt').blob(70, 47, 9, 5, 'grass').blob(34, 9, 10, 4, 'dirt').blob(60, 46, 6, 4, 'dirt');
  p.sow('creosote', 0.035, 'sand').sow('stones', 0.05, 'dirt').sow('yellowrock', 0.012, 'sand').sow('bones', 0.004, 'sand');
  // The rift, and the bridge that the troll keeps.
  p.road([[50, 0], [48, 14], [51, 25], [49, 40], [52, 55]], 5, 'air', 0.12);
  p.box(42, 24, 56, 26, 'sand').box(46, 24, 54, 26, 'hbridge');
  // The town wall and its streets.
  p.house(16, 14, 42, 36, 'town', 'sand', { gaps: [[42, 24], [42, 25], [42, 26], [16, 24], [16, 25], [29, 36], [28, 36]] });
  p.box(17, 24, 41, 25, 'cobble').box(28, 15, 29, 35, 'cobble').box(27, 23, 31, 27, 'cobble').box(42, 24, 45, 26, 'path').box(12, 24, 16, 25, 'path').box(28, 36, 29, 40, 'path');
  p.put('stone', [27, 23], [31, 23], [27, 27], [31, 27]);
  // Smithy, Derf's hut, the gym with a garden on its roof, the pawnshop.
  p.house(18, 16, 22, 22, 'town', 'town', { doors: [[20, 22]] }).box(19, 19, 21, 19, 'counter').put('anvil', [19, 17]);
  p.house(24, 16, 27, 22, 'town', 'planks', { doors: [[25, 22]] }).put('rug', [25, 19], [26, 19]);
  p.house(31, 16, 36, 22, 'town', 'planks', { doors: [[33, 22]] }).put('ring', [33, 20]);
  p.house(38, 16, 41, 22, 'town', 'town', { doors: [[39, 22]] }).box(39, 19, 40, 19, 'counter');
  // The queen's throne room, the apothecary, the inn.
  p.house(18, 28, 24, 34, 'temple', 'marble', { doors: [[21, 34]] }).put('carpet', [21, 31], [21, 32], [21, 33]).put('throne', [21, 30]).put('pillar', [19, 32], [23, 32]);
  p.house(31, 28, 35, 34, 'town', 'town', { doors: [[33, 28]] }).box(32, 31, 34, 31, 'counter').put('barrel', [34, 33]);
  p.house(37, 28, 41, 34, 'town', 'town', { doors: [[39, 28]] }).box(38, 31, 40, 31, 'counter').put('cask', [38, 33], [40, 33]);
  p.put('smalltree', [26, 29], [26, 33], [30, 17]).put('fountain', [26, 31]);
  p.sow('yellowflowers', 0.12, 'sand', [17, 15, 41, 35]);
  // West of town: the tanner, and the veil before the stables.
  p.box(5, 27, 12, 35, 'sand').house(6, 28, 11, 33, 'sandstone', 'slabs', { doors: [[11, 31]] });
  p.box(3, 15, 10, 21, 'sand').house(3, 14, 9, 19, 'sandstone', 'slabs', { gaps: [[6, 19]] });
  // South of town: the graveyard behind its wall, the lockers, the cafe.
  p.house(9, 42, 24, 53, 'dungeon', 'dirt', { gaps: [[16, 42], [17, 42]] });
  for (let x = 11; x <= 22; x += 3) for (const y of [44, 46, 50, 52]) p.put(x % 2 ? 'grave' : 'freshgrave', [x, y]);
  p.box(15, 43, 18, 52, 'dirt').put('stone', [15, 46], [19, 46], [15, 50], [19, 50]);
  p.box(26, 39, 33, 46, 'sand').house(27, 41, 31, 46, 'town', 'town', { doors: [[29, 41]] }).box(28, 44, 30, 44, 'counter');
  p.box(35, 41, 43, 48, 'sand').house(36, 42, 42, 47, 'town', 'planks', { doors: [[36, 44]] }).box(38, 45, 41, 45, 'table').put('cask', [41, 43]);
  // East of the rift: the pit in the corner, the oasis, the old portal ruin.
  p.blob(76, 6, 5, 3, 'dirt').blob(68, 46, 4, 3, 'lake').sow('fig', 0.2, 'grass', [58, 40, 80, 54]);
  p.house(70, 28, 80, 38, 'mountain', 'sand', { gaps: [[74, 38], [75, 38]] }).box(74, 39, 75, 41, 'sand').put('stone', [73, 31], [77, 31], [73, 35], [77, 35]);
  p.box(60, 4, 64, 8, 'dirt');
  p.edge('yellowrock');
}

const garden = plan(16, 12, 12, 'grass');
garden.sow('redflowers', 0.18, 'grass').sow('yellowflowers', 0.15, 'grass').box(2, 6, 13, 6, 'path').put('fountain', [8, 3]).put('smalltree', [3, 3], [12, 9]).put('bush', [5, 9], [11, 3])
  .wall('log', [0, 0, 15, 0], [0, 11, 15, 11], [0, 0, 0, 11], [15, 0, 15, 11]);

// ---- the stables, and the ninja behind them ----

const stables = plan(56, 32, 13, 'floor', 'rock');
{
  const p = stables;
  p.house(3, 6, 24, 22, 'log', 'dirt', { doors: [[24, 14]] });
  for (let x = 5; x <= 20; x += 5) { p.wall('log', [x, 7, x, 10], [x, 18, x, 21]); p.put('reeds', [x + 2, 8], [x + 3, 20]); }
  p.sow('stones', 0.05, 'dirt');
  p.house(24, 9, 34, 19, 'dungeon', 'floor', { doors: [[24, 14], [29, 9]] }).put('cot', [26, 11], [26, 17], [32, 17]).put('campfire', [30, 15]);
  p.box(29, 3, 29, 8, 'floor').box(29, 3, 37, 4, 'floor').house(36, 1, 40, 6, 'dungeon', 'floor', { gaps: [[36, 3], [36, 4]] });
  // The ninja's own rooms. Only a heap of bones leads there.
  p.house(38, 11, 54, 30, 'log', 'logs', {}).wall('log', [44, 11, 44, 22], [44, 22, 50, 22]).box(50, 23, 50, 23, 'logs');
  p.put('rug', [47, 14], [48, 14], [49, 14], [50, 14], [47, 15], [48, 15], [49, 15], [50, 15]).put('ring', [41, 27]).put('woodaltar', [52, 13]);
  p.wall('log', [48, 23, 48, 26]);
  p.edge('rock');
}

// ---- under the east side: the temple in hiding, the stairwell, the lake ----

const amber = plan(64, 40, 14, 'cave', 'rock');
{
  const p = amber;
  p.caves([2, 2, 30, 20], 'cave', 0.42);
  p.house(5, 4, 17, 13, 'temple', 'temple', { doors: [[17, 9]] }).put('altar', [8, 6]).put('pillar', [7, 11], [12, 11], [12, 6]).box(18, 8, 21, 10, 'cave');
  p.road([[21, 9], [26, 10], [27, 16]], 2, 'cave');
  // The room of darkness, its door in the east, and the stairwell.
  p.house(24, 15, 32, 21, 'dungeon', 'burnt', { gaps: [[27, 15], [28, 15]], doors: [[32, 18]] }).box(33, 18, 34, 18, 'floor');
  p.house(35, 14, 43, 22, 'dungeon', 'marble', { gaps: [[35, 18], [43, 18], [39, 22]] }).put('pillar', [37, 16], [41, 16], [37, 20], [41, 20]);
  // Lac d'Leng, and the garden outside the dark tower beyond it.
  p.blob(54, 10, 7, 6, 'lake').box(44, 17, 46, 19, 'cave').road([[46, 18], [47, 14], [48, 11]], 3, 'cave').blob(54, 10, 5, 4, 'lake');
  p.road([[46, 18], [55, 19]], 2, 'cave').blob(57, 21, 4, 3, 'grass').sow('redflowers', 0.2, 'grass');
  // Down to the sand serpent.
  p.box(39, 23, 40, 27, 'cave').road([[40, 27], [30, 29], [22, 31]], 2, 'sand', 0.2);
  p.blob(14, 31, 9, 5, 'sand', 0.1).sow('stones', 0.1, 'sand').sow('bones', 0.06, 'sand').sow('stain', 0.03, 'sand');
  p.edge('rock');
}

// ---- the dark city, and the tower in the middle of it ----

const city = plan(70, 48, 15, 'torn');
{
  const p = city;
  p.sow('rubble', 0.04, 'torn');
  // Blocks of ruined houses along a grid of streets.
  for (const [x, y, w, h, door] of [[4, 8, 8, 6, 's'], [15, 8, 9, 6, 's'], [27, 8, 9, 6, 's'], [4, 18, 8, 7, 'e'], [15, 18, 7, 7, 's'], [4, 30, 8, 7, 'n'], [15, 30, 7, 7, 'n'], [4, 40, 18, 5, 'n'], [26, 38, 8, 7, 'n'], [38, 38, 9, 7, 'n'], [51, 34, 7, 10, 'w'], [61, 34, 6, 10, 'w']]) {
    const m = [x + (w >> 1), y + (h >> 1)];
    const hole = { n: [m[0], y], s: [m[0], y + h - 1], e: [x + w - 1, m[1]], w: [x, m[1]] }[door];
    p.house(x, y, x + w - 1, y + h - 1, 'granite', 'burnt', { gaps: [hole, [x + 2, door === 'n' ? y + h - 1 : y]] }).sow('rubble', 0.12, 'burnt', [x, y, x + w - 1, y + h - 1]);
  }
  // The passage along the north side.
  p.wall('granite', [1, 5, 46, 5]).box(1, 1, 46, 4, 'burnt').sow('bones', 0.08, 'burnt', [1, 1, 46, 4]).put('clear', [1, 5], [46, 5]).box(1, 5, 2, 5, 'torn').box(46, 1, 48, 5, 'torn');
  // The base of the tower, inside its ring of passages.
  p.house(27, 18, 45, 34, 'granite', 'slate', { gaps: [[27, 26], [45, 26], [36, 34]] });
  p.house(31, 21, 41, 31, 'dragon', 'dirty', { doors: [[36, 31]] }).put('fire', [33, 23], [39, 23]).put('skullaltar', [36, 23]).put('pillar', [33, 28], [39, 28]);
  // The grand avenue, and the mausoleum at the end of it.
  p.box(52, 14, 63, 32, 'cobble').box(56, 14, 59, 33, 'slab');
  for (let y = 16; y <= 31; y += 3) p.put('pillar', [54, y], [61, y]);
  p.house(50, 2, 66, 13, 'sooty', 'dirty', { gaps: [[57, 13], [58, 13]] }).wall('sooty', [62, 2, 62, 13]).doors('sooty', [62, 7]);
  p.put('coffin', [52, 5], [52, 9], [60, 5], [60, 9]).put('opencoffin', [56, 4]).box(46, 24, 52, 27, 'torn');
  p.edge('greyrock');
}

const tower = plan(48, 36, 16, 'dirty', 'greyrock');
{
  const p = tower;
  const floors = [[1, 1], [25, 1], [1, 19], [25, 19]];
  floors.forEach(([x, y], i) => {
    p.house(x, y, x + 21, y + 15, 'dragon', ['dirty', 'blue', 'rose', 'skulls'][i]);
    p.put('pillar', [x + 5, y + 4], [x + 16, y + 4], [x + 5, y + 11], [x + 16, y + 11]);
  });
  // Lower floors are cut into rooms.
  p.wall('dragon', [8, 2, 8, 6], [8, 10, 8, 15], [15, 2, 15, 6], [15, 10, 15, 15]).wall('dragon', [32, 8, 45, 8]).doors('dragon', [39, 8]).wall('dragon', [9, 26, 9, 33], [16, 20, 16, 29]);
  p.put('fire', [28, 22], [43, 22]).put('bonethrone', [36, 21]).box(36, 22, 36, 30, 'carpet').put('stain', [33, 24], [39, 27]).put('coffin', [31, 21], [41, 21]);
}

// ---- the cliffs: griffins, the thieves, and the dragon ----

const cliffs = plan(74, 46, 17, 'grass');
{
  const p = cliffs;
  p.sow('stones', 0.06, 'grass').sow('smalltree', 0.05, 'grass').sow('bush', 0.03, 'grass').blob(20, 12, 9, 5, 'dirt').blob(40, 34, 12, 5, 'dirt').sow('greyrock', 0.08, 'dirt');
  // Ledges of rock, with the open air beyond them.
  p.blob(4, 4, 9, 5, 'air').blob(37, 1, 8, 3, 'air').road([[14, 22], [24, 20], [31, 24], [30, 30]], 2, 'greyrock', 0.15).road([[44, 10], [47, 18], [56, 20]], 2, 'greyrock', 0.1);
  // The Amber River falls from the east and runs out over the edge.
  p.road([[73, 32], [60, 30], [50, 27], [38, 27], [38, 45]], 3, 'water', 0.15).box(50, 25, 51, 30, 'vbridge').box(50, 23, 51, 24, 'grass').box(50, 31, 51, 33, 'grass').box(36, 38, 41, 39, 'hbridge').box(34, 38, 35, 39, 'dirt').box(42, 38, 43, 39, 'dirt');
  // The thieves' guild in the south-west, behind a wall that is not one.
  p.box(3, 32, 16, 44, 'grass').house(4, 34, 14, 43, 'log', 'planks', { secrets: [[14, 38]] }).wall('log', [9, 34, 9, 38]).put('cask', [5, 35], [6, 35]).put('table', [6, 41]).put('barrel', [12, 42]);
  // The berserkers' camp.
  p.blob(26, 38, 6, 4, 'dirt').put('campfire', [26, 38]).put('cot', [22, 36], [23, 41], [30, 40]);
  // Rookery: nests on the heights in the north.
  p.blob(27, 7, 6, 4, 'dirt').sow('bones', 0.15, 'dirt', [19, 2, 34, 13]);
  // Kosh's cave, up a ledge in the north-east.
  p.box(50, 1, 72, 18, 'greyrock').blob(62, 8, 8, 5, 'cave', 0.12).sow('bones', 0.14, 'cave').sow('stain', 0.03, 'cave').road([[62, 12], [63, 22]], 3, 'cave').box(58, 20, 70, 25, 'dirt');
  p.road([[60, 24], [56, 24], [47, 24]], 2, 'dirt').blob(65, 36, 5, 4, 'forest').box(70, 34, 72, 38, 'grass').road([[52, 33], [62, 36], [71, 36]], 2, 'grass').box(4, 14, 8, 18, 'dirt').road([[8, 16], [12, 16], [18, 13]], 2, 'dirt').road([[8, 17], [10, 26], [18, 30], [20, 38]], 2, 'dirt');
  p.edge('greyrock');
}

// ---- the mountain wilderness ----

const wilds = plan(74, 50, 18, 'forest');
{
  const p = wilds;
  p.sow('pine', 0.17, 'forest').sow('tree', 0.08, 'forest').sow('smallpine', 0.06, 'forest').blob(50, 14, 9, 5, 'grass').blob(30, 36, 10, 6, 'grass').sow('yellowflowers', 0.1, 'grass');
  // The river comes down from its source in the north.
  p.blob(52, 5, 4, 3, 'lake').road([[52, 6], [46, 14], [38, 18], [24, 21], [1, 24]], 3, 'water', 0.18).box(33, 16, 34, 24, 'vbridge').box(33, 13, 34, 15, 'forest').box(33, 25, 34, 28, 'forest');
  // Snow and a small glacier in the west, with the way up to the drake.
  p.blob(10, 8, 11, 7, 'snow').blob(9, 7, 6, 4, 'ice').sow('snowpine', 0.12, 'snow').box(6, 5, 12, 8, 'ice').road([[12, 9], [20, 13], [33, 14]], 2, 'snow');
  // Jimbo's cave, the old knight's hut, and the standing stones with a prison near them.
  p.box(55, 18, 68, 30, 'grass').house(58, 20, 66, 27, 'mountain', 'cave', { gaps: [[58, 24]] }).put('campfire', [64, 22]);
  p.box(24, 40, 36, 48, 'grass').house(27, 41, 34, 47, 'log', 'planks', { doors: [[30, 41]] }).put('table', [28, 45]).put('cot', [33, 45]);
  p.blob(63, 9, 6, 4, 'grass', 0.1).put('stone', [60, 7], [66, 7], [60, 11], [66, 11], [63, 5], [63, 13]);
  p.house(66, 1, 72, 6, 'mountain', 'cave', { doors: [[69, 6]] }).box(67, 7, 71, 9, 'grass').box(65, 9, 70, 9, 'grass');
  // The place where Leng's dungeon opens.
  p.house(50, 38, 60, 46, 'dungeon', 'floor', { gaps: [[50, 42], [55, 38]] }).put('pillar', [52, 40], [58, 40], [52, 44], [58, 44]).box(47, 41, 49, 43, 'forest').road([[47, 42], [38, 32], [34, 28]], 2, 'path', 0.1);
  p.road([[3, 40], [14, 38], [24, 36], [34, 28]], 2, 'path', 0.1).road([[34, 28], [48, 28], [57, 24]], 2, 'path', 0.08).road([[33, 14], [44, 9], [48, 9]], 2, 'path').road([[30, 40], [30, 34]], 2, 'path').box(48, 8, 57, 10, 'vbridge').box(57, 8, 60, 10, 'grass').box(1, 38, 4, 42, 'grass');
  p.edge('greyrock');
}

const drakecave = plan(46, 32, 19, 'cave', 'greyrock');
{
  const p = drakecave;
  p.caves([2, 2, 26, 29], 'cave', 0.4).sow('stalagmite', 0.03, 'cave').blob(36, 15, 7, 8, 'ice', 0.1).road([[24, 15], [32, 15]], 3, 'cave').sow('bones', 0.12, 'ice').put('stain', [35, 13], [38, 18]);
  p.box(3, 23, 7, 27, 'cave').road([[6, 25], [13, 20], [24, 15]], 2, 'cave').edge('greyrock');
}

// ---- the dungeons of Leng ----

const deep = plan(64, 46, 20, 'floor', 'rock');
{
  const p = deep;
  const rooms = [[3, 3, 13, 11], [18, 2, 29, 10], [34, 3, 44, 12], [50, 3, 61, 13], [3, 17, 12, 27], [17, 15, 30, 26], [36, 17, 47, 27], [52, 18, 61, 28], [4, 33, 15, 43], [21, 32, 32, 43], [37, 32, 60, 43]];
  const mid = ([a, b, c, d]) => [(a + c) >> 1, (b + d) >> 1];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [6, 7], [3, 7], [4, 8], [8, 9], [9, 10], [7, 10], [1, 5], [6, 10]]) p.road([mid(rooms[a]), mid(rooms[b])], 2, 'floor');
  for (const [a, b, c, d] of rooms) p.box(a, b, c, d, 'floor');
  p.sow('rubble', 0.02, 'floor').sow('bones', 0.02, 'floor').sow('web', 0.012, 'floor');
  p.put('pillar', [20, 18], [27, 18], [20, 23], [27, 23], [40, 35], [46, 35], [52, 35], [40, 40], [46, 40], [52, 40]).put('skullaltar', [57, 37]).put('fire', [57, 34], [57, 41]).put('coffin', [5, 5], [5, 9], [53, 6], [58, 6]);
  p.box(23, 19, 25, 21, 'pool');
  p.edge('rock');
}

const DEEP = [['lich', 2, 1, 1], ['bonesoldier', 3, 2, 4], ['bonebow', 2, 2, 3], ['lengspectre', 2, 1, 2], ['guildwraith', 2, 1, 2], ['stunbull', 1, 1, 1], ['greatwyrm', 0.7, 1, 1]];
const FEED = [['hyena', 4, 2, 2], ['sandwyrm', 3, 1, 1], ['manticora', 2, 1, 1]];

export default {
  id: 'leng', name: 'Leng', rose: 'Compass Rose (Leng)', home: ['leng', 29, 27], giver: 'queen', call: 'the queen of Leng',
  find: 'The queen of Leng has work for you. Her throne room is in the south-west corner of the town.',
  lord: 'vlad', // the Autocrat comes after him, for whoever wants more
  offer: 'I have written down everything that is wrong with my country. It took an evening. Take the whole list, and do what you can of it, in whatever order you live through.',
  over: 'You have done more for Leng than its Autocrat ever did. There is nothing left to ask.',
  levels: {
    leng: {
      name: 'Leng', plan: plains, weather: 'sand', safe: [[16, 14, 42, 36], [27, 41, 31, 46], [36, 42, 42, 47], [6, 28, 11, 33]],
      portals: [
        { id: 'lengtown', name: 'Leng town', at: [29, 25], town: true },
        { id: 'lenggrave', name: 'The graveyard of Leng', at: [17, 48], only: 'under' },
      ],
      npcs: [
        { id: 'queen', name: 'The queen of Leng', sprite: 94, at: [21, 30], front: [21, 32], role: 'bounties' },
        { id: 'lengsmith', name: 'The weaponsmith', sprite: 85, at: [20, 18], front: [20, 20], role: 'shop', stock: 'armoury', sells: ['silverdagger', 'silvermace', 'silverblade'] },
        { id: 'derf', name: '“Crazy” Derf', sprite: 151, at: [25, 18], front: [25, 19], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'],
          says: 'They call me crazy. I say, who has all his fingers?', refuse: 'Not a wizard? Then mind the rug. It’s listening.' },
        { id: 'graymir', name: 'Graymir', sprite: 104, at: [33, 18], front: [33, 19], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow'],
          says: 'Leng folk are small, so we learned to be good.' },
        { id: 'lenghunter', name: 'Sorrel', sprite: 2008, at: [36, 27], front: [36, 26], role: 'train', skills: ['bow'], only: ['hunter'],
          says: 'Out here the wind moves your arrow and the sand moves the target. So we start with waiting.', refuse: 'You walk like a cartload of pots. I teach hunters.' },
        { id: 'lengpawn', name: 'The pawnbroker', sprite: 35, at: [39, 18], front: [39, 20], role: 'shop', stock: 'jewels' },
        { id: 'lengjeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [31, 25], front: [30, 25], role: 'jeweler' },
        { id: 'lengherbs', name: 'The apothecary', sprite: 60, at: [33, 32], front: [33, 30], role: 'shop', stock: 'potions' },
        { id: 'lenginn', name: 'The innkeeper', sprite: 59, at: [39, 32], front: [39, 30], role: 'rest', words: 'We keep late hours in Leng. Nobody will wake you before dusk.' },
        { id: 'lengtanner', name: 'The tanner', sprite: 60, at: [8, 30], front: [9, 31], role: 'shop', stock: 'hides', sells: ['griffinvest'] },
        { id: 'lenglockers', name: 'Your locker', sprite: 59, at: [29, 45], front: [29, 43], role: 'locker' },
        { id: 'blam', name: 'The Dink Blam Cafe', sprite: 60, at: [40, 44], front: [39, 44], role: 'rest', words: 'Eat, drink, lie down if you must. Only don’t say the old name of this place. The last one who did is out there under the sand.' },
      ],
      critters: [[59, 28, 20, 5], [60, 35, 25, 5], [59, 22, 26, 4], [96, 29, 31, 4]],
      spawns: [
        { box: [2, 2, 45, 55], packs: 17, kinds: [...FEED, ['lengcentaur', 1, 1, 2]] },
        { box: [54, 2, 82, 54], packs: 15, kinds: [['hyena', 2, 2, 2], ['sandwyrm', 3, 1, 2], ['manticora', 3, 1, 1], ['lengcentaur', 1, 1, 2]] },
      ],
      bosses: [{ kind: 'bridgetroll', at: [55, 25] }],
    },
    lenggarden: {
      name: 'The garden on the gym', plan: garden, safe: [[0, 0, 15, 11]],
      npcs: [
        { id: 'puck', name: 'Puck', sprite: 51, at: [12, 6], front: [11, 6], role: 'favour',
          trade: { needs: ['silkcloth', 'buddha'], gives: { base: 'puckgloves' }, label: 'Give the silk and the Buddha', done: 'The crystalline gauntlets are yours.',
            lacking: 'I was a ninja once. For a figure of the Buddha and a piece of silk cloth I’ll make you gauntlets that nothing stands up to. Shidosha has the Buddha, under the mausoleum in the dark city. The silk is in Oakvael, with a man called Konran.',
            words: 'That’s Shidosha’s Buddha. And that’s Konran’s silk. Hold out your hands.' } },
        { id: 'lengsage', name: 'The sage of Leng', sprite: 39, at: [4, 5], front: [4, 6], role: 'advice', tips: [
          'What lives up here shrugs off common steel. Weapons that glow blue bite, and so does anything of +3 or better. Magic always does.',
          'The vampire on top of the tower fears silver and nothing else you can hold. The smith by the west gate has some.',
          'You won’t see the vampire until he’s beside you. Keep your back to a wall and your potion in your hand.',
          'The way to the dark city: the veil west of town, through the stables, and out by the north door of the quarters. Or down the pit in the far north-east.',
          'When the wind rises on the plains, look at the ground. It darkens where the storm will strike.',
          'Kosh keeps the ledge over the griffins’ cliffs. Daisy was a kitten next to him.',
          'Follow the Amber River up from the cliffs. It starts in the mountains, and so do most of our troubles.',
          'They speak of an Autocrat in the dungeons under the wilderness, whose word leaves people standing like posts. Look for bracers of the bull, the cat, the bear or the owl. The smith keeps a pair, and they shorten a stun.',
          'The queen’s daughter was taken to the mountains, and shut in behind a door near the standing stones.',
        ] },
      ],
    },
    stables: {
      name: 'The stables', dark: true, plan: stables,
      spawns: [
        { box: [4, 7, 23, 21], packs: 6, kinds: [['hobveteran', 3, 1, 3]] },
        { box: [25, 10, 33, 18], packs: 2, kinds: [['hobveteran', 1, 2, 3]] },
        { box: [39, 12, 43, 29], packs: 2, kinds: [['ninja', 1, 2, 2]] },
        { box: [45, 23, 53, 29], packs: 1, kinds: [['ninja', 1, 3, 3]] },
      ],
      bosses: [{ kind: 'shidosha', at: [50, 16], room: [45, 12, 53, 21], guards: ['ninja', 2] }],
    },
    amber: {
      name: 'Under the rift', dark: true, plan: amber, safe: [[5, 4, 17, 13]],
      portals: [{ id: 'amber', name: 'The Amber stairwell', at: [39, 18] }],
      npcs: [
        { id: 'ydnar', name: 'Ydnar', sprite: 163, at: [9, 8], front: [10, 9], role: 'train', skills: ['magic'], only: ['thaum'],
          says: 'The Autocrat would pay well to know this place. So keep your voice down.', refuse: 'I teach thaumaturges. The ghost will see to your wounds.' },
        { id: 'lengghost', name: 'The confessor ghost', sprite: 14, at: [14, 6], front: [14, 7], role: 'heal' },
      ],
      spawns: [
        { box: [18, 2, 31, 21], packs: 5, kinds: [['guildwraith', 1, 1, 1], ['bonesoldier', 2, 1, 3], ['bonebow', 1, 1, 3]] },
        { box: [44, 14, 62, 26], packs: 3, kinds: [['guildwraith', 1, 1, 2]] },
        { box: [46, 3, 61, 17], packs: 4, water: true, kinds: [['lengshark', 1, 1, 1]] },
        { box: [22, 24, 42, 34], packs: 2, kinds: [['sandwyrm', 1, 1, 2]] },
      ],
      bosses: [{ kind: 'sandserpent', at: [12, 31] }],
    },
    darkcity: {
      name: 'The dark city', dark: true, plan: city,
      portals: [{ id: 'lengcity', name: 'The avenue in the dark city', at: [50, 26], hidden: true }],
      spawns: [
        { box: [2, 6, 48, 46], packs: 17, kinds: [['guildwraith', 3, 1, 2], ['sorcerer', 3, 1, 2], ['berserker', 1, 1, 2]] },
        { box: [3, 1, 45, 4], packs: 8, kinds: [['bonesoldier', 2, 2, 3], ['bonebow', 1, 2, 3]] },
        { box: [48, 14, 67, 46], packs: 7, kinds: [['guildwraith', 2, 1, 1], ['sorcerer', 2, 1, 2], ['lengspectre', 2, 1, 1]] },
        { box: [51, 3, 61, 12], packs: 1, kinds: [['statue', 1, 1, 1]] },
        { box: [32, 22, 40, 30], packs: 2, kinds: [['lich', 1, 1, 1]] },
      ],
    },
    tower: {
      name: 'The dark tower', dark: true, plan: tower,
      spawns: [
        { box: [2, 2, 21, 15], packs: 4, kinds: [['lich', 1, 1, 1], ['lengspectre', 1, 1, 1]] },
        { box: [26, 2, 45, 15], packs: 5, kinds: [['lich', 1, 1, 1], ['berserker', 2, 2, 2]] },
        { box: [2, 20, 21, 33], packs: 5, kinds: [['sorcerer', 2, 1, 2], ['berserkarcher', 2, 1, 3]] },
        { box: [26, 24, 45, 33], packs: 3, kinds: [['towersalamander', 1, 1, 1], ['lich', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'vlad', at: [36, 22], guards: ['cliffgriffin', 2] }],
    },
    cliffs: {
      name: 'The griffins’ cliffs', plan: cliffs, safe: [[4, 34, 14, 43]],
      npcs: [
        { id: 'mugs', name: 'Mugs', sprite: 113, at: [6, 37], front: [7, 38], role: 'train', skills: ['magic', 'dagger', 'bow'], only: ['thief'],
          says: 'You made it past the griffins with your purse on. That’s most of the exam.', refuse: 'You’re in the wrong house. Out the way you came, and count your fingers.' },
        { id: 'cliffhunter', name: 'Fenn Harrow', sprite: 2006, at: [12, 36], front: [12, 37], role: 'train', skills: ['bow'], only: ['hunter'],
          says: 'Mugs rents me the front room and pretends I’m not here. Griffins turn before they dive. Shoot at the turn.', refuse: 'If you’ve no animal waiting at the door, it’s Mugs you want, in the back. Or nobody, if you were never here.' },
      ],
      spawns: [
        { box: [10, 2, 48, 30], packs: 12, kinds: [['cliffgriffin', 4, 1, 2], ['hobveteran', 2, 2, 3], ['berserker', 1, 3, 3]] },
        { box: [16, 28, 72, 44], packs: 13, kinds: [['berserker', 3, 2, 3], ['berserkarcher', 2, 1, 3], ['cliffgriffin', 1, 1, 1], ['hobveteran', 1, 2, 3]] },
      ],
      bosses: [{ kind: 'kosh', at: [62, 7] }],
    },
    wilds: {
      name: 'The mountain wilderness', plan: wilds, safe: [[58, 20, 66, 27], [27, 41, 34, 47], [66, 1, 72, 6]],
      portals: [{ id: 'lengwilds', name: 'The standing stones', at: [63, 9], hidden: true }],
      npcs: [
        { id: 'jimbo', name: 'Jimbo', sprite: 140, at: [63, 24], front: [62, 24], role: 'train', skills: ['hand'], from: 7,
          says: 'Few climb this high. Fewer can still lift their hands. Good.', early: 'You climbed all this way for a first lesson? Neela, in Kesmai, begins with people. I end with them.' },
        { id: 'oldknight', name: 'The old knight', sprite: 125, at: [30, 45], front: [30, 44], role: 'advice', tips: [
          'I trained knights once. Now I train tomatoes.',
          'The drake sits at the back of a cave above the little glacier, in the west. The big bulls outside will stun you if you let them.',
          'If you want to see what a knight can become, look for Brych in Oakvael, in the woods of the far north-east.',
        ] },
        { id: 'ianta', name: 'Princess Ianta', sprite: 97, at: [69, 3], front: [69, 4], role: 'captive',
          words: 'Did my mother send you? I only wanted to learn a little magic, and the Guild shut me in here with a book of it. Lend me your arm as far as the stones. I know the way from there.', label: 'Send Ianta home', thanks: 'Ianta is on her way home. The queen will want to see you.',
          after: 'I’ll be along. Someone should have packed the books.' },
      ],
      critters: [[7, 50, 13, 4], [7, 47, 12, 4]],
      spawns: [
        { box: [20, 2, 72, 48], packs: 18, kinds: [['lengtiger', 3, 1, 1], ['chaosduck', 1, 2, 3], ['berserker', 1, 2, 3], ['cliffgriffin', 1, 1, 1], ['hobveteran', 2, 2, 3]] },
        { box: [2, 14, 30, 48], packs: 7, kinds: [['lengtiger', 2, 1, 2], ['berserkarcher', 1, 2, 3]] },
        { box: [2, 2, 20, 13], packs: 2, kinds: [['stunbull', 1, 1, 1]] },
      ],
    },
    drakecave: {
      name: 'The drake’s cave', dark: true, plan: drakecave,
      spawns: [{ box: [8, 2, 28, 29], packs: 6, kinds: [['stunbull', 3, 1, 2], ['manticora', 2, 1, 1], ['lich', 1, 1, 1]] }],
      bosses: [{ kind: 'lengdrake', at: [38, 15] }],
    },
    lengdeep: {
      name: 'The dungeons of Leng', dark: true, plan: deep,
      spawns: [{ box: [1, 1, 62, 29], packs: 25, kinds: DEEP }, { box: [1, 30, 34, 44], packs: 7, kinds: DEEP }],
      bosses: [{ kind: 'autocrat', at: [54, 37], guards: ['lich', 2] }],
    },
  },
  links: [
    { from: ['lenggarden', 2, 6], to: ['leng', 35, 17] },
    { from: ['leng', 6, 16], to: ['stables', 5, 14], by: 'gate' },
    { from: ['darkcity', 64, 7], to: ['stables', 38, 3] },
    { from: ['stables', 32, 11], to: ['stables', 41, 13], by: 'bones' },
    { from: ['leng', 76, 6], to: ['amber', 20, 9], by: 'rope' },
    { from: ['darkcity', 3, 27], to: ['amber', 58, 21] },
    { from: ['tower', 4, 8], to: ['darkcity', 36, 25] },
    { from: ['tower', 28, 4], to: ['tower', 19, 8] },
    { from: ['tower', 3, 21], to: ['tower', 43, 13] },
    { from: ['tower', 36, 32], to: ['tower', 19, 31] },
    { from: ['cliffs', 6, 16], to: ['leng', 62, 6], by: 'rope' },
    { from: ['wilds', 2, 40], to: ['cliffs', 71, 36], by: 'rope' },
    { from: ['drakecave', 5, 25], to: ['wilds', 8, 6], by: 'rope' },
    { from: ['wilds', 55, 42], to: ['lengdeep', 8, 7] },
  ],
  quests: [
    { kind: 'hyena', count: 6, level: 11, title: 'Laughter in the sand', where: 'The desert around Leng town', at: ['leng', 12, 38],
      ask: 'You are a stranger, and you came to see me. Nobody does. Then hear this: hyenas come to the very gates now, in pairs. Six fewer, and the traders may return.', done: 'I heard them stop. Thank you.' },
    { kind: 'sandwyrm', count: 4, level: 12, title: 'What moves under the dunes', where: 'The desert, on both sides of the rift', at: ['leng', 62, 24],
      ask: 'The sandwyrms take a caravan each month. When one lowers its head, step aside, for it charges. Four of them, wherever you find them.', done: 'The caravans will drink to you.' },
    { kind: 'bridgetroll', count: 1, level: 13, title: 'The toll on the bridge', where: 'The bridge over the rift, east of town', at: ['leng', 55, 25],
      ask: 'A troll sits on the only bridge over the rift, and takes a toll. It is always an arm. Leave by the east gate and you cannot miss him.', done: 'Then the east is open again, for those who dare.' },
    { kind: 'cliffgriffin', count: 4, level: 14, title: 'Bred for war', where: 'The cliffs. A rope goes up in the north, east of the rift', at: ['leng', 62, 6], lair: ['cliffs', 26, 8],
      ask: 'The Guild of Sorcerers bred griffins to guard its doors, and set them loose on the cliffs. Cross the bridge, go north, and climb the rope. Four will do.', done: 'My falconer wept. For joy, I think.' },
    { kind: 'sandserpent', count: 1, level: 14, title: 'The sand serpent', where: 'Under the rift. Down the pit in the far north-east, past the Amber stairwell', at: ['leng', 76, 6], lair: ['amber', 12, 31],
      ask: 'In the far north-east there is a pit. Below it, past a room of darkness and the door in its east wall, stairs of amber stand. South of them you will hear scales on sand. Bring a weapon that glows, or it will not even notice you.', done: 'You heard it, and you went on. I would not have.' },
    { kind: 'ianta', count: 1, level: 15, title: 'Ianta', where: 'The mountain wilderness, behind a door near the standing stones in the north-east', at: ['cliffs', 71, 36], lair: ['wilds', 69, 4], item: { base: 'drakepotion', qty: 1 },
      ask: 'My daughter Ianta was taken. They say she is alive, high in the mountain wilderness where the Amber River begins, shut in near a ring of stones. Climb the cliffs, follow the river east, and climb again. Bring her back to me.', done: 'She is thinner, and she talks of nothing but magic. She is home. Take this. It was meant for a king.' },
    { kind: 'shidosha', count: 1, level: 16, title: 'The master of the ninja', where: 'Behind the stables. The veil west of town, then the quarters, and the heap of bones', at: ['leng', 6, 16], lair: ['stables', 50, 16],
      ask: 'The Autocrat trains killers, and Shidosha is their master. Step through the veil west of town. Past the stables are living quarters, and in them a heap of bones that is more than bones.', done: 'I shall sleep with only one guard tonight.' },
    { kind: 'kosh', count: 1, level: 17, title: 'Kosh', where: 'The cave in the north-east of the cliffs', at: ['cliffs', 62, 14], lair: ['cliffs', 62, 7],
      ask: 'You killed a dragon once, I am told. Ours is called Kosh, and he is older, and he does not sleep. He lies in the cave at the north-eastern end of the cliffs. Nothing but blue-glowing steel or strong magic goes through that hide. He sleeps on the bones of archers, and they get up when he bleeds.', done: 'They saw the smoke stop from the town walls. All of them were on the walls.' },
    { kind: 'lengdrake', count: 1, level: 18, title: 'The hungry drake', where: 'The cave above the glacier, in the west of the mountain wilderness', at: ['wilds', 8, 6], lair: ['drakecave', 38, 15],
      ask: 'He came from Kesmai, long ago, and he has been eating us since. The drake’s cave is above the little glacier, in the west of the wilderness. His breath is lightning, and it stuns. The storm goes where he goes, and he jumps after whoever runs from it.', done: 'So that is what quiet is like.' },
    { kind: 'vlad', count: 1, level: 19, title: 'Vlad', where: 'The top of the dark tower, in the middle of the dark city', at: ['darkcity', 36, 32], lair: ['tower', 36, 22],
      ask: 'In the dark city stands a tower, its door in the south wall. At the top lives Vlad. The city thinks he is the Autocrat himself. Only silver harms him, and you will not see him until he is beside you. When he is hurt he calls three of his young, and what they drink goes to him.', done: 'Say it again. Slowly. I want to remember this.' },
    { kind: 'autocrat', count: 1, level: 20, title: 'The name nobody says', where: 'The dungeons of Leng, in the great hall in the south-east. The stair is in the ruin in the south-east of the mountain wilderness', at: ['wilds', 55, 42], lair: ['lengdeep', 54, 37],
      item: { base: 'dragonbracer', plus: 3, name: 'Queen’s bracer', mods: { stun: 20, con: 3, hp: 30 } },
      ask: 'Kill Vlad, and the orders will still come. The Autocrat never lived in that tower, whatever they say. He sits under the mountains, in the oldest dungeons we have, before an altar of skulls in the south-east. When runes close around you, one side stays open. Find it, or you will not move again. I will give you the bracer my guards wear against him.', done: 'Then nobody rules Leng but me. I had not thought about what comes next.' },
  ],
};
