// Rift Glacier: a town by a frozen lake, a haunted house at the bottom of a
// well, and a climb of more than five thousand feet to a dragon in the clouds.
//
// From what players of the older Island of Kesmai wrote down: the places and
// how they join up, the ghost, the well and the house, Ulfang and his spear,
// Difrod, Yasashii Kaza, who lives on each level, the hall in the crypt with a
// hammer or a helm at its end, and Lucy behind one of three doors. New: every
// map, the bounties and the warden who gives them, the shops, and that Pazuzu
// is at home in his shrine. Left out: a floor of unseen walls under the house,
// a plant that eats people, and that the way in went only one way.

import { plan } from './draw.js';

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

// ---- the haunted house, and the shrine in its basement ----

const mansion = plan(74, 50, 82, 'dirt', 'rock');
{
  const p = mansion;
  p.caves([2, 2, 21, 47], 'cave', 0.38).box(4, 5, 9, 10, 'cave').road([[6, 8], [12, 18], [22, 25]], 2, 'cave').box(18, 22, 23, 28, 'grass').sow('deadweird', 0.05, 'cave').put('grave', [19, 22], [21, 28]);
  p.house(24, 3, 71, 46, 'sooty', 'logs', { doors: [[24, 25]] }).wall('sooty', [25, 21, 70, 21], [25, 29, 70, 29], [36, 4, 36, 20], [48, 4, 48, 20], [59, 4, 59, 20], [38, 30, 38, 45], [54, 30, 54, 45])
    .doors('sooty', [30, 21], [42, 21], [53, 21], [65, 21], [31, 29], [46, 29], [62, 29], [48, 12], [38, 37]);
  p.box(25, 24, 70, 26, 'carpet').box(25, 25, 25, 25, 'carpet');
  // Kitchen, laundry, library, master bedroom; then parlour, ballroom, study.
  p.put('campfire', [30, 5]).put('table', [28, 11], [32, 11], [28, 14]).put('barrel', [26, 5], [26, 6]).put('cask', [34, 5], [34, 6]);
  p.put('barrel', [38, 5], [40, 5]).put('spring', [44, 9]).put('stores', [46, 5], [45, 5]);
  for (const y of [6, 9, 15, 18]) for (let x = 50; x < 58; x++) if (x !== 53) p.put('shelf', [x, y]);
  p.put('cot', [68, 6]).put('rug', [64, 10], [65, 10], [66, 10], [64, 11], [65, 11], [66, 11]).put('fire', [61, 5]);
  p.put('fire', [31, 44]).put('rug', [30, 37], [31, 37], [32, 37]).put('table', [28, 34], [34, 40]);
  p.box(41, 33, 51, 42, 'rose').put('pillar', [42, 34], [50, 34], [42, 41], [50, 41]);
  p.put('table', [57, 33], [67, 33]).put('skulls', [61, 40], [63, 40], [62, 41]).put('stain', [62, 34], [60, 36], [46, 37], [31, 13], [65, 14]);
  p.sow('web', 0.012, 'logs').sow('stain', 0.015, 'logs').edge('rock');
}

const cellar = plan(56, 40, 83, 'dirt', 'rock');
{
  const p = cellar;
  p.box(4, 4, 15, 13, 'dirty').box(4, 18, 15, 25, 'dirty').box(4, 30, 15, 36, 'dirty').road([[10, 9], [10, 33]], 2, 'dirty').road([[10, 21], [26, 21]], 3, 'dirty');
  p.box(24, 4, 51, 36, 'dirty').sow('stain', 0.03, 'dirty').sow('bones', 0.04, 'dirty');
  // A rock like a skull, the shrine behind it, and pillars that stop fire.
  p.blob(31, 21, 3, 2.4, 'skulls', 0).put('rock', [30, 20], [32, 20], [31, 22]).blob(43, 20, 6, 6, 'skulls', 0.03).put('skullaltar', [48, 20], [48, 21]).put('fire', [48, 17], [48, 24], [25, 5], [25, 35], [50, 5], [50, 35]);
  p.put('pillar', [36, 12], [44, 10], [36, 29], [44, 31], [39, 20]).put('coffin', [6, 6], [13, 6], [6, 32], [13, 32]).put('barrel', [5, 24], [6, 24]).edge('rock');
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
      name: 'The haunted mansion', dark: true, plan: mansion,
      portals: [{ id: 'riftmansion', name: 'The haunted mansion', at: [21, 25], hidden: true }],
      spawns: [
        { box: [2, 12, 20, 47], packs: 5, kinds: [['shade', 1, 1, 1], ['houseghoul', 2, 1, 2]] },
        { box: [25, 4, 70, 20], packs: 12, kinds: [['shade', 3, 1, 2], ['shadow', 2, 1, 1], ['houseghoul', 2, 1, 2], ['housearcher', 2, 1, 3]] },
        { box: [28, 22, 70, 28], packs: 3, kinds: [['shade', 2, 1, 1], ['shadow', 1, 1, 1]] },
        { box: [25, 30, 70, 45], packs: 10, kinds: [['shade', 3, 1, 2], ['shadow', 2, 1, 1], ['houseghoul', 2, 1, 2], ['housearcher', 2, 1, 3]] },
      ],
    },
    riftcellar: {
      name: 'The shrine of Pazuzu', dark: true, tint: 'rgba(70, 20, 60, .16)', plan: cellar,
      spawns: [{ box: [4, 17, 15, 36], packs: 3, kinds: [['shadow', 1, 1, 1], ['houseghoul', 1, 1, 2]] }],
      bosses: [{ kind: 'pazuzu', at: [43, 20] }],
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
    { from: ['rifttown', 8, 47], to: ['riftmansion', 6, 7], by: 'pit' },
    { from: ['riftmansion', 66, 42], to: ['riftcellar', 7, 9] },
    { from: ['riftglacier', 8, 52], to: ['rifttown', 74, 10], by: 'rope' },
    { from: ['riftbridge', 8, 8], to: ['riftglacier', 80, 8], by: 'rope' },
    { from: ['rifthoard', 56, 43], to: ['riftbridge', 77, 48], by: 'rope' },
    { from: ['rifthoard', 13, 41], to: ['riftcrypt', 34, 56], by: 'gate' },
    { from: ['riftclouds', 68, 9], to: ['rifthoard', 8, 8], by: 'rope' },
  ],
  quests: [
    { kind: 'shade', count: 5, level: 29, title: 'The house down the well', where: 'The haunted mansion. The well is in the south-west, behind a door', at: ['rifttown', 8, 47], lair: ['riftmansion', 42, 25],
      ask: 'You came through the Overlord’s ring, or somebody’s ring, and you’re still standing. Good. I’m the warden here. There’s a well in the south-west with a door on it, and a house at the bottom, and the house is occupied. Shades. They curse, so don’t stand about. Five.', done: 'The well’s stopped whispering. I’d got used to it, to be honest.' },
    { kind: 'rifttroll', count: 4, level: 30, title: 'Up the rope', where: 'The glacier. The rope is north-east of the town, by Difrod', at: ['rifttown', 74, 10], lair: ['riftglacier', 20, 30],
      ask: 'Trolls and ogres hold the glacier above us. When they’re hungry they come down the rope, one at a time, which is the only reason there’s still a town. Go up it the other way. Four trolls.', done: 'No visitors all night. The innkeeper’s complaining.' },
    { kind: 'pazuzu', count: 1, level: 31, title: 'The west wind', where: 'The shrine under the haunted mansion', at: ['rifttown', 8, 47], lair: ['riftcellar', 43, 20],
      ask: 'The house down the well has a basement, and the basement has a shrine to Pazuzu. People used to leave him things so that he’d stay away. Then they stopped. He throws curses and fire by turns, and there are pillars down there, so use them.', done: 'The wind’s gone round to the north. It’s colder, and I’ve never liked it better.' },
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
