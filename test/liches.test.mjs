// Larry and Harvey: a small room they never leave, towers nothing hurts, and no walking away.

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { hurt } from '../game/rules/combat.js';
import { createHero, rollStats } from '../game/rules/hero.js';
import { inRoom, roomOf } from '../game/rules/places.js';
import { createGame, spawn, travel, update } from '../game/rules/sim.js';
import { createWorld, distance, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea, rngFrom } from './bot.mjs';

const load = () => furnish(JSON.parse(readFileSync(AREA)));
const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const DT = 1 / 30;

function stage(at, seed = 1) {
  const hero = createHero({ name: 'Test', cls: 'martial', stats: rollStats('martial', () => 0.5) });
  const game = createGame(createWorld(load()), hero, { populate: false, rng: rngFrom(seed) });
  Object.assign(hero, { maxHp: 10000, hp: 10000, regen: 0 });
  const larry = spawn(game, 'larry', { x: 24, y: 621 }), harvey = spawn(game, 'harvey', { x: 28, y: 621 });
  travel(game, at);
  const run = (seconds, each = () => {}) => {
    for (let t = 0; t < seconds; t += DT) { game.calm = 0; hero.hp = Math.max(hero.hp, 5000); update(game, DT, { dx: 0, dy: 0 }); each(t); }
  };
  const towers = () => game.monsters.filter((m) => m.kind === 'lasertower' && m.hp > 0);
  return { game, hero, larry, harvey, run, towers };
}
const wake = (...all) => { for (const m of all) m.state = 'hunt'; };

test('the liches never leave their room, whatever they do', real, () => {
  for (let seed = 1; seed <= 4; seed++) {
    const { larry, harvey, run } = stage({ x: 26, y: 619 }, seed), room = roomOf(larry);
    assert.ok(room && roomOf(harvey));
    wake(larry, harvey);
    for (const m of [larry, harvey]) m.hp = m.maxHp * 0.3;
    run(25, () => { for (const m of [larry, harvey]) assert.ok(inRoom(m.to, room), `${m.kind} at ${m.to.x},${m.to.y}`); });
  }
});

test('two towers burn one part in a hundred each half second, until both liches are dead', real, () => {
  const { game, hero, larry, harvey, run, towers } = stage({ x: 26, y: 619 });
  wake(larry, harvey);
  for (const m of [larry, harvey]) m.stun = 1e6;
  run(2);
  assert.equal(towers().length, 2);
  const [tower] = towers();
  hurt(game, tower, 1e6);
  assert.ok(tower.hp > 0, 'nothing hurts a tower');
  hero.hp = 10000;
  run(5);
  const lost = 10000 - hero.hp;
  // Two towers, ten times each, at 100. What a hero's armour takes off is left out of it.
  assert.ok(lost > 1200 && lost <= 2300, `lost ${lost}`);
  larry.hp = 0;
  run(1);
  assert.equal(towers().length, 2, 'one lich is enough to keep them');
  harvey.hp = 0;
  run(1);
  assert.equal(towers().length, 0);
});

test('whoever they have seen is dragged in', real, () => {
  const { game, larry, harvey, run } = stage({ x: 25, y: 613 });
  wake(larry, harvey);
  let least = 99;
  run(5, () => { least = Math.min(least, distance(game.me.to, { x: 26, y: 620 })); });
  assert.ok(least <= 3, `came no nearer than ${least}`);
});

test('nobody is held for good: after a stun of theirs there is time to act', real, () => {
  const { game, larry, harvey, run } = stage({ x: 26, y: 619 }, 3);
  wake(larry, harvey);
  for (const m of [larry, harvey]) m.hp = m.maxHp * 0.3;
  let held = 0, all = 0;
  run(40, () => { all++; if (game.me.stun > 0 || game.me.shoved) held++; });
  assert.ok(held / all < 0.45, `held ${(held / all * 100).toFixed()}% of the time`);
});

test('a save from before wakes outside the new room, and brings the liches back for the one who asked', real, () => {
  const { game } = stage({ x: 26, y: 619 });
  const fallen = [['larry', 23], ['harvey', 28]].map(([kind, x]) => ({ kind, home: { x, y: 622 }, at: 900 }));
  for (const [id, up] of [['my5afu94izbdljdu', 2], ['someone', 0]]) {
    const old = JSON.parse(JSON.stringify({ ...toSave(game), layout: 7, pos: { x: 23, y: 622 }, fallen, fights: [] }));
    old.hero.id = id;
    const back = fromSave(load(), old), liches = (g) => g.monsters.filter((m) => m.kind === 'larry' || m.kind === 'harvey');
    assert.ok(!inRoom(back.me.to, [22, 616, 30, 624]));
    assert.equal(liches(back).length, up);
    assert.ok(liches(back).every((m) => m.hp === m.maxHp));
    assert.equal(liches(fromSave(load(), JSON.parse(JSON.stringify(toSave(back))))).length, up);
  }
});
