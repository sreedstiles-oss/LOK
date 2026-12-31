// Gear that bears a boss's name: one curve over all the acts, and old saves on it.

import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSES } from '../game/rules/classes.js';
import { createHero, equip, refresh, rollStats, skillCap, weaponDamage } from '../game/rules/hero.js';
import { heroStrike, heroThrow, hurt, hurtHero, monsterStrike, outlast, shove } from '../game/rules/combat.js';
import { BASES, EFFECTS, info, itemName, make, mods, plusDamage } from '../game/rules/items.js';
import { spoils } from '../game/rules/loot.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { BOSSES, LEVELS, NPCS, isSafe, landAt } from '../game/rules/places.js';
import { LORDS, makes, trophy } from '../game/rules/trophies.js';
import { createGame, spawn, travel, update } from '../game/rules/sim.js';
import { createWorld, furnish } from '../game/rules/world.js';
import { LAMP, PROCS, lodge } from '../game/rules/procs.js';
import { regear, reglass, rehammer, renew } from '../game/regear.js';
import { fromSave, toSave } from '../game/save.js';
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
  wear({ venom: 70 });
  foe.poison = null;
  strike(50);
  assert.ok(foe.poison.doses === 3 && foe.slowed > 0);
  wear({ barbs: 60 });
  foe.poison = null;
  while (!foe.poison) { hero.hp = hero.maxHp; monsterStrike(game, foe, { sure: true }); }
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

// The bracers and leggings that are known by name, with the act each is from.
const POWERS = ['stride', 'steady', 'chill', 'web', 'quake', 'grit', 'fury', 'twin', 'thunder', 'regrow', 'mend', 'fade', 'guard', 'scorch', 'wind'];
const LATE = ['axe', 'underkingdom', 'rift', 'ouradh'];
const worn = bosses.filter(([id]) => LORDS[id]).flatMap(([id, m]) => known(id).filter((l) => ['legs', 'wrist'].includes(BASES[l.base].slot) && l.name && LATE.includes(landOf[id])).map((item) => ({ id, item, land: landOf[id], level: m.level, slot: BASES[item.base].slot })));

test('acts 4 to 7 each have two bracers, and Old Patience’s a third, and two pairs of leggings with a power, better from act to act and than any made ones', () => {
  const sum = (item) => { const m = mods(item); return { ac: info(item).ac + (item.plus ?? 0), hp: m.hp, str: m.str, dex: m.dex, int: m.int, wis: m.wis }; };
  for (const slot of ['legs', 'wrist']) {
    let before;
    for (const land of LATE) {
      const those = worn.filter((w) => w.land === land && w.slot === slot);
      assert.equal(those.length, land === 'ouradh' && slot === 'wrist' ? 3 : 2, `${land} ${slot}`);
      for (const { id, item, level } of those) {
        const now = sum(item);
        assert.ok(POWERS.some((k) => item.mods[k]), item.name);
        for (const k of Object.keys(now)) assert.ok(now[k] >= (before?.[k] ?? 0), `${item.name}: ${k} ${now[k]} after ${before?.[k]}`);
        for (const base of makes(id, level, land, slot)) {
          const other = sum(trophy(heroOf('knight', level), id, level, base));
          for (const k of ['ac', 'hp', 'str']) assert.ok(now[k] >= other[k], `${item.name}: ${k} ${now[k]}, made ${other[k]}`);
        }
      }
      before = Object.fromEntries(Object.keys(sum(those[0].item)).map((k) => [k, Math.max(...those.map((t) => sum(t.item)[k]))]));
    }
  }
  assert.ok(POWERS.every((k) => worn.some((w) => w.item.mods[k])));
});

test('every class finds them', () => {
  for (const cls of Object.keys(CLASSES)) for (const { id, item, land, level } of worn) {
    const hero = heroOf(cls, level), rng = rngFrom(level);
    let got = 0;
    for (let n = 0; n < 200 && !got; n++) got += spoils({ hero, rng }, MONSTERS[id], land).filter((f) => f.item?.name === item.name).length;
    assert.ok(got, `${cls}: ${item.name}`);
  }
});

test('what the lords’ bracers and leggings do', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const game = arena(), { hero } = game, foe = game.monsters[0], real = game.rng;
  const wear = (mods) => { hero.gear = { legs: { base: 'leggings', name: 'Test', mods }, weapon: make('longsword') }; refresh(hero); hero.hp = hero.maxHp; Object.assign(foe, { stun: 0, slowed: 0 }); };
  const hit = (n = 60) => { for (let i = 0; i < n; i++) { hero.hp = hero.maxHp; monsterStrike(game, foe, { sure: true }); } };
  const lost = (damage, by = 'x') => { const was = hero.hp; hurtHero(game, damage, by); return was - hero.hp; };
  wear({ stride: 90 }); assert.equal(hero.stride, 30);
  wear({ chill: 50 }); hit(); assert.ok(foe.slowed > 0);
  wear({ web: 40 }); hit(); assert.equal(foe.stun, 2);
  wear({ quake: 40 }); let was = foe.hp; hit(); assert.ok(foe.hp < was && foe.stun >= 1);
  wear({ grit: 30 }); assert.equal(lost(100), 100); hero.hp = Math.floor(hero.maxHp * 0.45); assert.equal(lost(100), 70);
  wear({ fury: 50 }); was = foe.hp; hurt(game, foe, 100); assert.equal(was - foe.hp, 100);
  hero.hp = hero.maxHp / 2; was = foe.hp; hurt(game, foe, 100); assert.equal(was - foe.hp, 125);
  wear({ twin: 40 }); was = foe.hp; heroStrike(game, foe, 0.001, hero.weapon, true); for (let i = 0; i < 40; i++) heroStrike(game, foe, 0.001, hero.weapon, true); assert.ok(was - foe.hp > 5 * 1.8 * 30);
  wear({ regrow: 2 }); hero.hp = hero.maxHp * 0.4; outlast(game, 1); assert.ok(Math.abs(hero.hp - hero.maxHp * 0.42) < 0.01); hero.hp = hero.maxHp * 0.6; outlast(game, 1); assert.equal(hero.hp, hero.maxHp * 0.6);
  wear({ mend: 25 }); hero.hp = 20; outlast(game, 0.1); assert.equal(hero.hp, 20 + Math.round(hero.maxHp * 0.25)); hero.hp = 20; outlast(game, 0.1); assert.equal(hero.hp, 20);
  game.time += 61; outlast(game, 0.1); assert.ok(hero.hp > 20);
  wear({ guard: 50 }); assert.equal(lost(2), 2); assert.equal(lost(100), 50); assert.equal(lost(100), 100); game.time += 11; assert.equal(lost(100), 50);
  wear({ scorch: 30 }); foe.state = 'hunt'; was = foe.hp; for (let i = 0; i < 20; i++) outlast(game, 0.1001); assert.equal(was - foe.hp, 60);
  game.rng = () => 0;
  wear({ fade: 5 }); assert.equal(lost(100), 0); assert.equal(lost(100, 'poison'), 100);
  wear({ steady: 50 }); game.me.shoved = null; shove(game, foe.to, 2); assert.ok(!game.me.shoved);
  wear({}); shove(game, foe.to, 2); assert.ok(game.me.shoved?.length);
  const other = spawn(game, 'giantbear', { x: 31, y: 24 }, { state: 'hunt' });
  wear({ thunder: 50 }); game.flames = null; game.rng = real; Object.assign(foe, { hp: 1 });
  hero.thunder = 101; hurt(game, foe, 5); assert.equal(game.flames.length, 1); assert.equal(game.flames[0].target, other);
});

test('Carfel’s bracer from an older save gets its power, and keeps what was tempered', () => {
  const old = { base: 'koboldbracer', plus: 8, tempered: 3, name: 'Carfel’s bracer', mods: { dex: 5, str: 3, hp: 22 } };
  renew(old);
  assert.deepEqual([old.plus, old.mods.twin, old.mods.str], [9, 12, 4]);
});

// Open ground outside the towns, where nobody stops hunting.
function clearing({ world }) {
  const L = LEVELS.island, around = [-3, -2, -1, 0, 1, 2, 3];
  for (let y = L.y0 + 4; y < L.y1 - 4; y++) for (let x = L.x0 + 4; x < L.x1 - 4; x++)
    if (around.every((dx) => around.every((dy) => world.open(x + dx, y + dy) && !isSafe(x + dx, y + dy) && !world.at(x + dx, y + dy).water && !world.stairs.has(world.key(x + dx, y + dy))))) return { x, y };
  throw new Error('no clearing');
}

test('what the lords’ most special things do with a hit', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  for (const k of Object.keys(PROCS)) {
    const game = arena(), { hero } = game, wild = clearing(game);
    travel(game, { x: wild.x, y: wild.y + 1 });
    game.monsters = [];
    const [foe, by] = [0, 1].map((n) => spawn(game, 'giantbear', { x: wild.x + n, y: wild.y }, { state: 'hunt' }));
    for (const m of [foe, by]) Object.assign(m, { hp: 1e6, maxHp: 1e6 });
    hero.gear = { legs: { base: 'leggings', name: 'Test', mods: { [k]: 30 } }, weapon: make('longsword') };
    refresh(hero);
    assert.equal(hero[k], 30, k);
    const real = game.rng;
    game.rng = () => 0.29;
    heroStrike(game, foe, 0.001, hero.weapon, true);
    game.rng = real;
    hero[k] = 0;
    const before = [foe.hp, by.hp];
    let stunned = foe.stun, slowed = foe.slowed ?? 0;
    const both = by.stun, struck = foe.wise, gusty = game.gust;
    if (k === 'mirage') assert.ok(game.decoy.mirage && !struck);
    hero.maxHp = 1e6; hero.hp = 5e5;
    for (let t = 0; t < 100; t++) { game.target = null; game.order = null; game.swing = 9; update(game, 0.05, { dx: 0, dy: 0 }); }
    const lost = [1e6 - foe.hp, 1e6 - by.hp];
    if (k === 'gust') assert.ok(gusty > 0);
    else if (k === 'gaze') { foe.seenBy = game.time + 1; const was = foe.hp; hurt(game, foe, 100); assert.equal(was - foe.hp, 120); }
    else if (!['mirage', 'nova'].includes(k)) assert.ok(lost[0] > 30 && lost[0] < 30 * 6, `${k}: ${lost}`);
    if (['noon', 'toll', 'orbs', 'winter', 'ghosts', 'breath'].includes(k)) assert.ok(lost[1] > 15, `${k}: ${lost} ${before}`);
    if (k === 'sand') assert.ok(stunned > 1);
    if (k === 'nova') assert.ok(stunned === 2.5 && both === 2.5 && lost[0] < 30, `${stunned} ${both} ${lost}`);
    if (k === 'winter') assert.ok(slowed > 0);
  }
});

test('Hummingbird is a step up for a sword of act 5, and its hits stun one time in twenty', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const dps = (item) => { const hero = heroOf('knight', 30); hero.bag.push(item); equip(hero, item); const { min, max } = weaponDamage(hero); return ((min + max) / 2 / hero.weapon.interval) * (1 + hero.haste / 100); };
  const mine = dps({ base: 'hummingbird', plus: 5 });
  assert.ok(mine > dps(known('swordmaster')[0]) && mine > dps({ base: 'koboldblade', plus: 6 }) * 1.15);
  assert.ok(mine <= dps({ base: 'overblade', plus: 7 }) && mine < dps({ base: 'mirage', plus: 5 }));
  const game = arena(), { hero } = game, foe = game.monsters[0];
  hero.gear = { weapon: { base: 'hummingbird', plus: 5 } };
  refresh(hero);
  let novas = 0;
  for (let i = 0; i < 4000; i++) { foe.stun = 0; heroStrike(game, foe, 0.001, hero.weapon, true); if (foe.stun === 2.5) novas++; }
  assert.ok(novas > 150 && novas < 250, String(novas));
});

test('the Noon Lantern opens with every twentieth hit, and reaches everyone near', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const game = arena(), { hero } = game, wild = clearing(game);
  travel(game, { x: wild.x, y: wild.y + 1 });
  game.monsters = [];
  const [foe, by] = [0, 2].map((n) => spawn(game, 'giantbear', { x: wild.x + n, y: wild.y }, { state: 'hunt', hp: 1e6, maxHp: 1e6 }));
  hero.gear = { weapon: make('longsword'), amulet: make('noonlantern') };
  refresh(hero);
  hero.hp = 100;
  for (let i = 1; i < LAMP.hits; i++) heroStrike(game, foe, 0.001, hero.weapon, true);
  assert.deepEqual([by.hp, hero.hp, game.lamp], [1e6, 100, LAMP.hits - 1]);
  heroStrike(game, foe, 0.001, hero.weapon, true);
  assert.ok(by.hp === 1e6 - hero.lamp && by.stun === LAMP.stun && foe.hp < 1e6 - hero.lamp && hero.hp > 100 && game.lamp === 0);
  const bell = known('odrun').find((l) => l.base === 'amulet').mods, mine = mods(make('noonlantern'));
  for (const k of ['str', 'dex', 'int', 'wis', 'con', 'hp', 'death', 'regen']) assert.ok(mine[k] >= bell[k], k);
});

test('the drill sergeant’s whistle adds to every fifth hit in a row on the same foe', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const game = arena(), { hero } = game, foe = game.monsters[0];
  hero.gear = { ring: { base: 'ring', name: 'Test', mods: { drill: 1000 } }, weapon: make('longsword') };
  refresh(hero);
  const big = [];
  for (let i = 0; i < 10; i++) { const was = foe.hp; heroStrike(game, foe, 0.001, hero.weapon, true); big.push(was - foe.hp > 900); }
  assert.deepEqual(big, [0, 0, 0, 0, 1, 0, 0, 0, 0, 1].map(Boolean));
});

test('each power of procs.js is on something a boss of acts 4 to 7 is known for, and older saves get it', () => {
  const all = bosses.filter(([id]) => LATE.includes(landOf[id])).flatMap(([id]) => known(id));
  assert.equal(BASES.hummingbird.mods.nova, 5); // this one is the ghost's to give
  for (const k of [...Object.keys(PROCS).filter((p) => p !== 'nova'), 'drill']) assert.ok(EFFECTS.includes(k) && all.some((l) => mods(l)[k]), k);
  const ring = { base: 'ring', name: 'Lucy’s ring of the open sky', mods: { str: 12, dex: 9, int: 9, wis: 9, hp: 80 } };
  renew(ring);
  assert.deepEqual([ring.mods.cloud, ring.mods.str], [7, 12]);
  const dire = { base: 'ring', dire: true, name: 'Lucy’s ring of the open sky', mods: { str: 15 } };
  renew(dire);
  assert.deepEqual(dire.mods, { cloud: 7, str: 15 });
});

// Throws `base` once at the first of `count` foes in a row, and says what each lost, and how long it was held.
function thrown(base, count, roll) {
  const game = arena(), { hero } = game, wild = clearing(game);
  travel(game, { x: wild.x - 2, y: wild.y });
  game.monsters = [];
  const foes = Array.from({ length: count }, (_, n) => spawn(game, 'giantbear', { x: wild.x + n, y: wild.y }, { state: 'hunt' }));
  for (const m of foes) Object.assign(m, { hp: 1e6, maxHp: 1e6 });
  hero.gear = { weapon: make(base) };
  refresh(hero);
  Object.assign(hero, { maxHp: 1e6, hp: 1e6 });
  game.rng = () => roll;
  heroThrow(game, foes[0], hero.weapon);
  let held = 0;
  for (let t = 0; t < 100; t++) { game.target = null; game.order = null; game.swing = 9; update(game, 0.05, { dx: 0, dy: 0 }); held = Math.max(held, foes[0].stun); }
  assert.equal(game.shots.length, 0);
  return { lost: foes.map((m) => 1e6 - m.hp), held };
}

test('a returning hammer bounces to two more and back, Daisy’s burns, and Ydnac’s is for one foe and stuns', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const one = thrown('returnhammer', 1, 0.12).lost[0], { lost } = thrown('returnhammer', 4, 0.12);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 3, `${a} ${b}`);
  near(lost[0], one * 1.35); near(lost[1], one * 0.5); near(lost[2], one * 0.35);
  assert.equal(lost[3], 0);
  const [burnt, beside] = thrown('daisyhammer', 2, 0.12).lost;
  assert.ok(burnt > lost[0] && beside > lost[1]);
  const ydnac = thrown('ydnachammer', 3, 0.12);
  assert.ok(ydnac.held > 0.9 && ydnac.lost[1] === 0);
  assert.equal(thrown('ydnachammer', 1, 0.16).held, 0);
});

test('returning hammers from older saves become Ydnac’s, Daisy’s or the giant’s', () => {
  const now = (item) => { rehammer(item); return [item.base, item.name, item.plus]; };
  assert.deepEqual(now({ base: 'returnhammer', plus: 2, name: 'Ydnac’s hammer' }), ['ydnachammer', 'Ydnac’s hammer', 2]);
  assert.deepEqual(now({ base: 'returnhammer', plus: 4, tempered: 2 }), ['ydnachammer', 'Ydnac’s hammer', 4]);
  assert.deepEqual(now({ base: 'returnhammer' }), ['daisyhammer', 'Daisy’s hammer', 1]);
  assert.deepEqual(now({ base: 'returnhammer', plus: 3, tempered: 3 }), ['daisyhammer', 'Daisy’s hammer', 4]);
  assert.deepEqual(now({ base: 'returnhammer', plus: 7, name: 'Giant’s hammer of the law' }), ['lawhammer', 'Giant’s hammer of the law', 7]);
  assert.deepEqual(now({ base: 'returnaxe' }), ['returnaxe', undefined, undefined]);
});

test('Puck’s gauntlets: far better than what one wears by then, tempering kept', () => {
  const hero = heroOf('martial', 20), hit = (item) => { hero.gear = { hands: item }; refresh(hero); const d = weaponDamage(hero); return (d.min + d.max) / 2 / hero.weapon.interval; };
  const plain = hit({ base: 'puckgloves' }), dex = hero.now.dex;
  assert.ok(plain > hit({ base: 'yasgloves', plus: 5 }) * 1.1);
  assert.equal(dex, hero.now.dex + 5);
  assert.ok(hit({ base: 'puckgloves', plus: 2, tempered: 2 }) > plain);
  assert.equal(hero.laststand, 60);
});

test('Last Stand: a shield of 60 below a fifth of one’s health, once in ten minutes, also over a reload', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const game = arena(), { hero } = game;
  hero.gear = { hands: make('puckgloves') }; refresh(hero); hero.hp = hero.maxHp;
  const low = Math.floor(hero.maxHp * 0.2);
  hurtHero(game, hero.maxHp - low - 5, 'x'); assert.ok(!hero.status.ward, 'not yet that low');
  hurtHero(game, 6, 'x'); assert.equal(hero.ward, 60); assert.equal(hero.cooldowns.laststand, 600);
  const was = hero.hp;
  hurtHero(game, 50, 'x'); assert.equal(hero.hp, was); assert.equal(hero.ward, 10);
  hurtHero(game, 15, 'x'); assert.equal(hero.hp, was - 5); assert.ok(!hero.status.ward, 'once only');
  const again = fromSave(furnish(JSON.parse(readFileSync(AREA))), JSON.parse(JSON.stringify(toSave(game))));
  assert.equal(again.hero.cooldowns.laststand, 600);
  again.hero.hp = low - 1;
  hurtHero(again, 1, 'x'); assert.ok(!again.hero.status.ward);
  again.hero.cooldowns.laststand = 0;
  hurtHero(again, 1, 'x'); assert.equal(again.hero.ward, 60);
  // The hummingbird amulet has one of 70, and both together make one shield, with one wait.
  hero.gear = { amulet: make('hummingbirdamulet') }; refresh(hero); assert.equal(hero.laststand, 70);
  hero.gear.hands = make('puckgloves'); refresh(hero); assert.equal(hero.laststand, 130);
  hero.cooldowns = {}; delete hero.status.ward; hero.hp = Math.floor(hero.maxHp * 0.2) - 1; game.events.length = 0;
  hurtHero(game, 1, 'x'); assert.equal(hero.ward, 130); assert.equal(hero.cooldowns.laststand, 600);
  assert.ok(game.events.some((e) => /^The (gauntlets and amulet|amulet and gauntlets) blaze blue\. Last Stand: a shield of 130/.test(e.text ?? '')));
  delete hero.status.ward;
  // Without them, nothing of the kind.
  hero.gear = {}; hero.cooldowns = {}; refresh(hero); hero.hp = low;
  hurtHero(game, 1, 'x'); assert.ok(!hero.status.ward);
});

test('Vulcan’s axe: better than the giant’s hammer, bounces to three, and its fourth shard hurts everyone beside', { skip: hasArea() ? false : 'needs game/area, see README' }, () => {
  const axe = NPCS.find((n) => n.id === 'vulcan').trade.gives, hammer = MONSTERS.giant.loot.find((l) => l.base === 'lawhammer');
  const worth = (item) => { const b = info(item); return (b.min + b.max) / 2 + plusDamage(b, item.plus); };
  assert.ok(worth(axe) > worth(hammer) && worth(hammer) > worth({ base: 'daisyhammer', plus: 1 }));
  const { lost } = thrown('obsidianaxe', 5, 0.12);
  assert.ok(lost[3] > 0 && lost[4] === 0);

  const game = arena(), { hero } = game, wild = clearing(game);
  travel(game, { x: wild.x - 1, y: wild.y });
  game.monsters = [];
  const [foe, by, far] = [0, 1, 3].map((n) => Object.assign(spawn(game, 'giantbear', { x: wild.x + n, y: wild.y }, { state: 'hunt' }), { hp: 1e6, maxHp: 1e6 }));
  // It works for the other hand as well: here the axe is in the offhand, and a sword strikes.
  hero.gear = { weapon: make('longsword'), shield: structuredClone(axe) };
  refresh(hero);
  game.rng = () => 0.5;
  for (let n = 1; n <= 8; n++) {
    const was = [foe, by, far].map((m) => m.hp);
    heroStrike(game, foe, 0.001, hero.weapon, true);
    const all = n % 4 === 0;
    assert.equal(was[0] - foe.hp > 45, all);
    assert.equal(was[1] - by.hp, all ? 50 : 0);
    assert.equal(was[2] - far.hp, 0);
    assert.equal(foe.shards, n % 4);
  }
  assert.equal(by.shards, 2);
  for (let n = 0; n < 5; n++) lodge(game, by, true);
  assert.equal(by.shards, 3);
  assert.equal(1e6 - by.hp, 100);
});

test('the plain obsidian axe of older saves becomes Vulcan’s, tempering kept', () => {
  const now = (item) => { reglass(item); return item; };
  const { gives } = NPCS.find((n) => n.id === 'vulcan').trade;
  assert.deepEqual(now({ base: 'obsidianaxe' }), structuredClone(gives));
  assert.equal(now({ base: 'obsidianaxe', plus: 2, tempered: 2 }).plus, 8);
  assert.deepEqual(now({ ...gives, plus: 7 }), { ...gives, plus: 7 });
  const dire = now({ base: 'obsidianaxe', dire: true, plus: 9, up: { min: 30, max: 50 } });
  assert.deepEqual([dire.plus, dire.up.min, dire.mods.shards], [9, 30, 50]);
  assert.deepEqual(now({ base: 'returnaxe' }), { base: 'returnaxe' });
});
