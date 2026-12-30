// Buying, selling, lessons, healing, beds, lockers, and the old masters' gifts.

import { cure, opened } from './combat.js';
import { BLESSING, BLESSINGS, CAP, GUILD, LOCKER_SIZE, addToBag, bagSize, classOf, lessonPrice, refresh, skillCap, skillLevel, takeFromBag } from './hero.js';
import { info, make, price, randomRing, rollGrade, sellPrice, stockFor } from './items.js';
import { beaten, lordOf, middleOf } from './hard.js';
import { suits } from './loot.js';
import { landBefore } from './places.js';
import { note } from './deeds.js';
import { GEMS, HARD_GEMS } from './trials.js';
import { boxed, ringHealth } from './trophies.js';

// A shop keeps its goods until the hero gains a level or ten minutes pass.
export function stock(game, npc) {
  const { hero } = game;
  const shops = (game.shops ??= {});
  const s = shops[npc.id];
  if (!s || s.level !== hero.level || game.time - s.at > 600) {
    shops[npc.id] = { level: hero.level, at: game.time, goods: stockFor(npc.stock, npc.deep ? Math.max(npc.deep, hero.level) : hero.level, game.rng, npc.sells, npc.deep) };
  }
  return shops[npc.id].goods;
}

// Each returns why it can't be done, or null.
export function buy(game, npc, item) {
  const { hero } = game;
  const goods = stock(game, npc);
  if (hero.gold < price(item)) return 'You can’t afford that.';
  if (!addToBag(hero, item)) return 'Your bag is full.';
  hero.gold -= price(item);
  if (!info(item).stack && (item.plus || item.mods)) goods.splice(goods.indexOf(item), 1);
  return null;
}
export function sell(game, item) {
  if (info(item).keep) return 'That is worth more than any shop can pay.';
  const value = sellPrice(item);
  if (takeFromBag(game.hero, item)) { game.hero.gold += value; note(game, 'gold', value); }
  return null;
}
// The jewelers sell a ring unseen: which one, and how good, is luck. `tier` is
// the row of POINTS in items.js. Reed set the prices of Kesmai and Leng.
// ESTIMATE: those of the other five.
export const JEWELERS = {
  kesmai: { price: 5000, tier: 1 }, leng: { price: 10000, tier: 2 }, oakvael: { price: 15000, tier: 3 }, axe: { price: 20000, tier: 4 },
  underkingdom: { price: 25000, tier: 5 }, rift: { price: 30000, tier: 6 }, ouradh: { price: 35000, tier: 7 }, trial: { price: 40000, tier: 8 },
};
// Reed's: the box holds amulets and weapons too, for whoever pays more. A martial artist's weapons are gauntlets.
export const BOXES = { ring: { name: 'Ring', times: 1 }, amulet: { name: 'Amulet', times: 1.5 }, weapon: { name: 'Weapon', times: 2 } };
export const boxPrice = (land, kind) => JEWELERS[land].price * BOXES[kind].times;
// The lord who has to fall before the jeweler of `land` deals, or null: the last one of the act before. Reed's.
export function unbeaten(game, land) {
  const before = landBefore(land);
  return before && !beaten(game, before) ? lordOf(before) : null;
}
// Returns what came out, or why nothing did.
export function gamble(game, land, kind = 'ring') {
  const { hero, rng } = game, { tier } = JEWELERS[land], cost = boxPrice(land, kind);
  if (unbeaten(game, land)) return { problem: 'Not yet.' };
  if (hero.gold < cost) return { problem: 'You can’t afford that.' };
  if (hero.bag.length >= bagSize(hero)) return { problem: 'Your bag is full.' };
  let find;
  if (kind === 'ring') {
    find = randomRing(rng, tier);
    if (find.grade === 'legend') find.mods.hp = (find.mods.hp ?? 0) + ringHealth(middleOf(land));
  } else {
    const slot = kind === 'weapon' && hero.cls === 'martial' ? 'hands' : kind;
    find = boxed(hero, rng, slot, rollGrade(rng), middleOf(land), land, (item) => suits(hero, item) || (slot === 'amulet'));
  }
  if (!find) return { problem: 'There is nothing in the box for you.' };
  hero.gold -= cost;
  hero.bag.push(find);
  return { find: hero.bag.at(-1) };
}
// Why this trainer won't teach a skill any further, or null.
export function refusal(hero, npc, skill) {
  if (npc.only && !npc.only.includes(hero.cls)) return npc.refuse;
  const level = skillLevel(hero, skill);
  if (npc.from && level < npc.from) return npc.early;
  if (npc.upTo && level >= npc.upTo) return npc.beyond;
  return level >= skillCap(hero) ? 'You need more experience first.' : null;
}
export function learn(game, npc, skill) {
  const { hero } = game;
  const problem = refusal(hero, npc, skill);
  if (problem) return problem;
  const cost = lessonPrice(hero, skill);
  if (hero.gold < cost) return 'You can’t afford that.';
  hero.gold -= cost;
  const s = (hero.skills[skill] ??= { level: 0, xp: 0 });
  s.level++;
  s.xp = 0;
  refresh(hero);
  opened(game, skill);
  return null;
}
export const healPrice = (hero) => (hero.level < 5 ? 0 : hero.level * 3);
export const bedPrice = (hero) => 2 + hero.level;
export function restore(game, cost) {
  const { hero } = game;
  if (hero.gold < cost) return 'You can’t afford that.';
  hero.gold -= cost;
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt });
  cure(hero);
  return null;
}

// A healer's care also leaves a blessing: one the hero hasn't got yet, or else the one
// that ends first, and none that their gear already does all of, if there is another.
export function bless(game) {
  const { hero, rng } = game;
  const rank = (k) => (hero.status[k] ?? 0) + (!hero.status[k] && BLESSINGS[k].guards.every((g) => hero[g] >= CAP) ? 2 * BLESSING.time : 0);
  const least = Math.min(...Object.keys(BLESSINGS).map(rank)), choice = Object.keys(BLESSINGS).filter((k) => rank(k) === least);
  const kind = choice[Math.floor(rng() * choice.length)];
  hero.status[kind] = BLESSING.time;
  refresh(hero);
  return kind;
}

// ---- the locker over the bank ----

export function stow(game, item) {
  const { hero } = game;
  const same = info(item).stack && hero.locker.find((i) => i.base === item.base);
  if (!same && hero.locker.length >= LOCKER_SIZE) return 'Your locker is full.';
  if (!takeFromBag(hero, item, item.qty)) return null;
  if (same) same.qty += item.qty;
  else hero.locker.push(item);
  return null;
}
export function takeOut(game, item) {
  const { hero } = game;
  if (!addToBag(hero, item)) return 'Your bag is full.';
  hero.locker.splice(hero.locker.indexOf(item), 1);
  return null;
}

// ---- quests of the original ----

export const carried = (hero, base) => hero.bag.find((i) => i.base === base && !i.dire);

export const FORGE_PRICE = 500; // ESTIMATE
export function forge(game) {
  const { hero } = game;
  const [ore, ytrill] = [carried(hero, 'ore'), carried(hero, 'ytrill')];
  if (!ore || !ytrill) return 'Ironbar needs both ore and ytrill.';
  if (hero.gold < FORGE_PRICE) return 'You can’t afford that.';
  if (ore.qty > 1 && ytrill.qty > 1 && hero.bag.length >= bagSize(hero)) return 'Your bag is full.';
  takeFromBag(hero, ore);
  takeFromBag(hero, ytrill);
  hero.gold -= FORGE_PRICE;
  addToBag(hero, { base: 'blacksword', plus: 3 });
  return null;
}

// Whoever has an anvil takes ore for the guild, one or the whole lot.
export const SMITHS = new Set(['armourer', 'rocky', 'ironbar', 'lengsmith', 'oakarms', 'oakarmour', 'silvermoon', 'axearms', 'vulcan', 'minuet', 'uksmith', 'ulfang', 'riftarms', 'sunarms']);
// Returns what it earned, { row, health }, or null if there is no ore.
export function giveOre(game, count = 1) {
  const { hero } = game, ore = carried(hero, 'ore');
  if (!ore) return null;
  const given = Math.min(count, ore.qty), before = hero.maxHp, had = hero.ore ?? 0;
  takeFromBag(hero, ore, given);
  hero.ore = had + given;
  refresh(hero);
  const health = hero.maxHp - before;
  hero.hp = Math.min(hero.maxHp, hero.hp + health);
  return { row: had < GUILD.ore && hero.ore >= GUILD.ore, health };
}

// In the original it was Vulcan, a smith in another land, who made these.
export const AXE_PRICE = 1200; // ESTIMATE
export function buyAxe(game) {
  const { hero } = game;
  if (hero.gold < AXE_PRICE) return 'You can’t afford that.';
  if (!addToBag(hero, { base: 'returnaxe' })) return 'Your bag is full.';
  hero.gold -= AXE_PRICE;
  return null;
}

export const KNIGHT_LEVEL = 8;
export function knight(game) {
  const { hero } = game;
  if (hero.cls !== 'fighter') return 'Hermann makes knights of fighters only.';
  if (hero.level < KNIGHT_LEVEL) return `Hermann wants a fighter of level ${KNIGHT_LEVEL}.`;
  hero.cls = 'knight';
  hero.cooldowns = {};
  refresh(hero);
  hero.hp = hero.maxHp;
  game.me.sprite = classOf(hero).sprites[hero.body];
  return null;
}

export const AGATE_HEALTH = 37;
export function giveAgate(game) {
  const { hero } = game;
  if (hero.cls !== 'knight') return 'Harriette deals only with knights.';
  if (hero.boon) return 'Harriette has taught you all she can.';
  const gem = carried(hero, 'agate');
  if (!gem) return 'You have no agate gem.';
  takeFromBag(hero, gem);
  hero.boon = AGATE_HEALTH;
  refresh(hero);
  hero.hp = hero.maxHp;
  return null;
}

// The masters of the other lands. Each wants certain things, does one favour,
// and says so in lands/. A favour with `once` is never done again.
export const isDone = (hero, npc) => !!npc.trade.once && !!hero.favours?.includes(npc.id);
// The last smith: the four gems for a weapon that bears the hero's own name. Reed's.
export const NAMED = { sword: 'testsword', great: 'testgreat', dagger: 'testdagger', bow: 'testbow', staff: 'teststaff', gloves: 'testgloves' };
export const gemsMissing = (hero) => GEMS.filter((g) => !carried(hero, g));
export const namedFor = (hero, kind) => ({ ...make(NAMED[kind]), plus: 10, name: `${hero.name}’${/s$/i.test(hero.name) ? '' : 's'} ${info(make(NAMED[kind])).short}` });
export function forgeNamed(game, kind) {
  const { hero } = game;
  if (gemsMissing(hero).length) return 'The smith needs all four gems.';
  for (const g of GEMS) takeFromBag(hero, carried(hero, g));
  hero.bag.push(namedFor(hero, kind));
  refresh(hero);
  return null;
}

// And one ring for the four gems from Hard, once for each hero. Reed's.
export const hardMissing = (hero) => HARD_GEMS.filter((g) => !carried(hero, g));
export const hasRing = (hero) => [...hero.bag, ...hero.locker, ...Object.values(hero.gear), ...Object.values(hero.spare)].some((i) => i?.base === 'onering');
export const ringFor = (hero) => ({ ...make('onering'), name: `${hero.name}’${/s$/i.test(hero.name) ? '' : 's'} One Ring` });
export function forgeRing(game) {
  const { hero } = game;
  if (hasRing(hero)) return 'There is only one.';
  if (hardMissing(hero).length) return 'The smith needs all four Hard gems.';
  for (const g of HARD_GEMS) takeFromBag(hero, carried(hero, g));
  hero.bag.push(ringFor(hero));
  refresh(hero);
  return null;
}

export function trade(game, npc) {
  const { hero } = game;
  const { needs = [], gold = 0, gives, once, cls, refuse } = npc.trade;
  if (cls && hero.cls !== cls) return refuse;
  if (isDone(hero, npc)) return 'That can be done only once.';
  const items = needs.map((base) => carried(hero, base) ?? [...Object.values(hero.gear), ...Object.values(hero.spare)].find((i) => i?.base === base && !i.dire));
  if (items.some((i) => !i)) return 'Something is still missing.';
  if (hero.gold < gold) return 'You can’t afford that.';
  const kept = npc.trade.keeps ?? [];
  const spent = items.filter((i) => !kept.includes(i.base));
  if (gives && hero.bag.length >= bagSize(hero) && !spent.some((i) => hero.bag.includes(i) && !(i.qty > 1))) return 'Your bag is full.';
  for (const item of spent) {
    if (takeFromBag(hero, item)) continue;
    for (const worn of [hero.gear, hero.spare]) for (const slot of Object.keys(worn)) if (worn[slot] === item) delete worn[slot];
  }
  hero.gold -= gold;
  if (gives) {
    const given = structuredClone(gives);
    // A thing made over keeps the tempering it had.
    const old = items.find((i) => i.base === info(given).from);
    if (old?.tempered) Object.assign(given, { plus: (given.plus ?? 0) + old.tempered, tempered: old.tempered });
    addToBag(hero, given);
  }
  if (once) (hero.favours ??= []).push(npc.id);
  refresh(hero);
  return null;
}
