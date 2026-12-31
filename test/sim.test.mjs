import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { CAP, addToBag, createHero, equip, equipIn, gainXp, guardOf, placeFor, refresh, rollStats, swapSets, unequip, unequipIn, weaponDamage } from '../game/rules/hero.js';
import { NET, SHOVE, caught, heroStrike, hurtHero, known, lineTo, monsterStrike, netResist, rain, shove, slowHero, stunHero, throwNet, useAbility } from '../game/rules/combat.js';
import { CLASSES, buttonsOf } from '../game/rules/classes.js';
import { BASES, GRADES, MOST, ODDS, POINTS, enrich, itemName, leastOf, make, makeRing, price, randomRing, sellPrice } from '../game/rules/items.js';
import { MONSTERS, quarry, roams } from '../game/rules/monsters.js';
import { isMoving, place, position } from '../game/rules/movement.js';
import { BOSSES, BOUNTIES, FALLS, LINKS, NPCS, PORTALS, QUESTS, SPAWNS, isSafe, landAt, levelAt } from '../game/rules/places.js';
import { attack, choosePrimary, climb, createGame, currentQuest, finishQuests, HAIL, RAM, RECALL, quaff, readyQuests, reach, rise, spawn, sightOf, swapWeapons, takeQuests, travel, update, use, walkTo } from '../game/rules/sim.js';
import { JEWELERS, bless, buy, forge, gamble, giveAgate, knight, learn, sell, stock, stow, takeOut } from '../game/rules/town.js';
import { LEGEND, ROWS, TOP } from '../game/rules/underworld.js';
import { DIRS, createWorld, distance, findPath, furnish } from '../game/rules/world.js';
import { fromSave, readable, toSave } from '../game/save.js';
import { AREA, hasArea, play, rngFrom } from './bot.mjs';
import { dodger } from './duel.mjs';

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

test('a foe with no way to it doesn’t have the hero search for one at every moment, and is gone after as soon as there is one', () => {
  const { game, world } = setup(['.......', '#######', '.......'], [0, 0]);
  const foe = Object.assign(spawn(game, 'troll', { x: 6, y: 2 }), { stun: 99 });
  let looks = 0;
  const { cost } = world;
  world.cost = (...at) => { if (at[0] === 1 && at[1] === 0) looks++; return cost(...at); };
  attack(game, foe);
  run(game, 0.1);
  const once = looks;
  run(game, 10);
  assert.ok(game.me.to.x > 0 && once > 0 && looks < 100, `${once}, ${looks}`);
  place(foe, { x: 1, y: 0 }); // on this side now
  const { x } = game.me.to;
  run(game, 0.2);
  assert.ok(isMoving(game.me) || game.me.to.x < x);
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
  const front = spawn(game, 'kobold', { x: 2, y: 0 }), back = spawn(game, 'kobold', { x: 3, y: 0 });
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
  assert.ok(hero.level > 6 && hero.maxHp > before);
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

test('two bracers and four rings go on together, and the fifth ring takes the place of the cheapest or the one named', () => {
  const { hero } = setup(['.'], [0, 0]);
  const before = hero.now.str, ac = hero.ac;
  const wear = (item, slot) => { addToBag(hero, item); return equip(hero, hero.bag.at(-1), slot); };
  for (const base of ['bracer', 'bracer', 'leggings']) assert.equal(wear(make(base)), null);
  assert.equal(hero.ac, ac + 3);
  for (const grade of ['rare', 'plain', 'fine', 'legend']) assert.equal(wear(makeRing('strring', grade, 1)), null);
  const total = ['rare', 'plain', 'fine', 'legend'].reduce((n, g) => n + POINTS[g][1], 0);
  assert.equal(hero.now.str, before + total);
  assert.equal(placeFor(hero, makeRing('dexring', 'plain', 1)), 'ring2');
  wear(makeRing('strring', 'fine', 1));
  assert.equal(hero.now.str, before + total - POINTS.plain[1] + POINTS.fine[1]);
  assert.ok(hero.bag.some((i) => i.grade === 'plain'));
  wear(makeRing('dexring', 'plain', 1), 'ring4');
  assert.ok(hero.bag.some((i) => i.grade === 'legend'));
  assert.notEqual(equip(hero, hero.bag.at(-1), 'head'), null);
  assert.equal(unequip(hero, 'ring3'), null);
  assert.equal(hero.gear.ring3, undefined);
});

test('a death ring weakens curses, not blows, and never past the cap', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  hero.gear.ring = makeRing('deathring', 'legend', 1);
  refresh(hero);
  const lost = (look) => { hero.hp = hero.maxHp = 1000; hurtHero(game, 100, 'x', look); return 1000 - hero.hp; };
  assert.equal(lost('curse'), 60);
  assert.equal(lost(null), 100);
  for (const slot of ['ring2', 'ring3']) hero.gear[slot] = makeRing('deathring', 'legend', 4);
  refresh(hero);
  assert.equal(hero.deathproof, CAP);
});

test('a jeweler takes the price, gives any ring in any grade, and can’t be milked', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  hero.gold = 4999;
  assert.ok(gamble(game, 'kesmai').problem);
  assert.equal(hero.gold, 4999);
  hero.gold = 5000;
  const { find: ring } = gamble(game, 'kesmai');
  assert.ok(hero.bag.includes(ring));
  assert.equal(hero.gold, 0);
  hero.gold = 5000;
  while (addToBag(hero, make('dagger')));
  assert.ok(gamble(game, 'kesmai').problem);
  assert.equal(hero.gold, 5000);

  assert.ok(Math.abs(Object.values(ODDS).reduce((a, b) => a + b) - 1) < 1e-9);
  for (const { price: cost, tier } of Object.values(JEWELERS)) {
    const rng = rngFrom(7), seen = {}, kinds = new Set();
    let back = 0;
    for (let i = 0; i < 4000; i++) { const r = randomRing(rng, tier); assert.ok(Object.values(r.mods).every(Number.isInteger), JSON.stringify(r)); seen[r.grade] = (seen[r.grade] ?? 0) + 1; kinds.add(r.base); back += sellPrice(r) / 4000; }
    for (const g of Object.keys(GRADES)) assert.ok(Math.abs(seen[g] / 4000 - ODDS[g]) < 0.03, g);
    assert.equal(kinds.size, 5);
    assert.ok(back < cost / 2, `sells for ${back} on average`);
  }
  // The original's price.
  assert.equal(price({ base: 'strring', mods: { str: 6 } }), 6000);
  assert.equal(itemName(makeRing('deathring', 'plain', 1)), 'Death ring 10%');
  assert.equal(BASES.strring.rare, true); // it never turns up without its strength
});

test('a gambled ring gives some of every other stat, 6 at most, and older rings catch up', () => {
  const stats = ['str', 'dex', 'con', 'int', 'wis'], rng = rngFrom(3);
  for (const tier of POINTS.plain.keys()) {
    const rolls = new Set();
    for (let i = 0; i < 600; i++) {
      const r = randomRing(rng, tier), { power } = BASES[r.base];
      assert.equal(r.mods[power], POINTS[r.grade][tier] * (power === 'death' ? 5 : 1));
      for (const k of stats.filter((s) => s !== power)) {
        assert.ok(r.mods[k] >= leastOf(r.grade, tier) && r.mods[k] <= MOST[tier], `${k} ${r.mods[k]}`);
        if (r.grade === 'plain') rolls.add(r.mods[k]);
      }
    }
    assert.equal(rolls.size, MOST[tier]);
  }
  assert.equal(Math.max(...MOST), 6);
  // Reed's own death ring, and one that tempering and Hard made stronger.
  const old = makeRing('deathring', 'legend', 5);
  enrich(() => 0.999, old);
  assert.deepEqual(old.mods, { death: 65, str: 5, dex: 5, con: 5, int: 5, wis: 5 });
  const once = structuredClone(old);
  enrich(rng, old);
  assert.deepEqual(old, once);
  const better = { base: 'strring', grade: 'plain', mods: { str: 1 + 2 + 3 }, tempered: 2, dire: true };
  enrich(() => 0.999, better);
  assert.deepEqual(better.mods, { str: 6, dex: 1, con: 1, int: 1, wis: 1 });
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
  takeQuests(game);
  const [q] = QUESTS, gold = hero.gold, { counts } = game.quest;
  game.onKill('orc');
  assert.deepEqual(counts, { orc: 1 });
  game.onKill('koboldthrower'); // a kobold like any other
  assert.deepEqual(counts, { orc: 1, kobold: 1 });
  for (let i = 0; i < q.count + 2; i++) game.onKill(q.kind);
  assert.deepEqual(readyQuests(game), [q]);
  assert.deepEqual(finishQuests(game), [q]);
  assert.deepEqual(finishQuests(game), []);
  assert.equal(hero.gold, gold + q.gold);
});

test('the hero follows the bounty they choose, and the next one once it is done', () => {
  const { game } = setup(['.'], [0, 0]);
  assert.equal(currentQuest(game), null);
  const [first, , , , trog] = QUESTS;
  choosePrimary(game, trog); // not taken yet
  takeQuests(game);
  assert.equal(currentQuest(game), first);
  choosePrimary(game, trog);
  assert.equal(currentQuest(game), trog);
  game.onKill('trog');
  assert.equal(currentQuest(game), first);
  assert.deepEqual(finishQuests(game), [trog]);
  choosePrimary(game, trog);
  assert.equal(currentQuest(game), first);
});

test('spells come with magic skill, whatever the level', () => {
  const { game, hero } = setup(['.'], [0, 0], 'wizard');
  const has = (id) => known(hero).some((a) => a.id === id);
  assert.ok(has('fireball') && !has('refresh'));
  Object.assign(hero, { level: 10, gold: 1e6 });
  assert.ok(!has('refresh'));
  const [oskar, sven] = ['oskar', 'sven'].map((id) => NPCS.find((n) => n.id === id));
  assert.ok(learn(game, sven, 'magic'));
  while (hero.skills.magic.level < 6) assert.equal(learn(game, oskar, 'magic'), null);
  assert.ok(has('refresh') && !has('icestorm'));
});

test('Neela stops at the blue belt, where Phong begins', () => {
  const { game, hero } = setup(['.'], [0, 0], 'martial');
  Object.assign(hero, { level: 12, gold: 1e6 });
  const [neela, phong] = ['neela', 'phong'].map((id) => NPCS.find((n) => n.id === id));
  assert.ok(learn(game, phong, 'hand'));
  while (!learn(game, neela, 'hand'));
  assert.equal(hero.skills.hand.level, 7);
  assert.equal(learn(game, phong, 'hand'), null);
});

test('Hermann knights fighters of level 8, and Harriette pays knights for the gem once', () => {
  const { game, hero } = setup(['.'], [0, 0], 'fighter');
  assert.ok(knight(game));
  hero.level = 8;
  addToBag(hero, make('agate', 2));
  assert.ok(sell(game, hero.bag.at(-1)));
  assert.ok(giveAgate(game));
  assert.equal(knight(game), null);
  assert.equal(hero.cls, 'knight');
  // All that a fighter has, with the vow in place of Heal.
  assert.deepEqual(CLASSES.knight.abilities.map((a) => a.id), CLASSES.fighter.abilities.map((a) => a.id));
  assert.deepEqual([CLASSES.fighter, CLASSES.knight].map((c) => c.abilities.at(-1).name), ['Heal', 'Knight’s vow']);
  assert.ok(known(hero).some((a) => a.id === 'vow'));
  assert.equal(game.me.sprite, CLASSES.knight.sprites[hero.body]);
  const before = hero.maxHp;
  assert.equal(giveAgate(game), null);
  assert.equal(hero.maxHp, before + 37);
  assert.ok(giveAgate(game));
});

test('the vow heals three quarters, cures poison and soaks up a tenth, then has to wait', () => {
  const { game, hero } = setup(['.'], [0, 0], 'fighter');
  hero.level = 8;
  knight(game);
  const vow = CLASSES.knight.abilities.find((a) => a.id === 'vow'), tenth = Math.round(hero.maxHp / 10);
  Object.assign(hero, { hp: 5 });
  Object.assign(hero.status, { poison: 5 });
  use(game, vow);
  assert.equal(Math.round(hero.hp), Math.round(5 + hero.maxHp * 0.75));
  assert.ok(!hero.status.poison);
  const { hp } = hero;
  hurtHero(game, tenth - 1, 'a test');
  assert.equal(hero.hp, hp);
  hurtHero(game, 4, 'a test');
  assert.equal(hero.hp, hp - 3);
  assert.ok(!hero.status.ward);
  hero.hp = 5;
  use(game, vow);
  assert.equal(hero.hp, 5);
});

const kick = (id) => CLASSES.martial.abilities.find((a) => a.id === id);
// A martial artist in a row of floor, with foes too tough to fall unless told otherwise.
function dojo(hand, xs, hp = 1e6) {
  const { game, hero } = setup(['............'], [0, 0], 'martial');
  hero.skills.hand.level = hand;
  refresh(hero);
  hero.st = hero.maxSt = 1000;
  const foes = xs.map((x) => Object.assign(spawn(game, 'troll', { x, y: 0 }), { hp, maxHp: hp, stun: 99 }));
  return { game, hero, foes };
}

test('Mend heals half, ends one ailment, shields for a tenth and takes 40 seconds', () => {
  const { game, hero } = dojo(3, []);
  hero.hp = 5;
  Object.assign(hero.status, { poison: 5, slow: 5 });
  use(game, kick('mend'));
  assert.equal(Math.round(hero.hp), Math.round(5 + hero.maxHp / 2));
  assert.ok(!hero.status.poison && hero.status.slow === 5 && !hero.status.immune);
  assert.equal(hero.ward, Math.round(hero.maxHp / 10));
  assert.equal(hero.cooldowns.mend, 40);
});

test('Roundhouse strikes all around and stuns them for 0.2 seconds, bosses too', () => {
  const { game, hero } = setup(['...', '...', '...'], [1, 1], 'martial');
  hero.skills.hand.level = 60;
  const foes = ['troll', 'dragon'].map((kind, i) => Object.assign(spawn(game, kind, { x: i * 2, y: 0 }), { hp: 1e6, maxHp: 1e6 }));
  game.rng = () => 0.5;
  use(game, kick('roundhouse'));
  for (const m of foes) assert.ok(m.hp < 1e6 && m.stun === 0.2);
  const alone = dojo(5, [3]);
  assert.match(useAbility(alone.game, kick('roundhouse')), /close/);
});

test('Chain kick gains a kick at 10, 20, 30 and 38, and is ready again after a critical or a kill', () => {
  const kicks = (hand, roll) => {
    const { game, hero, foes: [m] } = dojo(hand, [1]);
    game.rng = () => roll;
    let n = 0, { hp } = m;
    Object.defineProperty(m, 'hp', { get: () => hp, set(v) { hp = v; n++; } });
    assert.equal(useAbility(game, kick('chainkick'), m), null);
    return [n, hero.cooldowns.chainkick];
  };
  assert.deepEqual([3, 9, 10, 20, 30, 37, 38].map((hand) => kicks(hand, 0.5)), [1, 1, 2, 3, 4, 4, 5].map((n) => [n, 3]));
  assert.deepEqual(kicks(6, 0.01), [1, 0]);
  const { game, hero, foes } = dojo(10, [1], 1);
  const next = Object.assign(spawn(game, 'troll', { x: 1, y: 0 }), { hp: 1e6, maxHp: 1e6 });
  game.rng = () => 0.5;
  assert.equal(useAbility(game, kick('chainkick'), foes[0]), null);
  assert.equal(hero.cooldowns.chainkick, 0);
  assert.ok(next.hp < 1e6, 'the second kick goes to the next foe');
});

test('Building bash absorbs half for two seconds, then pushes all within two squares back two and strikes them', () => {
  const { game, hero } = setup(Array(9).fill('.'.repeat(21)), [10, 4], 'martial');
  hero.skills.hand.level = 6;
  hero.hp = hero.maxHp = 1000;
  game.swing = 9;
  const foe = (kind, x, y) => Object.assign(spawn(game, kind, { x, y }), { hp: 5000, maxHp: 5000, stun: 9 });
  // One right behind another, a boss, and one out of reach.
  const [near, behind, boss, slant, far] = [foe('troll', 11, 4), foe('troll', 12, 4), foe('dragon', 9, 4), foe('troll', 10, 3), foe('troll', 10, 7)];
  use(game, kick('bash'));
  hurtHero(game, 400, 'a test');
  assert.equal(hero.hp, 800);
  assert.equal(stunHero(game, 2), false);
  run(game, 2.1);
  assert.deepEqual([near, behind, boss, slant, far].map((m) => [m.to.x, m.to.y]), [[13, 4], [14, 4], [7, 4], [10, 1], [10, 7]]);
  assert.deepEqual([near, behind, slant, far].map((m) => 5000 - m.hp), [100, 100, 100, 0]);
  assert.equal(hero.cooldowns.bash > 7, true);
});

test('Building bash pushes no further than a wall', () => {
  const { game, hero } = setup(['######', '#....#', '######'], [1, 1], 'martial');
  hero.skills.hand.level = 6;
  game.swing = 9;
  const m = Object.assign(spawn(game, 'troll', { x: 3, y: 1 }), { stun: 9 });
  use(game, kick('bash'));
  run(game, 2.1);
  assert.equal(m.to.x, 4);
});

test('with Jumpkick on, pressing a foe leaps at them, once for each press', () => {
  const leapt = (hand, x, before = () => {}) => {
    const { game, hero, foes: [m] } = dojo(hand, [x]);
    before(game, hero);
    attack(game, m);
    run(game, 1 / 60);
    return hero.cooldowns.jumpkick > 0;
  };
  assert.deepEqual([1, 2, 3, 5].map((x) => leapt(5, x)), [false, true, true, false]);
  assert.deepEqual([[9, 5], [10, 4], [19, 6], [20, 5], [20, 7]].map(([hand, x]) => leapt(hand, x)), [false, true, false, true, false]);
  assert.equal(leapt(4, 2), false);
  assert.equal(leapt(5, 2, (game) => use(game, kick('jumpkick'))), false);
  assert.equal(leapt(5, 2, (game) => { use(game, kick('jumpkick')); use(game, kick('jumpkick')); }), true);

  // From out of reach the hero walks up and leaps on the way.
  const { game, hero, foes: [m] } = dojo(5, [8]);
  attack(game, m);
  run(game, 2);
  assert.ok(hero.cooldowns.jumpkick > 0 && game.me.to.x === 7);
  // Nothing more happens until the next press.
  travel(game, { x: 4, y: 0 });
  hero.cooldowns = {};
  game.target = m;
  run(game, 1);
  assert.ok(!hero.cooldowns.jumpkick);
});

test('Jumpkick takes 5 seconds, none after a kill, and the switch is saved', () => {
  for (const hp of [1, 1e6]) {
    const { game, hero, foes: [m] } = dojo(60, [3], hp);
    game.rng = () => 0.5;
    assert.equal(useAbility(game, kick('jumpkick'), m), null);
    assert.equal(hero.cooldowns.jumpkick, hp === 1 ? 0 : 5);
  }
  const { game } = dojo(5, []);
  use(game, kick('jumpkick'));
  assert.equal(toSave(game).hero.leapOff, true);
});

test('Storm fist strikes everyone on a line of five squares, then fire and hail rain on it for 3 seconds', () => {
  const { game, hero, foes } = dojo(60, [2, 5, 6]);
  const beside = Object.assign(spawn(game, 'troll', { x: 3, y: 0 }), { hp: 1e6, maxHp: 1e6, stun: 99 });
  game.rng = () => 0.5;
  assert.equal(useAbility(game, kick('stormfist'), foes[0]), null);
  assert.deepEqual([...foes, beside].map((m) => m.hp < 1e6), [true, true, false, true]);
  const { hp } = foes[1];
  hero.weapon.range = 0; // no blows of one's own
  run(game, 1.5);
  assert.ok(foes[1].hp < hp && foes[1].slowed > 0, 'it burns and slows');
  run(game, 2);
  const after = foes[1].hp;
  run(game, 2);
  assert.equal(foes[1].hp, after);
  assert.equal(foes[2].hp, 1e6);
});

test('a line goes through its target at any slant, and stops at a wall', () => {
  const { game } = setup(['......', '......', '......', '....#.', '......'], [0, 0], 'martial');
  const cells = (x, y, range = 5) => lineTo(game, { to: { x, y } }, range).map((c) => `${c.x},${c.y}`);
  for (const [x, y] of [[3, 1], [1, 3], [2, 2], [5, 2]]) assert.ok(cells(x, y).includes(`${x},${y}`));
  assert.deepEqual(cells(1, 0, 3), ['1,0', '2,0', '3,0']);
  assert.ok(!cells(3, 2).includes('4,3'));
});

// How far the hero walks east in a second.
const stride = (game) => {
  const from = position(game.me).x;
  run(game, 1, { dx: 1 });
  return position(game.me).x - from;
};
const wide = Array(5).fill('.'.repeat(40));

test('a giant charges up to three squares, stuns for half a second, and needs five to do it again', () => {
  const { game, hero } = setup(wide, [10, 2]);
  hero.hp = hero.maxHp = 1e6;
  const giant = spawn(game, 'giant', { x: 14, y: 2 }, { state: 'hunt', special: 99 });
  run(game, 0.3);
  assert.equal(giant.to.x, 11);
  assert.ok(game.me.stun > 0.3 && game.me.stun <= RAM.stun);
  run(game, 0.5);
  assert.equal(game.me.stun, 0);
  // Out of reach again, it has to walk until the five seconds are over.
  const again = () => { travel(game, { x: 24, y: 2 }); Object.assign(giant, { from: { x: 28, y: 2 }, to: { x: 28, y: 2 }, t: 0, state: 'hunt' }); };
  again();
  run(game, 0.3);
  assert.ok(giant.to.x >= 27 && !game.me.stun);
  run(game, 4);
  again();
  run(game, 0.3);
  assert.ok(game.me.stun > 0);
});

test('a fighter’s Heal gives back as much health as the vow, and does no more', () => {
  const { game, hero } = setup(['.'], [0, 0], 'fighter');
  hero.level = 8;
  refresh(hero);
  hero.hp = 5;
  hero.status.poison = 5;
  use(game, CLASSES.fighter.abilities.at(-1));
  assert.equal(Math.round(hero.hp), Math.round(5 + hero.maxHp * 0.75));
  assert.ok(hero.status.poison && !hero.status.ward);
  hero.hp = 5;
  use(game, CLASSES.fighter.abilities.at(-1)); // too soon
  assert.equal(hero.hp, 5);
});

const moveOf = (id) => CLASSES.fighter.abilities.find((a) => a.id === id);
test('a brace takes half of all damage for two seconds, holds off stuns and pushes, and is back after ten', () => {
  const { game, hero } = setup(wide, [10, 2]);
  hero.level = 6;
  hero.hp = hero.maxHp = 1000;
  use(game, moveOf('brace'));
  run(game, 1.9);
  hero.hp = 1000;
  hurtHero(game, 100, 'a test');
  assert.equal(hero.hp, 950);
  assert.equal(stunHero(game, 2), false);
  shove(game, { x: 9, y: 2 }, SHOVE.charge);
  assert.ok(!game.me.stun && !game.me.shoved);
  run(game, 0.2);
  use(game, moveOf('brace')); // too soon
  hero.hp = 1000;
  hurtHero(game, 100, 'a test');
  assert.equal(hero.hp, 900);
  assert.equal(stunHero(game, 2), true);
  shove(game, { x: 9, y: 2 }, SHOVE.charge);
  assert.ok(game.me.stun && game.me.shoved);
  run(game, 8);
  use(game, moveOf('brace'));
  assert.ok(hero.status.brace);
});

test('the slam pushes everyone beside the hero back a square, bosses too, and strikes them for half of what was absorbed', () => {
  const { game, hero } = setup(wide, [10, 2]);
  hero.level = 6;
  hero.hp = hero.maxHp = 1000;
  const foe = (kind, x, y) => Object.assign(spawn(game, kind, { x, y }), { hp: 5000, maxHp: 5000, stun: 9 });
  game.swing = 9;
  const beside = [foe('troll', 11, 2), foe('troll', 9, 1), foe('giant', 9, 2)], far = foe('troll', 13, 2);
  const starts = beside.map((m) => ({ ...m.to }));
  use(game, moveOf('brace'));
  hurtHero(game, 400, 'a test');
  run(game, 1.8);
  assert.ok(beside.every((m, i) => m.hp === 5000 && distance(m.to, starts[i]) === 0));
  run(game, 0.4);
  for (const [i, m] of beside.entries()) {
    assert.equal(m.hp, 4900);
    assert.equal(distance(m.to, starts[i]), 1);
    assert.equal(distance(m.to, game.me.to), 2);
    assert.deepEqual(position(m), { x: m.to.x + (m.off?.x ?? 0), y: m.to.y + (m.off?.y ?? 0) }); // there already, though stunned
  }
  assert.equal(far.hp, 5000);
  assert.equal(far.to.x, 13);
});

test('a slam barely hurts one that only a glowing weapon bites', () => {
  const { game, hero } = setup(wide, [10, 2]);
  hero.level = 6;
  hero.hp = hero.maxHp = 1000;
  game.swing = 9;
  const king = Object.assign(spawn(game, 'trollking', { x: 11, y: 2 }), { stun: 9 }), { hp } = king;
  use(game, moveOf('brace'));
  hurtHero(game, 400, 'a test');
  run(game, 2.1);
  assert.deepEqual([hp - king.hp, king.to.x], [35, 12]);
});

test('a slam against a wall still strikes, one that absorbed nothing only pushes', () => {
  const { game, hero } = setup(['###', '...', '###'], [1, 1]);
  hero.level = 6;
  hero.hp = hero.maxHp = 1000;
  game.swing = 9; // no blows but the slam
  const m = Object.assign(spawn(game, 'troll', { x: 2, y: 1 }), { hp: 5000, maxHp: 5000, stun: 9 });
  use(game, moveOf('brace'));
  hurtHero(game, 400, 'a test');
  run(game, 2.1);
  assert.deepEqual([m.hp, m.to.x], [4900, 2]);
  const open = setup(wide, [10, 2]);
  open.hero.level = 6;
  const n = Object.assign(spawn(open.game, 'troll', { x: 11, y: 2 }), { stun: 9 });
  use(open.game, moveOf('brace'));
  run(open.game, 2.1);
  assert.deepEqual([n.hp, n.to.x], [n.maxHp, 12]);
});

test('a war cry gives one of everything for every five levels, for a minute, and is ready again after half of it', () => {
  const { game, hero } = setup(wide, [1, 2]);
  hero.level = 34;
  refresh(hero);
  const { str, dex, con } = hero.now, { haste } = hero, pace = stride(game);
  use(game, moveOf('cry'));
  assert.deepEqual(hero.now, { ...hero.now, str: str + 6, dex: dex + 6, con });
  assert.equal(hero.haste, haste + 6);
  assert.ok(Math.abs(stride(game) / pace - 1.06) < 0.01);
  run(game, 28);
  assert.ok(hero.cooldowns.cry > 0);
  run(game, 3);
  assert.equal(hero.cooldowns.cry, 0);
  assert.equal(fromSaveOf(hero).now.str, str + 6);
  run(game, 32);
  assert.deepEqual([hero.now.str, hero.now.dex, hero.haste, hero.fleet], [str, dex, haste, 0]);
});
// A hero as a save gives it back: figures worked out anew.
const fromSaveOf = (hero) => { const copy = structuredClone(hero); refresh(copy); return copy; };

test('a giant five squares away can’t reach the hero with a charge', () => {
  const { game } = setup(wide, [10, 2]);
  const giant = spawn(game, 'giant', { x: 15, y: 2 }, { state: 'hunt', special: 99 });
  run(game, 0.1);
  assert.ok(!giant.dash && !game.me.stun);
});

test('every snake, ghoul and spectre has a poison that takes 70% off the hero’s walk, until it ends or is cured', () => {
  for (const kind of Object.keys(MONSTERS).filter((k) => /cobra|viper|snake|serpent|cecil|ghoul|spectre/.test(k))) {
    const { game, hero } = setup(wide, [1, 2]);
    hero.hp = hero.maxHp = 1e6;
    const m = spawn(game, kind, { x: 1, y: 1 });
    game.rng = () => 0.1;
    monsterStrike(game, m, { sure: true });
    assert.ok(hero.status.poison && hero.status.slow, kind);
    game.monsters = [];
    const slow = stride(game);
    assert.ok(Math.abs(slow - 1.5) < 0.1, `${kind}: ${slow}`);
    addToBag(hero, make('antidote'));
    quaff(game, 'antidote');
    assert.ok(!hero.status.poison && !hero.status.slow);
    assert.ok(Math.abs(stride(game) - 5) < 0.1);
  }
  const { game, hero } = setup(wide, [1, 2]);
  game.rng = () => 0.1;
  monsterStrike(game, spawn(game, 'bee', { x: 1, y: 1 }), { sure: true });
  assert.ok(hero.status.poison && !hero.status.slow);
});

test('an ice storm slows whoever stands in it, and other storms don’t', () => {
  for (const [kind, slows] of [['icedragon', true], ['mama', true], ['riftdragon', true], ['pesclanor', true], ['dragon', false], ['ydnac', false]]) {
    const { game, hero } = setup(wide, [10, 2]);
    hero.hp = hero.maxHp = 1e6;
    const m = spawn(game, kind, { x: 13, y: 2 }, { state: 'hunt', special: 0, swing: 99, leapt: Infinity }); // the storm, not a jump
    run(game, 0.05);
    assert.ok(game.zones.length, kind);
    m.special = 99;
    run(game, 1.6);
    assert.equal(!!hero.status.slow, slows, kind);
  }
});

const field = Array(21).fill('.'.repeat(31));
const WIGHTS = Object.keys(MONSTERS).filter((k) => /wight/.test(MONSTERS[k].name));
const under = (game) => game.zones.some((z) => z.burning && z.cells.some((c) => c.x === game.me.to.x && c.y === game.me.to.y));

test('every wight calls down huge storms of hail, which hurt every second and slow', () => {
  assert.equal(WIGHTS.length, 5);
  for (const kind of WIGHTS) {
    const { game, hero } = setup(field, [15, 10]);
    hero.hp = hero.maxHp = 1e6;
    const m = spawn(game, kind, { x: 20, y: 10 }, { state: 'hunt', special: 0, swing: 99 });
    run(game, 0.05);
    assert.equal(game.zones.length, 1 + HAIL.others, kind);
    assert.ok(game.zones[0].cells.length >= 37, 'seven squares across');
    run(game, HAIL.delay - 0.1);
    assert.equal(hero.hp, 1e6, 'marked first');
    m.swing = 99;
    let hits = 0, before = hero.hp;
    for (let i = 0; i < HAIL.time * 60; i++) { run(game, 1 / 60); if (hero.hp < before) hits++; before = hero.hp; }
    assert.equal(hits, HAIL.time / HAIL.beat, kind);
    assert.ok(hero.status.slow);
    run(game, HAIL.lingers + 0.2);
    assert.ok(!hero.status.slow);
  }
});

test('whoever reacts in time walks out of the hail, two storms hurt no more than one, and it outlasts the wight', () => {
  const { game, hero } = setup(field, [15, 10]);
  hero.hp = hero.maxHp = 1e6;
  const m = spawn(game, 'wight', { x: 20, y: 10 }, { state: 'hunt', special: 0, swing: 99 });
  run(game, 0.3);
  const [big] = game.zones;
  game.zones = [big];
  run(game, HAIL.delay - 0.3, { dy: -1 });
  assert.ok(!under(game));
  assert.equal(hero.hp, 1e6);

  place(game.me, { x: 15, y: 10 });
  game.zones.push({ ...big, cells: [...big.cells] });
  run(game, 0.9);
  assert.ok(under(game));
  assert.ok(Math.abs(1e6 - hero.hp - Math.round(big.damage)) <= 1);
  m.hp = 0;
  run(game, 0.05);
  assert.ok(game.zones.length);
  run(game, HAIL.time);
  assert.equal(game.zones.length, 0);
});

test('six wights take turns, and always leave a way out of the hail', () => {
  const { game, hero } = setup(Array(81).fill('.'.repeat(121)), [60, 62]);
  for (let i = 0; i < 6; i++) spawn(game, 'cryptguard', { x: 62 + (i % 3), y: 61 + Math.floor(i / 3) }, { state: 'hunt', special: 0, swing: 1e9 });
  const away = dodger(game), casts = [];
  for (let i = 0; i < 60 * 20; i++) {
    hero.hp = hero.maxHp = 1e6;
    update(game, 1 / 20, away() ?? { dx: 0, dy: 0 });
    if (game.hailed !== casts.at(-1)) casts.push(game.hailed);
    assert.ok(!hero.status.slow, `in the hail at ${game.time}`);
  }
  assert.ok(casts.length >= 12, `${casts.length} storms`);
  casts.forEach((t, i) => assert.ok(!i || t - casts[i - 1] >= HAIL.gap - 1e-6));
});

test('no hail falls where there is no way out of it, or through a wall', () => {
  const cell = setup(['#######', '#.....#', '#######'], [1, 1]);
  spawn(cell.game, 'wight', { x: 5, y: 1 }, { state: 'hunt', special: 0, swing: 99 });
  run(cell.game, 2);
  assert.equal(cell.game.zones.length, 0);

  const { game } = setup(field.map((r, y) => (y === 9 ? '#'.repeat(31) : r)), [15, 10]);
  spawn(game, 'wight', { x: 20, y: 10 }, { state: 'hunt', special: 0, swing: 99 });
  run(game, 0.05);
  assert.ok(game.zones.length && game.zones.every((z) => z.cells.every((c) => c.y > 9)));
});

test('a spider’s net holds for a second, but the hero can still fight, shake it off, or cure it', () => {
  const { game, hero } = setup(wide, [10, 2]);
  hero.hp = hero.maxHp = 1e6;
  const spider = spawn(game, 'spider', { x: 13, y: 2 });
  const cast = (roll) => {
    game.me.loose = 0;
    game.rng = () => roll;
    throwNet(game, spider);
    for (let i = 0; i < 60 && game.shots.length; i++) run(game, 1 / 60);
  };
  cast(netResist(hero) - 0.01);
  assert.ok(!hero.status.net);
  cast(0.99);
  assert.equal(hero.status.net, NET.hold);
  spider.hp = 0;
  const { x } = position(game.me);
  run(game, 0.9, { dx: 1 });
  assert.equal(position(game.me).x, x);
  run(game, 0.5, { dx: 1 });
  assert.ok(position(game.me).x > x + 1);
  cast(0.99);
  addToBag(hero, make('antidote'));
  quaff(game, 'antidote');
  assert.ok(!hero.status.net);
});

test('both kinds of spider throw nets by themselves, and a pack can’t hold the hero for good', () => {
  for (const kind of ['spider', 'cityspider']) {
    const { game, hero } = setup(wide, [10, 2]);
    hero.hp = hero.maxHp = 1e6;
    hero.status.focus = 1e6;
    for (let i = 0; i < 4; i++) spawn(game, kind, { x: 13, y: i }, { state: 'hunt', hp: 1e6, maxHp: 1e6 });
    let held = 0;
    for (let t = 0; t < 40; t += 0.1) { run(game, 0.1); if (hero.status.net) held += 0.1; }
    assert.ok(held > 1 && held < 16, `${kind}: ${held}`);
  }
});

test('balm heals a fifth five times, three quarters of a second apart, the elixir fills everything, and both make you wait', () => {
  const { game, hero } = setup(['.'], [0, 0], 'wizard');
  Object.assign(hero, { hp: 1, mp: 0 });
  game.calm = 0;
  quaff(game, 'balm');
  let ticks = 0;
  for (let t = 0; t < 5; t += 0.05) {
    const { hp } = hero;
    run(game, 0.05);
    if (hero.hp - hp > hero.maxHp * 0.15) ticks++;
    if (Math.abs(t - 0.65) < 0.01) assert.equal(ticks, 0);
    if (Math.abs(t - 0.8) < 0.01) assert.equal(ticks, 1);
  }
  assert.equal(ticks, 5);
  assert.equal(hero.hp, hero.maxHp);
  assert.ok(hero.cooldowns.balm > 6.8 && hero.cooldowns.balm < 7.2);
  hero.hp = 1;
  quaff(game, 'balm');
  assert.ok(!hero.status.balm);
  quaff(game, 'elixir');
  assert.deepEqual([hero.hp, hero.mp, hero.st], [hero.maxHp, hero.maxMp, hero.maxSt]);
  hero.hp = 1;
  quaff(game, 'elixir');
  assert.equal(hero.hp, 1);
});

test('Refresh restores a tenth of health and 15% of mana five times, three quarters of a second apart, and takes 30 seconds', () => {
  const { game, hero } = setup(['.'], [0, 0], 'wizard');
  const spell = CLASSES.wizard.abilities.find((a) => a.id === 'refresh');
  hero.skills.magic.level = 6;
  Object.assign(hero, { maxHp: 1000, maxMp: 1000, hp: 1000, mp: 1000 });
  assert.match(useAbility(game, spell), /need/);
  assert.ok(!hero.cooldowns.refresh);
  Object.assign(hero, { hp: 100, mp: 0 });
  game.calm = 0;
  assert.equal(useAbility(game, spell), null);
  assert.equal(hero.cooldowns.refresh, 30);
  const beats = [];
  for (let t = 0.05; t < 4.8; t += 0.05) {
    const { hp, mp } = hero;
    run(game, 0.05);
    if (hero.hp - hp < 50) continue;
    beats.push(t);
    assert.equal(Math.round(hero.hp - hp), 100);
    assert.ok(hero.mp - mp >= 150 && hero.mp - mp < 153);
  }
  assert.deepEqual(beats.map((t) => Math.round(t / 0.75)), [1, 2, 3, 4, 5]);
  assert.equal(Math.round(hero.hp), 600);
  assert.ok(!hero.status.refresh);
  hero.hp = 1;
  useAbility(game, spell);
  assert.ok(!hero.status.refresh);
});

test('buttons run from attacks to buffs, and end with the heal', () => {
  const order = (cls) => buttonsOf(CLASSES[cls]).map((a) => a.id).join(' ');
  assert.equal(order('knight'), 'power sweep roar brace cry vow');
  assert.equal(order('fighter'), order('knight'));
  assert.equal(order('martial'), 'chainkick roundhouse bash stormfist flurry jumpkick focus mend');
  assert.equal(order('thief'), 'trap knives venom speed decoy hide riposte cleanse');
  assert.equal(order('wizard'), 'missile fireball icestorm nova icespear firestorm shield refresh');
  assert.equal(order('thaum'), 'curse stun turn lightning death light strength heal');
});

test('wizards and thieves see further underground without a spell, and nobody else does', () => {
  for (const cls of Object.keys(CLASSES)) {
    const { hero } = setup(['.'], [0, 0], cls);
    assert.equal(sightOf(hero, { dark: true }), ['wizard', 'thief'].includes(cls) ? 11 : 7);
  }
});

test('magic missile gains one every 5 magic, one each for the nearest foes and then round again', () => {
  const missile = CLASSES.wizard.abilities.find((a) => a.id === 'missile');
  const volley = (magic, xs) => {
    const { game, hero } = setup(['............'], [0, 0], 'wizard');
    Object.assign(hero, { mp: 99, maxMp: 99 });
    hero.skills.magic.level = magic;
    const foes = xs.map((x) => spawn(game, 'troll', { x, y: 0 }));
    game.target = foes.at(-1);
    assert.equal(useAbility(game, missile, game.target), null);
    return foes.map((m) => game.shots.filter((s) => s.target === m).length);
  };
  assert.deepEqual([1, 4, 5, 9, 10, 15].map((magic) => volley(magic, [4])[0]), [1, 1, 2, 2, 3, 4]);
  assert.deepEqual(volley(5, [6, 2, 4]), [0, 1, 1]);
  assert.deepEqual(volley(20, [6, 2, 4]), [1, 2, 2]);
  assert.deepEqual(volley(10, [3, 11]), [3, 0]); // out of range
});

test('nova does the same damage to all around and stuns them for a second, further off with more magic', () => {
  const nova = CLASSES.wizard.abilities.find((a) => a.id === 'nova');
  const reached = (magic, kind = 'troll') => {
    const { game, hero } = setup(['.......'], [0, 0], 'wizard');
    Object.assign(hero, { mp: 99, maxMp: 99 });
    hero.skills.magic.level = magic;
    const foes = [1, 2, 3, 4, 5, 6].map((x) => spawn(game, kind, { x, y: 0 }));
    hero.magicPower = 20;
    foes.forEach((m, i) => Object.assign(m, { hp: 500, maxHp: 1000 * (i + 1) })); // whatever its full health
    assert.equal(useAbility(game, nova), null);
    const hit = foes.filter((m) => m.hp === 500 - 20 * nova.power && m.stun === 1);
    assert.ok(foes.every((m) => hit.includes(m) || (m.hp === 500 && !m.stun)));
    return hit.length;
  };
  assert.deepEqual([8, 9, 10, 19, 20, 30, 37, 38].map((magic) => reached(magic)), [1, 1, 2, 2, 3, 4, 4, 5]);
  assert.equal(reached(20, 'dragon'), 3); // bosses too
  const { game, hero } = setup(['....'], [0, 0], 'wizard');
  hero.skills.magic.level = 8;
  hero.mp = hero.maxMp = 99;
  spawn(game, 'troll', { x: 3, y: 0 });
  assert.match(useAbility(game, nova), /close/);
  assert.equal(hero.mp, 99);
});

test('fireball bursts on its target and all eight squares around it', () => {
  const { game, hero } = setup(['.......', '.......', '.......', '.......', '.......'], [0, 2], 'wizard');
  hero.mp = hero.maxMp = 99;
  const foes = [];
  for (let x = 3; x <= 6; x++) for (let y = 1; y <= 3; y++) foes.push(Object.assign(spawn(game, 'troll', { x, y }), { hp: 1e5, maxHp: 1e5, stun: 9 }));
  const target = foes.find((m) => m.to.x === 4 && m.to.y === 2);
  assert.equal(useAbility(game, CLASSES.wizard.abilities.find((a) => a.id === 'fireball'), target), null);
  run(game, 1);
  for (const m of foes) assert.equal(m.hp < 1e5, m.to.x <= 5);
});

test('rain hurts and slows the foes on its cells, over and over, and stops', () => {
  const { game } = setup(['......'], [0, 0], 'wizard');
  const [inside, outside, proof] = [['troll', 3], ['troll', 5], ['icedragon', 4]].map(([kind, x]) => Object.assign(spawn(game, kind, { x, y: 0 }), { hp: 1e5, maxHp: 1e5, stun: 99 }));
  rain(game, { cells: [{ x: 3, y: 0 }, { x: 4, y: 0 }], time: 3, every: 1, damage: 10, look: 'ice', slows: true });
  run(game, 0.5);
  assert.equal(inside.hp, 1e5 - 10);
  assert.ok(inside.slowed > 0 && !outside.slowed && !proof.slowed);
  run(game, 6);
  assert.deepEqual([inside.hp, outside.hp, proof.hp], [1e5 - 30, 1e5, 1e5]);
  assert.equal(inside.slowed, 0);
  assert.equal(game.rains.length, 0);
});

test('ice storm is hail that stays where the target stood, and slows', () => {
  const storm = CLASSES.wizard.abilities.find((a) => a.id === 'icestorm');
  const { game, hero } = setup(['..........', '..........'], [0, 0], 'wizard');
  hero.skills.magic.level = 7;
  hero.mp = hero.maxMp = 99;
  const [m, beside, away] = [4, 6, 9].map((x) => Object.assign(spawn(game, 'troll', { x, y: 0 }), { hp: 1e5, maxHp: 1e5, stun: 99 }));
  assert.equal(useAbility(game, storm, m), null);
  run(game, 0.6);
  assert.equal(game.rains.length, 1);
  assert.ok(m.hp < 1e5 && m.hp === beside.hp && m.slowed > 0 && away.hp === 1e5);
  const first = 1e5 - m.hp;
  run(game, 6);
  assert.equal(1e5 - m.hp, first * 5);
  assert.equal(game.rains.length, 0);
});

test('magic missile takes 10 seconds, and none at all after a kill', () => {
  const missile = CLASSES.wizard.abilities.find((a) => a.id === 'missile');
  for (const hp of [1, 1e6]) {
    const { game, hero } = setup(['......'], [0, 0], 'wizard');
    const m = spawn(game, 'troll', { x: 4, y: 0 });
    Object.assign(m, { hp, maxHp: hp });
    game.target = m;
    use(game, missile);
    assert.equal(hero.cooldowns.missile, 10);
    run(game, 1);
    assert.equal(hero.cooldowns.missile > 0, hp > 1);
  }
});

test('a returning hammer in the offhand is thrown at whoever the sword can’t reach', () => {
  for (const base of ['returnhammer', 'returnaxe']) {
    const { game, hero } = setup(['......'], [0, 0], 'fighter');
    hero.skills.sword.level = 10;
    const item = make(base);
    addToBag(hero, item);
    assert.equal(equip(hero, hero.bag.at(-1), 'shield'), null);
    assert.equal(hero.gear.weapon.base, 'shortsword');
    assert.equal(hero.gear.shield.base, base);
    assert.equal(hero.thrown.skill, 'sword');
    const m = spawn(game, 'troll', { x: 4, y: 0 });
    m.stun = 99;
    game.target = m;
    m.state = 'hunt';
    run(game, 6);
    assert.ok(m.hp < m.maxHp && game.me.to.x === 0, base);
    addToBag(hero, make('greatsword'));
    equip(hero, hero.bag.at(-1));
    assert.ok(!hero.thrown && !hero.gear.shield);
  }
  const { hero } = setup(['.'], [0, 0], 'wizard');
  addToBag(hero, make('returnaxe'));
  assert.ok(equip(hero, hero.bag.at(-1), 'shield'));
});

test('two weapon sets: the one put away takes no room, gives nothing, and swaps in at once', () => {
  const { game, hero } = setup(['...'], [0, 0], 'fighter');
  swapWeapons(game); // nothing to swap to
  assert.equal(hero.set, 1);
  assert.equal(hero.gear.weapon.base, 'shortsword');
  hero.hp = hero.maxHp - 5;
  const { ac, hp } = hero, bag = hero.bag.length;
  addToBag(hero, { base: 'silvermace', mods: { hp: 30, ac: 9 } });
  const { maxHp } = hero;
  assert.equal(equipIn(hero, 2, hero.bag.at(-1)), null);
  assert.equal(hero.bag.length, bag);
  assert.deepEqual([hero.set, hero.weapon.silver, hero.maxHp, hero.ac, hero.hp], [1, undefined, maxHp, ac, hp]);
  game.swing = 0.7;
  swapWeapons(game);
  assert.deepEqual([hero.set, hero.weapon.silver, hero.maxHp, hero.hp, game.swing], [2, true, maxHp + 30, hp, 0.7]);
  assert.equal(hero.spare.weapon.base, 'shortsword');
  game.me.stun = 1;
  swapWeapons(game);
  assert.equal(hero.set, 2);
  game.me.stun = 0;
  swapWeapons(game);
  assert.deepEqual([hero.set, hero.gear.weapon.base, hero.gear.shield.base, hero.ac], [1, 'shortsword', 'woodshield', ac]);
  assert.equal(unequipIn(hero, 2, 'weapon'), null);
  assert.equal(hero.bag.at(-1).base, 'silvermace');
  assert.deepEqual(hero.spare, {});
});

test('one shield does for both sets, but not beside a weapon for two hands or another shield', () => {
  const { hero } = setup(['.'], [0, 0], 'fighter');
  const put = (base, set, slot) => { addToBag(hero, make(base)); assert.equal(equipIn(hero, set, hero.bag.at(-1), slot), null); };
  const hands = () => [hero.gear.weapon?.base, hero.gear.shield?.base];
  put('silversword', 2);
  assert.equal(hero.gear.shield.base, 'woodshield');
  swapSets(hero);
  assert.deepEqual(hands(), ['silversword', 'woodshield']);
  swapSets(hero);
  assert.deepEqual(hands(), ['shortsword', 'woodshield']);
  put('greatsword', 2);
  swapSets(hero);
  assert.deepEqual(hands(), ['greatsword', undefined]);
  swapSets(hero);
  assert.deepEqual(hands(), ['shortsword', 'woodshield']);
  put('silversword', 2);
  put('returnaxe', 2, 'shield');
  swapSets(hero);
  assert.deepEqual(hands(), ['silversword', 'returnaxe']);
  assert.ok(hero.thrown);
  swapSets(hero);
  assert.deepEqual(hands(), ['shortsword', 'woodshield']);
  // With a full bag, a swap still works, and changing a set says no and leaves both as they were.
  while (addToBag(hero, make('dagger')));
  put('dagger', 2);
  while (addToBag(hero, make('dagger')));
  assert.ok(unequipIn(hero, 2, 'weapon'));
  assert.deepEqual([hero.set, hero.spare.weapon.base], [1, 'dagger']);
  swapSets(hero);
  assert.deepEqual(hands(), ['dagger', 'returnaxe']);
});

test('Ironbar turns ore and ytrill into a black broadsword', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  hero.gold = 600;
  addToBag(hero, make('ore'));
  assert.ok(forge(game));
  addToBag(hero, make('ytrill'));
  assert.equal(forge(game), null);
  assert.equal(hero.gold, 100);
  assert.equal(hero.bag.filter((i) => i.base === 'blacksword').length, 1);
  assert.ok(!hero.bag.some((i) => i.base === 'ore' || i.base === 'ytrill'));
});

test('a locker gives back what was put in it', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  const herb = make('antidote', 3), { qty } = herb;
  hero.bag.push(herb);
  assert.equal(stow(game, herb), null);
  addToBag(hero, make('antidote', 2));
  assert.equal(stow(game, hero.bag.find((i) => i.base === 'antidote')), null);
  assert.equal(hero.locker.length, 1);
  assert.equal(takeOut(game, hero.locker[0]), null);
  assert.equal(hero.bag.find((i) => i.base === 'antidote').qty, qty + 2);
  assert.equal(hero.locker.length, 0);
});

// ---- the real island. Skipped where the packed area hasn't been built. ----

const real = { skip: hasArea() ? false : 'needs game/area (see the README)' };

test('every land has one jeweler, in the safety of its town', real, () => {
  const lands = NPCS.filter((n) => n.role === 'jeweler').map((n) => { assert.ok(isSafe(...n.front)); return landAt(...n.at); });
  assert.deepEqual(lands.sort(), Object.keys(JEWELERS).sort());
});
const load = () => furnish(JSON.parse(readFileSync(AREA)));

test('the corner joins on the first dungeon level can be walked and fought across', real, () => {
  for (const [a, b] of [[[14, 72], [15, 73]], [[27, 69], [28, 70]]]) {
    const world = createWorld(load());
    const hero = createHero({ name: 'Test', cls: 'fighter', stats: rollStats('fighter', rngFrom(1)) });
    const game = createGame(world, hero, { at: a, random: rngFrom(1), populate: false });
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const foe = spawn(game, 'kobold', { x: b[0], y: b[1] });
    foe.hp = 1;
    attack(game, foe);
    for (let i = 0; i < 600 && game.monsters.includes(foe); i++) run(game, 1 / 60);
    assert.ok(!game.monsters.includes(foe), `the kobold at ${b} can be struck from ${a}`);
    place(game.me, { x: a[0], y: a[1] });
    run(game, 0.5, { dx, dy });
    assert.notDeepEqual(game.me.to, { x: a[0], y: a[1] });
    walkTo(game, { x: a[0], y: a[1] });
    run(game, 3);
    assert.deepEqual(position(game.me), { x: a[0], y: a[1] });
  }
});

test('the black passage on dungeon level 4 leads to the fire room', real, () => {
  const world = createWorld(load());
  const hero = createHero({ name: 'Test', cls: 'fighter', stats: rollStats('fighter', rngFrom(1)) });
  const game = createGame(world, hero, { at: [133, 82], random: rngFrom(1), populate: false });
  assert.ok(!world.found.size, 'without the secret doors on its other side');
  walkTo(game, { x: 128, y: 79 });
  run(game, 6);
  assert.deepEqual(position(game.me), { x: 128, y: 79 });
});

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
    const there = game.monsters.filter((m) => m.kind === q.kind && levelAt(m.home.x, m.home.y) === levelAt(...(q.lair ?? q.at)));
    assert.ok(there.length >= Math.min(q.count, 3), `${q.title}: ${there.length}`);
  }
  for (const s of SPAWNS) for (const [kind] of s.kinds) assert.ok(MONSTERS[kind], kind);
});

test('no stair or portal leaves the hero shut in', real, () => {
  const area = load();
  for (const to of [...LINKS.flatMap(([a, b]) => [a, b]), ...FALLS.map((f) => f.to), ...PORTALS.map((p) => p.at)]) {
    const world = createWorld(area);
    const hero = createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') });
    const game = createGame(world, hero, { populate: false });
    travel(game, { x: to[0], y: to[1] });
    // Without finding anything more, there is somewhere to go.
    const seen = new Set([world.key(...to)]), todo = [to];
    while (todo.length && seen.size < 30) {
      const [x, y] = todo.pop();
      for (const [dx, dy] of DIRS) {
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
  gainXp(game.hero, 5000);
  takeQuests(game);
  choosePrimary(game, QUESTS[2]);
  const save = JSON.parse(JSON.stringify(toSave(game)));
  assert.ok(readable(save));
  const again = fromSave(area, save);
  assert.deepEqual(again.me.to, game.me.to);
  assert.equal(again.hero.gold, 321);
  assert.equal(again.hero.level, game.hero.level);
  assert.deepEqual(again.quests, game.quests);
  assert.deepEqual([...again.explored], [...game.explored]);
  assert.ok(!readable({ version: 1, hero: { cls: 'nobody' } }));
  assert.ok(!readable(null));
});

// What the first version of the game wrote, with every item it had.
const OLD_ITEMS = `dagger silverdagger misericorde nightblade shortsword longsword greatsword katana broadsword blacksword mace hammer flail
  staff ramstaff ebonystaff shortbow longbow crossbow greatbow robe magerobe archrobe leather lizard trollvest chain plate wyvernplate dragonscale
  woodshield platedshield steelshield cap helm winghelm gloves chaingloves steelgloves crystalgloves boots crocboots steelboots ring amulet
  balm mana antidote recall`.split(/\s+/);
const oldSave = (hero, more) => ({
  version: 1, at: 1, pos: { x: 32, y: 18 }, time: 900, mark: null, quest: { index: 4, taken: true, count: 0 }, won: false,
  slain: ['koboldking'], portals: ['town'], found: [], explored: '',
  hero: { name: 'Old', cls: 'knight', body: 1, stats: { str: 16, dex: 12, con: 13, int: 9, wis: 14 }, level: 9, xp: 0, gold: 500, hp: 80, mp: 20, st: 110,
    skills: { sword: { level: 8, xp: 3 }, magic: { level: 4, xp: 0 } }, gear: { weapon: { base: 'katana', plus: 2 } }, bag: OLD_ITEMS.map((base) => ({ base, qty: 1 })), status: {}, cooldowns: {}, ...hero },
  ...more,
});

test('a hero from before the change keeps level, gear, gold and place in the bounties', real, () => {
  const area = load();
  const half = Math.round((10 * 9 ** 1.2 * 16) / 2);
  const save = oldSave({ xp: half });
  assert.ok(readable(save));
  const { hero, quest, slain } = fromSave(area, JSON.parse(JSON.stringify(save)));
  assert.equal(hero.level, 9);
  assert.ok(Math.abs(hero.xp / (1600 * 2 ** 6) - 0.5) < 0.01);
  // Potions are no longer things to carry. Two of the old ones are paid back.
  assert.equal(hero.gold, 532);
  assert.equal(hero.bag.length, OLD_ITEMS.length - 2);
  assert.equal(hero.gear.weapon.plus, 2);
  assert.deepEqual(hero.locker, []);
  assert.ok(quest.taken);
  assert.deepEqual(quest.paid, ['kobold', 'skeleton']);
  assert.equal(slain.size, 0);
  // Heroes now start at level 3, so no one is left below it.
  assert.equal(fromSave(area, oldSave({ level: 1, xp: 50 })).hero.level, 3);
  // A finished game stays finished, and one saved again is a new save.
  const done = fromSave(area, oldSave({ level: 18 }, { won: true, slain: ['dragon', 'lich'], quest: { index: 9, taken: false, count: 0 } }));
  assert.ok(done.won && done.quest.paid.length === QUESTS.length - 1 && done.slain.has('dragon'));
  assert.ok(readable(toSave(done)));
  assert.equal(toSave(done).version, 2);
});

test('both weapon sets are saved, and a save from before there were two still loads', real, () => {
  const area = load();
  const game = createGame(createWorld(area), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') }), { populate: false });
  const { hero } = game;
  addToBag(hero, { base: 'silversword', plus: 2 });
  equipIn(hero, 2, hero.bag.at(-1));
  swapSets(hero);
  const save = JSON.parse(JSON.stringify(toSave(game)));
  assert.ok(readable(save));
  const again = fromSave(area, save).hero;
  assert.deepEqual([again.set, again.gear.weapon, again.spare.weapon], [2, { base: 'silversword', plus: 2 }, { base: 'shortsword' }]);
  assert.ok(!readable({ ...save, hero: { ...save.hero, spare: { weapon: { base: 'nothing' } } } }));
  delete save.hero.set;
  delete save.hero.spare;
  assert.ok(readable(save));
  assert.deepEqual([fromSave(area, save).hero.set, fromSave(area, save).hero.spare], [1, {}]);
});

test('Trog Sr. lies by his barrel between the fires, and a save from before him finds him there, and the old gear under its new name', real, () => {
  const lair = BOSSES.find((b) => b.kind === 'trogsr'), game = createGame(createWorld(load()), createHero({ name: 'Old', cls: 'fighter' }));
  const save = JSON.parse(JSON.stringify(toSave(game)));
  save.monsters = save.monsters?.filter((m) => m.kind !== 'trogsr');
  save.hero.bag.push({ base: 'ring', name: 'Trog’s ring', mods: { str: 1, dex: 1, hp: 8 } });
  const back = fromSave(load(), save), there = back.monsters.filter((m) => m.kind === 'trogsr');
  assert.deepEqual(there.map((m) => [m.home.x, m.home.y]), [lair.at]);
  for (const x of [125, 127]) assert.ok(back.world.at(x, 80).fire);
  assert.ok(back.hero.bag.some((i) => i.name === 'Trog Jr.’s ring'));
});

test('Trog Jr. has a stair that works both ways, and a rope that leads up', real, () => {
  const { at } = BOSSES.find((b) => b.kind === 'trog');
  for (const only of [[[15, 82], [47, 82]], [[16, 79], [52, 79]]]) {
    const world = createWorld(load());
    const ways = LINKS.filter(([a]) => a[0] >= 15 && a[0] <= 18 && a[1] >= 78 && a[1] <= 85);
    assert.equal(ways.length, 2);
    for (const cell of ways.flatMap(([a, b]) => [a, b])) if (!only.some((c) => c.join() === cell.join())) world.stairs.delete(world.key(...cell));
    assert.ok(reach(world).has(world.key(...at)), `by ${only[1]}`);
    if (only[0][1] === 79) assert.ok(!world.stairs.has(world.key(...only[0])));
    else assert.deepEqual(world.stairs.get(world.key(...only[0])), { x: only[1][0], y: only[1][1], way: 'down' });
    assert.deepEqual(world.stairs.get(world.key(...only[1])), { x: only[0][0], y: only[0][1], way: 'up' });
  }
});

test('stairs are walked over, and taken only when asked', real, () => {
  // The one in the passage by the third level's garden, which has no way round.
  const world = createWorld(load());
  const game = createGame(world, createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') }), { populate: false });
  const [x, y] = [95, 71];
  travel(game, { x: x + 2, y });
  walkTo(game, { x: x - 2, y });
  run(game, 3);
  assert.deepEqual(game.me.to, { x: x - 2, y });
  climb(game);
  assert.deepEqual(game.me.to, { x: x - 2, y });
  walkTo(game, { x, y });
  run(game, 2);
  assert.deepEqual(game.me.to, { x, y });
  climb(game);
  const below = { ...game.me.to };
  assert.notDeepEqual(below, { x, y });
  climb(game); // too soon after the first
  assert.deepEqual(game.me.to, below);
  run(game, 1);
  // Something came to stand at the other end meanwhile.
  const m = spawn(game, 'orc', { x, y });
  climb(game);
  assert.deepEqual(game.me.to, { x, y });
  assert.ok(m.to.x !== x || m.to.y !== y);
});

test('open air drops the hero, hurt and stunned, unless something breaks the fall', real, () => {
  for (const { at: [x, y], to, floors } of FALLS) for (const soft of [null, 'boots', 'thief']) {
    const world = createWorld(load());
    const hero = createHero({ name: 'T', cls: soft === 'thief' ? 'thief' : 'fighter', stats: rollStats('fighter') });
    hero.boon = 500; // enough to live through five floors
    refresh(hero);
    hero.hp = hero.maxHp;
    if (soft === 'boots') { hero.gear.feet = make('featherboots'); refresh(hero); }
    const game = createGame(world, hero, { populate: false });
    const way = DIRS.find(([a, b]) => world.canStep(x, y, a, b) && !world.at(x + a, y + b).air);
    if (!way) continue; // the middle of a wider hole
    const [dx, dy] = way;
    travel(game, { x: x + dx, y: y + dy });
    walkTo(game, { x, y });
    run(game, 0.6);
    assert.deepEqual(game.me.to, { x: to[0], y: to[1] });
    assert.equal(Math.round(hero.maxHp - hero.hp), soft ? 0 : 50 * floors);
    run(game, 0.5, { dx: 0, dy: 1 });
    run(game, 0.5, { dx: 1, dy: 0 });
    if (!soft) {
      assert.deepEqual(game.me.to, { x: to[0], y: to[1] });
      quaff(game, 'elixir');
      assert.ok(hero.hp < hero.maxHp);
      run(game, 3);
      quaff(game, 'elixir');
      assert.equal(hero.hp, hero.maxHp);
    }
  }
});

test('routes lead around open air', real, () => {
  const world = createWorld(load());
  const path = findPath(world, { x: 17, y: 78 }, { x: 17, y: 80 });
  assert.deepEqual({ ...path.at(-1) }, { x: 17, y: 80 });
  assert.ok(path.every((c) => !world.at(c.x, c.y).air));
});

test('the ring in the square opens on a first visit', real, () => {
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') }), { populate: false });
  walkTo(game, { x: 30, y: 17 });
  let opened;
  for (let i = 0; i < 200 && !opened; i++) { update(game, 0.05, { dx: 0, dy: 0 }); opened = game.events.find((e) => e.type === 'portal'); }
  assert.equal(opened?.portal.id, 'town');
});

test('the graveyard leads to the underworld, and the way out is always open', real, () => {
  const at = (id) => PORTALS.find((p) => p.id === id).at;
  assert.equal(levelAt(...at('grave')), 'island');
  assert.equal(levelAt(...at('under')), 'under');
  assert.ok(isSafe(...at('under')));
  const area = load();
  assert.ok(ROWS.every((r) => r.length === ROWS[0].length && [...r].every((c) => LEGEND[c])));
  const game = createGame(createWorld(area), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') }));
  const kinds = new Set(game.monsters.filter((m) => levelAt(m.home.x, m.home.y) === 'under').map((m) => m.kind));
  for (const s of SPAWNS.filter((s) => levelAt(...s.box) === 'under')) assert.ok(s.kinds.some(([k]) => kinds.has(k)), s.kinds.join());
  assert.ok(kinds.has('icedragon') && kinds.has('ratking'));
  // Every other cell of the map is where it was before the underworld was added.
  const plain = JSON.parse(readFileSync(AREA));
  assert.equal(area.width, plain.width);
  assert.equal(plain.height, TOP);
});

test('falling costs a tenth of the gold and some experience, and nothing else', real, () => {
  const { hero, ...rest } = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter') }), { populate: false });
  const game = Object.assign(rest, { hero });
  travel(game, { x: 30, y: 112 });
  hero.gold = 200;
  const before = structuredClone({ stats: hero.stats, skills: hero.skills, gear: hero.gear, bag: hero.bag, level: hero.level, maxHp: hero.maxHp });
  hurtHero(game, 9999, 'the ice dragon');
  assert.ok(game.over);
  rise(game);
  assert.equal(hero.gold, 180);
  assert.equal(levelAt(game.me.to.x, game.me.to.y), 'island');
  for (const [k, v] of Object.entries(before)) assert.deepEqual(hero[k], v, k);
});

test('a bot gets through the first bounty', real, () => {
  const r = play('thaum', 2, { hours: 0.15 });
  assert.ok(r.quests.length >= 1 && r.level >= 4, `level ${r.level}, ${r.quests.length} bounties`);
});

const OPEN = Array.from({ length: 15 }, () => '.'.repeat(30));
const ability = (cls, id) => CLASSES[cls].abilities.find((a) => a.id === id);

test('a hidden thief is looked for where they were, heals, and strikes once for three times as much', () => {
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  const m = spawn(game, 'orc', { x: 13, y: 7 });
  m.state = 'hunt';
  hero.hp = hero.maxHp * 0.5;
  use(game, ability('thief', 'hide'));
  run(game, 3, { dx: -1 });
  assert.ok(hero.hp > hero.maxHp * 0.6);
  assert.equal(m.state, 'hunt');
  assert.ok(Math.abs(m.to.x - 10) <= 2, 'it searches where the hero was');
  run(game, 4);
  assert.notEqual(m.state, 'hunt', 'it gives up');

  assert.ok(hero.status.hidden && !hero.cooldowns.hide);
  const mana = hero.mp;
  use(game, ability('thief', 'hide'));
  assert.equal(hero.mp, mana, 'hiding twice costs nothing');
  Object.assign(m, { hp: 9999, maxHp: 9999 });
  attack(game, m);
  for (let i = 0; i < 600 && hero.status.hidden; i++) run(game, 1 / 60);
  assert.ok(!hero.status.hidden && m.hp < 9999);
  assert.ok(hero.cooldowns.hide > 9, 'the wait begins when the thief is seen');
});

test('running unseen costs no stamina, and poison keeps wounds open', () => {
  const { game, hero } = setup(OPEN, [2, 7], 'thief');
  use(game, ability('thief', 'hide'));
  run(game, 2, { dx: 1, run: true });
  assert.equal(hero.st, hero.maxSt);
  hero.hp = 10;
  Object.assign(hero, { poison: 0 });
  hero.status.poison = 0.9;
  run(game, 0.5);
  assert.ok(hero.hp <= 10);
});

test('riposte turns every blow and arrow aside and answers those who are near', () => {
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  const m = spawn(game, 'orc', { x: 11, y: 7 }), archer = spawn(game, 'orc', { x: 16, y: 7 });
  Object.assign(m, { hp: 9999, maxHp: 9999 });
  use(game, ability('thief', 'riposte'));
  for (let i = 0; i < 40; i++) { monsterStrike(game, m); monsterStrike(game, archer); }
  for (const s of game.shots) s.land();
  assert.equal(hero.hp, hero.maxHp);
  assert.ok(m.hp < 9999);
  assert.equal(archer.hp, archer.maxHp);
  game.me.stun = 1;
  for (let i = 0; i < 40 && !game.over; i++) monsterStrike(game, m);
  assert.ok(hero.hp < hero.maxHp, 'not while stunned');
});

test('a martial artist blocks with bare hands, and strikes back on one block in five', () => {
  const { game, hero, foes: [m] } = dojo(20, [1]);
  assert.deepEqual([guardOf(hero).odds, guardOf(hero).far], [0.25, 0]);
  hero.hp = hero.maxHp = 1e6;
  const fights = (...rolls) => {
    const before = [hero.hp, m.hp];
    game.rng = () => rolls.shift() ?? 0.5;
    monsterStrike(game, m);
    return [hero.hp < before[0], m.hp < before[1]];
  };
  assert.deepEqual(fights(0.24, 0.19), [false, true]); // blocked, and answered
  assert.deepEqual(fights(0.24, 0.21), [false, false]);
  assert.deepEqual(fights(0.26, 0.5), [true, false]); // not blocked, and no lucky miss
  addToBag(hero, make('shortsword'));
  equip(hero, hero.bag.at(-1));
  assert.equal(guardOf(hero).odds, 0);
});

test('a thief parries by what the hands hold, and strikes back with a dagger or a mace', () => {
  // main hand, offhand, odds up close, odds from afar, whether it strikes back
  for (const [cls, main, off, odds, far, answers] of [
    ['thief', 'dagger', null, 0.35, 0, true], ['thief', 'mace', null, 0.35, 0, true], ['thief', 'longsword', 'dagger', 0.35, 0, true],
    ['thief', 'dagger', 'dagger', 0.45, 0, true], ['thief', 'returnaxe', null, 0.35, 0.35, false], ['thief', 'longsword', 'returnhammer', 0.35, 0.35, false],
    ['thief', 'dagger', 'returnhammer', 0.35, 0.35, true], ['thief', 'longsword', null, 0.25, 0, false], ['thief', 'crossbow', null, 0, 0, false], ['fighter', 'mace', null, 0, 0, false]]) {
    const { game, hero } = setup(OPEN, [10, 7], cls);
    delete hero.gear.shield;
    hero.gear.weapon = make(main);
    if (off) { addToBag(hero, make(off)); assert.equal(equip(hero, hero.bag.at(-1), 'shield'), null); }
    refresh(hero);
    for (const [x, want] of [[11, odds], [16, far]]) {
      const m = spawn(game, 'orc', { x, y: 7 });
      let turned = 0, answered = 0;
      for (let i = 0; i < 2000; i++) {
        hero.hp = hero.maxHp;
        Object.assign(m, { hp: 9999, maxHp: 9999 });
        game.events.length = 0;
        game.shots = [];
        monsterStrike(game, m);
        for (const s of game.shots) s.land();
        if (game.events.some((e) => ['parried', 'blocked', 'dodged'].includes(e.text))) turned++;
        if (m.hp < 9999) answered++;
      }
      assert.ok(Math.abs(turned / 2000 - want) < 0.04, `${cls} ${main} ${off} ${x} ${turned}`);
      assert.equal(answered, answers && x === 11 ? turned : 0, `${cls} ${main} ${off}`);
    }
  }
  const { hero } = setup(OPEN, [10, 7]);
  addToBag(hero, make('dagger'));
  assert.notEqual(equip(hero, hero.bag.at(-1), 'shield'), null, 'only thieves hold a dagger there');
});

test('the first blow from hiding never misses, and goes by the weapon', () => {
  for (const [arm, stunned, times] of [['dagger', false, 4], ['mace', true, 3], ['crossbow', false, 3]]) {
    let total = 0, plain = 0;
    for (let i = 0; i < 300; i++) {
      const { game, hero } = setup(['....'], [0, 0], 'thief');
      hero.gear.weapon = make(arm);
      refresh(hero);
      const m = spawn(game, 'orc', { x: 1, y: 0 });
      Object.assign(m, { hp: 9999, maxHp: 9999 });
      game.rng = rngFrom(i);
      hero.status.hidden = 60;
      game.swing = 1.6;
      assert.ok(heroStrike(game, m));
      total += 9999 - m.hp;
      assert.equal(m.stun > 0, stunned);
      assert.equal(game.swing < 0.5, arm === 'crossbow', 'a critical reloads a bow, and only a bow');
      const d = weaponDamage(hero);
      plain += (d.min + d.max) / 2;
    }
    assert.ok(Math.abs(total / plain - times) < 0.3, `${arm} ${total / plain}`);
  }
});

test('a critical reloads a thief’s crossbow at once, and nobody else’s', () => {
  for (const [cls, odds] of [['thief', 0.15], ['fighter', 0]]) {
    const { game, hero } = setup(['........'], [0, 0], cls);
    hero.gear.weapon = make('crossbow');
    refresh(hero);
    const m = spawn(game, 'orc', { x: 5, y: 0 });
    let hits = 0, quick = 0;
    for (let i = 0; i < 3000; i++) {
      Object.assign(m, { hp: 9999, maxHp: 9999 });
      game.swing = 1.6;
      if (heroStrike(game, m)) hits++;
      if (game.swing < 0.5) quick++;
    }
    assert.ok(Math.abs(quick / hits - odds) < 0.03, `${cls} ${quick / hits}`);
  }
});

test('a coated weapon poisons six hits: arrows slow, daggers build it up, the undead don’t mind', () => {
  const coated = (arm, kind) => {
    const { game, hero } = setup(OPEN, [10, 7], 'thief');
    hero.gear.weapon = make(arm);
    hero.skills.magic.level = 4;
    refresh(hero);
    hero.mp = 99;
    use(game, ability('thief', 'venom'));
    assert.equal(hero.coats, 6);
    const m = spawn(game, kind, { x: 11, y: 7 }, { hp: 9999, maxHp: 9999 });
    return { game, hero, m, hit: () => heroStrike(game, m, 1, hero.weapon, true) };
  };
  const bow = coated('crossbow', 'orc');
  bow.hit();
  assert.ok(bow.m.slowed > 0 && bow.m.poison.doses === 2);
  bow.game.swing = 99;
  const { hp } = bow.m;
  travel(bow.game, { x: 25, y: 7 });
  bow.m.stun = 9;
  run(bow.game, 3.9);
  const ticks = (hp - bow.m.hp) / Math.round(bow.m.poison.dps);
  assert.equal(ticks, 3);
  run(bow.game, 0.3);
  assert.equal((hp - bow.m.hp) / Math.round(2 * (0.5 + bow.hero.level * 0.4)), 4, 'four seconds, four ticks');
  assert.ok(!bow.m.poison && !bow.m.slowed);

  const knife = coated('dagger', 'orc');
  for (let n = 1; n <= 6; n++) { knife.hit(); assert.equal(knife.m.poison.doses, Math.min(3, n)); }
  assert.ok(!knife.m.slowed && !knife.hero.status.venom);

  const bones = coated('dagger', 'skeleton');
  bones.hit();
  assert.ok(!bones.m.poison && bones.hero.coats === 6);
});

test('a decoy draws the hunters off until they are struck, and holds a boss for less', () => {
  for (const [kind, holds] of [['wolf', 5], ['trog', 2]]) {
    const { game, hero } = setup(OPEN, [10, 7], 'thief');
    hero.skills.magic.level = 3;
    const m = spawn(game, kind, { x: 11, y: 7 });
    Object.assign(m, { state: 'hunt', special: 99, hp: 1e6, maxHp: 1e6 });
    use(game, ability('thief', 'decoy'));
    const before = hero.hp;
    run(game, holds - 0.2, { dx: -1 });
    assert.ok(distance(m.to, game.decoy.to) <= 1, `${kind} stays with the decoy`);
    assert.ok(hero.hp >= before);
    run(game, 0.4);
    assert.ok(!m.lured, `${kind} is fooled no longer`);
    run(game, 6);
    assert.equal(game.decoy, null);
    assert.ok(distance(m.to, game.me.to) <= 1, 'and goes for the hero again');
  }
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  hero.skills.magic.level = 3;
  const near = spawn(game, 'wolf', { x: 11, y: 7 }), other = spawn(game, 'wolf', { x: 9, y: 7 });
  for (const m of [near, other]) Object.assign(m, { state: 'hunt', hp: 1e6, maxHp: 1e6 });
  use(game, ability('thief', 'decoy'));
  run(game, 1);
  assert.ok(near.lured && other.lured, 'the hero does not strike by themselves');
  heroStrike(game, near);
  run(game, 0.1);
  assert.ok(!near.lured && other.lured, 'only the one who was struck turns round');
});

test('a hidden thief is looked for at the decoy', () => {
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  hero.skills.magic.level = 3;
  const m = spawn(game, 'wolf', { x: 13, y: 7 });
  m.state = 'hunt';
  use(game, ability('thief', 'decoy'));
  use(game, ability('thief', 'hide'));
  run(game, 5.2, { dx: -1 });
  assert.ok(hero.status.hidden && !game.decoy);
  assert.deepEqual(m.seen, { x: 10, y: 7 });
});

test('a cure keeps poison, nets and slowed legs off for 3 seconds', () => {
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  const spider = spawn(game, 'spider', { x: 11, y: 7 });
  game.rng = () => 0.5; // a net holds at this roll
  Object.assign(hero.status, { poison: 8, slow: 8, net: 1 });
  addToBag(hero, make('antidote'));
  quaff(game, 'antidote');
  assert.deepEqual(Object.keys(hero.status), ['immune']);
  game.monsters = [];
  caught(game, 'the spider');
  slowHero(hero, 4);
  game.rng = () => 0;
  monsterStrike(game, spider, { sure: true });
  assert.deepEqual(Object.keys(hero.status), ['immune']);
  run(game, 3.1);
  slowHero(hero, 4);
  monsterStrike(game, spider, { sure: true });
  assert.ok(hero.status.slow > 0 && hero.status.poison > 0);
});

test('a thief starts with two daggers and a crossbow, and sees secret doors from three squares off', () => {
  const { hero } = setup(OPEN, [10, 7], 'thief');
  assert.deepEqual([hero.gear.weapon.base, hero.gear.shield.base, hero.spare.weapon.base], ['dagger', 'dagger', 'lightcrossbow']);
  assert.ok(hero.off);
  swapSets(hero);
  assert.equal(hero.weapon.kind, 'bow');
  assert.equal(hero.gear.shield, undefined);
  for (const [cls, n] of [['thief', 1], ['fighter', 0]]) {
    const { game, world } = setup(['######', '#....?', '######'], [1, 1], cls);
    run(game, 0.25, { dx: 1 });
    assert.equal(world.found.size, n, cls);
  }
});

test('a trap waits for a foe, then hurts and holds everyone around it', () => {
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  hero.skills.magic.level = 7;
  hero.mp = hero.maxMp = 50;
  use(game, ability('thief', 'trap'));
  run(game, 0.8, { dx: -1 });
  const near = spawn(game, 'wolf', { x: 11, y: 7 }), behind = spawn(game, 'wolf', { x: 12, y: 8 }), boss = spawn(game, 'trog', { x: 9, y: 9 }), far = spawn(game, 'wolf', { x: 16, y: 7 });
  const all = [near, behind, boss, far];
  for (const m of all) Object.assign(m, { hp: 1000, maxHp: 1000, stun: 0.3 });
  run(game, 0.1);
  assert.ok(game.trap && near.hp === 1000, 'not ready yet');
  run(game, 0.15);
  assert.equal(game.trap, null);
  assert.deepEqual(all.map((m) => m.hp < 1000), [true, true, true, false]);
  assert.ok(near.stun > 2 && behind.stun > 2 && boss.stun > 0.7 && boss.stun <= 1);
  assert.equal(hero.hp, hero.maxHp);
});

test('a fan of knives strikes everyone close by, with poison, and surely from hiding', () => {
  const { game, hero } = setup(OPEN, [10, 7], 'thief');
  hero.skills.magic.level = 7;
  hero.maxMp = hero.mp = 50;
  const knives = ability('thief', 'knives');
  use(game, knives);
  assert.ok(hero.mp === 50 && !(hero.cooldowns.knives > 0), 'nobody near costs nothing');
  const foes = [[11, 7], [10, 10], [8, 5], [14, 7]].map(([x, y]) => Object.assign(spawn(game, 'orc', { x, y }), { hp: 1e4, maxHp: 1e4 }));
  use(game, ability('thief', 'venom'));
  use(game, ability('thief', 'hide'));
  swapSets(hero); // with a crossbow in hand as well
  use(game, knives);
  assert.deepEqual(foes.map((m) => m.hp < 1e4), [true, true, true, false]);
  assert.deepEqual(foes.map((m) => m.poison?.doses), [1, 1, 1, undefined]);
  assert.equal(hero.coats, 3);
  assert.ok(!hero.status.hidden);
});

// ---- bands and archers ----

const FIELD = Array.from({ length: 15 }, () => '.'.repeat(21));
const bandOf = (game, kind, count, at, extra = {}) => {
  const band = {};
  return Array.from({ length: count }, () => spawn(game, kind, at, { band, ...extra }));
};

test('only a band shares a cell, three at most, and never with a stranger', () => {
  const { game } = setup(FIELD, [1, 1]);
  const [a, b, c] = bandOf(game, 'kobold', 3, { x: 10, y: 7 });
  const { band } = a, stranger = spawn(game, 'kobold', { x: 11, y: 7 }), boss = spawn(game, 'trog', { x: 12, y: 7 });
  assert.equal(game.taken(10, 7, c), false);
  assert.equal(game.taken(10, 7, { band }), true, 'a fourth');
  b.hp = 0;
  assert.equal(game.taken(10, 7, { band }), false, 'room once one has fallen');
  assert.equal(game.taken(10, 7, stranger), true);
  assert.equal(game.taken(10, 7, boss), true);
  assert.equal(game.taken(11, 7, a), true);
});

test('a band roams together, and never more than three stand on a cell', () => {
  const { game } = setup(FIELD, [0, 0]);
  game.hero.status.hidden = 1e9;
  const all = bandOf(game, 'orc', 3, { x: 14, y: 9 });
  let together = 0, moved = 0;
  for (let i = 0; i < 1800; i++) {
    run(game, 1 / 30, {}, 1 / 30);
    if (all.every((m) => distance(m.to, all[0].to) <= 1)) together++;
    if (all[0].to.x !== 14 || all[0].to.y !== 9) moved++;
  }
  assert.ok(together > 1700, `${together}`);
  assert.ok(moved > 200, `${moved}`);
});

test('waking one of a band wakes them all, and those who share a cell stand apart', () => {
  const { game } = setup(FIELD, [1, 1]);
  const all = bandOf(game, 'kobold', 3, { x: 16, y: 12 });
  run(game, 1);
  const spots = new Set(all.map((m) => `${position(m).x.toFixed(1)},${position(m).y.toFixed(1)}`));
  if (all.every((m) => distance(m.to, all[0].to) === 0)) assert.equal(spots.size, 3);
  heroStrike(game, all[0], 0.01, undefined, true);
  assert.ok(all.every((m) => m.state === 'hunt'));
});

test('archers shoot, run to another spot in sight and shoot again, and can still be caught', () => {
  for (const count of [1, 3]) {
    const { game } = setup(FIELD, [3, 7]);
    game.hero.maxHp = game.hero.hp = 1e6;
    game.hero.regen = 0;
    const all = bandOf(game, 'skeletonarcher', count, { x: 9, y: 7 }, { state: 'hunt', hp: 1e6, maxHp: 1e6 });
    const spots = new Set();
    let arrows = 0;
    for (let i = 0; i < 900; i++) {
      run(game, 1 / 30, {}, 1 / 30);
      for (const e of game.events.splice(0)) if (e.type === 'sound' && e.name === 'arrow') arrows++;
      if (all.every((m) => !isMoving(m))) spots.add(`${all[0].to.x},${all[0].to.y}`);
      assert.ok(all.every((m) => distance(m.to, game.me.to) >= 1));
    }
    assert.ok(spots.size >= 4, `${count}: ${spots.size} spots`);
    assert.ok(arrows >= count * 6, `${count}: ${arrows} arrows`);
    // A hero who goes after them gets there.
    attack(game, all[0]);
    let beside = 0;
    for (let i = 0; i < 600; i++) {
      run(game, 1 / 30, {}, 1 / 30);
      if (distance(all[0].to, game.me.to) <= 1) beside++;
    }
    assert.ok(beside > 200, `${count}: ${beside}`);
  }
});

test('a sweep strikes everyone on a cell', () => {
  const { game } = setup(FIELD, [9, 7]);
  const all = bandOf(game, 'troll', 3, { x: 10, y: 7 }, { hp: 1e5, maxHp: 1e5, stun: 9 });
  game.hero.level = 20;
  refresh(game.hero);
  game.hero.st = game.hero.maxSt;
  const sweep = CLASSES.fighter.abilities.find((a) => a.kind === 'sweep');
  for (let i = 0; i < 12; i++) { game.hero.cooldowns = {}; game.hero.st = game.hero.maxSt; use(game, sweep); }
  assert.ok(all.every((m) => m.hp < m.maxHp));
});

test('a band that has fallen comes back as one', () => {
  const { game } = setup([...FIELD.map((r) => r + '.'.repeat(30))], [2, 2]);
  const all = bandOf(game, 'kobold', 3, { x: 45, y: 7 });
  for (const m of [...all]) { heroStrike(game, m, 1e6, undefined, true); game.time += 20; }
  assert.equal(new Set(game.graves.map((g) => g.at)).size, 1);
  game.time = game.graves[0].at + 1;
  run(game, 0.1);
  assert.equal(game.monsters.length, 3);
  assert.ok(game.monsters.every((m) => m.band === game.monsters[0].band && m.to.x === 45));
});

test('every land has archers, and bands of three on one cell', real, () => {
  const world = createWorld(furnish(JSON.parse(readFileSync(AREA))));
  const game = createGame(world, createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(3)) }), { random: rngFrom(3) });
  const lands = new Set(), cells = new Map();
  for (const m of game.monsters) {
    if (MONSTERS[m.kind].archer) lands.add(landAt(m.to.x, m.to.y));
    const k = `${m.to.x},${m.to.y}`;
    cells.set(k, [...(cells.get(k) ?? []), m]);
  }
  assert.deepEqual([...lands].sort(), ['axe', 'kesmai', 'leng', 'oakvael', 'ouradh', 'rift', 'underkingdom']);
  const sizes = [...cells.values()].map((c) => c.length);
  assert.equal(Math.max(...sizes), 3);
  assert.ok(sizes.filter((n) => n === 3).length > 40);
  for (const all of cells.values()) if (all.length > 1) assert.ok(all.every((m) => m.band && m.band === all[0].band), all[0].kind);
  for (const kind of ['ghoul', 'spectre', 'wraith', 'wight', 'minotaur', 'deepghoul', 'icespectre']) assert.equal(roams(kind), 'alone', kind);
});

test('a bridge over water is dry ground', { skip: !hasArea() }, () => {
  const area = furnish(JSON.parse(readFileSync(AREA))), world = createWorld(area);
  let bridges = 0;
  area.cells.forEach((row, y) => row.forEach((stack, x) => {
    if (!area.stacks[stack].some((id) => /bridge/i.test(area.tiles[id].name))) return;
    bridges++;
    assert.ok(!world.at(x, y).solid && !world.at(x, y).water, `${x},${y}`);
  }));
  assert.ok(bridges > 100);
  for (const x of [129, 130, 134, 135]) { // Daisy's hall
    assert.ok(!world.at(x, 48).water);
    assert.ok(world.at(x, 47).water);
  }
});

test('every bounty names who is to be killed', () => {
  const on = Object.values(BOUNTIES).flatMap(({ list }) => list);
  const named = (kind) => quarry(on.find((q) => q.kind === kind));
  assert.equal(named('skeleton'), '6 skeletons');
  assert.equal(named('dragon'), 'Daisy');
  assert.equal(named('trog'), 'Trog Jr.');
  assert.equal(named('senncroc'), '4 crocodiles of the Senn');
  assert.equal(named('wrapped'), '5 wrapped dead');
  // Only those who are to be freed have none.
  assert.deepEqual(on.filter((q) => !quarry(q)).map((q) => q.kind), ['ianta', 'konran', 'princess']);
});

test('a healer’s blessings differ, add up with gear to the cap, and end after five minutes', () => {
  const { game, hero } = setup(['.'], [0, 0]);
  const lost = (look) => { hero.hp = hero.maxHp = 1000; hurtHero(game, 100, 'x', look); return 1000 - hero.hp; };
  assert.equal(lost('lightning'), 100);
  assert.equal(new Set([bless(game), bless(game), bless(game), bless(game)]).size, 4);
  assert.equal(hero.poisonproof, 25);
  for (const look of ['fire', 'ice', 'curse', 'lightning']) assert.equal(lost(look), 75);
  assert.equal(lost(null), 100);
  stunHero(game, 1);
  assert.equal(game.me.stun, 0.75);
  game.me.stun = 0;
  for (const slot of ['ring', 'ring2', 'ring3']) hero.gear[slot] = makeRing('deathring', 'legend', 4);
  refresh(hero);
  assert.deepEqual([hero.deathproof, hero.stunproof, hero.stormproof], [CAP, CAP, 25]);
  hero.gear = {};
  for (let t = 0; t < 301; t += 0.1) update(game, 0.1, { dx: 0, dy: 0 });
  assert.deepEqual([hero.fireproof, hero.deathproof, hero.stormproof, hero.stunproof, hero.poisonproof], [0, 0, 0, 0, 0]);
  // A gear-capped hero gets something of use first.
  hero.gear.ring = { base: 'ring', mods: { fire: 80, stun: 80, poison: 80 } };
  refresh(hero);
  assert.equal(bless(game), 'blessdeath');
});

const recalling = (cls) => {
  const it = setup(Array(12).fill('.'.repeat(60)), [55, 5], cls);
  it.rings = () => it.hero.bag.find((i) => i.base === 'recall')?.qty ?? 0;
  assert.equal(it.rings(), 1);
  quaff(it.game, 'recall');
  assert.ok(it.game.casting);
  return it;
};

test('a recall ring works after its time, and only then is it used up', () => {
  const { game, rings } = recalling();
  const from = { ...game.me.to };
  run(game, RECALL - 0.1);
  quaff(game, 'recall'); // a second tap changes nothing
  assert.deepEqual([game.me.to, rings()], [from, 1]);
  run(game, 0.2);
  assert.notDeepEqual(game.me.to, from);
  assert.deepEqual([game.mark, rings(), game.casting], [from, 0, null]);
});

test('attacks, damage, nets, stuns, steps and moves of the hero’s own break a recall off, and the ring is kept', () => {
  const breaks = {
    miss: ({ game }) => { game.rng = () => 0.999; monsterStrike(game, spawn(game, 'wolf', { x: 56, y: 5 })); },
    poison: ({ game }) => hurtHero(game, 1, 'poison'),
    shielded: ({ game, hero }) => { hero.status.ward = 9; hero.ward = 500; hurtHero(game, 5, 'a wolf'); },
    net: ({ game }) => throwNet(game, spawn(game, 'wolf', { x: 58, y: 5 })),
    stun: ({ game }) => stunHero(game, 1),
    shove: ({ game }) => shove(game, { x: 56, y: 5 }, 1),
    key: ({ game }) => run(game, 0.05, { dx: 1 }),
    tap: ({ game }) => walkTo(game, { x: 50, y: 5 }),
    attack: ({ game }) => attack(game, spawn(game, 'wolf', { x: 50, y: 5 })),
    spell: ({ game }) => assert.equal(useAbility(game, { id: 'x', kind: 'buff', status: 'shield', time: 1, cost: 0, level: 0, cooldown: 1 }, null), null),
  };
  for (const [name, act] of Object.entries(breaks)) {
    const it = recalling();
    run(it.game, 1);
    act(it);
    run(it.game, 0.05);
    assert.equal(it.game.casting, null, name);
    assert.equal(it.rings(), 1, name);
    assert.equal(it.game.mark, null, name);
  }
});

test('a potion does not break a recall off', () => {
  const { game, hero } = recalling();
  hero.hp = 1;
  quaff(game, 'balm');
  run(game, 0.5);
  assert.ok(hero.status.balm && game.casting);
});
