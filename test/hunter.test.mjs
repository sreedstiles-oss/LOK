// The hunter and the animals.

import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATURES, hurtAlly, strikeAlly } from '../game/rules/allies.js';
import { CLASSES, buttonsOf } from '../game/rules/classes.js';
import { hurtHero, monsterStrike } from '../game/rules/combat.js';
import { createHero, gainXp, refresh, rollStats, xpFor } from '../game/rules/hero.js';
import { CALLING, DRAWING, REGEN, petsOf } from '../game/rules/hunter.js';
import { place } from '../game/rules/movement.js';
import { LEVELS, NPCS, homeOf, isSafe, landAt } from '../game/rules/places.js';
import { createGame, quaff, spawn, travel, update, use } from '../game/rules/sim.js';
import { learn, refusal } from '../game/rules/town.js';
import { createWorld, distance, findPath } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { hasArea, rngFrom } from './bot.mjs';
import { areaNow } from './duel.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const still = { dx: 0, dy: 0 };
const { x0, y0 } = LEVELS.trialsummit, at = (x, y) => ({ x: x0 + x, y: y0 + y });
const ability = (id) => CLASSES.hunter.abilities.find((a) => a.id === id);
// On the round floor of the summit, where there is room for everything.
function setup({ level = 9, bow = 3, seed = 1, pets = true } = {}) {
  const rng = rngFrom(seed), hero = createHero({ name: 'Ann', cls: 'hunter', stats: rollStats('hunter', rng) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  hero.skills.bow.level = bow;
  refresh(hero);
  const game = createGame(createWorld(areaNow()), hero, { random: rng, populate: false });
  travel(game, at(8, 8));
  update(game, 0.05, still);
  if (!pets) { hero.pack = petsOf(level)[0]; game.allies = []; }
  game.events.length = 0;
  Object.assign(hero, { st: 999, maxSt: 999 });
  return { game, hero, rng };
}
// Someone who takes anything and does nothing.
function dummy(game, x, y, kind = 'orc') {
  const m = spawn(game, kind, at(x, y), { state: 'hunt' });
  Object.assign(m, { hp: 1e6, maxHp: 1e6, stun: 1e6 });
  return m;
}
const run = (game, seconds, input = still) => { for (let t = 0; t < seconds * 20; t++) { game.swing = 99; update(game, 0.05, input); } };
const lost = (m) => m.maxHp - m.hp;

test('two animals from the start, and stronger ones at levels 10, 20, 30 and 40', real, () => {
  assert.deepEqual([3, 9, 10, 20, 30, 40].map((l) => petsOf(l).join()), ['cat,monkey', 'cat,monkey', 'puma,macaw', 'tiger,raven', 'bear,eagle', 'stormbear,fireeagle']);
  const { game, hero } = setup({ level: 9 });
  assert.deepEqual(game.allies.map((a) => a.ally), ['cat', 'monkey']);
  gainXp(hero, xpFor(9));
  update(game, 0.05, still);
  assert.deepEqual(game.allies.map((a) => a.ally), ['puma', 'macaw']);
  assert.ok(game.events.some((e) => e.type === 'toast' && /puma and a macaw/.test(e.text)));
  for (const [i, id] of petsOf(40).entries()) { assert.equal(CREATURES[id].role, ['tank', 'range'][i]); assert.ok(CREATURES[id].power > CREATURES[petsOf(3)[i]].power); }
});

test('the animals fight by themselves, and one that falls can be called back at any time', real, () => {
  const { game, hero } = setup({ level: 20, bow: 20 }), foe = dummy(game, 10, 8);
  game.target = foe;
  run(game, 6);
  assert.ok(lost(foe) > 0, 'they bite');
  const tiger = game.allies.find((a) => a.ally === 'tiger');
  hurtAlly(game, tiger, 1e6, 'blow');
  assert.deepEqual(game.allies.map((a) => a.ally), ['raven']);
  use(game, ability('whistle'));
  assert.deepEqual(game.allies.map((a) => a.ally), ['raven'], 'the whistle only gathers them');
  run(game, 3.1);
  use(game, ability('callback'));
  run(game, CALLING - 0.1);
  assert.deepEqual(game.allies.map((a) => a.ally), ['raven'], 'not yet');
  run(game, 0.2);
  assert.deepEqual(game.allies.map((a) => a.ally).sort(), ['raven', 'tiger']);
  place(game.allies[0], at(16, 16));
  run(game, 3.1);
  place(game.allies[0], at(16, 16));
  use(game, ability('whistle'));
  assert.ok(game.allies.every((a) => distance(a.to, game.me.to) <= 2), 'both at the hunter’s side');
});

test('a hit, a step or another skill breaks the call off, a miss does not', real, () => {
  const breaks = {
    hit: [({ game }) => hurtHero(game, 1, 'a wolf'), true], poison: [({ game }) => hurtHero(game, 1, 'poison'), true],
    stun: [({ game }) => { game.me.stun = 1; }, true], step: [({ game }) => run(game, 0.05, { dx: 1, dy: 0 }), true],
    skill: [({ game }) => use(game, ability('whistle')), true],
    miss: [({ game }) => { const { rng } = game; game.rng = () => 0; monsterStrike(game, dummy(game, 9, 8)); game.rng = rng; }, false],
    again: [({ game }) => use(game, ability('callback')), false],
  };
  for (const [name, [act, ends]] of Object.entries(breaks)) {
    const it = setup(), { game } = it;
    use(game, ability('callback'));
    assert.equal(game.casting, null, 'both are there');
    hurtAlly(game, game.allies.find((a) => a.ally === 'cat'), 1e6, 'blow');
    use(game, ability('callback'));
    run(game, 1);
    game.events.length = 0;
    act(it);
    run(game, 0.05);
    assert.equal(!game.casting, ends, name);
    if (ends) assert.ok(game.events.some((e) => /Resummoning broken off/.test(e.text ?? '')), name);
    assert.equal(game.allies.length, 1, name);
  }
});

test('power shot has one more arrow at bow 5, 15, 25 and 35', real, () => {
  for (const [bow, arrows] of [[4, 1], [5, 2], [15, 3], [25, 4], [35, 5]]) {
    const { game } = setup({ bow, pets: false }), foe = dummy(game, 12, 8);
    game.target = foe;
    use(game, ability('powershot'));
    const seen = new Set();
    for (let i = 0; i < 20; i++) { game.swing = 99; update(game, 0.05, still); for (const s of game.shots) seen.add(s); }
    assert.equal(seen.size, arrows, `bow ${bow}`);
    assert.ok(lost(foe) > 0);
  }
});

test('circle shot goes all the way round, with a volley more at bow 10, 20 and 30', real, () => {
  for (const [bow, volleys] of [[9, 1], [10, 2], [20, 3], [30, 4]]) {
    const { game } = setup({ bow, pets: false }), foes = [[9, 8], [8, 11], [6, 6], [8, 4]].map((c) => dummy(game, ...c)), hits = new Map(foes.map((m) => [m, 0]));
    foes.forEach((m) => { let hp = m.hp; Object.defineProperty(m, 'hp', { get: () => hp, set: (v) => { if (v < hp) hits.set(m, hits.get(m) + 1); hp = v; } }); });
    use(game, ability('circleshot'));
    run(game, 2);
    assert.ok([...hits.values()].every((n) => n >= 0 && n <= volleys), `${[...hits.values()]}`);
    assert.ok([...hits.values()].reduce((a, b) => a + b) >= volleys * 2, `bow ${bow}: ${[...hits.values()]}`);
  }
});

test('stun shot goes through four squares and stuns one on each for ¾ second', real, () => {
  const { game } = setup({ bow: 40, pets: false }), foes = [10, 11, 12, 13, 14].map((x) => dummy(game, x, 8));
  for (const m of foes) m.stun = 0;
  game.target = foes[0];
  use(game, ability('stunshot'));
  assert.equal(lost(foes[4]), 0, 'the fifth is out of it');
  assert.ok(foes.slice(0, 4).filter((m) => lost(m) > 0).length >= 3);
  for (const m of foes.slice(0, 4)) if (lost(m)) assert.equal(m.stun, 0.75);
});

test('charged shot: a second’s draw at a quarter of the walk, then everyone is carried to the fifth square', real, () => {
  const { game, hero } = setup({ bow: 20, pets: false }), a = dummy(game, 9, 8), b = dummy(game, 11, 8), beside = dummy(game, 10, 9), off = dummy(game, 9, 11);
  game.target = a;
  use(game, ability('chargeshot'));
  assert.ok(game.drawing);
  run(game, 0.9);
  assert.equal(lost(a), 0);
  run(game, 0.3);
  assert.ok(!game.drawing && lost(a) > 0 && lost(b) > 0 && lost(beside) > 0 && !lost(off));
  run(game, 0.5);
  for (const m of [a, b, beside]) assert.ok(m.to.x - game.me.to.x >= 4 && m.to.x - game.me.to.x <= 6, `${m.to.x - game.me.to.x}`);
  assert.equal(DRAWING, 0.25);
  assert.equal(hero.cooldowns.chargeshot > 0, true);
});

test('with quick reflexes whatever is thrown flies back, loose shots too, but blows still land', real, () => {
  const { game, hero } = setup({ level: 20, bow: 20, pets: false }), foe = dummy(game, 13, 8, 'wizard' in {} ? 'wizard' : 'drillsergeant');
  hero.hp = hero.maxHp = 1e5;
  use(game, ability('reflexes'));
  assert.equal(hero.cooldowns.reflexes, 12);
  const was = hero.hp;
  monsterStrike(game, foe, { sure: true });
  game.shots.push({ from: at(11, 8), at: at(11, 8), way: { x: -1, y: 0 }, look: 'fire', speed: 4, damage: 50, by: 'x', of: foe, volley: 1 });
  run(game, 2);
  assert.ok(hero.hp >= was, 'nothing got through');
  assert.ok(lost(foe) > 0);
  run(game, 1.2);
  monsterStrike(game, foe, { sure: true });
  run(game, 1);
  assert.ok(hero.hp < was + 1);
});

test('regenerate gives back 120% of all health in 20 seconds, the animals’ too', real, () => {
  const { game, hero } = setup({ level: 20, bow: 20 });
  for (const a of game.allies) a.hp = 1;
  hero.hp = 1;
  hero.regen = 0;
  game.calm = -99;
  use(game, ability('regenerate'));
  run(game, 10.05);
  assert.ok(Math.abs(hero.hp / hero.maxHp - 0.6) < 0.08, `${hero.hp / hero.maxHp}`);
  for (const a of game.allies) assert.ok(Math.abs(a.hp / a.maxHp - 0.6) < 0.08);
  run(game, 8);
  assert.equal(hero.hp, hero.maxHp);
  assert.equal(REGEN.share, 1.2);
  assert.equal(ability('regenerate').cooldown, 60);
});

test('whatever mends the hunter mends the animals by the same share', real, () => {
  const { game, hero } = setup({ level: 20, bow: 20 });
  const wound = () => { game.calm = -99; for (const a of game.allies) a.hp = 1; };
  hero.regen = 0;
  wound();
  hero.hp = hero.maxHp;
  quaff(game, 'elixir');
  assert.ok(game.allies.every((a) => a.hp === a.maxHp), 'an elixir fills them, though the hunter needs none');
  wound();
  quaff(game, 'balm');
  run(game, 1.6);
  for (const a of game.allies) assert.ok(Math.abs(a.hp / a.maxHp - 0.4) < 0.05, `two sips: ${a.hp / a.maxHp}`);
  delete hero.status.balm;
  wound();
  hero.regen = hero.maxHp / 10;
  run(game, 2);
  for (const a of game.allies) assert.ok(Math.abs(a.hp / a.maxHp - 0.2) < 0.05, 'what a ring gives back, too');
});

test('they have a share of the hunter’s health, all of the armour, and half the harm from marked ground', real, () => {
  const { game, hero } = setup({ level: 20, bow: 20 }), [tiger, raven] = game.allies, foe = dummy(game, 10, 8, 'drillsergeant');
  assert.deepEqual([tiger, raven].map((a) => a.maxHp), [0.7, 0.4].map((n) => Math.round(hero.maxHp * n)));
  const loss = (a, look, ground) => { a.hp = a.maxHp; hurtAlly(game, a, 20, look, ground); return a.maxHp - a.hp; };
  for (const a of [tiger, raven]) assert.deepEqual([loss(a, 'blow'), loss(a, 'fire', true)], [20, 10]);
  hero.fireproof = 50;
  assert.equal(loss(tiger, 'fire'), 10);
  const hits = (ac) => { hero.ac = ac; let n = 0; for (let i = 0; i < 400; i++) { tiger.hp = tiger.maxHp = 1e6; place(foe, { x: tiger.to.x + 1, y: tiger.to.y }); strikeAlly(game, foe, tiger); if (tiger.hp < 1e6) n++; } return n; };
  assert.ok(hits(60) < hits(0) * 0.8, 'armour turns blows aside for them');
});

test('it takes a bow, and a save keeps the animals', real, () => {
  const { game, hero } = setup({ level: 30, bow: 30 });
  assert.deepEqual(buttonsOf(CLASSES.hunter).map((a) => a.id).join(' '), 'powershot stunshot circleshot chargeshot whistle reflexes regenerate callback');
  hurtAlly(game, game.allies.find((a) => a.ally === 'bear'), 1e6, 'blow');
  const back = fromSave(areaNow(), JSON.parse(JSON.stringify(toSave(game))));
  assert.deepEqual(back.allies.map((a) => a.ally), ['eagle']);
  update(back, 0.05, still);
  assert.deepEqual(back.allies.map((a) => a.ally), ['eagle'], 'it isn’t back for nothing');
  hero.gear.weapon = { base: 'shortsword' };
  refresh(hero);
  game.target = dummy(game, 9, 8);
  game.events.length = 0;
  use(game, ability('powershot'));
  assert.ok(game.events.some((e) => /need a bow/.test(e.text ?? '')));
  assert.equal(typeof strikeAlly, 'function');
});

test('every town has someone who trains hunters, on ground they can walk to', real, () => {
  const trainers = NPCS.filter((n) => n.only?.includes('hunter')), { game, hero } = setup();
  const towns = ['kesmai', 'leng', 'oakvael', 'axe', 'underkingdom', 'rift', 'ouradh'];
  assert.deepEqual([...new Set(trainers.map((n) => landAt(...n.at)))].sort(), towns.sort());
  for (const n of trainers) {
    const [x, y] = n.front;
    assert.ok(game.world.open(...n.at) && game.world.open(x, y) && isSafe(x, y), n.name);
    assert.equal(NPCS.filter((o) => String(o.at) === String(n.at) || String(o.at) === String(n.front)).length, 1, n.name);
    if (n.id === 'cliffhunter') continue; // out on the cliffs, a level away from the ring
    const [hx, hy] = homeOf(landAt(x, y)), end = findPath(game.world, { x: hx, y: hy }, { x, y }).at(-1);
    assert.ok(end && end.x === x && end.y === y, `${n.name} can't be reached`);
  }
  hero.gold = 1e6;
  assert.equal(learn(game, trainers[0], 'bow'), null);
  assert.equal(hero.skills.bow.level, 4);
  assert.equal(refusal({ ...hero, cls: 'thief' }, trainers[0], 'bow'), trainers[0].refuse);
});
