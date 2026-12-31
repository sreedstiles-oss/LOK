// Axe Glacier: a town at the foot of a frozen waterfall, and the climb from
// there, ledge by ledge, to the three lairs at the top.
//
// From players' descriptions: the ledges and what is on each, who lives where,
// what the ice does to bare feet, the lairs and most of what their owners
// carry. New: every map, the bounties, and the teleporter in the town. Left
// out: forges that open only at night to a moonstone ring, and the castle gate
// that opens only to an axe.

import { plan } from './draw.js';

// ---- the town, Sun Lake and the south-west caverns ----

const town = plan(80, 52, 51, 'snow');
{
  const p = town;
  p.sow('snowpine', 0.05, 'snow').sow('stones', 0.02, 'snow');
  // The cliff, and the frozen waterfall that comes down it into the lake.
  p.box(0, 0, 79, 6, 'greyrock').box(14, 0, 24, 8, 'ice').box(16, 7, 24, 12, 'ice').blob(20, 21, 11, 8, 'lake', 0.12).road([[20, 28], [27, 38], [33, 51]], 3, 'water', 0.12);
  p.box(8, 7, 13, 11, 'snow').box(30, 7, 35, 11, 'snow').box(25, 7, 29, 12, 'snow').box(26, 32, 28, 33, 'snow');
  // The caverns across the lake.
  p.box(0, 33, 24, 51, 'greyrock').caves([2, 35, 22, 49], 'cave', 0.36).road([[7, 31], [8, 36], [11, 41]], 2, 'cave').box(4, 29, 10, 32, 'snow').sow('bones', 0.05, 'cave').sow('stalagmite', 0.03, 'cave');
  // Streets.
  p.box(46, 22, 59, 33, 'gravel').box(45, 9, 47, 47, 'gravel').box(58, 9, 59, 47, 'gravel').box(68, 10, 69, 41, 'gravel').box(46, 31, 69, 33, 'gravel').box(59, 20, 69, 21, 'gravel').box(31, 25, 46, 26, 'gravel').box(33, 9, 46, 10, 'gravel');
  p.put('stone', [50, 25], [54, 25], [50, 29], [54, 29]);
  // Silvermoon's forge, Ojoule, the lockers, and Thurgen and Foote.
  p.house(37, 11, 44, 16, 'granite', 'burnt', { doors: [[44, 14]] }).put('anvil', [40, 14]).put('fire', [38, 12]);
  p.house(37, 18, 44, 23, 'log', 'planks', { doors: [[44, 21]] }).put('rug', [40, 20], [41, 20]).put('table', [38, 19]);
  p.house(37, 28, 44, 33, 'log', 'planks', { doors: [[44, 30]] }).box(39, 29, 39, 32, 'vcounter');
  p.house(37, 36, 44, 43, 'log', 'planks', { doors: [[44, 39]] }).put('ring', [40, 38], [41, 38], [40, 41], [41, 41]);
  // The temple, the inn.
  p.house(48, 11, 56, 20, 'temple', 'marble', { doors: [[52, 20]] }).put('altar', [52, 13]).put('pillar', [50, 16], [54, 16]).put('carpet', [52, 15], [52, 16], [52, 17], [52, 18], [52, 19]).box(52, 21, 52, 22, 'gravel');
  p.house(48, 36, 57, 43, 'log', 'planks', { doors: [[52, 36]] }).box(49, 39, 51, 39, 'counter').put('table', [55, 38], [55, 41]).put('campfire', [53, 41]).put('cask', [49, 42], [50, 42]).box(52, 34, 52, 35, 'gravel');
  // East: weapons, Phredick, the tanner; then herbs, jewels, Avess.
  p.house(60, 11, 67, 18, 'log', 'planks', { doors: [[60, 15]] }).box(63, 13, 63, 17, 'vcounter').put('anvil', [66, 12]);
  p.house(60, 23, 67, 29, 'log', 'planks', { doors: [[60, 26]] }).put('altar', [66, 24]).put('rug', [63, 26]);
  p.house(60, 35, 67, 42, 'log', 'planks', { doors: [[60, 39]] }).box(63, 37, 63, 41, 'vcounter');
  p.house(70, 11, 76, 17, 'log', 'planks', { doors: [[70, 14]] }).box(73, 12, 73, 16, 'vcounter').house(70, 20, 76, 26, 'log', 'planks', { doors: [[70, 23]] }).box(73, 21, 73, 25, 'vcounter').house(70, 29, 77, 37, 'log', 'planks', { doors: [[70, 33]] }).put('ring', [74, 31], [74, 35]);
  p.edge('greyrock');
}

// ---- sixty feet up: the castle, the caverns, the glacier ----

const sixty = plan(64, 50, 52, 'snow', 'greyrock');
{
  const p = sixty;
  p.box(2, 21, 47, 25, 'snow').box(40, 3, 47, 25, 'snow').sow('snowpine', 0.08, 'snow');
  p.house(3, 2, 39, 20, 'dragon', 'marble', { gaps: [[20, 20], [21, 20]] }).wall('dragon', [13, 3, 13, 14], [29, 3, 29, 14], [4, 14, 38, 14]).doors('dragon', [8, 14], [34, 14]).put('clear', [20, 14], [21, 14]).box(20, 4, 21, 19, 'carpet').put('ironthrone', [20, 4]).put('pillar', [17, 7], [24, 7], [17, 11], [24, 11], [10, 17], [31, 17]).put('fire', [16, 4], [26, 4]).put('table', [33, 6], [35, 9]).put('cask', [31, 4], [32, 4]);
  // The caverns south of the castle.
  p.caves([2, 27, 43, 47], 'cave', 0.4).road([[20, 24], [21, 30], [22, 36]], 3, 'cave').box(5, 41, 10, 45, 'cave').road([[8, 43], [22, 36]], 2, 'cave').sow('bones', 0.05, 'cave').sow('stalagmite', 0.03, 'cave').sow('rubble', 0.03, 'cave');
  // The glacier on the east side.
  p.box(48, 2, 61, 47, 'ice').box(46, 40, 53, 47, 'snow').box(46, 22, 49, 28, 'snow').road([[47, 26], [48, 34], [48, 42]], 3, 'snow', 0.1).road([[42, 36], [48, 37]], 2, 'cave').sow('greyrock', 0.05, 'ice').sow('stones', 0.02, 'snow');
  p.edge('greyrock');
}

// ---- eighty feet: the throne, the shrines, Rose Pass ----

const eighty = plan(72, 50, 53, 'air');
{
  const p = eighty;
  p.house(2, 2, 34, 18, 'dragon', 'rose', { gaps: [[34, 9], [34, 10]] }).wall('dragon', [22, 3, 22, 7], [22, 12, 22, 17]).put('bonethrone', [8, 5]).box(9, 9, 33, 10, 'carpet').put('pillar', [7, 7], [14, 7], [7, 13], [14, 13], [20, 7], [20, 13]).put('altar', [28, 5]).put('fire', [25, 4], [31, 4]).sow('bones', 0.05, 'rose', [3, 3, 21, 17]);
  // The bridge to the temple of Asmodeus, and another to the mesa.
  p.box(35, 9, 42, 10, 'hbridge').house(43, 2, 57, 17, 'sooty', 'skulls', { gaps: [[43, 9], [43, 10], [57, 9], [57, 10]] }).put('skullaltar', [50, 4], [51, 4]).put('fire', [47, 5], [54, 5], [47, 14], [54, 14]).put('stain', [50, 6], [51, 7]).box(58, 9, 62, 10, 'hbridge').blob(66, 9, 4, 6, 'slate', 0.08).put('altar', [67, 8]).box(63, 9, 64, 10, 'slate');
  // The pass, from the griffins' nest in the south-east round to the north-west.
  p.box(1, 21, 70, 48, 'greyrock').road([[63, 43], [64, 32], [54, 25], [40, 26], [28, 30], [16, 26], [6, 24]], 5, 'snow', 0.06).blob(62, 43, 7, 4, 'snow', 0.1).blob(29, 32, 6, 4, 'snow', 0.1).sow('snowpine', 0.06, 'snow').sow('redflowers', 0.06, 'snow', [2, 20, 40, 34]).box(60, 41, 64, 45, 'snow').put('bones', [59, 44], [66, 42], [65, 45]).box(4, 22, 8, 26, 'snow');
  p.house(42, 29, 52, 37, 'log', 'planks', { doors: [[46, 29]] }).box(43, 33, 46, 33, 'counter').put('table', [49, 31], [49, 34]).put('cask', [43, 36], [44, 36], [45, 36]).box(44, 27, 48, 28, 'snow');
  p.caves([3, 33, 26, 47], 'cave', 0.38).road([[29, 33], [22, 37], [14, 41], [8, 43]], 2, 'cave').box(6, 41, 10, 45, 'cave').sow('bones', 0.05, 'cave').sow('stalagmite', 0.03, 'cave');
}

// ---- a hundred and twenty feet: two cavern systems and a frozen river ----

const river = plan(72, 50, 54, 'cave', 'greyrock');
{
  const p = river;
  p.road([[36, 2], [34, 14], [38, 26], [35, 38], [37, 48]], 8, 'ice', 0.1).box(32, 2, 41, 7, 'ice').box(34, 3, 38, 5, 'snow');
  p.caves([2, 2, 30, 47], 'cave', 0.4).road([[28, 12], [33, 12]], 2, 'cave').road([[28, 34], [34, 34]], 2, 'cave').box(8, 42, 13, 46, 'cave').road([[10, 44], [16, 36], [28, 34]], 2, 'cave').box(4, 4, 9, 9, 'cave').road([[6, 7], [16, 14], [28, 12]], 2, 'cave').blob(16, 25, 6, 4, 'cave').put('campfire', [16, 25]);
  // The skull caverns: halls that someone has cut straight.
  for (const b of [[45, 4, 54, 12], [45, 17, 56, 27], [60, 17, 69, 27], [45, 32, 55, 45], [59, 32, 69, 45]]) p.box(...b, 'floor');
  p.road([[50, 8], [50, 22], [50, 38]], 2, 'floor').road([[50, 22], [64, 22], [64, 38], [50, 38]], 2, 'floor').road([[40, 12], [50, 9]], 2, 'floor').road([[39, 38], [50, 38]], 2, 'floor').sow('skulls', 0.14, 'floor').sow('bones', 0.06, 'floor').sow('bones', 0.05, 'cave').sow('stalagmite', 0.03, 'cave').put('pillar', [47, 19], [54, 19], [47, 25], [54, 25], [62, 35], [67, 35], [62, 42], [67, 42]);
  // The thieves' guild, in the north-east corner.
  p.house(58, 3, 69, 13, 'log', 'planks', { secrets: [[64, 13]] }).box(63, 14, 65, 17, 'floor').put('cask', [59, 4], [60, 4]).put('table', [66, 6]).put('barrel', [68, 12]);
  p.edge('greyrock');
}

const doom = plan(50, 42, 55, 'burnt', 'rock');
{
  const p = doom;
  const rooms = [[3, 3, 14, 12], [20, 3, 31, 11], [37, 3, 46, 13], [3, 18, 13, 27], [18, 16, 33, 28], [38, 19, 46, 29], [4, 32, 15, 38], [21, 33, 32, 38], [37, 33, 46, 38]];
  const mid = ([a, b, c, d]) => [(a + c) >> 1, (b + d) >> 1];
  for (const [a, b] of [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [2, 5], [3, 6], [6, 7], [7, 8], [5, 8], [4, 7]]) p.road([mid(rooms[a]), mid(rooms[b])], 2, 'burnt');
  for (const [a, b, c, d] of rooms) p.box(a, b, c, d, 'burnt');
  p.box(23, 20, 28, 24, 'lava').box(25, 16, 26, 28, 'burnt').put('fire', [19, 17], [32, 17], [19, 27], [32, 27]).put('skullaltar', [42, 5]).sow('bones', 0.07, 'burnt').sow('stain', 0.03, 'burnt').edge('rock');
}

// Below the caverns, as Reed wished: lava everywhere, and a demon who pushes the
// hero into it. The pillars on his island stop fireballs.
const abyss = plan(50, 42, 59, 'burnt', 'rock');
{
  const p = abyss;
  for (const lake of [[3, 2, 16, 12], [20, 2, 36, 13], [36, 12, 47, 20], [37, 20, 47, 33], [3, 16, 38, 39]]) p.box(...lake, 'lava');
  p.box(5, 4, 14, 10, 'burnt').box(22, 3, 34, 12, 'burnt').box(26, 6, 30, 8, 'lava').box(38, 13, 45, 19, 'burnt').blob(19, 28, 13, 9, 'burnt', 0.05).box(12, 23, 26, 33, 'burnt');
  p.road([[14, 7], [22, 7]], 3, 'burnt').road([[34, 7], [42, 7], [42, 28], [31, 28]], 3, 'burnt').blob(19, 28, 5, 3.6, 'skulls', 0);
  p.put('pillar', [13, 24], [25, 24], [13, 32], [25, 32], [19, 22], [19, 34]).put('bonethrone', [19, 24]).put('fire', [17, 22], [21, 22]);
  // Pools of a single square, never two side by side, so there is always a way
  // between them and always a way out.
  for (let gy = 3; gy < 40; gy += 3) for (let gx = 3; gx < 48; gx += 3) {
    const x = gx + (((gx * 5 + gy * 3) >> 1) % 2), y = gy + (((gx * 3 + gy * 7) >> 1) % 2), { ground, thing } = p.cells[y][x];
    if (!thing && ground !== 'lava' && Math.hypot(x - 8, y - 6) > 2 && Math.hypot(x - 19, y - 27) > 1.5) p.put('lava', [x, y]);
  }
  p.sow('bones', 0.07, 'burnt').sow('stain', 0.03, 'burnt').edge('rock');
}

// ---- a hundred and eighty feet: woods, ruins and a town of thieves ----

const heights = plan(78, 50, 56, 'snow');
{
  const p = heights;
  p.sow('snowpine', 0.1, 'snow').sow('smallpine', 0.05, 'snow').sow('stones', 0.02, 'snow');
  // Harper Woods in the north-west, with a portal that has long been dead.
  p.blob(16, 12, 15, 10, 'forest').sow('pine', 0.16, 'forest').sow('smallpine', 0.08, 'forest').sow('yellowflowers', 0.03, 'forest').box(3, 3, 9, 9, 'forest').blob(18, 8, 3, 3, 'grass', 0).put('stone', [16, 6], [20, 6], [16, 10], [20, 10]).put('rubble', [18, 8]);
  // It came alive again. The strange trees grew from seeds that came through it.
  p.put('weird', [15, 7], [21, 7], [15, 9], [21, 9], [17, 5], [19, 5], [17, 11], [19, 11]);
  // The old Yasnaki settlement.
  p.box(34, 5, 72, 22, 'torn').sow('rubble', 0.06, 'torn');
  for (const [x, y, w, h, gap] of [[36, 6, 8, 6, [39, 11]], [47, 6, 9, 6, [51, 11]], [60, 6, 9, 6, [64, 11]], [37, 15, 8, 6, [40, 15]], [49, 15, 8, 6, [52, 15]], [61, 15, 9, 6, [65, 15]]]) p.house(x, y, x + w - 1, y + h - 1, 'granite', 'burnt', { gaps: [gap, [x + w - 1, y + 2]] }).sow('rubble', 0.15, 'burnt', [x, y, x + w - 1, y + h - 1]);
  p.put('fountain', [58, 13]).sow('tallgrass', 0.06, 'torn');
  // The abandoned temple. The way to Kesmai at the back of it is gone.
  p.house(4, 28, 28, 45, 'sooty', 'dirty', { gaps: [[28, 36], [28, 37]] }).wall('sooty', [12, 29, 12, 34], [12, 39, 12, 44]).put('pillar', [16, 32], [21, 32], [16, 41], [21, 41]).box(13, 36, 27, 37, 'carpet').put('fire', [15, 30], [24, 30], [15, 43], [24, 43]).put('skullaltar', [18, 35]).put('coffin', [6, 30], [6, 43]).sow('rubble', 0.05, 'dirty');
  p.road([[31, 36], [38, 28], [44, 22]], 2, 'gravel', 0.08).road([[8, 9], [20, 18], [34, 20]], 2, 'gravel', 0.1).road([[38, 28], [46, 36]], 2, 'gravel', 0.05).box(29, 35, 32, 38, 'snow');
  // Lockpick Town, around the burnt stump.
  p.box(46, 27, 75, 47, 'snow').box(47, 35, 74, 38, 'gravel').box(59, 28, 62, 46, 'gravel').box(58, 34, 63, 39, 'gravel').put('burnttree', [60, 36]).put('campfire', [58, 39]);
  p.house(48, 28, 56, 34, 'log', 'planks', { doors: [[52, 34]] }).box(49, 31, 54, 31, 'counter').put('anvil', [55, 29]).house(64, 28, 73, 34, 'log', 'planks', { doors: [[68, 34]] }).put('altar', [71, 30]).house(48, 39, 56, 46, 'log', 'planks', { doors: [[52, 39]] }).put('ring', [50, 43], [51, 43]).house(64, 39, 73, 46, 'log', 'planks', { doors: [[68, 39]] }).put('rug', [70, 42], [70, 43]).put('table', [72, 45]);
  p.edge('greyrock');
}

// ---- the top ----

const peak = plan(42, 30, 57, 'snow');
{
  const p = peak;
  p.blob(28, 7, 9, 5, 'ice').sow('snowpine', 0.04, 'snow').sow('stones', 0.04, 'snow').sow('greyrock', 0.04, 'snow');
  // Vulcan's forge, set into the rock.
  p.house(4, 5, 13, 12, 'mountain', 'burnt', { gaps: [[9, 12]] }).put('anvil', [7, 8]).put('fire', [5, 6], [12, 6]).put('table', [11, 10]).box(7, 13, 11, 15, 'snow');
  p.box(3, 22, 8, 27, 'snow').box(24, 18, 28, 22, 'snow').put('stone', [24, 18], [28, 18]).box(33, 21, 39, 27, 'snow').road([[6, 25], [12, 18], [26, 21], [36, 24]], 2, 'snow');
  p.edge('greyrock');
}

const lairs = plan(66, 50, 58, 'cave', 'greyrock');
{
  const p = lairs;
  // The mouth, and Sparky right behind it.
  p.box(3, 39, 10, 46, 'cave').road([[8, 42], [16, 40]], 3, 'cave').blob(23, 37, 9, 7, 'ice', 0.1).road([[31, 37], [38, 36]], 3, 'cave').blob(41, 35, 4, 4, 'cave', 0.1);
  // West and up to the Yeti, by a way with goblins in it.
  p.road([[24, 32], [22, 24], [14, 22]], 3, 'cave', 0.1).blob(13, 21, 6, 4, 'cave', 0.1).road([[13, 18], [14, 12]], 3, 'cave').blob(15, 9, 11, 6, 'snow', 0.1);
  // East and up to Mama.
  p.road([[42, 32], [48, 26], [50, 22]], 3, 'cave', 0.1).blob(50, 12, 12, 9, 'ice', 0.08);
  p.sow('bones', 0.1, 'ice').sow('bones', 0.08, 'snow').sow('stalagmite', 0.04, 'cave').sow('stain', 0.02, 'ice').put('stain', [48, 11], [52, 14], [22, 36], [15, 8]);
  p.edge('greyrock');
}

export default {
  id: 'axe', name: 'Axe Glacier', rose: 'Compass Rose (Axe)', home: ['axetown', 52, 30], giver: 'phyliss', call: 'Mother Phyliss',
  find: 'Mother Phyliss, by the portal in Axe Glacier Town, has work for you.',
  offer: 'Sit down first, you’re blue. Now. These are all the things that keep us awake at night. I won’t tell you which to do first. The mountain will.',
  over: 'The mountain is quiet. I had forgotten it could be. Sit by the fire at the inn, and tell them I said it’s free. And a kobold came through the woods over Lockpick Town, weeping, and asked for you by name.',
  levels: {
    axetown: {
      name: 'Axe Glacier Town', plan: town, safe: [[36, 9, 78, 47]],
      portals: [{ id: 'axetown', name: 'Axe Glacier Town', at: [52, 27], town: true }],
      npcs: [
        { id: 'phyliss', name: 'Mother Phyliss', sprite: 135, at: [55, 27], front: [54, 27], role: 'bounties' },
        { id: 'axepriest', name: 'The temple’s healer', sprite: 39, at: [54, 14], front: [53, 14], role: 'heal' },
        { id: 'phredick', name: 'Phredick', sprite: 162, at: [64, 26], front: [62, 26], role: 'train', skills: ['magic'], only: ['thaum'],
          says: 'Prayers go up faster in thin air. Say yours, and mean it.', refuse: 'I teach thaumaturges. You could still take off your boots and warm up.' },
        { id: 'ojoule', name: 'Ojoule', sprite: 153, at: [41, 21], front: [42, 21], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'],
          says: 'Fire, I presume? They all want fire, up here.', refuse: 'You’re no wizard, and you’re letting the cold in.' },
        { id: 'silvermoon', name: 'Silvermoon', sprite: 85, at: [41, 13], front: [42, 14], role: 'favour',
          trade: { needs: ['ore', 'ytrill'], gold: 4000, gives: { base: 'greataxe' }, label: 'Give the ore, the ytrill', done: 'The silver greataxe is yours.',
            lacking: 'Bring me ore and ytrill, and 4,000 gold, and I’ll make you an axe of silver that takes two hands. It’s the only blade that ever opened Mama’s hide. The ore is in the rockworms, up in the caverns. Trog Jr. of Kesmai hoards ytrill, and so does the giant in the castle.',
            words: 'That’s ore, and that’s ytrill. The silver I have. Stand over there, and don’t talk to me until it stops singing.' } },
        { id: 'axelockers', name: 'Your locker', sprite: 59, at: [38, 30], front: [41, 30], role: 'locker' },
        { id: 'thurgen', name: 'Thurgen', sprite: 131, at: [40, 40], front: [41, 40], role: 'train', skills: ['hand'], upTo: 18, says: 'Foote takes the feet, I take the hands. We’ll have you thawed in no time.', beyond: 'That’s all of mine. Ogden and Payton, in Lockpick Town, are better. Don’t tell them.' },
        { id: 'foote', name: 'Foote', sprite: 138, at: [40, 37], front: [41, 37], role: 'advice', tips: ['Kick the ice, and the ice wins.', 'Never fight standing on the glacier if you can stand next to it.', 'I trained with Yoric once. Once.'] },
        { id: 'axejeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [50, 27], front: [51, 27], role: 'jeweler' },
        { id: 'axearms', name: 'The weapons dealer', sprite: 85, at: [65, 15], front: [62, 15], role: 'shop', stock: 'armoury', sells: ['silverblade', 'silvermace', 'silverdagger'] },
        { id: 'axetanner', name: 'The furrier', sprite: 60, at: [65, 39], front: [62, 39], role: 'shop', stock: 'hides', sells: ['furboots'] },
        { id: 'axeherbs', name: 'The apothecary', sprite: 60, at: [75, 14], front: [72, 14], role: 'shop', stock: 'potions' },
        { id: 'axejewels', name: 'The pawnbroker', sprite: 35, at: [75, 23], front: [72, 23], role: 'shop', stock: 'jewels' },
        { id: 'avess', name: 'Avess', sprite: 105, at: [73, 33], front: [72, 33], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow'], says: 'Your fingers will stiffen up there. So we practise until they don’t need telling.' },
        { id: 'axehunter', name: 'Maren Holt', sprite: 2007, at: [57, 24], front: [57, 25], role: 'train', skills: ['bow'], only: ['hunter'],
          says: 'Keep the string inside your coat and your hands on something with fur. Then you can shoot all day.', refuse: 'I train hunters. You look like something that gets hunted. Go in and get warm.' },
        { id: 'axeinn', name: 'The innkeeper', sprite: 59, at: [50, 38], front: [50, 40], role: 'rest', words: 'Fire’s lit, beds are warm. Boots by the door, and mind whose you take home.' },
        { id: 'axesage', name: 'The sage of the glacier', sprite: 157, at: [56, 31], front: [55, 31], role: 'advice', tips: [
          'The blue ice of the glacier burns bare feet. Snow is only snow. The furrier’s boots stop it, and so does anything against fire and ice.',
          'From the foot of the frozen falls there are two ropes. The near one goes to the castle ledge. The far one, west of the falls, goes to the griffins’ nest and Rose Pass.',
          'Mama fears silver and strong magic, and nothing else. See Silvermoon. Sparky and the Yeti fear any blade that glows, or is +3 or better.',
          'When Sparky breathes in, get out of the line. Whoever lives through it can’t move for a while, and there’s a second breath.',
          'The King Wolf keeps to the caves south of Rose Pass. Only silver cuts him. He swallowed an obsidian egg, and Vulcan, on the mountain top, would dearly like it.',
          'The great hall of the castle isn’t empty. Poraph, the father of giants, still sits there, and death didn’t improve him. Fire from one hand, ice from the other. When he calls his spectres, deal with them first.',
          'Under the Caverns of Doom sits Asmodeus himself. When he stamps, step back, then walk between the fireballs. They’re slower than you are, and a pillar stops them. Never stand with lava at your back, because he’ll push you into it.',
          'The giant’s stairs are in the west wing of the castle. He sits right above them.',
          'Rose Pass ends in a climb to the frozen river. Follow the ice north and there’s a rope to the top. The caves on either side lead to the woods and to Lockpick Town.',
          'Yoric the Yeti has a dagger that isn’t his. An old knight in Oakvael, Brych, has never got over it.',
        ] },
      ],
      critters: [[59, 47, 30, 6], [60, 59, 22, 6], [97, 52, 32, 4]],
      spawns: [
        { box: [2, 34, 23, 50], packs: 10, kinds: [['iceorc', 3, 2, 3], ['icearcher', 2, 1, 3], ['icegoblin', 3, 2, 3], ['icewight', 1, 1, 1], ['icewraith', 1, 1, 1], ['icewyvern', 1, 1, 1]] },
        { box: [2, 7, 34, 34], packs: 8, kinds: [['iceorc', 2, 1, 2], ['icearcher', 1, 1, 2], ['icegoblin', 1, 2, 2], ['snowwolf', 1, 2, 2]] },
      ],
    },
    axe60: {
      name: 'The castle ledge', cold: true, plan: sixty,
      spawns: [
        { box: [4, 3, 38, 19], packs: 11, kinds: [['giantaxe', 3, 1, 2], ['gianthand', 2, 1, 2], ['giantmage', 2, 1, 1]] },
        { box: [2, 21, 47, 26], packs: 3, kinds: [['giantaxe', 1, 1, 2]] },
        { box: [2, 27, 43, 47], packs: 13, kinds: [['snowwolf', 3, 2, 3], ['icehob', 2, 2, 3], ['ogre', 5, 1, 1], ['rockworm', 2, 1, 1], ['icewraith', 1, 1, 2], ['icespectre', 1, 1, 1]] },
        { box: [48, 2, 61, 38], packs: 6, kinds: [['icelizard', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'cursedking', at: [20, 5] }],
    },
    axe80: {
      name: 'Rose Pass and the giant’s throne', plan: eighty, safe: [[42, 29, 52, 37], [58, 40, 66, 46]],
      npcs: [{ id: 'porphyry', name: 'Porphyry', sprite: 59, at: [44, 31], front: [44, 32], role: 'rest', words: 'Porphyry’s Pub, the highest ale in the known lands, until somebody opens one higher. Sit. The griffins outside are friends, so leave them be.' }],
      critters: [[23, 60, 44, 3], [86, 10, 6, 2]],
      spawns: [
        { box: [23, 3, 33, 17], packs: 3, kinds: [['giantaxe', 1, 1, 2], ['giantmage', 1, 1, 1]] },
        { box: [44, 3, 56, 16], packs: 5, kinds: [['darkpriest', 2, 1, 2], ['giantaxe', 1, 1, 2]] },
        { box: [63, 4, 70, 14], packs: 2, kinds: [['stormhand', 1, 2, 2]] },
        { box: [2, 21, 56, 36], packs: 8, kinds: [['snowwolf', 2, 2, 3], ['icewyvern', 1, 1, 1], ['iceorc', 1, 2, 3], ['icearcher', 1, 1, 3]] },
        { box: [3, 35, 26, 47], packs: 7, kinds: [['icehob', 2, 2, 3], ['ogre', 1, 1, 1], ['icewraith', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'giant', at: [9, 9], guards: ['giantaxe', 2] }, { kind: 'kingwolf', at: [29, 32], guards: ['snowwolf', 3] }],
    },
    axe120: {
      name: 'The frozen river', dark: true, cold: true, plan: river, safe: [[59, 4, 68, 12]],
      portals: [{ id: 'axeriver', name: 'The frozen river', at: [36, 22], hidden: true }],
      npcs: [
        { id: 'hrack', name: 'Hrack', sprite: 118, at: [63, 7], front: [63, 8], role: 'train', skills: ['magic', 'dagger', 'bow'], only: ['thief'],
          says: 'Hiding’s no use up here. Your breath gives you away. So we learn to be quick.', refuse: 'You found the door. Now find it again, from the other side.' },
      ],
      spawns: [
        { box: [2, 2, 30, 47], packs: 17, kinds: [['ogre', 4, 1, 2], ['icehob', 2, 2, 3], ['snowwolf', 2, 2, 3], ['rockworm', 5, 1, 1], ['icespectre', 1, 1, 1], ['icegargoyle', 1, 1, 2]] },
        { box: [31, 2, 42, 47], packs: 6, kinds: [['icelizard', 1, 1, 1]] },
        { box: [45, 15, 70, 46], packs: 13, kinds: [['ogre', 3, 1, 2], ['icehob', 2, 2, 3], ['icespectre', 1, 1, 1], ['icewraith', 1, 1, 2]] },
      ],
    },
    axedoom: {
      name: 'The Caverns of Doom', dark: true, plan: doom,
      portals: [{ id: 'axedoom', name: 'The Caverns of Doom', at: [25, 18], hidden: true }],
      spawns: [{ packs: 16, kinds: [['doomdemon', 3, 1, 1], ['doomknight', 3, 1, 2], ['icespectre', 1, 1, 2], ['rockworm', 1, 1, 2]] }],
    },
    axe180: {
      name: 'Harper Woods and Lockpick Town', plan: heights, safe: [[46, 27, 75, 47]],
      portals: [
        { id: 'purple', name: 'The purple portal', at: [18, 8], hidden: true, to: 'koboldcity', rose: 'Compass Rose (Underkingdom)' },
      ],
      npcs: [
        { id: 'minuet', name: 'Minuet', sprite: 114, at: [51, 29], front: [51, 32], role: 'shop', stock: 'weapons' },
        { id: 'aicze', name: 'Aicze', sprite: 166, at: [68, 30], front: [68, 31], role: 'train', skills: ['magic'], only: ['thaum'], says: 'They let me stay because I never ask where the offerings come from.', refuse: 'Thaumaturges only. The rest of you I just bless and count the candlesticks.' },
        { id: 'ogden', name: 'Ogden and Payton', sprite: 143, at: [53, 43], front: [53, 42], role: 'train', skills: ['hand'], from: 12, says: 'Payton holds, I hit. Then we swap. You’ll be holding first.', early: 'Go back down to Thurgen. We break beginners.' },
        { id: 'quelch', name: 'Quelch', sprite: 155, at: [70, 41], front: [69, 41], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'], says: 'You climbed a hundred and eighty feet for a lesson. I’ll try to make it a good one.', refuse: 'I teach wizards. You I could turn into something, if you like.' },
        { id: 'stump', name: 'A man by the stump', sprite: 111, at: [57, 36], front: [57, 37], role: 'advice', tips: ['That stump? Last sheriff we had. Friendly place, Lockpick.', 'The brotherhood’s old houses are just north. A few of the brothers still think they’re at home.', 'The temple in the west had a portal at the back, to Kesmai. Nobody dusted it, and now it’s gone. There’s one on the frozen river, down the rope.', 'North of the temple, in Harper Woods, there’s a ring of trees like you’ve never seen, and a purple portal in it. Small people come out. They look worried.'] },
      ],
      critters: [[60, 60, 40, 5], [59, 50, 37, 4]],
      spawns: [
        { box: [33, 4, 74, 23], packs: 16, kinds: [['yaswarrior', 3, 1, 2], ['yasarcher', 2, 1, 3], ['yasmage', 2, 1, 1], ['yasassassin', 1, 1, 1]] },
        { box: [2, 2, 32, 26], packs: 7, kinds: [['peakwolf', 2, 2, 3], ['yaswarrior', 1, 1, 2], ['icegargoyle', 1, 1, 1]] },
        { box: [5, 29, 27, 44], packs: 9, kinds: [['yaswarrior', 2, 1, 2], ['yasarcher', 1.5, 1, 3], ['yasmage', 2, 1, 2], ['darkpriest', 1, 1, 1]] },
      ],
    },
    axetop: {
      name: 'The mountain top', cold: true, plan: peak, safe: [[4, 5, 13, 15], [23, 17, 29, 22]],
      npcs: [
        { id: 'axeghost', name: 'The confessor ghost', sprite: 14, at: [26, 18], front: [26, 19], role: 'heal' },
        { id: 'vulcan', name: 'Vulcan', sprite: 107, at: [8, 7], front: [8, 9], role: 'favour',
          trade: { needs: ['obsidianegg'], gives: { base: 'obsidianaxe', plus: 6, name: 'Vulcan’s obsidian axe', mods: { str: 5, dex: 5, shards: 50 } }, label: 'Give the obsidian egg', done: 'The obsidian axe is yours. It fits in the offhand, comes back when thrown, and leaves glass in whoever you hit. The fourth shard sets it off.',
            lacking: 'The King Wolf of Rose Pass carries an obsidian egg. Bring it here, and I’ll make you an axe that leaves your hand and comes home again. Don’t let my daughter see it first.',
            words: 'Quick, before Alia looks. Yes. Volcanic glass, and older than the mountain. This’ll be the best thing I’ve made.' } },
        { id: 'alia', name: 'Alia', sprite: 97, at: [11, 8], front: [11, 9], role: 'advice', tips: ['Is that an egg in your bag? I collect eggs.', 'Father says I steal. I only borrow, and then I forget.', 'The cave with the drake is down the south-east side. Say goodbye to the ghost on your way.'] },
      ],
      spawns: [{ box: [14, 2, 40, 28], packs: 4, kinds: [['frostfang', 1, 1, 1], ['peakwolf', 1, 2, 2]] }],
    },
    axelairs: {
      name: 'The lairs of the trio', dark: true, cold: true, plan: lairs,
      spawns: [
        { box: [34, 30, 46, 40], packs: 2, kinds: [['frostfang', 1, 1, 2]] },
        { box: [8, 17, 26, 28], packs: 4, kinds: [['lairgoblin', 2, 2, 3], ['lairshaman', 1, 1, 1]] },
        { box: [4, 4, 26, 15], packs: 2, kinds: [['frostfang', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'sparky', at: [24, 37], guards: ['icepresence', 1] }, { kind: 'yoric', at: [14, 8], guards: ['giantbear', 1] }, { kind: 'mama', at: [51, 11] }],
    },
    axeabyss: {
      name: 'The Pit of Asmodeus', tint: 'rgba(120, 24, 0, .16)', plan: abyss,
      spawns: [
        { box: [22, 3, 34, 12], packs: 2, kinds: [['doomdemon', 1, 1, 1]] },
        { box: [38, 13, 45, 19], packs: 1, kinds: [['doomknight', 1, 2, 2]] },
      ],
      bosses: [{ kind: 'asmodeus', at: [19, 27] }],
    },
  },
  links: [
    { from: ['axe60', 48, 44], to: ['axetown', 33, 9], by: 'rope' },
    { from: ['axe80', 63, 43], to: ['axetown', 10, 9], by: 'rope' },
    { from: ['axe80', 28, 14], to: ['axe60', 8, 6] },
    { from: ['axe80', 8, 43], to: ['axe60', 8, 43] },
    { from: ['axe120', 10, 44], to: ['axe80', 6, 24], by: 'rope' },
    { from: ['axe180', 6, 6], to: ['axe120', 6, 7], by: 'rope' },
    { from: ['axe180', 60, 43], to: ['axe120', 65, 20], by: 'rope' },
    { from: ['axetop', 6, 25], to: ['axe120', 36, 4], by: 'rope' },
    { from: ['axe120', 64, 40], to: ['axedoom', 8, 7] },
    { from: ['axetop', 36, 24], to: ['axelairs', 6, 42] },
    { from: ['axedoom', 25, 22], to: ['axeabyss', 8, 6] },
  ],
  quests: [
    { kind: 'iceorc', count: 6, level: 17, title: 'Across Sun Lake', where: 'The caverns south-west of Sun Lake', at: ['axetown', 11, 41],
      ask: 'Welcome, child. We have no sheriff here. We have me. Orcs and worse live in the caverns across the lake, and lately they come to town without knocking. Go west, round the lake, and teach six of them some manners.', done: 'Six empty chairs at their table. Good. Warm your hands.' },
    { kind: 'icelizard', count: 3, level: 18, title: 'What lives on the ice', where: 'The glacier, on the castle ledge. Up the rope at the foot of the falls', at: ['axetown', 33, 9], lair: ['axe60', 55, 20],
      ask: 'The first rope at the falls goes up sixty feet, to the ledge with the castle. East of it is the glacier, and lizards that breathe frost. Three, please. Buy boots from the furrier before you set foot on blue ice, or it will have your toes.', done: 'And you still have ten toes? Let me count.' },
    { kind: 'ogre', count: 4, level: 19, title: 'Ogres at the door', where: 'The caverns south of the castle, or the Ogre Caverns by the frozen river', at: ['axetown', 33, 9], lair: ['axe60', 22, 36],
      ask: 'South of the castle there are caverns, and ogres in them. They were men once, the story goes. It doesn’t make them any gentler. Four.', done: 'I’ll say a prayer for what they were.' },
    { kind: 'kingwolf', count: 1, level: 20, title: 'The king of the wolves', where: 'Rose Pass, by the caves on its south side. Up the rope west of the falls', at: ['axetown', 10, 9], lair: ['axe80', 29, 32],
      ask: 'A white wolf as big as a horse walks Rose Pass, and others follow it. Take the far rope, west of the falls, and go round by the pub. Steel slides off him. It has to be silver.', done: 'They’ll choose another. They always do. But tonight we sleep.' },
    { kind: 'rockworm', count: 3, level: 20, title: 'Worms in the rock', where: 'The Ogre Caverns, west of the frozen river. Up the climb at the end of Rose Pass', at: ['axe80', 6, 24], lair: ['axe120', 16, 25],
      ask: 'They eat the mountain from the inside. One day it will come down on us. At the west end of Rose Pass is a climb to the frozen river, and the worms are in the caverns on its west side. Three. Silvermoon would be glad of the ore in their bellies.', done: 'The ground has stopped humming. Had you noticed that it hummed?' },
    { kind: 'giant', count: 1, level: 21, title: 'The heir of Poraph', where: 'The throne room, above the west wing of the castle', at: ['axe60', 20, 21], lair: ['axe80', 9, 9],
      ask: 'A demon built that castle, and giants took it from him. The heir sits up there with a goose on his knee and sends his men down to rob us. The stair is in the west wing. Mind the club.', done: 'I should like to know who feeds the goose now. You didn’t think of that, did you?' },
    { kind: 'yaswarrior', count: 5, prey: 'Yasnaki', level: 22, title: 'The last of the brotherhood', where: 'The old settlement and the abandoned temple, a hundred and eighty feet up', at: ['axe120', 65, 20], lair: ['axe180', 57, 13],
      ask: 'The brotherhood of Yasnac did most of the evil you have seen, in every land. Some of them are left. Climb from the skull caverns to Lockpick Town, and their old houses are just north of it. Five of their warriors. I won’t say I’ll pray for them.', done: 'My order spent a hundred years on that. Thank you. Truly.' },
    { kind: 'sparky', count: 1, level: 23, title: 'Sparky', where: 'The first lair on the mountain top. A rope goes up at the north end of the frozen river', at: ['axe120', 36, 4], lair: ['axelairs', 24, 37],
      ask: 'Three beasts have their lairs on the mountain top. At the north end of the frozen river is the last rope. On top, a ghost will hear your confession, and I would let it. The cave is in the south-east. First comes Sparky, a drake with lightning for breath. Bring a blade that glows, and don’t stand still.', done: 'Your hair is standing up. No, leave it. It suits you.' },
    { kind: 'yoric', count: 1, level: 24, title: 'Yoric the Yeti', where: 'West and up from Sparky’s lair', at: ['axetop', 36, 24], lair: ['axelairs', 14, 8],
      ask: 'Past Sparky, turn west and climb. Yoric keeps a bear for company, and goblins for later. His breath is winter itself. He took a dagger off a good knight once. Look for it.', done: 'So that’s what a yeti smells like. Do burn those clothes.' },
    { kind: 'mama', count: 1, level: 25, title: 'Mama', where: 'East and up from Sparky’s lair', at: ['axetop', 36, 24], lair: ['axelairs', 51, 11], item: { base: 'drakepotion', qty: 2 },
      ask: 'No one I sent to Mama ever came back, so I stopped sending. She is an ice dragon, the most feared thing in the known lands. Only silver opens her, or a very great spell. If you go, go rested. If you don’t, I will think no less of you.', done: 'I lit a candle for you when you left. Look, it’s still burning. Blow it out yourself.' },
    { kind: 'asmodeus', count: 1, level: 25, title: 'The one who built the castle', where: 'Under the Caverns of Doom. The stair is between the two pools of lava', at: ['axe120', 64, 40], lair: ['axeabyss', 19, 27], item: { base: 'drakepotion', qty: 2 },
      ask: 'I nearly left this one off the list. Asmodeus built the castle, was cast out, and got no further than the cellar. He’s under the Caverns of Doom, and his followers keep his seat warm in the temple upstairs. He throws fire in every direction at once, and he pushes. Mind what’s behind you.', done: 'I have crossed his name out of the prayer book. It took up a whole page.' },
  ],
};
