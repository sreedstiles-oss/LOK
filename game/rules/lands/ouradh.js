// The Ouradh Desert: a walled town on a shrinking river, the dunes, the tombs
// and the temple that lie under them, and the well where the sun went.
//
// All of it is new and made for this game: the places, the names, the story, the
// maps, and the pictures of what they built (tools/art/). Whoever lives here has the
// original's pictures, those of the underworld of Kesmai above all: Reed's.
// Queen Ismerai would not die, and sold the desert's noon to what lay at the
// bottom of a well. The river has been shrinking since, and the dead get up.

import { plan } from './draw.js';

// ---- Tamarisk, a camp by a stream ----

// Drawn anew for Reed, a third of what it was and without a wall: a ring of tents
// round one fire, and whoever lives in them sits in front.
const TENTS = [[9, 4, 'red'], [16, 4, 'blue'], [5, 6, 'green'], [19, 6, 'purple'], [4, 10, 'red'], [4, 13, 'sand'], [5, 16, 'blue'], [8, 18, 'green'], [11, 19, 'inn'], [15, 19, 'purple'], [19, 16, 'sand'], [20, 12, 'red']];
const town = plan(29, 24, 91, 'dune');
{
  const p = town;
  p.sow('stones', 0.02, 'dune').sow('creosote', 0.02, 'dune').blob(13, 12, 6.4, 5.8, 'trodden', 0.04).road([[13, 1], [13, 8]], 2, 'trodden', 0.05);
  // The stream: narrow enough to jump, if one were ten years younger.
  p.road([[25, 1], [24, 6], [25, 11], [24, 16], [26, 22]], 5, 'grass').sow('palm', 0.12, 'grass').sow('reeds', 0.04, 'grass').road([[25, 1], [24, 6], [25, 11], [24, 16], [26, 22]], 2, 'lake');
  p.box(18, 10, 21, 10, 'trodden').box(22, 10, 24, 10, 'planks');
  for (const [x, y, cloth] of TENTS) for (let r = 0; r < 2; r++) for (let c = 0; c < (cloth === 'inn' ? 3 : 2); c++) p.put(`tent${cloth}${c},${r}`, [x + c, y + r]);
  p.put('campfire', [13, 12]).put('rug', [11, 11], [11, 13], [15, 13]).put('camppot', [14, 11]);
  p.put('anvil', [11, 5]).put('barrel', [8, 5], [18, 5], [6, 15]).put('trainingpost', [6, 9]).put('cask', [10, 20], [14, 20]).put('table', [10, 19]).put('brazier', [17, 20], [7, 17]);
  p.put('palm', [3, 8], [11, 2], [16, 2], [3, 19], [22, 19], [21, 4]);
  p.edge('cliff').put('clear', [13, 1], [14, 1]);
  // The north side breaks off above the river. A rope goes down from the second cell of the brink.
  for (let i = 0; i < 4; i++) p.put(`drop${i},0`, [12 + i, 0]).put(`drop${i},1`, [12 + i, 1]).put(`brink${i}`, [12 + i, 2]);
}

// ---- the river, north of the town ----

const river = plan(92, 58, 92, 'dune');
{
  const p = river;
  p.sow('creosote', 0.03, 'dune').sow('stones', 0.03, 'dune');
  p.road([[2, 30], [20, 24], [40, 30], [60, 24], [74, 34], [89, 30]], 17, 'grass').sow('palm', 0.12, 'grass').sow('reeds', 0.03, 'grass');
  p.road([[1, 30], [20, 24], [40, 30], [60, 24], [74, 34], [90, 30]], 9, 'water');
  p.blob(74, 34, 11, 8, 'water', 0.08).blob(74, 33, 6, 4, 'mud', 0.04).put('reeds', [70, 31], [79, 34], [72, 36]).blob(30, 27, 3, 2, 'mud', 0.05).blob(50, 26, 3, 2, 'mud', 0.05);
  // Two ways over: the old bridge, and a ford of mud banks.
  p.box(23, 17, 25, 35, 'paving').put('noonpillar', [22, 17], [26, 17], [22, 35], [26, 35]);
  p.box(56, 18, 58, 32, 'mud').box(74, 27, 75, 33, 'mud').box(73, 22, 76, 28, 'mud');
  // The raiders' camp on the north bank.
  p.blob(46, 9, 13, 5, 'dune', 0.08).put('campfire', [42, 9], [50, 8]).put('rug', [40, 7], [41, 7], [47, 11], [48, 11], [52, 10]).put('barrel', [38, 10], [54, 7], [55, 7]);
  p.road([[6, 52], [14, 46], [24, 40], [24, 35]], 2, 'slabs', 0.05).road([[24, 17], [36, 12], [46, 9], [64, 12], [84, 6]], 2, 'slabs', 0.08).road([[57, 33], [57, 40], [24, 40]], 2, 'slabs', 0.05).road([[74, 22], [72, 12]], 2, 'dune');
  p.sow('cliff', 0.03, 'dune', [2, 2, 89, 6]).box(3, 49, 9, 55, 'dune').box(80, 3, 88, 9, 'dune').put('statue', [81, 4], [88, 9]).edge('cliff');
  // The foot of the cliff under Tamarisk, where the rope comes down.
  p.box(3, 50, 9, 51, 'cliff');
}

// ---- the dunes ----

const dunes = plan(84, 60, 93, 'dune');
{
  const p = dunes;
  p.sow('cliff', 0.02, 'dune').sow('stones', 0.02, 'dune').sow('bones', 0.012, 'dune').sow('creosote', 0.015, 'dune');
  for (const [x, y, w, h] of [[22, 40, 5, 4], [36, 50, 6, 3], [44, 34, 5, 5], [30, 22, 6, 4], [64, 46, 7, 4], [72, 26, 4, 5], [12, 28, 4, 4], [52, 8, 6, 3]]) p.blob(x, y, w, h, 'quicksand', 0.12);
  // What still sticks out of an older town.
  p.house(38, 40, 48, 47, 'noon', 'paving', { gaps: [[38, 43], [38, 44], [43, 40], [44, 40], [48, 46], [41, 47], [42, 47]] }).put('statue', [41, 42]).put('rubble', [45, 45], [40, 45], [46, 42]);
  p.house(62, 34, 70, 40, 'noon', 'paving', { gaps: [[62, 37], [65, 34], [66, 34], [70, 39], [67, 40], [68, 40]] }).put('rubble', [64, 36], [68, 38]).put('obelisk', [58, 37], [74, 37], [20, 48], [34, 30]);
  // Thessk's bowl: nothing grows there, and nothing stands.
  p.blob(58, 20, 11, 8, 'dune', 0.05).sow('bones', 0.06, 'dune', [48, 13, 68, 27]);
  // The cliff in the north-west, and the door in it.
  p.box(1, 1, 24, 6, 'cliff').box(9, 6, 19, 13, 'paving').put('statue', [10, 8], [18, 8], [10, 12], [18, 12]).box(12, 5, 16, 7, 'paving').wall('noon', [11, 4, 17, 4], [11, 5, 11, 7], [17, 5, 17, 7]);
  p.road([[6, 54], [14, 46], [28, 34], [40, 26], [48, 22]], 3, 'dune').road([[28, 34], [18, 22], [14, 12]], 3, 'dune').road([[68, 18], [76, 10], [78, 8]], 3, 'dune').road([[40, 26], [52, 38], [64, 50]], 3, 'dune').road([[52, 38], [76, 34], [78, 8]], 3, 'dune');
  p.box(3, 50, 10, 57, 'dune').box(74, 4, 81, 12, 'dune').put('obelisk', [75, 5], [81, 5]).edge('cliff');
}

// ---- the embalmers' tombs ----

// Drawn anew for Reed: one narrow passage that winds from the stair to the
// workshop, with small tombs off it. Three of them have a second door, so whoever
// goes through the dead has a shorter way than whoever goes round them.
const TOMBS = [ // walls and all, then the doors, then what lies inside
  [[16, 3, 22, 8], [[16, 6]], [[18, 5], [20, 5]]],
  [[7, 8, 11, 11], [[9, 8]], [[10, 10]]],
  [[8, 14, 14, 18], [[11, 14]], [[9, 16], [13, 16]]],
  [[15, 10, 19, 15], [[15, 12], [19, 13]], [[17, 11]]],
  [[1, 14, 4, 18], [[4, 16]], [[2, 17]]],
  [[3, 22, 10, 27], [[8, 22], [10, 25]], [[5, 24], [5, 26], [8, 26]]],
  [[14, 20, 17, 24], [[17, 21]], [[15, 23]]],
  [[23, 20, 29, 25], [[23, 23], [28, 20]], [[25, 21], [27, 24]]],
  [[30, 10, 35, 15], [[30, 13]], [[33, 11], [33, 14]]],
  [[23, 12, 26, 16], [[26, 14]], [[24, 13]]],
  [[25, 2, 32, 8], [[28, 8]], [[27, 4], [30, 4], [30, 6]]],
  [[15, 29, 21, 33], [[18, 29]], [[16, 32], [20, 32]]],
  [[7, 29, 13, 33], [[12, 29]], [[9, 31]]],
  [[37, 18, 43, 23], [[37, 21]], [[40, 19], [41, 22]]],
];
const tombs = plan(46, 44, 94, 'paving', 'cliff');
{
  const p = tombs;
  p.box(3, 3, 8, 7, 'paving');
  p.road([[7, 6], [13, 6], [13, 12], [5, 12], [5, 19], [12, 19], [12, 26], [20, 26], [20, 21], [18, 21], [18, 17], [21, 17], [21, 10], [27, 10], [27, 17], [34, 17], [34, 22], [32, 22], [32, 26]], 2, 'paving');
  p.box(32, 25, 33, 28, 'paving');
  for (const [[x0, y0, x1, y1], doors, lids] of TOMBS) p.house(x0, y0, x1, y1, 'noon', 'paving', { doors }).put('sarcophagus', ...lids);
  p.put('clear', [15, 6], [20, 13], [8, 21], [11, 25], [22, 23], [28, 19], [29, 13], [28, 9], [18, 28], [12, 28], [36, 21]);
  // The workshop, at the end of all of it.
  p.house(26, 28, 44, 42, 'noon', 'paving', { doors: [[32, 28], [33, 28]] }).box(31, 32, 39, 38, 'mosaic');
  p.put('noonpillar', [29, 31], [41, 31], [29, 39], [41, 39]).put('sarcophagus', [36, 29], [38, 29], [40, 29]).put('table', [43, 33], [43, 36]).put('shelf', [27, 29], [28, 29], [29, 29]).put('brazier', [27, 41], [43, 41], [43, 29]);
  p.sow('bones', 0.03, 'paving').sow('stain', 0.02, 'paving').sow('web', 0.012, 'paving').put('brazier', [3, 3], [8, 3], [14, 13], [5, 20], [21, 27], [21, 10]).edge('cliff');
}

// ---- the Temple of Noon ----

// Drawn anew for Reed: a sphinx with the queen's face, half out of the sand, and a
// door in her breast. The avenue runs up to it between her paws. Inside her there
// are four small rooms and the Doorkeeper.
const SPHINX = { x: 9, y: 31 }; // where her picture begins (tools/art/sphinx.mjs)
const CHAMBERS = [ // walls and all, then the doors
  [[9, 23, 19, 29], [[9, 26], [19, 25]]], // where one comes in
  [[2, 18, 9, 29], [[9, 26], [9, 20], [7, 18]]], // the statues that were not needed yet
  [[9, 18, 19, 23], [[9, 20], [19, 21]]], // the priests' desks
  [[19, 18, 28, 29], [[19, 25], [19, 21], [21, 18]]], // the last garden
];
const inner = ([x0, y0, x1, y1]) => [x0 + 1, y0 + 1, x1 - 1, y1 - 1];

const temple = plan(31, 49, 95, 'dune', 'cliff');
{
  const p = temple;
  for (const [box] of CHAMBERS) p.house(...box, 'noon', 'paving');
  p.house(4, 2, 24, 18, 'noon', 'paving').box(7, 5, 21, 15, 'mosaic').box(13, 3, 15, 4, 'mosaic');
  for (const [, doors] of CHAMBERS) p.doors('noon', ...doors);
  // The Doorkeeper's room, and the inner doors behind it.
  p.put('noonpillar', [6, 6], [22, 6], [6, 15], [22, 15]).put('brazier', [5, 3], [23, 3], [5, 17], [23, 17]);
  p.box(13, 24, 15, 28, 'slabs').put('brazier', [10, 24], [18, 24]).put('statue', [11, 28], [17, 28]);
  p.put('statue', [4, 20], [4, 23], [4, 26], [7, 22], [7, 24], [7, 28]).put('sunaltar', [3, 28]);
  p.put('table', [11, 20], [14, 20], [17, 20]).put('shelf', [11, 19], [12, 19], [13, 19], [15, 19], [16, 19]).put('brazier', [10, 22]);
  p.box(22, 21, 26, 26, 'grass').blob(24, 24, 1.5, 1.5, 'lake', 0.05).put('palm', [22, 21], [26, 22], [22, 26], [26, 26]).put('sunaltar', [26, 19]).put('sarcophagus', [21, 28], [25, 28]);
  // Before her: a hollow in the cliffs, swept clean by the wind.
  p.blob(14, 41, 12, 6, 'dune', 0.08).box(8, 38, 20, 46, 'dune').box(2, 44, 10, 47, 'dune');
  p.sow('stones', 0.04, 'dune').sow('creosote', 0.04, 'dune').box(9, 30, 19, 30, 'cliff').box(9, 31, 19, 42, 'dune');
  p.road([[3, 46], [14, 46]], 2, 'slabs', 0.05).box(13, 38, 15, 47, 'slabs').put('obelisk', [11, 45], [17, 45]).put('palm', [6, 41], [23, 39], [24, 44], [5, 44]).put('statue', [21, 46]).put('rubble', [12, 39], [16, 41]);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 11; x++) if (y < 7 || x < 3 || x > 7) p.put(`sphinx${x},${y}`, [SPHINX.x + x, SPHINX.y + y]);
  p.edge('cliff');
}

// ---- the queen's halls ----

// The carpet shows the way she was carried: round two corners, not straight in.
const HALLS = [
  [[12, 33, 21, 38], [[12, 35], [21, 35]]], // the foot of the stair
  [[21, 29, 31, 38], [[21, 35], [27, 29]]], // where the guards sleep
  [[21, 22, 33, 29], [[27, 29], [21, 27], [30, 22]]], // the wardrobe
  [[21, 16, 33, 22], [[30, 22], [21, 19], [25, 16]]], // the last door but one
  [[3, 30, 12, 38], [[12, 35], [6, 30]]], // the desks
  [[3, 22, 12, 30], [[6, 30], [12, 26], [7, 22]]], // the archive
  [[12, 23, 21, 33], [[12, 26], [21, 27], [17, 23]]], // the hall of pillars
  [[12, 16, 21, 23], [[17, 23], [21, 19], [14, 16]]], // the offerings
  [[3, 16, 12, 22], [[7, 22]]], // the contract
];
const halls = plan(36, 41, 96, 'mosaic', 'cliff');
{
  const p = halls;
  for (const [box] of HALLS) p.house(...box, 'noon', 'paving');
  p.house(9, 2, 27, 16, 'noon', 'paving').box(12, 5, 24, 13, 'mosaic');
  for (const [, doors] of HALLS) p.doors('noon', ...doors);
  p.box(17, 35, 20, 36, 'carpet').box(22, 34, 27, 35, 'carpet').box(26, 30, 27, 33, 'carpet').box(26, 25, 27, 28, 'carpet').box(28, 25, 30, 26, 'carpet').box(29, 23, 30, 24, 'carpet').box(29, 19, 30, 21, 'carpet').box(25, 18, 28, 19, 'carpet').box(24, 17, 25, 17, 'carpet').box(24, 14, 25, 15, 'carpet');
  p.put('cot', [23, 31], [23, 33], [30, 31], [30, 33], [23, 37], [26, 37], [29, 37]);
  p.put('shelf', [22, 23], [23, 23], [24, 23], [25, 23]).put('rug', [23, 25], [24, 25]).put('table', [31, 27]);
  p.put('brazier', [32, 17], [22, 21], [20, 17], [13, 37], [4, 29]).put('statue', [27, 21], [32, 20]);
  p.put('table', [5, 32], [8, 32], [5, 35], [8, 35], [10, 33]).put('shelf', [4, 37], [5, 37], [6, 37], [7, 37]);
  p.put('shelf', [4, 24], [5, 24], [9, 24], [10, 24], [4, 27], [5, 27], [8, 27], [9, 27]);
  p.put('noonpillar', [14, 25], [19, 25], [14, 31], [19, 31]).put('sarcophagus', [16, 28], [16, 30]);
  p.put('barrel', [13, 21], [13, 22], [19, 22], [20, 22]).put('cask', [13, 18]).put('table', [17, 19]);
  p.put('sunaltar', [5, 18]).put('brazier', [4, 17], [11, 17]).put('rug', [7, 18], [8, 18]);
  p.put('noonpillar', [11, 4], [25, 4], [11, 14], [22, 14]).put('brazier', [10, 3], [26, 3], [15, 3], [22, 3]).edge('cliff');
}

// ---- the pit of darkness, and the bottom of it ----

// Cracks in black glass, two or three squares wide, that open into small hollows.
const HOLLOWS = [[15, 5], [23, 11], [13, 14], [5, 20], [14, 22], [25, 20], [33, 7], [38, 16], [32, 26], [20, 30], [7, 30], [11, 38], [28, 37], [38, 33]];
const CRACKS = [[[6, 6], 0], [[6, 6], 2], [0, 1], [1, 6], [6, 7], [7, 8], [1, 5], [2, 3], [3, 4], [2, 4], [4, 5], [3, 10], [10, 11], [10, 9], [4, 9], [9, 12], [5, 8], [8, 13], [11, 12], [12, 13]];
const pit = plan(45, 43, 97, 'unlit', 'blackrock');
{
  const p = pit, spot = (n) => (Array.isArray(n) ? n : HOLLOWS[n]);
  for (const [a, b] of CRACKS) p.road([spot(a), spot(b)], 2, 'unlit', 0.12);
  HOLLOWS.forEach(([x, y], n) => p.blob(x, y, n % 3 ? 2.4 : 3.2, n % 2 ? 2 : 2.6, 'unlit', 0.12));
  p.box(4, 4, 8, 8, 'unlit').box(37, 35, 41, 39, 'unlit').sow('stain', 0.02, 'unlit').sow('bones', 0.05, 'unlit');
  // Whoever went down before left fires. Some of them still burn.
  p.put('brazier', [8, 4], [24, 11], [5, 21], [32, 25], [28, 38], [41, 35]).edge('blackrock');
}

const bottom = plan(50, 48, 98, 'unlit', 'blackrock');
{
  const p = bottom;
  p.blob(25, 20, 19, 16, 'unlit', 0.03).box(22, 34, 28, 44, 'unlit').blob(25, 19, 5, 4, 'mosaic', 0);
  p.put('noonpillar', [14, 12], [36, 12], [14, 27], [36, 27]).put('rubble', [18, 9], [33, 30], [11, 20]).put('bones', [39, 19], [20, 31], [30, 8]).edge('blackrock');
}

export default {
  id: 'ouradh', name: 'The Ouradh Desert', rose: 'Compass Rose (unaligned)', home: ['tamarisk', 13, 14], giver: 'dalma', call: 'the harbour mistress',
  find: 'Dalma, the harbour mistress, stands by the fire in Tamarisk with a list.',
  offer: 'This is the list. It’s all one trouble, really, if you follow it far enough down. Take the lot, and cross them off as they come.',
  over: 'It’s noon. Real noon. Nobody knows where to stand. I’ve got a harbour with water in it, and no idea how to run one. Go and get some shade, you’ve earned it.',
  levels: {
    tamarisk: {
      name: 'Tamarisk', plan: town, slot: [76, 56], redrawn: true, safe: [[1, 3, 27, 22]],
      portals: [{ id: 'tamarisk', name: 'Tamarisk', at: [13, 8], town: true }],
      npcs: [
        { id: 'dalma', name: 'Dalma, the harbour mistress', sprite: 176, at: [15, 10], front: [14, 10], role: 'bounties' },
        { id: 'sunjeweler', name: 'The golden jeweler', sprite: 180, gilded: true, at: [18, 8], front: [17, 8], role: 'jeweler' },
        { id: 'sunarms', name: 'The coppersmith', sprite: 177, at: [10, 6], front: [10, 8], role: 'shop', stock: 'armoury', deep: 35 },
        { id: 'sunbows', name: 'The bowyer', sprite: 172, at: [7, 8], front: [9, 8], role: 'shop', stock: 'bows', deep: 35 },
        { id: 'sungym', name: 'The old campaigner', sprite: 177, at: [6, 11], front: [7, 11], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow', 'hand'], says: 'Everything out there is patient. So hit first, and then hit again, and don’t stop to admire it.' },
        { id: 'sunhunter', name: 'Tarek of the dunes', sprite: 2008, at: [12, 13], front: [12, 12], role: 'train', skills: ['bow'], only: ['hunter'],
          says: 'The sun never moves here, so you have no excuse. Know where your shadow falls, and shoot from the far end of it.', refuse: 'I teach those who hunt. You want the campaigner, by the wall.' },
        { id: 'sunlockers', name: 'Your locker', sprite: 178, at: [18, 17], front: [17, 16], role: 'locker' },
        { id: 'sunthief', name: 'The night porter', sprite: 172, at: [19, 15], front: [18, 15], role: 'train', skills: ['magic', 'dagger', 'bow'], only: ['thief'], says: 'No shadows at midday, they say. We haven’t had a midday in years. Good for business.', refuse: 'I carry bags. At night. That’s all there is to it.' },
        { id: 'suninn', name: 'The innkeeper', sprite: 170, at: [12, 18], front: [12, 17], role: 'rest', words: 'It’s always late afternoon here. You stop noticing. The beds are good for that, at least: you can call it night whenever you like.' },
        { id: 'sunherbs', name: 'The apothecary', sprite: 178, at: [9, 17], front: [9, 15], role: 'shop', stock: 'potions' },
        { id: 'sunfurs', name: 'The tentmaker', sprite: 177, at: [6, 14], front: [8, 14], role: 'shop', stock: 'hides', deep: 35 },
        { id: 'sunwizard', name: 'The stargazer', sprite: 180, at: [7, 16], front: [8, 16], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'], says: 'I came to study the sun, and somebody took it. You may as well learn something while I wait.', refuse: 'You want the campaigner, two tents along. He’ll shout. You’ll like it.' },
        { id: 'glassmaker', name: 'Sefa the glassmaker', sprite: 170, at: [15, 18], front: [15, 17], role: 'favour',
          trade: { needs: ['blackglass', 'sunshard'], gives: { base: 'noonlantern' }, label: 'Give the black glass and the splinter', done: 'The Noon Lantern is yours. Wear it as an amulet.',
            lacking: 'I can make a lamp that burns in the pit, where no other does. It wants glass from down there, the crawlers carry it in their backs. And it wants a splinter of old noon to burn. The queen’s guards wear one each. Bring me both.',
            words: 'Don’t look at it while I join them. I said don’t look. There. It’s only a little noon, but it’s real, and it’ll show you the floor.' } },
        { id: 'sunhealer', name: 'The healer', sprite: 178, at: [19, 13], front: [18, 13], role: 'heal' },
        { id: 'sunpriest', name: 'The last honest priest', sprite: 180, at: [19, 11], front: [18, 11], role: 'train', skills: ['magic'], only: ['thaum'], says: 'We used to pray at noon. Now I just pray, and keep an eye on the sky.', refuse: 'I teach those who pray. The healer beside me sees to everyone, and swears less.' },
        { id: 'haru', name: 'Haru the ferryman', sprite: 172, at: [23, 10], front: [22, 10], role: 'favour',
          trade: { needs: ['riverheart'], once: true, label: 'Give the river’s heart', done: 'Your health is 30 higher, for good, and your mana too if you have any.',
            lacking: 'The river had a heart, my grandmother said, a green stone as big as a fist. Then something old and patient swallowed it. If you ever cut that something open, bring me what you find. I know what to do with it.',
            words: 'That’s it. Hold it under. Now drink. All of it. My grandmother did this, and she rowed until she was ninety, and then she walked.', after: 'You can feel it, can’t you? Like a current. Don’t fight it.' } },
        { id: 'sunsage', name: 'The water carrier', sprite: 177, at: [16, 6], front: [16, 7], role: 'advice', tips: [
          'The path goes north out of the camp. The river first, then the dunes, then the temple.',
          'If the sand has rings in it, walk round. It won’t swallow you, but it’ll hold your ankles while something else does.',
          'Boots that fall like a feather don’t sink either. Nor do thieves.',
          'The tombs are behind the door in the cliff, in the north-west of the dunes.',
          'Not every statue in the temple is a statue. There’s no way to tell. I’ve asked.',
          'The queen’s light goes round like the hand of a clock. Walk ahead of it, or let it pass and step in behind.',
          'When the thing in the well goes dark, everything it can see burns, except where a little light falls. Get to the light.',
          'Down in the pit you’ll see five paces, if that. Sefa, beside the inn’s tent, makes a lamp for it.',
          'Old Patience lies on the mud in the wide part of the river. There’s a bar of mud on the north side that you can walk.',
          'The worm feels your steps. When the sand goes still, move.',
        ] },
      ],
      critters: [[184, 22, 7, 2], [184, 23, 17, 2], [184, 5, 21, 3], [178, 11, 9, 3], [177, 15, 15, 3]],
    },
    sennriver: {
      name: 'The river Senn', plan: river,
      spawns: [
        { box: [2, 18, 60, 40], packs: 12, kinds: [['senncroc', 3, 1, 1], ['sandcobra', 1, 1, 2]] },
        { box: [2, 18, 88, 42], packs: 10, water: true, kinds: [['senncroc', 3, 1, 1], ['sennhippo', 3, 1, 1]] },
        { box: [28, 3, 78, 16], packs: 11, kinds: [['raider', 3, 2, 3], ['raiderbow', 2, 1, 3], ['sandcaller', 1.5, 1, 1]] },
        { box: [10, 40, 88, 55], packs: 8, kinds: [['jackal', 3, 2, 3], ['raider', 1, 1, 2]] },
      ],
      bosses: [{ kind: 'patience', at: [74, 33] }],
    },
    ouradhdunes: {
      name: 'The dunes', plan: dunes, weather: 'sand',
      portals: [{ id: 'ouradhdunes', name: 'The door in the cliff', at: [14, 14], hidden: true }],
      spawns: [
        { box: [10, 16, 50, 57], packs: 17, kinds: [['jackal', 3, 2, 3], ['sandcobra', 2, 1, 2], ['glassscorpion', 3, 1, 1], ['sandling', 2, 1, 1]] },
        { box: [44, 26, 81, 57], packs: 12, kinds: [['jackal', 2, 2, 3], ['glassscorpion', 3, 1, 1], ['sandling', 2, 1, 1], ['raiderbow', 1, 1, 3]] },
      ],
      bosses: [{ kind: 'thessk', at: [58, 20] }],
    },
    ouradhtombs: {
      name: 'The embalmers’ tombs', dark: true, plan: tombs, slot: [68, 54], redrawn: true,
      spawns: [
        // Somebody in every tomb, and more of them out for a walk.
        ...TOMBS.map(([[x0, y0, x1, y1]], n) => ({ box: [x0 + 1, y0 + 1, x1 - 1, y1 - 1], packs: x1 - x0 > 5 ? 2 : 1, kinds: n % 4 === 3 ? [['glassscorpion', 1, 1, 1]] : [['wrapped', 3, 1, 2], ['tombbow', 1.5, 1, 3]] })),
        { box: [4, 11, 14, 28], packs: 4, kinds: [['wrapped', 4, 1, 2], ['tombbow', 1.5, 1, 3], ['sandcobra', 1, 1, 2], ['glassscorpion', 1, 1, 1]] },
        { box: [18, 9, 36, 27], packs: 6, kinds: [['wrapped', 4, 1, 2], ['tombbow', 2, 1, 3]] },
      ],
      bosses: [{ kind: 'odrun', at: [35, 35] }],
    },
    noontemple: {
      name: 'The Temple of Noon', plan: temple, slot: [84, 62], redrawn: true,
      portals: [{ id: 'noontemple', name: 'The Temple of Noon', at: [22, 43], hidden: true }],
      spawns: [
        { box: [11, 41, 25, 47], packs: 2, kinds: [['jackal', 1, 2, 3]] },
        { box: [12, 39, 16, 44], packs: 1, kinds: [['wakingstatue', 1, 1, 1]] },
        { box: inner(CHAMBERS[1][0]), packs: 5, kinds: [['wakingstatue', 1, 1, 1]] },
        { box: inner(CHAMBERS[2][0]), packs: 3, kinds: [['noonpriest', 1, 1, 2]] },
        { box: inner(CHAMBERS[3][0]), packs: 5, kinds: [['noonguard', 3, 1, 2], ['noonbow', 1.5, 2, 3], ['noonpriest', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'doorkeeper', at: [14, 11] }],
    },
    queenshalls: {
      name: 'The queen’s halls', dark: true, tint: 'rgba(255, 190, 60, .07)', plan: halls, slot: [52, 52], redrawn: true,
      // Nobody waits at the foot of the stair, and the priests are at their desks.
      spawns: HALLS.slice(1).map(([box], n) => ({ box: inner(box), packs: 2, kinds: [3, 4, 7].includes(n) ? [['noonpriest', 3, 1, 2], ['noonguard', 1, 1, 2]] : [['noonguard', 3, 1, 2], ['noonbow', 2, 1, 3], ['noonpriest', 1.5, 1, 1]] })),
      bosses: [{ kind: 'ismerai', at: [18, 9] }],
    },
    darkpit: {
      name: 'The pit of darkness', dark: true, gloom: true, tint: 'rgba(40, 14, 90, .2)', plan: pit, slot: [60, 60], redrawn: true, safe: [[4, 4, 8, 8]],
      portals: [{ id: 'darkpit', name: 'The pit of darkness', at: [5, 7], hidden: true }],
      spawns: [
        ...HOLLOWS.map(([x, y], n) => ({ box: [x - 2, y - 2, x + 2, y + 2], packs: n % 3 ? 1 : 2, kinds: [['unlit', 4, 1, 1], ['creeper', 3, 1, 1], ['unlitbow', 1.5, 1, 3]] })),
        { box: [10, 10, 42, 40], packs: 12, kinds: [['unlit', 3, 1, 1], ['creeper', 3, 1, 1], ['unlitbow', 1, 1, 3]] },
      ],
    },
    wellbottom: {
      name: 'The bottom of the well', dark: true, tint: 'rgba(40, 14, 90, .16)', plan: bottom,
      portals: [{ id: 'wellgate', name: 'The light at the bottom of the well', at: [25, 8], hidden: true, only: 'trialcamp', after: 'ouradh' }],
      bosses: [{ kind: 'hollowsun', at: [25, 19] }],
    },
  },
  links: [
    { from: ['tamarisk', 13, 2], to: ['sennriver', 6, 52], by: 'cliff' },
    { from: ['sennriver', 85, 6], to: ['ouradhdunes', 6, 54], by: 'sandhole' },
    { from: ['ouradhdunes', 14, 6], to: ['ouradhtombs', 5, 5] },
    { from: ['ouradhdunes', 78, 7], to: ['noontemple', 3, 46], by: 'sandhole' },
    { from: ['noontemple', 14, 37], to: ['noontemple', 14, 28], by: 'sphinx' },
    { from: ['noontemple', 14, 3], to: ['queenshalls', 17, 37] },
    { from: ['queenshalls', 18, 4], to: ['darkpit', 7, 7], by: 'blackpitwest' },
    { from: ['queenshalls', 19, 4], to: ['darkpit', 7, 7], by: 'blackpit', only: 'down' },
    { from: ['darkpit', 39, 37], to: ['wellbottom', 25, 42], by: 'pit' },
  ],
  quests: [
    { kind: 'senncroc', count: 4, level: 35, title: 'Low water', where: 'The river Senn, north of the camp', at: ['tamarisk', 13, 2], lair: ['sennriver', 30, 27],
      ask: 'I’m the harbour mistress. That’s the harbour, the brown bit. The river drops a hand’s width every year, and the crocodiles don’t drop with it, so they’re all in what’s left. Follow the stream north to the Senn and make some room. Four.', done: 'The ferry got across without losing an oar. First time since spring.' },
    { kind: 'raider', count: 5, level: 35, title: 'People who take water', where: 'The camp on the north bank of the Senn', at: ['sennriver', 24, 40], lair: ['sennriver', 46, 9],
      ask: 'There’s a camp on the north bank, over the old bridge. They used to sell us dates. Now they stop the caravans for the water skins and leave the gold. That’s how you know it’s bad. Five of them.', done: 'I sent the water back up to their children. Don’t tell the council.' },
    { kind: 'patience', count: 1, level: 36, title: 'Old Patience', where: 'The mud island where the Senn is widest, in the east', at: ['sennriver', 57, 36], lair: ['sennriver', 74, 33],
      ask: 'The biggest of the crocodiles is called Old Patience. My grandfather pointed her out to me when I was four, and she was in the same place then. She lies on the mud in the wide water, and waits. When she goes under, don’t stay where you are.', done: 'I’m a little sorry, you know. She was the only one here older than the trouble.' },
    { kind: 'jackal', count: 5, level: 36, title: 'What follows the caravans', where: 'The dunes, past the river', at: ['sennriver', 85, 6], lair: ['ouradhdunes', 20, 36],
      ask: 'The road east goes through the dunes, and jackals go along it behind anyone who limps. Five. Mind the sand with rings in it, and mind the wind. I’d say mind the sun, but that’s rather the problem.', done: 'A caravan came in this morning with everybody it started with. We had to look for extra cups.' },
    { kind: 'thessk', count: 1, level: 36, title: 'The thing under the road', where: 'The bare bowl in the north of the dunes', at: ['ouradhdunes', 6, 54], lair: ['ouradhdunes', 58, 20],
      ask: 'In the north of the dunes there’s a bowl where nothing grows. The road used to cross it. Thessk hears feet, and comes up under them. She can’t hear you if you’re not there any more, so don’t be.', done: 'They’ve measured the skin, and it’s going to be the new market roof.' },
    { kind: 'wrapped', count: 5, prey: 'wrapped dead', level: 37, title: 'The door in the cliff', where: 'The embalmers’ tombs, in the north-west of the dunes', at: ['ouradhdunes', 14, 6], lair: ['ouradhtombs', 7, 24],
      ask: 'We bury our dead in the cliff, wrapped and labelled. Lately they come back out, and they don’t want anything, they just walk towards the temple. The door’s in the north-west of the dunes. Put five of them back to rest. Gently, if there’s a way. There isn’t.', done: 'One of the labels said Dalma. A great-aunt. She’d have liked you.' },
    { kind: 'odrun', count: 1, level: 37, title: 'Master Odrun', where: 'The workshop at the far end of the tombs', at: ['ouradhdunes', 14, 6], lair: ['ouradhtombs', 35, 35],
      ask: 'Somebody is waking the dead in those tombs, and there’s only ever been one embalmer. Master Odrun did the queen’s mother, and the queen’s grandmother, so do that sum. He works at the far end of the tombs. When he calls his patients, see to them first, because they’re what holds him up.', done: 'His ledger’s here. The last page is an order for the queen, and he’s written “not collected”.' },
    { kind: 'wakingstatue', count: 4, level: 37, title: 'The queen’s statues', where: 'Inside the sphinx of the Temple of Noon, east of the dunes', at: ['ouradhdunes', 78, 7], lair: ['noontemple', 5, 24],
      ask: 'We buried Queen Ismerai ninety years ago, or thought we did. Her temple’s past the dunes: a sphinx with her face on it, she wasn’t shy. The door’s between the paws. There are statues in there, and some of them have started standing guard again. Four of the ones that move, please. Leave the others, they’re listed.', done: 'You broke only the right ones? I’m impressed. I’d have panicked and done the lot.' },
    { kind: 'doorkeeper', count: 1, level: 38, title: 'The Doorkeeper', where: 'Before the inner doors of the Temple of Noon', at: ['noontemple', 14, 38], lair: ['noontemple', 14, 11],
      ask: 'The way in to the queen is at the far end of the sphinx, and in front of it is the Doorkeeper. They built it round a door, so that nobody could get through without asking. It was meant to ask three questions. It’s down to none.', done: 'What was behind the door in its chest? Another door? Well, of course.' },
    { kind: 'noonpriest', count: 4, level: 38, title: 'Those who signed', where: 'The Temple of Noon, and the queen’s halls below it', at: ['noontemple', 14, 3], lair: ['queenshalls', 7, 34],
      ask: 'Ninety years ago the queen was dying, and there was something at the bottom of the temple well that buys things. She sold it noon. The whole desert’s noon, for ever, and it wasn’t hers. Her priests witnessed it. Four of those are still at their desks.', done: 'I found the contract. It’s very short. The bad ones are.' },
    { kind: 'ismerai', count: 1, level: 39, title: 'Queen Ismerai', where: 'The queen’s halls, under the Temple of Noon', at: ['noontemple', 14, 3], lair: ['queenshalls', 18, 9],
      ask: 'It all comes back to Queen Ismerai, who should have been dead these ninety years. She keeps the last of the light for herself, and it goes round her like the hand of a sundial. Walk with it, not into it. She’ll look like more than one person. She was always like that, my grandfather said.', done: 'It’s done, then. Ninety years. I thought I’d feel more like cheering. I’ll sit down for a bit, I think.' },
    { kind: 'unlit', count: 4, prey: 'unlit', level: 39, title: 'The pit of darkness', where: 'Down the black pit in the queen’s hall', at: ['queenshalls', 18, 4], lair: ['darkpit', 32, 27],
      ask: 'The queen only sold our noon. Somebody still has it. At the back of her hall the floor has fallen in round the old well, and it’s a long way down. The ones who fell in before you are still walking about, and you won’t see them until they’re next to you. See Sefa about a lamp. Then four of them.', done: 'You’ve got dark on your sleeves. No, it doesn’t brush off. Give it a day.' },
    { kind: 'hollowsun', count: 1, level: 40, title: 'The Hollow Sun', where: 'The bottom of the well', at: ['darkpit', 39, 37], lair: ['wellbottom', 25, 19], item: { base: 'drakepotion', qty: 3 },
      ask: 'The one who bought our noon is at the bottom of the well, with all of it in its belly. A sun with the middle gone. When it shuts its eyes, get to wherever there’s a scrap of light, and I mean run. I’ve had the ferry painted, and a date set for the harbour fair. So you’ll have to come back.', done: 'Look at the ground. Look at it! No shadows. They’re all standing in the square with no shadows, laughing like idiots. Somebody’s crying. It’s me. Take this, before I give you the harbour.' },
  ],
};
