// Buying, selling, lessons, healing and beds.

import { addToBag, lessonPrice, refresh, skillCap, skillLevel, takeFromBag } from './hero.js';
import { info, price, sellPrice, stockFor } from './items.js';

// A shop keeps its goods until the hero gains a level or ten minutes pass.
export function stock(game, npc) {
  const { hero } = game;
  const shops = (game.shops ??= {});
  const s = shops[npc.id];
  if (!s || s.level !== hero.level || game.time - s.at > 600) {
    shops[npc.id] = { level: hero.level, at: game.time, goods: stockFor(npc.stock, hero.level, game.rng) };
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
  const value = sellPrice(item);
  if (takeFromBag(game.hero, item)) game.hero.gold += value;
  return null;
}
export function learn(game, skill) {
  const { hero } = game;
  const cost = lessonPrice(hero, skill);
  if (skillLevel(hero, skill) >= skillCap(hero)) return 'You need more experience first.';
  if (hero.gold < cost) return 'You can’t afford that.';
  hero.gold -= cost;
  const s = (hero.skills[skill] ??= { level: 0, xp: 0 });
  s.level++;
  s.xp = 0;
  refresh(hero);
  return null;
}
export const healPrice = (hero) => (hero.level < 4 ? 0 : hero.level * 3);
export const bedPrice = (hero) => 2 + hero.level;
export function restore(game, cost) {
  const { hero } = game;
  if (hero.gold < cost) return 'You can’t afford that.';
  hero.gold -= cost;
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt });
  delete hero.status.poison;
  return null;
}
