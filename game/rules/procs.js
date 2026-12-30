// What the lords' most special things do now and then, with a hit. Reed liked the
// fireballs of a ring from the Hollow Sun, and asked for more like it: each of
// these comes from how its lord fights. A chance is rolled for each blow or bolt
// (`bear` in combat.js). ESTIMATE: all of it. For comparison, a fireball does 2 to
// 3 times the hero's level.

import { ROAR, alive, bang, float, hunters, hurt, kindOf, roar, sound, stun, throwAt } from './combat.js';
import { mover, position } from './movement.js';
import { DIRS } from './world.js';

const FROST = 3; // seconds
export const GUST = { time: 4, haste: 50 }, GAZE = { time: 5, more: 0.2 }, MIRAGE = 3, FIFTH = 5;

const levels = (game, low, high) => game.hero.level * (low + game.rng() * (high - low));
// Where the `i`th of three comes from: out of the air around `m`, so that it can be seen coming.
function around(m, i) {
  const { x, y } = position(m), turn = -Math.PI / 2 + (i - 1) * 1.1, at = { x: x + Math.cos(turn) * 2.5, y: y + Math.sin(turn) * 2.5 };
  return { from: at, to: at, t: 0 };
}
// Things that happen a while after the hit, `times` over, for as long as `m` lives.
export function beat(game, m, first, every, times, act) {
  for (let i = 0; i < times; i++) (game.later ??= []).push({ of: m, left: first + every * i, act });
}
// Called at every step.
export function due(game, dt) {
  if (!game.later) return;
  const now = [];
  game.later = game.later.filter((l) => {
    if (!alive(l.of) || !game.monsters.includes(l.of)) return false;
    if ((l.left -= dt) > 0) return true;
    now.push(l);
    return false;
  });
  for (const l of now) if (alive(l.of)) l.act();
}

export const PROCS = {
  // The Hollow Sun drops scraps of noon.
  noon(game, m) {
    float(game, m, 'noon', 'spell');
    beat(game, m, 0.6, 0, 1, () => {
      bang(game, m, 1.6, 'fire');
      for (const n of hunters(game, m.to, 1)) hurt(game, n, levels(game, 2.8, 4), 'big');
    });
  },
  // Thessk pulls whoever stands on the sand under it.
  sand(game, m) {
    stun(game, m, 1.5);
    float(game, m, 'sinking', 'spell');
    beat(game, m, 0.5, 0.5, 4, () => { game.events.push({ type: 'burst', ...position(m), radius: 0.7, look: 'arrow' }); hurt(game, m, levels(game, 0.5, 0.8), 'spell'); });
  },
  // Odrun's bell rings three times.
  toll(game, m) {
    beat(game, m, 0.1, 1, 3, () => {
      const { hero, me } = game;
      sound(game, 'holy');
      game.events.push({ type: 'burst', ...position(me), radius: 3, look: 'dark' });
      for (const n of hunters(game, me.to, 3)) hurt(game, n, levels(game, 0.8, 1.2), 'spell');
      if (hero.hp > 0) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.01);
    });
  },
  // The queen's trick: another hero for them to hit.
  mirage(game, m) {
    if (game.decoy) return;
    const spots = DIRS.map(([dx, dy]) => ({ x: m.to.x + dx, y: m.to.y + dy }))
      .filter(({ x, y }) => game.world.open(x, y) && !game.occupied(x, y) && !(game.me.to.x === x && game.me.to.y === y));
    if (!spots.length) return;
    const { x, y } = spots[Math.floor(game.rng() * spots.length)];
    game.decoy = { ...mover(game.me.sprite, x, y), left: MIRAGE, total: MIRAGE, mirage: true };
    game.events.push({ type: 'burst', x, y, radius: 0.9, look: 'fire' });
    sound(game, 'force');
  },
  // The rift drake's blue balls, all ways at once. Each foe is hit by one of them.
  orbs(game, m) {
    const struck = new Set(), from = position(game.me), first = Math.atan2(position(m).y - from.y, position(m).x - from.x);
    sound(game, 'lightning');
    for (let i = 0; i < 8; i++) {
      const turn = first + (i * Math.PI) / 4;
      (game.flames ??= []).push({ from, at: { ...from }, way: { x: Math.cos(turn), y: Math.sin(turn) }, look: 'lightning', speed: 7, range: 6, struck, ours: (n) => hurt(game, n, levels(game, 1.8, 2.6), 'spell') });
    }
  },
  // Mama's winter, all around the hero.
  winter(game) {
    bang(game, game.me, 2.6, 'ice');
    for (const n of hunters(game, game.me.to, 2)) if (!kindOf(n).iceproof) {
      n.slowed = Math.max(n.slowed ?? 0, FROST);
      hurt(game, n, levels(game, 1.4, 2.2), 'spell');
    }
  },
  // Pazuzu's wind gets behind the hero's arm.
  gust(game) {
    if (!(game.gust > game.time)) float(game, game.me, 'west wind', 'heal');
    game.gust = game.time + GUST.time;
  },
  // Lucy's cloud stays over whoever it finds.
  cloud(game, m) {
    float(game, m, 'storm cloud', 'spell');
    beat(game, m, 0.4, 0.9, 4, () => {
      const { x, y } = position(m), high = { x, y: y - 2.5 };
      game.events.push({ type: 'burst', ...high, radius: 0.9, look: 'steel' });
      throwAt(game, m, 'lightning', 20, 0.8, 1.2, { from: high, to: high, t: 0 });
    });
  },
  // Three of the Swordmaster's swords.
  swords(game, m) {
    let n = 0;
    beat(game, m, 0.05, 0.18, 3, () => throwAt(game, m, 'steel', 10, 0.8, 1.2, around(m, n++), null, 'sword'));
  },
  // What the lurker's kind drinks.
  bleed(game, m) {
    float(game, m, 'bleeding', 'hurt');
    beat(game, m, 0.8, 0.8, 5, () => {
      const { hero } = game;
      hurt(game, m, levels(game, 0.4, 0.6), 'hurt');
      if (hero.hp > 0) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.01);
    });
  },
  // Whoever the Overlord has looked at takes more from everything.
  gaze(game, m) {
    m.seenBy = game.time + GAZE.time;
    game.events.push({ type: 'burst', ...position(m), radius: 1, look: 'dark' });
    float(game, m, 'seen', 'spell');
  },
  // Hummingbird's, and Reed's: the knight's Stunning roar. It leaves alone those who haven't noticed the hero.
  nova(game) {
    const foes = hunters(game, game.me.to, ROAR.reach);
    roar(game, foes, ROAR.time);
    for (const n of foes) float(game, n, 'stunned', 'spell');
  },
  // Three spectres from around Poraph's throne.
  ghosts(game, m) {
    const others = hunters(game, m.to, 4).filter((n) => n !== m);
    for (let i = 0; i < 3; i++) throwAt(game, others[i - 1] ?? m, 'curse', 5 + i, 0.7, 1, around(others[i - 1] ?? m, i));
  },
  // Rover breathes at whoever it was, and at those beside and behind them.
  breath(game, m) {
    sound(game, 'fire');
    const { x, y } = game.me.to, ahead = Math.atan2(m.to.y - y, m.to.x - x);
    const cells = [];
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
      const off = Math.abs(((Math.atan2(dy, dx) - ahead + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if ((dx || dy) && Math.hypot(dx, dy) < 3.5 && off < 0.8 && game.world.sees(x, y, x + dx, y + dy, game.doors)) cells.push({ x: x + dx, y: y + dy });
    }
    game.events.push({ type: 'blast', cells, look: 'fire' });
    for (const n of hunters(game, game.me.to, 3)) if (!kindOf(n).fireproof && (n === m || cells.some((c) => c.x === n.to.x && c.y === n.to.y))) hurt(game, n, levels(game, 1.8, 2.6), 'spell');
  },
};

// Vulcan's glass. Each hit leaves a shard in them, and the fourth sets all of them off,
// which hurts everyone beside them too and leaves a shard in each. Shards that come
// without a blow (`stray`), as those do, never set anything off themselves.
export const SHARDS = 4;
export function lodge(game, m, stray) {
  const { shards } = game.hero;
  if (!shards || !alive(m) || kindOf(m).rock) return;
  m.shards = Math.min((m.shards ?? 0) + 1, stray ? SHARDS - 1 : SHARDS);
  if (m.shards < SHARDS) return;
  m.shards = 0;
  bang(game, m, 1.6, 'fire');
  float(game, m, 'shatter', 'big');
  for (const n of hunters(game, m.to, 1)) if (n !== m) { hurt(game, n, shards, 'big'); lodge(game, n, true); }
  hurt(game, m, shards, 'big');
}

// The Noon Lantern takes in a little light with each hit, whoever it is that is hit, and
// opens when it is full. render.js shows how full it is. ESTIMATE: the numbers.
export const LAMP = { hits: 20, reach: 4, stun: 1.5, heals: 0.1 };
export function lampLight(game) {
  const { hero, me } = game;
  if (!hero.lamp) { game.lamp = 0; return; }
  game.lamp = (game.lamp ?? 0) + 1;
  if (game.lamp < LAMP.hits) return;
  game.lamp = 0;
  sound(game, 'holy');
  game.events.push({ type: 'burst', ...position(me), radius: LAMP.reach + 0.5, look: 'holy' });
  float(game, me, 'noon', 'heal');
  if (hero.hp > 0) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * LAMP.heals);
  for (const n of hunters(game, me.to, LAMP.reach)) { hurt(game, n, hero.lamp, 'big'); if (alive(n)) stun(game, n, LAMP.stun); }
}

// The drill sergeant counts: every fifth hit in a row on the same foe does `drill` more.
export function count(game, m) {
  if (!game.hero.drill) return;
  game.drill = game.drill?.of === m ? { of: m, n: game.drill.n + 1 } : { of: m, n: 1 };
  if (game.drill.n % FIFTH || !alive(m)) return;
  float(game, m, 'five!', 'big');
  sound(game, 'thud');
  hurt(game, m, game.hero.drill, 'big');
}
