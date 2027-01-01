// Hard mode: when it opens, what it changes and what it leaves alone.

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { FIGHTS, begin, fightOf } from '../game/rules/bosses.js';
import { hurt, kindOf } from '../game/rules/combat.js';
import { barred, dire, floorOf, hardKind, hardLevel, lordOf, lordsOf } from '../game/rules/hard.js';
import { addToBag, createHero, gainXp, refresh, rollStats, xpFor } from '../game/rules/hero.js';
import { BASES, info, itemName, make, makeRing, mods } from '../game/rules/items.js';
import { TEMPER, spoils, temper } from '../game/rules/loot.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { BOSSES, BOUNTIES, homeOf, landAt } from '../game/rules/places.js';
import { createGame, setHard, travel, update } from '../game/rules/sim.js';
import { WAYS } from '../game/rules/ways.js';
import { createWorld, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea, rngFrom } from './bot.mjs';
import { dodger, meet } from './duel.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const area = () => furnish(JSON.parse(readFileSync(AREA)));
function setup({ level = 20, slain = ['dragon'], ...more } = {}) {
  const rng = rngFrom(3), hero = createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rng) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  const game = createGame(createWorld(area()), hero, { random: rng, ...more });
  for (const k of slain) game.slain.add(k);
  return game;
}
const lord = (game, kind) => game.monsters.find((m) => m.kind === kind);
const of = (game, land) => game.monsters.filter((m) => landAt(m.home.x, m.home.y) === land);

test('it opens in a land once its last lord has fallen, and changes only that land', real, () => {
  const game = setup({ slain: [] });
  assert.match(setHard(game, 'kesmai', true), /Daisy/);
  assert.ok(!game.hard.kesmai);
  game.slain.add('dragon');
  const before = of(game, 'leng').map((m) => m.maxHp), count = of(game, 'kesmai').length;
  assert.equal(setHard(game, 'kesmai', true), null);
  assert.ok(of(game, 'kesmai').every((m) => m.hard > MONSTERS[m.kind].level && kindOf(m).level === m.hard));
  assert.equal(of(game, 'kesmai').length, count);
  assert.deepEqual(of(game, 'leng').map((m) => m.maxHp), before);
  assert.equal(lord(game, 'dragon').hard, 28);
  assert.equal(setHard(game, 'kesmai', false), null);
  assert.ok(game.monsters.every((m) => !m.hard && kindOf(m) === MONSTERS[m.kind]));
});

test('a land opens at its level, or once the act before it is beaten', real, () => {
  const game = setup({ level: 20, slain: [] });
  for (const [land, before] of [['underkingdom', 'axe'], ['ouradh', 'rift']]) {
    assert.ok(game.hero.level < floorOf[land]);
    assert.equal(barred(game, land), true);
    game.slain.add(lordOf(before));
    assert.equal(barred(game, land), false);
  }
  game.slain.add(lordOf('ouradh'));
  assert.equal(barred(game, 'trial'), true); // the last one keeps its level
});

test('it can’t be switched in the wild of the same land', real, () => {
  const game = setup();
  travel(game, { x: 60, y: 20 });
  assert.match(setHard(game, 'kesmai', true), /town/);
  travel(game, { x: homeOf('leng')[0], y: homeOf('leng')[1] });
  assert.equal(setHard(game, 'kesmai', true), null);
});

test('a lord killed stays dead on its own side only, so switching brings nobody back sooner', real, () => {
  const game = setup();
  hurt(game, lord(game, 'trog'), 1e9);
  update(game, 0.05, { dx: 0, dy: 0 });
  const there = (on) => { setHard(game, 'kesmai', on); update(game, 0.05, { dx: 0, dy: 0 }); return !!lord(game, 'trog'); };
  assert.ok(there(true));
  assert.ok(!there(false));
  there(true);
  hurt(game, lord(game, 'trog'), 1e9);
  assert.deepEqual([...game.hardSlain], ['trog']);
  assert.ok(!there(false) && !there(true));
  game.time += 1300;
  update(game, 0.05, { dx: 0, dy: 0 });
  assert.equal(lord(game, 'trog').hard, hardLevel('trog', 'kesmai', game.hero.level));
  assert.ok(there(false));
  assert.equal(game.monsters.filter((m) => m.kind === 'trog').length, 1);
});

test('the creatures of a land on Hard keep up with the hero', real, () => {
  const game = setup();
  setHard(game, 'kesmai', true);
  while (game.hero.level < 30) gainXp(game.hero, xpFor(game.hero.level));
  travel(game, { x: homeOf('leng')[0], y: homeOf('leng')[1] });
  travel(game, { x: 32, y: 18 });
  assert.equal(lord(game, 'dragon').hard, 38);
  assert.equal(lord(game, 'dragon').hp, lord(game, 'dragon').maxHp);
});

test('nobody is weaker on Hard than off it, at any level of the hero', () => {
  for (const [land, lords] of Object.entries(lordsOf)) for (const kind of lords) for (let hero = 3; hero <= 40; hero++) {
    const at = hardLevel(kind, land, hero);
    assert.ok(at >= MONSTERS[kind].level + 8 && at <= Math.max(48, MONSTERS[kind].level + 10), `${kind} ${at}`);
    const { hp, dmg } = hardKind(kind, at);
    if (MONSTERS[kind].trial) continue; // twice, all told: see trial.test.mjs
    assert.ok(hp >= MONSTERS[kind].hp * 2 && dmg === MONSTERS[kind].dmg * 2, kind);
  }
  assert.deepEqual(Object.keys(BOUNTIES).map(lordOf), ['dragon', 'vlad', 'wendy', 'asmodeus', 'overlord', 'lucy', 'hollowsun', 'lastlucy']);
});

test('a save keeps it, and saves from before it load as they were', real, () => {
  const game = setup();
  setHard(game, 'kesmai', true);
  hurt(game, lord(game, 'trog'), 1e9);
  const save = JSON.parse(JSON.stringify(toSave(game))), back = fromSave(area(), save);
  assert.ok(back.hard.kesmai && back.hardSlain.has('trog') && lord(back, 'dragon').hard);
  delete save.hard;
  delete save.hardSlain;
  const old = fromSave(area(), save);
  assert.ok(old.monsters.every((m) => !m.hard) && !old.hardSlain.size);
});

test('each lord has one move more on Hard, and it can be got away from', real, () => {
  const loose = ['rings', 'wheel'];
  for (const { kind } of BOSSES.filter((b, i) => BOSSES.findIndex((o) => o.kind === b.kind) === i)) {
    const acts = fightOf({ kind, hard: 37 }).acts;
    acts.forEach((a, i) => assert.equal(a.moves.length, FIGHTS[kind].acts[i].moves.length + 1));
    const move = acts[0].moves.at(-1);
    assert.ok(!FIGHTS[kind].acts[0].moves.some(([name]) => name === move[0]), kind);
    let hits = 0;
    for (const seed of [1, 2, 3]) {
      const { game, boss } = meet('knight', kind, seed, 35, true), { hero } = game, away = dodger(game);
      assert.ok(boss.hard);
      Object.assign(hero, { hp: 1e6, maxHp: 1e6, regen: 0 });
      game.monsters = [boss];
      game.near = null;
      Object.assign(boss, { state: 'hunt', calling: 99 });
      begin(game, boss, move);
      let step = null, lost = 0;
      for (let n = 0; n < 180; n++) {
        Object.assign(boss, { special: 99, swing: 99, ram: 99, net: 99 });
        Object.assign(game, { storm: 99, chill: 0, calm: 0, target: null, order: null, swing: 99 });
        for (const z of game.zones) if (z.gale) z.damage = 1; game.perils = game.perils.filter((p) => p.type !== 'saw'); for (const m of game.monsters) if (m.kind === 'lasertower') m.wait = 9; // the storm that some stand in is no move
        const before = hero.hp, now = away();
        if (n % 3 === 0) step = now;
        update(game, 1 / 20, step ?? { dx: 0, dy: 0 });
        lost += Math.max(0, before - hero.hp);
      }
      if (lost > (WAYS[kind]?.gale ? 10 : 0)) hits++;
    }
    assert.ok(hits <= (loose.includes(move[0]) ? 2 : 1), `${kind}, ${move[0]}: ${hits} of 3`);
  }
});

test('a lord on Hard always leaves a potion, and its find is dire and better than the same thing was', () => {
  const rng = rngFrom(5), hero = createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rng) });
  hero.level = 35;
  let gear = 0;
  for (const kind of Object.values(lordsOf).flat()) for (let n = 0; n < 5; n++) {
    const got = spoils({ hero, rng }, hardKind(kind, 36)).filter((d) => d.item).map((d) => d.item);
    assert.equal(got.filter((i) => i.base === 'temper').length, 1, kind);
    for (const i of got.filter((g) => g.dire)) {
      gear++;
      const b = info(i), was = BASES[i.base];
      assert.match(itemName(i), /^Dire /);
      assert.ok(!was.ac || b.ac >= was.ac);
      assert.ok(!was.max || b.max > was.max);
    }
  }
  assert.ok(gear > 120);
});

test('dire things keep what they were, and take ten potions', () => {
  const rng = rngFrom(1), hero = createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rng) });
  const helm = dire({ base: 'dragonhelm', plus: 6, name: 'Crown', mods: { str: 3, fire: 30 } }, 37, rng, 24);
  assert.ok(info(helm).ac > BASES.cloudhelm.ac && mods(helm).str > 3 && mods(helm).fire <= 60 && helm.plus >= 7);
  assert.equal(itemName(dire(makeRing('strring', 'plain', 1), 20, rng)), 'Dire strength ring +5');
  assert.deepEqual(dire(make('drakepotion'), 37, rng), make('drakepotion'));
  addToBag(hero, helm);
  addToBag(hero, make('temper', 12));
  const mine = hero.bag.find((i) => i.dire), plus = mine.plus;
  refresh(hero);
  for (let n = 0; n < TEMPER.dire; n++) assert.equal(temper({ hero }, mine), null);
  assert.match(temper({ hero }, mine), /10 potions/);
  assert.equal(mine.plus, plus + 10);
  assert.ok(info(JSON.parse(JSON.stringify(mine))).ac === info(mine).ac);
});
