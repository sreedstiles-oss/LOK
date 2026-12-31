// What a lord leaves carries that lord's name, and is as good as the lord was
// hard. The idea is Reed's: a later lord's armour should never be a step back
// from an earlier one's. The few things a lord is best known for are in its list
// in monsters.js. Everything else is made here: the best make its level allows,
// with powers that follow one curve from level 7 to 40. ESTIMATE: every number.

import { classOf } from './hero.js';
import { BASES } from './items.js';
import { RISEN } from './monsters.js';

// The curve. What a piece of body armour gives at a level, of which the other
// slots have the shares in WEIGHT, and the + on anything.
const health = (level) => 0.07 * level * level;
const stat = (level) => level / 6;
export const plusOf = (level) => Math.max(1, Math.min(8, Math.floor(level / 5)));
const WEIGHT = { // [health, stats]
  weapon: [0, 1.2], shield: [0.6, 0.7], head: [0.9, 1], body: [1, 1], legs: [0.6, 0.7], wrist: [0.35, 0.7],
  hands: [0.9, 1], feet: [0.5, 0.7], ring: [0.7, 1.2], amulet: [1, 1.2],
};
// What each lord's things give besides health and the wearer's main stat, for each
// level. From FROM on, weapons, gloves, bracers, amulets and rings do something of
// their own as well (see `bear` in combat.js), and body armour, leggings and shields
// prick whoever hits the hero. The best bracers and leggings are in monsters.js: from
// act 4 on four lords of each act have one, with a power nobody else's has or has as much of.
const GIFTS = {
  brute: { con: 0.08, effect: { crush: 0.35 } }, swift: { dex: 0.12, effect: { haste: 0.25 } }, ice: { fire: 0.35, effect: { frost: 0.6 } }, fire: { fire: 0.35, effect: { flame: 0.6 } },
  storm: { stun: 0.2, effect: { spark: 0.6 } }, grave: { death: 0.3, effect: { leech: 0.12 } }, blood: { regen: 0.05, effect: { leech: 0.15 } },
  venom: { poison: 1.2, effect: { venom: 2.5 } },
};
const FROM = 13;
const EFFECT = { hands: 1, weapon: 0.7, amulet: 0.4, wrist: 0.25, ring: 0.2 }, THORNS = { body: 0.8, shield: 0.5, legs: 0.3 };

// Whose it is, what it gives, and what the lord's own parts are called. A part
// that is not listed has the plain name in PARTS.
const PARTS = {
  sword: 'sword', dagger: 'dagger', mace: 'mace', staff: 'staff', bow: 'bow', shield: 'shield', head: 'helm',
  plate: 'plate', scales: 'scales', robe: 'robe', legs: 'leggings', wrist: 'bracer', hands: 'gauntlets', feet: 'boots', ring: 'ring', amulet: 'amulet',
};
const beast = { dagger: 'fang', hands: 'claws', scales: 'hide', amulet: 'heart' };
const dragon = { ...beast, dagger: 'tooth', head: 'horns', shield: 'wing shield', scales: 'scales' };
export const LORDS = {
  trog: { of: 'Trog Jr.’s', gives: 'brute', parts: { mace: 'club', scales: 'hide', feet: 'big boots' } },
  trogsr: { of: 'Trog Sr.’s', gives: 'brute', parts: { mace: 'tankard', scales: 'old hide', feet: 'bigger boots', head: 'bucket', wrist: 'barrel hoop' } },
  smokey: { of: 'Smokey’s', gives: 'brute', parts: { ...beast, scales: 'pelt', head: 'hat', plate: 'winter coat' } },
  ydnac: { of: 'Ydnac’s', gives: 'grave', parts: { head: 'hood' } },
  ratking: { of: 'Rat King’s', gives: 'swift', parts: { dagger: 'gnawer', head: 'crown', scales: 'rat skins', legs: 'tails' } },
  icedragon: { of: 'Frozen dragon’s', gives: 'ice', parts: dragon },
  dragon: { of: 'Daisy’s', gives: 'fire', parts: dragon },
  bridgetroll: { of: 'Bridge troll’s', gives: 'brute', parts: { mace: 'gatepost', shield: 'plank', scales: 'hide' } },
  sandserpent: { of: 'Sand serpent’s', gives: 'venom', parts: { ...beast, scales: 'skin', wrist: 'coil', bow: 'spine', feet: 'scaled boots' } },
  shidosha: { of: 'Shidosha’s', gives: 'swift', parts: { feet: 'silent boots', head: 'mask', wrist: 'wrappings' } },
  kosh: { of: 'Kosh’s', gives: 'fire', parts: dragon },
  lengdrake: { of: 'Leng drake’s', gives: 'storm', parts: dragon },
  vlad: { of: 'Vlad’s', gives: 'blood', parts: { dagger: 'fang', plate: 'black plate', robe: 'cloak', feet: 'riding boots' } },
  autocrat: { of: 'Autocrat’s', gives: 'storm', parts: { staff: 'sceptre', head: 'circlet', robe: 'mantle' } },
  doomorc: { of: 'DoomOrc’s', gives: 'brute', parts: { sword: 'cleaver', hands: 'fists' } },
  cecil: { of: 'Cecil’s', gives: 'venom', parts: { ...beast, scales: 'shed skin', wrist: 'coil' } },
  pesclanor: { of: 'Pesclanor’s', gives: 'ice', parts: { staff: 'trident', scales: 'fish scales', head: 'coral crown', shield: 'shell' } },
  driizalu: { of: 'Driizalu’s', gives: 'swift', parts: { head: 'hood', feet: 'soft boots', hands: 'archer’s gloves' } },
  glamuzu: { of: 'Glamuzu’s', gives: 'brute', parts: { mace: 'gavel', head: 'hat', scales: 'hide' } },
  larry: { of: 'Larry’s', gives: 'grave', parts: { plate: 'iron ribs', hands: 'iron hands', head: 'iron skull', robe: 'shroud' } },
  harvey: { of: 'Harvey’s', gives: 'grave', parts: { plate: 'iron ribs', hands: 'iron hands', head: 'iron skull', robe: 'shroud' } },
  wendy: { of: 'Wendy’s', gives: 'storm', parts: dragon },
  kingwolf: { of: 'King Wolf’s', gives: 'swift', parts: { ...beast, scales: 'pelt', feet: 'paws', head: 'crown' } },
  giant: { of: 'Giant’s', gives: 'brute', parts: { shield: 'saucer', wrist: 'finger ring', mace: 'pestle' } },
  sparky: { of: 'Sparky’s', gives: 'storm', parts: dragon },
  cursedking: { of: 'Poraph’s', gives: 'grave', parts: { sword: 'cursed sword', staff: 'sceptre', plate: 'royal plate', robe: 'royal robe' } },
  yoric: { of: 'Yoric’s', gives: 'ice', parts: { ...beast, scales: 'fur', feet: 'snowshoes' } },
  mama: { of: 'Mama’s', gives: 'ice', parts: dragon },
  asmodeus: { of: 'Asmodeus’s', gives: 'fire', parts: { sword: 'brand', head: 'horns', plate: 'hellplate', feet: 'hooves' } },
  rover: { of: 'Rover’s', gives: 'fire', parts: { ...dragon, amulet: 'collar', feet: 'paws' } },
  trollking: { of: 'Troll King’s', gives: 'brute', parts: { head: 'crown', scales: 'hide', mace: 'sceptre' } },
  drillsergeant: { of: 'Drill sergeant’s', gives: 'brute', parts: { feet: 'marching boots', staff: 'pointer', head: 'helmet' } },
  shelob: { of: 'Shelob’s', gives: 'venom', parts: { dagger: 'fang', plate: 'carapace', scales: 'carapace', robe: 'silk', hands: 'claws', legs: 'legs', wrist: 'webbing' } },
  carfel: { of: 'Carfel’s', gives: 'swift', parts: { head: 'hood', scales: 'dark mail', feet: 'quiet boots' } },
  swordmaster: { of: 'Swordmaster’s', gives: 'swift', parts: { hands: 'grip', wrist: 'wristguard', feet: 'fencing boots' } },
  kinglurker: { of: 'King lurker’s', gives: 'blood', parts: { ...beast, scales: 'slick hide', shield: 'gill shield' } },
  // Riftborn is what all the lords of the rift wear. Each piece says whose it was.
  pazuzu: { of: 'Pazuzu’s', set: 'born', gives: 'swift' },
  riftdragon: { of: 'Ice dragon’s', set: 'born', gives: 'ice' },
  titan: { of: 'Titan’s', set: 'born', gives: 'brute' },
  riftdrake: { of: 'Rift drake’s', set: 'born', gives: 'storm' },
  apparition: { of: 'Apparition’s', set: 'born', gives: 'grave' },
  lucy: { of: 'Lucy’s', set: 'born', gives: 'storm' },
  patience: { of: 'Patience’s', gives: 'brute', parts: { ...beast, feet: 'mud boots', head: 'jaw' } },
  thessk: { of: 'Thessk’s', gives: 'venom', parts: { ...beast, scales: 'shed skin', wrist: 'coil', bow: 'spine' } },
  odrun: { of: 'Odrun’s', gives: 'grave', parts: { robe: 'surgeon’s robe', hands: 'steady gloves', dagger: 'scalpel', head: 'mask', wrist: 'bandage' } },
  doorkeeper: { of: 'Doorkeeper’s', gives: 'brute', parts: { plate: 'door plate', mace: 'door handle', wrist: 'hinge', head: 'lintel' } },
  ismerai: { of: 'Ismerai’s', gives: 'fire', parts: { robe: 'gown', head: 'diadem', feet: 'sandals', sword: 'royal sword' } },
  hollowsun: { of: 'Hollow Sun’s', gives: 'fire', parts: { head: 'corona', plate: 'burning plate', robe: 'burning robe', shield: 'disc', staff: 'last ray' } },
};
Object.assign(LORDS, {
  hadrec: { of: 'Hadrec’s', gives: 'brute', parts: { shield: 'round shield', plate: 'bronze plate' } },
  sunniva: { of: 'Sunniva’s', gives: 'storm', parts: { mace: 'hammer', scales: 'wolf coat', robe: 'winter robe' } },
  orm: { of: 'Orm’s', gives: 'ice', parts: { staff: 'pole', scales: 'bear coat' } },
});
// Those who are back in the Final Test leave what they always left, only better.
for (const [id, { was }] of Object.entries(RISEN)) LORDS[id] = { ...(LORDS[was] ?? { of: 'Overlord’s', gives: 'grave' }), set: undefined };
const RIFTBORN = 'Riftborn ';

export const partOf = (b) => (b.slot === 'weapon' ? b.skill : b.slot === 'body' ? (b.icon === 'robe' ? 'robe' : b.weight === 'heavy' ? 'plate' : 'scales') : b.slot);

// The thing of this type that lord `id` leaves for this hero. `level` is the lord's own, also on Hard.
export const trophy = (hero, id, level, base) => forged(hero, LORDS[id], level, base);
export function forged(hero, { of, gives, set, parts }, level, base) {
  const b = BASES[base], c = classOf(hero);
  const [forHealth, forStats] = WEIGHT[b.slot], main = Math.max(1, Math.round(stat(level) * forStats));
  const caster = c.main === 'int' || c.main === 'wis';
  const all = { [c.main]: main };
  const add = (k, v) => { if (Math.round(v) > 0) all[k] = (all[k] ?? 0) + Math.round(v); };
  add('hp', health(level) * forHealth);
  if (caster) add('mp', health(level) * forHealth * 0.6);
  if (b.slot === 'body' || b.slot === 'amulet') add('con', stat(level));
  const { effect, ...gift } = GIFTS[gives];
  for (const [k, each] of Object.entries(gift)) add(k, each * level * Math.max(0.5, forHealth));
  if (level >= FROM) {
    for (const [k, each] of Object.entries(effect)) add(k, each * level * (EFFECT[b.slot] ?? 0));
    add('thorns', level * (THORNS[b.slot] ?? 0));
  }
  // What the type gives by itself counts towards it.
  const more = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v - (b.mods?.[k] ?? 0)]).filter(([, v]) => v > 0));
  const jewel = !!b.needsMods, part = partOf(b);
  return { base, ...(!jewel && { plus: plusOf(level) }), name: `${of} ${set && !jewel ? RIFTBORN : ''}${(!set && parts?.[part]) || PARTS[part]}`, mods: more };
}

// What the golden jeweler's box may hold besides rings. A legendary one is as good as
// what a lord half way through the act leaves, and the others are made as if for a
// lower level, by these shares of it. Reed's idea, the shares are ESTIMATE.
export const BOX = { plain: 0.7, fine: 0.8, rare: 0.9, legend: 1 };
export const boxLevel = (grade, middle) => Math.max(1, Math.round(middle * BOX[grade]));
export function boxed(hero, rng, slot, grade, middle, land, fits) {
  const level = boxLevel(grade, middle), best = new Map();
  for (const [base, b] of Object.entries(BASES)) {
    if (b.slot !== slot || !fits({ base }) || !(b.needsMods || (!b.rare && b.level <= level && !(land && b.land && b.land !== land)))) continue;
    const k = partOf(b), other = best.get(k);
    if (!other || BASES[other].level <= b.level) best.set(k, base);
  }
  const from = (list) => list[Math.floor(rng() * list.length)];
  if (!best.size) return null;
  return { ...forged(hero, { of: 'Gilded', gives: from(Object.keys(GIFTS)) }, level, from([...best.values()])), grade };
}
// The health on a legendary ring, by the same curve.
export const ringHealth = (middle) => Math.round(health(middle) * WEIGHT.ring[0]);

// Which things of a type a lord of that level may leave: for each skill or cut the
// best make there is, of those found in its land.
export function makes(id, level, land, type) {
  const { set } = LORDS[id], jewel = type === 'ring' || type === 'amulet';
  const those = Object.entries(BASES).filter(([base, b]) => b.slot === type && (jewel ? b.needsMods
    : set ? base.startsWith(set) : !b.rare && b.level <= level && !(land && b.land && b.land !== land)));
  const best = new Map();
  for (const [base, b] of those) { const k = partOf(b), other = best.get(k); if (!other || BASES[other].level <= b.level) best.set(k, base); }
  return [...best.values()];
}
