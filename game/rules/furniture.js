// What stands around the townsfolk: lockers on the walls, beds, anvils, counters,
// and the goods a shop has lying about. Every place counts from where that person
// stands, [right, down], so a town can be moved without moving its furniture.
//
// Lockers hang on a wall, so theirs are cells of the walls. A `rack` is a bit of
// wall of its own, for a camp that has none.

const TILES = {
  locker: ['H Locker'], vlocker: ['V Locker'], rack: ['Mudbrick Wall (horz)', 'H Locker'],
  counter: ['H Counter'], vcounter: ['V Counter'], anvil: ['A massive anvil.'], 
  // The camp's own, two cells to a table: what is on it goes with the shop.
  ...Object.fromEntries(['arms', 'herbs', 'bows', 'furs'].flatMap((shop) => [0, 1].map((n) => [`${shop}${n}`, [`Trestle Counter ${shop} ${n}`]]))),
  redbed: ['Bed, red'], bluebed: ['Bed, blue'],
};
const FURNITURE = {
  lenglockers: { vlocker: [[-2, -3], [-2, -2], [-2, -1], [-2, 0]], locker: [[1, -4]] },
  oaklockers: { vlocker: [[-1, -1], [-1, 0], [-1, 1], [-1, 2], [-1, 3]], locker: [[0, -2], [3, -2], [4, -2], [5, -2]] },
  axelockers: { vlocker: [[-1, -1], [-1, 0], [-1, 1], [-1, 2]], locker: [[2, -2], [3, -2], [4, -2], [5, -2]] },
  uklockers: { vlocker: [[-1, -1], [-1, 0], [-1, 1], [-1, 2]], locker: [[2, -2], [3, -2], [4, -2]] },
  riftlockers: { vlocker: [[-2, -5], [-2, -4], [-2, -3], [-2, -2], [-2, -1], [-2, 0], [-2, 1]], locker: [[-1, -6], [0, -6], [2, -6], [3, -6]] },
  sunlockers: { rack: [[-1, 1], [0, 1], [1, 1]] },
  barkeep: { redbed: [[-1, 0]], bluebed: [[1, 0]] },
  lenginn: { redbed: [[-1, -3]], bluebed: [[1, -3]] },
  blam: { redbed: [[-2, 2]], bluebed: [[0, 2]] },
  oakbar: { redbed: [[-1, 3]], bluebed: [[0, 3]] },
  axeinn: { redbed: [[-1, -1]], bluebed: [[-1, 0]] },
  porphyry: { redbed: [[-1, -1]], bluebed: [[-1, 0]] },
  chap: { redbed: [[1, -1]], bluebed: [[1, 1]] },
  riftinn: { redbed: [[-1, -5]], bluebed: [[-1, -4]] },
  suninn: { redbed: [[-1, 0]], bluebed: [[1, 0]] },
  armourer: { anvil: [[-1, -1]] },
  rocky: { anvil: [[-1, 0]] },
  oakarmour: { anvil: [[-2, -1]] },
  tanner: { counter: [[0, -1]] },
  lengtanner: { counter: [[-1, 1], [0, 1]] },
  ukbalm: { counter: [[0, 1], [1, 1]] },
  sunarms: { arms0: [[0, 1]], arms1: [[1, 1]] },
  sunbows: { bows0: [[1, -1]], bows1: [[1, 0]] },
  sunherbs: { herbs0: [[0, -1]], herbs1: [[1, -1]] },
  sunfurs: { furs0: [[1, -1]], furs1: [[1, 0]] },
};
// Nobody can pick these up. They show what the shop deals in: `!` is a fine thing, `*` a rare one.
const GOODS = {
  armourer: [['steelshield', 1, -1], ['helm', 1, 0], ['broadsword!', 0, -1], ['chaingloves', -1, 0]],
  tanner: [['trollvest', -1, 0]],
  bowyer: [['longbow', 1, 2]],
  alchemist: [['antidote', -1, -1], ['antidote', 1, -1], ['recall', 2, 0], ['antidote', -1, 0]],
  pawnshop: [['ring!', 0, -3]],
  rocky: [['katana!', 1, 0], ['flail', 1, 2]],
  lengsmith: [['steelshield', 0, -1], ['helm', 1, -1], ['broadsword!', 1, 0], ['chaingloves', -1, 0]],
  lengpawn: [['ring!', 1, -1], ['amulet*', 1, 0], ['strring*', 0, -1]],
  lengherbs: [['antidote', -1, 0], ['antidote', 1, 0], ['recall', -1, 1]],
  lengtanner: [['trollvest', -1, -1], ['crocboots!', 1, -1], ['lizard', -1, 0], ['featherboots!', 0, -1]],
  jeweller: [['ring!', -1, -1], ['amulet*', 1, -1], ['strring*', 2, 0]],
  oakarms: [['katana!', -1, -2], ['flail', 1, -2], ['greatsword', 1, -1], ['hammer!', -2, 0]],
  oakarmour: [['steelshield', -1, -2], ['helm', 1, -2], ['broadsword!', 2, 0], ['chaingloves', -2, 0]],
  oakherbs: [['antidote', -2, 0], ['antidote', -2, 1], ['recall', 0, 1], ['antidote', 2, 0]],
  oakpawn: [['longbow', -1, 0], ['magerobe!', 1, 0], ['ebonystaff', 0, 1], ['crossbow!', -1, 1]],
  oaktanner: [['trollvest', -1, -1], ['crocboots!', 1, -1], ['lizard', 1, 0]],
  axearms: [['steelshield', -1, -2], ['helm', 1, -1], ['broadsword!', 0, 2], ['chaingloves', -1, 1]],
  axetanner: [['trollvest', -1, -2], ['crocboots!', 1, -2], ['lizard', 1, 1], ['featherboots!', 0, 2]],
  axeherbs: [['antidote', -1, -2], ['antidote', 0, -2], ['recall', -1, 1], ['antidote', 0, 2]],
  axejewels: [['ring!', -1, -2], ['amulet*', 0, -2], ['strring*', -1, 1], ['ring!', 0, 2]],
  minuet: [['katana!', -2, 0], ['flail', -1, 1], ['greatsword', 1, 1], ['hammer!', 2, 0], ['broadsword', 3, 1]],
  uktanner: [['trollvest', 1, -1], ['crocboots!', 0, -1], ['lizard', 1, 1], ['featherboots!', 0, 2]],
  ukpawn: [['ring!', -1, -1], ['amulet*', 0, -1], ['strring*', -1, 1], ['ring!', 0, 2]],
  uksmith: [['steelshield', -1, -1], ['helm', -1, 1], ['broadsword!', 0, 1]],
  ukbows: [['longbow', -2, 0], ['magerobe!', -1, 1], ['ebonystaff', 2, 0], ['crossbow!', 3, 1]],
  ukbalm: [['antidote', 1, 0], ['antidote', 2, 0]],
  ukstores: [['katana!', 0, -2], ['flail', 0, -1], ['greatsword', 0, 1], ['hammer!', 0, 2]],
  riftarms: [['steelshield', -1, -1], ['helm', 2, -1], ['broadsword!', -2, 1], ['chaingloves', 2, 1], ['steelboots!', 1, 0]],
  riftfurs: [['trollvest', -1, -1], ['crocboots!', -1, 1], ['lizard', 0, 1]],
  riftbows: [['longbow', 1, -1], ['magerobe!', 1, 1], ['ebonystaff', 0, 1]],
  riftherbs: [['antidote', -1, -1], ['antidote', -1, 0], ['recall', 1, -1]],
  sunarms: [['steelshield', -1, 0], ['helm', 1, 0], ['broadsword!', 2, 0]],
  sunbows: [['longbow', 0, 1], ['magerobe!', -1, 0]],
  sunherbs: [['antidote', 1, 0], ['antidote', 2, 0]],
  sunfurs: [['trollvest', 0, -1], ['crocboots!', 0, -2]],
};

const from = (npcs, id, [dx, dy]) => {
  const { at: [x, y] } = npcs.find((n) => n.id === id);
  return [x + dx, y + dy];
};
// As in ADDED in places.js: a cell, and the name of a tile laid on it.
export const furniture = (npcs) => Object.entries(FURNITURE).flatMap(([id, things]) =>
  Object.entries(things).flatMap(([thing, spots]) => spots.flatMap((s) => TILES[thing].map((tile) => ({ at: from(npcs, id, s), tile })))));
export const wares = (npcs) => Object.entries(GOODS).flatMap(([id, goods]) =>
  goods.map(([base, ...s]) => ({ at: from(npcs, id, s), base: base.replace(/[!*]$/, ''), look: base.endsWith('!') ? 'fine' : base.endsWith('*') ? 'rare' : 'plain' })));
