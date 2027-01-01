// Oakvael's lesser venom, its harder blows, and the steeper levels.

import assert from 'node:assert/strict';
import test from 'node:test';
import { cure, envenom, legs, slowHero } from '../game/rules/combat.js';
import { createHero, doubled, gainXp, refresh, rollStats, shortXp, steepen, totalXp, xpFor } from '../game/rules/hero.js';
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

test('levels take more from 10 on: 19% more each up to 18, and that much after', () => {
  const over = (l) => xpFor(l) / doubled(l);
  assert.equal(xpFor(9), 1600 * 2 ** 6);
  for (let l = 10; l <= 18; l++) assert.ok(Math.abs(over(l) - 1.1 * 1.19 ** (l - 9)) < 1e-5);
  for (let l = 19; l <= 40; l++) assert.ok(Math.abs(over(l) - over(18)) < 1e-5);
});

// What Reed's hunter had earned: level 14 on the way into Leng, and on the way into Oakvael
// 279,343,005, which was level 20. They asked for 13 and 18.
test('the play that led to 14 and 20 leads to 13 and 18', () => {
  const levelFor = (all) => { let l = 3; while (totalXp({ level: l + 1, xp: 0 }) <= all) l++; return l; };
  assert.equal(levelFor(1600 * (1 + 127) + 1.1 * 1600 * (2 ** 11 - 2 ** 7)), 13);
  assert.equal(levelFor(279343005), 18);
});

const at = (level, share, cls = 'martial') => {
  const hero = createHero({ name: 'Ma', cls, stats: rollStats(cls, () => 0.5) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  hero.xp = Math.round(doubled(level) * share);
  return hero;
};

test('older heroes keep level and progress, whichever table they come from', () => {
  for (const [from, by] of [[1, 1], [2, 1.1]]) for (const level of [10, 14, 20, 39]) {
    const kept = at(level, 0.4 * by);
    const { stats } = structuredClone(kept);
    steepen(kept, from);
    assert.equal(kept.level, level);
    assert.deepEqual(kept.stats, stats);
    assert.ok(Math.abs(kept.xp / xpFor(level) - 0.4) < 1e-5);
  }
  const low = at(9, 0.5);
  steepen(low, 2);
  assert.equal(low.xp, doubled(9) / 2);
});

test('the one counted again gets the level their experience gave on the second table', () => {
  for (const [level, share, then, left] of [[20, 0.47, 20, 0.336], [20, 0.05, 19, 0.91], [21, 0.05, 20, 0.91], [9, 0.5, 9, 0.5]]) {
    const hero = Object.assign(at(level, share), { id: 'my5afu94izbdljdu' });
    steepen(hero, 1);
    assert.equal(hero.level, then);
    assert.deepEqual(hero.stats, at(then, 0).stats);
    assert.ok(Math.abs(hero.xp / xpFor(then) - left) < 0.01, String(hero.xp / xpFor(then)));
  }
});

test('Huntz gets the level of all they earned, with what came after the third table', () => {
  const count = (from, level, xp) => {
    const hero = Object.assign(at(level, 0, 'hunter'), { id: 'mybyhl3fmxpd16u9', xp });
    steepen(hero, from);
    assert.deepEqual(hero.stats, at(hero.level, 0, 'hunter').stats);
    return hero;
  };
  const before = count(2, 20, 48676765), after = count(3, 20, 232940155);
  assert.equal(before.level, 18);
  assert.equal(totalXp(before), 279343005);
  assert.deepEqual(after, { ...before });
  assert.equal(totalXp(count(3, 20, 232940155 + 5e6)), 279343005 + 5e6);
  assert.equal(totalXp(count(3, 21, 1000)), 279343005 + xpFor(20) - 232940155 + 1000);
  assert.equal(totalXp(count(3, 20, 1000)), 279343005); // a death since then costs nothing more
  const done = count(4, 20, 1000);
  assert.deepEqual([done.level, done.xp], [20, 1000]);
});

test('an older save is changed once only', real, () => {
  const area = load();
  const save = (id, share, ladder) => {
    const hero = Object.assign(at(20, share), { id });
    refresh(hero);
    return { ...JSON.parse(JSON.stringify(toSave(createGame(createWorld(area), hero, { populate: false })))), ladder };
  };
  const ma = fromSave(area, save('my5afu94izbdljdu', 0.05));
  assert.equal(ma.hero.level, 19);
  assert.ok(ma.hero.maxHp < 1000 && ma.hero.hp <= ma.hero.maxHp);
  for (const [id, ladder, share] of [['someone', undefined, 0.05], ['someone', 2, 0.055], ['my5afu94izbdljdu', 2, 0.055]]) {
    const now = fromSave(area, save(id, share, ladder));
    assert.equal(now.hero.level, 20);
    assert.ok(Math.abs(now.hero.xp / xpFor(20) - 0.05) < 1e-5);
    const again = fromSave(area, JSON.parse(JSON.stringify(toSave(now))));
    assert.deepEqual([again.hero.level, again.hero.xp], [now.hero.level, now.hero.xp]);
  }
});

test('the message log shortens experience', () => {
  assert.deepEqual([950, 1000, 12345, 999949, 999950, 1966080, 45.6e6, 999.96e6, 3e12].map(shortXp),
    ['950', '1.0k', '12.3k', '999.9k', '1.0M', '2.0M', '45.6M', '1.0B', '3.0T']);
});
