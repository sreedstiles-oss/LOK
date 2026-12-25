import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHero, equip, gainXp, rollStats, unequip } from '../game/rules/hero.js';
import { hurtHero } from '../game/rules/combat.js';
import { CLASSES } from '../game/rules/classes.js';
import { make } from '../game/rules/items.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { isMoving, position } from '../game/rules/movement.js';
import { BOSSES, LINKS, NPCS, PORTALS, QUESTS, SPAWNS, levelAt } from '../game/rules/places.js';
import { attack, createGame, finishQuest, questReady, reach, rise, spawn, takeQuest, travel, update, use, walkTo } from '../game/rules/sim.js';
import { buy, sell, stock } from '../game/rules/town.js';
import { createWorld, findPath } from '../game/rules/world.js';
import { fromSave, readable, toSave } from '../game/save.js';
import { AREA, hasArea, play, rngFrom } from './bot.mjs';

const TILES = {
  1: { name: 'Floor', order: 0 },
  2: { name: 'Wall', order: 4, solid: true },
  3: { name: 'Door (Closed)', order: 5, opensTo: 4 },
  4: { name: 'Door (Open)', order: 1 },
  5: { name: 'Water', order: 0, solid: true },
  6: { name: 'Secret Door', order: 4, solid: true, foundAs: 4 },
};
const STACKS = { '.': 0, '#': 1, '+': 2, '~': 3, '?': 4 };
const areaOf = (rows) => ({
  width: rows[0].length, height: rows.length, tiles: TILES, stacks: [[1], [1, 2], [1, 3], [5], [1, 6]],
  cells: rows.map((r) => [...r].map((c) => STACKS[c])),
});

function setup(rows, at, cls = 'fighter') {
  const rng = rngFrom(1);
  const world = createWorld(areaOf(rows), []);
  const hero = createHero({ name: 'Test', cls, stats: rollStats(cls, rng) });
  return { world, hero, game: createGame(world, hero, { at, random: rng, populate: false }) };
}
const run = (game, seconds, input = {}, dt = 1 / 60) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) update(game, dt, { dx: 0, dy: 0, ...input });
};

test('walking covers the same ground at any frame rate, with no stop between cells', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
    const { game } = setup(['....................'], [0, 0]);
    run(game, 2, { dx: 1 }, dt);
    assert.ok(Math.abs(position(game.me).x - 10) < 1e-6);
  }
});

test('walls stop the hero and diagonals slide along them', () => {
  const { game } = setup(['#####', '....#'], [0, 1]);
  run(game, 2, { dx: 1, dy: -1 });
  assert.deepEqual(position(game.me), { x: 3, y: 1 });
});

test('nobody cuts the corner between two walls', () => {
  assert.equal(setup(['.#', '#.'], [0, 0]).world.canStep(0, 0, 1, 1), false);
});

test('turning back takes effect in the middle of a step', () => {
  const { game } = setup(['...'], [0, 0]);
  run(game, 0.1, { dx: 1 });
  const before = position(game.me).x;
  run(game, 0.05, { dx: -1 });
  assert.ok(position(game.me).x < before);
});

test('a click walks around walls and through a door, which then closes', () => {
  const { game, world } = setup(['..#..', '..#..', '..+..'], [0, 0]);
  walkTo(game, { x: 4, y: 0 });
  let opened = false;
  for (let i = 0; i < 180; i++) {
    run(game, 1 / 60);
    opened ||= game.doors.has(world.key(2, 2));
  }
  assert.deepEqual(position(game.me), { x: 4, y: 0 });
  assert.ok(opened);
  assert.equal(game.doors.size, 0);
});

test('a click on somewhere unreachable leads to the nearest reachable cell', () => {
  const { world } = setup(['...#.'], [0, 0]);
  assert.deepEqual(findPath(world, { x: 0, y: 0 }, { x: 4, y: 0 }).at(-1), { x: 2, y: 0 });
  assert.deepEqual(findPath(world, { x: 2, y: 0 }, { x: 9, y: 0 }), []);
});

test('leaning on a secret door opens it for good', () => {
  const { game, world } = setup(['.?..'], [0, 0]);
  run(game, 1.5, { dx: 1 });
  assert.equal(world.found.size, 1);
  assert.equal(game.me.to.x, 3);
});

test('swimming is slow and tiring, and drowns the exhausted', () => {
  const { game, hero } = setup(['~'.repeat(60)], [0, 0]);
  run(game, 2, { dx: 1 });
  assert.ok(position(game.me).x < 6);
  hero.st = 0;
  run(game, 40);
  assert.equal(game.over?.by ?? game.events.find((e) => e.type === 'fell')?.by, 'the water');
});

test('every class can kill a wolf, and learns from it', () => {
  for (const cls of Object.keys(CLASSES)) {
    const { game, hero } = setup(['.........', '.........', '.........'], [0, 1], cls);
    hero.maxHp = hero.hp = 500;
    const wolf = spawn(game, 'wolf', { x: 6, y: 1 });
    attack(game, wolf);
    run(game, 60);
    assert.ok(wolf.hp <= 0, `${cls} left the wolf standing`);
    assert.ok(hero.xp > 0 || hero.level > 1);
  }
});

test('a foe in the way is fought even when the target stands behind it', () => {
  const { game, hero } = setup(['......'], [0, 0]);
  hero.hp = hero.maxHp = 500;
  const front = spawn(game, 'rat', { x: 2, y: 0 }), back = spawn(game, 'rat', { x: 3, y: 0 });
  attack(game, back);
  run(game, 40);
  assert.ok(front.hp <= 0 && back.hp <= 0);
});

test('an ability closes the distance, costs its price and cools down', () => {
  const { game, hero } = setup(['............'], [0, 0]);
  const m = spawn(game, 'troll', { x: 8, y: 0 });
  const [first] = CLASSES.fighter.abilities;
  use(game, first);
  run(game, 0.2);
  assert.ok(isMoving(game.me) || game.me.to.x > 0);
  for (let i = 0; i < 300 && !hero.cooldowns[first.id]; i++) run(game, 1 / 60);
  assert.ok(hero.cooldowns[first.id] > 0);
  assert.ok(m.hp < m.maxHp);
});

test('death costs a little and brings the hero back whole', () => {
  const { game, hero } = setup(['.....'.repeat(10)], [40, 0]);
  hero.gold = 100;
  hurtHero(game, 99999, 'wolf');
  assert.ok(game.over);
  rise(game);
  assert.equal(game.over, null);
  assert.equal(hero.gold, 90);
  assert.equal(hero.hp, hero.maxHp);
});

test('levels raise health and open abilities', () => {
  const { game, hero } = setup(['.'], [0, 0], 'wizard');
  const before = hero.maxHp;
  gainXp(hero, 100000);
  assert.ok(hero.level > 5 && hero.maxHp > before);
  assert.ok(game);
});

test('gear goes on, comes off, and a two-handed weapon frees the shield arm', () => {
  const { hero } = setup(['.'], [0, 0], 'fighter');
  const [shield, big] = [make('woodshield'), make('greatsword')];
  hero.level = 20;
  hero.bag.push(shield, big);
  assert.equal(equip(hero, shield), null);
  assert.equal(equip(hero, big), null);
  assert.equal(hero.gear.shield, undefined);
  assert.ok(hero.bag.includes(shield));
  assert.equal(unequip(hero, 'weapon'), null);
  assert.ok(hero.bag.includes(big));
});

test('buying the same thing twice gives two things, and selling one keeps the other', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  hero.gold = 10000;
  const npc = NPCS.find((n) => n.stock === 'weapons');
  const item = stock(game, npc).find((i) => !i.plus && !i.mods);
  const had = hero.bag.length;
  assert.equal(buy(game, npc, item), null);
  assert.equal(buy(game, npc, item), null);
  assert.equal(new Set(hero.bag).size, had + 2);
  sell(game, hero.bag.at(-1));
  assert.equal(hero.bag.length, had + 1);
});

test('a bounty counts only its own quarry, and pays once', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  takeQuest(game);
  const [q] = QUESTS, gold = hero.gold;
  game.onKill('dragon');
  assert.equal(game.quest.count, 0);
  for (let i = 0; i < q.count + 2; i++) game.onKill(q.kind);
  assert.ok(questReady(game));
  finishQuest(game);
  assert.equal(finishQuest(game), null);
  assert.equal(hero.gold, gold + q.gold);
});

// ---- the real island. Skipped where the packed area hasn't been built. ----

const real = { skip: hasArea() ? false : 'needs game/area (see the README)' };
const load = () => JSON.parse(readFileSync(AREA));

test('everyone and everything on the island can be reached', real, () => {
  const world = createWorld(load());
  const can = reach(world);
  const ok = ([x, y], what) => assert.ok(can.has(world.key(x, y)), `${what} at ${x},${y}`);
  for (const n of NPCS) ok(n.front, n.name);
  for (const p of PORTALS) ok(p.at, p.name);
  for (const b of BOSSES) ok(b.at, b.kind);
  for (const [a, b] of LINKS) { ok(a, 'stair'); ok(b, 'stair'); }
});

test('every bounty has quarry where the sheriff says', real, () => {
  const rng = rngFrom(3);
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rng) }), { random: rng });
  for (const q of QUESTS) {
    const there = game.monsters.filter((m) => m.kind === q.kind && levelAt(m.home.x, m.home.y) === levelAt(...q.at));
    assert.ok(there.length >= Math.min(q.count, 3), `${q.title}: ${there.length}`);
  }
  for (const s of SPAWNS) for (const [kind] of s.kinds) assert.ok(MONSTERS[kind], kind);
});

test('no stair or portal leaves the hero shut in', real, () => {
  const area = load();
  for (const to of [...LINKS.flat(), ...PORTALS.map((p) => p.at)]) {
    const world = createWorld(area);
    const hero = createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') });
    const game = createGame(world, hero, { populate: false });
    travel(game, { x: to[0], y: to[1] });
    // Without finding anything more, there is somewhere to go.
    const seen = new Set([world.key(...to)]), todo = [to];
    while (todo.length && seen.size < 30) {
      const [x, y] = todo.pop();
      for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const k = world.key(x + dx, y + dy);
        if (world.canStep(x, y, dx, dy) && !seen.has(k)) { seen.add(k); todo.push([x + dx, y + dy]); }
      }
    }
    // A closet is fine if the stair can be stepped off and taken again.
    assert.ok(seen.size > 8 || (seen.size > 1 && world.stairs.has(world.key(...to))), `shut in at ${to}: ${seen.size} cells`);
  }
});

test('a save survives the trip through text', real, () => {
  const area = load();
  const rng = rngFrom(5);
  const game = createGame(createWorld(area), createHero({ name: 'Ann', cls: 'thaum', stats: rollStats('thaum', rng) }), { random: rng });
  run(game, 3, { dx: 1 });
  game.hero.gold = 321;
  gainXp(game.hero, 500);
  takeQuest(game);
  const save = JSON.parse(JSON.stringify(toSave(game)));
  assert.ok(readable(save));
  const again = fromSave(area, save);
  assert.deepEqual(again.me.to, game.me.to);
  assert.equal(again.hero.gold, 321);
  assert.equal(again.hero.level, game.hero.level);
  assert.equal(again.quest.taken, true);
  assert.deepEqual([...again.explored], [...game.explored]);
  assert.ok(!readable({ version: 1, hero: { cls: 'nobody' } }));
  assert.ok(!readable(null));
});

test('a bot gets through the first bounty', real, () => {
  const r = play('knight', 2, { hours: 0.15 });
  assert.ok(r.quests.length >= 1 && r.level >= 4, `level ${r.level}, ${r.quests.length} bounties`);
});
