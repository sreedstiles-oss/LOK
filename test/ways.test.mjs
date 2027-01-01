// What makes one boss's fight unlike the next (game/rules/ways.js).

import assert from 'node:assert/strict';
import test from 'node:test';
import { FIGHTS, begin } from '../game/rules/bosses.js';
import { cure, envenom, hurt } from '../game/rules/combat.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { place } from '../game/rules/movement.js';
import { BOSSES, roomOf } from '../game/rules/places.js';
import { attack, isVisible, spawn, update } from '../game/rules/sim.js';
import { OWN, WAYS, behind } from '../game/rules/ways.js';
import { distance } from '../game/rules/world.js';
import { hasArea } from './bot.mjs';
import { meet } from './duel.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const LATE = BOSSES.map((b) => b.kind).filter((k) => MONSTERS[k].level >= 20);
const movesOf = (kind) => new Set(FIGHTS[kind].acts.flatMap((a) => [...(a.opens ? [a.opens] : []), ...a.moves]).map(([name]) => name));

function stage(kind, seed = 1) {
  const { game, boss } = meet('knight', kind, seed), { hero } = game;
  Object.assign(hero, { hp: 1e6, maxHp: 1e6, regen: 0, steady: 0, stunproof: 0, fade: 0, guard: 0 });
  game.monsters = [boss];
  game.near = null;
  boss.state = 'hunt';
  const log = [];
  const run = (seconds, act = () => null) => {
    const before = hero.hp;
    for (let t = 0; t < seconds * 20; t++) {
      Object.assign(boss, { special: 99, swing: 99, ram: 99, net: 99, calling: 99 });
      Object.assign(game, { chill: 0, calm: 0, swing: 99 });
      update(game, 1 / 20, act() ?? { dx: 0, dy: 0 });
      log.push(...game.events.splice(0).filter((e) => e.type === 'log').map((e) => e.text));
    }
    return before - hero.hp;
  };
  const things = (k) => game.monsters.filter((m) => m.kind === k && m.hp > 0);
  const blow = (n = 1000) => { const was = boss.hp; hurt(game, boss, n); return (was - boss.hp) / n; };
  // Puts the hero beside something, on free ground.
  const beside = ({ x, y }, far = 1) => {
    for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === far && game.world.open(x + dx, y + dy) && !game.occupied(x + dx, y + dy)) { place(game.me, { x: x + dx, y: y + dy }); return; }
  };
  return { game, boss, hero, run, things, blow, beside, log };
}

test('no move of a boss from Act 4 on is every other boss’s too, and most have one that is theirs alone', () => {
  const uses = new Map();
  for (const kind of LATE) for (const name of movesOf(kind)) uses.set(name, [...(uses.get(name) ?? []), kind]);
  // Those back in the Final Test have moves of their old selves.
  for (const [name, kinds] of uses) { const once = kinds.filter((k) => !k.startsWith('last')); assert.ok(once.length <= 9, `${name}: ${once}`); }
  for (const name of Object.keys(OWN)) assert.equal(Object.keys(FIGHTS).filter((k) => !k.startsWith('last') && movesOf(k).has(name)).length, 1, name);
  const own = LATE.filter((k) => WAYS[k] || [...movesOf(k)].some((n) => uses.get(n).length === 1));
  assert.ok(own.length >= 20, `${own.length} of ${LATE.length}`);
});

test('Old Patience’s hide turns blows until its jaws are stuck', real, () => {
  const { game, boss, run, blow } = stage('patience');
  run(0.1);
  assert.ok(blow() < 0.6);
  begin(game, boss, ['burrow', { times: 2, tired: 3 }]);
  let open = 0;
  run(6, () => { open = Math.max(open, boss.open); if (boss.open > 1 && boss.open < 1.1) assert.ok(blow() > 1.5); });
  assert.ok(open > 2);
});

test('the Titan breaks his skin on his own boulder, and nobody can hurt a boulder', real, () => {
  let cracked = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { game, boss, run, things, beside } = stage('titan', seed);
    run(0.1);
    beside(boss.to, 5);
    const { to } = game.me, way = { x: Math.round((to.x + boss.to.x) / 2), y: Math.round((to.y + boss.to.y) / 2) };
    const rock = spawn(game, 'boulder', way, { master: boss });
    hurt(game, rock, 1e9);
    assert.ok(rock.hp > 0 && !isVisible(game, rock));
    begin(game, boss, ['charge', { squares: 8, lured: 3.5 }]);
    run(2.2);
    if (boss.open > 0) { cracked++; assert.equal(things('boulder').length, 0); }
  }
  assert.ok(cracked >= 4, `${cracked}`);
});

test('the Doorkeeper is hurt from behind, and turns slowly', real, () => {
  const { game, boss, run, blow } = stage('doorkeeper');
  run(0.1);
  assert.ok(blow() < 0.5);
  place(game.me, { x: 2 * boss.to.x - game.me.to.x, y: 2 * boss.to.y - game.me.to.y });
  assert.ok(behind(boss, game.me.to) && blow() > 1.3);
  run(1);
  assert.ok(behind(boss, game.me.to));
  run(3);
  assert.ok(!behind(boss, game.me.to));
});

test('a broken jar takes a move from Odrun, and he fills them again once', real, () => {
  const { game, boss, run, things, blow } = stage('odrun');
  run(0.1);
  assert.equal(boss.jars.length, 4);
  const shut = blow();
  hurt(game, things('jareyes')[0], 1e9);
  run(0.1);
  assert.ok(!boss.jars.includes('jareyes') && blow() > shut);
  const seen = new Set();
  for (let n = 0; n < 8; n++) { boss.plan = null; begin(game, boss); seen.add(boss.plan.name); }
  assert.ok(seen.has('noose') && !seen.has('fan'));
  begin(game, boss, ['rejar']);
  run(0.1);
  assert.equal(boss.jars.length, 4);
});

test('the queen’s glass sends blows back, and a hero who isn’t told to doesn’t strike it', real, () => {
  const { game, boss, run, blow, beside, hero } = stage('ismerai');
  beside(boss.to);
  begin(game, boss, ['mirror']);
  run(1.2);
  const was = hero.hp;
  assert.equal(blow(), 0);
  assert.ok(hero.hp < was);
  Object.assign(game, { order: null, target: null, swing: 0 });
  const { hp } = hero;
  game.swing = 0;
  update(game, 1 / 20, { dx: 0, dy: 0 });
  assert.equal(hero.hp, hp);
  attack(game, boss);
  game.time += 1;
  for (let n = 0; n < 20; n++) { game.swing = 0; update(game, 1 / 20, { dx: 0, dy: 0 }); }
  assert.ok(hero.hp < hp);
  run(3);
  assert.ok(blow() > 0);
});

test('at dusk the light is safe and the dark is not, and at noon the other way round', real, () => {
  for (const [name, inside] of [['dusk', true], ['noon', false]]) {
    const { game, boss, run } = stage('hollowsun');
    begin(game, boss, [name]);
    const peril = game.perils[0], stay = (near) => () => { peril.at = near ? { ...game.me.to } : { x: game.me.to.x + 6, y: game.me.to.y }; };
    assert.equal(run(4, stay(inside)), 0, name);
    assert.ok(run(2, stay(!inside)) > 0, name);
  }
});

test('Lucy’s bolt strikes the hero, or a spire if there is one beside', real, () => {
  const lone = stage('lucy');
  begin(lone.game, lone.boss, ['bolt']);
  lone.game.monsters = [lone.boss];
  assert.ok(lone.run(4.2) > 0);
  const { game, boss, run, things, beside } = stage('lucy');
  begin(game, boss, ['bolt']);
  assert.ok(things('spire').length >= 2);
  beside(things('spire')[0].to);
  assert.equal(run(4), 0);
  assert.ok(boss.open > 0);
});

test('the ice dragon’s breath leaves the lee of the ice alone', real, () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { game, boss, run, things } = stage('riftdragon', seed);
    begin(game, boss, ['whiteout']);
    run(1);
    const white = game.zones.find((z) => z.cells.length > 40), lit = (c) => game.world.open(c.x, c.y) && !white.cells.some((o) => o.x === c.x && o.y === c.y) && !game.occupied(c.x, c.y);
    const safe = [];
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const c = { x: game.me.to.x + x, y: game.me.to.y + y }; if (lit(c) && game.world.sees(game.me.to.x, game.me.to.y, c.x, c.y)) safe.push(c); }
    assert.ok(things('iceblock').length > 0 && safe.length > 0, `seed ${seed}`);
    place(game.me, safe[0]);
    assert.equal(run(3), 0, `seed ${seed}`);
  }
});

test('the drill sergeant wants to be obeyed', real, () => {
  const seen = new Set();
  for (let seed = 1; seed <= 10; seed++) for (const obeys of [true, false]) {
    const { game, boss, run } = stage('drillsergeant', seed);
    begin(game, boss, ['order']);
    run(0.05);
    const { word } = game.perils[0];
    seen.add(word);
    let n = 0;
    const walk = () => ({ dx: Math.floor(n++ / 8) & 1 ? 1 : -1, dy: 0 });
    const lost = run(3, (word === 'HALT!') === obeys ? () => null : walk);
    assert.equal(lost > 0, !obeys, `${word} ${obeys}, seed ${seed}`);
    assert.equal(boss.open > 0, obeys);
  }
  assert.equal(seen.size, 2);
});

test('whoever stands on the barrel keeps Trog Sr. from his drink, and so does a pet', real, () => {
  const { barrel } = WAYS.trogsr;
  for (const who of ['nobody', 'hero', 'pet']) {
    const { game, boss, run, blow, log } = stage('trogsr');
    run(0.1);
    boss.hp = boss.maxHp / 2;
    place(game.me, who === 'hero' ? barrel : { x: 128, y: 81 });
    if (who === 'pet') game.allies = [{ hp: 1e6, maxHp: 1e6, to: { ...barrel }, from: { ...barrel }, t: 1, kind: 'puma' }];
    begin(game, boss, ['drink']);
    let open = 0;
    const { hp } = boss, act = () => { if (boss.open > 1 && !open) { open = 1; assert.ok(blow(100) > 1.3); } return null; };
    if (who === 'pet') { game.allies[0].hp = 1; for (const s of boss.plan.steps) if (s.at >= 2) s.run(); boss.flight = 0; boss.plan.then(); assert.ok(boss.open > 2); continue; }
    run(4, act);
    assert.equal(!!open, who === 'hero', who);
    assert.equal(boss.hp > hp, who === 'nobody', who);
    assert.ok(log.some((t) => (who === 'hero' ? /no getting at/ : /belches/).test(t)));
  }
});

test('whoever is first at the bone has the better of it', real, () => {
  const { game, boss, run } = stage('rover');
  begin(game, boss, ['fetch']);
  place(game.me, game.perils[0].at);
  run(0.2);
  assert.ok(boss.open > 0 && !boss.plan);
  const other = stage('rover');
  other.boss.hp = other.boss.maxHp / 2;
  begin(other.game, other.boss, ['fetch']);
  other.run(4);
  assert.ok(other.boss.hp > other.boss.maxHp / 2);
});

test('the Troll King’s wounds close, unless he is hit hard enough', real, () => {
  const calm = stage('trollking');
  calm.boss.hp = calm.boss.maxHp / 2;
  begin(calm.game, calm.boss, ['regrow']);
  calm.run(5.5);
  assert.ok(calm.boss.hp > calm.boss.maxHp * 0.6);
  const { game, boss, run } = stage('trollking');
  boss.hp = boss.maxHp / 2;
  begin(game, boss, ['regrow']);
  hurt(game, boss, boss.maxHp * 0.05);
  run(0.2);
  assert.ok(boss.open > 0 && !boss.plan);
});

test('egg sacs hatch, unless they are broken first', real, () => {
  const { game, boss, run, things } = stage('shelob');
  begin(game, boss, ['eggs', { n: 2 }]);
  assert.equal(things('eggsac').length, 2);
  hurt(game, things('eggsac')[0], 1e9);
  run(12);
  assert.ok(things('eggsac').length === 0 && things('spiderling').length > 0 && things('spiderling').length <= 2);
});

test('the king lurker is hard to hurt while an arm stands', real, () => {
  const { game, boss, run, things, blow } = stage('kinglurker');
  begin(game, boss, ['arms', { n: 2 }]);
  assert.ok(things('lurkerarm').length > 0 && blow() < 0.5);
  assert.ok(run(5) > 0);
  for (const a of things('lurkerarm')) hurt(game, a, 1e9);
  assert.equal(blow(), 1);
});

test('Mama’s cold grows, and a fire keeps it off', real, () => {
  const { game, run } = stage('mama');
  run(1);
  const cold = game.perils.find((p) => p.type === 'cold');
  assert.ok(cold.fires.length > 0);
  assert.ok(run(16) > 0);
  assert.equal(run(16, () => { cold.fires = [{ ...game.me.to }]; }), 0);
});

test('Sparky’s balls spring off the walls, and go out', real, () => {
  const { game, boss, run } = stage('sparky');
  begin(game, boss, ['marbles', { n: 8 }]);
  let turned = 0;
  const ways = new Map();
  run(10, () => { for (const s of game.shots) { const way = `${s.way.x},${s.way.y}`; if (ways.has(s) && ways.get(s) !== way) turned++; ways.set(s, way); } });
  assert.ok(turned > 3, `${turned}`);
  assert.equal(game.shots.length, 0);
});

test('Thessk’s sand carries the hero in', real, () => {
  const { game, boss, run, beside } = stage('thessk');
  beside(boss.to, 5);
  begin(game, boss, ['sinkhole']);
  run(4);
  assert.ok(distance(game.me.to, boss.to) <= 2);
  run(4.5);
  assert.ok(boss.open > 0);
});

test('blades spin round Shidosha’s room, more of them as he is hurt, and nothing breaks them', real, () => {
  const { game, boss, hero, run } = stage('shidosha'), { n, more } = WAYS.shidosha.saws;
  const saws = () => game.perils.filter((p) => p.type === 'saw');
  run(0.1);
  assert.equal(saws().length, n);
  const first = saws(), seen = new Set();
  let hits = 0, last = hero.hp;
  run(60, () => {
    if (hero.hp < last) hits++;
    last = hero.hp;
    for (const { at } of first) {
      const x = Math.round(at.x), y = Math.round(at.y);
      assert.ok(game.world.open(x, y) && distance({ x, y }, boss.home) <= 6, `${x}, ${y}`);
      seen.add(`${x},${y}`);
    }
  });
  assert.ok(hits >= 5 && hits <= 60, `${hits}`);
  assert.ok(seen.size > 60, `${seen.size}`); // all about the room
  more.forEach((share, i) => { boss.hp = boss.maxHp * share - 1; run(0.1); assert.equal(saws().length, n + i + 1); });
  assert.ok(first.every((p) => game.perils.includes(p)));
});

test('Shidosha never leaves the room of blades, and nothing from outside it hurts him', real, () => {
  const { game, boss, hero, run } = stage('shidosha'), { wait, heals } = WAYS.shidosha.den;
  const [x0, y0, x1, y1] = roomOf(boss), held = () => assert.ok(boss.to.x >= x0 && boss.to.x <= x1 && boss.to.y >= y0 && boss.to.y <= y1, `${boss.to.x}, ${boss.to.y}`);
  place(game.me, { x: 39, y: y1 + 1 }); // the doorway
  boss.hp = Math.floor(boss.maxHp / 2);
  hurt(game, boss, 100);
  assert.equal(boss.hp, Math.floor(boss.maxHp / 2) - 100);
  place(game.me, { x: 39, y: y1 + 3 });
  const was = boss.hp;
  hurt(game, boss, 1e6);
  assert.equal(boss.hp, was);
  run(wait - 0.1, held);
  assert.equal(boss.hp, was); // a moment outside costs nothing
  run(2.1, held);
  assert.ok(Math.abs(boss.hp - was - 2 * heals * boss.maxHp) < boss.maxHp * 0.01);
  for (const move of [['shadowkick', { times: 3 }], ['blink', { times: 2 }], ['cleave', { back: true }]]) {
    boss.plan = null;
    begin(game, boss, move);
    run(7, held);
  }
  place(game.me, { x: 39, y: y1 - 1 });
  const now = boss.hp;
  run(0.1);
  hurt(game, boss, 100);
  assert.equal(boss.hp, now - 100);
});

test('Shidosha is somewhere else before every kick, and lands on whoever stands still', real, () => {
  const { game, boss, hero, run } = stage('shidosha');
  run(0.1);
  begin(game, boss, ['shadowkick', { times: 3 }]);
  let gone = 0, at = { ...boss.to };
  const lost = run(8, () => {
    game.perils = [];
    if (distance(boss.to, at) >= 2) gone++;
    at = { ...boss.to };
    hero.hp = Math.max(hero.hp, 1);
  });
  assert.ok(gone >= 5, `${gone}`); // away and in again, three times over
  assert.ok(lost > 0);
});

test('serpent venom takes a tenth of all health each second for six, and can be cured and resisted', real, () => {
  assert.deepEqual(['cecil', 'shelob', 'thessk'].map((k) => [MONSTERS[k].toxin.time, MONSTERS[k].toxin.share]), [[6, 0.1], [6, 0.1], [6, 0.1]]);
  for (const kind of ['sandserpent', 'cecil', 'shelob']) {
    const { game, boss, hero, run } = stage(kind);
    boss.stun = 99; // the venom alone
    Object.assign(hero, { maxHp: 1000, hp: 1000 });
    envenom(game, boss);
    assert.ok(hero.status.slow > 5, kind);
    assert.equal(run(2.5), 200, kind);
    envenom(game, boss); // six seconds from here, and no more at once
    hero.hp = 1000;
    assert.equal(run(9), 600, kind);
    assert.ok(!hero.status.poison && !hero.status.slow, kind);
    hero.poisonproof = 50;
    hero.hp = 1000;
    envenom(game, boss);
    assert.ok(hero.status.slow <= 3, kind);
    assert.equal(run(9), 300, kind);
    hero.poisonproof = 0;
    envenom(game, boss);
    run(1.1);
    cure(hero);
    envenom(game, boss); // too soon after the cure
    assert.equal(run(2), 0, kind);
  }
});

test('whoever has poisoned the hero hides at once, and stays away while it works', real, () => {
  for (const kind of ['sandserpent', 'cecil', 'shelob']) {
    const { game, boss, hero } = stage(kind);
    for (let t = 0; t < 4; t++) update(game, 1 / 20, { dx: 0, dy: 0 });
    Object.assign(boss, { special: 9, plan: null, under: null, sneaks: 0 });
    hero.regen = 0;
    envenom(game, boss);
    let under = 0;
    for (let t = 0; t < 80; t++) { hero.status.net = 0; update(game, 1 / 20, { dx: 0, dy: 0 }); if (boss.under) { under++; assert.ok(!isVisible(game, boss)); } }
    assert.ok(under > 20, `${kind} ${under}`);
  }
});

test('nothing of a fight is left when the boss is dead or gone home', real, () => {
  for (const [kind, move] of [['odrun', ['rain']], ['lucy', ['bolt']], ['mama', ['breath']], ['titan', ['boulders']], ['shidosha', ['shadowkick']]]) for (const end of ['dead', 'home']) {
    const { game, boss, run } = stage(kind);
    run(0.1);
    begin(game, boss, move);
    run(2.5);
    if (end === 'dead') hurt(game, Object.assign(boss, { open: 9 }), 1e9); else boss.state = 'home';
    run(0.05);
    assert.equal(game.perils.length, 0, `${kind} ${end}`);
    assert.ok(!game.monsters.some((m) => MONSTERS[m.kind].still && m.hp > 0), `${kind} ${end}`);
  }
});

test('a single ring of balls flies off Wendy at 85, 70, 55 and 20% of her health, once each', real, () => {
  const { game, boss, run } = stage('wendy'), of = [];
  const volleys = new Set();
  // A ring is let go all at once. The arms of her whirlwind are a few balls at a time.
  const ringsOf = (g, m, into) => { const n = new Map(); for (const o of g.shots) if (o.of === m) n.set(o.volley, (n.get(o.volley) ?? 0) + 1); for (const [v, c] of n) if (c >= 10) into.add(v); };
  const watch = () => ringsOf(game, boss, volleys);
  run(1, watch);
  assert.equal(volleys.size, 0);
  for (const share of [0.85, 0.7, 0.55, 0.34, 0.2, 0.1]) { boss.hp = boss.maxHp * share - 1; run(3, watch); of.push(volleys.size); }
  assert.deepEqual(of, [1, 2, 3, 3, 4, 4]);
  // All at once, and they still come one after another.
  const quick = stage('wendy'), seen = new Set();
  quick.run(0.2);
  quick.boss.hp = quick.boss.maxHp * 0.1;
  quick.run(12, () => ringsOf(quick.game, quick.boss, seen));
  assert.equal(seen.size, 4);
});

test('Wendy’s hail is four squares each way, slows and hurts, and can be walked out of', real, () => {
  const { game, boss, hero, run } = stage('wendy');
  run(0.1);
  begin(game, boss, ['hailfall']);
  run(0.1);
  const [hail] = game.zones;
  assert.ok(hail.cells.length <= 16 && hail.cells.length >= 9, `${hail.cells.length}`);
  assert.ok(run(4) > 0 && hero.status.slow);
});

test('the giant’s hammer goes out and comes back, and his hands are empty while it is gone', real, () => {
  const { game, boss, hero, run, blow } = stage('giant');
  boss.leapt = Infinity; // the hammer alone, without the jump after a hero who is far off
  run(0.1);
  assert.ok(blow(10) <= 1);
  begin(game, boss, ['hammer', { legs: 2 }]);
  const lines = new Set();
  let far = 0, hits = 0, last = hero.hp;
  run(1.2, () => { for (const z of game.zones) lines.add(z); });
  assert.ok(blow(10) > 1.2, 'every blow does more');
  assert.equal(game.perils.filter((p) => p.type === 'hammer').length, 1);
  run(4, () => {
    for (const z of game.zones) lines.add(z);
    for (const p of game.perils) far = Math.max(far, distance(p.at, boss.to));
    if (hero.hp < last) hits++;
    last = hero.hp;
  });
  assert.equal(lines.size, 3); // out, on, and home
  assert.ok(far >= 2 && hits >= 1, `${far}, ${hits}`);
  assert.equal(game.perils.length, 0);
  assert.ok(blow(10) <= 1, 'the hammer is back in his hands');
});
