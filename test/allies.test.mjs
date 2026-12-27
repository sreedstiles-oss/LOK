// The summoner and the creatures.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATURES, creatureOf } from '../game/rules/allies.js';
import { CLASSES, buttonsOf } from '../game/rules/classes.js';
import { alive } from '../game/rules/combat.js';
import { createHero, refresh, rollStats } from '../game/rules/hero.js';
import { spawn, attack, createGame, travel, update, use } from '../game/rules/sim.js';
import { createWorld, distance } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { duel } from './duel.mjs';
import { hasArea, rngFrom } from './bot.mjs';

const TILES = { 1: { name: 'Floor', order: 0 }, 2: { name: 'Wall', order: 4, solid: true } };
const FIELD = Array.from({ length: 13 }, () => '.'.repeat(19));
function setup(rows = FIELD, at = [9, 6], skill = 15) {
  const rng = rngFrom(1), cells = rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));
  const world = createWorld({ width: rows[0].length, height: rows.length, tiles: TILES, stacks: [[1], [1, 2]], cells }, []);
  const hero = createHero({ name: 'Test', cls: 'summoner', stats: rollStats('summoner', rng) });
  hero.skills.magic.level = skill;
  hero.level = Math.max(3, skill - 1);
  refresh(hero);
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp });
  return { world, hero, game: createGame(world, hero, { at, random: rng, populate: false }) };
}
const run = (game, seconds, input = {}, dt = 1 / 30) => { for (let i = 0; i < Math.round(seconds / dt); i++) update(game, dt, { dx: 0, dy: 0, ...input }); };
const spell = (id) => CLASSES.summoner.abilities.find((a) => a.id === id);
const cast = (game, id) => { game.hero.mp = game.hero.maxMp; delete game.hero.cooldowns[id]; use(game, spell(id)); return creatureOf(game, id); };

test('the buttons keep attacks on the left and the heal at the far right', () => {
  assert.equal(buttonsOf(CLASSES.summoner).map((a) => a.id).join(' '), 'goad hound stoneback moth hill frenzy trade mend');
});

test('a button calls its creature once, and after that has it do its trick', () => {
  const { game } = setup();
  const hound = cast(game, 'hound');
  assert.ok(hound && distance(hound.to, game.me.to) === 1);
  cast(game, 'hound');
  assert.equal(game.allies.length, 1);
  const wolf = spawn(game, 'troll', { x: 14, y: 6 });
  game.visible.add(game.world.key(14, 6));
  cast(game, 'hound');
  assert.equal(distance(hound.to, wolf.to), 1, 'it has pounced');
  assert.ok(wolf.hp < wolf.maxHp && wolf.alight);
  const after = wolf.hp;
  game.allies = [];
  run(game, 1.1);
  assert.ok(wolf.hp < after, 'and set it alight');
});

test('creatures follow, keep up with someone who runs, and are walked straight past', () => {
  const { game } = setup(['...................'], [1, 0]);
  cast(game, 'hound');
  run(game, 2.4, { dx: 1, run: true });
  assert.ok(game.me.to.x >= 13, `got to ${game.me.to.x}`);
  run(game, 2);
  assert.ok(distance(creatureOf(game, 'hound').to, game.me.to) <= 2);
  assert.notDeepEqual(creatureOf(game, 'hound').to, game.me.to);
});

test('they come along by stair and ring', () => {
  const { game } = setup();
  for (const id of ['hound', 'stoneback', 'moth']) cast(game, id);
  travel(game, { x: 2, y: 2 });
  for (const a of game.allies) assert.ok(distance(a.to, game.me.to) <= 2);
  assert.equal(new Set(game.allies.map((a) => `${a.to.x},${a.to.y}`)).size, 3);
});

test('they leave alone whoever hasn’t noticed the summoner, until told', () => {
  const { game } = setup();
  cast(game, 'hound');
  const troll = spawn(game, 'troll', { x: 16, y: 6 }, { wait: 999 });
  game.me.stun = 0;
  run(game, 0.5);
  if (troll.state === 'idle') assert.equal(troll.hp, troll.maxHp);
  game.target = troll;
  cast(game, 'goad');
  run(game, 3);
  assert.ok(troll.hp < troll.maxHp);
});

test('foes go for the creatures, who can be killed and take a while to call again', () => {
  const { game, hero } = setup(FIELD, [2, 6], 5);
  const hound = cast(game, 'hound'), troll = spawn(game, 'troll', { x: 5, y: 6 }, { state: 'hunt' });
  Object.assign(troll, { hp: 9999, maxHp: 9999 });
  for (let i = 0; i < 1800 && game.allies.length; i++) { hero.cooldowns.hound = 0; run(game, 1 / 30); }
  assert.ok(!game.allies.includes(hound), 'the hound falls in the end');
  assert.ok(hero.cooldowns.hound > CREATURES.hound.back - 1);
  assert.equal(troll.prey ?? null, null);
});

test('a bellow draws everyone near, and a boss for half as long', () => {
  const { game } = setup();
  const back = cast(game, 'stoneback');
  const troll = spawn(game, 'troll', { x: 9, y: 4 }), boss = spawn(game, 'smokey', { x: 11, y: 8 });
  cast(game, 'stoneback');
  assert.equal(troll.heed.who, back);
  assert.equal(troll.heed.left, 5);
  assert.equal(boss.heed.left, 2.5);
});

test('a boss tires of the creatures and turns on the summoner', () => {
  const { game, hero } = setup();
  cast(game, 'stoneback');
  const boss = spawn(game, 'smokey', { x: 13, y: 6 }, { state: 'hunt', special: 999 });
  Object.assign(boss, { hp: 1e6, maxHp: 1e6 });
  const seen = new Set();
  for (let i = 0; i < 600; i++) { hero.hp = hero.maxHp; for (const a of game.allies) a.hp = a.maxHp; run(game, 1 / 30); seen.add(boss.prey ? 'creature' : 'hero'); }
  assert.deepEqual([...seen].sort(), ['creature', 'hero']);
});

test('trading places gets the summoner away from a foe and out of a net', () => {
  const { game, hero } = setup();
  const hound = cast(game, 'hound');
  const troll = spawn(game, 'troll', { x: 8, y: 5 }, { state: 'hunt' });
  hound.from = { x: 14, y: 9 }; hound.to = { x: 14, y: 9 };
  hero.status.net = 1;
  cast(game, 'trade');
  assert.deepEqual(game.me.to, { x: 14, y: 9 });
  assert.deepEqual(hound.to, { x: 9, y: 6 });
  assert.ok(!hero.status.net && troll.heed.who === hound);
  run(game, 0.05);
  assert.ok(game.visible.has(game.world.key(14, 9)));
});

test('mend helps the summoner and the creatures, and says so when nobody needs it', () => {
  const { game, hero } = setup();
  const hound = cast(game, 'hound');
  hero.mp = hero.maxMp;
  use(game, spell('mend'));
  assert.equal(hero.mp, hero.maxMp, 'it costs nothing when it does nothing');
  hero.hp = 1; hound.hp = 1;
  cast(game, 'mend');
  assert.equal(Math.round(hero.hp), Math.round(1 + hero.maxHp * 0.25));
  assert.equal(Math.round(hound.hp), Math.round(1 + hound.maxHp * 0.4));
});

test('the flash stuns the target and its neighbours; frenzy needs a creature', () => {
  const { game, hero } = setup();
  use(game, spell('frenzy'));
  assert.ok(!hero.status.frenzy);
  cast(game, 'moth');
  const pair = [[13, 6], [13, 7]].map(([x, y]) => spawn(game, 'troll', { x, y }));
  game.target = pair[0];
  cast(game, 'moth');
  for (const m of pair) assert.ok(!alive(m) || m.stun >= 2);
  cast(game, 'frenzy');
  assert.equal(hero.status.frenzy, 8);
});

test('Old Hill walks for twenty seconds, and shakes whoever is near', () => {
  const { game } = setup();
  const hill = cast(game, 'hill'), troll = spawn(game, 'troll', { x: 12, y: 6 }, { state: 'hunt' });
  Object.assign(troll, { hp: 1e6, maxHp: 1e6 });
  attack(game, troll);
  let shaken = false;
  for (let i = 0; i < 150; i++) { run(game, 1 / 30); shaken ||= troll.stun > 0; }
  assert.ok(shaken);
  run(game, 15.2);
  assert.ok(!game.allies.includes(hill));
  assert.ok(game.hero.cooldowns.hill > 30);
});

test('pressing a foe sends the creatures and keeps the summoner back', () => {
  const { game } = setup(FIELD, [1, 6]);
  cast(game, 'hound');
  const troll = spawn(game, 'troll', { x: 16, y: 6 }, { wait: 999 });
  Object.assign(troll, { hp: 1e6, maxHp: 1e6 });
  attack(game, troll);
  run(game, 4);
  assert.ok(troll.hp < 1e6);
  assert.ok(game.me.to.x > 5 && distance(game.me.to, troll.to) >= 2);
});

test('they grow with the summoner and never stand in a wall', () => {
  const { game, hero } = setup(['#####', '#...#', '#####'], [2, 1]);
  for (const id of ['hound', 'stoneback', 'moth']) cast(game, id);
  for (const a of game.allies) assert.ok(game.world.open(a.to.x, a.to.y));
  const before = creatureOf(game, 'stoneback').maxHp;
  hero.level = 40;
  refresh(hero);
  run(game, 0.1);
  const { maxHp, hp } = creatureOf(game, 'stoneback');
  assert.ok(maxHp > before * 2 && hp > maxHp * 0.99);
});

test('a save keeps the creatures and their wounds', { skip: !hasArea() }, async () => {
  const { areaNow } = await import('./duel.mjs');
  const area = areaNow(), hero = createHero({ name: 'Ann', cls: 'summoner', stats: rollStats('summoner', rngFrom(1)) });
  const game = createGame(createWorld(area), hero, { random: rngFrom(1) });
  cast(game, 'hound').hp = 5;
  const back = fromSave(area, JSON.parse(JSON.stringify(toSave(game))));
  assert.equal(back.allies.length, 1);
  assert.equal(Math.round(creatureOf(back, 'hound').hp), 5);
  const old = toSave(game);
  delete old.allies;
  assert.equal(fromSave(area, old).allies.length, 0);
});

test('a summoner of the right level can beat a boss of each kind of land', { skip: !hasArea() }, () => {
  for (const kind of ['trog', 'vlad']) assert.ok([1, 2, 3].some((seed) => duel('summoner', kind, seed).won), kind);
});
