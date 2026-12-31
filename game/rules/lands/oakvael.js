// Oakvael: a town in the trees, wild woods under it, and below those the seven
// floors that the brotherhood of Yasnac dug.
//
// From players' descriptions: the places and how they lie to each other, who
// lives where, the lairs and what most of their owners carry, and the holes
// that drop to the floors below. New: every map, the bounties, and the
// teleporter in the town. Left out: the black fog that moved people about on
// the Serpent's Sea.

import { plan } from './draw.js';

// ---- the town in the trees ----

const town = plan(64, 36, 31, 'air');
{
  const p = town;
  // Two walkways cross at the middle of the town.
  p.box(3, 17, 60, 19, 'logs').box(31, 3, 33, 30, 'logs').box(27, 14, 37, 22, 'logs').box(29, 28, 35, 32, 'logs').box(29, 2, 35, 5, 'logs');
  p.put('stone', [30, 16], [34, 16], [30, 20], [34, 20]);
  for (const [x, y] of [[8, 7], [24, 4], [39, 3], [58, 6], [6, 29], [22, 30], [40, 32], [58, 31], [27, 27], [37, 26]]) p.box(x, y, x + 1, y + 1, 'planks').box(x, y, x + 1, y + 1, 'trunk');
  // West, the trades. North of the walkway, then south.
  p.house(3, 10, 8, 16, 'log', 'planks', { doors: [[6, 16]] }).box(4, 13, 7, 13, 'counter');
  p.house(10, 9, 16, 16, 'log', 'planks', { doors: [[13, 16]] }).box(11, 13, 15, 13, 'counter').put('anvil', [11, 11]);
  p.house(18, 9, 24, 16, 'log', 'planks', { doors: [[21, 16]] }).box(19, 13, 23, 13, 'counter').put('barrel', [23, 11]);
  p.house(3, 20, 9, 26, 'log', 'planks', { doors: [[6, 20]] }).box(4, 23, 8, 23, 'counter').put('cask', [8, 25]);
  p.house(11, 20, 16, 26, 'log', 'planks', { doors: [[13, 20]] }).box(12, 23, 15, 23, 'counter');
  p.house(18, 20, 25, 26, 'log', 'planks', { doors: [[21, 20]] }).put('ring', [23, 24]).put('table', [19, 24]);
  // East: the temple, the tanner, the sage, Konran's hut, the tavern.
  p.house(39, 6, 47, 16, 'temple', 'marble', { doors: [[43, 16]] }).put('altar', [43, 9]).put('carpet', [43, 11], [43, 12], [43, 13], [43, 14], [43, 15]).put('pillar', [41, 12], [45, 12]);
  p.house(49, 10, 54, 16, 'log', 'planks', { doors: [[51, 16]] }).box(50, 13, 53, 13, 'counter');
  p.house(56, 10, 60, 16, 'log', 'planks', { doors: [[58, 16]] }).put('table', [59, 12]);
  p.house(39, 20, 44, 26, 'log', 'planks', { doors: [[41, 20]] }).put('cot', [43, 24]).put('table', [40, 24]).put('rug', [41, 23]);
  p.house(46, 20, 58, 28, 'log', 'planks', { doors: [[51, 20]] }).box(47, 23, 50, 23, 'counter').put('table', [53, 23], [56, 23], [53, 26], [56, 26]).put('cask', [47, 27], [48, 27], [49, 27]);
}

const canopy = plan(36, 22, 32, 'air');
{
  const p = canopy;
  // The upper temple and Ozkin's hut.
  p.box(2, 5, 17, 7, 'logs').house(2, 8, 9, 14, 'temple', 'marble', { doors: [[5, 8]] }).put('altar', [5, 12]).house(12, 8, 18, 14, 'log', 'planks', { doors: [[15, 8]] }).put('rug', [14, 11], [15, 11], [16, 11]).put('table', [17, 13]);
  p.box(9, 1, 11, 4, 'logs').box(8, 2, 8, 2, 'trunk');
  // The gym, on a platform of its own.
  p.house(22, 5, 33, 15, 'log', 'planks', { doors: [[27, 15]] }).put('ring', [25, 8], [26, 8], [29, 11], [30, 11]).put('barrel', [32, 6]).box(24, 16, 31, 18, 'logs');
}

// ---- the woods ----

const surface = plan(92, 58, 33, 'forest');
{
  const p = surface;
  p.sow('bigtree', 0.02, 'forest').sow('tree', 0.12, 'forest').sow('smalltree', 0.05, 'forest').sow('bush', 0.05, 'forest').blob(24, 24, 8, 5, 'grass').blob(60, 32, 8, 5, 'grass').blob(28, 46, 7, 4, 'grass').blob(68, 8, 6, 4, 'grass').sow('yellowflowers', 0.08, 'grass').sow('tallgrass', 0.08, 'grass');
  // The burnt woods, and the cliff beyond them.
  p.blob(81, 34, 11, 22, 'dirt', 0.1).box(78, 16, 91, 56, 'dirt').sow('burnttree', 0.12, 'dirt').sow('smallburnt', 0.08, 'dirt').sow('stones', 0.05, 'dirt').road([[90, 14], [89, 30], [90, 57]], 3, 'air', 0.1);
  // Paths.
  p.road([[46, 14], [46, 26], [46, 42], [51, 46]], 2, 'path', 0.08).road([[46, 26], [24, 25], [12, 14], [9, 13]], 2, 'path', 0.08).road([[46, 26], [66, 26], [80, 34], [85, 38]], 2, 'path', 0.08).road([[24, 25], [20, 40], [13, 47]], 2, 'path', 0.08).road([[56, 26], [62, 14], [74, 12], [80, 14]], 2, 'path', 0.1).road([[66, 26], [72, 44], [80, 50]], 2, 'path', 0.08);
  // The portal complex, and the ropes from the town north of it.
  p.box(41, 21, 51, 31, 'grass').put('stone', [43, 23], [49, 23], [43, 29], [49, 29], [46, 21], [46, 31]).blob(46, 12, 5, 3, 'grass', 0.1);
  // The graveyard, south-west of the complex, and the first hole.
  p.house(27, 30, 39, 41, 'dungeon', 'dirt', { gaps: [[39, 35], [39, 36]] });
  for (let x = 29; x <= 37; x += 2) for (const y of [32, 39]) p.put(x % 4 === 1 ? 'grave' : 'freshgrave', [x, y]);
  p.box(31, 34, 38, 37, 'dirt').put('stone', [31, 34], [35, 34], [31, 37], [35, 37]).box(40, 34, 45, 37, 'path').box(42, 38, 44, 40, 'grass').box(43, 39, 43, 39, 'air');
  // Rager's Lake, and two holes on its east shore.
  p.blob(66, 18, 6, 4, 'lake').box(74, 17, 78, 21, 'grass').box(76, 19, 77, 19, 'air').road([[74, 19], [73, 13]], 2, 'grass');
  // DoomOrc's glade, behind a wall of trees.
  p.house(40, 45, 63, 56, 'thicket', 'grass', { doors: [[51, 45]] }).box(50, 43, 53, 44, 'path').put('campfire', [51, 51]).put('cot', [44, 53], [58, 53], [60, 48]).put('table', [48, 49]).sow('bones', 0.05, 'grass', [41, 46, 62, 55]);
  // The old order of knights, at the end of a long trail.
  p.house(76, 2, 89, 12, 'thicket', 'grass', { secrets: [[80, 12]] }).house(83, 3, 88, 8, 'log', 'planks', { gaps: [[83, 6]] }).put('table', [87, 7]).put('campfire', [79, 6]).box(79, 13, 82, 15, 'path');
  // The master's house in the south-west, the thieves in the north-west, Berg's Pit beside them.
  p.house(4, 43, 15, 54, 'thicket', 'grass', { gaps: [[15, 47], [15, 48]] }).house(5, 48, 11, 53, 'log', 'planks', { gaps: [[8, 48]] }).put('rug', [7, 51], [8, 51]).put('yellowflowers', [12, 45], [6, 45], [13, 51]);
  p.box(3, 2, 17, 13, 'grass').house(3, 3, 12, 11, 'log', 'planks', { secrets: [[9, 11]] }).put('cask', [4, 4], [5, 4]).put('table', [7, 6]).put('barrel', [11, 10]).box(15, 5, 19, 9, 'dirt').sow('rubble', 0.35, 'dirt', [15, 5, 19, 9]).box(8, 12, 13, 14, 'path').box(13, 11, 17, 13, 'path');
  // The way down to the spiders, in a ruin.
  p.house(14, 29, 22, 36, 'dungeon', 'floor', { gaps: [[18, 29], [22, 33]] }).put('pillar', [16, 31], [20, 31], [16, 34], [20, 34]).road([[18, 28], [21, 25]], 2, 'path').box(23, 32, 25, 34, 'path');
  // The last holes, that the town calls the express elevator to hell.
  p.box(78, 47, 86, 54, 'dirt').box(81, 49, 83, 51, 'air').put('bones', [79, 48], [85, 53], [80, 53], [84, 48]);
  p.box(84, 36, 87, 40, 'dirt');
  p.edge('rock');
}

const ledge = plan(52, 48, 34, 'grass', 'greyrock');
{
  const p = ledge;
  // The ledge: a strip along the cliff, with a store cut into its west side.
  p.box(14, 2, 44, 14, 'grass').sow('stones', 0.08, 'grass', [14, 2, 44, 14]).sow('smallburnt', 0.05, 'grass', [14, 2, 44, 14]).road([[46, 1], [45, 8], [46, 17]], 5, 'air', 0.15).box(38, 6, 42, 10, 'grass').blob(8, 8, 6, 5, 'cave', 0.1).box(12, 7, 16, 9, 'cave').put('barrel', [5, 5], [6, 5], [10, 11]).put('cask', [4, 9]);
  p.box(22, 11, 26, 13, 'grass');
  // The wilderness of the wyrms, a floor below it.
  p.caves([3, 19, 48, 45], 'moss', 0.38).blob(26, 31, 12, 7, 'moss').sow('weird', 0.05, 'moss').sow('deadweird', 0.05, 'moss').sow('bones', 0.04, 'moss').blob(38, 26, 4, 3, 'pool');
  p.box(22, 20, 27, 25, 'moss').road([[25, 24], [26, 31], [12, 38], [7, 42]], 2, 'moss').box(5, 40, 9, 44, 'moss');
  p.edge('greyrock');
}

// ---- the brotherhood's floors ----

const spiders = plan(66, 44, 35, 'floor', 'rock');
{
  const p = spiders;
  const rooms = [[3, 3, 14, 12], [19, 2, 31, 11], [37, 3, 48, 12], [53, 3, 62, 14], [3, 18, 13, 29], [18, 16, 33, 28], [38, 17, 49, 27], [53, 19, 62, 30], [4, 34, 16, 41], [22, 33, 35, 41], [41, 32, 61, 41]];
  const mid = ([a, b, c, d]) => [(a + c) >> 1, (b + d) >> 1];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [6, 7], [3, 7], [4, 8], [8, 9], [9, 10], [7, 10], [1, 5], [6, 10], [5, 9]]) p.road([mid(rooms[a]), mid(rooms[b])], 2, 'floor');
  for (const [a, b, c, d] of rooms) p.box(a, b, c, d, 'floor');
  p.sow('web', 0.09, 'floor').sow('rubble', 0.03, 'floor').sow('bones', 0.02, 'floor').put('pillar', [21, 19], [30, 19], [21, 25], [30, 25], [45, 35], [57, 35], [45, 39], [57, 39]);
  // The brood room, wrapped in web, and the heap under Berg's Pit.
  p.sow('web', 0.3, 'floor', [38, 17, 49, 27]).box(5, 5, 9, 9, 'dirt').sow('rubble', 0.3, 'dirt').edge('rock');
}

const caverns = plan(66, 44, 36, 'cave', 'rock');
{
  const p = caverns;
  p.caves([2, 2, 63, 41], 'cave', 0.41);
  for (const [x, y, a, b] of [[14, 12, 4, 3], [32, 9, 5, 2], [50, 15, 4, 4], [22, 29, 6, 3], [44, 33, 6, 3], [10, 36, 3, 2]]) p.blob(x, y, a, b, 'pool');
  // The barracks.
  p.house(28, 17, 42, 26, 'dungeon', 'floor', { gaps: [[35, 17], [28, 22], [42, 22]] }).put('cot', [30, 19], [33, 19], [38, 19], [40, 19], [30, 24], [40, 24]).put('campfire', [35, 22]).box(34, 14, 36, 16, 'cave').box(24, 21, 27, 23, 'cave').box(43, 21, 46, 23, 'cave');
  p.road([[6, 6], [16, 18], [25, 22]], 2, 'cave').road([[45, 22], [57, 24], [58, 37]], 2, 'cave').road([[59, 6], [56, 14], [57, 24]], 2, 'cave').road([[6, 6], [35, 14]], 2, 'cave').box(4, 4, 8, 8, 'cave').box(56, 4, 61, 8, 'cave').box(55, 35, 61, 39, 'cave').sow('stalagmite', 0.03, 'cave').sow('bones', 0.03, 'cave').edge('rock');
}

const sea = plan(72, 48, 37, 'cave', 'rock');
{
  const p = sea;
  p.blob(40, 24, 27, 19, 'cave', 0.06).blob(40, 24, 21, 14, 'water', 0.05).blob(40, 24, 6, 4, 'cave', 0.08).sow('bones', 0.2, 'cave', [32, 18, 48, 30]).blob(56, 17, 2, 2, 'cave', 0).sow('reef', 0.02, 'water');
  // A causeway, so nobody has to swim to the serpent.
  p.box(40, 27, 41, 40, 'vbridge').box(39, 38, 42, 41, 'cave');
  // The sorcerers' rooms in the west.
  p.house(2, 3, 13, 12, 'dungeon', 'burnt', { gaps: [[13, 8]] }).house(2, 17, 11, 26, 'dungeon', 'burnt', { gaps: [[11, 22]] }).house(2, 32, 14, 43, 'dungeon', 'burnt', { gaps: [[14, 37]] }).put('rug', [6, 7], [7, 7]).put('table', [4, 5], [4, 19], [5, 41]).put('fire', [11, 34]).put('woodaltar', [7, 34]);
  p.road([[14, 8], [18, 12]], 2, 'cave').road([[12, 22], [18, 23]], 2, 'cave').road([[15, 37], [22, 34]], 2, 'cave');
  p.road([[62, 6], [60, 14]], 2, 'cave').box(60, 3, 65, 8, 'cave').road([[62, 41], [58, 34], [55, 31]], 2, 'cave').box(59, 39, 65, 44, 'cave').road([[24, 4], [28, 10]], 2, 'cave').box(21, 2, 26, 6, 'cave').sow('stalagmite', 0.03, 'cave').edge('rock');
}

const temple = plan(72, 50, 38, 'cobble');
{
  const p = temple;
  p.sow('rubble', 0.02, 'cobble');
  // The temple to the demon lords fills the north of the city.
  p.house(20, 2, 53, 18, 'sooty', 'dirty', { gaps: [[36, 18], [37, 18]] }).box(36, 6, 37, 18, 'carpet').put('skullaltar', [36, 4], [37, 4]).put('fire', [31, 5], [42, 5], [31, 13], [42, 13]).wall('sooty', [27, 3, 27, 7], [27, 11, 27, 17], [46, 3, 46, 7], [46, 11, 46, 17]);
  for (const y of [8, 11, 14]) p.put('pillar', [33, y], [40, y]);
  p.put('stain', [36, 6], [38, 5], [34, 7]).sow('skulls', 0.5, 'dirty', [21, 3, 26, 17]).sow('coffin', 0.05, 'dirty', [47, 3, 52, 17]);
  // The archery range that became a prison, with Konran in the back of it.
  p.house(2, 2, 16, 14, 'granite', 'floor', { gaps: [[16, 10]] }).wall('granite', [3, 8, 15, 8]).box(8, 8, 9, 8, 'floor').wall('granite', [7, 3, 7, 7], [11, 3, 11, 7]).put('clear', [7, 6], [11, 6]).put('cot', [4, 4], [14, 4]).put('bones', [9, 4], [13, 6]);
  // Glamuzu's hall, and small temples around the edge of the city.
  p.house(28, 24, 45, 35, 'granite', 'slate', { gaps: [[36, 24], [37, 24], [28, 30], [45, 30]] }).put('ironthrone', [36, 33]).put('carpet', [36, 32], [36, 31], [36, 30]).put('pillar', [31, 27], [42, 27], [31, 32], [42, 32]).put('table', [33, 29], [40, 29]);
  for (const [x, y, hole] of [[57, 5, [57, 9]], [59, 18, [59, 22]], [4, 19, [12, 23]], [14, 38, [18, 38]], [48, 39, [52, 39]]]) p.house(x, y, x + 8, y + 8, 'granite', 'burnt', { gaps: [hole] }).put('altar', [x + 4, y + 4]).put('fire', [x + 2, y + 2], [x + 6, y + 2]);
  p.house(61, 38, 69, 47, 'dungeon', 'floor', { gaps: [[61, 42]] }).house(2, 36, 10, 47, 'dungeon', 'floor', { gaps: [[10, 41]] });
  p.edge('greyrock');
}

const undead = plan(68, 48, 39, 'floor', 'rock');
{
  const p = undead;
  const rooms = [[3, 3, 14, 13], [20, 2, 30, 9], [38, 2, 48, 9], [54, 3, 64, 13], [3, 19, 13, 29], [54, 19, 64, 29], [3, 35, 15, 44], [52, 35, 64, 44]];
  const mid = ([a, b, c, d]) => [(a + c) >> 1, (b + d) >> 1];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [4, 6], [3, 5], [5, 7]]) p.road([mid(rooms[a]), mid(rooms[b])], 2, 'floor');
  for (const [a, b, c, d] of rooms) p.box(a, b, c, d, 'floor');
  p.road([[8, 24], [22, 24]], 2, 'floor').road([[59, 24], [46, 24]], 2, 'floor').road([[25, 6], [34, 14]], 2, 'floor').road([[10, 40], [30, 34]], 2, 'floor');
  // The altar, laid out like a ring of standing stones, and torn open.
  p.blob(34, 23, 13, 10, 'skulls', 0.06).put('stone', [27, 18], [41, 18], [27, 28], [41, 28], [34, 15], [34, 31]).put('skullaltar', [34, 23], [33, 23], [35, 23]).put('fire', [31, 21], [37, 21], [31, 25], [37, 25]).sow('rubble', 0.06, 'skulls').sow('stain', 0.05, 'skulls');
  // The iron liches keep a room of their own, behind a door in the north wall.
  // It is small, so that their towers (WAYS in ways.js) reach every corner of it.
  p.house(30, 36, 40, 44, 'skull', 'blue', { doors: [[35, 36]] }).box(34, 32, 36, 35, 'floor');
  p.sow('coffin', 0.03, 'floor', [3, 3, 14, 13]).sow('bones', 0.08, 'floor').sow('rubble', 0.04, 'floor').sow('web', 0.03, 'floor').edge('rock');
}

const pit = plan(66, 46, 40, 'moss', 'brownrock');
{
  const p = pit;
  // One way through, from Clwyd's gate to the dragon.
  p.house(2, 2, 12, 11, 'sandstone', 'slabs', { doors: [[12, 7]] }).put('pillar', [4, 4], [10, 4]);
  p.box(13, 6, 18, 8, 'moss').blob(25, 8, 8, 5, 'moss', 0.1).road([[31, 8], [41, 9]], 3, 'moss', 0.1).blob(50, 9, 10, 6, 'moss', 0.1).blob(52, 9, 4, 2, 'pool');
  p.road([[55, 14], [54, 24]], 3, 'moss', 0.1).blob(50, 26, 10, 6, 'moss', 0.1).road([[42, 26], [34, 25]], 3, 'moss', 0.1).blob(24, 24, 11, 6, 'moss', 0.1).blob(22, 25, 4, 2, 'mud').road([[14, 25], [8, 28], [9, 36]], 3, 'moss', 0.1);
  p.blob(13, 38, 9, 5, 'moss', 0.1).road([[20, 38], [28, 38]], 3, 'moss');
  p.sow('stalagmite', 0.05, 'moss').sow('bones', 0.06, 'moss').sow('stones', 0.05, 'moss');
  p.blob(39, 38, 11, 6, 'marble', 0.06).sow('bones', 0.08, 'marble').put('stain', [38, 36], [42, 40]);
  // The innermost point.
  p.house(53, 34, 63, 43, 'sandstone', 'slabs', { gaps: [[53, 38]] }).box(48, 37, 52, 39, 'marble').put('altar', [60, 36]).put('pillar', [56, 36], [56, 41], [61, 41]);
  p.edge('brownrock');
}

const WOODS = [['oakboar', 3, 3, 3], ['oakbear', 3, 1, 1], ['oakgriffin', 3, 1, 1]];

export default {
  id: 'oakvael', name: 'Oakvael', rose: 'Compass Rose (Oakvael)', home: ['oaktown', 32, 20], giver: 'oaksheriff', call: 'the sheriff of Oakvael',
  find: 'The sheriff of Oakvael has work for you, and walks the square in the trees.',
  offer: 'I keep a list, and I keep it short by asking strangers. Have all of it. Start wherever you like and come and tell me what’s done.',
  over: 'I have crossed out every name I had. Go and have an ale at the Bull and Falcon. It’s on me.',
  levels: {
    oaktown: {
      name: 'Oakvael', plan: town, safe: [[0, 0, 63, 35]],
      portals: [{ id: 'oaktown', name: 'Oakvael town', at: [32, 18], town: true }],
      npcs: [
        { id: 'oaksheriff', name: 'The sheriff of Oakvael', sprite: 100, at: [36, 15], front: [35, 16], role: 'bounties' },
        { id: 'oakpriest', name: 'The priest', sprite: 39, at: [43, 10], front: [43, 11], role: 'heal' },
        { id: 'tveckie', name: 'Tveckie', sprite: 160, at: [40, 9], front: [41, 9], role: 'train', skills: ['magic'], only: ['thaum'],
          says: 'The dead below outnumber us a hundred to one. So learn it properly.', refuse: 'I teach thaumaturges. For your own sins, see the priest.' },
        { id: 'jeweller', name: 'The pawnbroker', sprite: 35, at: [5, 12], front: [6, 14], role: 'shop', stock: 'jewels' },
        { id: 'oakjeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [34, 18], front: [33, 18], role: 'jeweler' },
        { id: 'oakarms', name: 'The weapons dealer', sprite: 85, at: [13, 12], front: [13, 14], role: 'shop', stock: 'weapons', sells: ['silverblade', 'silvermace', 'silverdagger'] },
        { id: 'oakarmour', name: 'The armour dealer', sprite: 85, at: [21, 12], front: [21, 14], role: 'shop', stock: 'armoury' },
        { id: 'oakherbs', name: 'The apothecary', sprite: 60, at: [6, 24], front: [6, 22], role: 'shop', stock: 'potions' },
        { id: 'oakpawn', name: 'The pawnbroker', sprite: 35, at: [13, 24], front: [13, 22], role: 'shop', stock: 'bows' },
        { id: 'tombo', name: 'Tombo', sprite: 128, at: [23, 22], front: [22, 22], role: 'train', skills: ['hand'], upTo: 14,
          says: 'Up here you learn balance first. The ground is a strict teacher.', beyond: 'You’ve had all I have. The master lives in the south-west of the woods, if the boars let you by.' },
        { id: 'oakhunter', name: 'Linnet', sprite: 2006, at: [36, 21], front: [35, 21], role: 'train', skills: ['bow'], only: ['hunter'],
          says: 'From up here you shoot down, and everyone aims too high. Everyone. Go on, prove me right.', refuse: 'Hunters only. And don’t lean on the bowstrings.' },
        { id: 'oaklockers', name: 'Your locker', sprite: 59, at: [19, 22], front: [20, 22], role: 'locker' },
        { id: 'oaktanner', name: 'The tanner', sprite: 60, at: [51, 12], front: [51, 14], role: 'shop', stock: 'hides', sells: ['griffinvest'] },
        { id: 'oaksage', name: 'The sage of Oakvael', sprite: 152, at: [58, 12], front: [58, 13], role: 'advice', tips: [
          'The air walkers of this town sold the first feather fall boots. Our tanner still does. Buy a pair before you look for the holes in the woods.',
          'East of the graveyard is a hole that drops one floor, to the spiders. By Rager’s Lake there are two: one ends at the Serpent’s Sea, the other at the Troll Temple.',
          'In the south-east of the woods are nine holes in a square. Most of them go all the way down to the dead. Without the right boots, that kills most people.',
          'DoomOrc lives in the south, behind a wall of trees. There is a door in the north side of it.',
          'The wyrms of the wilderness fear silver. The serpent and the iron liches don’t fear a blade unless it glows blue, or is +3 or better.',
          'Stairs run from the ruin in the west of the woods to Spider City, then the Wet Caverns, then the Serpent’s Sea, then the Troll Temple, and there it splits.',
          'Konran owes me for three ales. He went down to look at the Troll Temple and never came back. Look in their prison, in the north-west.',
          'The Reptile Pit was dug by knights to test knights. There’s one way in, and a dragon at the end of it.',
          'Brych, the old knight in the north-east of the woods, gives his halberd for one dagger. The Yeti of Axe Glacier has it.',
        ] },
        { id: 'oakbar', name: 'The Bull and Falcon Tavern', sprite: 59, at: [48, 22], front: [49, 21], role: 'rest', words: 'Every hunt in Oakvael starts at one of these tables. The better ones end here too. Ale, or a bed?' },
      ],
      critters: [[59, 24, 18, 6], [60, 40, 18, 6], [59, 54, 25, 3], [97, 12, 18, 5], [33, 32, 26, 4]],
    },
    oakcanopy: {
      name: 'The treetops', plan: canopy, safe: [[0, 0, 35, 21]],
      npcs: [
        { id: 'oakghost', name: 'The confessor ghost', sprite: 14, at: [5, 11], front: [5, 10], role: 'heal' },
        { id: 'ozkin', name: 'Ozkin', sprite: 149, at: [15, 11], front: [15, 10], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'],
          says: 'I moved up here for the quiet. Then the ghost moved in.', refuse: 'No magic in you at all. How restful. Mind the edge.' },
        { id: 'grizlad', name: 'Grizlad', sprite: 106, at: [27, 9], front: [27, 10], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow'],
          says: 'If you can fight up here, you can fight anywhere. Don’t step back.' },
      ],
    },
    oaksurface: {
      name: 'The woods of Oakvael', plan: surface, safe: [[41, 21, 51, 31], [77, 3, 88, 11], [5, 44, 14, 53], [4, 4, 11, 10], [28, 31, 38, 40]],
      portals: [
        { id: 'oakstones', name: 'The portal complex of Oakvael', at: [46, 26], hidden: true },
        { id: 'oakgrave', name: 'The graveyard of Oakvael', at: [33, 36], only: 'under' },
      ],
      npcs: [
        { id: 'peyton', name: 'Peyton', sprite: 123, at: [44, 25], front: [45, 25], role: 'advice', tips: ['Karin and I guard this portal. Nothing that crawled up from below has got past us yet.', 'Orcs in the burnt woods mean DoomOrc is hungry. He’s south of here. We can’t both leave, so perhaps you’d go.'] },
        { id: 'karin', name: 'Karin', sprite: 124, at: [48, 27], front: [47, 27], role: 'advice', tips: ['The boars here run in threes. If you hear one, count to three.', 'The rope up to the town is just north. The ruin with the stairs is west, past the graveyard.'] },
        { id: 'cudyl', name: 'Cudyl, the great knight of old', sprite: 126, at: [81, 37], front: [82, 37], role: 'train', skills: ['sword', 'mace'], from: 12,
          says: 'I killed the reptile that burnt these woods. I would like to see someone do better.', early: 'Come back when that weapon is part of your arm.' },
        { id: 'aniet', name: 'Aniet', sprite: 122, at: [86, 5], front: [85, 5], role: 'knighthood' },
        { id: 'brych', name: 'Brych', sprite: 125, at: [80, 8], front: [81, 8], role: 'favour',
          trade: { needs: ['yetidagger'], gives: { base: 'halberd' }, cls: 'knight', label: 'Give the misericorde', done: 'The knight’s halberd is yours.',
            refuse: 'I have a halberd here, and it goes to a knight. Aniet will talk to you about that, if you’re a fighter.',
            lacking: 'There’s a dagger I lost to the Yeti, on the peaks of Axe Glacier. A misericorde. Bring me that one, and my halberd is yours. I’m too old to swing it.',
            words: 'That’s it. The very one. Forty years. Here, take the halberd, and show it to Gorfwylltra at the bottom of the Reptile Pit.' } },
        { id: 'tagget', name: 'Tagget', sprite: 141, at: [8, 51], front: [8, 50], role: 'train', skills: ['hand'], from: 10,
          says: 'Tombo teaches you not to fall. I teach you to make the other one fall.', early: 'Go up to Tombo, in the town. Then come back down.' },
        { id: 'yuri', name: 'Yuri', sprite: 51, at: [12, 47], front: [13, 47], role: 'advice', tips: ['There was another ninja, Puck, who went to Leng. Puck makes gauntlets that nothing stands up to.', 'For the gauntlets Puck wants silk cloth. Konran has it, and the trolls have Konran.', 'Puck wants a figure of the Buddha too. Shidosha of Leng won’t give it up. Not alive.'] },
        { id: 'iamani', name: 'Iamani', sprite: 116, at: [7, 8], front: [8, 8], role: 'train', skills: ['magic', 'dagger', 'bow'], only: ['thief'],
          says: 'Nobody in the trees looks down. It’s the best thing about them.', refuse: 'This is a gardening club. Good day.' },
      ],
      critters: [[7, 64, 23, 3], [92, 60, 32, 6]],
      spawns: [
        { box: [2, 2, 74, 56], packs: 26, kinds: WOODS },
        { box: [68, 16, 88, 56], packs: 14, kinds: [['orcsentry', 3, 1, 3], ['orcarcher', 2, 1, 3], ['oakgriffin', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'doomorc', at: [51, 53], guards: ['orcarcher', 4] }],
      falls: [
        { at: [43, 39], to: ['spidercity', 25, 22], floors: 1 },
        { at: [76, 19], to: ['serpentsea', 56, 38], floors: 3 }, { at: [77, 19], to: ['trolltemple', 56, 30], floors: 4 },
        { at: [81, 49], to: ['spidercity', 43, 7], floors: 1 }, { at: [83, 51], to: ['serpentsea', 23, 14], floors: 3 },
        ...[[82, 49], [83, 49], [81, 50], [82, 50], [83, 50], [81, 51], [82, 51]].map((at, i) => ({ at, to: ['undeadaltar', 28 + 2 * i, 20], floors: 5 })),
      ],
    },
    wyrmwilds: {
      name: 'The eastern ledge and the wyrm wilderness', plan: ledge,
      portals: [{ id: 'oakwyrms', name: 'The foot of the eastern ledge', at: [28, 24], hidden: true }],
      spawns: [
        { box: [14, 2, 42, 14], packs: 6, kinds: [['orcsentry', 2, 1, 2], ['orcarcher', 1, 1, 2]] },
        { box: [3, 19, 48, 45], packs: 6, kinds: [['wildwyrm', 1, 1, 1]] },
        { box: [3, 19, 48, 45], packs: 5, kinds: [['scorpion', 1, 1, 2]] },
      ],
    },
    spidercity: {
      name: 'Spider City', dark: true, plan: spiders,
      portals: [{ id: 'oakspiders', name: 'The stairs out of Spider City', at: [55, 9], hidden: true }],
      spawns: [
        { packs: 26, kinds: [['cityspider', 4, 1, 3], ['scorpion', 3, 1, 2], ['viper', 3, 1, 2], ['cityrat', 2, 2, 4], ['orcsentry', 1, 1, 2], ['caverntroll', 0.5, 1, 1]] },
        { box: [38, 17, 49, 27], packs: 3, kinds: [['cityspider', 1, 3, 3]] },
      ],
    },
    wetcaverns: {
      name: 'The Wet Caverns', dark: true, plan: caverns,
      spawns: [
        { packs: 22, kinds: [['cavernhob', 4, 2, 3], ['cavernmage', 2, 1, 2], ['orcsentry', 1, 2, 3], ['caverntroll', 2, 1, 2], ['cavernspectre', 2, 1, 1]] },
        { box: [29, 18, 41, 25], packs: 3, kinds: [['cavernhob', 1, 3, 3]] },
      ],
    },
    serpentsea: {
      name: 'The Serpent’s Sea', dark: true, plan: sea,
      portals: [{ id: 'oaksea', name: 'The shore by the temple stairs', at: [59, 41], hidden: true }],
      spawns: [
        { packs: 17, box: [14, 2, 69, 45], kinds: [['caverntroll', 3, 1, 2], ['cavernspectre', 1, 1, 1], ['cavernhob', 1, 2, 3], ['cavernarcher', 1.5, 1, 3]] },
        { packs: 7, box: [2, 3, 14, 43], kinds: [['seasorcerer', 3, 1, 2], ['seathaum', 1, 1, 1]] },
        { packs: 7, box: [18, 8, 62, 40], water: true, kinds: [['seasnake', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'cecil', at: [40, 23] }, { kind: 'pesclanor', at: [56, 17] }],
    },
    trolltemple: {
      name: 'The Troll Temple', dark: true, plan: temple,
      portals: [{ id: 'oaktemple', name: 'The stairs to the dead', at: [7, 42], hidden: true }],
      npcs: [{ id: 'konran', name: 'Konran', sprite: 192, at: [9, 5], front: [9, 6], role: 'captive',
        words: 'Is that a light? Are you a light? I only came for the brew. Trolls brew a very decent… never mind. If you’ve cleared the way, I can find my own way up. I’ve a bit of silk at home that ought to be yours. The sheriff can hand it over.',
        label: 'Send Konran home', thanks: 'Konran is on his way up. The sheriff of Oakvael will want to know.' }],
      spawns: [
        { box: [2, 19, 69, 47], packs: 19, kinds: [['templetroll', 4, 1, 2], ['templearcher', 3, 1, 3], ['cavernhob', 2, 2, 3], ['seasorcerer', 1, 1, 1]] },
        { box: [21, 3, 52, 17], packs: 8, kinds: [['templetroll', 2, 1, 2], ['seasorcerer', 2, 1, 2], ['seathaum', 2, 1, 2]] },
        { box: [3, 3, 15, 13], packs: 2, kinds: [['templetroll', 1, 1, 2]] },
        { box: [54, 2, 69, 34], packs: 4, kinds: [['templearcher', 1, 2, 3], ['templetroll', 1, 1, 2]] },
      ],
      bosses: [{ kind: 'glamuzu', at: [36, 31], guards: ['templetroll', 2] }, { kind: 'driizalu', at: [40, 26] }],
    },
    undeadaltar: {
      name: 'The Undead Altar', dark: true, plan: undead,
      spawns: [
        { packs: 27, kinds: [['altarlich', 2, 1, 1], ['altarwraith', 3, 1, 2], ['altarwight', 2, 1, 2], ['altarspectre', 2, 1, 1], ['altarghoul', 2, 1, 2], ['banshee', 2, 1, 4], ['stalker', 2, 1, 1]] },
      ],
      bosses: [{ kind: 'larry', at: [33, 41], room: [31, 37, 39, 43] }, { kind: 'harvey', at: [37, 41], room: [31, 37, 39, 43] }],
    },
    reptilepit: {
      name: 'The Reptile Pit', dark: true, plan: pit, safe: [[2, 2, 12, 11], [54, 35, 62, 42]],
      npcs: [
        { id: 'clwyd', name: 'Clwyd', sprite: 122, at: [9, 6], front: [9, 7], role: 'advice', tips: ['Do you want me to teach you a little lesson? It’s through that door.', 'We used to let in only knights. Now I let in anyone who has come this far. It makes little difference to the wyrms.', 'There’s one way, and it goes past everything. Bring silver for the wyrms, and something that glows for Wendy.'] },
        { id: 'gorfwylltra', name: 'Gorfwylltra', sprite: 125, at: [59, 38], front: [58, 38], role: 'favour',
          trade: { needs: ['halberd'], keeps: ['halberd'], once: true, cls: 'knight', label: 'Show the halberd', done: 'Your health is 16 higher, for good.',
            refuse: 'You came through the pit, and you’re not even a knight. Sit down. Get your breath back.',
            lacking: 'You came through. Few do. When you hold a knight’s halberd, come through again, and I’ll have something to give you. Brych, up in the woods, has the last one.',
            words: 'Brych’s halberd. Then you’ve seen the Yeti, and the pit, and you’re still standing. Keep it. Let me add to that.', after: 'There’s nothing more I could teach you. Go well.' } },
      ],
      spawns: [
        { box: [16, 3, 60, 16], packs: 7, kinds: [['pitbull', 2, 1, 2], ['pitserpent', 2, 1, 2], ['stalker', 1, 1, 1]] },
        { box: [13, 18, 60, 32], packs: 7, kinds: [['pitserpent', 2, 1, 2], ['altarspectre', 1, 1, 1], ['stalker', 1, 1, 1], ['pitbull', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'pitwyrm', at: [48, 9] }, { kind: 'pitwyrm', at: [52, 27] }, { kind: 'pitwyrm', at: [24, 23] }, { kind: 'pitwyrm', at: [12, 38] }, { kind: 'wendy', at: [39, 38] }],
    },
  },
  links: [
    { from: ['oakcanopy', 10, 2], to: ['oaktown', 46, 8], by: 'rope' },
    { from: ['oakcanopy', 28, 17], to: ['oaktown', 32, 3], by: 'rope' },
    { from: ['oaktown', 32, 31], to: ['oaksurface', 46, 12], by: 'rope' },
    { from: ['oaksurface', 18, 33], to: ['spidercity', 8, 38] },
    { from: ['oaksurface', 17, 7], to: ['spidercity', 7, 7], by: 'pit' },
    { from: ['oaksurface', 86, 38], to: ['wyrmwilds', 40, 8], by: 'rope' },
    { from: ['wyrmwilds', 7, 8], to: ['wetcaverns', 59, 6], by: 'pit' },
    { from: ['wyrmwilds', 24, 12], to: ['wyrmwilds', 24, 22], by: 'rope' },
    { from: ['wyrmwilds', 7, 42], to: ['serpentsea', 62, 5], by: 'rope' },
    { from: ['spidercity', 58, 8], to: ['wetcaverns', 6, 6] },
    { from: ['wetcaverns', 58, 37], to: ['serpentsea', 23, 4] },
    { from: ['serpentsea', 62, 42], to: ['trolltemple', 66, 43] },
    { from: ['trolltemple', 5, 40], to: ['undeadaltar', 8, 8] },
    { from: ['trolltemple', 5, 44], to: ['reptilepit', 5, 8] },
  ],
  quests: [
    { kind: 'oakboar', count: 6, level: 14, title: 'Boars in threes', where: 'The woods below the town', at: ['oaksurface', 24, 24],
      ask: 'New up here? Don’t lean on anything. My bow reaches most of the woods, but not the boars. They run in threes and root up the ropes. Take the rope at the south end of the walkway and bring down six.', done: 'Six. The kitchens thank you, and so do my ropes.' },
    { kind: 'scorpion', count: 5, level: 15, title: 'Under the ruin', where: 'Spider City, below the ruin in the west of the woods', at: ['oaksurface', 18, 33], lair: ['spidercity', 25, 22],
      ask: 'There’s a ruin in the west of the woods with a stair in it. The first floor down is Spider City. The spiders I can live with, but the scorpions come up at night. Five of them. Carry mugwort.', done: 'Check your boots. No, really. Check them.' },
    { kind: 'doomorc', count: 1, level: 16, title: 'DoomOrc', where: 'A glade in the south of the woods, behind a wall of trees', at: ['oaksurface', 51, 44], lair: ['oaksurface', 51, 53],
      ask: 'Half orc, half something worse, and the only other archer in Oakvael worth the name. He has a glade due south of the portal, with a wall of trees around it. There is a door in the north side. He won’t be alone.', done: 'Then I’m the best shot in Oakvael again. Don’t tell anyone how.' },
    { kind: 'cavernhob', count: 6, level: 17, title: 'The barracks', where: 'The Wet Caverns, below Spider City', at: ['spidercity', 58, 8], lair: ['wetcaverns', 35, 21],
      ask: 'The brotherhood is long dead, but nobody told its soldiers. The hobgoblins still keep their barracks in the Wet Caverns, with spectres to watch them. Six fewer, please.', done: 'They’ll have to move their beds around.' },
    { kind: 'wildwyrm', count: 2, level: 18, title: 'Silver for the wyrms', where: 'The wyrm wilderness. Down the cliff in the burnt woods, then down again', at: ['oaksurface', 86, 38], lair: ['wyrmwilds', 26, 31],
      ask: 'East, past the burnt woods, a rope goes over the cliff to a ledge, and another from there to a place where wyrms live. Steel is no use, so bring silver or a good spell. Two will do. Two is a lot.', done: 'You’re still the same size, so neither of them ate you. Good.' },
    { kind: 'cecil', count: 1, level: 18, title: 'Cecil', where: 'The island in the Serpent’s Sea', at: ['wetcaverns', 58, 37], lair: ['serpentsea', 40, 23],
      ask: 'The great serpent under the woods is called Cecil. I don’t know who asked. There’s a causeway to the island from the south shore. The bite is poison and the tail will put you on your back. Bring a blade that glows.', done: 'Cecil had it coming. Still, a name like that. I almost feel bad.' },
    { kind: 'konran', count: 1, level: 19, title: 'Konran’s long night out', where: 'The prison in the north-west of the Troll Temple', at: ['serpentsea', 62, 42], lair: ['trolltemple', 9, 6], item: { base: 'silkcloth', qty: 1 },
      ask: 'There’s an empty hut on our walkway. It’s Konran’s. He went down to the Troll Temple for the brew, and they locked him up. The prison’s in the north-west corner of their city. Get him out.', done: 'He’s home, he’s asleep, and he says this silk is for you. There’s a ninja in Leng who would do a lot for it.' },
    { kind: 'glamuzu', count: 1, level: 19, title: 'The other sheriff', where: 'The hall in the middle of the Troll Temple', at: ['serpentsea', 62, 42], lair: ['trolltemple', 36, 31],
      ask: 'The trolls have a sheriff too. Glamuzu. There’s a deputy with a crossbow, a big hall, the lot. I’m told killing him doesn’t last, but it does ruin his week. One town can’t have two of us.', done: 'I’d have liked to have seen his badge.' },
    { kind: 'larry', count: 2, prey: 'iron liches', level: 20, title: 'Larry and Harvey', where: 'Behind a door, south of the Undead Altar', at: ['trolltemple', 5, 40], lair: ['undeadaltar', 35, 41],
      ask: 'The last thing the brotherhood ever summoned was a pair of iron liches. It’s also what killed the brotherhood. We call them Larry and Harvey, so the children sleep. South of the altar, behind a door in a wall of skulls. Your weapon has to glow.', done: 'Both? Both. I’ll tell the children.' },
    { kind: 'wendy', count: 1, level: 22, title: 'Wendy, the whirlwind dragon', where: 'The far end of the Reptile Pit, below the Troll Temple', at: ['trolltemple', 5, 44], lair: ['reptilepit', 39, 38], item: { base: 'drakepotion', qty: 1 },
      ask: 'The worst name I have. Next to the stair down to the dead is another, cut by better masons. Knights dug it, to find out who was one. At the bottom is Wendy. She brings her own weather. I’d come along, but somebody has to watch the ropes.', done: 'The wind dropped, all over the woods. We heard it up here. I don’t have a word for what you are, so have this.' },
  ],
};
