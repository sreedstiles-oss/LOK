// How the bosses fight: that every move shows itself first and can be got away
// from, and that each does what it is meant to.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FIGHTS, TRICKS, begin, ready } from '../game/rules/bosses.js';
import { feed, hurt } from '../game/rules/combat.js';
import { hardKind } from '../game/rules/hard.js';
import { FAR, MONSTERS, tether } from '../game/rules/monsters.js';
import { isMoving, place } from '../game/rules/movement.js';
import { BOSSES } from '../game/rules/places.js';
import { attack, isVisible, spawn, travel, update } from '../game/rules/sim.js';
import { WAYS } from '../game/rules/ways.js';
import { distance } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { hasArea } from './bot.mjs';
import { areaNow, dodger, meet } from './duel.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };

// A boss who does nothing of its own accord, and a hero who can't die of it.
function stage(kind, seed = 1) {
  const { game, boss } = meet('knight', kind, seed), { hero } = game;
  Object.assign(hero, { hp: 1e6, maxHp: 1e6, regen: 0 });
  game.monsters = [boss];
  game.near = null;
  boss.state = 'hunt';
  // `act` runs before each step, and says where the hero goes.
  const run = (seconds, act = () => null) => {
    let lost = 0;
    for (let t = 0; t < seconds * 20; t++) {
      Object.assign(boss, { special: 99, swing: 99, ram: 99, net: 99 });
      Object.assign(game, { storm: 99, chill: 0, calm: 0, target: null, order: null, swing: 99 });
      const before = hero.hp;
      update(game, 1 / 20, act() ?? { dx: 0, dy: 0 });
      lost += Math.max(0, before - hero.hp);
      game.log = [...(game.log ?? []), ...game.events.splice(0)];
    }
    return lost;
  };
  return { game, boss, hero, run };
}

test('every boss has a fight of its own, and its acts follow each other', () => {
  for (const { kind } of BOSSES) assert.ok(FIGHTS[kind], kind);
  for (const [kind, { every, acts }] of Object.entries(FIGHTS)) {
    assert.ok(MONSTERS[kind] && !MONSTERS[kind].special, kind);
    assert.ok(acts[0].at === undefined && every[0] <= every[1], kind);
    acts.slice(1).forEach((a, i) => assert.ok(a.at < (acts[i].at ?? 1), kind));
    for (const a of acts) assert.ok((a.every ?? every)[0] <= every[0], kind);
  }
  const fights = Object.values(FIGHTS).map((f) => JSON.stringify(f.acts.map((a) => a.moves)));
  const twins = fights.filter((f, i) => fights.indexOf(f) !== i);
  assert.deepEqual(twins, []);
});

// Loose shots are for the eyes and fingers to judge, so a few may hit the bot.
test('whoever leaves marked ground a third of a second after it is marked is not hit, whatever the boss and its lair', real, () => {
  const loose = ['fan', 'rings', 'wheel', 'firestorm', 'curtain', 'seeds', 'storm', 'stalkers', 'marbles', 'drink'];
  for (const [kind, { acts }] of Object.entries(FIGHTS)) for (const move of acts.flatMap((a) => [...(a.opens ? [a.opens] : []), ...a.moves])) {
    if (['bolt', 'order', 'dusk', 'noon'].includes(move[0])) continue; // nothing marked, see ways.test.mjs
    if (['squall', 'whirl'].includes(move[0])) continue; // it follows the boss, who follows the hero
    let hits = 0;
    for (const seed of [1, 2, 3]) {
      const { game, boss, run } = stage(kind, seed), away = dodger(game);
      boss.calling = 99; // the ground alone, and nobody else, nor the storm that some stand in
      begin(game, boss, [move[0], { ...move[1], brood: 0 }]); // nor Old Patience's young, who bite
      boss.leapt = Infinity; // this move alone, without the jump after a hero who runs
      let n = 0, step = null;
      if (run(9, () => { for (const z of game.zones) if (z.gale) z.damage = 1; game.perils = game.perils.filter((p) => p.type !== 'saw'); for (const m of game.monsters) if (m.kind === 'lasertower') m.wait = 9; const now = away(); if (n++ % 3 === 0) step = now; return step; }) > (WAYS[kind]?.gale ? 10 : 0)) hits++;
    }
    assert.ok(hits <= (loose.includes(move[0]) || move[1]?.chunks ? 2 : 1), `${kind}, ${move[0]}: ${hits} of 3`);
  }
});

test('a hero who stands still is hit by most of it', real, () => {
  for (const [kind, move] of [['dragon', ['breath']], ['kingwolf', ['pounce']], ['wendy', ['stripes']], ['lucy', ['pull']], ['titan', ['charge']]]) {
    const { game, boss, run } = stage(kind);
    begin(game, boss, move);
    assert.ok(run(6) > 0, `${kind}, ${move[0]}`);
  }
});

test('Trog Jr.’s jumps and his beating of the floor stun whoever stays, and he jumps after whoever keeps away', real, () => {
  for (const [move, holds] of [[['slam', { times: 1 }], 0.4], [FIGHTS.trog.acts[1].opens, 0.9]]) {
    const { game, boss, run } = stage('trog');
    travel(game, { x: 17, y: 80 });
    begin(game, boss, move);
    let stun = 0;
    assert.ok(run(3, () => { stun = Math.max(stun, game.me.stun); }) > 0 && stun > holds && stun < 1.5, `${move[0]}: ${stun}`);
  }
  const { game, boss } = stage('trog');
  Object.assign(boss, { special: 99, plan: null });
  assert.ok(ready(game, boss, 3) && !ready(game, boss, 2));
});

test('a short move waits until the hero is within its reach', real, () => {
  const { game, boss } = stage('ratking');
  const { acts } = FIGHTS.ratking, moves = acts[0].moves;
  acts[0].moves = [['stamp']];
  Object.assign(boss, { special: 0, plan: null });
  try {
    assert.ok(ready(game, boss, 2));
    assert.ok(!ready(game, boss, 5));
  } finally { acts[0].moves = moves; }
});

test('a charge into a wall leaves the boss dazed there', real, () => {
  let dazed = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const { game, boss, run } = stage('smokey', seed);
    begin(game, boss, ['charge', { squares: 9, dazed: 2.5 }]);
    let stun = 0;
    run(2, () => { stun = Math.max(stun, boss.stun); });
    if (stun > 2) { dazed++; assert.ok(game.log.some((e) => /reels/.test(e.text))); }
    assert.ok(game.world.open(boss.to.x, boss.to.y));
  }
  assert.ok(dazed > 0);
});

test('a serpent under the sand can’t be seen, comes up beside the hero, and comes up when the hero has gone', real, () => {
  const { game, boss, run } = stage('sandserpent');
  begin(game, boss, ['burrow', { times: 2 }]);
  run(0.5);
  assert.ok(boss.under && !isVisible(game, boss));
  run(4);
  assert.ok(!boss.under && distance(boss.to, game.me.to) <= 2);
  begin(game, boss, ['burrow', { times: 2 }]);
  run(0.5);
  const save = JSON.parse(JSON.stringify(toSave(game)));
  assert.ok(fromSave(areaNow(), save).monsters.some((m) => m.kind === 'sandserpent' && !m.under));
  travel(game, { x: 30, y: 17 });
  assert.ok(!boss.under && !boss.plan);
});

test('a jump ends on open ground beside whoever stayed under it', real, () => {
  const { game, boss, run } = stage('kingwolf');
  begin(game, boss, ['pounce', { times: 1 }]);
  run(3);
  assert.ok(!isMoving(boss) && !boss.plan && distance(boss.to, game.me.to) === 1);
});

test('what a boss has marked goes with it when it dies, and nothing it threw still hits', real, () => {
  const { game, boss, run } = stage('asmodeus');
  begin(game, boss, ['firestorm']);
  run(1);
  assert.ok(game.zones.length && game.shots.length);
  hurt(game, boss, 1e9);
  assert.equal(run(4), 0);
  assert.equal(game.zones.length, 0);
});

test('fire that stays on the ground burns whoever stands in it, and goes out', real, () => {
  const { game, boss, run } = stage('dragon');
  begin(game, boss, ['breath', { stays: 3 }]);
  assert.ok(run(1.35) > 0);
  assert.ok(game.zones[0]?.burning);
  assert.ok(run(1) > 0);
  run(3);
  assert.equal(game.zones.length, 0);
});

test('Shelob’s webs hold whoever stands in them', real, () => {
  const { game, boss, hero, run } = stage('shelob');
  begin(game, boss, ['webs']);
  let held = false;
  const lost = run(6, () => { held ||= !!hero.status.net; });
  assert.ok(held);
  assert.equal(lost, 0);
});

test('of the shots let go at the same moment only one hits', real, () => {
  const { game, boss, run } = stage('doomorc');
  travel(game, { x: boss.to.x, y: boss.to.y + 1 });
  boss.state = 'hunt';
  begin(game, boss, ['fan', { shots: 7, spread: 0.05, look: 'arrow' }]);
  run(3);
  assert.equal(game.log.filter((e) => e.type === 'hurt').length, 1);
});

test('a fight changes as the boss weakens, says so once, and begins again after it has gone home', real, () => {
  const { game, boss, run } = stage('dragon'), said = () => (game.log ?? []).filter((e) => /takes to the air/.test(e.text)).length;
  begin(game, boss);
  run(4);
  assert.equal(said(), 0);
  boss.hp = boss.maxHp * 0.6;
  for (let n = 0; n < 2; n++) { begin(game, boss); run(4); }
  assert.equal(said(), 1);
  begin(game, boss);
  travel(game, { x: 30, y: 17 });
  assert.equal(boss.act, undefined);
});

test('the Rat King’s rats come when he is hurt, and don’t shield him', real, () => {
  const { game, boss, run } = stage('ratking');
  boss.hp = boss.maxHp * 0.5;
  run(0.2);
  assert.ok(game.monsters.some((m) => m.master === boss));
  assert.ok(!boss.guarded);
});

test('Carfel splits at every eighth of his health, however hard the blow, and the copies have to fall first', real, () => {
  const { game, boss, run } = stage('carfel'), { calls } = MONSTERS.carfel;
  const copies = () => game.monsters.filter((m) => m.master === boss && m.hp > 0);
  assert.ok(calls.at.every((share, i) => { const lost = (calls.at[i - 1] ?? 1) - share; return lost >= 0.1 && lost <= 0.15; }));
  for (const share of calls.at) {
    hurt(game, boss, 1e6);
    assert.equal(boss.hp, Math.floor(boss.maxHp * share));
    run(0.1);
    assert.equal(copies().length, calls.count);
    const { hp } = boss;
    hurt(game, boss, 100);
    assert.equal(hp - boss.hp, 10);
    boss.hp = hp;
    for (const s of copies()) hurt(game, s, 1e6);
    run(0.1);
    assert.ok(!boss.guarded);
  }
  hurt(game, boss, 1e6);
  assert.ok(boss.hp <= 0);
});

test('Carfel’s copies are back after a reload, and only the last of them when he finds a hero he had lost', real, () => {
  const { game, boss, run } = stage('carfel');
  const copies = (g) => g.monsters.filter((m) => m.kind === 'carfelshade' && m.hp > 0).length;
  for (let n = 0; n < 3; n++) { hurt(game, boss, 1e6); run(0.1); for (const s of game.monsters.filter((m) => m.master && n < 2)) hurt(game, s, 1e6); run(0.1); }
  assert.equal(copies(game), 2);
  const again = fromSave(areaNow(), JSON.parse(JSON.stringify(toSave(game))));
  update(again, 1 / 20, { dx: 0, dy: 0 });
  assert.equal(copies(again), 2);
  boss.state = 'idle';
  run(0.05);
  boss.state = 'hunt';
  run(0.5);
  assert.equal(copies(game), 2);
});

test('the Swordmaster keeps calling swords that strike every two seconds or so, and any hit breaks one', real, () => {
  const { game, boss, run } = stage('swordmaster'), { calls } = MONSTERS.swordmaster;
  const swords = () => game.monsters.filter((m) => m.kind === 'flyingsword' && m.hp > 0);
  run(calls.first + 0.1);
  assert.equal(swords().length, calls.count);
  assert.ok(swords().every((m) => m.maxHp === 1) && !boss.guarded);
  hurt(game, swords()[0], 1);
  assert.equal(swords().length, calls.count - 1);
  run(calls.every * 3);
  assert.ok(swords().length > calls.count && swords().length <= calls.most);
  // One of them, and how often it strikes.
  const [one] = swords();
  for (const m of swords().slice(1)) hurt(game, m, 1);
  let blows = 0, last = one.swing;
  run(calls.every * 0.6, () => { boss.calling = 99; if (one.swing > last) blows++; last = one.swing; });
  assert.ok(blows >= 1 && blows <= 3, String(blows));
  hurt(game, boss, 1e6);
  assert.equal(swords().length, 0);
});

test('Pazuzu calls three bats, and three more once all are dead, but none while one lives', real, () => {
  const { game, boss, run } = stage('pazuzu'), { calls } = MONSTERS.pazuzu;
  const bats = () => game.monsters.filter((m) => m.kind === 'vampirebat' && m.hp > 0);
  run(calls.first + 0.2);
  assert.equal(bats().length, 3);
  assert.ok(!boss.guarded);
  for (const m of bats().slice(1)) hurt(game, m, 1e6);
  run(6);
  assert.equal(bats().length, 1);
  hurt(game, bats()[0], 1e6);
  run(calls.again + 0.2);
  assert.equal(bats().length, 3);
  hurt(game, boss, 1e6);
  assert.equal(bats().length, 0);
});

test('a hero who hasn’t been told to leaves the last bat alone', real, () => {
  const { game, boss } = stage('pazuzu');
  boss.stun = 60;
  for (let t = 0; t < 60; t++) update(game, 1 / 20, { dx: 0, dy: 0 });
  const [last, ...others] = game.monsters.filter((m) => m.kind === 'vampirebat' && m.hp > 0);
  for (const m of others) hurt(game, m, 1e6);
  const full = () => { Object.assign(game.hero, { hp: game.hero.maxHp }); Object.assign(boss, { stun: 60, plan: null }); };
  const { hp } = last;
  Object.assign(game, { target: null, order: null });
  for (let t = 0; t < 200; t++) { full(); update(game, 1 / 20, { dx: 0, dy: 0 }); }
  assert.equal(last.hp, hp);
  assert.ok(distance(last.to, game.me.to) <= 2);
  attack(game, last);
  for (let t = 0; t < 200; t++) { full(); update(game, 1 / 20, { dx: 0, dy: 0 }); }
  assert.ok(last.hp < hp);
});

test('Pazuzu’s nova stuns whoever stays near for a second, less with bracers on, and is every other move', real, () => {
  const stay = (stunproof) => {
    const { game, boss, hero, run } = stage('pazuzu');
    boss.calling = 99;
    travel(game, { x: boss.to.x + 1, y: boss.to.y });
    boss.state = 'hunt';
    hero.stunproof = stunproof;
    begin(game, boss, ['nova']);
    let stun = 0;
    run(2, () => { stun = Math.max(stun, game.me.stun); });
    return stun;
  };
  assert.ok(Math.abs(stay(0) - 1) < 0.06);
  assert.ok(Math.abs(stay(50) - 0.5) < 0.06);
  for (const { moves } of FIGHTS.pazuzu.acts) assert.ok(moves.every(([name], n) => (name === 'nova') === !(n & 1)));
});

test('the rift drake answers every quarter of its health with one big nova, at once', real, () => {
  const { game, boss, run } = stage('riftdrake');
  const storms = () => game.zones.filter((z) => z.of === boss && z.cells.length > 40).length;
  begin(game, boss);
  run(6);
  for (const share of [0.75, 0.5, 0.25]) {
    assert.ok(!ready(game, boss, 3), 'its pause is not over');
    boss.hp = Math.floor(boss.maxHp * share);
    assert.ok(ready(game, boss, 3));
    begin(game, boss);
    assert.equal(boss.plan.name, 'storm');
    assert.equal(storms(), 1);
    run(8);
    begin(game, boss);
    assert.notEqual(boss.plan.name, 'storm');
    run(12);
  }
});

test('the apparition can be in one place after another, and wights keep coming for it', real, () => {
  const { game, boss, run } = stage('apparition'), { calls } = MONSTERS.apparition;
  let places = 0, last = boss.to;
  begin(game, boss, ['blink', { times: 3 }]);
  run(4, () => { if (distance(boss.to, last) > 1) places++; last = boss.to; });
  assert.equal(places, 3);
  boss.hp = boss.maxHp * calls.at[1];
  run(0.2);
  assert.equal(game.monsters.filter((m) => m.kind === 'cryptguard').length, 2 * calls.count);
});

test('the Autocrat’s runes stun whoever stays, less with bracers on, and leave one side open', real, () => {
  const stay = (stunproof) => {
    const { game, boss, hero, run } = stage('autocrat');
    hero.stunproof = stunproof;
    begin(game, boss, ['noose']);
    const open = (r) => { for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (Math.max(Math.abs(x), Math.abs(y)) === r && !game.zones.some((z) => z.cells.some((c) => c.x === game.me.to.x + x && c.y === game.me.to.y + y))) return true; return false; };
    assert.ok(open(1) && open(2) && open(3));
    let stun = 0;
    run(3, () => { stun = Math.max(stun, game.me.stun); });
    return stun;
  };
  const [bare, braced] = [stay(0), stay(50)];
  assert.ok(bare > 1 && Math.abs(braced - bare / 2) < 0.05, `${bare} ${braced}`);
});

// ---- the trolls who have learned a hero's trade ----

// One of them in the Troll King's hall, a few squares off.
function troll(kind, seed = 1) {
  const { game, hero } = stage('trollking', seed), { me } = game;
  const m = spawn(game, kind, { x: me.to.x, y: me.to.y - 3 }, { state: 'hunt' });
  game.monsters = [m];
  game.near = null;
  const run = (seconds, act = () => null) => {
    const before = hero.hp;
    for (let t = 0; t < seconds * 20; t++) {
      for (const o of game.monsters) Object.assign(o, { special: 99, swing: 99 });
      Object.assign(game, { target: null, order: null, swing: 99 });
      update(game, 1 / 20, act() ?? { dx: 0, dy: 0 });
    }
    return before - hero.hp;
  };
  return { game, m, run };
}

test('a troll’s tricks strike whoever stands still, and nobody who leaves the marked ground in time', real, () => {
  for (const [kind, { acts }] of Object.entries(TRICKS)) for (const move of acts[0].moves) {
    if (move[0] === 'stamp' || move[0] === 'cleave') continue; // they are for whoever stands beside them, below
    let still = 0, hits = 0;
    for (const seed of [1, 2, 3]) {
      const a = troll(kind, seed), b = troll(kind, seed), away = dodger(b.game);
      begin(a.game, a.m, move);
      begin(b.game, b.m, move);
      if (a.run(4) > 0) still++;
      let n = 0, step = null;
      if (b.run(4, () => { b.game.perils = b.game.perils.filter((p) => p.type !== 'saw'); for (const m of b.game.monsters) if (m.kind === 'lasertower') m.wait = 9; const now = away(); if (n++ % 3 === 0) step = now; return step; }) > (WAYS[kind]?.gale ? 10 : 0)) hits++;
    }
    assert.ok(still >= 2, `${kind}, ${move[0]}: ${still} of 3`);
    assert.ok(hits <= 1, `${kind}, ${move[0]}: ${hits} of 3 on the move`);
  }
  for (const kind of ['trollfighter', 'trollmonk', 'jailer']) {
    const { game, m, run } = troll(kind);
    m.to = { x: game.me.to.x, y: game.me.to.y - 1 };
    begin(game, m, TRICKS[kind].acts[0].moves.find(([n]) => n === 'stamp' || n === 'cleave'));
    assert.ok(run(3) > 0, kind);
  }
});

test('a troll thaumaturge heals the troll who is worst off, unless it is stunned', real, () => {
  for (const stunned of [false, true]) {
    const { game, m, run } = troll('trollthaum');
    const friend = spawn(game, 'trollfighter', { x: m.to.x + 1, y: m.to.y }, { state: 'hunt' });
    friend.hp = Math.round(friend.maxHp * 0.4);
    const was = friend.hp;
    begin(game, m, ['mend']);
    run(0.5);
    if (stunned) m.stun = 0.5;
    run(2.5);
    if (stunned) assert.equal(friend.hp, was);
    else assert.ok(friend.hp >= was + friend.maxHp * 0.29);
  }
});

test('a shot that homes turns after the hero, and burns out in the end', real, () => {
  const { game, boss, run } = stage('lucy');
  begin(game, boss, ['stalkers', { n: 1 }]);
  boss.next = 99;
  const ways = [];
  run(12, () => {
    const s = game.shots.find((shot) => shot.homes);
    if (s) ways.push(Math.atan2(s.way.y, s.way.x));
    // Round the boss in a circle, so that the shot has to turn.
    const turn = game.time ?? ways.length / 20;
    return { dx: Math.round(Math.cos(turn)), dy: Math.round(Math.sin(turn)) };
  });
  assert.ok(ways.length > 0 && new Set(ways.map((w) => w.toFixed(2))).size > 3, `${ways.length}`);
  assert.ok(!game.shots.some((shot) => shot.homes));
});

test('a dragon’s jumps come one after another, and each knocks whoever stays under it down for half a second', real, () => {
  for (const kind of ['icedragon', 'dragon']) {
    const { game, boss, hero, run } = stage(kind);
    hero.stunproof = 0;
    begin(game, boss, ['slam', { times: 3 }]);
    let stuns = 0, most = 0, was = 0;
    run(8, () => { const { stun = 0 } = game.me; if (stun > 0 && !(was > 0)) stuns++; most = Math.max(most, stun); was = stun; });
    assert.equal(stuns, 3, kind);
    assert.ok(most > 0.4 && most <= 0.5, `${kind} ${most}`);
    assert.ok(!boss.plan, kind);
  }
});

test('a dragon’s storm goes where it goes, hurts every second, and only hail slows', real, () => {
  for (const [kind, slows] of [['icedragon', true], ['dragon', false]]) {
    const { game, boss, hero, run } = stage(kind);
    begin(game, boss, ['squall', { time: 6 }]);
    run(1.3);
    const [z] = game.zones, over = () => z.cells.some((c) => c.x === boss.to.x && c.y === boss.to.y);
    assert.ok(z.burning && over(), kind);
    const beside = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: boss.to.x + dx, y: boss.to.y + dy }))).find((c) => game.world.open(c.x, c.y) && !game.occupied(c.x, c.y));
    place(game.me, beside);
    let hits = 0, last = hero.hp;
    run(2.5, () => { if (hero.hp < last) hits++; last = hero.hp; });
    assert.ok(hits >= 2 && hits <= 3, `${kind} ${hits}`);
    assert.equal(!!hero.status.slow, slows, kind);
    begin(game, boss, ['slam', { times: 1 }]);
    run(1.8);
    assert.ok(over(), kind);
    run(4);
    assert.equal(game.zones.length, 0, kind);
  }
});

test('a dragon’s storm ends when it stops hunting', real, () => {
  const { game, boss, hero, run } = stage('icedragon');
  begin(game, boss, ['squall']);
  boss.leapt = Infinity; // the storm alone
  run(1.3);
  Object.assign(boss, { state: 'home', home: { x: boss.home.x - 5, y: boss.home.y } });
  hero.status.hidden = 5; // or it wakes at once
  update(game, 1 / 20, { dx: 0, dy: 0 });
  assert.equal(game.zones.length, 0);
});

test('Vlad calls three young vampires at each quarter lost, and their hits heal him', real, () => {
  const { game, boss, hero, run } = stage('vlad'), { calls } = MONSTERS.vlad;
  Object.assign(hero, { ac: 0, stunproof: 0 });
  const young = () => game.monsters.filter((m) => m.kind === calls.kind && m.hp > 0);
  assert.deepEqual(calls.at, [0.75, 0.5, 0.25]);
  run(0.2);
  assert.equal(young().length, 0);
  for (const share of calls.at) {
    boss.hp = Math.floor(boss.maxHp * share);
    run(0.1);
    assert.equal(young().length, 3, `${share}`);
    // They don't stand in the way of a blow meant for him.
    const was = boss.hp;
    hurt(game, boss, 100);
    assert.equal(was - boss.hp, 100);
    const { hp } = boss;
    run(8);
    assert.ok(boss.hp > hp, `${share}`);
    for (const m of young()) hurt(game, m, 1e9);
    const { hp: left } = boss;
    run(4);
    assert.equal(boss.hp, left);
  }
});

test('nobody is fed past what they can hold, or once dead', real, () => {
  const { game, boss, run } = stage('vlad');
  boss.hp = Math.floor(boss.maxHp * 0.75);
  run(0.1);
  const one = game.monsters.find((m) => m.kind === 'youngvampire');
  boss.hp = boss.maxHp - 1;
  feed(game, one);
  assert.equal(boss.hp, boss.maxHp);
  hurt(game, boss, 1e9);
  const { hp } = boss;
  feed(game, one);
  assert.equal(boss.hp, hp);
});

test('Kosh gets two archers and a shield at every 7% lost, and the shield takes blows first', real, () => {
  const { game, boss, run } = stage('kosh'), { calls } = MONSTERS.kosh;
  const bows = () => game.monsters.filter((m) => m.kind === calls.kind && m.hp > 0).length;
  assert.equal(calls.at.length, 14);
  calls.at.forEach((share, i) => assert.ok(Math.abs((calls.at[i - 1] ?? 1) - share - 0.07) < 1e-9, `${share}`));
  boss.hp = Math.floor(boss.maxHp * 0.93);
  run(0.1);
  assert.equal(bows(), 2);
  assert.equal(boss.ward, 80);
  const { hp } = boss;
  hurt(game, boss, 50);
  assert.deepEqual([boss.hp, boss.ward], [hp, 30]);
  hurt(game, boss, 50);
  assert.deepEqual([boss.hp, boss.ward], [hp - 20, 0]);
  for (const share of calls.at.slice(1, 6)) { boss.hp = Math.floor(boss.maxHp * share); run(0.1); }
  assert.equal(bows(), calls.most); // however many are left standing
  assert.equal(boss.ward, 400);
  // The shield is there again when the game is loaded in the middle of it.
  const back = fromSave(areaNow(), JSON.parse(JSON.stringify(toSave(game))));
  const same = back.monsters.find((m) => m.kind === 'kosh');
  assert.deepEqual([same.ward, same.called], [boss.ward, boss.called]);
  const strong = hardKind('kosh', 27);
  assert.ok(strong.calls.ward > 80 && calls.ward === 80);
});

test('the Leng drake’s hurricane never stops, goes with it, and slows and hurts', real, () => {
  const { game, boss, hero, run } = stage('lengdrake');
  const gales = () => game.zones.filter((z) => z.gale);
  run(1.4);
  assert.equal(gales().length, 1);
  const beside = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: boss.to.x + dx, y: boss.to.y + dy }))).find((c) => game.world.open(c.x, c.y) && !game.occupied(c.x, c.y));
  place(game.me, beside);
  boss.leapt = Infinity;
  let hits = 0, last = hero.hp;
  run(20, () => { if (hero.hp < last) hits++; last = hero.hp; });
  assert.ok(hits >= 18 && hits <= 21, `${hits}`);
  assert.ok(hero.status.slow > 0);
  assert.equal(gales().length, 1);
  assert.ok(gales()[0].cells.length <= 9 && gales()[0].cells.some((c) => c.x === boss.to.x && c.y === boss.to.y));
  hurt(game, boss, 1e9);
  run(0.1);
  assert.equal(gales().length, 0);
});

test('the Leng drake jumps after a hero who keeps away, and not one who stands beside it', real, () => {
  const { game, boss, run } = stage('lengdrake'), { leaps } = FIGHTS.lengdrake;
  const at = (far) => { const c = [[far, 0], [-far, 0], [0, far], [0, -far]].map(([dx, dy]) => ({ x: boss.to.x + dx, y: boss.to.y + dy })).find((o) => game.world.open(o.x, o.y) && !game.occupied(o.x, o.y) && game.world.sees(boss.to.x, boss.to.y, o.x, o.y)); assert.ok(c); place(game.me, c); };
  boss.special = 99;
  at(1);
  assert.ok(!ready(game, boss, distance(boss.to, game.me.to)));
  at(leaps.from + 1);
  assert.ok(ready(game, boss, distance(boss.to, game.me.to)));
  begin(game, boss);
  assert.equal(boss.plan.name, 'slam');
  assert.ok(boss.special > 90); // the next of its own moves is still to come
  const was = game.me.to;
  run(1.4);
  assert.ok(distance(boss.to, was) <= 1);
  boss.plan = null;
  at(leaps.from + 1);
  assert.ok(!ready(game, boss, distance(boss.to, game.me.to))); // not at once
});

test('Daisy jumps after a hero who shoots from the corner east of her hall, and can reach them there', real, () => {
  // Thirteen squares from her altar, where she used to stop and be shot at. Seen by Reed.
  const { game, boss, run } = stage('dragon');
  place(game.me, { x: 141, y: 54 });
  place(boss, { x: 136, y: 54 });
  boss.state = 'hunt';
  boss.special = 99;
  assert.ok(ready(game, boss, distance(boss.to, game.me.to)));
  begin(game, boss);
  assert.equal(boss.plan.name, 'slam');
  let stun = 0;
  assert.ok(run(1.5, () => { stun = Math.max(stun, game.me.stun); }) > 0 && stun > 0.4);
  assert.ok(distance(boss.to, game.me.to) <= 1 && distance(boss.to, boss.home) >= 13);
  boss.leapt = Infinity;
  place(game.me, { x: 141, y: 56 }); // round the corner
  run(4);
  assert.ok(distance(boss.to, boss.home) >= 14);
  assert.equal(boss.state, 'hunt');
  place(game.me, { x: 141, y: 74 }); // out of reach for good
  run(0.2);
  assert.equal(boss.state, 'home');
});

test('the ice dragon jumps after a hero who shoots at it from the grass by the river', real, () => {
  const { game, boss, run } = stage('icedragon');
  place(boss, { x: 45, y: 107 });
  place(game.me, { x: 41, y: 107 });
  boss.special = 99;
  assert.ok(ready(game, boss, distance(boss.to, game.me.to)));
  begin(game, boss);
  assert.equal(boss.plan.name, 'slam');
  assert.ok(run(1.5) > 0);
  assert.ok(distance(boss.to, game.me.to) <= 1 && distance(boss.to, boss.home) >= 12);
});

test('a boss follows as far as it hunts, but for those that need what is in their lair', () => {
  for (const { kind } of BOSSES.filter((b) => MONSTERS[b.kind].boss)) {
    const { follows, jumps } = tether(MONSTERS[kind]), stays = !!WAYS[kind]?.barrel || !!WAYS[kind]?.cold || !!WAYS[kind]?.jars || !!WAYS[kind]?.towers || !!MONSTERS[kind].trial;
    assert.deepEqual([follows, jumps], stays ? [13, 9] : [FAR, FAR], kind);
  }
  assert.equal(tether(MONSTERS.wolf).jumps, 9);
});

test('four skeleton monks jump at the hero one after another when the Autocrat calls', real, () => {
  const { game, boss, run } = stage('autocrat'), { calls } = MONSTERS.autocrat;
  const monks = () => game.monsters.filter((m) => m.kind === 'bonemonk' && m.hp > 0);
  boss.hp = Math.floor(boss.maxHp * calls.at[0]);
  run(0.1);
  assert.equal(monks().length, 4);
  assert.ok(boss.guarded);
  const began = new Map();
  const lost = run(6, () => { for (const m of monks()) if (m.plan && !began.has(m)) { assert.equal(m.plan.name, 'pounce'); began.set(m, game.time); } });
  assert.equal(began.size, 4);
  const times = [...began.values()].sort((a, b) => a - b);
  assert.ok(times.every((t, i) => !i || t - times[i - 1] > 0.3), `${times}`);
  assert.ok(lost > 0);
  for (const m of monks()) hurt(game, m, 1e9);
  run(0.1);
  assert.ok(!boss.guarded);
});
