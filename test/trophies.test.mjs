// Gear that bears a boss's name: one curve over all the acts, and old saves on it.

import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSES } from '../game/rules/classes.js';
import { createHero, equip, refresh, rollStats, skillCap, weaponDamage } from '../game/rules/hero.js';
import { heroStrike, monsterStrike } from '../game/rules/combat.js';
import { BASES, EFFECTS, info, itemName, make, mods } from '../game/rules/items.js';
import { spoils } from '../game/rules/loot.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { BOSSES, landAt } from '../game/rules/places.js';
import { LORDS, makes, trophy } from '../game/rules/trophies.js';
import { createGame, spawn, travel } from '../game/rules/sim.js';
import { createWorld, furnish } from '../game/rules/world.js';
import { regear } from '../game/regear.js';
import { AREA, hasArea, rngFrom } from './bot.mjs';

function heroOf(cls, level) {
  const hero = createHero({ name: 'T', cls, stats: rollStats(cls, rngFrom(1)) });
  hero.level = level;
  for (const s of Object.values(hero.skills)) s.level = skillCap(hero);
  refresh(hero);
  return hero;
}
// A hero of level 30 next to something that takes any amount of blows.
function arena() {
  const game = createGame(createWorld(furnish(JSON.parse(readFileSync(AREA)))), heroOf('knight', 30), { random: rngFrom(2), populate: false });
  const foe = spawn(game, 'giantbear', { x: 30, y: 24 }, { state: 'hunt' });
  Object.assign(foe, { hp: 1e6, maxHp: 1e6 });
  travel(game, { x: 30, y: 25 });
  return game;
}
const landOf = Object.fromEntries(BOSSES.map((b) => [b.kind, landAt(...b.at)]));
const bosses = Object.entries(MONSTERS).filter(([, m]) => m.boss);
const known = (id) => MONSTERS[id].loot.flatMap((l) => l.choice ?? [l]);

test('whatever gear a boss leaves bears its name, on Hard too', () => {
  for (const [id, kind] of bosses) for (const cls of Object.keys(CLASSES)) {
    const hero = heroOf(cls, kind.level), rng = rngFrom(kind.level), own = new Set(known(id).map((l) => l.name ?? l.base));
    if (id !== 'overlord') assert.ok(LORDS[id], id);
    for (let n = 0; n < 12; n++) for (const { item } of spoils({ hero, rng }, kind, landOf[id])) {
      if (!item || !BASES[item.base].slot) continue;
      assert.ok(own.has(item.name ?? item.base) || item.name?.startsWith(LORDS[id].of), `${id}: ${itemName(item)}`);
    }
  }
});

test('the armour of each dragon is better than that of the one before, line by line', () => {
  const dragons = ['icedragon', 'dragon', 'kosh', 'lengdrake', 'wendy', 'sparky', 'mama', 'rover', 'riftdragon', 'riftdrake', 'lucy'];
  let before = { ac: 0, hp: 0, con: 0 };
  for (const id of dragons) {
    const item = known(id).find((l) => BASES[l.base].slot === 'body'), m = mods(item);
    const now = { ac: info(item).ac + item.plus + (m.ac ?? 0), hp: m.hp, con: m.con };
    for (const k of Object.keys(now)) assert.ok(now[k] >= before[k], `${id}: ${k} ${now[k]} after ${before[k]}`);
    assert.ok(now.hp > before.hp && m.fire >= 50, id);
    before = now;
  }
});

test('from act to act, what a boss leaves for any slot gets better', () => {
  const ORDER = ['kesmai', 'leng', 'oakvael', 'axe', 'underkingdom', 'rift', 'ouradh'];
  const hero = heroOf('fighter', 30);
  const worth = (item) => { const m = mods(item), b = info(item); return (m.hp ?? 0) + 8 * (m.con ?? 0) + 4 * (m.str ?? 0) + 1.6 * ((b.ac ?? 0) + (item.plus ?? 0)) + (b.max ?? 0) / (b.interval ?? 1); };
  for (const type of ['weapon', 'shield', 'head', 'body', 'legs', 'wrist', 'hands', 'feet', 'amulet', 'ring']) {
    let last = 0;
    for (const land of ORDER) {
      const all = Object.keys(LORDS).filter((id) => landOf[id] === land);
      assert.ok(all.length, land);
      const best = Math.max(...all.flatMap((id) => makes(id, MONSTERS[id].level, land, type).filter((b) => BASES[b].skill !== 'staff' && BASES[b].skill !== 'bow').map((base) => worth(trophy(hero, id, MONSTERS[id].level, base)))));
      assert.ok(best > last * 0.96, `${type} in ${land}: ${best} after ${last}`);
      last = best;
    }
  }
});

test('powers fit whoever finds it', () => {
  for (const [cls, main] of [['knight', 'str'], ['thief', 'dex'], ['wizard', 'int'], ['thaum', 'wis']])
    for (const type of ['head', 'ring']) assert.ok(mods(trophy(heroOf(cls, 30), 'trollking', 29, makes('trollking', 29, 'underkingdom', type)[0]))[main] >= 5, cls);
});

test('a weapon for two hands does more a second than any for one from the same act', () => {
  const dps = (item) => {
    const hero = heroOf('knight', 33);
    for (const s of ['sword', 'mace']) hero.skills[s] = { level: 35, xp: 0 };
    hero.bag.push(item);
    assert.equal(equip(hero, item), null);
    const { min, max } = weaponDamage(hero);
    return (min + max) / 2 / hero.weapon.interval;
  };
  const rift = ['bornblade', 'bornmace'].map((base) => dps({ base, plus: 6 }));
  const maul = dps({ base: 'titanmaul', plus: 6 });
  assert.ok(maul > Math.max(...rift) * 1.1, `${maul} ${rift}`);
  // Also than the best sword of the act before with all its potions.
  assert.ok(maul > dps({ base: 'hummingbird', plus: 10 }) * 1.05);
  assert.ok(dps({ base: 'doormaul', plus: 7 }) > dps({ base: 'sunblade', plus: 7 }) * 1.1);
  assert.ok(dps({ base: 'trollcleaver', plus: 5 }) > dps({ base: 'koboldblade', plus: 5 }) * 1.1);
});

test('gear from older saves becomes what it is now, and keeps its tempering', () => {
  const scales = { base: 'cloudscale', plus: 3, name: 'Ice dragon scales', mods: { fire: 40, hp: 40 } };
  regear(scales);
  assert.deepEqual(scales, known('riftdragon')[0]);
  const maul = { ...make('titanmaul'), plus: 7, tempered: 2 };
  regear(maul);
  assert.equal(maul.plus, 8);
  const ring = { base: 'ring', name: 'Winter’s own ring', plus: 2, tempered: 2, mods: { str: 6, dex: 4, int: 4, wis: 4, fire: 40 } };
  regear(ring);
  assert.deepEqual([ring.name, ring.mods.str, ring.mods.dex, ring.plus], ['Mama’s winter ring', 7, 5, 2]);
  const [mine, his] = [{ base: 'ring', name: 'Shield ring', plus: 1, tempered: 1, mods: { ac: 4 } }, { base: 'ring', name: 'Shield ring', mods: { ac: 4 } }];
  regear(mine); regear(his);
  assert.match(mine.name, /Rat King/);
  assert.match(his.name, /Sand serpent/);
  const crown = { base: 'overcrown', plus: 4 };
  regear(crown);
  assert.equal(crown.plus, 7);
  const dire = { base: 'amulet', dire: true, name: 'Jade pendant', mods: { hp: 200, fire: 40, con: 6, dex: 6 } };
  regear(dire);
  assert.deepEqual([dire.name, dire.mods], ['Rover’s jade collar', { hp: 200, fire: 40, con: 6, dex: 6 }]);
  for (const plain of [{ base: 'dragonplate', plus: 3 }, { base: 'recall', qty: 2 }, undefined]) { const was = structuredClone(plain); regear(plain); assert.deepEqual(plain, was); }
});

test('nothing old got worse', async () => {
  const { NAMED } = await import('../game/regear.js');
  for (const [name, now, plus, had] of NAMED) {
    const item = Object.keys(LORDS).concat('overlord').flatMap(known).find((l) => l.name === now);
    assert.ok(item, name);
    const m = mods(item);
    assert.ok((item.plus ?? 0) >= plus, name);
    for (const [k, v] of Object.entries(had)) assert.ok((m[k] ?? 0) >= v, `${name}: ${k}`);
  }
});

test('what boss gear does: lightning, ice, crushing, blood, haste and thorns', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const game = arena(), { hero } = game, foe = game.monsters[0];
  const wear = (mods) => { hero.gear.hands = { base: 'borngloves', name: 'Test', mods }; hero.gear.weapon = make('longsword'); refresh(hero); };
  const strike = (n) => { let shots = 0; for (let i = 0; i < n; i++) { heroStrike(game, foe, 1, hero.weapon, true); shots += game.flames?.length ?? 0; game.flames = null; } return shots; };
  wear({ spark: 50 });
  const thrown = strike(200);
  assert.ok(thrown > 60 && thrown < 140, String(thrown));
  heroStrike(game, foe, 1, hero.weapon, true);
  game.flames = null;
  wear({ frost: 60 });
  while (!game.flames) heroStrike(game, foe, 1, hero.weapon, true);
  const before = foe.hp;
  game.flames[0].land();
  assert.ok(foe.slowed > 0 && foe.hp < before);
  game.flames = null;
  wear({ crush: 40 });
  foe.stun = 0;
  strike(50);
  assert.ok(foe.stun > 0);
  wear({ leech: 10 });
  hero.hp = 10;
  strike(5);
  assert.ok(hero.hp > 10 && hero.hp <= 10 + 5 * hero.maxHp * 0.02 + 1e-6);
  wear({ thorns: 25, haste: 90 });
  assert.equal(hero.haste, 30);
  const hp = foe.hp;
  hero.hp = hero.maxHp;
  while (hero.hp === hero.maxHp) monsterStrike(game, foe, { sure: true });
  assert.equal(foe.hp, hp - 25);
});

test('from Leng on, what a lord’s weapons and gloves do besides grows with the lord', () => {
  const hero = heroOf('knight', 30);
  const claws = ['sparky', 'riftdrake', 'lucy'].map((id) => known(id).find((l) => BASES[l.base].slot === 'hands').mods.spark);
  assert.deepEqual(claws, [...claws].sort((a, b) => a - b));
  for (const [id, m] of bosses) if (LORDS[id] && m.level >= 13) for (const type of ['weapon', 'hands']) for (const base of makes(id, m.level, landOf[id], type))
    assert.ok(EFFECTS.some((k) => mods(trophy(hero, id, m.level, base))[k]), `${id} ${base}`);
});
