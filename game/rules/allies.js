// The summoner's spirits: what calls them, what they do by themselves, what kills
// them, and the spells that they make together.
//
// The idea is Reed's: weak spirits with a part each, paid for with health, which
// give some of it back as a shield when they go, and which are worth most in
// combination. The names, what is told of them and the spells are the game's
// own. Every number but the price and the shield is an ESTIMATE, tuned with bots.
//
// A spirit stays until something kills it, and nearly anything does: each has
// kinds of damage that end it at one touch. Its blows count as magic, so no foe
// needs silver for them. Spirits take up no room (Reed's wish):
// the hero, foes and other spirits walk straight through them. They keep a cell to
// themselves when there is one, only so that they can be seen.

import { alive, feed, heal, hurt, isVisible, kindOf, learn, missShare, near, resisted, stun, wake } from './combat.js';
import { base } from './monsters.js';
import { advance, isMoving, mover, place, position } from './movement.js';
import { isSafe } from './places.js';
import { weaponDamage } from './hero.js';
import { fallen } from './hunter.js';
import { DIRS, distance, findPath } from './world.js';

const between = (rng, min, max) => min + rng() * (max - min);
const float = (game, who, text, tone) => game.events.push({ type: 'float', ...position(who), text, tone });
const sound = (game, name) => game.events.push({ type: 'sound', name });
const burst = (game, at, radius, look) => game.events.push({ type: 'burst', x: at.x, y: at.y, radius, look });

// `hp` is a share of the summoner's own health, `takes` what is left of a kind of
// damage, `fears` the kinds that end it at once, `power` multiplies the
// summoner's magic power, and `draws` is how many squares nearer it seems to a
// foe who is choosing whom to go for. Kinds of damage: `blow` for whatever comes
// from up close and `steel` for ground that shakes, or else the look of the shot
// or the marked ground.
// A hunter's animals go by the hunter: a share of their health and of what their bow does, and
// all of their armour and resistance. They don't know to leave marked ground, so it does them
// less harm (`ground`). ESTIMATE, tuned with test/pets.mjs: they live through ordinary fights
// with some care, and a boss that stays with one kills it.
const PET = { pet: true, role: 'tank', hp: 0.7, takes: {}, else: 1, ground: 0.5, fears: [], draws: 3 };
const ARCHER = { pet: true, role: 'range', hp: 0.4, takes: {}, else: 1, ground: 0.5, fears: [], draws: -1.5 };
export const CREATURES = {
  cairn: { name: 'Cairn', role: 'tank', sprite: 2011, hp: 0.25, takes: { blow: 0.5, arrow: 0.35, steel: 0.7 }, fears: ['ice', 'lightning'], power: 0.25, interval: 1.6, speed: 4, draws: 3 },
  bramble: { name: 'Bramble', role: 'range', sprite: 2012, hp: 0.16, takes: {}, fears: ['fire'], power: 0.36, interval: 1.2, speed: 4.4, range: 6, draws: -1, look: 'thorn' },
  wisp: { name: 'Wisp', role: 'magic', sprite: 2013, hp: 0.12, takes: {}, fears: ['arrow', 'force'], power: 0.5, interval: 2, speed: 5, range: 6, draws: -1, look: 'spirit', splash: 1, aloft: true },
  bell: { name: 'Bell', role: 'buff', sprite: 2014, hp: 0.14, takes: {}, fears: ['blow', 'curse'], speed: 4.4, draws: -2, aloft: true },
  // A hunter's animals: see hunter.js. The two together make about a quarter of all the damage. Their `power` multiplies what the hunter's bow does in a
  // second. `sweeps` is a share for whoever else is beside them, `leaps` how many more foes the
  // lightning goes on to, and `holds` the odds of a short stun.
  cat: { ...PET, name: 'Cat', sprite: 2021, power: 0.25, interval: 0.9, speed: 5.4 },
  puma: { ...PET, name: 'Puma', sprite: 2022, power: 0.34, interval: 1, speed: 5.6, holds: 0.1 },
  tiger: { ...PET, name: 'Tiger', sprite: 2023, power: 0.42, interval: 1.1, speed: 5.4, size: 1.1, holds: 0.12 },
  bear: { ...PET, name: 'Bear', sprite: 2024, power: 0.48, interval: 1.4, speed: 4.8, size: 1.15, sweeps: 0.5, holds: 0.12 },
  stormbear: { ...PET, name: 'Lightning bear', sprite: 2025, power: 0.5, interval: 1.4, speed: 5, size: 1.2, sweeps: 0.5, leaps: 3, holds: 0.12 },
  monkey: { ...ARCHER, name: 'Monkey', sprite: 2026, power: 0.3, interval: 1.2, speed: 5, range: 5, look: 'steel' },
  macaw: { ...ARCHER, name: 'Macaw', sprite: 2027, power: 0.38, interval: 1.2, speed: 5.4, range: 6, look: 'thorn', aloft: true },
  raven: { ...ARCHER, name: 'Raven', sprite: 2028, power: 0.42, interval: 1.2, speed: 5.4, range: 6, look: 'curse', aloft: true },
  eagle: { ...ARCHER, name: 'Eagle', sprite: 2029, power: 0.46, interval: 1.2, speed: 5.8, range: 7, look: 'arrow', aloft: true },
  fireeagle: { ...ARCHER, name: 'Fire eagle', sprite: 2030, power: 0.48, interval: 1.3, speed: 5.8, range: 7, look: 'fire', splash: 1, burns: true, aloft: true },
};
const PRICE = 0.08; // of the health the summoner has at that moment. Reed's
const SHIELD = { share: 0.3, time: 15, most: 0.5 }; // Reed's: 30% of what was paid. ESTIMATE: how long it lasts, and the most of all health it adds up to
const MOST = { first: 4, more: [15, 30] }; // how many at once, and the magic that allows one more
const TOLL = { power: 1.25, mends: 0.005 }; // a Bell makes the others hit harder, and closes this share of the summoner's wounds each second
const FAR = 10; // further from the summoner than this, a spirit comes back at once
const WATCH = 8; // how near a foe has to come before they go for it by themselves
const ALIGHT = { time: 4, power: 0.3 };
const HEALS = { fight: 0, rest: 0.08 }; // the share of its health that comes back each second

export const mostOf = (hero) => MOST.first + MOST.more.filter((n) => (hero.skills.magic?.level ?? 0) >= n).length;
export const countOf = (game, id) => game.allies.filter((a) => a.ally === id).length;
export const creatureOf = (game, id) => game.allies.find((a) => a.ally === id) ?? null;
const healthOf = (game, id) => Math.round(game.hero.maxHp * CREATURES[id].hp);

// ---- where they stand ----

const footing = (game, x, y) => {
  const t = game.world.at(x, y);
  return !t.solid && !t.fire && !t.lava && !t.air;
};
const allyAt = (game, x, y) => game.allies.some((a) => a.to.x === x && a.to.y === y);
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
  const a = { ...mover(about.sprite, at.x, at.y), ally: id, size: about.size, aloft: about.aloft, hp: maxHp, maxHp, swing: 0.4, paid: 0, wait: 0.5, ...more };
  game.allies.push(a);
  return a;
}

// ---- what they do by themselves ----

export function allies(game, dt) {
  const { hero } = game;
  if (countOf(game, 'bell')) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * TOLL.mends * dt);
  for (const a of [...game.allies]) allyTurn(game, a, dt);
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
  if (fair(target) && (target.state === 'hunt' || order?.type === 'attack')) return target;
  if (a.foe?.state === 'hunt' && fair(a.foe)) return a.foe;
  return (game.near ?? game.monsters).filter((m) => m.state === 'hunt' && fair(m) && distance(m.to, me.to) <= WATCH
    && [me, a].some(({ to }) => game.world.sees(to.x, to.y, m.to.x, m.to.y, game.doors)))
    .sort((p, q) => distance(p.to, a.to) - distance(q.to, a.to))[0] ?? null;
}

function allyTurn(game, a, dt) {
  const about = CREATURES[a.ally], { me, world } = game;
  const roused = 1 + game.hero.fleet / 100; // by a war cry
  // They grow with the summoner.
  const most = healthOf(game, a.ally);
  if (most !== a.maxHp) { a.hp *= most / a.maxHp; a.maxHp = most; }
  for (const k of ['swing', 'flash', 'lunge', 'wait']) a[k] = Math.max(0, (a[k] ?? 0) - dt);
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * (game.calm > 5 ? HEALS.rest : HEALS.fight) * dt);
  if (distance(a.to, me.to) > FAR) { returnTo(game, a); return; }

  // A Bell has no blow of its own. It keeps by the summoner and rings.
  const foe = a.foe = about.power ? foeFor(game, a) : null, range = about.range ?? 1;
  if (foe && !isMoving(a) && canReach(game, a, foe, range)) {
    if (a.swing <= 0) {
      a.swing = (about.interval * between(game.rng, 0.9, 1.1)) / roused;
      strike(game, a, foe);
    }
    return;
  }
  const goal = foe ?? me, close = foe ? range : ROAM, away = distance(a.to, me.to);
  // On the way back to the summoner they keep up, even with one who runs. With
  // nothing to do they drift about.
  const speed = roused * (foe ? about.speed : away > ROAM ? 5.2 * (away > 4 ? 1.6 : 1) : 1.8);
  advance(a, dt, speed, () => {
    if (!distance(a.to, me.to)) return isMoving(me) ? null : room(game, a.to); // out from under the summoner's feet
    if (foe ? canReach(game, a, foe, close) : distance(a.to, me.to) <= close) return foe ? null : drift(game, a);
    const [step] = findPath(world, a.to, goal.to, (x, y) => (footing(game, x, y) ? (free(game, x, y) ? 0 : 1) : 500), 500);
    if (step && footing(game, step.x, step.y)) return step;
    if (!foe && !step) returnTo(game, a);
    return null;
  });
}
const ROAM = 3;
function drift(game, a) {
  if (a.wait > 0) return null;
  a.wait = between(game.rng, 0.3, 2.2);
  const ways = DIRS.map(([dx, dy]) => ({ x: a.to.x + dx, y: a.to.y + dy, dx, dy }))
    .filter((c) => game.world.canStep(a.to.x, a.to.y, c.dx, c.dy) && !game.world.at(c.x, c.y).water && free(game, c.x, c.y) && distance(c, game.me.to) <= ROAM);
  return ways[Math.floor(game.rng() * ways.length)] ?? null;
}
function returnTo(game, a) {
  burst(game, position(a), 0.7, 'spirit');
  place(a, room(game, game.me.to) ?? game.me.to);
  a.foe = null;
  burst(game, a.to, 0.7, 'spirit');
}

// A summoner's magic, or what a hunter's weapon does in a second.
function might(hero, pet) {
  if (!pet) return hero.magicPower;
  const { min, max } = weaponDamage(hero);
  return (min + max) / 2 / hero.weapon.interval;
}
const harm = (game, a, m, power) => {
  const { hero, rng } = game;
  if (!alive(m)) return;
  // What they do teaches the summoner a little too.
  const { pet } = CREATURES[a.ally];
  learn(game, pet ? 'bow' : 'magic', pet ? 0.1 : 0.25, kindOf(m).level);
  hurt(game, m, might(hero, pet) * power * (countOf(game, 'bell') ? TOLL.power : 1) * between(rng, 0.85, 1.15), CREATURES[a.ally].splash ? 'spell' : 'hit');
};
function strike(game, a, m) {
  const { range, look, power, splash, sweeps, leaps, holds: grip, burns, interval, pet } = CREATURES[a.ally];
  const hit = power * (pet ? interval : 1);
  if (!range) {
    a.lunge = 0.18;
    sound(game, 'thud');
    harm(game, a, m, hit);
    if (grip && alive(m) && game.rng() < grip) stun(game, m, 0.8);
    if (sweeps) for (const o of near(game, a.to, 1)) if (o !== m && !o.under && o.state === 'hunt') harm(game, a, o, hit * sweeps);
    if (leaps) {
      let from = m;
      for (const o of near(game, m.to, 3).filter((n) => n !== m && !n.under && n.state === 'hunt').slice(0, leaps)) {
        game.events.push({ type: 'streak', from: position(from), to: position(o), look: 'lightning' });
        harm(game, a, o, hit * 0.5);
        from = o;
      }
      game.events.push({ type: 'burst', ...position(m), radius: 0.6, look: 'lightning' });
    }
    return;
  }
  sound(game, splash ? 'force' : 'arrow');
  game.shots.push({ from: position(a), at: position(a), target: m, look, speed: 12, land() {
    if (splash) burst(game, position(m), 0.8, look);
    for (const foe of splash ? near(game, m.to, splash) : [m]) if (!foe.under) {
      harm(game, a, foe, foe === m ? hit : hit * 0.5);
      if (burns && foe === m && alive(m) && !kindOf(m).fireproof) m.alight = { left: ALIGHT.time, tick: 0, dps: might(game.hero, pet) * ALIGHT.power * 0.4 };
    }
  } });
}

// A spirit goes back where it came from, and some of what it cost comes back as
// a shield. The shield is not health, so it pays for nothing.
function leave(game, a, quiet = false) {
  burst(game, position(a), 0.9, 'spirit');
  game.allies = game.allies.filter((o) => o !== a);
  for (const m of game.monsters) if (m.prey === a) m.prey = null;
  if (a.paid) ward(game, a.paid * SHIELD.share, quiet);
}
function ward(game, amount, quiet = false) {
  const { hero } = game, before = hero.status.ward ? hero.ward : 0;
  hero.ward = Math.max(before, Math.min(Math.round(hero.maxHp * SHIELD.most), before + Math.max(1, Math.round(amount))));
  hero.status.ward = Math.max(hero.status.ward ?? 0, SHIELD.time);
  if (!quiet && hero.ward > before) float(game, game.me, `+${hero.ward - before} shield`, 'heal');
}

// Whatever mends the hunter mends the animals by the same share of their own health. Reed's.
export const wounded = (game) => game.allies.some((a) => CREATURES[a.ally].pet && a.hp < a.maxHp);
export function mendPets(game, share, quiet = false) {
  for (const a of game.allies) {
    if (!CREATURES[a.ally].pet || a.hp >= a.maxHp) continue;
    const before = a.hp;
    a.hp = Math.min(a.maxHp, a.hp + a.maxHp * share);
    if (!quiet) float(game, a, `+${Math.round(a.hp - before)}`, 'heal');
  }
}

// ---- how foes see them ----

const LOOKS_AGAIN = 0.4; // how often a foe thinks about whom to go for, in seconds
const SIGHT = 9;
// A boss isn't so easily drawn off the summoner. After `patience` seconds with
// spirits it goes for the summoner for `turn` seconds.
const BOSS = { nearer: 2.5, patience: 3, turn: 7 };
// Whom of them a creature goes for instead of the hero, or null. Those next to
// it come first.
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

// Damage of some kind to one of them, from a foe or from marked ground.
export function hurtAlly(game, a, damage, look, ground = false) {
  if (!game.allies.includes(a)) return;
  const { name, takes, fears, else: other = 1, ground: marked, pet } = CREATURES[a.ally], ends = fears.includes(look);
  if (pet) damage *= resisted(game.hero, look);
  damage = ends ? a.hp : Math.max(1, Math.round(damage * ((ground && marked) || (takes[look] ?? other))));
  a.hp -= damage;
  a.flash = 0.12;
  if (!ends) float(game, a, String(damage), 'ally');
  sound(game, 'thud');
  if (a.hp > 0) return;
  float(game, a, ends ? 'undone' : 'gone', 'ally');
  leave(game, a);
  if (pet) { fallen(game, a); return; }
  game.events.push({ type: 'log', text: `${name} has gone back under the hills.`, tone: 'dim' });
}
// A foe's plain blow or shot at one of them.
export function strikeAlly(game, m, a, power = 1) {
  const kind = kindOf(m), { rng } = game, near = distance(m.to, a.to) <= 1 && !kind.turns;
  const look = near ? 'blow' : kind.magic ?? kind.turns?.[0] ?? 'arrow';
  const land = () => {
    if (!game.allies.includes(a)) return;
    game.calm = 0;
    if (rng() < (CREATURES[a.ally].pet ? missShare(game.hero, kind.level, !!kind.magic && !near) : 0.15)) { float(game, a, 'miss', 'miss'); return; }
    hurtAlly(game, a, base(kind.level).dmg * kind.dmg * between(rng, 0.65, 1.35) * power, look);
    if (kind.feeds) feed(game, m);
    a.foe ??= m; // it has seen who did that
  };
  if (near) { m.lunge = 0.18; land(); return; }
  sound(game, look);
  game.shots.push({ from: position(m), at: position(m), target: a, look, speed: 10, land });
}

// Whoever has been set alight burns for a while.
export function smoulders(game, m, dt) {
  if (!m.alight) return;
  m.alight.left -= dt;
  m.alight.tick += dt;
  const { dps } = m.alight, due = m.alight.tick >= 1 - 1e-9;
  if (due) m.alight.tick -= 1;
  if (m.alight.left <= 1e-9) m.alight = null;
  if (due) hurt(game, m, dps, 'spell');
}

// ---- the spells they make together ----

// One for every combination of parts, by who takes part. The richest that the
// spirits present allow is the one that is ready, and it uses up one of each.
// `at` is where it falls: around the summoner, or on a foe. `power` multiplies
// magic power, `stun` is in seconds, `heal` and `ward` are shares of the
// summoner's health, and `bolts` go to the nearest foes one after another.
export const SPELLS = {
  'cairn+bramble': { name: 'Thorn ring', icon: 'thornring', at: 'me', r: 2, power: 2.4, stun: 1, look: 'thorn', text: 'thorns all round you, that hurt and hold' },
  'cairn+wisp': { name: 'Falling stone', icon: 'fallingstone', at: 'foe', r: 1, power: 3.4, stun: 1, look: 'steel', text: 'a burning rock on your target, that stuns' },
  'cairn+bell': { name: 'Standing stones', icon: 'standingstones', at: 'me', r: 1, power: 1.2, stun: 1, ward: 0.15, look: 'holy', text: 'a shield worth 15% of your health' },
  'bramble+wisp': { name: 'Fire thorns', icon: 'firethorns', at: 'me', bolts: 5, power: 1.1, burns: true, look: 'fire', text: 'five bolts at the nearest foes, that set them alight' },
  'bramble+bell': { name: 'Green hour', icon: 'greenhour', at: 'foe', r: 0, power: 2.4, heal: 0.12, look: 'thorn', text: 'takes life from your target and restores 12% of your health' },
  'wisp+bell': { name: 'Long note', icon: 'longnote', at: 'me', r: 4, power: 1.6, stun: 2, look: 'spirit', text: 'a note that stuns everyone within 4 squares' },
  'cairn+bramble+wisp': { name: 'Rockslide', icon: 'rockslide', at: 'foe', r: 2, power: 5, stun: 1.5, look: 'steel', text: 'half a hillside on your target and all around it' },
  'cairn+bramble+bell': { name: 'Hedge wall', icon: 'hedgewall', at: 'me', r: 3, power: 3.4, stun: 1, heal: 0.1, ward: 0.1, look: 'thorn', text: 'a hedge that hurts everyone within 3 squares, heals and shields you' },
  'cairn+wisp+bell': { name: 'Moonrise', icon: 'moonrise', at: 'me', r: 4, power: 4, stun: 2, ward: 0.12, look: 'holy', text: 'cold light on everyone within 4 squares, and a shield' },
  'bramble+wisp+bell': { name: 'Wildfire', icon: 'wildfire', at: 'foe', r: 2, power: 4.6, burns: true, heal: 0.12, look: 'fire', text: 'burns your target and all around it, and heals you' },
  'cairn+bramble+wisp+bell': { name: 'The hill wakes', icon: 'hill', at: 'me', r: 5, power: 7.5, stun: 2.5, heal: 0.15, ward: 0.15, look: 'steel', hill: true, text: 'the hill itself gets up. Everyone within 5 squares is hurt badly and stunned, and you are healed and shielded' },
};
const CAST = 8; // squares

// The spell that is ready, or null.
export function spellReady(game) {
  const key = Object.keys(CREATURES).filter((id) => countOf(game, id)).join('+');
  return SPELLS[key] ?? null;
}
// The target if it can be seen and reached, or else the nearest foe.
function markFor(game, target) {
  const all = near(game, game.me.to, CAST).filter((m) => isVisible(game, m));
  return all.includes(target) ? target : all.sort((p, q) => distance(p.to, game.me.to) - distance(q.to, game.me.to))[0] ?? null;
}
const reached = (game, spell, target) => {
  if (spell.bolts) return near(game, game.me.to, CAST).filter((m) => isVisible(game, m)).sort((p, q) => distance(p.to, game.me.to) - distance(q.to, game.me.to));
  const at = spell.at === 'me' ? game.me : markFor(game, target);
  return at ? near(game, at.to, spell.r).filter((m) => !m.under) : [];
};

// They come round again soon, so a boss shakes them off in half the time.
const holds = (game, m, seconds) => stun(game, m, kindOf(m).boss ? seconds / 2 : seconds);
const RALLY = { reach: 3, power: 0.8, stun: 2 };
const close = (game) => near(game, game.me.to, RALLY.reach).filter((m) => !m.under).sort((p, q) => distance(p.to, game.me.to) - distance(q.to, game.me.to));

// Why an ability of the summoner's can't be used now, or null.
export function balks(game, ability, target) {
  const { hero } = game;
  if (ability.kind === 'call') {
    if (game.allies.length >= mostOf(hero)) return `No more than ${mostOf(hero)} will come at once.`;
    if (hero.hp < 2) return 'You have no health to give.';
  }
  if (['rally', 'trade'].includes(ability.kind) && !game.allies.length) return 'You have no spirit with you.';
  if (ability.kind === 'unite') {
    const spell = spellReady(game);
    if (!spell) return 'It takes two different spirits.';
    if (!reached(game, spell, target).length && !(spell.heal && hero.hp < hero.maxHp)) return 'No one is close enough.';
  }
  return null;
}

export const PACT = {
  call(game, ability) {
    const { hero } = game, paid = Math.min(hero.hp - 1, Math.max(1, Math.round(hero.hp * PRICE)));
    hero.hp -= paid;
    float(game, game.me, `-${paid}`, 'ally');
    const a = join(game, ability.id, { paid });
    burst(game, a.to, 0.9, 'spirit');
    sound(game, 'force');
  },
  unite(game, ability, target) {
    const { hero, me, rng } = game, spell = spellReady(game), foes = reached(game, spell, target);
    const at = spell.at === 'me' ? position(me) : position(markFor(game, target) ?? me);
    // One of each goes into it, and gives its shield like any that goes.
    for (const id of Object.keys(CREATURES)) {
      const a = creatureOf(game, id);
      if (!a) continue;
      game.events.push({ type: 'streak', from: position(a), to: at, look: 'spirit' });
      leave(game, a, true);
    }
    const land = (m, power) => {
      if (!alive(m)) return;
      if (kindOf(m)[`${spell.look}proof`]) { float(game, m, `${spell.look}proof`, 'miss'); wake(game, m); return; }
      if (spell.burns) m.alight = { left: ALIGHT.time, tick: 0, dps: hero.magicPower * ALIGHT.power };
      hurt(game, m, hero.magicPower * power * between(rng, 0.85, 1.15), 'big');
      if (spell.stun && alive(m)) holds(game, m, spell.stun);
    };
    if (spell.bolts) {
      for (let i = 0; i < spell.bolts && foes.length; i++) {
        const m = foes[i % foes.length], turn = (i / spell.bolts) * 2 * Math.PI;
        game.shots.push({ from: at, at: { x: at.x + Math.cos(turn) * 0.4, y: at.y + Math.sin(turn) * 0.4 }, target: m, look: spell.look, speed: 13 - i * 0.7, land: () => land(m, spell.power) });
      }
      sound(game, 'fire');
    } else {
      burst(game, at, spell.r + 0.5, spell.look);
      sound(game, 'boom');
      for (const m of foes) land(m, spell.power);
    }
    if (spell.hill) game.events.push({ type: 'rise', sprite: 2015, x: at.x, y: at.y - 1 });
    if (spell.heal) heal(game, hero.maxHp * spell.heal);
    if (spell.ward) ward(game, hero.maxHp * spell.ward);
    float(game, me, spell.name, 'spell');
  },
  // Every spirit rushes to the summoner's side and throws itself at one of the
  // foes who are closest: a Cairn and a Bell stun, a Bramble and a Wisp hurt.
  rally(game) {
    const foes = close(game);
    const before = game.allies.map((a) => position(a));
    gather(game);
    burst(game, position(game.me), 1.8, 'spirit');
    sound(game, 'roar');
    game.allies.forEach((a, i) => {
      game.events.push({ type: 'streak', from: before[i], to: position(a), look: 'spirit' });
      const still = foes.filter(alive), m = still[i % still.length];
      if (!m) return;
      a.foe = m;
      a.lunge = 0.18;
      const stuns = ['tank', 'buff'].includes(CREATURES[a.ally].role);
      harm(game, a, m, stuns ? RALLY.power / 2 : RALLY.power * 1.5);
      if (stuns && alive(m)) { holds(game, m, RALLY.stun); float(game, m, 'stunned', 'spell'); }
    });
  },
  // Changes places with whichever spirit stands best: far from foes and off marked ground.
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
