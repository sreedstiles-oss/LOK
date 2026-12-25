// Every creature is a level plus multipliers, so the whole game can be retuned
// from `base`. Flags: undead, silver (only silver or blunt bites fully), poison,
// ranged, magic, fast, swims, charges, sneaks, drains, fireproof.

const M = (sprite, name, level, extra = {}) => ({ sprite, name, level, hp: 1, dmg: 1, def: 0, speed: 2.6, interval: 1.6, sight: 7, ...extra });

export const MONSTERS = {
  rat: M(75, 'rat', 1, { hp: 0.6, dmg: 0.6, speed: 3.2 }),
  kobold: M(1, 'kobold', 1, { opens: true }),
  snake: M(8, 'snake', 2, { hp: 0.7, dmg: 0.6, poison: true, speed: 2 }),
  boar: M(3, 'boar', 2, { hp: 1.1, speed: 3 }),
  goblin: M(2, 'goblin', 2, { opens: true }),
  wolf: M(5, 'wolf', 3, { hp: 0.8, dmg: 0.85, speed: 4 }),
  orc: M(9, 'orc', 4, { hp: 1.1, opens: true }),
  archer: M(9, 'orc archer', 4, { hp: 0.8, dmg: 0.8, ranged: 6, opens: true }),
  spider: M(25, 'spider', 5, { hp: 0.8, dmg: 0.8, poison: true, speed: 3.4 }),
  hobgoblin: M(20, 'hobgoblin', 5, { opens: true }),
  skeleton: M(10, 'skeleton', 5, { hp: 0.9, undead: true, bones: true, opens: true }),
  bear: M(24, 'bear', 6, { hp: 1.4, dmg: 1.1 }),
  ghoul: M(19, 'ghoul', 6, { undead: true, poison: true, sneaks: true, speed: 3.2, opens: true }),
  shark: M(6, 'shark', 7, { swims: 'only', speed: 4 }),
  wyvern: M(17, 'wyvern', 7, { def: 2 }),
  tiger: M(16, 'tiger', 7, { hp: 0.9, speed: 4.2 }),
  crocodile: M(15, 'crocodile', 8, { hp: 1.3, swims: true, speed: 2.8 }),
  gargoyle: M(18, 'gargoyle', 8, { def: 3, hp: 0.9, swims: true, speed: 3.4 }),
  centaur: M(42, 'centaur', 8, { ranged: 6, dmg: 0.8, speed: 3.6 }),
  wight: M(12, 'wight', 8, { hp: 0.8, undead: true, magic: 'curse', ranged: 6, dmg: 0.85, opens: true }),
  griffin: M(23, 'griffin', 9, { swims: true, speed: 4.2 }),
  troll: M(21, 'troll', 9, { hp: 1.3, dmg: 1.1, opens: true }),
  lurker: M(198, 'lurker', 9, { hp: 1.2, swims: 'only', speed: 3 }),
  ogre: M(71, 'ogre', 10, { hp: 1.4, dmg: 1.3, interval: 2.1, opens: true }),
  salamander: M(22, 'salamander', 10, { fireproof: true, magic: 'fire', ranged: 5, dmg: 0.85 }),
  minotaur: M(26, 'minotaur', 11, { hp: 1.3, dmg: 1.2, charges: true, opens: true }),
  wraith: M(11, 'wraith', 11, { undead: true, def: 2, speed: 3.4, opens: true }),
  giant: M(54, 'giant', 12, { hp: 1.6, dmg: 1.4, interval: 2.3 }),
  spectre: M(13, 'spectre', 13, { undead: true, magic: 'curse', ranged: 6, dmg: 0.9, hp: 0.9, opens: true }),
  trollguard: M(197, 'troll guard', 14, { hp: 1.3, dmg: 1.1, def: 2, opens: true }),
  wyrm: M(55, 'wyrm', 15, { hp: 1.5, dmg: 1.2, poison: true }),
  vampire: M(56, 'vampire', 15, { undead: true, drains: true, speed: 4, opens: true }),
  demon: M(27, 'demon', 16, { fireproof: true, magic: 'fire', ranged: 5, dmg: 1, hp: 1.1, opens: true }),

  koboldking: M(191, 'Kobold King', 4, { boss: true, hp: 2.6, dmg: 1.1, special: 'slam', opens: true, loot: { base: 'mace', plus: 2, name: 'Sceptre of the Kobold King', mods: { hp: 10 } } }),
  trollking: M(194, 'Troll King', 9, { boss: true, hp: 4, dmg: 1.25, special: 'slam', opens: true, loot: { base: 'ring', name: 'Ring of the Troll King', mods: { str: 3, regen: 1 } } }),
  giantspider: M(196, 'Great Spider', 11, { boss: true, hp: 4.2, dmg: 1.05, poison: true, special: 'summon', summons: 'spider', speed: 3.6, loot: { base: 'crocboots', plus: 2, name: 'Webstep boots', mods: { dex: 3 } } }),
  lich: M(53, 'Lich', 14, { boss: true, hp: 4.5, dmg: 1.1, undead: true, magic: 'curse', ranged: 7, special: 'storm', opens: true, loot: { base: 'amulet', name: 'Amulet of the Brotherhood', mods: { mp: 30, magic: 3 } } }),
  demonlord: M(43, 'Demon of the Burning Room', 17, { boss: true, hp: 5, dmg: 1.2, fireproof: true, magic: 'fire', ranged: 6, special: 'storm', opens: true, loot: { base: 'ring', name: 'Ring of Cold Embers', mods: { hp: 40, ac: 3 } } }),
  dragon: M(28, 'Dragon of Kesmai', 20, { boss: true, hp: 9, dmg: 1.45, fireproof: true, swims: true, special: 'breath', speed: 3.4, sight: 9, loot: { base: 'dragonscale', plus: 5, name: 'Scales of the Dragon', mods: { hp: 60, str: 3, magic: 3 } } }),
};

export function base(level) {
  return {
    hp: 8 + 6 * level + 0.35 * level * level,
    dmg: 2 + 1.25 * level + 0.025 * level * level,
    xp: Math.round(10 * level ** 1.2),
  };
}
