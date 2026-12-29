// Oakvael's lesser venom, its harder blows, and the steeper levels.

import assert from 'node:assert/strict';
import test from 'node:test';
import { cure, envenom, legs, slowHero } from '../game/rules/combat.js';
import { createHero, gainXp, refresh, rollStats, shortXp, steepen, totalXp, xpFor } from '../game/rules/hero.js';
import { MONSTERS, OAKVAEL } from '../game/rules/monsters.js';
import { BOSSES, SPAWNS, landAt } from '../game/rules/places.js';
import { createGame, spawn, update } from '../game/rules/sim.js';
import { createWorld, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea } from './bot.mjs';
import { readFileSync } from 'node:fs';

const load = () => furnish(JSON.parse(readFileSync(AREA)));
const real = { skip: hasArea() ? false : 'needs game/area, see README' };

function stage() {
  const hero = createHero({ name: 'Test', cls: 'fighter', stats: rollStats('fighter', () => 0.5) });
  const game = createGame(createWorld(load()), hero, { populate: false });
  Object.assign(hero, { maxHp: 1000, hp: 1000, regen: 0 });
  const run = (seconds) => {
    const was = hero.hp;
    for (let t = 0; t < seconds * 20; t++) { game.calm = 0; update(game, 1 / 20, { dx: 0, dy: 0 }); }
    return was - hero.hp;
  };
  const by = (kind) => ({ kind, to: { ...game.me.to }, hp: 1 });
  return { game, hero, run, by };
}

test('small spiders and scorpions: 5% a second for six seconds, half speed, one at a time', real, () => {
  for (const kind of ['cityspider', 'scorpion']) {
    const { game, hero, run, by } = stage();
    envenom(game, by(kind));
    assert.equal(legs(hero), 0.5);
    assert.equal(run(2.5), 100);
    envenom(game, by(kind));
    envenom(game, by('scorpion'));
    assert.equal(run(9), 300, kind);
    assert.equal(legs(hero), 1);
    hero.poisonproof = 50;
    envenom(game, by(kind));
    assert.ok(hero.status.drag <= 3);
    assert.equal(run(9), 150);
    hero.poisonproof = 0;
    envenom(game, by(kind));
    cure(hero);
    assert.equal(legs(hero), 1);
    assert.equal(run(2), 0);
  }
});

test('a lesser venom never weakens or prolongs a lord’s, and a lord’s takes its place', real, () => {
  const { game, hero, run, by } = stage();
  envenom(game, by('scorpion'));
  envenom(game, by('cecil'));
  assert.equal(legs(hero), 0.3);
  run(3);
  envenom(game, by('scorpion'));
  assert.ok(hero.status.poison < 3.1);
  assert.equal(hero.poison, 100);
  slowHero(hero, 1);
  assert.equal(legs(hero), 0.3);
});

test('all who live in Oakvael but its bosses hit harder, and nobody else', () => {
  const land = (kind) => landAt(...kind);
  const here = new Set(SPAWNS.filter((s) => landAt(s.box[0], s.box[1]) === 'oakvael').flatMap((s) => s.kinds.map(([k]) => k)));
  for (const b of BOSSES.filter((o) => land(o.at) === 'oakvael')) for (const k of [b.kind, b.guards?.[0], MONSTERS[b.kind].calls?.kind]) if (k && !MONSTERS[k].boss) here.add(k);
  assert.deepEqual([...OAKVAEL].sort(), [...here].sort());
  for (const s of SPAWNS) if (landAt(s.box[0], s.box[1]) !== 'oakvael') for (const [k] of s.kinds) assert.ok(!here.has(k), k);
  assert.ok(Math.abs(MONSTERS.caverntroll.dmg - 1.1 * 1.15) < 1e-9);
});

test('levels from 10 on take a tenth more', () => {
  assert.equal(xpFor(9), 1600 * 2 ** 6);
  for (let l = 10; l <= 40; l++) assert.ok(Math.abs(xpFor(l) / (1600 * 2 ** (l - 3)) - 1.1) < 1e-6);
});

const at = (level, share, cls = 'martial') => {
  const hero = createHero({ name: 'Ma', cls, stats: rollStats(cls, () => 0.5) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  hero.xp = Math.round(1600 * 2 ** (level - 3) * share);
  return hero;
};

test('older heroes keep level and progress; one counted again keeps all their experience', () => {
  const kept = at(20, 0.4);
  steepen(kept, false);
  assert.equal(kept.level, 20);
  assert.ok(Math.abs(kept.xp / xpFor(20) - 0.4) < 1e-6);
  for (const [level, share, then] of [[20, 0.47, 20], [20, 0.05, 19], [21, 0.05, 20], [9, 0.5, 9], [10, 0.2, 10]]) {
    const hero = at(level, share), all = 1600 * 2 ** (level - 3) + hero.xp;
    steepen(hero, true);
    assert.equal(hero.level, then);
    assert.equal(totalXp(hero), all);
    assert.deepEqual(hero.stats, at(then, 0).stats);
    assert.ok(hero.xp >= 0 && hero.xp < xpFor(hero.level));
  }
});

test('an older save is counted again once only', real, () => {
  const area = load();
  const save = (id, share) => {
    const hero = Object.assign(at(20, share), { id });
    refresh(hero);
    const { ladder: _, ...old } = JSON.parse(JSON.stringify(toSave(createGame(createWorld(area), hero, { populate: false }))));
    return old;
  };
  const ma = fromSave(area, save('my5afu94izbdljdu', 0.05));
  assert.equal(ma.hero.level, 19);
  assert.ok(ma.hero.maxHp < 1000 && ma.hero.hp <= ma.hero.maxHp);
  const again = fromSave(area, JSON.parse(JSON.stringify(toSave(ma))));
  assert.deepEqual([again.hero.level, again.hero.xp], [ma.hero.level, ma.hero.xp]);
  const other = fromSave(area, save('someone', 0.05));
  assert.equal(other.hero.level, 20);
  assert.ok(Math.abs(other.hero.xp / xpFor(20) - 0.05) < 1e-6);
});

test('the message log shortens experience', () => {
  assert.deepEqual([950, 1000, 12345, 999949, 999950, 1966080, 45.6e6, 999.96e6, 3e12].map(shortXp),
    ['950', '1.0k', '12.3k', '999.9k', '1.0M', '2.0M', '45.6M', '1.0B', '3.0T']);
});
