// What bosses left before their gear followed one curve (rules/trophies.js). A
// save from then holds it with its old name and figures, and `regear` makes each
// what it is now. Whatever tempering added stays on top.

import { BASES, EFFECTS } from './rules/items.js';
import { MONSTERS } from './rules/monsters.js';
import { NPCS } from './rules/places.js';

// [name then, name now, + then, powers then]
export const NAMED = [
  ['Star robe', 'Ydnac’s star robe', 3, { mp: 20, magic: 2 }],
  ['Shield ring', 'Rat King’s shield ring', 0, { ac: 3 }],
  ['Ankh of Osiris', 'Frozen dragon’s ankh', 0, { con: 3, hp: 30, regen: 2 }],
  ['Poacher’s bow', 'Frozen dragon’s bow', 3, {}],
  ['Fire and ice ring', 'Daisy’s ring of fire and ice', 0, { fire: 40, hp: 20 }],
  ['Shield ring', 'Sand serpent’s shield ring', 0, { ac: 4 }],
  ['Kimono', 'Shidosha’s kimono', 5, { dex: 2, ac: 5 }],
  ['Death’s own ring', 'Kosh’s death ring', 0, { con: 3, hp: 40 }],
  ['Night helm', 'Kosh’s night helm', 2, {}],
  ['Storm ring', 'Leng drake’s storm ring', 0, { str: 2, dex: 2, fire: 20 }],
  ['Torc of the Autocrat', 'Vlad’s torc', 0, { str: 2, wis: 2, int: 2, hp: 30, regen: 2 }],
  ['Serpent ring', 'Cecil’s serpent ring', 0, { con: 3, dex: 2, hp: 30 }],
  ['Tear of the sea', 'Pesclanor’s tear', 0, { int: 3, wis: 3, mp: 40 }],
  ['The other sheriff’s ring', 'Glamuzu’s sheriff’s ring', 0, { str: 3, ac: 4, hp: 20 }],
  ['Whirlwind scale armour', 'Wendy’s whirlwind scales', 5, { con: 3, hp: 40 }],
  ['Whirlwind ring', 'Wendy’s whirlwind ring', 0, { dex: 4, str: 3, hp: 30 }],
  ['Hammer of the law', 'Giant’s hammer of the law', 5, { str: 2 }],
  ['Crown of the cursed king', 'Crown of the cursed king', 6, { str: 3, int: 3, wis: 3, con: 3, hp: 60, fire: 30 }],
  ['Heart of the glacier', 'Yoric’s frozen heart', 0, { str: 3, con: 3, fire: 40, hp: 40 }],
  ['Mama’s hide', 'Mama’s hide', 5, { con: 4, hp: 60, ac: 8 }],
  ['Winter’s own ring', 'Mama’s winter ring', 0, { str: 4, dex: 4, int: 4, wis: 4, fire: 40 }],
  ['Claws of Asmodeus', 'Claws of Asmodeus', 7, { flame: 25, str: 4, dex: 4, int: 4, wis: 4, hp: 60 }],
  ['Jade pendant', 'Rover’s jade collar', 0, { hp: 60, fire: 20, con: 3, dex: 3 }],
  ['Drake vest', 'Rover’s scales', 2, { fire: 25 }],
  ['The sergeant’s whistle', 'Drill sergeant’s whistle', 0, { con: 4, str: 4, hp: 40 }],
  ['Carfel’s ring', 'Carfel’s ring', 0, { str: 6, dex: 6, hp: 40 }],
  ['Carfel’s bracer', 'Carfel’s bracer', 4, { dex: 4 }],
  ['Ring of the blood pool', 'King lurker’s blood ring', 0, { con: 5, hp: 60, regen: 3 }],
  ['Eye of the Overlord', 'Eye of the Overlord', 0, { str: 5, con: 5, hp: 90, regen: 4, death: 25 }],
  ['Ring of the west wind', 'Pazuzu’s ring of the west wind', 0, { dex: 6, str: 4, hp: 50 }],
  ['Ice dragon scales', 'Ice dragon scales', 3, { fire: 40, hp: 40 }],
  ['Torc of the rift', 'Rift drake’s torc', 0, { str: 6, dex: 6, int: 6, wis: 6, hp: 80 }],
  ['Cloud dragon scales', 'Lucy’s cloud scales', 8, { con: 8, hp: 120, fire: 40 }],
  ['Ring of the open sky', 'Lucy’s ring of the open sky', 0, { str: 9, dex: 9, int: 9, wis: 9, hp: 80 }],
  ['Patience’s hide', 'Patience’s hide', 3, { con: 6, hp: 80 }],
  ['Ring of still sand', 'Thessk’s ring of still sand', 0, { str: 8, dex: 8, hp: 80 }],
  ['Odrun’s bell', 'Odrun’s bell', 0, { con: 8, death: 30, hp: 100, regen: 4 }],
  ['The door in its chest', 'Doorkeeper’s own door', 5, { con: 6, hp: 80, fire: 25 }],
  ['The queen’s seal', 'Ismerai’s seal', 0, { str: 9, dex: 9, int: 9, wis: 9, fire: 25 }],
  ['Ring of the hollow sun', 'Ring of the hollow sun', 0, { str: 11, dex: 11, int: 11, wis: 11, hp: 100, flame: 8 }],
  ['Mantle of midday', 'Hollow Sun’s mantle', 8, { con: 10, hp: 140, fire: 40 }],
];
// Things without a name of their own, by the + they came with. The Overlord's all had 4.
const PLAIN = { titanmaul: 5, carfeldagger: 5, blackrapier: 4, thorhammer: 6, nighthelm: 6, dragonscale: 0, doomcrossbow: 2, patiencetooth: 4, thesskbow: 4, mirage: 5, noonstaff: 5, doormaul: 5, nooncrown: 7 };

const finds = Object.values(MONSTERS).flatMap((m) => m.loot ?? []).flatMap((l) => l.choice ?? [l]);
const same = (item, mods) => Object.entries(mods).every(([k, v]) => (item.mods?.[k] ?? 0) >= v);

// Two bosses had a ring of the same name. How often it was tempered tells them apart.
const matches = (item) => ([name, , , mods]) => name === item.name && same(item, mods)
  && (name !== 'Shield ring' || item.dire || item.mods.ac - mods.ac === (item.plus ?? 0));
const rowOf = (item) => {
  if (item.name) return NAMED.find(matches(item));
  const plus = /^over/.test(item.base) ? 4 : PLAIN[item.base];
  return plus === undefined ? undefined : [null, null, plus, {}];
};

// Every returning hammer was once the same thing. Nameless ones came from Ydnac, always
// +2, or from the ghouls around Daisy, and Reed calls those Daisy's.
export function rehammer(item) {
  if (item?.base !== 'returnhammer') return;
  if (item.name) { item.base = item.name === 'Giant’s hammer of the law' ? 'lawhammer' : 'ydnachammer'; return; }
  const tempered = item.tempered ?? 0, ydnacs = (item.plus ?? 0) - tempered >= 2;
  Object.assign(item, ydnacs ? { base: 'ydnachammer', name: 'Ydnac’s hammer' } : { base: 'daisyhammer', name: 'Daisy’s hammer', plus: Math.max(item.plus ?? 0, 1 + tempered) });
}

// Vulcan's axe was once plain, and worse than the giant's hammer. Tempering stays on top.
export function reglass(item) {
  if (item?.base !== 'obsidianaxe' || item.name) return;
  const now = NPCS.find((n) => n.id === 'vulcan').trade.gives;
  item.name = now.name;
  item.plus = Math.max(item.plus ?? 0, now.plus + (item.tempered ?? 0));
  item.mods = { ...now.mods, ...Object.fromEntries(Object.entries(item.mods ?? {}).map(([k, v]) => [k, Math.max(v, now.mods[k] ?? 0)])) };
  const { min, max } = BASES.obsidianaxe;
  if (item.up?.min) Object.assign(item.up, { min: Math.max(item.up.min, Math.round(min * 1.15)), max: Math.max(item.up.max, Math.round(max * 1.15)) });
}

// Named things that have since been given more, such as a power of their own.
export function renew(item) {
  const now = item?.name && finds.find((f) => f.name === item.name && f.base === item.base);
  if (item?.dire && now?.mods) {
    // Raised above all this already, but for what it never had.
    item.mods = { ...Object.fromEntries(Object.entries(now.mods).filter(([k]) => EFFECTS.includes(k))), ...item.mods };
    return;
  }
  if (!now?.mods) return;
  if (now.plus) item.plus = Math.max(item.plus ?? 0, now.plus + (item.tempered ?? 0));
  item.mods = { ...item.mods, ...Object.fromEntries(Object.entries(now.mods).map(([k, v]) => [k, Math.max(v, item.mods?.[k] ?? 0)])) };
}

export function regear(item) {
  const row = item && rowOf(item);
  if (!row) return;
  const [, name, plus, mods] = row, now = finds.find((f) => (name ? f.name === name : f.base === item.base));
  if (now.name) item.name = now.name;
  // Dire things were raised on top of all this, and are better already.
  if (item.dire) return;
  item.base = now.base;
  if (now.plus) item.plus = Math.max(item.plus ?? 0, now.plus + Math.max(0, (item.plus ?? 0) - plus));
  if (!now.mods) return;
  const had = item.mods ?? {};
  item.mods = { ...had, ...Object.fromEntries(Object.entries(now.mods).map(([k, v]) => [k, v + Math.max(0, (had[k] ?? 0) - (mods[k] ?? 0))])) };
}
