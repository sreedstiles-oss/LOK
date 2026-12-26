// The summoner's creatures: what they do by themselves, what the summoner can
// have them do, and how foes go for them.
//
// All of it is new: the creatures, their names and what is told of them are the
// game's own, and every number is an ESTIMATE, tuned with bots.
//
// A creature stays until it is killed or its time is up. It follows the summoner
// and goes for whoever they are after. Its blows count as magic, so no foe needs
// silver for them. Marked ground is for the hero to walk out of, and does
// nothing to creatures. The hero walks right past them, but foes can't.

import { alive, heal, hurt, isVisible, kindOf, learn, near, stun, wake } from './combat.js';
import { base } from './monsters.js';
import { advance, isMoving, mover, place, position } from './movement.js';
import { isSafe } from './places.js';
import { DIRS, distance, findPath } from './world.js';

const between = (rng, min, max) => min + rng() * (max - min);
const float = (game, who, text, tone) => game.events.push({ type: 'float', ...position(who), text, tone });
const sound = (game, name) => game.events.push({ type: 'sound', name });
const burst = (game, at, radius, look) => game.events.push({ type: 'burst', x: at.x, y: at.y, radius, look });

// `hp` is a share of the summoner's own health, `takes` what is left of a blow
// that lands, `power` multiplies the summoner's magic power, and `draws` is how
// many squares nearer it seems to a foe who is choosing whom to go for. `back`
// is how long it takes to call one again that was killed.
export const CREATURES = {
  hound: { name: 'cinder hound', sprite: 2011, hp: 0.9, takes: 0.7, power: 0.6, interval: 1, speed: 5.2, draws: 0.5, back: 12 },
  stoneback: { name: 'stoneback', sprite: 2012, hp: 1.8, takes: 0.55, power: 0.5, interval: 1.8, speed: 3.6, draws: 2.5, back: 20 },
  moth: { name: 'lantern moth', sprite: 2013, hp: 0.6, takes: 0.7, power: 0.45, interval: 1.4, speed: 4.6, range: 6, draws: -2, back: 16, aloft: true },
  hill: { name: 'Old Hill', sprite: 2014, hp: 4, takes: 0.4, power: 1.1, interval: 2.2, speed: 2.8, draws: 4, back: 60, size: 1.5, quake: { radius: 2, hold: 0.6 } },
};
const FAR = 10; // further from the summoner than this, a creature comes back at once
const WATCH = 8; // how near a foe has to come before the creatures go for it by themselves
const GOAD = { time: 4, power: 1.35 };
const FRENZY = { strikes: 1.6, speed: 1.4 };
const ALIGHT = { time: 4, power: 0.3 };
const HEALS = { fight: 0.005, rest: 0.08 }; // the share of its health that comes back each second

export const creatureOf = (game, id) => game.allies.find((a) => a.ally === id) ?? null;
const healthOf = (game, id) => Math.round(game.hero.maxHp * CREATURES[id].hp);

// ---- where they stand ----

const footing = (game, x, y) => {
  const t = game.world.at(x, y);
  return !t.solid && !t.fire && !t.lava && !t.air;
};
export const allyAt = (game, x, y) => game.allies.some((a) => a.to.x === x && a.to.y === y);
const free = (game, x, y) => footing(game, x, y) && !game.occupied(x, y) && !allyAt(game, x, y) && !(game.me.to.x === x && game.me.to.y === y);

// The nearest free cell that can be walked to from `at`, two steps off at most.
function room(game, at) {
  const seen = new Set([`${at.x},${at.y}`]);
  let edge = [at];
  for (let n = 0; n < 2; n++) {
    const next = [];
    for (const { x, y } of edge) for (const [dx, dy] of DIRS) {
      const c = { x: x + dx, y: y + dy }, k = `${c.x},${c.y}`;
      if (seen.has(k) || !game.world.canStep(x, y, dx, dy) || !footing(game, c.x, c.y)) continue;
      seen.add(k);
      if (free(game, c.x, c.y) && !game.world.stairs.has(game.world.key(c.x, c.y))) return c;
      next.push(c);
    }
    edge = next;
  }
  return null;
}
// All of them come to the summoner's side. Where there is no room, they share the cell.
export function gather(game) {
  for (const a of game.allies) { place(a, { x: -9, y: -9 }); a.foe = null; }
  for (const a of game.allies) place(a, room(game, game.me.to) ?? game.me.to);
}
export function join(game, id, more = {}) {
  const about = CREATURES[id], maxHp = healthOf(game, id), at = room(game, game.me.to) ?? game.me.to;
  const a = { ...mover(about.sprite, at.x, at.y), ally: id, size: about.size, aloft: about.aloft, hp: maxHp, maxHp, swing: 0.4, ...more };
  game.allies.push(a);
  return a;
}

// ---- what they do by themselves ----

export function allies(game, dt) {
  for (const a of [...game.allies]) allyTurn(game, a, dt);
  if (game.goad && (game.goad.left -= dt) <= 0) game.goad = null;
}

const canReach = (game, a, m, range) => {
  const d = distance(a.to, m.to), { world } = game;
  return d <= range && (d > 1 ? world.sees(a.to.x, a.to.y, m.to.x, m.to.y, game.doors) : !d || world.canStep(a.to.x, a.to.y, m.to.x - a.to.x, m.to.y - a.to.y));
};

// Whoever the summoner is after, or else the nearest of those who are after them.
function foeFor(game, a) {
  const { me, target, order } = game;
  if (isSafe(me.to.x, me.to.y)) return null;
  const fair = (m) => alive(m) && !m.under && distance(m.to, me.to) <= FAR && !isSafe(m.to.x, m.to.y);
  if (game.goad && fair(game.goad.at)) return game.goad.at;
  if (fair(target) && (target.state === 'hunt' || order?.type === 'attack')) return target;
  if (a.foe?.state === 'hunt' && fair(a.foe)) return a.foe;
  return (game.near ?? game.monsters).filter((m) => m.state === 'hunt' && fair(m) && distance(m.to, me.to) <= WATCH
    && [me, a].some(({ to }) => game.world.sees(to.x, to.y, m.to.x, m.to.y, game.doors)))
    .sort((p, q) => distance(p.to, a.to) - distance(q.to, a.to))[0] ?? null;
}

function allyTurn(game, a, dt) {
  const about = CREATURES[a.ally], { me, hero, world } = game, wild = hero.status.frenzy > 0;
  // They grow with the summoner.
  const most = healthOf(game, a.ally);
  if (most !== a.maxHp) { a.hp *= most / a.maxHp; a.maxHp = most; }
  for (const k of ['swing', 'flash', 'lunge', 'guard']) a[k] = Math.max(0, (a[k] ?? 0) - dt);
  if (a.left && (a.left -= dt) <= 0) { leave(game, a); return; }
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * (game.calm > 5 ? HEALS.rest : HEALS.fight) * dt);
  if (distance(a.to, me.to) > FAR) { returnTo(game, a); return; }

  const foe = a.foe = foeFor(game, a), range = about.range ?? 1;
  if (foe && !isMoving(a) && canReach(game, a, foe, range)) {
    if (a.swing <= 0) {
      a.swing = (about.interval * between(game.rng, 0.9, 1.1)) / (wild ? FRENZY.strikes : 1);
      strike(game, a, foe);
    }
    return;
  }
  const goal = foe ?? me, close = foe ? range : 2;
  // On the way back to the summoner they keep up, even with one who runs.
  const speed = foe ? about.speed * (wild ? FRENZY.speed : 1) : Math.max(about.speed, 5.2) * (distance(a.to, me.to) > 4 ? 1.6 : 1);
  advance(a, dt, speed, () => {
    if (!distance(a.to, me.to)) return isMoving(me) ? null : room(game, a.to); // out from under the summoner's feet
    if (foe ? canReach(game, a, foe, close) : distance(a.to, me.to) <= close) return null;
    const [step] = findPath(world, a.to, goal.to, (x, y) => (footing(game, x, y) ? (free(game, x, y) ? 0 : 6) : 500), 500);
    if (step && footing(game, step.x, step.y) && !game.occupied(step.x, step.y) && !allyAt(game, step.x, step.y) && distance(step, me.to)) return step;
    if (!foe && !step) returnTo(game, a);
    return null;
  });
}
function returnTo(game, a) {
  burst(game, position(a), 0.7, 'spirit');
  place(a, room(game, game.me.to) ?? game.me.to);
  a.foe = null;
  burst(game, a.to, 0.7, 'spirit');
}

const harm = (game, a, m, power) => {
  const { hero, rng } = game, { level } = kindOf(m);
  if (!alive(m)) return;
  // The blow teaches the summoner a little too.
  learn(game, 'magic', 0.25, level);
  hurt(game, m, hero.magicPower * power * (game.goad?.at === m ? GOAD.power : 1) * between(rng, 0.85, 1.15), a.ally === 'moth' ? 'spell' : 'hit');
};
function strike(game, a, m) {
  const about = CREATURES[a.ally];
  if (about.quake) {
    burst(game, position(a), about.quake.radius + 0.5, 'steel');
    sound(game, 'boom');
    for (const foe of near(game, a.to, about.quake.radius)) {
      if (foe.under) continue;
      harm(game, a, foe, about.power);
      if (alive(foe)) stun(game, foe, about.quake.hold);
    }
    return;
  }
  if (about.range) {
    sound(game, 'force');
    game.shots.push({ from: position(a), at: position(a), target: m, look: 'holy', speed: 12, land: () => harm(game, a, m, about.power) });
    return;
  }
  a.lunge = 0.18;
  sound(game, a.ally === 'hound' ? 'hit' : 'thud');
  harm(game, a, m, about.power);
}

function leave(game, a) {
  burst(game, position(a), 1, 'spirit');
  game.allies = game.allies.filter((o) => o !== a);
  for (const m of game.monsters) if (m.prey === a) m.prey = null;
}

// ---- how foes see them ----

const LOOKS_AGAIN = 0.4; // how often a foe thinks about whom to go for, in seconds
const SIGHT = 9;
// A boss isn't so easily drawn off the summoner, and hits creatures harder. After
// `patience` seconds with them it goes for the summoner for `turn` seconds, and
// then only a bellow holds it.
const BOSS = { nearer: 2.5, power: 3.2, patience: 4, turn: 8 };
// Whom of them a creature goes for instead of the hero, or null. Those next to
// it come first, and one who has been bellowed at has no choice.
export function preyOf(game, m, dt, seesHero) {
  if (!game.allies.length) return null;
  const { world, me } = game, here = (a) => game.allies.includes(a);
  if (m.heed) {
    if ((m.heed.left -= dt) > 0 && here(m.heed.who)) return m.heed.who;
    m.heed = null;
  }
  if (kindOf(m).boss) {
    m.spurns = Math.max(0, (m.spurns ?? 0) - dt);
    if (m.spurns) return null;
    m.bored = m.prey ? (m.bored ?? 0) + dt : 0;
    if (m.bored > BOSS.patience && seesHero) {
      Object.assign(m, { bored: 0, spurns: BOSS.turn });
      float(game, m, '!', 'hurt');
      return null;
    }
  }
  m.ponder = (m.ponder ?? 0) - dt;
  if (m.ponder > 0 && (!m.prey || here(m.prey))) return m.prey ?? null;
  m.ponder = LOOKS_AGAIN;
  let best = null, least = seesHero ? distance(m.to, me.to) - (kindOf(m).boss ? BOSS.nearer : 0) : Infinity;
  for (const a of game.allies) {
    const d = distance(m.to, a.to), seems = d - CREATURES[a.ally].draws - (m.prey === a ? 0.75 : 0);
    if (d <= SIGHT && seems < least && world.sees(m.to.x, m.to.y, a.to.x, a.to.y, game.doors)) { best = a; least = seems; }
  }
  return best;
}
const heed = (game, m, who, seconds) => {
  wake(game, m);
  m.heed = { who, left: kindOf(m).boss ? seconds * 0.5 : seconds };
};

// A foe's plain blow or shot at one of them.
export function strikeAlly(game, m, a, power = 1) {
  const kind = kindOf(m), { rng } = game;
  const land = () => {
    if (!game.allies.includes(a)) return;
    game.calm = 0;
    a.foe ??= m; // it has seen who did that
    if (rng() > 0.85) { float(game, a, 'miss', 'miss'); return; }
    const damage = Math.max(1, Math.round(base(kind.level).dmg * kind.dmg * between(rng, 0.65, 1.35) * power * (kind.boss ? BOSS.power : 1) * CREATURES[a.ally].takes * (a.guard > 0 ? 0.5 : 1)));
    a.hp -= damage;
    a.flash = 0.12;
    float(game, a, String(damage), 'ally');
    sound(game, 'thud');
    if (a.hp > 0) return;
    const { name, back } = CREATURES[a.ally];
    leave(game, a);
    sound(game, 'death');
    game.hero.cooldowns[a.ally] = Math.max(game.hero.cooldowns[a.ally] ?? 0, back);
    game.events.push({ type: 'log', text: `${name.startsWith('Old') ? name : `Your ${name}`} has gone back under the hills.`, tone: 'bad' });
  };
  if (distance(m.to, a.to) <= 1 && !kind.turns) { m.lunge = 0.18; land(); return; }
  const look = kind.magic ?? kind.turns?.[0] ?? 'arrow';
  sound(game, look);
  game.shots.push({ from: position(m), at: position(m), target: a, look, speed: 10, land });
}

// Whoever the hound has set alight burns for a while.
export function smoulders(game, m, dt) {
  if (!m.alight) return;
  m.alight.left -= dt;
  m.alight.tick += dt;
  const { dps } = m.alight, due = m.alight.tick >= 1 - 1e-9;
  if (due) m.alight.tick -= 1;
  if (m.alight.left <= 1e-9) m.alight = null;
  if (due) hurt(game, m, dps, 'spell');
}

// ---- what the summoner can have them do ----

const TRICKS = {
  hound: { range: 7, act(game, a, m) {
    const spot = distance(a.to, m.to) <= 1 ? a.to : DIRS.map(([dx, dy]) => ({ x: m.to.x + dx, y: m.to.y + dy, dx, dy }))
      .filter((c) => game.world.canStep(m.to.x, m.to.y, c.dx, c.dy) && free(game, c.x, c.y)).sort((p, q) => distance(p, a.to) - distance(q, a.to))[0];
    if (spot) {
      game.events.push({ type: 'streak', from: position(a), to: spot, look: 'fire' });
      place(a, spot);
    }
    a.lunge = 0.18;
    burst(game, position(m), 0.9, 'fire');
    sound(game, 'fire');
    if (!kindOf(m).fireproof) m.alight = { left: ALIGHT.time, tick: 0, dps: game.hero.magicPower * ALIGHT.power };
    harm(game, a, m, 1.8);
  } },
  stoneback: { act(game, a) {
    burst(game, position(a), 4.5, 'steel');
    sound(game, 'roar');
    a.guard = 5;
    for (const m of near(game, a.to, 4)) { heed(game, m, a, 5); float(game, m, '!', 'big'); }
  } },
  moth: { range: 8, act(game, a, m) {
    burst(game, position(m), 1.8, 'holy');
    sound(game, 'holy');
    for (const foe of near(game, m.to, 1)) {
      if (foe.under) continue;
      harm(game, a, foe, 0.9);
      if (alive(foe)) stun(game, foe, 2);
    }
  } },
};
// Whom a trick is for: the target, or else whoever the creature is fighting, or else the nearest in sight.
const aim = (game, a, target) => [target, a.foe, ...near(game, a.to, TRICKS[a.ally].range).filter((m) => isVisible(game, m)).sort((p, q) => distance(p.to, a.to) - distance(q.to, a.to))]
  .find((m) => alive(m) && !m.under && canReach(game, a, m, TRICKS[a.ally].range)) ?? null;

// Why an ability of the summoner's can't be used now, or null.
export function balks(game, ability, target) {
  const { hero } = game;
  if (ability.kind === 'call') {
    const a = creatureOf(game, ability.id);
    if (a && ability.time) return 'It is up and walking already.';
    if (a && TRICKS[a.ally].range && !aim(game, a, target)) return 'No one is close enough to it.';
  }
  if (['frenzy', 'trade'].includes(ability.kind) && !game.allies.length) return 'You have no creature with you.';
  if (ability.kind === 'mend' && hero.hp >= hero.maxHp && game.allies.every((a) => a.hp >= a.maxHp)) return 'No one is hurt.';
  return null;
}

export const PACT = {
  goad(game, a, m) {
    const damage = game.hero.magicPower * a.power * between(game.rng, 0.85, 1.15);
    game.goad = { at: m, left: GOAD.time };
    sound(game, 'force');
    game.shots.push({ from: position(game.me), at: position(game.me), target: m, look: 'spirit', speed: 14, land: () => hurt(game, m, damage, 'spell') });
  },
  call(game, ability, target) {
    const a = creatureOf(game, ability.id);
    if (a) { TRICKS[a.ally].act(game, a, aim(game, a, target)); return; }
    const come = join(game, ability.id, ability.time ? { left: ability.time, total: ability.time } : {});
    // Its trick is ready almost at once.
    if (!ability.time) game.hero.cooldowns[ability.id] = 1;
    burst(game, come.to, 1.2, 'spirit');
    sound(game, ability.time ? 'secret' : 'portal');
  },
  mend(game, ability) {
    const { hero } = game;
    if (hero.hp < hero.maxHp) heal(game, hero.maxHp * ability.share);
    else sound(game, 'heal');
    for (const a of game.allies) {
      const before = a.hp;
      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * ability.creatures);
      if (a.hp - before >= 1) float(game, a, `+${Math.round(a.hp - before)}`, 'heal');
      burst(game, position(a), 0.7, 'holy');
    }
  },
  frenzy(game, ability) {
    game.hero.status.frenzy = ability.time;
    for (const a of game.allies) { burst(game, position(a), 0.9, 'fire'); a.swing = Math.min(a.swing, 0.2); }
    sound(game, 'roar');
  },
  // Changes places with whichever creature stands best: far from foes and off marked ground.
  trade(game) {
    const { me, hero } = game, from = { ...me.to };
    const hunters = game.monsters.filter((m) => alive(m) && m.state === 'hunt' && distance(m.to, me.to) <= FAR);
    const worth = ({ to }) => Math.min(6, ...hunters.map((m) => distance(m.to, to))) - (game.zones.some((z) => z.cells.some((c) => c.x === to.x && c.y === to.y)) ? 10 : 0);
    const a = [...game.allies].sort((p, q) => worth(q) - worth(p))[0], to = { ...a.to };
    game.events.push({ type: 'streak', from: position(me), to, look: 'spirit' });
    burst(game, from, 0.8, 'spirit');
    burst(game, to, 0.8, 'spirit');
    place(me, to);
    place(a, from);
    Object.assign(game, { path: [], order: null, stale: true });
    me.shoved = null;
    delete hero.status.net;
    for (const m of hunters) if (distance(m.to, from) <= 2) heed(game, m, a, 2);
    sound(game, 'portal');
  },
};
