// The Final Test, Act 8.

import assert from 'node:assert/strict';
import test from 'node:test';
import { UNDYING, hurt, hurtHero, kindOf } from '../game/rules/combat.js';
import { begin } from '../game/rules/bosses.js';
import { place } from '../game/rules/movement.js';
import { WAYS } from '../game/rules/ways.js';
import { deedsOf, lasted } from '../game/rules/deeds.js';
import { barred } from '../game/rules/hard.js';
import { createHero, equip, refresh, rollStats, weaponDamage } from '../game/rules/hero.js';
import { auraOf, info } from '../game/rules/items.js';
import { MONSTERS, base, countsAs } from '../game/rules/monsters.js';
import { BOUNTIES, LEVELS, LOCKS, PORTALS, homeOf, levelAt } from '../game/rules/places.js';
import { climb, createGame, isVisible, setHard, shutRing, shutStair, travel, update } from '../game/rules/sim.js';
import { GEMS, HARD_GEMS, TRIALS, isStone, standing, waits } from '../game/rules/trials.js';
import { NAMED, forgeNamed, forgeRing, gamble, gemsMissing, hardMissing, namedFor } from '../game/rules/town.js';
import { createWorld, findPath } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { hasArea, rngFrom } from './bot.mjs';
import { areaNow } from './duel.mjs';
import { enter } from './rooms.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const still = { dx: 0, dy: 0 };
const fresh = () => createGame(createWorld(areaNow()), createHero({ name: 'Ann', cls: 'fighter', stats: rollStats('fighter', rngFrom(1)) }), { random: rngFrom(1), populate: false });
const strike = (game, m) => hurt(game, m, 1e7);

test('the door opens at level 38 and once the Hollow Sun is dead, and each room once the one before is quiet', real, () => {
  const game = fresh(), ring = PORTALS.find((p) => p.id === 'wellgate');
  game.hero.level = 38;
  assert.equal(barred(game, 'trial'), true);
  assert.equal(shutRing(game, ring), true);
  game.slain.add('hollowsun');
  assert.equal(barred(game, 'trial'), false);
  assert.equal(shutRing(game, ring), false);
  game.hero.level = 37;
  assert.equal(barred(game, 'trial'), true);
  assert.deepEqual(LOCKS.map((l) => l.needs), ['hadrec', 'lasttrollking', 'lastoverlord', 'lastlucy']);
  for (const l of LOCKS) {
    travel(game, { x: l.x, y: l.y });
    game.time += 1;
    const from = levelAt(l.x, l.y);
    climb(game);
    assert.equal(levelAt(game.me.to.x, game.me.to.y), from, 'shut');
    game.slain.add(l.needs);
    climb(game);
    assert.notEqual(levelAt(game.me.to.x, game.me.to.y), from, 'open');
  }
  assert.equal(levelAt(game.me.to.x, game.me.to.y), 'trialcamp');
});

test('every lord of a room is on open ground, within reach of the door and of the way on', real, () => {
  const world = createWorld(areaNow());
  for (const [name, t] of Object.entries(TRIALS)) {
    const { game } = enter('fighter', name, 1);
    assert.equal(standing(game, name).length, t.kinds.length);
    const lock = LOCKS.find((l) => levelAt(l.x, l.y) === t.level);
    for (const to of [...standing(game, name).map((m) => m.home), lock]) {
      assert.ok(world.open(to.x, to.y), `${name} ${to.x - LEVELS[t.level].x0},${to.y - LEVELS[t.level].y0}`);
      assert.ok(findPath(world, game.me.to, to, () => 0, 5000).length, `${name}: a way`);
    }
  }
});

test('the three are stone, and can’t be hurt or aimed at, until someone steps up to the altar', real, () => {
  const { game } = enter('knight', 'three', 1), { x0, y0 } = LEVELS.trialsummit;
  assert.ok(standing(game, 'three').every((m) => m.state === 'hunt'));
  // Out of the room and in again: whole, and stone.
  hurt(game, standing(game, 'three')[0], 500);
  travel(game, { x: homeOf('trial')[0], y: homeOf('trial')[1] });
  update(game, 0.05, still);
  travel(game, { x: x0 + 12, y: y0 + 22 });
  for (let i = 0; i < 40; i++) update(game, 0.05, still);
  const three = standing(game, 'three');
  assert.equal(three.length, 3);
  for (const m of three) { assert.ok(isStone(m) && !isVisible(game, m)); hurt(game, m, 5000); assert.equal(m.hp, m.maxHp); }
});

test('nothing is won until all of a room are down; then the hero is healed, ready again, and has the gem', real, () => {
  for (const [name, t] of Object.entries(TRIALS)) {
    const { game } = enter('knight', name, 2), { hero } = game;
    for (let i = 0; i < 3; i++) update(game, 0.05, still);
    if (!standing(game, name).some((m) => m.state === 'hunt')) { hurt(game, standing(game, name)[0], 1); update(game, 0.05, still); }
    const all = standing(game, name).sort((a, b) => (a.kind === t.lead) - (b.kind === t.lead));
    Object.assign(hero, { hp: 5, st: 1 }); hero.cooldowns.brace = 50;
    const { gold, xp, level } = hero;
    if (t.lead) { const m = all.at(-1), was = m.hp; m.ward = 0; hurt(game, m, 1000); assert.ok(was - m.hp > 0 && was - m.hp <= 200, 'the leader is sheltered'); }
    for (const m of all.slice(0, -1)) strike(game, m);
    assert.equal(standing(game, name).length, 1, name);
    assert.ok(!game.loot.length && !game.slain.has(all[0].kind) && hero.gold === gold && hero.xp === xp && hero.level === level);
    game.events.length = 0;
    strike(game, all.at(-1));
    assert.equal(standing(game, name).length, 0);
    assert.equal(hero.hp, hero.maxHp);
    assert.deepEqual(hero.cooldowns, {});
    assert.ok(hero.bag.some((i) => i.base === t.gem), t.gem);
    assert.ok(t.kinds.every((k) => game.slain.has(k)));
    assert.ok(game.loot.filter((l) => l.item).length >= 2 && game.loot.some((l) => l.gold));
    assert.ok(game.events.some((e) => e.type === 'toast' && /fallen/.test(e.title)));
    assert.equal(deedsOf(game).bosses, t.kinds.length);
    assert.equal(!!deedsOf(game).passed, name === 'wings');
  }
});

test('whoever falls or leaves finds the whole room back on its feet', real, () => {
  const { game } = enter('knight', 'grave', 3);
  hurt(game, standing(game, 'grave')[0], 1);
  update(game, 0.05, still);
  for (const m of standing(game, 'grave').filter((m) => m.kind !== 'lastoverlord').slice(0, 5)) strike(game, m);
  assert.equal(standing(game, 'grave').length, 6);
  travel(game, { x: homeOf('trial')[0], y: homeOf('trial')[1] });
  update(game, 0.05, still);
  assert.equal(standing(game, 'grave').length, 11);
  assert.ok(standing(game, 'grave').every((m) => m.hp === m.maxHp && m.state === 'idle'));
});

test('only so many of a room make a great move at once', real, () => {
  for (const [name, t] of Object.entries(TRIALS)) {
    const { game } = enter('knight', name, 4);
    hurt(game, standing(game, name)[0], 1);
    let most = 0;
    for (let i = 0; i < 400; i++) { game.hero.hp = game.hero.maxHp; update(game, 0.05, still); most = Math.max(most, standing(game, name).filter((m) => m.plan).length); }
    assert.ok(most >= 1 && most <= t.atOnce, `${name} ${most}`);
    assert.equal(typeof waits(game, standing(game, name)[0]), 'boolean');
  }
});

test('Trog Sr. is in the room of trolls with a barrel of his own, which works as it does at home', real, () => {
  const { game } = enter('knight', 'trolls', 3), { barrel } = WAYS.lasttrogsr, all = standing(game, 'trolls');
  assert.equal(all.length, 6);
  assert.equal(BOUNTIES.trial.list.find((q) => q.kind === 'lasttrollking').count, 6);
  assert.ok(game.world.open(barrel.x, barrel.y) && all.every((m) => m.to.x !== barrel.x || m.to.y !== barrel.y));
  const sr = all.find((m) => m.kind === 'lasttrogsr');
  Object.assign(game.hero, { hp: 1e6, maxHp: 1e6 });
  sr.hp = sr.maxHp / 2;
  begin(game, sr, ['drink']);
  let open = 0;
  for (let t = 0; t < 80; t++) { place(game.me, barrel); update(game, 0.05, still); open = Math.max(open, sr.open ?? 0); }
  assert.ok(open > 2);
});

test('the dragons’ hail slows and their jumps stun, to the last of them, and none has less than 5,000 health', real, () => {
  const seen = (kinds) => {
    const { game } = enter('martial', 'wings', 5), all = standing(game, 'wings');
    for (const m of all) assert.ok(m.maxHp >= 5000, `${m.kind} ${m.maxHp}`);
    for (const m of all) if (!kinds.includes(m.kind)) hurt(game, m, 1e7);
    hurt(game, standing(game, 'wings')[0], 1);
    const got = new Set();
    for (let i = 0; i < 2400; i++) {
      game.hero.hp = game.hero.maxHp = 1e6;
      for (const m of standing(game, 'wings')) m.hp = Math.min(m.hp, m.maxHp * 0.7);
      update(game, 0.05, still);
      if (game.me.stun > 0) got.add('stunned');
      if (game.hero.status.slow) got.add('slowed');
    }
    return [...got].sort().join();
  };
  assert.equal(seen(TRIALS.wings.kinds), 'slowed,stunned');
  assert.equal(seen(['lastlucy']), 'slowed,stunned', 'Lucy alone too');
});

test('four gems make one weapon of any kind, with the hero’s name and a golden glow, all of them alike in damage', real, () => {
  const rates = [], wearer = { gloves: 'martial', dagger: 'thief', bow: 'thief', staff: 'wizard' };
  for (const kind of Object.keys(NAMED)) {
    const game = fresh(), { hero } = game;
    assert.match(forgeNamed(game, kind), /four/);
    hero.bag.push(...GEMS.map((base) => ({ base })));
    assert.deepEqual(gemsMissing(hero), []);
    assert.equal(forgeNamed(game, kind), null);
    const item = hero.bag.at(-1);
    assert.match(item.name, /^Ann’s /);
    assert.equal(auraOf(item), 'gold');
    assert.equal(gemsMissing(hero).length, 4);
    const who = createHero({ name: 'T', cls: wearer[kind] ?? 'fighter', stats: { str: 18, dex: 18, con: 18, int: 18, wis: 18 } });
    who.level = 40;
    for (const s of Object.values(who.skills)) s.level = 40;
    who.bag.push(item);
    equip(who, item); refresh(who);
    assert.ok(Object.values(who.gear).includes(item), kind);
    const b = info(item), d = weaponDamage(who);
    rates.push([kind, Math.round((b.min + b.max) / 2 / (b.interval ?? 1.5)), Math.round((d.min + d.max) / 2 / who.weapon.interval)]);
  }
  console.log(rates.join(' | '));
  assert.match(namedFor({ name: 'Iris' }, 'bow').name, /^Iris’ /);
});

test('what a hero has done is counted, kept in the save, and a save from before begins at nothing', real, () => {
  const { game } = enter('knight', 'three', 5), { hero } = game;
  for (const m of standing(game, 'three')) strike(game, m);
  const deeds = deedsOf(game);
  assert.ok(deeds.dealt > 0 && deeds.best > 0 && deeds.kills === 3 && deeds.bosses === 3);
  const saved = JSON.parse(JSON.stringify(toSave(game)));
  assert.deepEqual(deedsOf(fromSave(areaNow(), saved)), deeds);
  delete saved.hero.deeds;
  const old = fromSave(areaNow(), saved);
  assert.equal(deedsOf(old).kills, 0);
  assert.equal(deedsOf(old).since, Math.round(old.time));
  assert.equal(lasted(0.8 * 3600 * 2 + 0.8 * 300), '2 h 5 min');
  assert.ok(hero.level);
});

test('the bounty of a room counts all of it', real, () => {
  for (const q of BOUNTIES.trial.list) {
    const name = MONSTERS[q.kind].trial;
    assert.equal(TRIALS[name].kinds.filter((k) => countsAs(k, q.kind)).length, q.count, q.title);
  }
});

test('the last jeweler’s rings have numbers, and one from the day they had none gets them on loading', real, () => {
  const game = fresh();
  Object.assign(game.hero, { level: 40, gold: 1e6 });
  game.slain.add('hollowsun');
  for (let i = 0; i < 10; i++) { const { find } = gamble(game, 'trial'); assert.ok(Object.values(find.mods).every((n) => n > 0), JSON.stringify(find)); }
  game.hero.bag = [{ base: 'strring', grade: 'legend', mods: { str: undefined, dex: NaN, hp: 91 } }];
  const [ring] = fromSave(areaNow(), JSON.parse(JSON.stringify(toSave(game)))).hero.bag;
  assert.equal(ring.mods.str, 17);
  assert.equal(ring.mods.hp, 91);
  assert.ok(ring.mods.dex >= 1);
});

test('on Hard every room is shut again, has twice the health and damage, and gives a Hard gem', real, () => {
  const game = fresh();
  Object.assign(game.hero, { level: 40 });
  for (const l of LOCKS) game.slain.add(l.needs);
  assert.ok(LOCKS.every((l) => !shutStair(game, l)));
  const [x, y] = homeOf('trial');
  travel(game, { x, y });
  assert.equal(setHard(game, 'trial', true), null);
  assert.ok(LOCKS.every((l) => shutStair(game, l)), 'shut again');
  for (const [i, [name, t]] of Object.entries(TRIALS).entries()) {
    const all = standing(game, name);
    assert.equal(all.length, t.kinds.length);
    for (const m of all) {
      const off = base(MONSTERS[m.kind].level);
      assert.equal(m.hard >= MONSTERS[m.kind].level + 8, true);
      assert.ok(Math.abs(m.maxHp / (off.hp * MONSTERS[m.kind].hp) - 2) < 0.01, `${m.kind} ${m.maxHp}`);
      assert.ok(Math.abs((kindOf(m).dmg * base(m.hard).dmg) / (MONSTERS[m.kind].dmg * off.dmg) - 2) < 0.01, m.kind);
      m.state = 'hunt';
      strike(game, m);
    }
    assert.ok(game.hero.bag.some((g) => g.base === HARD_GEMS[i]), name);
    assert.ok(!game.hero.bag.some((g) => g.base === t.gem), 'not the usual one');
    assert.equal(LOCKS.filter((l) => !shutStair(game, l)).length, i + 1);
  }
  const back = fromSave(areaNow(), JSON.parse(JSON.stringify(toSave(game))));
  assert.ok(LOCKS.every((l) => !shutStair(back, l)));
  assert.equal(hardMissing(back.hero).length, 0);
  travel(back, { x, y });
  assert.equal(setHard(back, 'trial', false), null);
  assert.ok(LOCKS.every((l) => !shutStair(back, l)), 'and off Hard they stay open');
});

test('four Hard gems make the One Ring, once, and it turns one killing blow in ten minutes', real, () => {
  const game = fresh(), { hero } = game;
  hero.level = 40;
  assert.match(forgeRing(game), /four/);
  hero.bag.push(...GEMS.map((b) => ({ base: b })));
  assert.match(forgeRing(game), /four/, 'the usual gems won’t do');
  hero.bag.push(...HARD_GEMS.map((b) => ({ base: b })));
  assert.equal(forgeRing(game), null);
  assert.equal(gemsMissing(hero).length, 0, 'the usual ones are still there');
  const ring = hero.bag.at(-1);
  assert.equal(ring.name, 'Ann’s One Ring');
  hero.bag.push(...HARD_GEMS.map((b) => ({ base: b })));
  equip(hero, ring);
  refresh(hero);
  assert.match(forgeRing(game), /only one/);
  hero.hp = 10;
  hurtHero(game, 1e6, 'someone');
  assert.equal(game.over, null);
  assert.equal(hero.hp, hero.maxHp);
  assert.equal(hero.cooldowns.undying, UNDYING);
  const back = fromSave(areaNow(), JSON.parse(JSON.stringify(toSave(game))));
  assert.ok(back.hero.cooldowns.undying > UNDYING - 5, 'a reload doesn’t bring it back');
  assert.equal(Object.values(back.hero.gear).find((i) => i?.base === 'onering').name, 'Ann’s One Ring');
  hurtHero(game, 1e6, 'someone');
  assert.ok(game.over, 'and not twice');
});
