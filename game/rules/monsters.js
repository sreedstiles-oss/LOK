// Every creature is a level plus multipliers, so the whole game can be retuned
// from `base`. Flags: undead, silver (only silver or blunt bites fully), poison,
// ranged, magic, fast, swims, charges, unseen (until it is close), fireproof,
// iceproof, lightningproof, stuns (when its special lands), needs ('silver' or
// 'glow': any other weapon does a fraction of its damage. Magic always bites).
// `treasure` is what one in ten of them carries. `like` is the kind that a bounty counts it as. `proper` names take no "the".
//
// From the original: the kinds, their order of danger, how they fight, the
// Trog's experience and damage, and what the named ones carry. ESTIMATE: all
// levels, health and damage. No source gives them.

const M = (sprite, name, level, extra = {}) => ({ sprite, name, level, hp: 1, dmg: 1, def: 0, speed: 2.6, interval: 1.6, sight: 7, ...extra });
const undead = { undead: true, opens: true };

export const MONSTERS = {
  kobold: M(1, 'kobold', 3, { opens: true }),
  koboldthrower: M(1, 'kobold thrower', 3, { hp: 0.8, dmg: 0.75, ranged: 5, opens: true, like: 'kobold' }),
  boar: M(3, 'boar', 3, { hp: 1.05, speed: 3 }),
  bee: M(185, 'bee', 3, { hp: 0.5, dmg: 0.5, poison: true, speed: 3.6 }),
  skeleton: M(10, 'skeleton', 4, { hp: 0.95, bones: true, ...undead }),
  goblin: M(2, 'goblin', 4, { opens: true }),
  goblinmage: M(2, 'goblin caster', 5, { hp: 0.7, dmg: 0.9, magic: 'fire', ranged: 6, opens: true, like: 'goblin' }),
  piranha: M(64, 'piranha', 4, { hp: 0.5, dmg: 0.7, swims: 'only', speed: 3.8 }),
  orc: M(9, 'orc', 5, { hp: 1.1, opens: true }),
  orcmage: M(9, 'orc caster', 6, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 6, opens: true, like: 'orc' }),
  wolf: M(5, 'wolf', 5, { hp: 0.8, dmg: 0.85, speed: 4 }),
  spider: M(25, 'spider', 5, { hp: 0.8, dmg: 0.8, poison: true, speed: 3.4 }),
  bear: M(24, 'bear', 5, { hp: 1.35, dmg: 1.05 }),
  wight: M(12, 'wight', 6, { hp: 0.8, magic: 'curse', ranged: 6, dmg: 0.85, ...undead }),
  crocodile: M(15, 'crocodile', 6, { hp: 1.2, swims: true, speed: 2.8 }),
  hobgoblin: M(20, 'hobgoblin', 7, { opens: true }),
  hobmage: M(20, 'hobgoblin caster', 8, { hp: 0.8, dmg: 0.95, magic: 'ice', ranged: 6, opens: true, like: 'hobgoblin' }),
  goblinveteran: M(209, 'goblin veteran', 7, { hp: 0.9, opens: true, like: 'goblin' }),
  centaur: M(42, 'centaur', 7, { ranged: 6, dmg: 0.8, speed: 3.6 }),
  shark: M(6, 'shark', 7, { swims: 'only', speed: 4 }),
  tiger: M(16, 'tiger', 7, { hp: 0.9, speed: 4.2 }),
  gargoyle: M(18, 'gargoyle', 8, { def: 2, hp: 0.9, poison: true, swims: true, speed: 4 }),
  troll: M(21, 'troll', 8, { hp: 1.3, dmg: 1.1, opens: true }),
  orcveteran: M(9, 'orc veteran', 8, { hp: 1.1, opens: true, like: 'orc' }),
  wyvern: M(17, 'wyvern', 8, { def: 2 }),
  grizzly: M(24, 'grizzly bear', 8, { hp: 1.4, dmg: 1.15 }),
  griffin: M(23, 'griffin', 8, { swims: true, speed: 4.2 }),
  wraith: M(11, 'wraith', 9, { def: 1, speed: 3.2, magic: 'curse', ranged: 5, dmg: 0.9, ...undead }),
  salamander: M(22, 'salamander', 9, { fireproof: true, magic: 'fire', ranged: 5, dmg: 0.85, special: 'storm' }),
  minotaur: M(26, 'minotaur', 10, { hp: 1.3, dmg: 1.15, charges: true, opens: true }),
  ghoul: M(19, 'ghoul', 10, { poison: true, unseen: true, speed: 3.2, treasure: 'returnhammer', ...undead }),
  trollveteran: M(197, 'troll veteran', 11, { hp: 1.25, dmg: 1.05, def: 1, opens: true, like: 'troll' }),
  spectre: M(13, 'spectre', 11, { magic: 'curse', ranged: 6, dmg: 0.9, hp: 0.9, ...undead }),

  // The underworld's own. The kinds are the original's.
  rat: M(75, 'rat', 8, { hp: 0.6, dmg: 0.7, speed: 3.8 }),
  spirit: M(14, 'spirit', 9, { hp: 0.8, magic: 'curse', ranged: 5, dmg: 0.8, ...undead }),
  cobra: M(8, 'cobra', 9, { hp: 0.8, dmg: 0.8, poison: true, speed: 3.6 }),
  blackcroc: M(15, 'river crocodile', 10, { hp: 1.2, swims: true, speed: 2.8, like: 'crocodile' }),
  deadtiger: M(16, 'grey tiger', 10, { hp: 0.9, speed: 4.2, like: 'tiger' }),
  hippo: M(91, 'hippo', 11, { hp: 1.5, dmg: 1.3, swims: 'only', speed: 2.4, interval: 2 }),
  mummy: M(195, 'mummy', 11, { hp: 1.3, speed: 2, ...undead }),
  sandwyrm: M(79, 'sandwyrm', 11, { hp: 1.3, def: 1, charges: true }),
  demon: M(27, 'demon', 12, { hp: 1.2, def: 1, magic: 'fire', ranged: 5, dmg: 0.9, fireproof: true }),

  // Leng. The kinds, how they fight and how many go together are the original's.
  hyena: M(68, 'hyena', 10, { hp: 0.85, dmg: 0.85, speed: 4 }),
  chaosduck: M(7, 'chaotic duck', 9, { hp: 0.4, dmg: 0.4, speed: 3.6 }),
  manticora: M(48, 'manticora', 12, { hp: 1.2, poison: true, speed: 3.2 }),
  lengcentaur: M(42, 'centaur archer', 12, { ranged: 7, dmg: 0.85, speed: 3.6, like: 'centaur' }),
  lengshark: M(6, 'lake shark', 12, { swims: 'only', speed: 4, like: 'shark' }),
  hobveteran: M(20, 'hobgoblin veteran', 12, { hp: 0.95, opens: true, like: 'hobgoblin' }),
  bonesoldier: M(10, 'skeleton soldier', 12, { hp: 0.9, bones: true, like: 'skeleton', ...undead }),
  cliffgriffin: M(23, 'war griffin', 13, { hp: 1.05, swims: true, speed: 4.2, like: 'griffin' }),
  lengtiger: M(16, 'mountain tiger', 13, { hp: 0.95, speed: 4.2, like: 'tiger' }),
  berserker: M(204, 'berserker', 13, { hp: 0.95, opens: true, speed: 3 }),
  berserkarcher: M(100, 'berserker archer', 13, { hp: 0.8, dmg: 0.8, ranged: 7, opens: true, like: 'berserker' }),
  sorcerer: M(205, 'guild sorcerer', 13, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 6, opens: true }),
  guildwraith: M(11, 'guild wraith', 13, { speed: 3.2, magic: 'curse', ranged: 5, dmg: 0.9, like: 'wraith', ...undead }),
  lengspectre: M(13, 'pale spectre', 14, { unseen: true, magic: 'curse', ranged: 6, dmg: 0.85, hp: 0.9, like: 'spectre', ...undead }),
  ninja: M(51, 'ninja', 13, { hp: 0.85, charges: true, opens: true, speed: 3.8, interval: 1.2, dmg: 0.8 }),
  statue: M(84, 'crypt statue', 14, { hp: 1.8, dmg: 1.2, def: 2, ranged: 2, interval: 2, speed: 1.6 }),
  stunbull: M(26, 'great minotaur', 14, { hp: 1.3, dmg: 1.1, charges: true, special: 'slam', stuns: 1, opens: true, like: 'minotaur' }),
  lich: M(53, 'lich', 14, { hp: 1.1, magic: 'ice', ranged: 7, dmg: 0.95, ...undead }),
  towersalamander: M(22, 'tower salamander', 15, { fireproof: true, magic: 'fire', ranged: 5, dmg: 0.85, special: 'storm', like: 'salamander' }),
  greatwyrm: M(55, 'wyrm', 16, { hp: 2.2, dmg: 1.2, def: 1, magic: 'fire', ranged: 5 }),

  // 'choice' is one of a list. What they drop follows the original's lists.
  trog: M(57, 'Trog', 7, { boss: true, hp: 3, dmg: 1, xp: 5000, special: 'slam', opens: true, loot: [
    { base: 'ytrill', qty: 1 },
    { choice: [{ base: 'ring', mods: { dex: 1, ac: 1 } }, { base: 'ring', mods: { str: 1, hp: 6 } }, { base: 'steelshield' }, { base: 'crocboots', plus: 1 }] },
  ] }),
  smokey: M(24, 'Smokey', 9, { proper: true, boss: true, hp: 3.4, dmg: 1.2, special: 'slam', speed: 3, loot: [] }),
  ydnac: M(39, 'Ydnac', 11, { proper: true, boss: true, hp: 3.6, dmg: 1, magic: 'curse', ranged: 7, special: 'storm', opens: true, loot: [
    { base: 'returnhammer', plus: 2 },
    { base: 'magerobe', plus: 3, name: 'Star robe', mods: { mp: 20, magic: 2 } },
  ] }),
  // He is a weak fighter who knocks people down, and has a shield ring.
  ratking: M(208, 'Rat King', 9, { boss: true, hp: 2.2, dmg: 0.8, special: 'slam', loot: [
    { base: 'ring', name: 'Shield ring', mods: { ac: 3 } },
  ] }),
  // From the original: where she lies, and an ice storm for anyone she sees.
  // Her hoard is new.
  icedragon: M(88, 'ice dragon', 14, { boss: true, hp: 9.5, dmg: 1.75, magic: 'ice', iceproof: true, special: 'breath', speed: 3.2, sight: 9, loot: [
    { base: 'amulet', name: 'Ankh of Osiris', mods: { con: 3, hp: 30, regen: 2 } },
    { base: 'greatbow', plus: 3, name: 'Poacher’s bow' },
    { choice: [{ base: 'archrobe', plus: 3 }, { base: 'crystalgloves', plus: 2 }, { base: 'steelboots', plus: 4 }, { base: 'winghelm', plus: 4 }] },
  ] }),
  dragon: M(28, 'Daisy', 15, { proper: true, boss: true, hp: 9.5, dmg: 1.8, fireproof: true, swims: true, special: 'breath', speed: 3.4, sight: 9, loot: [
    { base: 'agate', qty: 1 },
    { base: 'dragonscale' },
    { base: 'silversword', plus: 4 },
    { base: 'ring', name: 'Fire and ice ring', mods: { fire: 40, hp: 20 } },
  ] }),
};

// The lords of the other lands. From the original: where each lies, how it
// fights, what weapon it takes, and most of what it carries.
Object.assign(MONSTERS, {
  bridgetroll: M(21, 'bridge troll', 13, { boss: true, hp: 3, dmg: 1.15, special: 'slam', loot: [{ choice: [{ base: 'greatsword', plus: 4 }, { base: 'flail', plus: 3 }, { base: 'platedshield', plus: 4 }] }] }),
  sandserpent: M(58, 'sand serpent', 14, { boss: true, hp: 5, dmg: 1.25, needs: 'glow', special: 'slam', stuns: 1.2, speed: 3, loot: [
    { base: 'ring', name: 'Shield ring', mods: { ac: 4 } }, { base: 'silverdagger', plus: 3 },
  ] }),
  shidosha: M(187, 'Shidosha', 15, { proper: true, boss: true, hp: 5, dmg: 1.1, charges: true, opens: true, speed: 4.2, interval: 1.1, special: 'slam', loot: [
    { base: 'buddha', qty: 1 }, { base: 'robe', plus: 5, name: 'Kimono', mods: { dex: 2, ac: 5 } }, { choice: [{ base: 'yasgloves' }, { base: 'featherboots', plus: 5 }, { base: 'winghelm', plus: 4 }] },
  ] }),
  kosh: M(28, 'Kosh', 17, { proper: true, boss: true, hp: 10, dmg: 1.75, needs: 'glow', fireproof: true, swims: true, special: 'breath', speed: 4, sight: 10, loot: [
    { base: 'featherboots', plus: 6 }, { base: 'ring', name: 'Death’s own ring', mods: { con: 3, hp: 40 } }, { base: 'yashelm', plus: 2, name: 'Night helm' }, { choice: [{ base: 'drakescale' }, { base: 'yasplate', plus: 3 }, { base: 'yasrobe', plus: 3 }] },
  ] }),
  lengdrake: M(87, 'Leng drake', 18, { boss: true, hp: 10, dmg: 1.7, needs: 'glow', magic: 'lightning', lightningproof: true, special: 'breath', stuns: 1.5, sight: 9, loot: [
    { base: 'drakepotion', qty: 1 }, { base: 'drakescale' }, { base: 'ring', name: 'Storm ring', mods: { str: 2, dex: 2, fire: 20 } },
  ] }),
  vlad: M(56, 'Vlad', 19, { proper: true, boss: true, hp: 7.5, dmg: 1.5, needs: 'silver', unseen: true, poison: true, magic: 'curse', ranged: 7, special: 'storm', opens: true, speed: 3.6, loot: [
    { base: 'drakepotion', qty: 1 }, { base: 'amulet', name: 'Torc of the Autocrat', mods: { str: 2, wis: 2, int: 2, hp: 30, regen: 2 } }, { choice: [{ base: 'yasshield', plus: 3 }, { base: 'yasblade', plus: 3 }, { base: 'yasdagger', plus: 3 }, { base: 'yasstaff', plus: 3 }] },
  ] }),
});

export const called = (kind) => (kind.proper ? kind.name : `the ${kind.name}`);
// Whether killing one of these counts towards a bounty on `quarry`.
export const countsAs = (id, quarry) => id === quarry || MONSTERS[id].like === quarry;

// ESTIMATE, all three. Experience doubles with each level, as the hero's needs
// do, and starts within the 20 to 250 the original paid on dungeon level 1.
export function base(level) {
  const n = level - 1.5;
  return {
    hp: 8 + 6 * n + 0.35 * n * n,
    dmg: 2 + 1.25 * n + 0.025 * n * n,
    xp: Math.round(60 * 2 ** (level - 3)),
  };
}
