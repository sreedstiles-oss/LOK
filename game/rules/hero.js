// The hero's numbers: stats, gear, experience and skills.

import { CLASSES, SKILLS } from './classes.js';
import { BASES, info, make, mods } from './items.js';

export const BAG_SIZE = 24;
export const FIRST_LEVEL = 3; // where the original's characters began
export const MAX_LEVEL = 25;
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
    locker: [],
    skills: Object.fromEntries(Object.entries(c.start).map(([k, level]) => [k, { level, xp: 0 }])),
    gear: {}, bag: [make('balm', 3), make('recall', 1)], status: {}, cooldowns: {},
  };
  if (c.pool === 'mana') hero.bag.splice(1, 0, make('mana', 2));
  for (const base of c.gear) hero.gear[BASES[base].slot] = make(base);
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

// Recomputes everything that follows from level, stats and gear.
export function refresh(hero) {
  const c = classOf(hero);
  const total = { str: 0, dex: 0, con: 0, int: 0, wis: 0, hp: 0, mp: 0, ac: 0, magic: 0, regen: 0, fire: 0 };
  for (const item of Object.values(hero.gear)) {
    if (!item) continue;
    for (const [k, v] of Object.entries(mods(item))) total[k] += v;
    const b = info(item);
    if (b.ac) total.ac += b.ac + (item.plus ?? 0);
  }
  const s = {};
  for (const k of Object.keys(hero.stats)) s[k] = hero.stats[k] + total[k];
  hero.now = s;
  // The original's figures, for the constitution and casting stat of most heroes.
  const gained = hero.level - FIRST_LEVEL;
  hero.maxHp = Math.round(c.hp + (c.hpPer + (s.con - 13) * 0.35) * gained + (hero.boon ?? 0) + total.hp);
  hero.maxMp = c.pool === 'mana' ? Math.round(c.mp + (c.mpPer + (s[c.magicStat] - 16) * 0.2) * gained + total.mp) : 0;
  hero.maxSt = 100 + 2 * hero.level;
  hero.ac = Math.round(total.ac + Math.max(0, s.dex - 10) / 2);
  hero.magicPower = c.magicStat ? 2 + skillLevel(hero, 'magic') + Math.max(0, s[c.magicStat] - 12) / 3 + total.magic : 0;
  hero.regen = total.regen;
  hero.fireproof = Math.min(75, total.fire);
  hero.hp = Math.min(hero.hp ?? hero.maxHp, hero.maxHp);
  hero.mp = Math.min(hero.mp ?? hero.maxMp, hero.maxMp);
  hero.st = Math.min(hero.st ?? hero.maxSt, hero.maxSt);

  const item = hero.gear.weapon;
  const w = item && info(item);
  const fist = hero.gear.hands ? info(hero.gear.hands).fist ?? 0 : 0;
  hero.weapon = w
    ? { name: w.name, skill: w.skill, min: w.min, max: w.max, interval: w.interval, range: w.range ?? 1, plus: item.plus ?? 0, silver: w.silver, blunt: w.blunt }
    : { name: 'bare hands', skill: 'hand', min: 1 + fist / 2, max: 4 + fist, interval: 0.8, range: 1, plus: hero.gear.hands?.plus ?? 0, blunt: true };
  // Bare hands are the martial artist's craft; others only flail.
  hero.edge = !w && hero.cls !== 'martial' ? 0.6 : w && hero.cls === 'martial' ? 0.8 : c.edge;
}

export function weaponDamage(hero) {
  const { min, max, plus, interval, skill } = hero.weapon;
  const s = skill === 'bow' || skill === 'dagger' || skill === 'hand' ? Math.max(hero.now.str, hero.now.dex) : hero.now.str;
  const bonus = (1.15 * skillLevel(hero, skill) + Math.max(0, s - 11) * 0.5) * interval + plus * 1.5;
  return { min: (min + bonus) * hero.edge, max: (max + bonus) * hero.edge };
}
export const attackRating = (hero) => skillLevel(hero, hero.weapon.skill) + Math.max(0, hero.now.dex - 11) / 3 + hero.weapon.plus;

export function canWear(hero, item) {
  const b = info(item), c = classOf(hero);
  if (!b.slot) return false;
  if (b.weight === 'heavy' && !c.heavy) return false;
  if (b.slot === 'shield' && !c.shield) return false;
  return true;
}

export function addToBag(hero, item) {
  if (info(item).stack) {
    const same = hero.bag.find((i) => i.base === item.base);
    if (same) { same.qty += item.qty ?? 1; return true; }
  }
  if (hero.bag.length >= BAG_SIZE) return false;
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

// Returns why the item can't be worn, or null when it now is.
export function equip(hero, item) {
  if (!canWear(hero, item)) return `A ${classOf(hero).name.toLowerCase()} can’t use that.`;
  const b = info(item);
  const off = [b.slot];
  if (b.twoHanded) off.push('shield');
  if (b.slot === 'shield' && hero.gear.weapon && info(hero.gear.weapon).twoHanded) off.push('weapon');
  const removed = off.map((slot) => hero.gear[slot]).filter(Boolean);
  if (hero.bag.length - 1 + removed.length > BAG_SIZE) return 'Your bag is full.';
  hero.bag.splice(hero.bag.indexOf(item), 1, ...removed);
  for (const slot of off) delete hero.gear[slot];
  hero.gear[b.slot] = item;
  refresh(hero);
  return null;
}
export function unequip(hero, slot) {
  if (!hero.gear[slot]) return null;
  if (hero.bag.length >= BAG_SIZE) return 'Your bag is full.';
  hero.bag.push(hero.gear[slot]);
  delete hero.gear[slot];
  refresh(hero);
  return null;
}

// From the original: 1,600 at level 3, and twice as much for each level after.
// `hero.xp` counts from the start of the level, so a level takes what it began with.
export const xpFor = (level) => 1600 * 2 ** (level - FIRST_LEVEL);
export const totalXp = (hero) => xpFor(hero.level) + hero.xp;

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
