// The summoner and the spirits.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATURES, SPELLS, countOf, creatureOf, hurtAlly, mostOf, spellReady } from '../game/rules/allies.js';
import { CLASSES, buttonsOf } from '../game/rules/classes.js';
import { alive, hurtHero } from '../game/rules/combat.js';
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
const FOUR = Object.keys(CREATURES).filter((id) => !CREATURES[id].pet);
const troll = (game, x, y, more) => Object.assign(spawn(game, 'troll', { x, y }, more), { hp: 1e6, maxHp: 1e6 });

test('the calls stand together, then what they do together, and the way out by the thumb', () => {
  assert.equal(buttonsOf(CLASSES.summoner).map((a) => a.id).join(' '), 'cairn bramble wisp bell unite rally trade');
});

test('a call costs 8% of the health there is, no mana, and never the last of it', () => {
  const { game, hero } = setup();
  hero.hp = 50;
  const mp = hero.mp;
  use(game, spell('cairn'));
  assert.deepEqual([hero.hp, hero.mp, creatureOf(game, 'cairn').paid], [46, mp, 4]);
  hero.hp = 2;
  cast(game, 'bramble');
  assert.equal(hero.hp, 1);
  cast(game, 'wisp');
  assert.deepEqual([hero.hp, game.allies.length], [1, 2]);
});

test('a shield doesn’t pay for spirits', () => {
  const { game, hero } = setup();
  Object.assign(hero, { hp: 50, ward: 40 });
  hero.status.ward = 10;
  cast(game, 'cairn');
  assert.deepEqual([hero.hp, hero.ward], [46, 40]);
});

test('a spirit that dies gives back 30% of its price as a shield, which takes the next blow', () => {
  const { game, hero } = setup();
  hero.hp = hero.maxHp;
  const a = cast(game, 'wisp'), after = hero.hp;
  assert.ok(a.paid > 5);
  hurtAlly(game, a, 1, 'arrow');
  assert.equal(game.allies.length, 0);
  assert.equal(hero.ward, Math.round(a.paid * 0.3));
  assert.equal(hero.hp, after, 'it is no healing');
  hurtHero(game, 1, 'Troll');
  assert.equal(hero.hp, after);
});

test('each has a kind of damage that ends it at once, and marked ground reaches them', () => {
  const { game } = setup();
  for (const [id, look] of [['cairn', 'ice'], ['cairn', 'lightning'], ['bramble', 'fire'], ['wisp', 'arrow'], ['bell', 'blow']]) {
    const a = cast(game, id);
    hurtAlly(game, a, 1, look);
    assert.ok(!game.allies.includes(a), `${id} by ${look}`);
  }
  const a = cast(game, 'cairn');
  hurtAlly(game, a, 4, 'blow');
  assert.equal(a.maxHp - a.hp, 2, 'blows hardly hurt a cairn');
});

test('only so many come at once, several of a kind if wanted', () => {
  const { game, hero } = setup(FIELD, [9, 6], 5);
  for (let i = 0; i < 6; i++) cast(game, 'bramble');
  assert.equal(countOf(game, 'bramble'), 4);
  hero.skills.magic.level = 30;
  assert.equal(mostOf(hero), 6);
});

test('every combination of two or more has a spell of its own', () => {
  assert.equal(Object.keys(SPELLS).length, 11);
  assert.equal(new Set(Object.values(SPELLS).map((s) => s.name)).size, 11);
  for (let set = 1; set < 16; set++) {
    const { game, hero } = setup(), ids = FOUR.filter((_, i) => set & (1 << i));
    for (const id of ids) { hero.hp = hero.maxHp; cast(game, id); }
    const made = spellReady(game), foe = troll(game, 10, 6);
    game.visible.add(game.world.key(10, 6));
    game.target = foe;
    hero.hp = hero.maxHp / 2;
    cast(game, 'unite');
    if (ids.length < 2) { assert.equal(made, null); assert.equal(game.allies.length, 1); continue; }
    assert.equal(made, SPELLS[ids.join('+')]);
    assert.equal(game.allies.length, 0, 'the spirits go into it');
    assert.ok(hero.ward > 0);
    if (made.heal) assert.ok(hero.hp > hero.maxHp / 2);
    run(game, 0.8);
    assert.ok(foe.hp < foe.maxHp, made.name);
  }
});

test('uniting takes one of each kind, and nothing when no one is near', () => {
  const { game, hero } = setup();
  for (const id of ['cairn', 'bramble', 'bramble']) cast(game, id);
  hero.mp = hero.maxMp;
  use(game, spell('unite'));
  assert.deepEqual([game.allies.length, hero.mp], [3, hero.maxMp]);
  troll(game, 10, 6);
  cast(game, 'unite');
  assert.deepEqual(game.allies.map((a) => a.ally), ['bramble']);
});

test('called in, all of them come to the summoner’s side, and hurt or stun whoever is closest', () => {
  const { game } = setup();
  for (const id of FOUR) cast(game, id);
  game.allies.forEach((a, i) => { a.from = a.to = { x: 1 + i, y: 1 }; });
  const [one, two] = [troll(game, 10, 6), troll(game, 8, 7)], far = troll(game, 16, 6);
  cast(game, 'rally');
  assert.equal(game.allies.length, 4, 'they live through it');
  for (const a of game.allies) assert.ok(distance(a.to, game.me.to) <= 2);
  for (const m of [one, two]) assert.ok(m.hp < m.maxHp);
  assert.ok(one.stun > 0 || two.stun > 0);
  assert.equal(far.hp, far.maxHp);
});

test('with nothing to do they wander about near the summoner', () => {
  const { game } = setup();
  for (const id of FOUR) cast(game, id);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    run(game, 1 / 30);
    for (const a of game.allies) { seen.add(`${a.to.x},${a.to.y}`); assert.ok(distance(a.to, game.me.to) <= 3); }
  }
  assert.ok(seen.size > 10);
});

test('a bell makes the others hit harder and closes wounds', () => {
  const { game, hero } = setup();
  cast(game, 'bell');
  hero.hp = 10;
  run(game, 3);
  const helped = hero.hp;
  game.allies = [];
  hero.hp = 10;
  run(game, 3);
  assert.ok(helped > hero.hp);
});

test('foes go for the spirits, and they die easily', () => {
  const { game } = setup(FIELD, [2, 6], 5);
  const a = cast(game, 'cairn');
  const foe = troll(game, 5, 6, { state: 'hunt' });
  let drawn = false, time = 0;
  for (; time < 60 && game.allies.length; time += 1 / 30) { run(game, 1 / 30); drawn ||= foe.prey === a; }
  assert.ok(drawn && time < 60, `lasted ${time}`);
});

test('spirits follow, keep up with someone who runs, and are walked straight past', () => {
  const { game } = setup(['...................'], [1, 0]);
  cast(game, 'bramble');
  run(game, 2.4, { dx: 1, run: true });
  assert.ok(game.me.to.x >= 13, `got to ${game.me.to.x}`);
  run(game, 2);
  assert.ok(distance(creatureOf(game, 'bramble').to, game.me.to) <= 2);
  assert.notDeepEqual(creatureOf(game, 'bramble').to, game.me.to);
});

test('spirits block no one: a foe and the summoner walk through them in a passage', () => {
  const { game, hero } = setup(['............'], [2, 0]);
  const wall = ['cairn', 'cairn', 'bell'].map((id) => cast(game, id));
  wall.forEach((a, i) => { a.from = a.to = { x: 4 + i, y: 0 }; });
  // One that is after the summoner alone, so that no spirit holds it up.
  const foe = troll(game, 9, 0, { state: 'hunt' });
  let nearest = 9;
  for (let i = 0; i < 240; i++) {
    hero.hp = hero.maxHp;
    for (const a of game.allies) Object.assign(a, { hp: a.maxHp, from: a.to, t: 1 });
    foe.heed = null; foe.ponder = 9; foe.prey = null;
    run(game, 1 / 30);
    nearest = Math.min(nearest, foe.to.x);
  }
  assert.ok(nearest <= 3, `the foe got to ${nearest}`);
  game.monsters.length = 0;
  hero.hp = hero.maxHp;
  run(game, 2, { dx: 1 });
  assert.ok(game.me.to.x >= 6, `the summoner got to ${game.me.to.x}`);
});

test('they come along by stair and ring', () => {
  const { game } = setup();
  for (const id of ['cairn', 'bramble', 'wisp']) cast(game, id);
  travel(game, { x: 2, y: 2 });
  for (const a of game.allies) assert.ok(distance(a.to, game.me.to) <= 2);
  assert.equal(new Set(game.allies.map((a) => `${a.to.x},${a.to.y}`)).size, 3);
});

test('they leave alone whoever hasn’t noticed the summoner, until told', () => {
  const { game } = setup();
  cast(game, 'bramble');
  const foe = spawn(game, 'troll', { x: 16, y: 6 }, { wait: 999 });
  game.me.stun = 0;
  run(game, 0.5);
  if (foe.state === 'idle') assert.equal(foe.hp, foe.maxHp);
  attack(game, foe);
  run(game, 3);
  assert.ok(foe.hp < foe.maxHp);
});

test('a boss tires of the spirits and turns on the summoner', () => {
  const { game, hero } = setup();
  cast(game, 'cairn');
  const boss = spawn(game, 'smokey', { x: 13, y: 6 }, { state: 'hunt', special: 999 });
  Object.assign(boss, { hp: 1e6, maxHp: 1e6 });
  const seen = new Set();
  for (let i = 0; i < 600; i++) { hero.hp = hero.maxHp; for (const a of game.allies) a.hp = a.maxHp; run(game, 1 / 30); seen.add(boss.prey ? 'spirit' : 'hero'); }
  assert.deepEqual([...seen].sort(), ['hero', 'spirit']);
});

test('trading places gets the summoner away from a foe and out of a net', () => {
  const { game, hero } = setup();
  const spirit = cast(game, 'bramble');
  const foe = spawn(game, 'troll', { x: 8, y: 5 }, { state: 'hunt' });
  spirit.from = { x: 14, y: 9 }; spirit.to = { x: 14, y: 9 };
  hero.status.net = 1;
  cast(game, 'trade');
  assert.deepEqual(game.me.to, { x: 14, y: 9 });
  assert.deepEqual(spirit.to, { x: 9, y: 6 });
  assert.ok(!hero.status.net && foe.heed.who === spirit);
  run(game, 0.05);
  assert.ok(game.visible.has(game.world.key(14, 9)));
});

test('pressing a foe sends the spirits and keeps the summoner back', () => {
  const { game } = setup(FIELD, [1, 6]);
  cast(game, 'bramble');
  const foe = spawn(game, 'troll', { x: 16, y: 6 }, { wait: 999 });
  Object.assign(foe, { hp: 1e6, maxHp: 1e6 });
  attack(game, foe);
  run(game, 1.5);
  assert.ok(game.me.to.x > 5 && distance(game.me.to, foe.to) >= 5, 'the summoner stops short');
  run(game, 2.5);
  assert.ok(foe.hp < 1e6);
});

test('they grow with the summoner and never stand in a wall', () => {
  const { game, hero } = setup(['#####', '#...#', '#####'], [2, 1]);
  for (const id of ['cairn', 'bramble', 'wisp']) cast(game, id);
  for (const a of game.allies) assert.ok(game.world.open(a.to.x, a.to.y));
  const before = creatureOf(game, 'cairn').maxHp;
  hero.level = 40;
  refresh(hero);
  run(game, 0.1);
  const { maxHp, hp } = creatureOf(game, 'cairn');
  assert.ok(maxHp > before * 2 && hp > maxHp * 0.99);
});

test('a save keeps the spirits and their wounds', { skip: !hasArea() }, async () => {
  const { areaNow } = await import('./duel.mjs');
  const area = areaNow(), hero = createHero({ name: 'Ann', cls: 'summoner', stats: rollStats('summoner', rngFrom(1)) });
  const game = createGame(createWorld(area), hero, { random: rngFrom(1) });
  cast(game, 'bramble').hp = 2;
  const back = fromSave(area, JSON.parse(JSON.stringify(toSave(game))));
  assert.equal(back.allies.length, 1);
  assert.equal(Math.round(creatureOf(back, 'bramble').hp), 2);
  assert.ok(creatureOf(back, 'bramble').paid > 0);
  const old = toSave(game);
  delete old.allies;
  assert.equal(fromSave(area, old).allies.length, 0);
});

test('a summoner of the right level can beat a boss of each kind of land', { skip: !hasArea() }, () => {
  for (const kind of ['trog', 'vlad']) assert.ok([1, 2, 3].some((seed) => duel('summoner', kind, seed).won), kind);
});
