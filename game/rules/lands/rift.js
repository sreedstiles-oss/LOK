// Rift Glacier: a town by a frozen lake, a haunted house at the bottom of a
// well, and a climb of more than five thousand feet to a dragon in the clouds.
//
// From what players of the older Island of Kesmai wrote down: the places and
// how they join up, the ghost, the well and the house, Ulfang and his spear,
// Difrod, Yasashii Kaza, who lives on each level, the hall in the crypt with a
// hammer or a helm at its end, and Lucy behind one of three doors. New: every
// map, the bounties and the warden who gives them, the shops, and that Pazuzu
// is at home in his shrine. The house as a maze, the hallway below it and the
// bats are Reed's ideas. Left out: a floor of unseen walls under the house,
// a plant that eats people, and that the way in went only one way.

import { plan } from './draw.js';
import house from './house.js';

// ---- the lake, the town behind its broken wall, and the well ----

const town = plan(84, 56, 81, 'snow');
{
  const p = town;
  p.sow('snowpine', 0.06, 'snow').sow('stones', 0.02, 'snow');
  p.blob(27, 23, 19, 14, 'ice', 0.1).blob(27, 23, 7, 5, 'snow', 0.04).put('stone', [24, 20], [30, 20], [24, 26], [30, 26]);
  p.road([[45, 24], [52, 24], [63, 26], [63, 39]], 3, 'gravel', 0.05).road([[52, 24], [66, 14], [75, 11]], 2, 'gravel', 0.05);
  // The wall was never mended.
  p.house(44, 26, 82, 54, 'granite', 'snow', { gaps: [[62, 26], [63, 26], [64, 26], [44, 39], [44, 40], [44, 38], [52, 26], [53, 26], [73, 26], [82, 33], [82, 34], [50, 54], [51, 54], [44, 48]] }).put('rubble', [53, 26], [73, 26], [82, 33], [50, 54], [44, 48], [54, 25], [72, 25], [43, 47]);
  p.box(45, 38, 81, 40, 'gravel').box(62, 27, 64, 53, 'gravel');
  // North of the street: Ulfang, the armourer, the chapel, the gym.
  p.house(46, 28, 53, 36, 'mountain', 'burnt', { doors: [[49, 36]] }).put('anvil', [49, 32]).put('fire', [47, 29], [52, 29]);
  p.house(55, 28, 61, 36, 'log', 'planks', { doors: [[58, 36]] }).box(56, 32, 60, 32, 'counter').put('anvil', [56, 29]);
  p.house(65, 28, 71, 36, 'temple', 'marble', { doors: [[68, 36]] }).put('altar', [68, 29]).put('carpet', [68, 31], [68, 32], [68, 33], [68, 34], [68, 35]);
  p.house(73, 28, 80, 36, 'log', 'planks', { doors: [[76, 36]] }).put('ring', [75, 33], [78, 33]);
  // South of it: the inn, the lockers, the furrier and bowyer, the apothecary.
  p.house(46, 42, 53, 50, 'log', 'planks', { doors: [[49, 42]] }).box(47, 46, 50, 46, 'counter').put('cask', [47, 49], [48, 49]).put('campfire', [52, 47]).put('table', [52, 44]);
  p.house(55, 42, 61, 50, 'log', 'planks', { doors: [[58, 42]] }).box(56, 46, 60, 46, 'counter').put('barrel', [60, 49]);
  p.house(65, 42, 71, 50, 'log', 'planks', { doors: [[68, 42]] }).box(66, 46, 70, 46, 'counter');
  p.house(73, 42, 80, 50, 'log', 'planks', { doors: [[76, 42]] }).box(74, 46, 79, 46, 'counter').put('shelf', [74, 49], [75, 49], [79, 49]);
  for (const x of [49, 58, 68, 76]) p.box(x, 37, x, 37, 'gravel').box(x, 41, x, 41, 'gravel');
  // The well, behind a door that somebody thought it needed.
  p.house(4, 43, 12, 51, 'granite', 'slate', { doors: [[8, 43]] }).put('pillar', [6, 45], [10, 45], [6, 49], [10, 49]).box(7, 40, 9, 42, 'snow').road([[27, 36], [18, 41], [8, 41]], 2, 'snow');
  // The foot of the glacier.
  p.box(56, 0, 83, 5, 'greyrock').box(64, 0, 73, 7, 'ice').box(71, 8, 80, 13, 'snow');
  p.box(35, 8, 39, 11, 'snow').put('grave', [37, 7]);
  p.edge('greyrock');
}

// ---- the haunted house, and the shrine below it ----

// The house is a maze: small rooms, and one way through them all. house.js says
// where they are. A few closets lead nowhere, and something waits in each.
const mansion = plan(60, 42, 82, 'dirt', 'rock');
{
  const p = mansion, { box: [x0, y0, x1, y1], front: [fx, fy], rooms, doors, things } = house;
  p.caves([2, 2, 12, 39], 'cave', 0.36).box(3, 4, 8, 9, 'cave').road([[5, 7], [9, 16], [12, fy]], 2, 'cave').box(11, fy - 3, x0 - 1, fy + 3, 'grass').sow('deadweird', 0.05, 'cave').put('grave', [12, fy - 3], [13, fy + 3]);
  p.house(x0, y0, x1, y1, 'sooty', 'logs');
  for (const [a, b, c, d] of rooms) p.wall('sooty', [a, b, c, b], [a, d, c, d], [a, b, a, d], [c, b, c, d]);
  p.doors('sooty', [fx, fy], ...doors);
  for (const [thing, at] of Object.entries(things)) p.put(thing, ...at);
  p.sow('stain', 0.02, 'logs').edge('rock');
}

// Below it one long hallway, with coffins in its niches, that turns once and ends
// at the shrine. The shrine is wide enough to get away from what he casts.
const cellar = plan(56, 40, 83, 'dirt', 'rock');
{
  const p = cellar;
  p.box(2, 33, 49, 36, 'dirty').box(46, 20, 49, 36, 'dirty');
  for (const [x, y] of [[8, 31], [17, 31], [29, 31], [38, 31], [13, 37], [22, 37], [34, 37], [43, 37]]) p.box(x, y, x + 1, y + 1, 'dirty').put('opencoffin', [x, y === 31 ? 31 : 38]).put('coffin', [x + 1, y === 31 ? 31 : 38]);
  p.box(50, 29, 51, 30, 'dirty').put('opencoffin', [51, 29]).box(50, 24, 51, 24, 'dirty').put('coffin', [51, 24]);
  p.box(5, 34, 46, 35, 'carpet').put('pillar', [11, 34], [20, 35], [26, 34], [37, 35], [47, 27]).put('fire', [2, 33], [49, 36], [49, 20]);
  // The shrine: a rounded room, higher on one side, with the altar in its far corner.
  p.box(24, 8, 44, 26, 'dirty').blob(28, 13, 12, 9, 'dirty', 0.08).blob(28, 13, 7, 6, 'skulls', 0.06).box(38, 3, 44, 7, 'rock').wall('skull', [45, 19, 45, 27]).doors('skull', [45, 23]);
  p.put('skullaltar', [20, 11], [20, 12]).put('fire', [21, 8], [20, 16], [43, 9], [43, 25]).put('pillar', [35, 9], [38, 16], [33, 21], [25, 20], [41, 21]);
  p.sow('stain', 0.04, 'dirty').sow('bones', 0.05, 'dirty').edge('rock');
}

// ---- eighty feet up: the glacier ----

const glacier = plan(88, 60, 84, 'snow');
{
  const p = glacier;
  p.blob(46, 30, 24, 16, 'ice', 0.12).blob(74, 46, 10, 9, 'ice', 0.1).sow('snowpine', 0.07, 'snow').sow('stones', 0.03, 'snow').sow('greyrock', 0.03, 'ice').sow('greyrock', 0.02, 'snow');
  // Paths round the ice, so nobody has to cross it.
  p.road([[8, 52], [20, 50], [46, 52], [62, 54]], 3, 'snow', 0.08).road([[20, 50], [16, 30], [20, 10], [46, 8], [68, 12], [80, 8]], 3, 'snow', 0.08).road([[62, 54], [66, 36], [68, 12]], 3, 'snow', 0.08);
  // The griffins' lair in the north-west, the Titan's ring of stones, Kaza's hut.
  p.box(2, 2, 14, 16, 'greyrock').blob(8, 9, 5, 5, 'cave', 0.06).road([[8, 9], [18, 12]], 3, 'cave').sow('bones', 0.15, 'cave');
  p.blob(66, 13, 9, 6, 'slate', 0.06).put('stone', [60, 9], [72, 9], [60, 17], [72, 17]).put('rubble', [64, 16], [69, 10]);
  p.house(24, 40, 32, 47, 'log', 'planks', { doors: [[28, 47]] }).put('rug', [27, 43], [28, 43], [29, 43]).put('campfire', [31, 41]).box(27, 48, 29, 50, 'snow');
  p.blob(74, 46, 5, 4, 'ice', 0).sow('bones', 0.12, 'ice', [68, 40, 80, 52]);
  p.box(5, 49, 11, 55, 'snow').box(77, 5, 83, 11, 'snow').edge('greyrock');
}

// ---- higher: the bridge of ice, and the wyrms' caves south of it ----

const bridge = plan(86, 56, 85, 'air');
{
  const p = bridge;
  p.box(0, 0, 85, 16, 'greyrock').blob(16, 9, 13, 6, 'snow', 0.06).blob(44, 9, 19, 6, 'snow', 0.06).blob(72, 9, 11, 6, 'snow', 0.06).box(5, 5, 78, 11, 'snow').sow('snowpine', 0.05, 'snow').sow('stones', 0.03, 'snow');
  p.box(0, 28, 85, 55, 'greyrock').caves([2, 31, 83, 53], 'cave', 0.38).box(42, 28, 47, 34, 'cave').road([[44, 33], [30, 42], [10, 46]], 3, 'cave', 0.05).road([[44, 33], [60, 42], [77, 48]], 3, 'cave', 0.05);
  // The bridge itself. It is wide enough, if one doesn't look down.
  p.box(43, 12, 46, 30, 'ice').box(42, 11, 47, 13, 'snow');
  p.sow('stalagmite', 0.03, 'cave').sow('bones', 0.06, 'cave').sow('rubble', 0.04, 'cave').box(74, 45, 80, 51, 'cave').box(6, 6, 10, 10, 'snow').edge('greyrock');
}

// ---- the hoard, and the small building at fourteen hundred feet ----

const hoard = plan(66, 50, 86, 'cave', 'greyrock');
{
  const p = hoard;
  p.box(3, 34, 62, 47, 'snow').sow('snowpine', 0.07, 'snow').sow('stones', 0.03, 'snow').road([[56, 42], [40, 40], [14, 42]], 3, 'snow').box(53, 39, 59, 45, 'snow');
  p.house(8, 36, 18, 45, 'mountain', 'slab', { doors: [[18, 41]] }).put('pillar', [10, 38], [16, 38], [10, 43], [16, 43]).box(19, 40, 21, 42, 'snow');
  // The drake's cave, with what it has brought home.
  p.road([[36, 40], [36, 28]], 5, 'cave').blob(36, 18, 18, 11, 'cave', 0.08).blob(38, 15, 8, 5, 'skulls', 0.05).road([[20, 16], [8, 8]], 3, 'cave').box(5, 5, 11, 11, 'cave');
  p.put('pillar', [28, 14], [28, 22], [44, 22], [46, 12]).sow('bones', 0.12, 'cave').sow('stalagmite', 0.02, 'cave').edge('greyrock');
}

const crypt = plan(70, 62, 87, 'slab', 'rock');
{
  const p = crypt;
  p.box(29, 50, 40, 58, 'slab').box(33, 6, 36, 52, 'slab');
  // Halls on both sides of the long one, two and two.
  for (const y of [38, 24]) for (const x of [6, 44]) {
    p.box(x, y, x + 19, y + 9, 'slab').put('pillar', [x + 4, y + 2], [x + 15, y + 2], [x + 4, y + 7], [x + 15, y + 7]).put('coffin', [x + 7, y + 1], [x + 12, y + 1], [x + 7, y + 8], [x + 12, y + 8]);
    p.box(x < 30 ? 26 : 37, y + 4, x < 30 ? 32 : 43, y + 5, 'slab');
  }
  p.road([[15, 28], [15, 42]], 2, 'slab').road([[54, 28], [54, 42]], 2, 'slab');
  // The apparition's hall, at the end of the north hallway.
  p.box(20, 4, 49, 18, 'dirty').put('pillar', [25, 7], [44, 7], [25, 15], [44, 15], [31, 11], [38, 11]).put('fire', [21, 5], [48, 5], [21, 17], [48, 17]).put('opencoffin', [34, 5], [35, 5]).box(34, 8, 35, 49, 'carpet');
  p.sow('bones', 0.05, 'slab').sow('stain', 0.02, 'dirty').sow('rubble', 0.03, 'slab').put('altar', [31, 52]).edge('rock');
}

// ---- five thousand four hundred feet: nothing but cloud ----

const clouds = plan(80, 58, 88, 'air');
{
  const p = clouds;
  for (const [x, y, w, h] of [[68, 9, 8, 6], [48, 10, 9, 6], [26, 9, 11, 6], [66, 28, 9, 7], [68, 48, 8, 6], [50, 38, 6, 13]]) p.blob(x, y, w, h, 'snow', 0.1);
  p.road([[68, 9], [48, 10], [26, 9]], 3, 'snow').road([[68, 9], [66, 28], [68, 48]], 3, 'snow').road([[66, 28], [50, 32]], 3, 'snow').road([[48, 10], [50, 32]], 3, 'snow').road([[68, 48], [50, 46]], 3, 'snow');
  p.sow('stone', 0.012, 'snow');
  // Three doors. Two of them are cupboards.
  p.house(3, 24, 44, 54, 'dragon', 'marble', { doors: [[44, 29], [44, 39], [44, 49]] }).wall('dragon', [37, 25, 37, 53], [38, 34, 43, 34], [38, 44, 43, 44]).put('clear', [37, 38], [37, 39], [37, 40]).box(45, 27, 47, 51, 'snow');
  p.blob(17, 39, 9, 8, 'blue', 0.04).put('pillar', [10, 30], [24, 30], [10, 48], [24, 48], [31, 34], [31, 44]).put('altar', [40, 27], [40, 51]).put('bones', [12, 36], [15, 44], [21, 42], [14, 33], [20, 35]);
  p.box(65, 6, 71, 12, 'snow');
}

// Who lives in the house: somebody in every closet, and in four rooms of five.
// Bats have the empty rooms, and some of the others too. The first hall and the
// one with the stair are left alone.
const bats = (box, packs = 1, least = 2) => ({ box, packs, kinds: [['housebat', 1, least, 3]] });
const tenants = house.rooms.flatMap(([x0, y0, x1, y1], n) => {
  const way = house.rooms.length - house.closets, box = [x0 + 1, y0 + 1, x1 - 1, y1 - 1];
  if (n >= way) return [{ box, packs: 1, kinds: [['shadow', 1, 1, 1], ['houseghoul', 1, 2, 2]] }];
  if (!n || n === way - 1) return [];
  if (n % 5 === 2) return [bats(box, 1, 3)];
  return [{ box, packs: 1, kinds: [['shade', 3, 1, 1], ['shadow', 1.5, 1, 1], ['houseghoul', 2, 1, 2], ['housearcher', 2, 1, 3]] }, ...(n % 5 === 0 || n % 5 === 3 ? [bats(box)] : [])];
});

export default {
  id: 'rift', name: 'Rift Glacier', rose: 'Compass Rose (unaligned)', home: ['rifttown', 27, 24], giver: 'warden', call: 'the warden',
  find: 'The warden, by the portal on the frozen lake, has work for you.',
  offer: 'I used to hand these out one by one. Then I noticed it was me doing all the waiting. Here’s the lot.',
  over: 'That was all of it, and the list is older than I am. I’ve no idea what a warden does with a quiet glacier. Fish, I suppose.',
  levels: {
    rifttown: {
      name: 'Rift Glacier Town', plan: town, safe: [[21, 18, 33, 28], [44, 26, 82, 54], [35, 8, 39, 11], [73, 8, 80, 13]],
      portals: [{ id: 'rifttown', name: 'Rift Glacier Town', at: [27, 22], town: true }],
      npcs: [
        { id: 'warden', name: 'The warden of the rift', sprite: 157, at: [30, 22], front: [30, 23], role: 'bounties' },
        { id: 'riftjeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [24, 22], front: [24, 23], role: 'jeweler' },
        { id: 'riftghost', name: 'The ghost by the lake', sprite: 14, at: [37, 9], front: [37, 10], role: 'heal' },
        { id: 'ulfang', name: 'Ulfang', sprite: 85, at: [49, 31], front: [49, 33], role: 'favour',
          trade: { needs: ['crystalshaft', 'spearhead'], gives: { base: 'ulfangspear', plus: 7 }, label: 'Give the shaft and the spearhead', done: 'Ulfang’s spear is yours. It fits in the offhand, and comes back when thrown.',
            lacking: 'I made a spear once, for one dragon. It broke in her. The golems in the crypt dragged off the shaft, blue crystal, you can’t mistake it. The spirits in the clouds have the head. Bring me both, and I’ll make it whole.',
            words: 'There’s the crack. There’s the bend. I remember every bit of it. Give me the hammer, no, the small one. This time I’ll make it so that it can’t break.' } },
        { id: 'riftarms', name: 'Ulfang’s apprentice', sprite: 60, at: [58, 30], front: [58, 33], role: 'shop', stock: 'armoury', deep: 30 },
        { id: 'riftpriest', name: 'The chaplain', sprite: 39, at: [67, 30], front: [67, 32], role: 'train', skills: ['magic'], only: ['thaum'], says: 'We’re close to the sky here. You needn’t shout.', refuse: 'My lessons are for those who pray. The ghost by the lake mends everyone else.' },
        { id: 'riftgym', name: 'The master of arms', sprite: 105, at: [76, 30], front: [76, 32], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow'], says: 'Forget what worked further south. Up here, the first mistake is the only one.' },
        { id: 'riftinn', name: 'The innkeeper', sprite: 59, at: [48, 48], front: [48, 45], role: 'rest', words: 'The wall fell down before my time. The beds are warm, though, and nothing has come through the gap that I couldn’t charge for a room.' },
        { id: 'riftlockers', name: 'Your locker', sprite: 59, at: [57, 48], front: [57, 45], role: 'locker' },
        { id: 'riftthief', name: 'The guildmaster', sprite: 114, at: [59, 48], front: [59, 45], role: 'train', skills: ['magic', 'dagger', 'bow'], only: ['thief'], says: 'Snow keeps your footprints. So walk in somebody else’s.', refuse: 'I only mind the lockers. Honestly. Ask anyone.' },
        { id: 'riftfurs', name: 'The furrier', sprite: 60, at: [67, 48], front: [67, 45], role: 'shop', stock: 'hides', deep: 30, sells: ['furboots'] },
        { id: 'riftbows', name: 'The bowyer', sprite: 85, at: [69, 48], front: [69, 45], role: 'shop', stock: 'bows', deep: 30 },
        { id: 'riftherbs', name: 'The apothecary', sprite: 60, at: [75, 48], front: [75, 45], role: 'shop', stock: 'potions' },
        { id: 'riftwizard', name: 'The hermit wizard', sprite: 153, at: [77, 48], front: [77, 45], role: 'train', skills: ['magic'], only: ['wizard', 'summoner'], says: 'I came for the silence. Very well. Show me your lightning, quietly.', refuse: 'You’ve no gift for it. Buy a potion and shut the door.' },
        { id: 'difrod', name: 'Difrod', sprite: 131, at: [78, 10], front: [77, 10], role: 'favour',
          trade: { needs: ['titanheart'], once: true, cls: 'knight', label: 'Give the Titan’s heart', done: 'Your health is 24 higher, for good.',
            refuse: 'I teach knights, and nobody else. It isn’t personal. The rope behind me goes up to the glacier.',
            lacking: 'A knight! Then here’s your lesson. The Titan walks the glacier at the top of this rope. Stand in front of that maul, bring me its owner’s heart, and I’ll show you what to do with your own.',
            words: 'Still warm. Put your hand on it. There. Feel how slowly it beats? Do likewise.', after: 'I’ve nothing left to teach you. Breathe slowly.' } },
        { id: 'riftsage', name: 'The old climber', sprite: 162, at: [25, 26], front: [26, 26], role: 'advice', tips: [
          'The town is south-east, behind what’s left of the wall. The rope to the glacier is north-east of it, by the frozen falls.',
          'There’s a well in the south-west, with a door on it. Something at the bottom keeps house.',
          'The house down the well has one way through it, and it takes in nearly every room. If a door leads into a closet, go back.',
          'Pazuzu has three bats. Kill the last one and he calls three more. Leave him one, and it’s only one.',
          'The blue ice up there burns bare feet. The furrier sells boots, and there’s a way round on the snow.',
          'The Titan’s maul comes down slowly, but it’s wide. Two paces back, and then in.',
          'The ice dragon breathes in a line. The Titan runs in one. Don’t stand in line.',
          'Past the ice bridge, the caves in the south belong to the wyrms. The way on is at their east end.',
          'The small building by the drake’s cave has a portal in it. It goes to a crypt. I looked in once. I didn’t knock.',
          'The apparition stands at the end of the north hallway. People go in for Thor’s hammer, and come out with a helm, or the other way round, or not.',
          'Three doors in the clouds, and Lucy behind one. She smells magic, so hiding won’t help you.',
          'When Lucy calls her four spirits, leave her be and see to them. Then see to her.',
          'Ulfang made a spear for Lucy once. It only wants mending.',
          'Death spells come in every shape here. A ring against death is worth more than a thick coat.',
        ] },
      ],
      critters: [[60, 60, 39, 6], [59, 70, 39, 5], [97, 28, 25, 3]],
      spawns: [
        { box: [2, 2, 20, 42], packs: 5, kinds: [['riftwolf', 2, 2, 3], ['rifttiger', 1, 1, 1]] },
        { box: [40, 6, 68, 22], packs: 4, kinds: [['riftwolf', 2, 2, 3], ['rifttroll', 1, 1, 1]] },
        { box: [14, 40, 42, 54], packs: 4, kinds: [['riftwolf', 1, 2, 3], ['shade', 1, 1, 1]] },
      ],
    },
    riftmansion: {
      name: 'The haunted mansion', dark: true, plan: mansion, slot: [74, 50], redrawn: true,
      portals: [{ id: 'riftmansion', name: 'The haunted mansion', at: [13, 25], hidden: true }],
      spawns: [
        { box: [2, 12, 14, 39], packs: 3, kinds: [['shade', 1, 1, 1], ['houseghoul', 2, 1, 2]] },
        ...tenants,
      ],
    },
    riftcellar: {
      name: 'The shrine of Pazuzu', dark: true, tint: 'rgba(70, 20, 60, .16)', plan: cellar, slot: [56, 40], redrawn: true,
      // New: who has come through the house once need not do it again.
      portals: [{ id: 'riftcellar', name: 'The shrine of Pazuzu', at: [5, 35], hidden: true }],
      spawns: [
        { box: [9, 33, 18, 36], packs: 5, kinds: [['houseghoul', 3, 1, 2], ['housewraith', 2, 1, 1]] },
        { box: [19, 33, 28, 36], packs: 5, kinds: [['houseghoul', 2, 1, 2], ['housewraith', 2, 1, 2], ['housevampire', 1, 1, 1]] },
        { box: [29, 33, 38, 36], packs: 5, kinds: [['houseghoul', 1, 1, 2], ['housewraith', 2, 1, 2], ['housevampire', 2, 1, 1]] },
        { box: [39, 33, 49, 36], packs: 5, kinds: [['housewraith', 1, 1, 2], ['housevampire', 2, 1, 1]] },
        { box: [46, 21, 49, 32], packs: 5, kinds: [['houseghoul', 1, 1, 2], ['housevampire', 2, 1, 2]] },
        bats([9, 33, 24, 36], 2, 3), bats([25, 33, 40, 36], 2, 3), bats([41, 33, 49, 36], 1, 3), bats([46, 21, 49, 32], 1, 3),
      ],
      bosses: [{ kind: 'pazuzu', at: [29, 14] }],
    },
    riftglacier: {
      name: 'The glacier', cold: true, plan: glacier, safe: [[24, 40, 32, 50]],
      npcs: [
        { id: 'kaza', name: 'Yasashii Kaza', sprite: 143, at: [28, 42], front: [28, 44], role: 'train', skills: ['hand'], says: 'The name means gentle wind. You’ll see why when you’re lying down.' },
      ],
      spawns: [
        { box: [16, 4, 84, 56], packs: 21, kinds: [['rifttroll', 4, 1, 2], ['riftogre', 3, 1, 1], ['riftwolf', 2, 2, 3], ['rifttiger', 2, 1, 1], ['riftlizard', 2, 1, 1]] },
        { box: [3, 4, 14, 15], packs: 5, kinds: [['riftgriffin', 1, 1, 2]] },
      ],
      bosses: [{ kind: 'titan', at: [66, 13] }, { kind: 'riftdragon', at: [74, 46] }],
    },
    riftbridge: {
      name: 'The bridge of ice', cold: true, plan: bridge,
      portals: [{ id: 'riftbridge', name: 'The bridge of ice', at: [40, 9], hidden: true }],
      spawns: [
        { box: [14, 3, 82, 14], packs: 8, kinds: [['darkling', 2, 1, 1], ['rifttiger', 2, 1, 1], ['riftlizard', 1, 1, 2]] },
        { box: [2, 34, 83, 53], packs: 17, kinds: [['riftwyrm', 3, 1, 1], ['darkling', 3, 1, 1], ['riftlizard', 1, 1, 2]] },
      ],
    },
    rifthoard: {
      name: 'The drake’s hoard', plan: hoard,
      portals: [{ id: 'rifthoard', name: 'The drake’s hoard', at: [56, 40], hidden: true }],
      spawns: [
        { box: [20, 35, 50, 46], packs: 5, kinds: [['darkling', 2, 1, 2], ['riftgriffin', 1, 1, 1], ['riftwyrm', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'riftdrake', at: [38, 16] }],
    },
    riftcrypt: {
      name: 'The crypt', dark: true, plan: crypt, safe: [[29, 53, 40, 58]],
      npcs: [{ id: 'riftspirit', name: 'The lawful spirit', sprite: 14, at: [31, 56], front: [32, 56], role: 'heal' }],
      spawns: [
        { box: [6, 24, 26, 48], packs: 8, kinds: [['golem', 2, 1, 1], ['ironwraith', 2, 1, 2]] },
        { box: [43, 24, 63, 48], packs: 10, kinds: [['golem', 2, 1, 1], ['ironwraith', 2, 1, 2], ['cryptwight', 1, 1, 2], ['cryptarcher', 1.5, 1, 3]] },
        { box: [33, 21, 36, 46], packs: 3, kinds: [['cryptwight', 1, 1, 1], ['ironwraith', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'apparition', at: [34, 9] }],
    },
    riftclouds: {
      name: 'The clouds', plan: clouds,
      // New: whoever has beaten her can go straight on to the desert.
      portals: [{ id: 'riftsky', name: 'The ring behind Lucy', at: [6, 39], hidden: true, to: 'tamarisk' }],
      spawns: [
        { box: [14, 3, 60, 18], packs: 6, kinds: [['cloudspirit', 3, 1, 1], ['darkling', 1, 1, 1]] },
        { box: [48, 20, 77, 54], packs: 9, kinds: [['cloudspirit', 3, 1, 2], ['darkling', 1, 1, 1]] },
      ],
      bosses: [{ kind: 'lucy', at: [17, 39] }],
    },
  },
  links: [
    { from: ['rifttown', 8, 47], to: ['riftmansion', 5, 6], by: 'pit' },
    { from: ['riftmansion', ...house.stair], to: ['riftcellar', 3, 35] },
    { from: ['riftglacier', 8, 52], to: ['rifttown', 74, 10], by: 'rope' },
    { from: ['riftbridge', 8, 8], to: ['riftglacier', 80, 8], by: 'rope' },
    { from: ['rifthoard', 56, 43], to: ['riftbridge', 77, 48], by: 'rope' },
    { from: ['rifthoard', 13, 41], to: ['riftcrypt', 34, 56], by: 'gate' },
    { from: ['riftclouds', 68, 9], to: ['rifthoard', 8, 8], by: 'rope' },
  ],
  quests: [
    { kind: 'shade', count: 5, level: 29, title: 'The house down the well', where: 'The haunted mansion. The well is in the south-west, behind a door', at: ['rifttown', 8, 47], lair: ['riftmansion', 22, 27],
      ask: 'You came through the Overlord’s ring, or somebody’s ring, and you’re still standing. Good. I’m the warden here. There’s a well in the south-west with a door on it, and a house at the bottom, and the house is occupied. Shades. They curse, so don’t stand about. Five.', done: 'The well’s stopped whispering. I’d got used to it, to be honest.' },
    { kind: 'rifttroll', count: 4, level: 30, title: 'Up the rope', where: 'The glacier. The rope is north-east of the town, by Difrod', at: ['rifttown', 74, 10], lair: ['riftglacier', 20, 30],
      ask: 'Trolls and ogres hold the glacier above us. When they’re hungry they come down the rope, one at a time, which is the only reason there’s still a town. Go up it the other way. Four trolls.', done: 'No visitors all night. The innkeeper’s complaining.' },
    { kind: 'pazuzu', count: 1, level: 31, title: 'The west wind', where: 'The shrine under the haunted mansion, at the end of the long hallway', at: ['rifttown', 8, 47], lair: ['riftcellar', 29, 14],
      ask: 'The house down the well has a basement, and the basement has a shrine to Pazuzu. People used to leave him things so that he’d stay away. Then they stopped. The house goes round and round, so give it time. He keeps three bats. If the last one dies he calls three more, so leave him one.', done: 'The wind’s gone round to the north. It’s colder, and I’ve never liked it better.' },
    { kind: 'riftgriffin', count: 3, level: 31, title: 'The lair in the rocks', where: 'The north-west corner of the glacier', at: ['rifttown', 74, 10], lair: ['riftglacier', 8, 9],
      ask: 'The griffins of Kesmai are pigeons. Ours nest in the rocks in the north-west of the glacier, and they’ve started taking the big sheep. We only had big sheep. Three.', done: 'I found one of the sheep. It’s fine. It’s just very quiet now.' },
    { kind: 'riftdragon', count: 1, level: 32, title: 'The ice dragon', where: 'The south-east of the glacier', at: ['rifttown', 74, 10], lair: ['riftglacier', 74, 46],
      ask: 'There’s an ice dragon in the south-east of the glacier. The one in your underworld is said to be a cousin, on the small side of the family. When you see the line in the snow, don’t be on it.', done: 'It’s thawing a little. Only a little. We’re not savages.' },
    { kind: 'titan', count: 1, level: 33, title: 'The Titan', where: 'The ring of stones in the north-east of the glacier', at: ['rifttown', 74, 10], lair: ['riftglacier', 66, 13],
      ask: 'He was here before the glacier, and he thinks it’s his. His maul weighs more than my house. He stands in the ring of stones by the rope up, so there’s no going on without him knowing. If you’re a knight, have a word with Difrod first.', done: 'So that was the noise. I thought it was the mountain.' },
    { kind: 'riftwyrm', count: 3, level: 33, title: 'Wyrms under the bridge', where: 'The caves south of the bridge of ice', at: ['riftglacier', 80, 8], lair: ['riftbridge', 44, 36],
      ask: 'Up from the Titan’s stones there’s a bridge made of ice. South of it are caves, and wyrms as long as the street. They were there first, but so was everybody. Three.', done: 'And the bridge held. I never did tell you I wasn’t sure.' },
    { kind: 'riftdrake', count: 1, level: 33, title: 'The hoard', where: 'The cave above the wyrms', at: ['riftbridge', 77, 48], lair: ['rifthoard', 38, 16],
      ask: 'At the east end of the wyrms’ caves a rope goes up to a ledge, and on it a drake sleeps on everything it ever stole. It spits lightning, and lightning goes where it likes. Mostly in a line.', done: 'Did you see a teapot in there? Blue? No matter.' },
    { kind: 'ironwraith', count: 4, level: 33, title: 'Those who were knights', where: 'The crypt, through the small building by the drake’s cave', at: ['rifthoard', 13, 41], lair: ['riftcrypt', 15, 42],
      ask: 'In the small building by the drake’s cave there’s a portal to a crypt. The dead in it wore iron, and still do, and their touch takes the strength out of you. There’s a spirit just inside who’ll patch you up. Four of them.', done: 'I read their names out this morning. Somebody ought to.' },
    { kind: 'apparition', count: 1, level: 34, title: 'The end of the north hallway', where: 'The north end of the crypt', at: ['rifthoard', 13, 41], lair: ['riftcrypt', 34, 9],
      ask: 'At the end of the north hallway stands an apparition. Nobody knows whose. It keeps two things, Thor’s hammer and a helm that sees in the dark, and gives them up one at a time, and not willingly. Mind the wights it calls.', done: 'You’ve gone a bit grey at the edges. It’ll pass. It mostly passes.' },
    { kind: 'lucy', count: 1, level: 35, title: 'Lucy', where: 'Behind one of three doors in the clouds, above the drake’s cave', at: ['rifthoard', 8, 8], lair: ['riftclouds', 17, 39], item: { base: 'drakepotion', qty: 3 },
      ask: 'I put Lucy at the bottom of the list so you’d see her last. Behind the drake’s cave a rope goes up into the clouds, and there she lives, behind one of three doors. She’s a dragon, she’s made of weather, and four spirits come when she calls. Ulfang broke a spear on her when he was young. See him before you go. Then see me after. Please.', done: 'The sky’s been blue since noon. The children asked me what was wrong with it. I had to go and stand behind the smithy for a while.' },
  ],
};
