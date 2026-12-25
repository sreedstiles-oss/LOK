// Where things are. Cells are [x, y] on the one big map: the island is rows 0
// to 42, and below it the four dungeon levels sit side by side.

export const START = [32, 18];
export const TEMPLE = [31, 9];

// The original files don't say where stairs lead, but the levels line up: each
// stair down from the island has its twin 43 rows below, and each stair down
// inside the dungeon has its twin 35 columns to the right.
export const LINKS = [
  [[25, 7], [25, 50]], [[42, 32], [42, 75]], [[7, 35], [7, 78]],
  [[15, 46], [50, 46]], [[28, 64], [63, 64]], [[7, 82], [42, 82]],
  [[39, 46], [74, 46]], [[53, 66], [88, 66]], [[69, 58], [104, 58]],
  [[66, 74], [101, 74]], [[60, 71], [95, 71]],
  [[81, 60], [116, 60]], [[102, 60], [137, 60]], [[104, 82], [139, 82]],
  [[73, 31], [71, 74]], // the caved-in pit and the rope under it
  [[25, 19], [125, 71]], // up to the inn's only room
];

export const PORTALS = [
  { id: 'town', name: 'Town square', at: START },
  { id: 'temple', name: 'The dark temple', at: [66, 78] },
  { id: 'ice', name: 'The ice grove', at: [92, 78] },
  { id: 'grove', name: 'The deep grove', at: [114, 54] },
  { id: 'stones', name: 'The standing stones', at: [128, 27] },
];

const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const inTown = box(21, 4, 46, 33);
const inInn = box(123, 69, 131, 76);

export const LEVELS = {
  inn: { name: 'The inn', x0: 123, y0: 69, x1: 131, y1: 76 },
  island: { name: 'The island', x0: 0, y0: 0, x1: 144, y1: 42 },
  halls1: { name: 'The upper halls', dark: true, x0: 0, y0: 43, x1: 35, y1: 85 },
  halls2: { name: 'The old halls', dark: true, x0: 36, y0: 43, x1: 71, y1: 85 },
  halls3: { name: 'The sunken halls', dark: true, x0: 72, y0: 43, x1: 107, y1: 85 },
  halls4: { name: 'The deep halls', dark: true, x0: 108, y0: 43, x1: 144, y1: 85 },
};

export function levelAt(x, y) {
  if (inInn(x, y)) return 'inn';
  if (y < 43) return 'island';
  return x < 36 ? 'halls1' : x < 72 ? 'halls2' : x < 108 ? 'halls3' : 'halls4';
}
export const isSafe = (x, y) => inTown(x, y) || inInn(x, y);

// Shopkeepers stand behind their counters, so the hero talks from two cells off.
export const NPCS = [
  { id: 'sheriff', name: 'Sheriff Hale', sprite: 41, at: [24, 14], front: [24, 16], role: 'bounties' },
  { id: 'smith', name: 'Orla the smith', sprite: 85, at: [40, 23], front: [39, 23], role: 'shop', stock: 'weapons' },
  { id: 'armourer', name: 'Tobin the armourer', sprite: 59, at: [34, 21], front: [34, 23], role: 'shop', stock: 'armour' },
  { id: 'fletcher', name: 'Wren the fletcher', sprite: 60, at: [42, 16], front: [42, 18], role: 'shop', stock: 'bows' },
  { id: 'alchemist', name: 'Mother Sedge', sprite: 60, at: [34, 28], front: [34, 30], role: 'shop', stock: 'potions' },
  { id: 'jeweller', name: 'Pell the jeweller', sprite: 93, at: [25, 21], front: [25, 23], role: 'shop', stock: 'jewels' },
  { id: 'trainer', name: 'Garrick the trainer', sprite: 33, at: [38, 14], front: [36, 15], role: 'train', skills: ['sword', 'dagger', 'mace', 'staff', 'bow', 'hand'] },
  { id: 'tutor', name: 'Ismene the tutor', sprite: 38, at: [40, 32], front: [40, 30], role: 'train', skills: ['magic'] },
  { id: 'priest', name: 'Brother Anselm', sprite: 39, at: [30, 8], front: [30, 9], role: 'heal' },
  { id: 'innkeeper', name: 'Dagna the innkeeper', sprite: 94, at: [126, 73], front: [125, 72], role: 'rest' },
];

// Harmless company: [sprite, x, y, how far they roam].
export const CRITTERS = [
  [59, 29, 17, 5], [60, 35, 12, 6], [59, 39, 20, 5], [60, 31, 26, 5], [95, 31, 21, 5],
  [7, 33, 14, 2], [7, 28, 14, 2], [4, 31, 28, 5], [65, 40, 25, 4], [86, 27, 26, 4],
];

// Random packs: `packs` groups are dropped on open cells inside the box.
// Each entry in `kinds` is [monster, weight, fewest, most].
export const SPAWNS = [
  { box: [5, 5, 20, 38], packs: 14, kinds: [['rat', 2, 1, 2], ['snake', 2, 1, 1], ['boar', 3, 1, 1], ['wolf', 1, 1, 2]] },
  { box: [47, 12, 63, 35], packs: 17, kinds: [['boar', 3, 1, 1], ['wolf', 3, 1, 2], ['goblin', 3, 1, 2], ['rat', 1, 1, 2]] },
  { box: [64, 18, 78, 35], packs: 10, kinds: [['orc', 3, 1, 2], ['wolf', 2, 2, 3], ['archer', 1, 1, 1]] },
  { box: [79, 19, 90, 34], packs: 9, kinds: [['skeleton', 4, 1, 2], ['wight', 1, 1, 1]] },
  { box: [73, 5, 90, 13], packs: 6, kinds: [['griffin', 1, 1, 1]] },
  { box: [91, 5, 117, 20], packs: 12, kinds: [['tiger', 2, 1, 1], ['centaur', 2, 1, 2]] },
  { box: [91, 21, 120, 35], packs: 14, kinds: [['bear', 3, 1, 1], ['tiger', 1, 1, 2], ['hobgoblin', 2, 2, 3]] },
  { box: [121, 5, 141, 34], packs: 12, kinds: [['wyvern', 2, 1, 1], ['griffin', 1, 1, 2], ['giant', 1, 1, 1]] },
  { box: [47, 4, 125, 40], packs: 14, water: true, kinds: [['shark', 1, 1, 1]] },
  { box: [3, 46, 33, 60], packs: 15, kinds: [['kobold', 5, 1, 3], ['rat', 3, 1, 3], ['snake', 1, 1, 1]] },
  { box: [3, 61, 33, 82], packs: 15, kinds: [['kobold', 3, 2, 3], ['goblin', 4, 1, 3], ['orc', 1, 1, 1], ['spider', 1, 1, 1]] },
  { box: [38, 46, 70, 66], packs: 17, kinds: [['orc', 3, 1, 3], ['archer', 1, 1, 1], ['skeleton', 3, 1, 2], ['spider', 2, 1, 2], ['hobgoblin', 2, 1, 3]] },
  { box: [38, 67, 70, 82], packs: 12, kinds: [['hobgoblin', 3, 2, 3], ['ghoul', 3, 1, 2], ['wyvern', 1, 1, 1], ['skeleton', 2, 2, 3]] },
  { box: [73, 46, 105, 66], packs: 17, kinds: [['ghoul', 2, 1, 2], ['gargoyle', 3, 1, 1], ['troll', 3, 1, 2], ['wight', 1, 1, 1], ['ogre', 1, 1, 1]] },
  { box: [73, 57, 82, 82], packs: 7, water: true, kinds: [['crocodile', 2, 1, 1], ['lurker', 1, 1, 1]] },
  { box: [73, 67, 105, 82], packs: 12, kinds: [['troll', 2, 1, 2], ['minotaur', 2, 1, 1], ['salamander', 2, 1, 1], ['wraith', 2, 1, 2], ['ogre', 1, 1, 1]] },
  { box: [110, 46, 141, 63], packs: 14, kinds: [['trollguard', 3, 1, 2], ['spectre', 2, 1, 1], ['vampire', 1, 1, 1], ['wyrm', 1, 1, 1]] },
  { box: [110, 64, 141, 82], packs: 15, kinds: [['vampire', 2, 1, 1], ['trollguard', 2, 1, 2], ['demon', 2, 1, 1], ['wyrm', 1, 1, 1], ['spectre', 1, 1, 2]] },
];

// Bosses keep to their rooms. Packs are not dropped within 4 cells of them.
export const BOSSES = [
  { kind: 'koboldking', at: [4, 47], guards: ['kobold', 3] },
  { kind: 'trollking', at: [41, 59], guards: ['hobgoblin', 2] },
  { kind: 'giantspider', at: [76, 52], guards: ['spider', 3] },
  { kind: 'lich', at: [66, 76], guards: ['skeleton', 3] },
  { kind: 'demonlord', at: [126, 81], guards: ['demon', 1] },
  { kind: 'dragon', at: [131, 48], guards: null },
];

export const QUESTS = [
  { kind: 'wolf', count: 4, gold: 60, xp: 80, title: 'Wolves at the door', where: 'The woods east of town', at: [54, 24],
    ask: 'Wolves have been taking the goats. Follow the road east into the woods and thin the pack. Four should teach them.', done: 'I can hear goats again. Good work.' },
  { kind: 'kobold', count: 8, gold: 100, xp: 160, title: 'Kobolds in the halls', where: 'The upper halls, below the temple', at: [25, 50],
    ask: 'There are old halls under the temple, and kobolds in them. Take the stairs in the temple’s west room and clear out eight.', done: 'Eight fewer. The priest will sleep better.' },
  { kind: 'koboldking', count: 1, gold: 200, xp: 350, title: 'The Kobold King', where: 'The library in the upper halls', at: [4, 47],
    ask: 'They have crowned themselves a king. He holds the old library, at the far north-west of the upper halls. Unseat him.', done: 'A king of kobolds! You can keep the crown.' },
  { kind: 'skeleton', count: 6, gold: 260, xp: 600, title: 'The restless graves', where: 'The graveyard, far east of town', at: [82, 24],
    ask: 'The dead are walking in the graveyard, a long way east through the woods. Put six back. Blunt weapons and silver do it best.', done: 'Rest to them, and thanks to you.' },
  { kind: 'trollking', count: 1, gold: 500, xp: 1500, title: 'The Troll King', where: 'The old halls, west side', at: [41, 59],
    ask: 'When the ground shakes at night, that is the Troll King. He keeps to the west side of the old halls, a level below the kobolds. When he raises his club, move.', done: 'The ground has been still all day. Well struck.' },
  { kind: 'giantspider', count: 1, gold: 800, xp: 2800, title: 'The great spider', where: 'The island in the sunken halls', at: [76, 52],
    ask: 'Something has webbed over the island in the sunken halls. You will have to swim to it. Carry antidotes.', done: 'As big as a cottage, you say? I will not be sleeping.' },
  { kind: 'lich', count: 1, gold: 1200, xp: 4500, title: 'The dark temple', where: 'The dark temple, in the old halls’ south-east', at: [66, 76],
    ask: 'The brotherhood who dug those halls left one of their own behind, and he has not stayed dead. His temple is in the south-east of the old halls.', done: 'Then the last of the brotherhood is gone.' },
  { kind: 'demonlord', count: 1, gold: 2000, xp: 7500, title: 'The burning room', where: 'The deep halls, south', at: [126, 81],
    ask: 'The brotherhood called up a demon to rid them of their dragon. It lost, and it has been in a mood ever since. Look for the burning room in the south of the deep halls. The way in is hidden, so push at the walls.', done: 'You smell of brimstone. I mean that kindly.' },
  { kind: 'dragon', count: 1, gold: 5000, xp: 12000, title: 'The dragon of Kesmai', where: 'The great hall, north of the deep halls', at: [131, 48],
    ask: 'Only one thing left down there. She sleeps on the brotherhood’s treasure, in the great hall at the north of the deep halls, across the water. No one has come back from it.', done: 'They will be singing about this when we are all in the graveyard. Drinks are on the town.' },
];
