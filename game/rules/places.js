// Where things are. Cells are [x, y] on the one big map: the island is rows 0
// to 42, below it the four dungeon levels sit side by side, and the underworld
// is under those. The other lands have files of their own in lands/, and are
// added to these lists at the end.

import { LANDS, parts } from './lands/index.js';
import { pay } from './monsters.js';

export const START = [32, 18];
export const TEMPLE = [31, 9];

// The original files don't say where stairs lead, but the levels line up: each
// stair down from the island has its twin 43 rows below, and each stair down
// inside the dungeon has its twin 35 columns to the right. Each pair is the
// upper end, then the lower, and `up` where it leads up only.
export const LINKS = [
  [[25, 7], [25, 50]], [[42, 32], [42, 75]], [[7, 35], [7, 78]],
  [[15, 46], [50, 46]], [[28, 64], [63, 64]], [[7, 82], [42, 82]],
  [[39, 46], [74, 46]], [[53, 66], [88, 66]], [[69, 58], [104, 58]],
  [[66, 74], [101, 74]], [[60, 71], [95, 71]],
  [[81, 60], [116, 60]], [[102, 60], [137, 60]], [[104, 82], [139, 82]],
  [[73, 31], [71, 74]], // the caved-in pit and the rope under it
  [[125, 71], [25, 19]], // up to the locker room over the bank
  [[24, 78], [59, 78]], // a pit in the upper halls, and the rope by the Shrine of Bones
  [[16, 79], [52, 79], 'up'], // the rope on the other side of the shrine, up to Trog Jr. The way down is the air beside it
  // New, not in the original: a plain stair from the second level to Trog Jr.
  // 35 columns over from [15, 82] is a one-wide passage that a stair would
  // block, so it comes out in the room next to it.
  [[15, 82], [47, 82]],
];

// Open air that can be stepped into, and where it drops the hero: the same place
// one level down. The rest of the map's air is behind walls.
export const FALLS = [
  { at: [17, 79], to: [52, 79], floors: 1 }, // Trog Jr.'s cave, to the foot of the rope
  { at: [130, 73], to: [30, 21], floors: 1 }, // off the ledge of the locker room, into the town
];

// Tiles laid over the original map, for what the game adds to it. Each is a
// cell and the name of a tile that the map already has.
export const ADDED = [
  { at: [15, 82], tile: 'Down Stair (WE)' }, { at: [47, 82], tile: 'Up Stairs (NS)' },
  { at: [30, 17], tile: 'Compass Rose (unaligned)' },
  { at: [28, 17], tile: 'Portal Pillar' }, { at: [32, 17], tile: 'Portal Pillar' },
  // The passage from the lowest stair to the fire room is Darkness in the original,
  // which looks like a hole in the map and lets nobody through. `alone` takes it away.
  ...[128, 129, 130, 131, 132].map((x) => ({ at: [x, 82], tile: 'Burnt Stone Floor', alone: true })),
];

// Caves drawn on the slant, where one cell joins the next only by its corner.
// Everywhere else nobody slips between two walls. Each is [x0, y0, x1, y1].
export const GAPS = [
  [14, 72, 25, 82], // the caves over the Shrine of Bones, from the hall beside them
  [27, 69, 28, 70], // the passage below the secret door at [27, 67]
  [51, 69, 60, 79], // the Shrine of Bones
  [125, 49, 126, 50], // behind Daisy's altar, to the crypt
];

// The portals in the dungeon and at Stonehenge are the original's, where they
// led to other lands. `to` is where each led, and it still does, first of all.
// The ones in the towns are new. Each leads to all the others, but the `hidden`
// ones are listed only once they have been found.
export const PORTALS = [
  { id: 'town', name: 'Town square', at: [30, 17] },
  { id: 'temple', name: 'The Leng portal room', at: [66, 78], to: 'amber' },
  { id: 'ice', name: 'The Axe Glacier portal room', at: [92, 78], to: 'axetown' },
  { id: 'grove', name: 'The Oakvael portal room', at: [114, 54], to: 'oakstones' },
  { id: 'stones', name: 'Stonehenge', at: [128, 27] },
  // The way below, in the middle of the graveyard as in the original. It leads
  // only there. The ring at the other end is new, so that anyone can leave.
  { id: 'grave', name: 'The graveyard', at: [83, 24], only: 'under' },
  { id: 'under', name: 'The temple of Osiris', at: [9, 95] },
];

const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const kesmaiTown = box(21, 4, 46, 33);
const inLockers = box(123, 69, 131, 76);
// Roofs outside town where nothing follows the hero in.
const ROOFS = [
  box(65, 35, 69, 38), box(77, 30, 80, 32), box(83, 33, 86, 36), // Rocky, Ironbar, Phong
  box(123, 3, 129, 4), box(38, 70, 43, 72), // Hermann and Harriette, the lower guild
  box(5, 91, 13, 97), // the temple of Osiris
];

export const LEVELS = {
  inn: { name: 'The locker room', x0: 123, y0: 69, x1: 131, y1: 76 },
  island: { name: 'Kesmai', x0: 0, y0: 0, x1: 144, y1: 42 },
  halls1: { name: 'Dungeon, level 1', dark: true, x0: 0, y0: 43, x1: 35, y1: 85 },
  halls2: { name: 'Dungeon, level 2', dark: true, x0: 36, y0: 43, x1: 71, y1: 85 },
  halls3: { name: 'Dungeon, level 3', dark: true, x0: 72, y0: 43, x1: 107, y1: 85 },
  halls4: { name: 'Dungeon, level 4', dark: true, x0: 108, y0: 43, x1: 144, y1: 85 },
  under: { name: 'The underworld', tint: 'rgba(46, 22, 84, .3)', x0: 0, y0: 86, x1: 59, y1: 117 },
  ...parts.levels,
};
const BEYOND = Object.entries(parts.levels);

export function levelAt(x, y) {
  if (inLockers(x, y)) return 'inn';
  if (y < 43) return 'island';
  if (y > 117) return BEYOND.find(([, l]) => x >= l.x0 && x <= l.room[0] && y >= l.y0 && y <= l.room[1])?.[0] ?? BEYOND[0][0];
  if (y > 85) return 'under';
  return x < 36 ? 'halls1' : x < 72 ? 'halls2' : x < 108 ? 'halls3' : 'halls4';
}
const SAFE = parts.safe.map((b) => box(...b));
export const isSafe = (x, y) => (y > 117 ? SAFE.some((safe) => safe(x, y)) : kesmaiTown(x, y) || inLockers(x, y) || ROOFS.some((roof) => roof(x, y)));

export const landAt = (x, y) => LEVELS[levelAt(x, y)].land ?? 'kesmai';
// Where a recall ring leads, in each land, and where a hero wakes after falling
// in one of the new lands.
export const homeOf = (land) => parts.homes[land] ?? START;
const TOWNS = LANDS.map(({ id }) => {
  const [x, y] = homeOf(id);
  return box(...parts.safe.find(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1));
});
export const isTown = (x, y) => kesmaiTown(x, y) || TOWNS.some((town) => town(x, y));

// The people of Kesmai, where the original had them. Those without a name had
// none on record. Shopkeepers stand behind their counters, so the hero talks
// from two cells off. The bowyer and the apothecary are guesses: their shops
// are on the map, but nothing says who kept them.
export const NPCS = [
  { id: 'sheriff', name: 'The sheriff', sprite: 41, at: [44, 14], front: [43, 14], role: 'bounties' },
  { id: 'barkeep', name: 'The barkeep of the Blue Noose', sprite: 59, at: [24, 14], front: [24, 16], role: 'rest' },
  { id: 'armourer', name: 'The armourer', sprite: 59, at: [34, 21], front: [34, 23], role: 'shop', stock: 'armoury' },
  { id: 'tanner', name: 'The tanner', sprite: 60, at: [23, 20], front: [22, 19], role: 'shop', stock: 'hides' },
  { id: 'bowyer', name: 'The bowyer', sprite: 60, at: [42, 16], front: [42, 18], role: 'shop', stock: 'bows' },
  { id: 'alchemist', name: 'The apothecary', sprite: 60, at: [34, 28], front: [34, 30], role: 'shop', stock: 'potions' },
  { id: 'pawnshop', name: 'Dik’s pawnshop', sprite: 35, at: [40, 32], front: [40, 30], role: 'shop', stock: 'jewels' },
  { id: 'jeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [28, 18], front: [29, 18], role: 'jeweler' },
  { id: 'rocky', name: 'Rocky T. Orc', sprite: 9, at: [67, 35], front: [67, 37], role: 'shop', stock: 'weapons' },
  { id: 'olaf', name: 'Olaf', sprite: 29, at: [38, 14], front: [36, 15], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow'],
    says: 'Swords, maces, staves, bows. I teach them all.' },
  { id: 'neela', name: 'Neela', sprite: 34, at: [22, 22], front: [23, 23], role: 'train', skills: ['hand'], upTo: 7,
    says: 'I train anyone as far as the blue belt.', beyond: 'I have no more to show you. Phong does. Find the hut far to the east, on the south shore, past Ironbar.' },
  { id: 'phong', name: 'Phong', sprite: 33, at: [85, 35], front: [84, 34], role: 'train', skills: ['hand'], from: 7,
    says: 'So Neela sent you. Then we can begin.', early: 'Neela trains to the blue belt, in town. Come back when you wear it.' },
  { id: 'oskar', name: 'Oskar the town wizard', sprite: 37, at: [39, 8], front: [37, 8], role: 'train', skills: ['magic'], only: ['wizard'],
    says: 'No fireballs in the square, and we will get on.', refuse: 'I teach wizards, and you are not one.' },
  { id: 'sven', name: 'Sven', sprite: 39, at: [32, 8], front: [32, 9], role: 'train', skills: ['magic'], only: ['thaum'],
    says: 'The temple teaches its own.', refuse: 'I teach thaumaturges. The priest beside me sees to everyone.' },
  { id: 'lars', name: 'Lars', sprite: 110, at: [45, 29], front: [45, 31], role: 'train', skills: ['magic'], only: ['thief'],
    says: 'You found the door, so you can stay.', refuse: 'Guild business. You didn’t see me.' },
  { id: 'oswulf', name: 'Oswulf', sprite: 111, at: [41, 70], front: [41, 71], role: 'train', skills: ['dagger', 'sword', 'bow'], only: ['thief'],
    says: 'Lars does the magic. I do the knives.', refuse: 'This floor belongs to the guild. Mind the stair on your way out.' },
  { id: 'wenna', name: 'Old Wenna', sprite: 2003, at: [29, 30], front: [30, 30], role: 'train', skills: ['magic'], only: ['summoner'],
    says: 'You don’t command them, child. You ask, and you say thank you after.', refuse: 'They don’t know your name, and I’m not going to give it to them. Off you go.' },
  { id: 'kesmaihunter', name: 'Rowan Thatch', sprite: 2006, at: [41, 20], front: [42, 20], role: 'train', skills: ['bow'], only: ['hunter'],
    says: 'Feed them before you feed yourself, and you’ll never have to call twice. Now, show me how you draw.', refuse: 'I teach hunters. You I could teach to scare the deer, but you do that already.' },
  { id: 'priest', name: 'The priest', sprite: 39, at: [30, 8], front: [30, 9], role: 'heal' },
  { id: 'sage', name: 'The sage', sprite: 152, at: [40, 23], front: [39, 23], role: 'advice' },
  { id: 'lockers', name: 'Your locker', sprite: 59, at: [126, 73], front: [125, 72], role: 'locker' },
  { id: 'ironbar', name: 'Ironbar', sprite: 85, at: [78, 30], front: [78, 31], role: 'forge' },
  { id: 'hermann', name: 'Hermann', sprite: 32, at: [126, 3], front: [125, 3], role: 'knighthood' },
  { id: 'harriette', name: 'Harriette', sprite: 31, at: [128, 3], front: [127, 3], role: 'agate' },
  { id: 'osiris', name: 'Osiris', sprite: 180, at: [9, 92], front: [9, 93], role: 'osiris' },
  { id: 'anubis', name: 'Anubis', sprite: 173, at: [12, 95], front: [11, 95], role: 'anubis' },
];

// Harmless company: [sprite, x, y, how far they roam].
export const CRITTERS = [
  [59, 29, 17, 5], [60, 35, 12, 6], [59, 39, 20, 5], [60, 31, 26, 5], [95, 31, 21, 5],
  [7, 33, 14, 2], [7, 28, 14, 2], [4, 31, 28, 5], [65, 40, 25, 4], [86, 27, 26, 4],
];

// Random packs: `packs` groups are dropped on open cells inside the box.
// Each entry in `kinds` is [monster, weight, fewest, most].
// Which creatures live where, and how many go together, follows the original.
// ESTIMATE: how many packs there are, and how common each kind is.
export const SPAWNS = [
  // The island: boars, bees and wolves by the town, worse further east.
  { box: [5, 5, 20, 38], packs: 14, kinds: [['boar', 4, 1, 3], ['bee', 2, 2, 3], ['wolf', 1, 1, 1], ['bear', 0.5, 1, 1]] },
  { box: [47, 12, 63, 35], packs: 16, kinds: [['boar', 4, 1, 3], ['bee', 2, 2, 3], ['wolf', 2, 1, 1], ['bear', 1, 1, 1]] },
  { box: [64, 18, 78, 34], packs: 9, kinds: [['crocodile', 2, 1, 1], ['wolf', 2, 1, 3], ['spider', 2, 1, 1], ['bear', 1, 1, 1]] },
  { box: [79, 19, 90, 34], packs: 6, kinds: [['wolf', 2, 1, 3], ['bear', 2, 1, 1], ['spider', 1, 1, 1]] },
  { box: [73, 5, 90, 13], packs: 7, kinds: [['centaur', 1, 1, 2]] },
  { box: [91, 5, 117, 20], packs: 12, kinds: [['centaur', 4, 1, 2], ['tiger', 1, 1, 1], ['bear', 2, 1, 1]] },
  { box: [91, 21, 120, 35], packs: 14, kinds: [['centaur', 2, 1, 2], ['bear', 2, 1, 1], ['wolf', 2, 3, 3], ['tiger', 1, 1, 1]] },
  { box: [121, 5, 141, 34], packs: 11, kinds: [['wyvern', 2, 1, 1], ['grizzly', 2, 1, 1], ['tiger', 1, 1, 1], ['wyvern', 0.5, 3, 3]] },
  { box: [47, 4, 125, 40], packs: 14, water: true, kinds: [['shark', 2, 1, 1], ['piranha', 1, 3, 3]] },
  // Level 1: skeletons and kobolds, now and then an orc or a troll, rarely a wight.
  { box: [3, 46, 33, 60], packs: 20, kinds: [['kobold', 5, 2, 3], ['koboldthrower', 1, 1, 2], ['koboldarcher', 2, 1, 2], ['skeleton', 3, 1, 2], ['skeletonarcher', 1.5, 1, 2]] },
  { box: [3, 61, 33, 82], packs: 22, kinds: [['skeleton', 5, 1, 3], ['skeletonarcher', 2.5, 1, 3], ['kobold', 3, 2, 4], ['koboldarcher', 1.5, 1, 3], ['goblin', 2, 1, 2], ['orc', 1, 1, 1], ['troll', 0.3, 1, 1], ['wight', 0.3, 1, 1]] },
  // Level 2: goblins and orcs, some of them casters, and skeletons in threes.
  { box: [38, 46, 70, 66], packs: 24, kinds: [['goblin', 3, 1, 4], ['goblinmage', 1, 1, 1], ['goblinarcher', 1.5, 1, 3], ['orc', 4, 1, 3], ['orcmage', 1, 1, 1], ['orcbow', 1.5, 1, 3], ['skeleton', 3, 3, 3], ['skeletonarcher', 1.5, 2, 3], ['wight', 1.5, 1, 1], ['troll', 0.7, 1, 1]] },
  { box: [38, 67, 70, 82], packs: 16, kinds: [['orc', 2, 2, 4], ['orcbow', 1.5, 1, 3], ['wight', 2, 1, 2], ['hobgoblin', 2, 1, 1], ['troll', 1, 1, 1], ['gargoyle', 1, 1, 1], ['wraith', 0.7, 1, 1], ['skeleton', 1, 3, 3]] },
  // Level 3: the same again but tougher, with salamanders. Nothing swims in the lake.
  { box: [75, 50, 77, 53], packs: 1, kinds: [['troll', 1, 1, 1], ['gargoyle', 1, 1, 1]] },
  { box: [73, 46, 105, 66], packs: 20, kinds: [['orcveteran', 3, 1, 3], ['goblinveteran', 2, 2, 4], ['hobgoblin', 3, 1, 3], ['hobmage', 1, 1, 1], ['hobarcher', 2.5, 1, 3], ['wight', 1, 1, 2], ['troll', 2, 1, 1], ['gargoyle', 2, 1, 1]] },
  { box: [73, 67, 105, 82], packs: 15, kinds: [['hobgoblin', 2, 3, 3], ['hobmage', 1, 1, 1], ['hobarcher', 2, 1, 3], ['troll', 2, 1, 2], ['salamander', 2, 1, 1], ['wraith', 2, 1, 1], ['gargoyle', 2, 1, 1], ['minotaur', 1, 1, 1]] },
  // Level 4. ESTIMATE: only its ghouls and Daisy are on record. The rest are
  // the strongest of the kinds that Kesmai is known to have had.
  { box: [110, 46, 141, 63], packs: 17, kinds: [['trollveteran', 3, 1, 2], ['minotaur', 3, 1, 1], ['bonearcher', 2, 1, 3], ['spectre', 1.5, 1, 1], ['salamander', 1, 1, 1]] },
  { box: [110, 64, 141, 82], packs: 18, kinds: [['trollveteran', 3, 1, 2], ['minotaur', 2, 1, 2], ['bonearcher', 2, 1, 3], ['spectre', 2, 1, 1], ['wraith', 2, 1, 2], ['salamander', 1, 1, 2]] },
  // The underworld. Which creatures live where is from players' maps of it.
  { box: [2, 89, 34, 98], packs: 5, kinds: [['spirit', 2, 1, 2], ['cobra', 1, 1, 1]] },
  { box: [2, 104, 19, 115], packs: 8, kinds: [['spirit', 3, 1, 3], ['deadarcher', 2, 1, 3], ['cobra', 1, 1, 1]] },
  { box: [2, 99, 53, 103], packs: 5, water: true, kinds: [['hippo', 1, 1, 1]] },
  { box: [20, 104, 35, 114], packs: 6, kinds: [['blackcroc', 1, 1, 2]] },
  { box: [36, 90, 50, 98], packs: 4, kinds: [['sandwyrm', 1, 1, 1]] },
  { box: [42, 91, 46, 95], packs: 2, kinds: [['mummy', 1, 1, 2]] },
  { box: [51, 90, 56, 97], packs: 3, kinds: [['demon', 1, 2, 2]] },
  { box: [39, 104, 57, 115], packs: 6, kinds: [['deadtiger', 3, 1, 2], ['cobra', 1, 1, 1]] },
];

// The named ones keep to their lairs. Packs are not dropped within 4 cells of
// them. `guards` is [kind, how many, where, unless beside them].
export const BOSSES = [
  { kind: 'trog', at: [17, 81], guards: null },
  { kind: 'trogsr', at: [126, 79], guards: null }, // the fire room at the end of the lowest passage, by his barrel
  { kind: 'smokey', at: [122, 7], guards: ['griffin', 2] },
  { kind: 'ydnac', at: [140, 5], guards: null },
  { kind: 'dragon', at: [127, 48], guards: ['ghoul', 3, [122, 47]] },
  { kind: 'ratking', at: [18, 89], guards: ['rat', 4] },
  { kind: 'icedragon', at: [54, 112], guards: null },
];

// No source mentions bounties in the original. These are new, and lead through its places in
// the order a hero grows into them. `at` is where the map points, `lair` where
// the quarry is if that is elsewhere. ESTIMATE: what they pay.
export const QUESTS = [
  { kind: 'kobold', count: 6, gold: 80, xp: 1000, title: 'Kobolds under the temple', where: 'Dungeon level 1, below the temple', at: [25, 50],
    ask: 'The brotherhood dug their halls right under the temple, and the kobolds have moved in. The stairs are past the chapel, at the temple’s west end. Clear out six.', done: 'Six fewer. The priest will sleep better.' },
  { kind: 'skeleton', count: 6, gold: 140, xp: 2400, title: 'The old library', where: 'Dungeon level 1, around the library in the north-west', at: [6, 50],
    ask: 'There was a library on the first level, far in the north-west. The readers have died since, and it hasn’t slowed them down. Break up six skeletons. A mace does it best.', done: 'Rest to them, and thanks to you.' },
  { kind: 'orc', count: 6, gold: 220, xp: 5000, title: 'Orcs that read', where: 'Dungeon level 2', at: [50, 47],
    ask: 'Some of the orcs got at the books in the old library. Now they throw fire about on the second level. Six should thin them out.', done: 'Good. An orc with a book is still an orc, but it’s a worse one.' },
  { kind: 'wight', count: 4, gold: 320, xp: 10000, title: 'Curses on the second level', where: 'Dungeon level 2, towards the temple in the south-east', at: [62, 72],
    ask: 'Wights. They stand off, curse you and call down hail, so get close and be quick. Four of them, on the second level or below.', done: 'I feel lighter already.' },
  { kind: 'trog', count: 1, gold: 500, xp: 16000, title: 'Trog Jr.', where: 'Up the stairs in the south-west of dungeon level 2', at: [47, 82], lair: [17, 81],
    ask: 'He was a fighter once. Now he’s part troll, part ogre, and lives over the Shrine of Bones. The easy way: go down at the western ruins, then down again in the far south. In the next room there’s a stair up to his cave. There’s a rope from the shrine too, if you can find your way in.', done: 'Poor devil. Whatever he had on him is yours.' },
  { kind: 'centaur', count: 4, gold: 700, xp: 24000, title: 'The centaurs’ woods', where: 'The eastern woods, and the isle north of the graveyard', at: [96, 14],
    ask: 'The centaurs hate anything on two legs, and they’ve been shooting at people within sight of town. They roam the eastern woods in ones and twos. Four, and they’ll keep their distance.', done: 'I don’t like it any more than you do.' },
  { kind: 'smokey', count: 1, gold: 1000, xp: 70000, title: 'Smokey', where: 'The approach to Hermann’s cave, far north-east', at: [122, 7],
    ask: 'Hermann and Harriette, two old knights, live in a cave in the far north-east. Two griffins watch the way, and a bear called Smokey. A bear, yes. Go and see.', done: 'You see what I mean about the bear.' },
  { kind: 'ydnac', count: 1, gold: 1800, xp: 260000, title: 'The last of the brotherhood', where: 'The shrine in the far north-east corner', at: [140, 5],
    ask: 'One of the Brotherhood of Yasnac is still alive. Ydnac keeps to the shrine in the farthest corner of the north-east, across the water, and knows every way there is to kill with a word.', done: 'Then that’s the end of the brotherhood. Keep the hammer.' },
  // `late` came when heroes had already finished the list (see `spared` in save.js).
  { kind: 'trogsr', count: 1, gold: 2500, xp: 400000, late: true, title: 'Trog Sr.', where: 'The room with the two fires, at the bottom of dungeon level 4', at: [126, 79],
    ask: 'You’ll remember Trog Jr. Well, he has a father, and his father has a barrel. Take the stair down in the south-east corner of the third level, and follow the passage west from the foot of it. When he goes for a drink, be standing on the barrel.', done: 'Both of them? Then the barrel’s going spare. I’ll send someone. I’ll go myself.' },
  { kind: 'dragon', count: 1, gold: 5000, xp: 800000, title: 'Daisy', where: 'The great hall, north of dungeon level 4', at: [127, 48],
    ask: 'The brotherhood summoned a dragon, and she ate most of them. The town calls her Daisy. It helps, a little. She’s at the west end of the great hall, on the fourth level, by the altar they called her with.', done: 'They will be singing about this when we are all in the graveyard. Drinks are on the town.' },
];

// Each land has its own list, and someone who gives them all out at once. They can
// be done in any order. A list goes from the easiest to the hardest.
export const BOUNTIES = {
  kesmai: {
    name: 'Kesmai', giver: 'sheriff', call: 'the sheriff', list: QUESTS,
    find: 'The sheriff has a bounty for you. The office is behind the gym, east of the town square. Its door is on the north side.',
    offer: 'You look like you can hold a sword the right way round. Here’s my whole list. Take all of it, and bring me what’s done whenever you pass.',
    over: 'Nothing left on my list. If you want more, take the ring in the square to another land. They have worse things there than we ever did.',
  },
  ...Object.fromEntries(LANDS.map((land) => [land.id, { name: land.name, giver: land.giver, call: land.call, offer: land.offer, find: land.find, over: land.over, lord: land.lord, floor: land.floor, list: parts.quests[land.id] }])),
};
// The lands are numbered as acts, from the easiest to the hardest. The numbers
// are only shown. Nothing is stored or worked out by them, and any act can be
// visited at any time. Every new land needs a place in this list.
const ACTS = ['kesmai', 'leng', 'oakvael', 'axe', 'underkingdom', 'rift', 'ouradh', 'trial'];
// What a land pays for its whole list, on top of a potion of thanks. ESTIMATE.
[5000, 10000, 20000, 30000, 40000, 50000, 60000, 100000].forEach((gold, i) => { BOUNTIES[ACTS[i]].prize = gold; });
export const actOf = (land) => ACTS.indexOf(land) + 1;
export const landTitle = (land) => `Act ${actOf(land)}: ${BOUNTIES[land].name}`;
export const nextLand = (land) => ACTS[ACTS.indexOf(land) + 1] ?? null;
export const landBefore = (land) => ACTS[ACTS.indexOf(land) - 1] ?? null;
export const byAct = (a, b) => actOf(a) - actOf(b);
// A level with its act, such as "Act 1 · Dungeon, level 2".
export const placeTitle = (level) => `Act ${actOf(LEVELS[level].land ?? 'kesmai')} · ${LEVELS[level].name}`;
// ESTIMATE: half a level's experience for a hero of the bounty's level, a quarter above level 25.
for (const { list } of Object.values(BOUNTIES)) for (const q of list) {
  q.gold ??= 2000 + 100 * Math.round(0.04 * q.level ** 2) * 5;
  q.xp ??= 800 * 2 ** (q.level - 3) * pay(q.level);
}

LINKS.push(...parts.links);
FALLS.push(...parts.falls);
NPCS.push(...parts.npcs);
CRITTERS.push(...parts.critters);
SPAWNS.push(...parts.spawns);
BOSSES.push(...parts.bosses);
// The room a boss never leaves, for the few who have one: [x0, y0, x1, y1].
const ROOMS = new Map(BOSSES.filter((b) => b.room).map((b) => [b.kind, b]));
export const inRoom = ({ x, y }, [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
export function roomOf(m) {
  const b = ROOMS.get(m.kind);
  return b && m.home && inRoom(m.home, b.room) ? b.room : null;
}
PORTALS.push(...parts.portals);
// Stairs that stay shut until a lord has fallen: cell, and who.
export const LOCKS = parts.locks.map(([[x, y], needs]) => ({ x, y, needs }));
// Cells that go off underfoot.
export const MINES = parts.mines;
