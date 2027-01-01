// The hero's numbers: stats, gear, experience and skills.

import { CLASSES, SKILLS } from './classes.js';
import { BASES, DRAKE, EFFECTS, THANKS, auraOf, info, make, mods, placesFor, plusDamage, price } from './items.js';

export const BAG_SIZE = 24;
// Ore for the smiths' guild, Reed's: the first twenty earn one more row in the bag, and each one after that a point of health for good.
export const GUILD = { ore: 20, row: 8, health: 1 };
export const bagSize = (hero) => BAG_SIZE + ((hero.ore ?? 0) >= GUILD.ore ? GUILD.row : 0);
export const oreHealth = (hero) => Math.max(0, (hero.ore ?? 0) - GUILD.ore) * GUILD.health;
// Health that a favour gives for good. Gorfwylltra's is the original's, for a
// knight who comes through the reptile pit. ESTIMATE: Difrod's, and what the
// kobold king's potion gives. In the original that one gave mana only.
export const FAVOURS = { gorfwylltra: { hp: 16 }, difrod: { hp: 24 }, kookoo: { hp: 20, mp: 20 }, haru: { hp: 30, mp: 30 } };
export const FIRST_LEVEL = 3; // where the original's characters began
export const MAX_LEVEL = 40;
export const LOCKER_SIZE = 48;

export function rollStats(cls, rng = Math.random) {
  const die = () => 1 + Math.floor(rng() * 6);
  const stats = {};
  for (const k of ['str', 'dex', 'con', 'int', 'wis']) stats[k] = Math.min(18, 6 + die() + die());
  const { main } = CLASSES[cls];
  stats[main] = Math.max(stats[main], 14 + Math.floor(rng() * 5));
  return stats;
}

export function createHero({ name, cls, body = 0, stats }) {
  const c = CLASSES[cls];
  const hero = {
    name, cls, body, stats: { ...stats }, level: FIRST_LEVEL, xp: 0, gold: 40,
    boon: 0, // health given by Harriette
    drakes: 0, // drake potions drunk
    thanks: 0, // potions of thanks drunk
    ore: 0, // turned in to the smiths
    favours: [], // what the old masters of the other lands have done, once each
    locker: [],
    skills: Object.fromEntries(Object.entries(c.start).map(([k, level]) => [k, { level, xp: 0 }])),
    gear: {}, set: 1, spare: {}, // the weapon set in use, and what the other one holds
    bag: [make('recall', 1)], status: {}, cooldowns: {},
  };
  for (const base of c.gear) hero.gear[BASES[base].slot] = make(base);
  if (c.off) hero.gear.shield = make(c.off);
  if (c.spare) hero.spare.weapon = make(c.spare);
  refresh(hero);
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt });
  return hero;
}

export const classOf = (hero) => CLASSES[hero.cls];
export const skillLevel = (hero, skill) => hero.skills[skill]?.level ?? 0;
// What opens the hero's abilities, and how far along it is.
export function gateOf(hero) {
  const { gate } = classOf(hero);
  return gate ? { now: skillLevel(hero, gate), name: `${SKILLS[gate].toLowerCase()}` } : { now: hero.level, name: 'level' };
}

const favoured = (hero, what) => (hero.favours ?? []).reduce((n, id) => n + (FAVOURS[id]?.[what] ?? 0), 0);

// What boss gear does besides: see `bear` in combat.js. ESTIMATE: the most there can be of each.
const MOST = { flame: 60, spark: 60, frost: 60, crush: 40, leech: 15, haste: 30, venom: 70, barbs: 60,
  stride: 30, kick: 30, wind: 30, steady: 100, chill: 60, web: 40, quake: 40, grit: 35, fury: 50, twin: 40, thunder: 100, regrow: 3, mend: 60, fade: 25, guard: 90,
  noon: 30, sand: 30, toll: 30, mirage: 30, orbs: 30, winter: 30, gust: 30, cloud: 30, swords: 30, bleed: 30, gaze: 30, ghosts: 30, breath: 30, nova: 30 };

// The most a hero can resist of anything, whatever they wear: some of it always gets
// through. Reed's, who found 65 too easy at level 34.
export const CAP = 50;
// What a healer's care leaves behind: one of these for five minutes, `guards` being
// what it adds to. Different ones add up, with each other and with gear. Reed's.
export const BLESSING = { time: 300, share: 25 };
export const BLESSINGS = {
  blessfire: { name: 'fire and ice', guards: ['fireproof'] },
  blessdeath: { name: 'death and lightning', guards: ['deathproof', 'stormproof'] },
  blessstun: { name: 'stuns', guards: ['stunproof'] },
  blesspoison: { name: 'poison', guards: ['poisonproof'] },
};

const CRY = 5; // Reed's: a war cry gives one of everything for so many levels

// Recomputes everything that follows from level, stats and gear.
export function refresh(hero) {
  const c = classOf(hero);
  const total = { str: 0, dex: 0, con: 0, int: 0, wis: 0, hp: 0, mp: 0, ac: 0, magic: 0, regen: 0, fire: 0, death: 0, stun: 0, poison: 0, ...Object.fromEntries(EFFECTS.map((k) => [k, 0])) };
  for (const item of Object.values(hero.gear)) {
    if (!item) continue;
    for (const [k, v] of Object.entries(mods(item))) total[k] += v;
    const b = info(item);
    if (b.ac) total.ac += b.ac + (item.plus ?? 0);
  }
  const s = {};
  for (const k of Object.keys(hero.stats)) s[k] = hero.stats[k] + total[k];
  // A war cry. It goes for whoever is with the hero, too: see allies.js.
  const roused = hero.status?.cry > 0 ? Math.floor(hero.level / CRY) : 0;
  s.str += roused;
  s.dex += roused;
  hero.now = s;
  // The original's figures, for the constitution and casting stat of most heroes.
  const gained = hero.level - FIRST_LEVEL;
  hero.maxHp = Math.round(c.hp + (c.hpPer + (s.con - 13) * 0.35) * gained + (hero.boon ?? 0) + (hero.drakes ?? 0) * DRAKE.health + (hero.thanks ?? 0) * THANKS + oreHealth(hero) + favoured(hero, 'hp') + total.hp);
  hero.maxMp = c.pool === 'mana' ? Math.round(c.mp + (c.mpPer + (s[c.magicStat] - 16) * 0.2) * gained + favoured(hero, 'mp') + total.mp) : 0;
  hero.maxSt = 100 + 2 * hero.level;
  hero.ac = Math.round(total.ac + Math.max(0, s.dex - 10) / 2);
  hero.magicPower = c.magicStat ? 2 + skillLevel(hero, 'magic') + Math.max(0, s[c.magicStat] - 12) / 3 + total.magic : 0;
  hero.regen = total.regen;
  Object.assign(hero, { fireproof: total.fire, deathproof: total.death, stormproof: 0, stunproof: total.death + total.stun, poisonproof: total.poison });
  for (const [k, { guards }] of Object.entries(BLESSINGS)) if (hero.status?.[k] > 0) for (const g of guards) hero[g] += BLESSING.share;
  for (const g of ['fireproof', 'deathproof', 'stormproof', 'stunproof', 'poisonproof']) hero[g] = Math.min(CAP, hero[g]);
  for (const k of EFFECTS) hero[k] = Math.min(MOST[k] ?? Infinity, total[k]);
  hero.haste += roused;
  hero.fleet = roused; // how much faster they run, in hundredths
  hero.feather = !!c.feather || Object.values(hero.gear).some((item) => item && info(item).feather);
  hero.night = !!c.night || Object.values(hero.gear).some((item) => item && info(item).night);
  hero.hp = Math.min(hero.hp ?? hero.maxHp, hero.maxHp);
  hero.mp = Math.min(hero.mp ?? hero.maxMp, hero.maxMp);
  hero.st = Math.min(hero.st ?? hero.maxSt, hero.maxSt);

  // Bare hands are the martial artist's craft; others only flail.
  const martial = hero.cls === 'martial';
  const held = (item) => {
    const w = info(item);
    return { name: w.name, icon: w.icon, bounces: w.bounces, look: w.look, burns: w.burns, stuns: w.stuns, kind: w.skill, returns: !!w.offhand, skill: w.skill, min: w.min, max: w.max, interval: w.interval, range: w.range ?? 1, plus: item.plus ?? 0, silver: w.silver, glow: w.glow || item.plus >= 3, blunt: w.blunt, bane: w.bane, edge: martial ? 0.8 : c.edge };
  };
  const { weapon, shield, hands } = hero.gear;
  const fist = hands ? info(hands).fist ?? 0 : 0;
  hero.weapon = weapon ? held(weapon)
    : { name: 'bare hands', skill: 'hand', min: 1 + fist / 2, max: 4 + fist, interval: 0.8, range: 1, plus: hands?.plus ?? 0, blunt: true, ...bareHands(hero), edge: martial ? c.edge : 0.6 };
  // What the other hand holds, and throws if it comes back. It goes by whichever is better, its own
  // skill or that of the weapon in the main hand. ESTIMATE: four fifths of its damage.
  hero.off = shield && info(shield).slot === 'weapon' ? held(shield) : null;
  hero.thrown = hero.off?.range > 1 ? hero.off : null;
  if (hero.off) {
    hero.off.edge *= 0.8;
    if (skillLevel(hero, hero.weapon.skill) > skillLevel(hero, hero.off.skill)) hero.off.skill = hero.weapon.skill;
  }
}

// ESTIMATE: from this skill on, a martial artist's hands count as silver that
// glows. In the original, those of the fifth dan could stop a dragon's claws.
const MASTER = 13;
function bareHands(hero) {
  const { hands } = hero.gear, b = hands && info(hands);
  const master = hero.cls === 'martial' && skillLevel(hero, 'hand') >= MASTER;
  return { silver: master || !!b?.silver, glow: master || !!b?.glow || hands?.plus >= 3 || !!(hands && auraOf(hands)) };
}

export function weaponDamage(hero, weapon = hero.weapon) {
  const { min, max, plus, interval, skill, edge } = weapon;
  const s = skill === 'bow' || skill === 'dagger' || skill === 'hand' ? Math.max(hero.now.str, hero.now.dex) : hero.now.str;
  const bonus = (1.15 * skillLevel(hero, skill) + Math.max(0, s - 11) * 0.5) * interval + plusDamage(weapon, plus);
  return { min: (min + bonus) * edge, max: (max + bonus) * edge };
}
export const attackRating = (hero, weapon = hero.weapon) => skillLevel(hero, weapon.skill) + Math.max(0, hero.now.dex - 11) / 3 + weapon.plus;

export function canWear(hero, item) {
  const b = info(item), c = classOf(hero);
  if (!b.slot) return false;
  if (b.weight === 'heavy' && !c.heavy) return false;
  if (b.slot === 'shield' && !c.shield) return false;
  return true;
}

// Whether it can go in the other hand, where a shield would: to be thrown, or, for a thief's dagger, to parry with.
export const canHold = (hero, item) => {
  const b = info(item), c = classOf(hero);
  return (!!b.offhand && !!c.offhand) || (b.skill === 'dagger' && !!c.daggers);
};

// How a thief turns blows aside, by what the hands hold. ESTIMATE: the odds. A
// dagger in either hand strikes back, and so does a mace in the main hand. A
// hammer or an axe that returns only blocks, but stops arrows and bolts too.
// `answers` is how many of the blocks strike back. A martial artist's bare hands
// block too, more with skill, and one block in five strikes back: Reed's.
const HANDS = { odds: 0.2, skill: 0.0025, most: 0.3, answers: 0.2 };
// Nobody's hands turn aside more than half of all blows. Riposte is a move, and does. Reed's.
const GUARD_MOST = 0.5;
export function guardOf(hero) {
  const guard = handsOf(hero);
  return { ...guard, odds: Math.min(GUARD_MOST, guard.odds), far: Math.min(GUARD_MOST, guard.far) };
}
function handsOf(hero) {
  const { weapon, off } = hero, held = [weapon, off].filter(Boolean);
  if (classOf(hero).blocks && weapon.skill === 'hand') return { odds: Math.min(HANDS.most, HANDS.odds + HANDS.skill * skillLevel(hero, 'hand')), far: 0, counter: weapon, answers: HANDS.answers };
  if (!classOf(hero).parries) return { odds: 0, far: 0, counter: null };
  const returning = held.some((w) => w.returns && w.kind === 'mace'), daggers = held.filter((w) => w.kind === 'dagger');
  const counter = daggers[0] ?? (weapon.kind === 'mace' && !weapon.returns ? weapon : null);
  return { odds: daggers.length > 1 ? 0.45 : counter || returning ? 0.35 : weapon.kind === 'bow' ? 0 : 0.25, far: returning ? 0.35 : 0, counter, answers: 1 };
}

export function addToBag(hero, item) {
  if (info(item).stack) {
    const same = hero.bag.find((i) => i.base === item.base);
    if (same) { same.qty += item.qty ?? 1; return true; }
  }
  if (hero.bag.length >= bagSize(hero)) return false;
  hero.bag.push({ ...item });
  return true;
}
export function takeFromBag(hero, item, qty = 1) {
  const i = hero.bag.indexOf(item);
  if (i < 0) return false;
  if (info(item).stack && item.qty > qty) item.qty -= qty;
  else hero.bag.splice(i, 1);
  return true;
}

// Of the places an item can go, a free one, or else the one with the cheapest thing in it.
export function placeFor(hero, item) {
  const places = placesFor(item);
  return places.find((slot) => !hero.gear[slot]) ?? places.reduce((a, b) => (price(hero.gear[b]) < price(hero.gear[a]) ? b : a));
}

// Returns why the item can't be worn, or null when it now is.
export function equip(hero, item, slot = placeFor(hero, item)) {
  if (!placesFor(item).includes(slot) ? !canHold(hero, item) : !canWear(hero, item)) return `A ${classOf(hero).name.toLowerCase()} can’t use that.`;
  const b = info(item);
  const off = [slot];
  if (b.twoHanded) off.push('shield');
  if (slot === 'shield' && hero.gear.weapon && info(hero.gear.weapon).twoHanded) off.push('weapon');
  const removed = off.map((slot) => hero.gear[slot]).filter(Boolean);
  if (hero.bag.length - 1 + removed.length > bagSize(hero)) return 'Your bag is full.';
  hero.bag.splice(hero.bag.indexOf(item), 1, ...removed);
  for (const slot of off) delete hero.gear[slot];
  hero.gear[slot] = item;
  refresh(hero);
  return null;
}
export function unequip(hero, slot) {
  if (!hero.gear[slot]) return null;
  if (hero.bag.length >= bagSize(hero)) return 'Your bag is full.';
  hero.bag.push(hero.gear[slot]);
  delete hero.gear[slot];
  refresh(hero);
  return null;
}

// ---- the two weapon sets ----

// A set is what the two hands hold. The one in use is in `gear`, the other in
// `spare`, where it gives nothing and takes no room in the bag.
function exchange(hero) {
  for (const slot of ['weapon', 'shield']) {
    const [mine, other] = [hero.gear[slot], hero.spare[slot]];
    delete hero.gear[slot];
    delete hero.spare[slot];
    if (other) hero.gear[slot] = other;
    if (mine) hero.spare[slot] = mine;
  }
  hero.set = 3 - hero.set;
}
export const setOf = (hero, set) => (set === hero.set ? hero.gear : hero.spare);

// A shield, or whatever else the offhand holds, stays there when the other set
// has nothing of its own for a hand that would be free. Not a martial artist's:
// an empty hand is a choice there, so each set holds only what was put in it.
export const keepsOffhand = ({ cls, gear, spare }) => cls !== 'martial' && !!gear.shield && !spare.shield && !(spare.weapon && info(spare.weapon).twoHanded);
export function swapSets(hero) {
  const kept = keepsOffhand(hero) && hero.gear.shield;
  exchange(hero);
  if (kept) {
    delete hero.spare.shield;
    hero.gear.shield = kept;
  }
  refresh(hero);
}

// Changes a set by the same rules, whether or not it is the one in use.
function within(hero, set, work) {
  if (set === hero.set) return work();
  const { hp, mp, st } = hero;
  exchange(hero);
  const problem = work();
  exchange(hero);
  Object.assign(hero, { hp, mp, st });
  refresh(hero);
  return problem;
}
export const equipIn = (hero, set, item, slot) => within(hero, set, () => equip(hero, item, slot));
export const unequipIn = (hero, set, slot) => within(hero, set, () => unequip(hero, slot));

// From the original: 1,600 at level 3, and twice as much for each level after.
// `hero.xp` counts from the start of the level, so a level takes what it began with.
// Reed, 2026-12-29: from level 10 on each takes a tenth more. And on 2027-01-01:
// reach Leng at about 13 and Oakvael at 18, not 14 and 20. So each level from 10 to 18
// takes 19% more again than the one before it would, and those after stay that far up.
// What a kill can give at most still goes by the plain doubling, or this would undo itself.
const STEEP = { from: 10, by: 1.1, grow: 1.19, until: 18 };
export const doubled = (level) => 1600 * 2 ** (level - FIRST_LEVEL);
const needs = (level, ladder) => {
  if (level < STEEP.from || ladder < 2) return doubled(level);
  const grown = ladder < 3 ? 1 : STEEP.grow ** (Math.min(level, STEEP.until) - STEEP.from + 1);
  return Math.round(doubled(level) * STEEP.by * grown);
};
// Which table of levels a save was made with. 1 is the plain doubling, 2 had the tenth.
// 4 is the same as 3, and came when one more hero was counted again.
export const LADDER = 4;
export const xpFor = (level) => needs(level, LADDER);

// Experience as the message log writes it: 950, 12.3k, 2.0M. Billions and trillions come past level 25.
export function shortXp(n) {
  let unit = '';
  for (const next of ['k', 'M', 'B', 'T']) {
    // 999,950 would round up to 1000.0k.
    if (n < (unit ? 999.95 : 1000)) break;
    n /= 1000;
    unit = next;
  }
  return unit ? n.toFixed(1) + unit : String(n);
}

export function totalXp({ level, xp }) {
  let total = doubled(FIRST_LEVEL) + xp;
  for (let l = FIRST_LEVEL; l < level; l++) total += xpFor(l);
  return total;
}

// Gives a hero the level that this much experience, counted from the first level, comes to.
function recount(hero, left, ladder) {
  const { level } = hero, main = classOf(hero).main;
  let now = FIRST_LEVEL;
  while (now < MAX_LEVEL && left >= needs(now, ladder)) left -= needs(now++, ladder);
  hero.stats[main] += Math.floor(now / 3) - Math.floor(level / 3);
  Object.assign(hero, { level: now, xp: left });
}
const earnedOn = ({ level, xp }, ladder) => {
  for (let l = FIRST_LEVEL; l < level; l++) xp += needs(l, ladder);
  return xp;
};

// Heroes from an older table. They keep their level and how far they were through it,
// but for two whom Reed asked to have counted again from all their experience.
// Ma, in 2026, on table 2. Huntz, on 2027-01-01, on table 3: `was` is how they stood when
// that came, and the xp it turned into, so that whatever they earned on it since counts as well.
const MA = 'my5afu94izbdljdu', HUNTZ = 'mybyhl3fmxpd16u9';
const was = { level: 20, xp: 48676765, became: 232940155 };
export function steepen(hero, from) {
  if (hero.level < STEEP.from) return;
  if (hero.id === HUNTZ && from < 4) {
    const earned = from < 3 ? earnedOn(hero, from)
      : earnedOn(was, 2) + Math.max(0, earnedOn(hero, 3) - earnedOn({ ...was, xp: was.became }, 3));
    return recount(hero, earned, LADDER);
  }
  if (hero.id === MA && from < 2) {
    recount(hero, earnedOn(hero, 1), 2);
    from = 2;
  }
  hero.xp = Math.round(hero.xp * (xpFor(hero.level) / needs(hero.level, from)));
}

// Returns how many levels were gained.
export function gainXp(hero, amount) {
  let gained = 0;
  hero.xp += Math.round(amount);
  while (hero.level < MAX_LEVEL && hero.xp >= xpFor(hero.level)) {
    hero.xp -= xpFor(hero.level);
    hero.level++;
    gained++;
    if (hero.level % 3 === 0) hero.stats[classOf(hero).main]++;
  }
  if (gained) {
    refresh(hero);
    Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt });
  }
  return gained;
}

// ESTIMATE: how much practice a skill takes.
export const skillNeeds = (level) => 24 + 8 * level;
export const skillCap = (hero) => hero.level + 3;

// Practice against something far below you teaches little. Returns true on a gain.
export function practise(hero, skill, amount, foeLevel) {
  const s = (hero.skills[skill] ??= { level: 0, xp: 0 });
  if (s.level >= skillCap(hero)) return false;
  s.xp += foeLevel >= s.level - 3 ? amount : amount / 5;
  if (s.xp < skillNeeds(s.level)) return false;
  s.xp = 0;
  s.level++;
  refresh(hero);
  return true;
}
export const lessonPrice = (hero, skill) => Math.round(20 * (skillLevel(hero, skill) + 1) ** 1.8);
