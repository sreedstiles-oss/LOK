// What the dead leave behind, and the potion that makes a thing one better.
//
// Reed's idea, all of it new: a boss leaves one find, whatever its list in
// monsters.js holds, and no two finds running are of the same type. What a
// trade still needs comes on top, or that trade could never be finished.
// ESTIMATE: every chance and limit here.

import { classOf, canHold, canWear, refresh, skillLevel, takeFromBag } from './hero.js';
import { dire } from './hard.js';
import { BASES, DRAKE, info, make, mods, placesFor, randomGear } from './items.js';
import { NPCS } from './places.js';
import { LORDS, makes, partOf, trophy } from './trophies.js';

export const OWN = 0.5; // how often a boss's find is from its own list, not made in trophies.js, unless its entry has another `own`
// A hundred lesser creatures fall for each boss, so even a small chance of theirs
// adds up to more potions than the bosses leave. `below`: creatures further than
// this below the hero never have one. `plenty`: with this many unused, only bosses do.
export const TEMPER = { boss: 0.7, other: 0.003, below: 8, plenty: 5, most: 5, dire: 10, hard: { boss: 1, other: 0.006 } };

const between = (rng, min, max) => min + rng() * (max - min);
export const mostFor = (item) => (item.dire ? TEMPER.dire : TEMPER.most);
const DIRE = 0.2; // how much of the gear that lesser creatures leave on Hard is dire
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

const things = (hero) => [...hero.bag, ...(hero.locker ?? []), ...Object.values(hero.gear), ...Object.values(hero.spare ?? {})].filter(Boolean);
const owned = (hero, base) => things(hero).filter((i) => i.base === base && !i.dire).reduce((n, i) => n + (i.qty ?? 1), 0);

// The trades that take things from bosses, those of Kesmai included.
const TRADES = [
  { needs: ['ytrill'], gives: { base: 'blacksword' } },
  { needs: ['agate'], over: (hero) => !!hero.boon },
  ...NPCS.filter((n) => n.trade?.needs).map((n) => ({ needs: n.trade.needs, gives: n.trade.gives, over: (hero) => !!n.trade.once && !!hero.favours?.includes(n.id) })),
];
// Whether some trade still waits for this, and the hero has none to give.
export const wanted = (hero, base) => !owned(hero, base)
  && TRADES.some((t) => t.needs.includes(base) && !t.over?.(hero) && !(t.gives && things(hero).some((i) => (i.base === t.gives.base && i.name === t.gives.name) || info(i).from === t.gives.base)));
const TRADED = new Set(TRADES.flatMap((t) => t.needs));

// Whether the hero has a use for it. With a single find, one for another
// profession would be none at all.
export function suits(hero, item) {
  const b = info(item), c = classOf(hero);
  if (item.base === 'drakepotion') return (hero.drakes ?? 0) + owned(hero, 'drakepotion') < DRAKE.most;
  if (!b.slot) return true;
  if (canHold(hero, item)) return true;
  if (b.needsMods || b.power) return !!c.magicStat || Object.keys(mods(item)).some((k) => !['int', 'wis', 'mp', 'magic'].includes(k));
  if (!canWear(hero, item) || (b.icon === 'robe' && !c.magicStat)) return false;
  // An owl's bracer is no find for someone who casts nothing.
  if (b.slot === 'wrist' && !c.magicStat && item.mods?.int && !item.mods.str) return false;
  if (b.slot !== 'weapon') return true;
  const best = Math.max(...Object.keys(hero.skills).filter((s) => s !== 'magic').map((s) => skillLevel(hero, s)));
  return hero.cls !== 'martial' && !!hero.skills[b.skill] && skillLevel(hero, b.skill) >= best / 2;
}
// A second crown is of no use. A second ring is.
const spare = (hero, item, hard) => (item.name || info(item).rare) && things(hero).filter((i) => i.base === item.base && i.name === item.name && !!i.dire === !!hard).length >= (info(item).offhand || canHold(hero, item) ? 2 : placesFor(item).length);

const typeOf = (item) => info(item).slot ?? (info(item).use ? 'potion' : 'treasure');
const TYPES = ['weapon', 'shield', 'head', 'body', 'legs', 'wrist', 'hands', 'feet', 'amulet', 'ring'];

// Of the body armour that a boss may leave, the cut that the profession is best in.
const cutFor = ({ heavy, main }) => (heavy ? 'plate' : main === 'int' || main === 'wis' ? 'robe' : 'scales');
function tailored(hero, choice) {
  const cut = cutFor(classOf(hero));
  if (!choice.some((i) => info(i).slot === 'body' && info(i).icon === cut)) return choice;
  return choice.filter((i) => info(i).slot !== 'body' || info(i).icon === cut);
}

function ownFind(hero, rng, list, hard, always) {
  const good = (item) => suits(hero, item) && !spare(hero, item, hard);
  const those = (fits) => list.map((l) => tailored(hero, l.choice ?? [l]).filter(fits)).filter((l) => l.length);
  let options = those((item) => good(item) && typeOf(item) !== hero.lastFind);
  if (!options.length && always) options = those(good); // rather the last part of a set than anything else
  return options.length ? structuredClone(pick(rng, pick(rng, options))) : null;
}
const cutOf = (base) => partOf(BASES[base]);
// Any type of gear, made after the boss that leaves it.
function trophyFind(hero, rng, kind, land) {
  if (!LORDS[kind.id]) return null;
  const level = kind.was ?? kind.level;
  for (const type of TYPES.filter((t) => t !== hero.lastFind).map((t) => [rng(), t]).sort(([a], [b]) => a - b).map(([, t]) => t)) {
    // Who is known for their scales, claws, bracer or leggings leaves those, not a second kind.
    const known = ['body', 'hands', 'legs', 'wrist'].includes(type) ? kind.loot.filter((l) => BASES[l.base]?.slot === type).map((l) => cutOf(l.base)) : [];
    const fits = tailored(hero, makes(kind.id, level, land, type).filter((base) => !known.includes(cutOf(base))).map((base) => trophy(hero, kind.id, level, base)).filter((i) => suits(hero, i)));
    const fresh = fits.filter((i) => !spare(hero, i, kind.hard));
    if (fresh.length) return pick(rng, fresh);
  }
  return null; // the hero has all there is
}
function anyFind(hero, rng, level, luck = 2, land) {
  // Each type is as likely as the next, however many things there are of it.
  for (const type of TYPES.filter((t) => t !== hero.lastFind).map((t) => [rng(), t]).sort(([a], [b]) => a - b).map(([, t]) => t)) {
    const only = (b) => b.slot === type && (b.needsMods || b.level >= level - 8);
    for (let n = 0; n < 12; n++) {
      const item = randomGear(rng, level, { luck, only, land });
      if (item && suits(hero, item)) return item;
    }
  }
  return null;
}

// What `kind` leaves in `land`, as entries for game.loot. On Hard the sets of the
// lands no longer keep apart: there everything is dire.
export function spoils({ hero, rng }, kind, where) {
  const land = kind.hard ? undefined : where;
  const { level } = kind, out = [], odds = kind.hard ? TEMPER.hard : TEMPER;
  const item = (i) => out.push({ item: i });
  if (kind.boss) {
    out.push({ gold: Math.round(level * 25 * between(rng, 0.8, 1.2)) });
    const list = kind.loot.filter((l) => {
      if (!TRADED.has(l.base)) return true;
      if (wanted(hero, l.base)) { item(structuredClone(l)); return false; }
      return !!info(l).slot; // gear that no trade waits for is a find like any other
    });
    const own = rng() < (kind.own ?? OWN) ? ownFind(hero, rng, list, kind.hard, kind.own === 1) : null;
    const find = own ?? trophyFind(hero, rng, kind, where) ?? anyFind(hero, rng, level + 2, kind.hard ? 3 : 2, land);
    if (find) { hero.lastFind = typeOf(find); item(kind.hard ? dire(find, level + 1, rng, own || find.name ? kind.was : level) : find); }
    if (rng() < odds.boss) item(make('temper'));
  } else {
    if (rng() < 0.65) out.push({ gold: Math.max(1, Math.round(level * between(rng, 1.5, 5))) });
    if (rng() < 0.13) { const found = randomGear(rng, level, { land }); item(kind.hard && rng() < DIRE ? dire(found, level, rng) : found); }
    if (rng() < 0.03) item(make('recall'));
    if (level >= 7 && rng() < 0.03) item(make('ore'));
    if (kind.poison && rng() < 0.2) item(make('antidote'));
    if (kind.treasure && rng() < (kind.odds ?? 0.1)) item(make(kind.treasure));
    if (level >= hero.level - TEMPER.below && owned(hero, 'temper') < TEMPER.plenty && rng() < odds.other) item(make('temper'));
  }
  return out;
}

// ---- the tempering potion ----

// What one potion adds to a ring or an amulet, by what it gives. Anything else is 1.
const STEP = { hp: 6, mp: 6, fire: 5, death: 5, poison: 5, venom: 5, barbs: 5, flame: 5, spark: 5, frost: 5, crush: 3, leech: 1, haste: 2, thorns: 5, drill: 8, shards: 8, lamp: 20, breath: 2, bleed: 2, orbs: 2, winter: 2, cloud: 2, sand: 2, toll: 2, twin: 2, laststand: 10 };
const JEWELS = ['ring', 'amulet'];

// What a potion could raise in this thing: [power, amount]. Weapons and armour
// have the one +, which has no name.
export function raises(item) {
  const b = info(item);
  if (!b.slot || (item.tempered ?? 0) >= mostFor(item)) return [];
  if (!JEWELS.includes(b.slot)) return [[null, 1]];
  return Object.keys(mods(item)).map((k) => [k, STEP[k] ?? 1]);
}
// Whether it is with the hero, worn, in the other weapon set or in the bag.
const carries = (hero, item) => [...hero.bag, ...Object.values(hero.gear), ...Object.values(hero.spare)].includes(item);

// Uses one potion up. Returns why it can't be done, or null.
export function temper(game, item, power = null) {
  const { hero } = game;
  const potion = hero.bag.find((i) => i.base === 'temper');
  if (!potion) return 'You have no tempering potion.';
  if (!carries(hero, item)) return 'You don’t have that with you.';
  if (info(item).slot && (item.tempered ?? 0) >= mostFor(item)) return `It has taken ${mostFor(item)} potions, and takes no more.`;
  const raise = raises(item).find(([k]) => k === power);
  if (!raise) return 'The potion does nothing for that.';
  takeFromBag(hero, potion);
  if (power) item.mods = { ...item.mods, [power]: (item.mods?.[power] ?? 0) + raise[1] };
  // Rings of one power show their strength in their name already.
  if (!info(item).power) item.plus = (item.plus ?? 0) + 1;
  item.tempered = (item.tempered ?? 0) + 1;
  refresh(hero);
  return null;
}
