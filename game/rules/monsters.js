// Every creature is a level plus multipliers, so the whole game can be retuned
// from `base`. Flags: undead, silver (only silver or blunt bites fully), poison,
// `grace` (seconds after one of its stuns in which nothing of the kind stuns again),
// ranged, magic, fast, swims, charges, unseen (until it is close), fireproof,
// iceproof, lightningproof, stuns (when its special lands), slows (its poison
// weighs on the legs; ice storms and icy breath always do), nets (throws webs), rams (a short dash that stuns),
// archer (carries a bow, and moves to another spot every few shots),
// shoves (pushes the hero back, into lava if there is any), needs ('silver' or
// 'glow': any other weapon does a fraction of its damage. Magic always bites).
// `turns` are the kinds of bolt it throws one after another, even up close.
// drains (its blows take stamina and mana), sniffs (finds a hidden hero).
// `special` is a great move for those who aren't bosses: 'slam', 'storm' (three
// marks that burst) or 'hail' (what every wight does). See special() in sim.js.
// `storm` makes a wight's storms that many times as strong, and every other one fire: from Act 4 on.
// `calls` is the court it raises each time its health falls to one of the shares
// in `at`. While any of them stand, blows do it only `guarded` of their damage.
// One that `splits` does so at every share: no blow takes it past the next.
// With a `ward` each call also puts that much more shield on it, which takes blows
// before its health does, and no more than `most` stand at once.
// They get up within `from` squares of it, 3 if it isn't given, and with `turns` they
// begin their own moves one after another, that many seconds apart.
// Or it calls them by the clock: `first` seconds into the fight and then `every`
// so many, with never more than `most` of them about. Or as soon as none are
// left: `first` seconds into the fight, and `again` seconds after the last falls.
// One that `feeds` gives its master that share of the master's health with every hit.
// `frail` ones have a single point of health. A `blade` is a sword that flies by itself.
// `size` is how much larger than its picture it is drawn, and `drawn` how large the picture
// itself is already. One that `floats` lies on the water, and isn't cut off at the waist by it. `tint` colours its
// picture anew. What bosses do besides their plain blows is in bosses.js.
// A boss that is `tied` needs something in its lair for its fight, and stays close to it: see `tether`.
// `treasure` is what one in ten of them carries, or as many as `odds` says. `like` is the kind that a bounty counts it as. `proper` names take no "the".
//
// From the original: the kinds, their order of danger, how they fight, the
// Trog's experience and damage, and what the named ones carry. ESTIMATE: all
// levels, health and damage. No source gives them. The archers below level 12 and
// those among the skeletons are Reed's wish, from memory of the original.

const M = (sprite, name, level, extra = {}) => ({ sprite, name, level, hp: 1, dmg: 1, def: 0, speed: 2.6, interval: 1.6, sight: 7, ...extra });
const undead = { undead: true, opens: true };
const archer = { archer: true, ranged: 7 };
const venom = { poison: true, slows: true };
const lesser = { time: 6, share: 0.05, odds: 1, lesser: true };

export const MONSTERS = {
  kobold: M(1, 'kobold', 3, { opens: true }),
  koboldthrower: M(1, 'kobold thrower', 3, { hp: 0.8, dmg: 0.75, ranged: 5, opens: true, like: 'kobold' }),
  koboldarcher: M(1, 'kobold archer', 3, { hp: 0.75, dmg: 0.7, ...archer, ranged: 6, opens: true, like: 'kobold' }),
  boar: M(3, 'boar', 3, { hp: 1.05, speed: 3 }),
  bee: M(185, 'bee', 3, { hp: 0.5, dmg: 0.5, poison: true, speed: 3.6 }),
  skeleton: M(10, 'skeleton', 4, { hp: 0.95, bones: true, ...undead }),
  skeletonarcher: M(10, 'skeleton archer', 4, { hp: 0.75, dmg: 0.7, ...archer, bones: true, like: 'skeleton', ...undead }),
  goblin: M(2, 'goblin', 4, { opens: true }),
  goblinmage: M(2, 'goblin caster', 5, { hp: 0.7, dmg: 0.9, magic: 'fire', ranged: 6, opens: true, like: 'goblin' }),
  goblinarcher: M(2, 'goblin archer', 5, { hp: 0.7, dmg: 0.75, ...archer, opens: true, like: 'goblin' }),
  piranha: M(64, 'piranha', 4, { hp: 0.5, dmg: 0.7, swims: 'only', speed: 3.8 }),
  orc: M(9, 'orc', 5, { hp: 1.1, opens: true }),
  orcmage: M(9, 'orc caster', 6, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 6, opens: true, like: 'orc' }),
  orcbow: M(9, 'orc archer', 6, { hp: 0.8, dmg: 0.75, ...archer, opens: true, like: 'orc' }),
  wolf: M(5, 'wolf', 5, { hp: 0.8, dmg: 0.85, speed: 4 }),
  spider: M(25, 'spider', 5, { hp: 0.8, dmg: 0.8, poison: true, nets: true, speed: 3.4 }),
  bear: M(24, 'bear', 5, { hp: 1.35, dmg: 1.05 }),
  wight: M(12, 'wight', 6, { hp: 0.8, magic: 'curse', special: 'hail', ranged: 6, dmg: 0.85, ...undead }),
  crocodile: M(15, 'crocodile', 6, { hp: 1.2, swims: true, speed: 2.8 }),
  hobgoblin: M(20, 'hobgoblin', 7, { opens: true }),
  hobmage: M(20, 'hobgoblin caster', 8, { hp: 0.8, dmg: 0.95, magic: 'ice', ranged: 6, opens: true, like: 'hobgoblin' }),
  hobarcher: M(20, 'hobgoblin archer', 8, { hp: 0.8, dmg: 0.75, ...archer, opens: true, like: 'hobgoblin' }),
  goblinveteran: M(209, 'goblin veteran', 7, { hp: 0.9, opens: true, like: 'goblin' }),
  centaur: M(42, 'centaur', 7, { ...archer, ranged: 6, dmg: 0.8, speed: 3.6 }),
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
  ghoul: M(19, 'ghoul', 10, { ...venom, unseen: true, speed: 3.2, treasure: 'returnhammer', ...undead }),
  trollveteran: M(197, 'troll veteran', 11, { hp: 1.25, dmg: 1.05, def: 1, opens: true, like: 'troll' }),
  spectre: M(13, 'spectre', 11, { magic: 'curse', ranged: 6, dmg: 0.9, hp: 0.9, ...venom, ...undead }),
  bonearcher: M(10, 'skeleton sharpshooter', 11, { hp: 0.8, dmg: 0.8, ...archer, bones: true, like: 'skeleton', ...undead }),

  // The underworld's own. The kinds are the original's.
  rat: M(75, 'rat', 8, { hp: 0.6, dmg: 0.7, speed: 3.8 }),
  spirit: M(14, 'spirit', 9, { hp: 0.8, magic: 'curse', ranged: 5, dmg: 0.8, ...undead }),
  cobra: M(8, 'cobra', 9, { hp: 0.8, dmg: 0.8, ...venom, speed: 3.6 }),
  blackcroc: M(15, 'river crocodile', 10, { hp: 1.2, swims: true, speed: 2.8, like: 'crocodile' }),
  deadtiger: M(16, 'grey tiger', 10, { hp: 0.9, speed: 4.2, like: 'tiger' }),
  hippo: M(91, 'hippo', 11, { hp: 1.5, dmg: 1.3, swims: 'only', speed: 2.4, interval: 2 }),
  mummy: M(195, 'mummy', 11, { hp: 1.3, speed: 2, ...undead }),
  deadarcher: M(10, 'dead archer', 10, { hp: 0.8, dmg: 0.75, ...archer, bones: true, like: 'skeleton', ...undead }),
  sandwyrm: M(79, 'sandwyrm', 11, { hp: 1.3, def: 1, charges: true }),
  demon: M(27, 'demon', 12, { hp: 1.2, def: 1, magic: 'fire', ranged: 5, dmg: 0.9, fireproof: true }),

  // Leng. The kinds, how they fight and how many go together are the original's.
  hyena: M(68, 'hyena', 10, { hp: 0.85, dmg: 0.85, speed: 4 }),
  chaosduck: M(7, 'chaotic duck', 9, { hp: 0.4, dmg: 0.4, speed: 3.6 }),
  manticora: M(48, 'manticora', 12, { hp: 1.2, poison: true, speed: 3.2 }),
  lengcentaur: M(42, 'centaur archer', 12, { ...archer, dmg: 0.85, speed: 3.6, like: 'centaur' }),
  lengshark: M(6, 'lake shark', 12, { swims: 'only', speed: 4, like: 'shark' }),
  hobveteran: M(20, 'hobgoblin veteran', 12, { hp: 0.95, opens: true, like: 'hobgoblin' }),
  bonesoldier: M(10, 'skeleton soldier', 12, { hp: 0.9, bones: true, like: 'skeleton', ...undead }),
  bonebow: M(10, 'skeleton bow guard', 12, { hp: 0.75, dmg: 0.75, ...archer, bones: true, like: 'skeleton', ...undead }),
  cliffgriffin: M(23, 'war griffin', 13, { hp: 1.05, swims: true, speed: 4.2, like: 'griffin' }),
  lengtiger: M(16, 'mountain tiger', 13, { hp: 0.95, speed: 4.2, like: 'tiger' }),
  berserker: M(204, 'berserker', 13, { hp: 0.95, opens: true, speed: 3 }),
  berserkarcher: M(100, 'berserker archer', 13, { hp: 0.8, dmg: 0.8, ...archer, opens: true, like: 'berserker' }),
  sorcerer: M(205, 'guild sorcerer', 13, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 6, opens: true }),
  guildwraith: M(11, 'guild wraith', 13, { speed: 3.2, magic: 'curse', ranged: 5, dmg: 0.9, like: 'wraith', ...undead }),
  lengspectre: M(13, 'pale spectre', 14, { unseen: true, magic: 'curse', ranged: 6, dmg: 0.85, hp: 0.9, like: 'spectre', ...venom, ...undead }),
  ninja: M(51, 'ninja', 13, { hp: 0.85, charges: true, opens: true, speed: 3.8, interval: 1.2, dmg: 0.8 }),
  statue: M(84, 'crypt statue', 14, { hp: 1.8, dmg: 1.2, def: 2, ranged: 2, interval: 2, speed: 1.6 }),
  stunbull: M(26, 'great minotaur', 14, { hp: 1.3, dmg: 1.1, charges: true, special: 'slam', stuns: 1, opens: true, like: 'minotaur' }),
  lich: M(53, 'lich', 14, { hp: 1.1, magic: 'ice', ranged: 7, dmg: 0.95, ...undead }),
  towersalamander: M(22, 'tower salamander', 15, { fireproof: true, magic: 'fire', ranged: 5, dmg: 0.85, special: 'storm', like: 'salamander' }),
  greatwyrm: M(55, 'wyrm', 16, { hp: 2.2, dmg: 1.2, def: 1, magic: 'fire', ranged: 5 }),

  // Oakvael. The kinds and where they live are the original's. The lesser venom is Reed's.
  oakboar: M(3, 'great boar', 14, { hp: 0.8, dmg: 0.8, speed: 3.6, charges: true, like: 'boar' }),
  oakbear: M(24, 'oak bear', 15, { hp: 1.4, dmg: 1.15, like: 'bear' }),
  oakgriffin: M(23, 'forest griffin', 15, { swims: true, speed: 4.2, like: 'griffin' }),
  orcsentry: M(9, 'orc sentry', 15, { hp: 1.05, opens: true, like: 'orc' }),
  orcarcher: M(9, 'orc archer', 15, { hp: 0.8, dmg: 0.8, ...archer, opens: true, like: 'orc' }),
  cityspider: M(25, 'great spider', 15, { hp: 0.8, dmg: 0.8, poison: true, toxin: lesser, nets: true, speed: 3.6, like: 'spider' }),
  scorpion: M(52, 'scorpion', 16, { hp: 1.1, dmg: 0.95, def: 1, poison: true, toxin: lesser }),
  viper: M(8, 'viper', 15, { hp: 0.7, dmg: 0.8, ...venom, speed: 4, like: 'cobra' }),
  cityrat: M(75, 'tomb rat', 14, { hp: 0.55, dmg: 0.6, speed: 3.8, like: 'rat' }),
  cavernhob: M(20, 'cavern hobgoblin', 16, { hp: 0.95, opens: true, like: 'hobgoblin' }),
  cavernmage: M(20, 'hobgoblin mage', 17, { hp: 0.75, dmg: 0.9, magic: 'ice', ranged: 6, opens: true }),
  cavernarcher: M(20, 'cavern archer', 16, { hp: 0.8, dmg: 0.75, ...archer, opens: true, like: 'hobgoblin' }),
  caverntroll: M(21, 'cavern troll', 17, { hp: 1.3, dmg: 1.1, opens: true, like: 'troll' }),
  cavernspectre: M(13, 'cavern spectre', 17, { magic: 'curse', ranged: 6, dmg: 0.85, hp: 0.9, like: 'spectre', ...venom, ...undead }),
  wildwyrm: M(55, 'wilderness wyrm', 18, { hp: 1.6, dmg: 1.2, def: 1, needs: 'silver', like: 'greatwyrm' }),
  seasnake: M(183, 'sea snake', 17, { hp: 0.9, dmg: 0.9, swims: 'only', ...venom, speed: 4 }),
  seasorcerer: M(205, 'sorcerer of the sea', 18, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 7, opens: true, like: 'sorcerer' }),
  seathaum: M(206, 'dark thaumaturge', 18, { hp: 0.95, dmg: 0.9, magic: 'curse', ranged: 6, opens: true, like: 'sorcerer' }),
  templetroll: M(197, 'temple troll', 18, { hp: 1.3, dmg: 1.1, def: 1, opens: true, like: 'troll' }),
  templearcher: M(9, 'temple archer', 17, { hp: 0.8, dmg: 0.75, ...archer, opens: true, like: 'orc' }),
  altarwight: M(12, 'altar wight', 18, { hp: 0.8, magic: 'curse', special: 'hail', ranged: 6, dmg: 0.85, like: 'wight', ...undead }),
  altarwraith: M(11, 'altar wraith', 19, { hp: 1.1, def: 1, speed: 3.4, like: 'wraith', ...undead }),
  altarspectre: M(13, 'altar spectre', 19, { magic: 'curse', ranged: 6, dmg: 0.9, hp: 0.9, like: 'spectre', ...venom, ...undead }),
  altarghoul: M(19, 'altar ghoul', 19, { ...venom, speed: 3.4, hp: 1.1, like: 'ghoul', ...undead }),
  altarlich: M(53, 'altar lich', 20, { hp: 1.1, magic: 'ice', ranged: 7, dmg: 0.9, like: 'lich', ...undead }),
  banshee: M(62, 'banshee', 18, { hp: 0.45, dmg: 0.65, magic: 'curse', ranged: 7, speed: 3.6, ...undead }),
  stalker: M(83, 'stalker', 19, { unseen: true, speed: 3.8, dmg: 1.05 }),
  pitbull: M(26, 'pit minotaur', 19, { hp: 1.3, dmg: 1.1, charges: true, special: 'slam', stuns: 0.8, opens: true, like: 'minotaur' }),
  pitserpent: M(183, 'pit serpent', 19, { hp: 1.1, ...venom, speed: 3.4 }),

  // Axe Glacier. The kinds and where they live are the original's.
  icegoblin: M(209, 'glacier goblin', 16, { hp: 0.8, dmg: 0.85, opens: true, like: 'goblin' }),
  iceorc: M(9, 'glacier orc', 17, { hp: 1.05, opens: true, like: 'orc' }),
  icearcher: M(9, 'glacier archer', 17, { hp: 0.8, dmg: 0.75, ...archer, opens: true, like: 'orc' }),
  icewight: M(12, 'frozen wight', 17, { hp: 0.8, magic: 'curse', special: 'hail', storm: 2.5, ranged: 6, dmg: 0.85, like: 'wight', ...undead }),
  icewyvern: M(17, 'snow wyvern', 18, { def: 2, speed: 3.6, like: 'wyvern' }),
  icewraith: M(11, 'frozen wraith', 18, { def: 1, speed: 3.2, magic: 'curse', ranged: 5, dmg: 0.9, like: 'wraith', ...undead }),
  snowwolf: M(5, 'snow wolf', 18, { hp: 0.75, dmg: 0.8, speed: 4.2, like: 'wolf' }),
  icehob: M(20, 'glacier hobgoblin', 18, { opens: true, like: 'hobgoblin' }),
  icelizard: M(70, 'ice lizard', 19, { hp: 1.1, dmg: 0.9, magic: 'ice', ranged: 5, iceproof: true }),
  // Those at the top of the mountain, where the trio lives, are of a stronger kind. New.
  lairgoblin: M(209, 'lair goblin', 23, { opens: true, like: 'goblin' }),
  lairshaman: M(2, 'lair shaman', 23, { hp: 0.85, magic: 'ice', ranged: 6, dmg: 0.9, special: 'storm', opens: true, like: 'goblin' }),
  frostfang: M(70, 'frostfang lizard', 23, { hp: 1.3, magic: 'ice', ranged: 5, iceproof: true, size: 1.2, like: 'icelizard' }),
  peakwolf: M(5, 'peak wolf', 22, { hp: 0.85, dmg: 0.9, speed: 4.4, size: 1.15, like: 'wolf' }),
  giantaxe: M(101, 'giant’s axeman', 19, { opens: true }),
  gianthand: M(187, 'giant’s wrestler', 19, { hp: 0.9, dmg: 0.85, interval: 1.2, speed: 3.6, opens: true }),
  giantmage: M(205, 'giant’s sorcerer', 19, { hp: 0.8, dmg: 0.9, magic: 'ice', ranged: 7, opens: true, like: 'sorcerer' }),
  ogre: M(71, 'ogre', 20, { hp: 1.5, dmg: 1.2, interval: 1.9, opens: true }),
  rockworm: M(77, 'rockworm', 20, { hp: 1.4, dmg: 1.05, def: 2, speed: 2.2, treasure: 'ore', odds: 0.4 }),
  icespectre: M(13, 'frozen spectre', 20, { magic: 'curse', ranged: 6, dmg: 0.9, hp: 0.9, like: 'spectre', ...venom, ...undead }),
  icegargoyle: M(18, 'ice gargoyle', 20, { def: 2, hp: 0.9, poison: true, speed: 4, like: 'gargoyle' }),
  darkpriest: M(206, 'priest of Asmodeus', 20, { hp: 0.95, magic: 'curse', ranged: 6, dmg: 0.9, opens: true }),
  stormhand: M(187, 'follower of lightning', 21, { hp: 0.9, dmg: 1.05, interval: 1.1, speed: 4.4, magic: 'lightning', lightningproof: true, opens: true }),
  yaswarrior: M(204, 'Yasnaki warrior', 21, { hp: 1.1, opens: true, speed: 3 }),
  yasmage: M(205, 'Yasnaki mage', 21, { hp: 0.85, dmg: 0.95, magic: 'fire', ranged: 7, opens: true, like: 'yaswarrior' }),
  yasarcher: M(204, 'mountain archer', 21, { hp: 0.85, dmg: 0.8, ...archer, opens: true, like: 'yaswarrior' }),
  yasassassin: M(207, 'Yasnaki assassin', 22, { hp: 0.9, dmg: 1.15, unseen: true, speed: 3.8, opens: true, like: 'yaswarrior' }),
  doomdemon: M(27, 'demon of Doom', 22, { hp: 1.3, def: 1, magic: 'fire', ranged: 5, dmg: 0.95, fireproof: true, like: 'demon' }),
  doomknight: M(123, 'fallen knight', 22, { hp: 1.2, def: 2, opens: true }),
  icepresence: M(66, 'presence of ice', 22, { hp: 1.4, needs: 'glow', magic: 'ice', ranged: 6, dmg: 0.95, iceproof: true, speed: 2 }),
  giantbear: M(24, 'giant bear', 23, { hp: 1.8, dmg: 1.3, like: 'bear' }),
  // The UnderKingdom. The kinds, where they live and what they cast are the original's.
  greenwyvern: M(17, 'green wyvern', 25, { def: 1, speed: 3.8, like: 'wyvern' }),
  redwyvern: M(202, 'red wyvern', 25, { def: 1, speed: 3.8, hp: 0.9, dmg: 0.9, magic: 'fire', ranged: 4, fireproof: true, like: 'wyvern' }),
  whitewyvern: M(201, 'white wyvern', 25, { def: 1, speed: 3.8, hp: 0.9, dmg: 0.9, magic: 'ice', ranged: 4, iceproof: true, like: 'wyvern' }),
  bluewyvern: M(203, 'blue wyvern', 26, { def: 1, speed: 4, hp: 0.9, dmg: 0.9, magic: 'lightning', ranged: 4, lightningproof: true, like: 'wyvern' }),
  lurker: M(198, 'lurker', 25, { hp: 1.1, swims: 'only', poison: true, speed: 3.4 }),
  sentrygoblin: M(209, 'goblin sentry', 25, { hp: 0.8, dmg: 0.85, opens: true, like: 'goblin' }),
  sentryorc: M(9, 'orc sentry of the king', 25, { hp: 1.05, opens: true, like: 'orc' }),
  sentryarcher: M(209, 'goblin bow sentry', 25, { hp: 0.75, dmg: 0.75, ...archer, opens: true, like: 'goblin' }),
  lightninghob: M(20, 'lightning hobgoblin', 26, { hp: 0.8, dmg: 0.9, magic: 'lightning', ranged: 7, lightningproof: true, opens: true, like: 'hobgoblin' }),
  lightningtroll: M(21, 'lightning troll', 26, { hp: 1.2, dmg: 0.95, magic: 'lightning', ranged: 6, lightningproof: true, opens: true, like: 'troll' }),
  hammertroll: M(197, 'hammer troll', 26, { hp: 1.25, ranged: 5, dmg: 0.95, opens: true, like: 'troll' }),
  quickhob: M(20, 'quick hobgoblin', 27, { hp: 0.95, dmg: 0.8, interval: 0.8, speed: 3.6, opens: true, like: 'hobgoblin' }),
  goblinwizard: M(2, 'goblin wizard', 26, { hp: 0.55, dmg: 0.6, magic: 'fire', ranged: 7, opens: true, like: 'goblin' }),
  junglearcher: M(9, 'jungle archer', 26, { hp: 0.8, dmg: 0.8, ...archer, opens: true, like: 'orc' }),
  jungletroll: M(21, 'jungle troll', 26, { hp: 1.3, dmg: 1.1, opens: true, like: 'troll' }),
  junglebull: M(26, 'jungle minotaur', 27, { hp: 1.3, dmg: 1.1, charges: true, opens: true, like: 'minotaur' }),
  goblinfist: M(209, 'goblin martial artist', 27, { hp: 1.2, dmg: 0.85, interval: 0.8, speed: 4.2, charges: true, opens: true }),
  trollsentry: M(197, 'troll sentry', 27, { hp: 1.3, dmg: 1.05, opens: true, like: 'troll' }),
  // New, not the original's: who serves the war engines in the courtyard.
  stonecrew: M(1051, 'engine hand', 26, { hp: 0.9, dmg: 0.9, ranged: 5, opens: true, like: 'troll' }),
  // Reed's wish: trolls who have learned what the heroes learn. They go about in
  // company (`together` in the lands), and what they do is TRICKS in bosses.js.
  trollfighter: M(1054, 'troll fighter', 28, { hp: 1.35, dmg: 1.05, def: 1, opens: true, like: 'troll' }),
  trollwizard: M(1055, 'troll wizard', 27, { hp: 0.8, dmg: 0.85, magic: 'fire', turns: ['fire', 'ice'], ranged: 7, opens: true, like: 'troll' }),
  trollthaum: M(1056, 'troll thaumaturge', 27, { hp: 0.95, dmg: 0.8, magic: 'curse', ranged: 6, opens: true, like: 'troll' }),
  trollmonk: M(1057, 'troll martial artist', 28, { hp: 1.05, dmg: 0.7, def: 1, interval: 0.8, speed: 4, opens: true, like: 'troll' }),
  jailer: M(1058, 'troll jailer', 28, { hp: 1.45, dmg: 1.1, interval: 1.8, opens: true, like: 'troll' }),
  eliteguard: M(197, 'elite troll guard', 28, { hp: 1.5, dmg: 1.2, def: 1, opens: true }),
  darkknight: M(206, 'dark knight', 28, { hp: 1.2, def: 2, opens: true }),
  deepwizard: M(205, 'Yasnaki wizard', 28, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 7, opens: true, like: 'darkknight' }),
  deepassassin: M(207, 'pupil of Carfel', 28, { hp: 0.9, dmg: 1.1, unseen: true, speed: 3.8, opens: true, like: 'darkknight' }),
  deepghoul: M(19, 'Yasnaki ghoul', 29, { ...venom, speed: 3.4, like: 'ghoul', ...undead }),
  deepbanshee: M(62, 'Yasnaki banshee', 29, { hp: 0.5, dmg: 0.7, magic: 'curse', ranged: 7, speed: 3.6, like: 'banshee', ...undead }),
  deepskeleton: M(10, 'Yasnaki skeleton', 29, { bones: true, like: 'skeleton', ...undead }),
  deeparcher: M(10, 'drowned archer', 29, { hp: 0.8, dmg: 0.75, ...archer, bones: true, like: 'skeleton', ...undead }),
  councilmummy: M(195, 'mummy of the council', 30, { hp: 1.7, dmg: 1.05, needs: 'glow', drains: true, speed: 2.1, like: 'mummy', ...undead }),
  councilshade: M(62, 'shade of the council', 30, { hp: 0.8, dmg: 1.3, magic: 'curse', ranged: 6, speed: 3.2, xp: 1e9, ...undead }),

  // Rift Glacier. The kinds and where they live are the original's, from the
  // older Island of Kesmai.
  shade: M(82, 'shade', 29, { hp: 0.8, dmg: 0.85, magic: 'curse', ranged: 6, speed: 3.4, ...undead }),
  shadow: M(83, 'shadow', 29, { unseen: true, dmg: 1.05, speed: 3.8 }),
  houseghoul: M(19, 'house ghoul', 30, { ...venom, speed: 3.4, like: 'ghoul', ...undead }),
  housearcher: M(10, 'skeleton of the house', 30, { hp: 0.8, dmg: 0.75, ...archer, bones: true, like: 'skeleton', ...undead }),
  housewraith: M(11, 'house wraith', 30, { def: 1, speed: 3.2, magic: 'curse', ranged: 5, dmg: 0.9, like: 'wraith', ...undead }),
  housevampire: M(56, 'house vampire', 31, { hp: 1.25, dmg: 1.15, speed: 3.8, interval: 1.4, drains: true, ...undead }),
  // Reed asked for them: fast, weak, and never alone. They fly faster than the hero walks, and pay a third of the usual experience.
  housebat: M(1060, 'blood bat', 29, { hp: 0.3, dmg: 0.35, speed: 5.6, interval: 1.2, xp: 65e7, opens: true, like: 'bat', tint: ['#5a2a2a', '#ff6a5a'] }),
  rifttroll: M(21, 'rift troll', 30, { hp: 1.3, dmg: 1.1, opens: true, like: 'troll' }),
  riftogre: M(71, 'rift ogre', 30, { hp: 1.5, dmg: 1.2, interval: 1.9, opens: true, like: 'ogre' }),
  riftwolf: M(5, 'rift wolf', 30, { hp: 0.75, dmg: 0.8, speed: 4.4, like: 'wolf' }),
  riftlizard: M(70, 'rift lizard', 31, { hp: 1.1, dmg: 0.9, magic: 'ice', ranged: 5, iceproof: true, like: 'icelizard' }),
  rifttiger: M(78, 'sabertooth', 31, { dmg: 1.1, speed: 6, charges: true, like: 'tiger' }),
  riftgriffin: M(23, 'rift griffin', 31, { hp: 1.2, swims: true, speed: 6, charges: true, like: 'griffin' }),
  darkling: M(72, 'darkling', 32, { hp: 0.9, dmg: 1.2, magic: 'curse', ranged: 6, interval: 2.2 }),
  riftwyrm: M(55, 'large wyrm', 32, { hp: 2.2, dmg: 1.2, def: 1, like: 'greatwyrm' }),
  golem: M(67, 'golem', 33, { hp: 2, dmg: 1.25, def: 2, interval: 2, speed: 2, treasure: 'crystalshaft', odds: 0.3 }),
  ironwraith: M(11, 'iron wraith', 33, { hp: 1.2, def: 2, speed: 3.2, drains: true, like: 'wraith', ...undead }),
  cryptwight: M(12, 'crypt wight', 33, { hp: 0.8, magic: 'curse', special: 'hail', storm: 3, ranged: 6, dmg: 0.85, like: 'wight', ...undead }),
  cryptarcher: M(10, 'crypt archer', 33, { hp: 0.8, dmg: 0.75, ...archer, bones: true, like: 'skeleton', ...undead }),
  cloudspirit: M(45, 'cloud spirit', 34, { hp: 1, dmg: 0.9, magic: 'lightning', ranged: 6, lightningproof: true, treasure: 'spearhead', odds: 0.4 }),

  // The Ouradh Desert. All of them are new, but the pictures are the original's.
  senncroc: M(15, 'crocodile of the Senn', 35, { size: 1.2, floats: true, hp: 1.3, dmg: 1.1, swims: true, speed: 3, like: 'senncroc' }),
  // Out of the underworld of Kesmai, as Reed wished: the desert is made after it, and so are its pictures.
  sennhippo: M(91, 'hippo of the Senn', 35, { hp: 1.6, dmg: 1.3, swims: 'only', speed: 2.4, interval: 2, like: 'hippo' }),
  sandcobra: M(8, 'desert cobra', 35, { size: 1.25, hp: 0.85, dmg: 0.8, ...venom, speed: 3.6, like: 'cobra' }),
  raider: M(181, 'river raider', 35, { hp: 0.9, dmg: 0.9, opens: true, speed: 3.2 }),
  raiderbow: M(171, 'raider archer', 35, { hp: 0.75, dmg: 0.75, ...archer, opens: true, like: 'raider' }),
  sandcaller: M(179, 'sand caller', 36, { hp: 0.8, dmg: 0.9, magic: 'fire', ranged: 7, opens: true, like: 'raider' }),
  jackal: M(4, 'jackal', 35, { size: 1.3, hp: 0.75, dmg: 0.8, speed: 4.4 }),
  glassscorpion: M(52, 'glass scorpion', 36, { hp: 1.2, dmg: 1, def: 1, ...venom, like: 'scorpion' }),
  sandling: M(79, 'sandling', 36, { hp: 1.3, dmg: 1.1, unseen: true, charges: true, speed: 3 }),
  wrapped: M(195, 'wrapped dead', 36, { hp: 1.5, dmg: 1.1, drains: true, speed: 2.1, ...undead }),
  tombbow: M(195, 'tomb archer', 36, { tint: ['#3a3a3a', '#d8b878'], hp: 0.8, dmg: 0.75, ...archer, like: 'wrapped', ...undead }),
  wakingstatue: M(84, 'waking statue', 37, { size: 1.15, tint: ['#4a4a4a', '#d9ac6e'], hp: 2, dmg: 1.25, def: 2, interval: 2, speed: 2, sight: 4 }),
  noonguard: M(173, 'guard of noon', 38, { hp: 1.2, dmg: 1.05, def: 2, treasure: 'sunshard', odds: 0.3, ...undead }),
  noonbow: M(171, 'archer of noon', 37, { tint: ['#4a4a4a', '#ffd34d'], hp: 0.8, dmg: 0.75, ...archer, like: 'noonguard', ...undead }),
  noonpriest: M(174, 'priest of noon', 38, { hp: 0.95, dmg: 0.95, magic: 'fire', ranged: 7, ...undead }),
  unlit: M(83, 'unlit', 39, { hp: 1, dmg: 1.1, unseen: true, drains: true, speed: 3.6, ...undead }),
  unlitbow: M(83, 'unlit archer', 38, { hp: 0.8, dmg: 0.75, ...archer, like: 'unlit', ...undead }),
  creeper: M(196, 'pit crawler', 39, { size: 0.85, hp: 1.4, dmg: 1.05, nets: true, ...venom, speed: 3.2, treasure: 'blackglass', odds: 0.3 }),
  // Called up in the middle of a fight, like the king's spectres.
  patient: M(195, 'patient of Odrun', 36, { size: 0.85, hp: 0.7, dmg: 0.6, speed: 2.8, ...undead }),
  queenshade: M(182, 'mirage of the queen', 37, { tint: ['#7a7a7a', '#ffe9a0'], hp: 0.3, dmg: 0.45, magic: 'fire', ranged: 6, speed: 3.6, ...undead }),
  sunmote: M(43, 'scrap of noon', 38, { size: 0.8, hp: 0.6, dmg: 0.5, magic: 'fire', ranged: 6, fireproof: true, speed: 3.2 }),
  cryptguard: M(12, 'wight of the crypt', 32, { hp: 0.5, dmg: 0.75, magic: 'curse', special: 'hail', storm: 3, ranged: 6, like: 'wight', xp: 4e9, ...undead }),
  lucyspirit: M(45, 'spirit of the storm', 33, { hp: 0.6, dmg: 0.5, magic: 'lightning', ranged: 6, lightningproof: true }),
  // Shadows and young, there for a moment.
  shidoshade: M(187, 'shadow of Shidosha', 13, { hp: 0.35, dmg: 0.5, speed: 4, tint: ['#5a5a5a', '#5a6cff'] }),
  // Bones that get up for the Autocrat.
  bonemonk: M(10, 'skeleton monk', 18, { hp: 0.45, dmg: 0.45, speed: 4, interval: 1.2, bones: true, tint: ['#6a2f12', '#ffc27a'], xp: 75000, like: 'skeleton', ...undead }),
  kingsguard: M(197, 'guard of the Troll King', 28, { hp: 0.8, dmg: 0.8, opens: true, like: 'troll' }),
  // Vlad's. Reed's idea: see to them, or take the hits and finish him faster than they feed him.
  youngvampire: M(56, 'young vampire', 17, { size: 0.75, hp: 0.5, dmg: 0.4, speed: 4, interval: 1.6, feeds: 0.02, xp: 0, tint: ['#4a1420', '#ff8a7a'], ...undead }),
  koshbow: M(10, 'skeleton archer', 15, { hp: 0.45, dmg: 0.55, ...archer, bones: true, xp: 0, ...undead }),
  recruit: M(1054, 'troll recruit', 26, { hp: 0.4, dmg: 0.6, opens: true, like: 'troll' }),
  sandspawn: M(79, 'young sandling', 35, { size: 0.7, hp: 0.6, dmg: 0.7, charges: true, speed: 3.2, like: 'sandling' }),
  croclet: M(15, 'young crocodile', 34, { size: 0.9, floats: true, hp: 0.4, dmg: 0.45, swims: true, speed: 3.8, xp: 0, like: 'senncroc' }),
  spiderling: M(25, 'spiderling', 26, { hp: 0.35, dmg: 0.4, poison: true, speed: 4 }),
  flyingsword: M(200, 'flying sword', 28, { frail: true, blade: true, dmg: 2.7, interval: 2, speed: 5, xp: 0, ...undead }),
  vampirebat: M(1060, 'vampire bat', 30, { hp: 0.6, dmg: 1.8, speed: 4.6, interval: 1.3, xp: 0 }),
  carfelshade: M(207, 'shadow of Carfel', 27, { hp: 0.7, dmg: 1.7, speed: 4.2, xp: 125e6, tint: ['#5a5a5a', '#5a6cff'] }),
  // What stands about in a boss's fight and can't walk (see ways.js). A `rock` can't be hurt either.
  jarhands: M(12, 'jar of hands', 36, { still: 'jar', look: 'curse', hp: 0.4, xp: 0 }),
  jarlungs: M(12, 'jar of lungs', 36, { still: 'jar', look: 'curse', hp: 0.4, xp: 0 }),
  jareyes: M(12, 'jar of eyes', 36, { still: 'jar', look: 'curse', hp: 0.4, xp: 0 }),
  jarheart: M(12, 'jar with a heart in it', 36, { still: 'jar', look: 'curse', hp: 0.4, xp: 0 }),
  eggsac: M(25, 'egg sac', 27, { still: 'egg', look: 'net', hp: 0.35, xp: 0 }),
  lurkerarm: M(199, 'arm of the king lurker', 28, { still: 'arm', look: 'curse', hp: 0.4, xp: 0 }),
  boulder: M(54, 'boulder', 33, { still: 'boulder', rock: true }),
  iceblock: M(88, 'block of ice', 32, { still: 'ice', look: 'ice', rock: true }),
  lasertower: M(45, 'laser tower', 20, { still: 'tower', look: 'fire', rock: true }),
  spire: M(45, 'copper spire', 35, { still: 'spire', look: 'lightning', rock: true }),
  // Raised by the cursed king, so there is little to learn from it and nothing to take.
  throneshade: M(13, 'spectre of the throne', 21, { hp: 0.75, dmg: 0.6, magic: 'curse', ranged: 6, speed: 3.2, xp: 200000, like: 'spectre', ...venom, ...undead }),

  // `loot` is what a boss is best known for; the rest it leaves is made in
  // trophies.js. 'choice' is one of a list. What they drop follows the original's lists.
  trog: M(57, 'Trog Jr.', 7, { proper: true, boss: true, hp: 7.5, dmg: 1.4, xp: 5000, opens: true, loot: [
    { base: 'ytrill', qty: 1 },
    { base: 'ring', name: 'Trog Jr.’s ring', mods: { str: 1, dex: 1, hp: 8 } },
  ] }),
  // New, and Reed's idea: the father, with a barrel of his own (`barrel` in ways.js).
  trogsr: M(57, 'Trog Sr.', 12, { proper: true, boss: true, tied: true, size: 1.4, tint: ['#6a6a6a', '#d8d2c4'], hp: 16, dmg: 1.9, opens: true, own: 0.75, loot: [
    { base: 'greatbow', plus: 3, name: 'Trog Sr.’s barrel-stave bow', mods: { dex: 3, str: 1, hp: 12, crush: 8 } },
    { base: 'ring', name: 'Trog Sr.’s ring', mods: { str: 2, dex: 2, int: 2, wis: 2, hp: 14 } },
    { base: 'amulet', name: 'Trog Sr.’s barrel bung', mods: { con: 2, hp: 24, regen: 1 } },
    { base: 'steelshield', plus: 3, name: 'Trog Sr.’s barrel lid', mods: { con: 2, str: 1, hp: 12 } },
    { base: 'flail', plus: 3, name: 'Trog Sr.’s tap hammer', mods: { str: 2, crush: 6 } },
  ] }),
  smokey: M(24, 'Smokey', 9, { proper: true, boss: true, hp: 6.5, dmg: 1.2, speed: 3, loot: [{ base: 'trollvest', plus: 2, name: 'Smokey’s pelt', mods: { con: 1, hp: 8 } }] }),
  ydnac: M(39, 'Ydnac', 11, { proper: true, boss: true, hp: 6, dmg: 1, magic: 'curse', ranged: 7, opens: true, loot: [
    { base: 'ydnachammer', plus: 2, name: 'Ydnac’s hammer' },
    { base: 'magerobe', plus: 3, name: 'Ydnac’s star robe', mods: { mp: 20, magic: 2, hp: 10 } },
  ] }),
  // He is a weak fighter who knocks people down, and has a shield ring.
  ratking: M(208, 'Rat King', 9, { boss: true, hp: 4, dmg: 0.8,
    calls: { kind: 'rat', count: 3, at: [0.6, 0.3], guarded: 1, says: 'The Rat King squeals, and rats come out of the walls.' }, loot: [
    { base: 'ring', name: 'Rat King’s shield ring', mods: { ac: 3, hp: 10 } },
  ] }),
  // From the original: where she lies, and an ice storm for anyone she sees.
  // Her hoard is new.
  icedragon: M(88, 'ice dragon', 14, { boss: true, hp: 12, dmg: 1.75, magic: 'ice', iceproof: true, speed: 3.5, sight: 9, loot: [
    { base: 'amulet', name: 'Frozen dragon’s ankh', mods: { con: 3, hp: 30, regen: 2 } },
    { base: 'greatbow', plus: 3, name: 'Frozen dragon’s bow' },
    { base: 'dragonscale', plus: 2, name: 'Frozen dragon’s scales', mods: { con: 1, hp: 20 } },
  ] }),
  dragon: M(28, 'Daisy', 15, { proper: true, boss: true, hp: 9.5, dmg: 1.8, fireproof: true, swims: true, speed: 3.7, sight: 9, loot: [
    { base: 'agate', qty: 1 },
    { base: 'dragonscale', plus: 4, name: 'Daisy’s scales', mods: { con: 2, hp: 25 } },
    { base: 'silversword', plus: 4, name: 'Daisy’s tooth', mods: { str: 2 } },
    { base: 'daisyhammer', plus: 1, name: 'Daisy’s hammer' },
    { base: 'ring', name: 'Daisy’s ring of fire and ice', mods: { fire: 40, hp: 25 } },
  ] }),
};

const BRACERS = { choice: [['might', { str: 5, hp: 40 }], ['grace', { dex: 5, hp: 40 }], ['lore', { int: 5, wis: 5, mp: 40 }], ['stone', { con: 5, hp: 40, regen: 2 }]]
  .map(([of, gives]) => ({ base: 'dragonbracer', plus: 4, name: `Autocrat’s bracer of ${of}`, mods: { stun: 25, ...gives } })) };

// The lords of the other lands. From the original: where each lies, how it
// fights, what weapon it takes, and most of what it carries.
Object.assign(MONSTERS, {
  bridgetroll: M(21, 'bridge troll', 13, { boss: true, hp: 6, dmg: 1.15, loot: [{ base: 'greatsword', plus: 4, name: 'Bridge troll’s toll', mods: { str: 2 } }] }),
  sandserpent: M(58, 'sand serpent', 14, { boss: true, ...venom, toxin: { time: 6, share: 0.1, odds: 1 }, hp: 8, dmg: 1.25, needs: 'glow', stuns: 1.2, speed: 4, loot: [
    { base: 'ring', name: 'Sand serpent’s shield ring', mods: { ac: 4, hp: 15, poison: 25 } }, { base: 'silverdagger', plus: 3, name: 'Sand serpent’s silver fang', mods: { dex: 2, venom: 45 } },
    { base: 'crocboots', plus: 3, name: 'Sand serpent’s spined boots', mods: { barbs: 35, poison: 20, dex: 2, hp: 8 } },
    { base: 'crystalgloves', plus: 3, name: 'Sand serpent’s venom gloves', mods: { venom: 40, poison: 15, dex: 2, str: 2, hp: 12 } },
    { base: 'greatbow', plus: 3, name: 'Sand serpent’s backbone', mods: { venom: 40, dex: 3 } },
    { base: 'crossbow', plus: 5, name: 'Sand serpent’s spitter', mods: { venom: 55, dex: 3 } },
  ] }),
  shidosha: M(187, 'Shidosha', 15, { proper: true, boss: true, hp: 16, dmg: 1.4, opens: true, speed: 4.2, interval: 1.1,
    calls: { kind: 'shidoshade', count: 2, at: [0.5], guarded: 1, says: 'Shidosha’s shadow stands up, twice.' }, loot: [
    { base: 'buddha', qty: 1 }, { base: 'robe', plus: 5, name: 'Shidosha’s kimono', mods: { dex: 3, ac: 5, hp: 20 } },
  ] }),
  kosh: M(28, 'Kosh', 17, { proper: true, boss: true, hp: 10, dmg: 1.75, needs: 'glow', fireproof: true, swims: true, speed: 4, sight: 10,
    calls: { kind: 'koshbow', count: 2, at: Array.from({ length: 14 }, (_, n) => (93 - 7 * n) / 100), most: 6, ward: 80, guarded: 1, says: ['Two skeleton archers get up out of Kosh’s bones, and a shield closes round him.', 'Kosh’s shield closes again, and the bones stir.'] }, loot: [
    { base: 'featherboots', plus: 6, name: 'Kosh’s feather boots', mods: { hp: 12 } }, { base: 'ring', name: 'Kosh’s death ring', mods: { con: 3, hp: 40, death: 10 } }, { base: 'yashelm', plus: 3, name: 'Kosh’s night helm', mods: { con: 2, hp: 20 } },
    { base: 'drakescale', plus: 3, name: 'Kosh’s scales', mods: { con: 2, hp: 30, fire: 10, thorns: 14 } },
  ] }),
  lengdrake: M(87, 'Leng drake', 18, { boss: true, hp: 10, dmg: 1.7, needs: 'glow', magic: 'lightning', lightningproof: true, stuns: 1.5, sight: 9, loot: [
    { base: 'drakepotion', qty: 1 }, { base: 'drakescale', plus: 4, name: 'Leng drake’s scales', mods: { con: 3, hp: 35, fire: 10, thorns: 15 } }, { base: 'ring', name: 'Leng drake’s storm ring', mods: { str: 3, dex: 3, fire: 20, hp: 25 } },
  ] }),
  vlad: M(56, 'Vlad', 19, { proper: true, boss: true, hp: 7.5, dmg: 1.5, needs: 'silver', unseen: true, poison: true, magic: 'curse', ranged: 7, opens: true, speed: 3.6,
    calls: { kind: 'youngvampire', count: 3, at: [0.75, 0.5, 0.25], guarded: 1, says: ['Three young vampires come out of the dark. Every hit they land heals Vlad.', 'Three more come to feed him.'] }, loot: [
    { base: 'drakepotion', qty: 1 }, { base: 'amulet', name: 'Vlad’s torc', mods: { str: 3, dex: 3, int: 3, wis: 3, hp: 40, regen: 2 } },
  ] }),
  // The original's players told of him: the sorcerer over all others in the Guild,
  // who rules Leng and whose name nobody says. That he sits in its dungeons, how he
  // fights and what he leaves is new. He stuns, and his bracers are against that.
  autocrat: M(205, 'Autocrat', 21, { boss: true, size: 1.4, tint: ['#8a8a8a', '#c9a0ff'], hp: 12.5, dmg: 1.85, def: 1, magic: 'lightning', ranged: 8, stuns: 1.2, opens: true, speed: 3, sight: 9,
    calls: { kind: 'bonemonk', count: 4, at: [0.75, 0.4], guarded: 0.5, from: 6, turns: 0.6, says: 'The Autocrat lifts a hand, and four skeleton monks come in feet first. While they stand, half of every blow goes through him.' }, loot: [
      BRACERS, BRACERS,
      { base: 'ring', name: 'Signet of the Autocrat', mods: { str: 3, dex: 3, int: 3, wis: 3, hp: 40, stun: 10 } },
    ] }),
});

Object.assign(MONSTERS, {
  doomorc: M(89, 'DoomOrc', 16, { proper: true, boss: true, hp: 5, dmg: 1.15, ranged: 8, stuns: 1.2, opens: true, sight: 9, loot: [
    { base: 'doomcrossbow', plus: 3, name: 'DoomOrc’s crossbow', mods: { dex: 3 } },
  ] }),
  cecil: M(58, 'Cecil', 18, { proper: true, boss: true, hp: 7, dmg: 1.6, needs: 'glow', ...venom, toxin: { time: 6, share: 0.1, odds: 0.8 }, swims: true, stuns: 1.4, speed: 3.6, sight: 9, loot: [
    { base: 'ring', name: 'Cecil’s serpent ring', mods: { con: 3, dex: 3, str: 3, hp: 35, poison: 30 } },
    { base: 'yasboots', plus: 4, name: 'Cecil’s barbed boots', mods: { barbs: 40, poison: 20, dex: 3, str: 2, hp: 14 } },
    { base: 'yasgloves', plus: 4, name: 'Cecil’s venom gloves', mods: { venom: 45, poison: 15, dex: 3, str: 3, hp: 22 } },
    { base: 'yasbow', plus: 4, name: 'Cecil’s rib', mods: { venom: 45, dex: 4 } },
  ] }),
  pesclanor: M(175, 'Pesclanor', 18, { proper: true, boss: true, hp: 6.5, dmg: 0.95, ranged: 8, swims: true, magic: 'ice', speed: 3.4, loot: [
    { base: 'amulet', name: 'Pesclanor’s tear', mods: { int: 3, wis: 3, str: 3, dex: 3, mp: 40, hp: 35 } },
  ] }),
  driizalu: M(187, 'Driizalu', 18, { proper: true, boss: true, hp: 6.5, dmg: 0.95, ranged: 7, speed: 3.6, opens: true, loot: [
    { base: 'yasbow', plus: 4, name: 'Driizalu’s bow', mods: { dex: 4 } }, { base: 'featherboots', plus: 6, name: 'Driizalu’s feather boots', mods: { dex: 2, hp: 15 } },
  ] }),
  glamuzu: M(197, 'Glamuzu', 19, { proper: true, boss: true, hp: 8, dmg: 1.65, stuns: 1, opens: true, loot: [
    { base: 'ring', name: 'Glamuzu’s sheriff’s ring', mods: { str: 4, dex: 4, ac: 4, hp: 35 } },
  ] }),
  larry: M(53, 'Larry the iron lich', 20, { proper: true, boss: true, tied: true, hp: 17, dmg: 1.4, needs: 'glow', def: 1, speed: 3.6, grace: 1.2, ...undead, loot: [] }),
  harvey: M(53, 'Harvey the iron lich', 20, { proper: true, boss: true, tied: true, hp: 15, dmg: 1.05, needs: 'glow', def: 1, magic: 'curse', ranged: 6, grace: 1.2, like: 'larry', ...undead, loot: [] }),
  pitwyrm: M(55, 'great wyrm of the pit', 20, { hp: 5, dmg: 1.4, def: 1, needs: 'silver', sight: 8, treasure: 'wyrmhide', like: 'greatwyrm' }),
  wendy: M(88, 'Wendy', 22, { proper: true, boss: true, hp: 18, dmg: 1.5, grace: 1, needs: 'glow', magic: 'lightning', lightningproof: true, stuns: 1.2, speed: 4, sight: 9, loot: [
    { base: 'drakescale', plus: 5, name: 'Wendy’s whirlwind scales', mods: { con: 4, hp: 45, fire: 10, thorns: 18 } }, { base: 'drakepotion', qty: 1 }, { base: 'ring', name: 'Wendy’s whirlwind ring', mods: { dex: 4, str: 4, int: 4, wis: 4, hp: 40 } },
  ] }),
});

Object.assign(MONSTERS, {
  kingwolf: M(44, 'King Wolf', 20, { boss: true, hp: 8, dmg: 2.4, needs: 'silver', speed: 4.6, sight: 9,
    calls: { kind: 'snowwolf', count: 2, at: [0.75, 0.5, 0.25], guarded: 1, says: 'Two wolves come out of the snow at his call.' }, loot: [
    { base: 'dragonleggings', plus: 5, name: 'King Wolf’s running legs', mods: { stride: 8, str: 3, dex: 3, int: 3, wis: 3, hp: 20 } },
    { base: 'obsidianegg', qty: 1 }, { base: 'furboots', plus: 7, name: 'King Wolf’s fur boots', mods: { dex: 3, hp: 20 } },
  ] }),
  giant: M(54, 'giant', 21, { boss: true, rams: true, hp: 19, dmg: 1.5, stuns: 1, grace: 1, interval: 2, opens: true, sight: 9, own: 0.75, loot: [
    { base: 'goldenegg', qty: 1 }, { base: 'ytrill', qty: 1 }, { base: 'lawhammer', plus: 6, name: 'Giant’s hammer of the law', mods: { str: 5, crush: 10 } },
    { base: 'giantbow', plus: 6, name: 'Giant’s longbow', mods: { dex: 5, crush: 10 } }, { base: 'giantcrossbow', plus: 6, name: 'Giant’s arbalest', mods: { dex: 5, drill: 30 } },
  ] }),
  sparky: M(87, 'Sparky', 23, { proper: true, boss: true, hp: 17, dmg: 2.4, needs: 'glow', magic: 'lightning', lightningproof: true, iceproof: true, stuns: 1.6, speed: 3.4, sight: 9, loot: [
    { base: 'drakepotion', qty: 1 }, { base: 'drakescale', plus: 6, name: 'Sparky’s scales', mods: { con: 4, hp: 50, fire: 10, stun: 10, thorns: 19 } }, { base: 'dragongloves', plus: 6, name: 'Sparky’s claws', mods: { spark: 20, str: 4, dex: 4, int: 4, wis: 4, hp: 45 } },
  ] }),
  // Reed's idea. Poraph, father of giants, is the original's: he took the castle
  // from the demon who built it. That he never left it, and all else here, is new.
  cursedking: M(93, 'Poraph the cursed king', 24, { proper: true, boss: true, haunted: true, hp: 13, dmg: 2.2, def: 1, magic: 'fire', turns: ['fire', 'ice'], ranged: 8,
    calls: { kind: 'throneshade', count: 3, at: [0.8, 0.55, 0.3], guarded: 0.4, says: 'Spectres rise around the throne. While they stand, your blows hardly touch the king.' }, sight: 9, speed: 2.6, ...undead, loot: [
      { base: 'dragonbracer', plus: 6, name: 'Shackle of the cursed king', mods: { grit: 8, str: 3, dex: 3, int: 3, wis: 3, hp: 18 } },
      { base: 'dragonhelm', plus: 6, name: 'Crown of the cursed king', mods: { ghosts: 12, str: 3, int: 3, wis: 3, con: 3, hp: 60, fire: 30 } },
      { base: 'drakepotion', qty: 1 },
    ] }),
  yoric: M(47, 'Yoric the Yeti', 24, { proper: true, boss: true, hp: 18, dmg: 3.5, needs: 'glow', magic: 'ice', iceproof: true, speed: 3.6, sight: 9,
    calls: { kind: 'lairgoblin', count: 2, at: [0.7, 0.4], guarded: 1, says: 'Yoric kicks his larder open, and two goblins run out of it, at you.' }, loot: [
    { base: 'dragonleggings', plus: 6, name: 'Yoric’s snow trousers', mods: { chill: 25, str: 3, dex: 3, int: 3, wis: 3, hp: 28, fire: 10 } },
    { base: 'yetidagger' }, { base: 'drakepotion', qty: 1 }, { base: 'amulet', name: 'Yoric’s frozen heart', mods: { frost: 10, str: 4, con: 4, fire: 40, hp: 50 } },
  ] }),
  mama: M(88, 'Mama', 25, { proper: true, boss: true, tied: true, hp: 19, dmg: 3.4, needs: 'silver', magic: 'ice', iceproof: true, speed: 3.6, sight: 10, loot: [
    { base: 'drakepotion', qty: 2 }, { base: 'dragonscale', plus: 5, name: 'Mama’s hide', mods: { con: 4, hp: 60, ac: 8, thorns: 20 } }, { base: 'ring', name: 'Mama’s winter ring', mods: { winter: 7, str: 5, dex: 5, int: 5, wis: 5, fire: 40, hp: 45 } },
  ] }),
  // Reed's idea too. In the original he built the castle and was banished. That he
  // sits below the Caverns of Doom, and how he fights, is new.
  asmodeus: M(27, 'Asmodeus', 25, { proper: true, boss: true, size: 1.7, rams: true, shoves: true, hp: 15, dmg: 2.3, def: 1, magic: 'fire', fireproof: true, ranged: 9, opens: true, sight: 10, speed: 3, loot: [
    { base: 'dragonbracer', plus: 7, name: 'Shackle of Asmodeus', mods: { fury: 12, str: 3, dex: 3, int: 3, wis: 3, hp: 20 } },
    { base: 'dragongloves', plus: 7, name: 'Claws of Asmodeus', mods: { flame: 25, str: 4, dex: 4, int: 4, wis: 4, hp: 60 } },
    { base: 'drakepotion', qty: 2 },
  ] }),
});

// The lords of the UnderKingdom. From the original: where each lies, how it
// fights and what it carries. It took magic to hurt the Overlord at all. Here
// a glowing blade does too, or no fighter could finish.
const deepset = (kinds, plus) => ({ choice: kinds.map((k) => ({ base: k, plus })) });
Object.assign(MONSTERS, {
  rover: M(87, 'Rover', 27, { proper: true, boss: true, hp: 13, dmg: 3.5, needs: 'glow', magic: 'fire', fireproof: true, swims: true, speed: 5, sight: 9, loot: [
    { base: 'amulet', name: 'Rover’s jade collar', mods: { breath: 10, hp: 65, fire: 25, con: 5, dex: 5, str: 5 } }, { base: 'wyvernmail', plus: 6, name: 'Rover’s scales', mods: { fire: 50, con: 5, hp: 75, thorns: 24 } }, { base: 'koboldgloves', plus: 7, name: 'Rover’s claws', mods: { flame: 27, str: 5, dex: 5, int: 5, wis: 5, hp: 62 } }, { base: 'drakepotion', qty: 1 },
  ] }),
  trollking: M(194, 'Troll King', 29, { boss: true, size: 1.35, rams: true, shoves: true, hp: 15, dmg: 2.2, def: 1, needs: 'glow', stuns: 1, opens: true, speed: 3, sight: 9,
    calls: { kind: 'kingsguard', count: 2, at: [0.7, 0.35], guarded: 1, says: 'The Troll King bellows, and two of his guard come running.' }, loot: [
    { base: 'koboldleggings', plus: 6, name: 'Troll King’s mossy leggings', mods: { regrow: 1, str: 4, dex: 4, int: 4, wis: 4, con: 3, hp: 40 } },
    { base: 'hummingbirdamulet' }, { base: 'trollcleaver', plus: 5 },
  ] }),
  // New, not the original's. He keeps the courtyard, and the key to its stocks.
  drillsergeant: M(1050, 'drill sergeant', 28, { boss: true, size: 1.25, hp: 13, dmg: 3.8, shoves: true, opens: true, speed: 3.2, sight: 7,
    calls: { kind: 'recruit', count: 3, at: [0.75, 0.5, 0.25], guarded: 1, says: 'The drill sergeant shouts a name, and three recruits answer.' }, loot: [
    { base: 'koboldleggings', plus: 6, name: 'Drill sergeant’s marching trousers', mods: { steady: 60, str: 4, dex: 4, int: 4, wis: 4, con: 2, hp: 36 } },
    { base: 'stockskey', qty: 1 }, { base: 'ring', name: 'Drill sergeant’s whistle', mods: { drill: 50, con: 5, str: 6, dex: 6, hp: 55 } },
  ] }),
  shelob: M(196, 'Shelob', 28, { proper: true, boss: true, size: 1.3, nets: true, ...venom, toxin: { time: 6, share: 0.1, odds: 0.6 }, hp: 9, dmg: 1.9, speed: 4, sight: 9, loot: [
    { base: 'koboldbracer', plus: 6, name: 'Shelob’s webbing', mods: { web: 14, str: 4, dex: 4, int: 4, wis: 4, hp: 24 } },
    { base: 'koboldgloves', plus: 6, name: 'Shelob’s venom claws', mods: { venom: 50, poison: 20, dex: 5, str: 5, hp: 50 } },
    { base: 'koboldbow', plus: 6, name: 'Shelob’s silk-strung bow', mods: { venom: 50, dex: 6 } },
    { base: 'koboldboots', plus: 6, name: 'Shelob’s hairy boots', mods: { barbs: 45, poison: 25, dex: 4, str: 4, hp: 30 } },
  ] }),
  carfel: M(207, 'Carfel', 29, { proper: true, boss: true, unseen: true, hp: 12, dmg: 1.85, interval: 0.9, needs: 'glow', opens: true, speed: 4.2, sight: 9,
    calls: { kind: 'carfelshade', count: 2, at: [0.88, 0.76, 0.64, 0.52, 0.4, 0.28, 0.16], splits: true, guarded: 0.1, says: ['Carfel splits in three. Kill the copies, or your blows hardly touch him.', 'Carfel splits again.'] }, loot: [
    { base: 'carfeldagger', plus: 6 }, { base: 'carfeldagger', plus: 6 }, { base: 'ring', name: 'Carfel’s ring', mods: { twin: 5, str: 7, dex: 7, hp: 55 } }, { base: 'koboldbracer', plus: 6, name: 'Carfel’s bracer', mods: { twin: 12, dex: 5, str: 4, int: 4, wis: 4, hp: 26 } },
  ] }),
  swordmaster: M(200, 'Swordmaster', 30, { boss: true, size: 1.2, hp: 15, dmg: 1.85, def: 2, interval: 1.1, needs: 'glow', drains: true, speed: 3.8, opens: true, sight: 9, ...undead,
    calls: { kind: 'flyingsword', count: 3, first: 3, every: 6, most: 6, guarded: 1, says: ['The Swordmaster throws three swords in the air, and they stay there. One hit breaks them. Theirs is worse.', 'More swords leave the rack.'] }, loot: [
    { base: 'blackrapier', plus: 6, name: 'Swordmaster’s black rapier', mods: { swords: 14, str: 5, dex: 5, haste: 8 } },
  ] }),
  kinglurker: M(199, 'king lurker', 29, { boss: true, size: 1.4, hp: 11, dmg: 2.2, ...venom, swims: 'only', speed: 3.6, loot: [
    { base: 'drakepotion', qty: 1 }, { base: 'ring', name: 'King lurker’s blood ring', mods: { bleed: 8, con: 6, hp: 70, regen: 3 } },
  ] }),
  overlord: M(186, 'Overlord', 31, { boss: true, size: 1.4, hp: 22, dmg: 3, def: 1, needs: 'glow', drains: true, shoves: true, magic: 'ice', iceproof: true, ranged: 9, opens: true, sight: 10, speed: 2.8,
    calls: { kind: 'councilshade', count: 3, at: [0.8, 0.6, 0.4, 0.2], guarded: 0.2, says: ['The Overlord calls his council. While they stand, your blows hardly touch him.', 'The council gets up again.'] }, ...undead, loot: [
      { base: 'bowl', qty: 1 },
      // All his own (see items.js), a weapon twice as likely as any other part.
      ...[1, 2].map(() => deepset(['overblade', 'overmace', 'overdagger', 'overlordstaff', 'overbow'], 7)),
      deepset(['overplate', 'overrobe', 'overmail'], 7), deepset(['overcrown', 'overshield', 'overgloves'], 7), deepset(['overboots', 'overleggings', 'overbracer'], 7),
      { base: 'amulet', name: 'Eye of the Overlord', mods: { gaze: 9, str: 6, dex: 6, int: 6, wis: 6, con: 6, hp: 90, regen: 4, death: 25 } },
    ], own: 1 }),
});

// The lords of Rift Glacier. From the original: the Titan and his maul, the ice
// dragon, the drake, the apparition's hall with Thor's hammer or the helm at
// its end, and Lucy with her four spirits. Pazuzu had a shrine there. That he
// is at home in it is new, and so is the Riftborn gear, which only they leave (see trophies.js).
Object.assign(MONSTERS, {
  pazuzu: M(81, 'Pazuzu', 31, { proper: true, boss: true, size: 1.4, hp: 17, dmg: 2.4, magic: 'curse', turns: ['curse', 'fire'], ranged: 7, speed: 3.6, opens: true, sight: 9,
    calls: { kind: 'vampirebat', count: 3, first: 1.5, again: 1, guarded: 1, says: ['Three vampire bats drop from the ceiling. If all of them die, Pazuzu calls three more. Leave one alive.', 'The last bat is dead, so Pazuzu calls three more.'] }, loot: [
    { base: 'bornleggings', plus: 6, name: 'Pazuzu’s leggings of the west wind', mods: { stride: 14, fade: 3, str: 5, dex: 5, int: 5, wis: 5, hp: 15 } },
    { base: 'ring', name: 'Pazuzu’s ring of the west wind', mods: { gust: 6, dex: 7, str: 7, int: 7, wis: 7, hp: 65 } },
  ]}),
  riftdragon: M(88, 'ice dragon of the rift', 32, { boss: true, hp: 15.5, dmg: 2.9, needs: 'glow', magic: 'ice', iceproof: true, speed: 3.6, sight: 9, loot: [
    { base: 'bornscale', plus: 6, name: 'Ice dragon scales', mods: { con: 6, hp: 60, fire: 40, thorns: 32 } }, { base: 'borngloves', plus: 7, name: 'Ice dragon’s claws', mods: { frost: 30, str: 4, dex: 3, int: 6, wis: 6, hp: 70 } }, { base: 'drakepotion', qty: 1 },
  ]}),
  titan: M(54, 'Titan', 33, { boss: true, size: 1.8, rams: true, shoves: true, hp: 19, dmg: 2.8, needs: 'glow', stuns: 1.2, interval: 2.2, speed: 2.8, opens: true, sight: 9, loot: [
    { base: 'bornleggings', plus: 7, name: 'Titan’s earthshaking leggings', mods: { quake: 15, str: 5, dex: 5, int: 5, wis: 5, con: 1, hp: 22 } },
    { base: 'titanmaul', plus: 6 }, { base: 'titanheart', qty: 1 },
  ]}),
  riftdrake: M(87, 'rift drake', 33, { boss: true, hp: 13, dmg: 1.8, needs: 'glow', magic: 'lightning', lightningproof: true, stuns: 1.2, speed: 4, sight: 9, loot: [
    { base: 'moonsilver', qty: 1 }, { base: 'drakepotion', qty: 1 }, { base: 'amulet', name: 'Rift drake’s torc', mods: { orbs: 12, str: 7, dex: 7, int: 7, wis: 7, con: 5, hp: 95, stun: 10 } }, { base: 'bornscale', plus: 7, name: 'Rift drake’s scales', mods: { con: 7, hp: 70, fire: 40, stun: 12, thorns: 34 } }, { base: 'borngloves', plus: 7, name: 'Rift drake’s claws', mods: { spark: 32, str: 4, dex: 3, int: 7, wis: 7, hp: 75 } },
  ]}),
  apparition: M(61, 'apparition', 34, { boss: true, hp: 13, dmg: 1.45, needs: 'glow', drains: true, magic: 'curse', ranged: 7, speed: 3.2, ...undead,
    calls: { kind: 'cryptguard', count: 3, at: [0.9, 0.75, 0.6, 0.45, 0.3, 0.15], guarded: 0.5, says: ['Three wights step out of the walls. While they stand, half of every blow goes through the apparition.', 'More wights step out of the walls.'] }, loot: [
      { base: 'bornbracer', plus: 7, name: 'Apparition’s bracer of mist', mods: { fade: 7, str: 4, dex: 4, int: 4, wis: 4, hp: 28 } },
      { base: 'thorhammer', plus: 6, name: 'Apparition’s thunder hammer', mods: { str: 6, spark: 20 } }, { base: 'nighthelm', plus: 7, name: 'Apparition’s helm of night vision', mods: { con: 5, str: 5, dex: 5, int: 5, wis: 5, hp: 35 } },
      // For those who cast, and Reed's. The ring gives nothing that anyone else could use, so nobody else finds it.
      { base: 'ring', name: 'Apparition’s ring of cold light', mods: { int: 10, wis: 10, magic: 6, mp: 90 } },
      { base: 'bornrobe', plus: 7, name: 'Apparition’s shroud', mods: { fade: 6, death: 20, int: 6, wis: 6, hp: 60 } },
      { base: 'bornstaff', plus: 7, name: 'Apparition’s staff of whispers', mods: { ghosts: 9, int: 6, wis: 6 } },
    ]}),
  lucy: M(88, 'Lucy the cloud dragon', 35, { proper: true, boss: true, size: 1.7, tint: ['#9a9a9a', '#dfe8ff'], hp: 21, dmg: 2, def: 1, needs: 'glow', sniffs: true, shoves: true, magic: 'lightning', lightningproof: true, stuns: 0.8, speed: 3.6, sight: 11,
    calls: { kind: 'lucyspirit', count: 4, at: [0.8, 0.55, 0.3], guarded: 0.4, says: 'Four spirits come out of the cloud and close around Lucy. Get rid of them, or your blows hardly touch her.' }, loot: [
      { base: 'bornbracer', plus: 8, name: 'Lucy’s thunderhead bracer', mods: { thunder: 35, str: 5, dex: 5, int: 5, wis: 5, hp: 32 } },
      { base: 'bornscale', plus: 8, name: 'Lucy’s cloud scales', mods: { con: 8, hp: 85, fire: 45, stun: 12, thorns: 40 } }, { base: 'borngloves', plus: 8, name: 'Lucy’s claws', mods: { spark: 36, str: 5, dex: 4, int: 8, wis: 8, hp: 85 } }, { base: 'ring', name: 'Lucy’s ring of the open sky', mods: { cloud: 7, str: 9, dex: 9, int: 9, wis: 9, hp: 80 } }, { base: 'drakepotion', qty: 3 },
    ]}),
});

// The lords of the Ouradh Desert, all new.
Object.assign(MONSTERS, {
  patience: M(1004, 'Old Patience', 36, { size: 2.4, drawn: 2.4, floats: true, proper: true, boss: true, swims: true, shoves: true, hp: 15.5, dmg: 3.3, speed: 3.6, sight: 8, loot: [
    { base: 'riverheart', qty: 1 }, { base: 'patiencetooth', plus: 7 }, { base: 'drakepotion', qty: 1 }, { base: 'sunscale', plus: 8, name: 'Patience’s hide', mods: { con: 9, hp: 130, fire: 20, thorns: 42 } },
    // Reed's.
    { base: 'sunboots', plus: 8, name: 'Patience’s Ancient Croc boots', mods: { stride: 10, kick: 10, str: 7, dex: 7, int: 7, wis: 7, hp: 50 } },
    { base: 'sunbracer', plus: 8, name: 'Patience’s Ancient Croc bracers', mods: { wind: 10, str: 7, dex: 7, int: 7, wis: 7, hp: 40 } },
  ] }),
  thessk: M(55, 'Thessk', 36, { proper: true, boss: true, ...venom, toxin: { time: 6, share: 0.1, odds: 1 }, size: 1.8, hp: 14, dmg: 2.6, def: 1, needs: 'glow', speed: 3.2, sight: 9, loot: [
    { base: 'sunleggings', plus: 7, name: 'Thessk’s sandwalkers', mods: { stride: 17, steady: 50, str: 6, dex: 6, int: 6, wis: 6, con: 4, hp: 55 } },
    { base: 'thesskbow', plus: 7, mods: { venom: 50 } }, { base: 'sungloves', plus: 7, name: 'Thessk’s venom gloves', mods: { venom: 55, poison: 25, dex: 7, str: 7, hp: 85 } }, { base: 'ring', name: 'Thessk’s ring of still sand', mods: { sand: 8, str: 10, dex: 10, int: 10, wis: 10, hp: 85 } }, { base: 'drakepotion', qty: 1 },
  ] }),
  odrun: M(175, 'Master Odrun', 37, { size: 1.4, proper: true, boss: true, tied: true, hp: 14, dmg: 1.65, needs: 'glow', magic: 'curse', ranged: 7, opens: true, speed: 3, sight: 9, ...undead,
    calls: { kind: 'patient', count: 2, at: [0.7, 0.35], guarded: 1, says: 'Odrun rings a small bell, and two of his patients sit up.' }, loot: [
      { base: 'sunbracer', plus: 7, name: 'Odrun’s last bandage', mods: { mend: 25, str: 7, dex: 7, int: 7, wis: 7, hp: 36 } },
      { base: 'amulet', name: 'Odrun’s bell', mods: { toll: 11, con: 9, str: 8, dex: 8, int: 8, wis: 8, death: 30, hp: 115, regen: 4 } }, { base: 'drakepotion', qty: 1 },
    ] }),
  doorkeeper: M(173, 'Doorkeeper', 38, { tint: ['#5a5a5a', '#e8a83c'], boss: true, size: 1.8, rams: true, shoves: true, hp: 20, dmg: 3.2, def: 2, needs: 'glow', fireproof: true, interval: 2.2, stuns: 1.1, speed: 2.6, sight: 8, loot: [
    { base: 'sunbracer', plus: 8, name: 'Doorkeeper’s hinge', mods: { guard: 45, str: 7, dex: 7, int: 7, wis: 7, hp: 40 } },
    { base: 'doormaul', plus: 7 }, { base: 'sunshield', plus: 8, name: 'Doorkeeper’s own door', mods: { con: 7, hp: 95, fire: 25 } }, { base: 'drakepotion', qty: 1 },
  ] }),
  ismerai: M(182, 'Queen Ismerai', 39, { size: 1.5, proper: true, boss: true, hp: 16.5, dmg: 2.6, def: 1, needs: 'glow', magic: 'fire', fireproof: true, ranged: 8, opens: true, speed: 3.4, sight: 10, ...undead,
    calls: { kind: 'queenshade', count: 3, at: [0.85, 0.65, 0.45, 0.25], guarded: 1, says: 'The air shakes, and there are four queens. One hit tells the mirages from the real one.' }, loot: [
      { base: 'mirage', plus: 7, name: 'Ismerai’s mirage' }, { base: 'noonstaff', plus: 7, name: 'Ismerai’s staff of noon' }, { base: 'ring', name: 'Ismerai’s seal', mods: { mirage: 6, str: 11, dex: 11, int: 11, wis: 11, hp: 95, fire: 25 } }, { base: 'drakepotion', qty: 1 },
    ] }),
  hollowsun: M(171, 'Hollow Sun', 40, { tint: ['#1a1a1a', '#ff7a1e'], eclipse: true, boss: true, size: 1.9, hp: 21.5, dmg: 2.3, def: 1, needs: 'glow', sniffs: true, magic: 'fire', fireproof: true, ranged: 10, speed: 2.8, sight: 12, loot: [
      { base: 'sunleggings', plus: 9, name: 'Hollow Sun’s burning leggings', mods: { scorch: 45, str: 8, dex: 8, int: 8, wis: 8, con: 7, hp: 72, fire: 15 } },
      { base: 'nooncrown', plus: 8 }, { base: 'ring', name: 'Ring of the hollow sun', mods: { str: 12, dex: 12, int: 12, wis: 12, hp: 115, flame: 8 } }, { base: 'sunscale', plus: 9, name: 'Hollow Sun’s mantle', mods: { con: 12, hp: 170, fire: 50, thorns: 50 } }, { base: 'sungloves', plus: 8, name: 'Hollow Sun’s grasp', mods: { flame: 42, str: 9, dex: 9, int: 9, wis: 9, hp: 105 } }, { base: 'drakepotion', qty: 3 },
    ] }),
});

// ---- the Final Test ----

// 10,000, 11,000 and 12,000 health, and how fast two of them run, are Reed's.
// The first three who ever passed, and stayed to see who came next. New, like their
// names; that three guardians wake together, and how each fights, is Reed's idea.
Object.assign(MONSTERS, {
  hadrec: M(1070, 'Hadrec', 41, { proper: true, boss: true, trial: 'three', like: 'hadrec', size: 1.3, hp: 15.169, dmg: 2.25, def: 2, fireproof: true, firm: true, speed: 4.7, sight: 12, needs: 'glow', opens: true, loot: [
    { base: 'sunshield', plus: 9, name: 'Hadrec’s shield', mods: { guard: 45, con: 12, str: 9, hp: 150, fire: 20 } },
    { base: 'sunblade', plus: 9, name: 'Hadrec’s turning blade', mods: { twin: 14, crush: 16, str: 13, dex: 8 } },
    { base: 'sunhelm', plus: 9, name: 'Hadrec’s helm', mods: { con: 10, str: 10, dex: 10, int: 10, wis: 10, hp: 160, stun: 15 } },
  ] }),
  sunniva: M(1071, 'Sunniva', 41, { proper: true, boss: true, trial: 'three', like: 'hadrec', size: 1.25, hp: 12.641, dmg: 1.72, def: 1, lightningproof: true, ranged: 8, interval: 1.7, speed: 3.2, sight: 12, needs: 'glow', opens: true, loot: [
    { base: 'sunbracer', plus: 9, name: 'Sunniva’s throwing bracer', mods: { twin: 18, str: 9, dex: 9, int: 9, wis: 9, hp: 55 } },
    { base: 'ring', name: 'Sunniva’s shout', mods: { thunder: 30, str: 13, dex: 13, int: 13, wis: 13, hp: 125 } },
    { base: 'sunbow', plus: 9, name: 'Sunniva’s bow', mods: { spark: 45, twin: 12, dex: 14 } },
  ] }),
  orm: M(1072, 'Orm', 41, { proper: true, boss: true, trial: 'three', like: 'hadrec', size: 1.3, hp: 13.905, dmg: 2.4, def: 1, iceproof: true, firm: true, interval: 1.9, speed: 4.9, sight: 12, needs: 'glow', opens: true, loot: [
    { base: 'sunboots', plus: 9, name: 'Orm’s leaping boots', mods: { stride: 14, kick: 14, str: 9, dex: 9, int: 9, wis: 9, hp: 80 } },
    { base: 'sunleggings', plus: 9, name: 'Orm’s greaves', mods: { quake: 22, str: 9, dex: 9, int: 9, wis: 9, con: 8, hp: 90 } },
    { base: 'doormaul', plus: 9, name: 'Orm’s poleaxe', mods: { quake: 15, str: 14, con: 8 } },
  ] }),
});

// Lords from the other lands, back for one more fight, a whole roomful at a time. Reed's.
// Each has less health and hits less hard than alone, one great move of its own (see
// bosses.js), and none of the rules, helpers or venom it once had: [room, level, health, damage].
const LAST = {
  trog: ['trolls', 41, 7.82, 1.26], trogsr: ['trolls', 41, 8.57, 1.3], bridgetroll: ['trolls', 41, 8.57, 1.37], glamuzu: ['trolls', 41, 8.57, 1.37], drillsergeant: ['trolls', 41, 9.31, 1.26], trollking: ['trolls', 42, 13.97, 2.73],
  vlad: ['grave', 42, 3.4, 0.61], larry: ['grave', 42, 3.97, 0.7], harvey: ['grave', 42, 3.69, 0.57], cursedking: ['grave', 42, 6.31, 0.57], swordmaster: ['grave', 42, 6.08, 0.81], apparition: ['grave', 42, 3.12, 0.57],
  odrun: ['grave', 42, 3.12, 0.53], ismerai: ['grave', 42, 3.4, 0.57], asmodeus: ['grave', 42, 7.28, 0.81], pazuzu: ['grave', 42, 6.67, 0.61], overlord: ['grave', 43, 12.05, 2.63],
  dragon: ['wings', 43, 5.85, 0.6], icedragon: ['wings', 43, 5.85, 0.6], kosh: ['wings', 43, 5.85, 0.6], lengdrake: ['wings', 43, 5.85, 0.52], wendy: ['wings', 43, 6.2, 0.55], sparky: ['wings', 43, 6.2, 0.55],
  mama: ['wings', 43, 6.55, 0.6], rover: ['wings', 43, 6.2, 0.69], riftdragon: ['wings', 43, 6.55, 0.6], riftdrake: ['wings', 43, 6.2, 0.55], lucy: ['wings', 44, 14.11, 2.24],
};
const LEADS = { trolls: 'trollking', grave: 'overlord', wings: 'lucy' };
// So that dragons of the same picture can be told apart.
const HIDES = { kosh: ['#5a5a5a', '#a89a7a'], wendy: ['#8a8a8a', '#b98cff'], mama: ['#8a8a8a', '#ff9ac0'], riftdragon: ['#8a8a8a', '#5ce0ff'], sparky: ['#8a8a8a', '#ffe25a'], rover: ['#7a7a7a', '#ff7a3a'], riftdrake: ['#7a7a7a', '#6a8cff'], harvey: ['#7a7a7a', '#a08cff'] };
export const RISEN = Object.fromEntries(Object.entries(LAST).map(([was, [room]]) => [`last${was}`, { was, room }]));
for (const [was, [room, level, hp, dmg]] of Object.entries(LAST)) {
  const { calls, toxin, poison, slows, unseen, haunted, nets, rams, stuns, grace, own, needs, drains, ...old } = MONSTERS[was], lead = LEADS[room] === was;
  MONSTERS[`last${was}`] = { ...old, level, hp, dmg, trial: room, like: `last${LEADS[room]}`, needs: 'glow', opens: true, sight: 14, heavy: lead ? 1.4 : 3.2,
    speed: Math.min(3.6, old.speed * (room === 'trolls' ? 1.13 : 1)), size: lead ? (old.size ?? 1) * 1.1 : Math.min(1.25, old.size ?? 1.1), ...(HIDES[was] && { tint: HIDES[was] }), loot: [] };
}
MONSTERS.lasttrollking.loot = [
  { base: 'sunleggings', plus: 10, name: 'Troll King’s last leggings', mods: { regrow: 2, str: 10, dex: 10, int: 10, wis: 10, con: 9, hp: 100 } },
  { base: 'ring', name: 'Troll King’s signet', mods: { crush: 14, str: 14, dex: 14, int: 14, wis: 14, hp: 130 } },
];
MONSTERS.lastoverlord.loot = [
  { base: 'sunbracer', plus: 10, name: 'Overlord’s last bracer', mods: { fade: 9, str: 10, dex: 10, int: 10, wis: 10, hp: 60 } },
  { base: 'amulet', name: 'Overlord’s second eye', mods: { gaze: 14, str: 12, dex: 12, int: 12, wis: 12, con: 12, hp: 170, regen: 5, death: 30 } },
];
MONSTERS.lastlucy.loot = [
  { base: 'sunscale', plus: 10, name: 'Hide of eleven dragons', mods: { con: 15, hp: 210, fire: 50, thorns: 60, stun: 15 } },
  { base: 'sungloves', plus: 10, name: 'Claws of eleven dragons', mods: { flame: 45, spark: 40, str: 12, dex: 12, int: 12, wis: 12, hp: 140 } },
];

// How many squares from its lair a creature follows the hero, and how many it jumps. A boss
// goes back and heals once the hero is FAR from there, and follows as far as that, so that
// there is no edge to stand behind and shoot from. Those of the Final Test stay in their rooms.
export const FAR = 25;
export const tether = (kind) => (kind.boss && !kind.tied && !kind.trial ? { follows: FAR, jumps: FAR } : { follows: 13, jumps: 9 });

export const called = (kind) => (kind.proper ? kind.name : `the ${kind.name}`);
// What a bounty is on, as "6 skeletons" or "Daisy". `prey` on the bounty is for
// names that don't take an s. Null when nobody is to be killed.
const many = (name) => name.replace(/^(.*?)( of .*)?$/, '$1s$2');
export function quarry({ kind, count, prey }) {
  const m = MONSTERS[kind];
  return !m ? null : count > 1 ? `${count} ${prey ?? many(m.name)}` : called(m);
}
// Whether killing one of these counts towards a bounty on `quarry`.
export const countsAs = (id, quarry) => id === quarry || MONSTERS[id].like === quarry;

// The small fry roam in bands that share a cell, and so do all archers. Trolls
// and wyverns keep near each other, as the original's did. Everyone else, such
// as ghouls and spectres, goes alone. Reed's, from memory of the original.
const FODDER = new Set(['kobold', 'skeleton', 'goblin', 'orc', 'hobgoblin', 'boar', 'bee', 'wolf', 'rat', 'spider', 'piranha', 'hyena', 'chaosduck', 'berserker', 'ninja', 'yaswarrior', 'jackal', 'raider', 'bat']);
const PACKS = new Set(['troll', 'wyvern', 'rifttiger', 'riftgriffin']);
export function roams(id) {
  const { like = id, archer } = MONSTERS[id];
  return archer || FODDER.has(like) ? 'band' : PACKS.has(like) || PACKS.has(id) ? 'pack' : 'alone';
}

// Reed found Oakvael too easy: everyone there but its bosses hits 15% harder.
export const OAKVAEL = ['oakboar', 'oakbear', 'oakgriffin', 'orcsentry', 'orcarcher', 'cityspider', 'scorpion', 'viper', 'cityrat', 'cavernhob', 'cavernmage', 'cavernarcher',
  'caverntroll', 'cavernspectre', 'wildwyrm', 'seasnake', 'seasorcerer', 'seathaum', 'templetroll', 'templearcher', 'altarwight', 'altarwraith', 'altarspectre', 'altarghoul',
  'altarlich', 'banshee', 'stalker', 'pitbull', 'pitserpent', 'pitwyrm'];
for (const id of OAKVAEL) MONSTERS[id].dmg *= 1.15;

// And Axe Glacier: everyone there, bosses and those they call as well, has more
// health and hits harder. Reed asked for at least 12% of both. `tougher` tells
// hard.js, whose limits on a boss's blows would otherwise take it back.
export const TOUGHER = 1.15;
export const AXE = ['iceorc', 'icearcher', 'icegoblin', 'icewight', 'icewraith', 'icewyvern', 'snowwolf', 'giantaxe', 'gianthand', 'giantmage', 'icehob', 'ogre', 'rockworm',
  'icespectre', 'icelizard', 'lairgoblin', 'lairshaman', 'frostfang', 'peakwolf', 'darkpriest', 'stormhand', 'icegargoyle', 'doomdemon', 'doomknight', 'yaswarrior', 'yasarcher', 'yasmage', 'yasassassin', 'icepresence', 'giantbear',
  'throneshade', 'giant', 'kingwolf', 'sparky', 'cursedking', 'yoric', 'mama', 'asmodeus'];
for (const id of AXE) {
  const m = MONSTERS[id];
  Object.assign(m, { hp: m.hp * TOUGHER, dmg: m.dmg * TOUGHER, tougher: TOUGHER });
}

// Above level 25 a level takes twice as many foes and bounties. ESTIMATE.
export const pay = (level) => (level > 25 ? 0.5 : 1);

// ESTIMATE, all three. Experience doubles with each level, as the hero's needs
// do, and starts within the 20 to 250 the original paid on dungeon level 1.
export function base(level) {
  const n = level - 1.5;
  return {
    hp: 8 + 6 * n + 0.35 * n * n,
    dmg: 2 + 1.25 * n + 0.025 * n * n,
    xp: Math.round(60 * 2 ** (level - 3) * pay(level)),
  };
}

for (const [id, m] of Object.entries(MONSTERS)) if (m.boss) m.id = id;
