// The game, advanced by real time instead of rounds.

import { BOUNTIES, CRITTERS, BOSSES, LEVELS, MINES, NPCS, PORTALS, SPAWNS, LOCKS, START, TEMPLE, homeOf, inRoom, isSafe, isTown, landAt, landTitle, levelAt, nextLand, roomOf } from './places.js';
import { begin, carryOut, drop, ready } from './bosses.js';
import { FAR, tether, MONSTERS, base, called, countsAs, roams } from './monsters.js';
import { DRAKE, POTIONS, THANKS, info, itemName, make } from './items.js';
import { BLESSINGS, FAVOURS, addToBag, classOf, refresh, shortXp, swapSets, takeFromBag, xpFor } from './hero.js';
import { GUST } from './procs.js';
import { FIREBALL, NEEDS_TARGET, NET, PHYSICAL, SHOVE, VENOM, ailing, alive, around, breakCast, caught, costOf, cure, envenom, fooled, heal, heroStrike, heroThrow, hurt, hurtHero, isVisible, kindOf, known, landing, legs, leapReach, monsterStrike, outlast, purse, rains, reward, shove, slam, slowHero, strikeDecoy, stunHero, thrift, throwNet, trap, useAbility, wake } from './combat.js';
import { DRAWING, comeBack, hunt, mendAll, repel } from './hunter.js';
import { allies, gather, hurtAlly, mendPets, preyOf, smoulders, strikeAlly, wounded } from './allies.js';
import { note } from './deeds.js';
import { isStone, trialOf, trials } from './trials.js';
import { floorOf, beaten, hardLevel, lordOf, lordsOf } from './hard.js';
import { perils, stand, ways } from './ways.js';
import { DIRS, distance, findPath } from './world.js';
import { advance, isMoving, mover, place, position } from './movement.js';

const WALK = 5; // cells per second
const RUN = 1.5;
const SWIM = 0.5;
const SHADOWS = 0.06; // share of all health that closes each second while hidden. ESTIMATE
const MIRE = 0.45; // what quicksand leaves of a walk, for whoever isn't light as a feather. ESTIMATE
const SENSES = 3; // how near a thief notices the secret doors in sight. ESTIMATE
const FROZEN = 4; // seconds of it after an ice storm. ESTIMATE
const DOOR_CLOSES_AFTER = 0.8;
const STAY_BACK = 6; // squares between a summoner and whoever they set their creatures on
const NEAR = 26;
const ACTIVE = 22; // creatures further away than this stand still

export function createGame(world, hero, { at = START, random = Math.random, populate = true, hard = {} } = {}) {
  const game = {
    world, hero, rng: random,
    me: { ...mover(classOf(hero).sprites[hero.body], at[0], at[1]), stun: 0 },
    time: 0, calm: 10, swing: 0, pushing: 0, landed: -1,
    path: [], order: null, target: null,
    monsters: [], folk: [], loot: [], shots: [], zones: [], rains: [], graves: [],
    trap: null, // the one a thief has set
    pools: [], // where it is safe while everything else in sight is marked
    perils: [], // what hangs over the hero in a boss's fight, see ways.js
    decoy: null, // a thief's likeness, for as long as it stands
    allies: [], // a summoner's spirits
    doors: new Map(), // cell key -> seconds until it closes
    explored: new Uint8Array(world.width * world.height),
    visible: new Set(),
    mines: new Map(), // cell key -> when a mine that went off is ready again
    slain: new Set(), // bosses killed at least once
    hard: { ...hard }, // the lands that are on Hard
    hardSlain: new Set(), // the lords who have fallen there
    quests: Object.fromEntries(Object.keys(BOUNTIES).map((land) => [land, noQuests()])),
    // How the bounties stand in the land the hero is in.
    get quest() { return this.quests[landOf(this)]; },
    mark: null, // where a recall ring leads back to
    casting: null, // a recall ring at work, or with `pets` a hunter's call: { left, total } in seconds, see `cast`
    events: [],
    over: null, won: false,
  };
  game.occupied = (x, y) => who(game, x, y).find((m) => alive(m) && m.to.x === x && m.to.y === y);
  // Whether `m` could stand there as well. Only a band shares a cell.
  game.taken = (x, y, m) => {
    const there = crowd(game, x, y).filter((o) => o !== m);
    return there.length > 0 && !(m?.band && there.length < BAND && there.every((o) => o.band === m.band));
  };
  game.spawn = (kind, at, extra) => spawn(game, kind, at, extra);
  game.onKill = (kind, m) => countKill(game, kind, m);
  if (populate) fill(game);
  look(game);
  return game;
}

// ---- filling the world ----

// Those who could be at a cell. Asked for very often, and nearly always about
// cells near the hero, so those who are far away are left out of the search there.
const who = (game, x, y) => (game.near && Math.abs(x - game.me.to.x) <= NEAR && Math.abs(y - game.me.to.y) <= NEAR ? game.near : game.monsters);

// How many can share a cell. Those who do are a band: they roam, wake and fight together.
export const BAND = 3;
const crowd = (game, x, y) => who(game, x, y).filter((m) => alive(m) && m.to.x === x && m.to.y === y);

function fill(game) {
  const { world, rng } = game;
  for (const npc of NPCS) game.folk.push({ ...mover(npc.sprite, ...npc.at), npc });
  for (const [sprite, x, y, roam] of CRITTERS) {
    game.folk.push({ ...mover(sprite, x, y), home: { x, y }, roam, wait: rng() * 3 });
  }
  const reachable = reach(world);
  const stairs = [...world.stairs.values()];
  for (const s of SPAWNS) {
    const [x0, y0, x1, y1] = s.box;
    const cells = [];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const t = world.at(x, y);
        if (t.solid || t.door || t.fire || t.air || !!t.water !== !!s.water || !reachable.has(world.key(x, y)) || isSafe(x, y)) continue;
        if (BOSSES.some((b) => distance(b2(b.at), { x, y }) < 5)) continue;
        if (stairs.some((c) => distance(c, { x, y }) < 5)) continue;
        cells.push({ x, y });
      }
    const total = s.kinds.reduce((n, k) => n + k[1], 0);
    for (let i = 0; i < s.packs && cells.length; i++) {
      let roll = rng() * total;
      const one = s.kinds.find((k) => (roll -= k[1]) < 0) ?? s.kinds[0];
      const spot = cells[Math.floor(rng() * cells.length)];
      const near = cells.filter((c) => distance(c, spot) <= 2);
      // A company has some of every kind on the list.
      for (const [kind, , least, most] of s.together ? s.kinds : [one]) {
        const size = least + Math.floor(rng() * (most - least + 1));
        const way = roams(kind), room = way === 'band' ? BAND : 1;
        // More than fit on one cell come as several bands.
        for (let left = size; left > 0; left -= room) {
          const from = way === 'alone' && left < size ? cells : near;
          const home = from[Math.floor(rng() * from.length)], band = way === 'band' ? { band: {} } : {};
          if (!game.occupied(home.x, home.y)) for (let n = 0; n < Math.min(left, room); n++) spawn(game, kind, home, band);
        }
      }
    }
  }
  for (const b of BOSSES) {
    const at = b2(b.at);
    spawn(game, b.kind, at);
    if (!b.guards) continue;
    const [kind, count, post] = b.guards;
    for (let n = 0; n < count; n++) spawnBeside(game, kind, post ? b2(post) : at, 2);
  }
}
const b2 = ([x, y]) => ({ x, y });

// Every cell the hero can get to, by foot, stair, portal or swimming, with secret doors open.
export function reach(world, { secrets = true, swim = true } = {}) {
  const pass = (x, y) => { const t = world.at(x, y); return (!t.solid || (secrets && t.secret)) && (swim || !t.water); };
  // Open air is a way out of a place, but not a way across it.
  const seen = new Set([world.key(...START)]);
  const todo = [b2(START)];
  while (todo.length) {
    const { x, y } = todo.pop();
    const fall = world.falls.get(world.key(x, y));
    const next = fall ? [b2(fall.to)] : DIRS.filter(([dx, dy]) => pass(x + dx, y + dy) && (!dx || !dy || (pass(x + dx, y) && pass(x, y + dy)) || world.slips(x, y, dx, dy)))
      .map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
    const link = world.stairs.get(world.key(x, y));
    if (link) next.push(link);
    if (PORTALS.some((p) => p.at[0] === x && p.at[1] === y)) next.push(...PORTALS.map((p) => b2(p.at)));
    for (const c of next) {
      const k = world.key(c.x, c.y);
      if (!seen.has(k)) { seen.add(k); todo.push(c); }
    }
  }
  return seen;
}

const healthOf = (m) => (kindOf(m).frail ? 1 : Math.round(base(kindOf(m).level).hp * kindOf(m).hp));
export function spawn(game, kind, at, extra = {}) {
  const k = MONSTERS[kind], land = landAt(at.x, at.y);
  const hard = game.hard[land] ? hardLevel(kind, land, game.hero.level) : 0;
  const maxHp = healthOf({ kind, hard });
  const m = {
    ...mover(k.sprite, at.x, at.y), kind, hp: maxHp, maxHp, home: { x: at.x, y: at.y },
    state: 'idle', wait: game.rng() * 3, swing: 0, stun: 0, lost: 0, special: 5, ...(hard && { hard }), ...extra,
  };
  game.monsters.push(m);
  game.near = null;
  return m;
}
function spawnBeside(game, kind, at, radius) {
  const { world, rng } = game;
  const cells = [];
  for (let y = at.y - radius; y <= at.y + radius; y++)
    for (let x = at.x - radius; x <= at.x + radius; x++) {
      const t = world.at(x, y);
      if (!t.solid && !t.door && !t.water && !t.fire && !t.air && !game.occupied(x, y) && world.sees(at.x, at.y, x, y)
          && !(x === game.me.to.x && y === game.me.to.y)) cells.push({ x, y });
    }
  return cells.length ? spawn(game, kind, cells[Math.floor(rng() * cells.length)]) : null;
}

// ---- what the player asks for ----

const tell = (game, text, tone) => game.events.push({ type: 'log', text, tone });
const sound = (game, name) => game.events.push({ type: 'sound', name });

export function walkTo(game, goal) {
  game.order = null;
  game.path = route(game, goal);
  const t = game.world.at(goal.x, goal.y);
  if (t.secret && t.solid) game.order = { type: 'search', at: goal };
}
const route = (game, goal) => findPath(game.world, game.me.to, goal,
  (x, y) => (game.occupied(x, y) && !(x === goal.x && y === goal.y) ? 8 : 0));

// One press is worth one leap, for a hero who has a jumpkick and has it switched on.
export function attack(game, m) {
  game.target = m;
  game.order = { type: 'attack', leap: !!leapOf(game.hero) };
  game.path = [];
}
export const leapOf = (hero) => (hero.leapOff ? null : known(hero).find((a) => a.kind === 'leap'));
export function talkTo(game, folk) {
  game.order = { type: 'talk', folk };
  game.path = wayTo(game, folk);
}
// Shopkeepers are met in front of their counter, but not by whoever is already
// behind it with them: then right beside them is nearer, and as good.
const beside = ({ world, me }, { to }) => distance(me.to, to) <= 1 && world.canStep(to.x, to.y, me.to.x - to.x, me.to.y - to.y);
function wayTo(game, folk) {
  if (!folk.npc) return route(game, folk.to);
  if (beside(game, folk)) return [];
  const front = route(game, b2(folk.npc.front)), close = route(game, folk.to), last = close.pop();
  return last && !distance(last, folk.to) && close.length < front.length ? close : front;
}

// Whatever is at a cell decides what a click there means.
export function actAt(game, cell) {
  const close = (m) => distance(m.to, cell) === 0 || distance(m.from, cell) === 0;
  const m = game.monsters.find((n) => alive(n) && close(n) && isVisible(game, n));
  if (m) { attack(game, m); return 'attack'; }
  const folk = game.folk.find((f) => f.npc && close(f));
  if (folk) { talkTo(game, folk); return 'talk'; }
  walkTo(game, cell);
  return 'walk';
}

// Some creatures can't be made out until they are close.
export { isVisible };

export function foes(game) {
  return game.monsters.filter((m) => alive(m) && isVisible(game, m) && distance(m.to, game.me.to) <= 10)
    .sort((a, b) => distance(a.to, game.me.to) - distance(b.to, game.me.to));
}
export function attackNearest(game) {
  const m = alive(game.target) && isVisible(game, game.target) ? game.target : foes(game)[0];
  if (m) attack(game, m);
}
export function nextTarget(game) {
  const list = foes(game);
  if (list.length) game.target = list[(list.indexOf(game.target) + 1) % list.length];
}

const STUNNED = 'You’re stunned.';
export function use(game, ability) {
  if (game.over) return;
  if (ability.kind === 'leap' && known(game.hero).includes(ability)) {
    // A switch, not a move: `attack` and `heroFights` see to the leap itself.
    const { hero } = game;
    hero.leapOff = !hero.leapOff;
    if (hero.leapOff && game.order) game.order.leap = false;
    tell(game, `${ability.name} is ${hero.leapOff ? 'off' : 'on'}.`, 'dim');
    return;
  }
  if (game.me.stun > 0) { tell(game, STUNNED, 'dim'); return; }
  const targeted = NEEDS_TARGET.has(ability.kind);
  if (targeted && !(alive(game.target) && isVisible(game, game.target))) game.target = foes(game)[0] ?? null;
  const problem = useAbility(game, ability, game.target);
  if (problem === 'far') {
    // Close in first; it goes off as soon as the target is in reach.
    if (!(game.order?.type === 'attack' && game.order.then === ability)) {
      attack(game, game.target);
      Object.assign(game.order, { then: ability, leap: false });
    }
  } else if (problem) {
    tell(game, problem, 'dim');
  }
}

export function useItem(game, item) {
  const { hero } = game;
  const kind = info(item).use;
  if (!kind || kind === 'temper' || game.over) return; // that one needs to know what for: see temper in loot.js
  if (game.me.stun > 0) { tell(game, STUNNED, 'dim'); return; }
  if (kind === 'recall') {
    startRecall(game, item);
    return;
  }
  if (kind === 'drake' && (hero.drakes ?? 0) >= DRAKE.most) { tell(game, 'Your body can’t take another.', 'dim'); return; }
  if (kind === 'royal' && hero.favours?.includes('kookoo')) { tell(game, 'It worked once. It won’t again.', 'dim'); return; }
  if (kind === 'cure' && !ailing(hero)) { tell(game, 'There is nothing to cure.', 'dim'); return; }
  takeFromBag(hero, item);
  if (kind === 'cure') { cure(hero); sound(game, 'heal'); }
  if (kind === 'royal') {
    (hero.favours ??= []).push('kookoo');
    refresh(hero);
    Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp });
    tell(game, `Your health is ${FAVOURS.kookoo.hp} higher${hero.maxMp ? `, and your mana ${FAVOURS.kookoo.mp}` : ''}, for good.`, 'good');
    sound(game, 'level');
  }
  if (kind === 'thanks') {
    hero.thanks = (hero.thanks ?? 0) + 1;
    refresh(hero);
    hero.hp = Math.min(hero.maxHp, hero.hp + THANKS);
    tell(game, `Your health is ${THANKS} higher, for good.`, 'good');
    sound(game, 'level');
  }
  if (kind === 'drake') {
    hero.drakes = (hero.drakes ?? 0) + 1;
    refresh(hero);
    hero.hp = hero.maxHp;
    tell(game, `Your health is ${DRAKE.health} higher, for good.`, 'good');
    sound(game, 'level');
  }
}
export function quaff(game, base) {
  if (POTIONS[base]) { drink(game, base); return; }
  const item = game.hero.bag.find((i) => i.base === base);
  if (item) useItem(game, item);
  else tell(game, `You have no ${info(make(base)).name.toLowerCase()} left.`, 'dim');
}

// Takes up the other weapon set. It costs no time: the next blow comes when it would have.
export function swapWeapons(game) {
  const { hero } = game;
  if (game.over) return;
  if (game.me.stun > 0) { tell(game, STUNNED, 'dim'); return; }
  if (!hero.spare.weapon && !hero.spare.shield && hero.cls !== 'martial') {
    game.events.push({ type: 'toast', text: `Weapon set ${3 - hero.set} is empty. Fill it from your bag.` });
    return;
  }
  swapSets(hero);
  sound(game, 'pick');
  tell(game, `Weapon set ${hero.set}: ${hero.gear.weapon ? itemName(hero.gear.weapon) : 'bare hands'}.`);
}

function drink(game, id) {
  const { hero } = game;
  const potion = POTIONS[id];
  if (game.over || hero.cooldowns[id] > 0) return;
  if (game.me.stun > 0) { tell(game, STUNNED, 'dim'); return; }
  const hurt = hero.hp < hero.maxHp || wounded(game);
  if (id === 'balm' ? !hurt : !hurt && hero.mp >= hero.maxMp && hero.st >= hero.maxSt) { tell(game, 'You don’t need it now.', 'dim'); return; }
  hero.cooldowns[id] = potion.cooldown;
  if (id === 'balm') {
    hero.status.balm = potion.time;
    sound(game, 'heal');
  } else {
    Object.assign(hero, { mp: hero.maxMp, st: hero.maxSt });
    heal(game, hero.maxHp);
  }
}

// A recall ring takes 5 seconds on the clock at the normal pace, which main.js runs at
// 0.8 of these. Reed's: any attack or damage breaks it off. The ring is only used up
// when it works. It holds the hero still: a step, a blow or a spell ends it too.
export const RECALL = 4;
function startRecall(game, item) {
  const { me, hero } = game;
  if (game.casting) return; // a hasty second tap
  if (isTown(me.to.x, me.to.y) && !game.mark) {
    takeFromBag(hero, item);
    tell(game, 'The ring has nowhere to lead back to, and crumbles.', 'dim');
    return;
  }
  if (hero.status.net) { tell(game, 'The net holds you.', 'dim'); return; }
  game.path = [];
  game.order = null;
  game.casting = { left: RECALL, total: RECALL };
  game.events.push({ type: 'cast' });
  sound(game, 'holy');
  tell(game, 'The ring glows. Stand still.');
}
function cast(game, dt, { dx, dy }) {
  const { casting, me, hero } = game;
  if (!casting) return;
  if (me.stun > 0 || me.shoved || hero.status.net) { breakCast(game); return; }
  if (dx || dy || game.path.length || game.order) { breakCast(game, 'You moved.'); return; }
  if ((casting.left -= dt) > 1e-6) return;
  game.casting = null;
  if (casting.pets) { comeBack(game); return; }
  const item = hero.bag.find((i) => i.base === 'recall');
  if (item && takeFromBag(hero, item)) recall(game);
}

function recall(game) {
  const { x, y } = game.me.to;
  if (isTown(x, y)) {
    travel(game, game.mark);
    game.mark = null;
  } else {
    game.mark = { x, y };
    travel(game, b2(homeOf(landAt(x, y))));
  }
  sound(game, 'portal');
}

// Whoever stands where the hero is about to arrive steps aside.
export function makeRoom(game, to) {
  for (const m of crowd(game, to.x, to.y)) {
    const free = passable(game, m);
    const spot = DIRS.map(([dx, dy]) => ({ x: to.x + dx, y: to.y + dy, dx, dy })).find((c) => game.world.canStep(to.x, to.y, c.dx, c.dy) && free(c.x, c.y));
    place(m, spot ?? m.home);
  }
}

export function travel(game, to) {
  const before = landAt(game.me.to.x, game.me.to.y);
  delete game.hero.status.net;
  game.casting = null;
  game.near = null;
  makeRoom(game, to);
  place(game.me, to);
  gather(game);
  game.path = [];
  game.order = null;
  game.target = null;
  game.shots = [];
  game.volleys = [];
  game.drawing = null;
  game.pools = [];
  game.perils = [];
  game.zones = [];
  game.rains = [];
  game.me.shoved = null;
  for (const m of game.monsters) if (m.state === 'hunt') { m.state = 'home'; drop(m); }
  // One stair ends in a closet with a secret door. From inside, it is plain to see.
  for (const [dx, dy] of DIRS.slice(0, 4)) {
    const t = game.world.at(to.x + dx, to.y + dy);
    if (t.secret && t.solid) openSecret(game, to.x + dx, to.y + dy);
  }
  look(game);
  const land = landAt(to.x, to.y);
  if (game.hard[land]) temperTo(game, land);
  game.events.push({ type: 'travel', level: levelAt(to.x, to.y), land: land === before ? null : land });
}

export function rise(game) {
  const { hero } = game;
  const gold = Math.floor(hero.gold * 0.1);
  const xp = Math.min(hero.xp, Math.round(xpFor(hero.level) * 0.08));
  hero.gold -= gold;
  hero.xp -= xp;
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt, status: {} });
  game.over = null;
  game.me.stun = 0;
  game.calm = 10;
  const land = landAt(game.me.to.x, game.me.to.y);
  travel(game, b2(land === 'kesmai' ? TEMPLE : homeOf(land)));
  tell(game, `${land === 'kesmai' ? 'The priest called you' : 'You were carried'} back. It cost ${gold} gold and ${shortXp(xp)} experience.`);
}

// ---- bounties ----

export const landOf = (game) => landAt(game.me.to.x, game.me.to.y);
// How a land's bounties stand. They are all taken at once, and known by their
// quarry: `counts` has how many have fallen, `paid` those that are over.
// `primary` is the one the hero chose to follow, and `prize` whether the reward
// for doing them all has been given. Whoever is `spared` had finished the list before
// its `late` ones came, and gets that reward without them.
export const noQuests = () => ({ taken: false, counts: {}, paid: [], primary: null, prize: false });
export const tally = (game, land, q) => game.quests[land].counts[q.kind] ?? 0;
export const isPaid = (game, land, q) => game.quests[land].paid.includes(q.kind);
// Those that are taken and not paid yet, and of those the ones that are done.
export const openQuests = (game, land = landOf(game)) => (game.quests[land].taken ? BOUNTIES[land].list.filter((q) => !isPaid(game, land, q)) : []);
export const readyQuests = (game, land = landOf(game)) => openQuests(game, land).filter((q) => tally(game, land, q) >= q.count);
// The one to follow: the hero's own choice until it is done, or else the first
// that is not. Null when there is nothing left to do but talk to the giver.
export function currentQuest(game, land = landOf(game)) {
  const left = openQuests(game, land).filter((q) => tally(game, land, q) < q.count);
  return left.find((q) => q.kind === game.quests[land].primary) ?? left[0] ?? null;
}
export function choosePrimary(game, q, land = landOf(game)) {
  if (openQuests(game, land).includes(q)) game.quests[land].primary = q.kind;
}
export function takeQuests(game, land = landOf(game)) {
  const at = game.quests[land];
  at.taken = true;
  // A boss who is already dead counts.
  for (const q of openQuests(game, land)) if ((q.count === 1 || trialOf(q.kind)) && game.slain.has(q.kind)) at.counts[q.kind] = q.count;
}
function countKill(game, kind, m) {
  if (MONSTERS[kind]?.boss) {
    const land = Object.keys(lordsOf).find((l) => lordsOf[l].includes(kind)), before = land && beaten(game, land);
    game.slain.add(kind);
    if (kind === lordOf(land) && !before) game.events.push({ type: 'toast', text: `${landTitle(land)} is beaten, and Hard mode is open there. You’ll find it under Bounties and at every ring.${nextLand(land) ? ` Next is ${landTitle(nextLand(land))}${nextLand(land) === 'trial' ? `, from level ${floorOf.trial}` : ', which any ring will take you to'}, and its jeweler will deal with you.${nextLand(land) === 'trial' ? ' The way is any ring, or the one that has just opened at the bottom of the well.' : ''}` : ''}` });
    if (m?.hard && !game.hardSlain.has(kind)) {
      game.hardSlain.add(kind);
      const lords = lordsOf[land], n = lords.filter((k) => game.hardSlain.has(k)).length;
      game.events.push({ type: 'toast', text: n === lords.length ? `Every lord of ${landTitle(land)} has fallen on Hard.` : `${n} of ${lords.length} lords of ${landTitle(land)} beaten on Hard.` });
    }
  }
  for (const land of Object.keys(BOUNTIES)) {
    for (const q of openQuests(game, land)) {
      const n = tally(game, land, q);
      if (!(kind === q.kind || (MONSTERS[kind] && countsAs(kind, q.kind))) || n >= q.count) continue;
      game.quests[land].counts[q.kind] = n + 1;
      if (n + 1 < q.count) continue;
      game.events.push({ type: 'toast', text: `${q.title}: done. Return to ${BOUNTIES[land].call} when you like.` });
      sound(game, 'quest');
    }
  }
}
// Someone held prisoner is free, and finds their own way home. It counts even
// before anyone has asked for it. Some cells need a key. Returns why not, or null.
export function free(game, npc) {
  if (game.slain.has(npc.id)) return null;
  if (npc.key) {
    const key = game.hero.bag.find((i) => i.base === npc.key);
    if (!key) return npc.locked;
    takeFromBag(game.hero, key);
  }
  game.slain.add(npc.id);
  countKill(game, npc.id);
  sendHome(game);
  return null;
}
// Prisoners who are free are no longer where they were held.
export function sendHome(game) {
  game.folk = game.folk.filter((f) => !(f.npc?.role === 'captive' && game.slain.has(f.npc.id)));
}
const give = (game, item) => { if (!addToBag(game.hero, item)) game.loot.push({ ...game.me.to, item, age: 0 }); };
// Pays for every bounty of this land that is done. Returns which those were.
export function finishQuests(game) {
  const done = readyQuests(game), at = game.quest;
  for (const q of done) {
    at.paid.push(q.kind);
    delete at.counts[q.kind];
    if (at.primary === q.kind) at.primary = null;
    game.hero.gold += q.gold;
    note(game, 'gold', q.gold);
    reward(game, q.xp);
    if (q.item) give(game, structuredClone(q.item));
  }
  if (done.length) sound(game, 'coins');
  return done;
}
// The reward for a land's whole list, once.
export const prizeReady = (game, land = landOf(game)) => !game.quests[land].prize && BOUNTIES[land].list.every((q) => isPaid(game, land, q) || (q.late && game.quests[land].spared));
export function takePrize(game) {
  if (!prizeReady(game)) return null;
  const { prize } = BOUNTIES[landOf(game)];
  game.quest.prize = true;
  game.hero.gold += prize;
  note(game, 'gold', prize);
  give(game, make('thankspotion'));
  sound(game, 'level');
  return prize;
}

// ---- hard mode ----

// Brings the creatures of a land that is on Hard to where the hero is now, and
// those of any other back to what they were.
function temperTo(game, land) {
  for (const m of game.monsters) {
    if (landAt(m.home.x, m.home.y) !== land) continue;
    const hard = game.hard[land] ? hardLevel(m.kind, land, game.hero.level) : 0;
    if (hard === (m.hard ?? 0)) continue;
    const share = m.hp / m.maxHp;
    m.hard = hard;
    m.maxHp = healthOf(m);
    m.hp = Math.max(1, Math.round(m.maxHp * share));
  }
}
const LAIRED = new Set(BOSSES.map((b) => b.kind));
// Turns Hard on or off in a land. Returns why it can't be done, or null.
export function setHard(game, land, on) {
  const { x, y } = game.me.to;
  if (!beaten(game, land)) return `${called(MONSTERS[lordOf(land)]).replace(/^t/, 'T')} has to fall first.`;
  if (!!game.hard[land] === on) return null;
  if (landAt(x, y) === land && !isSafe(x, y)) return 'Not out here. Go back to town first.';
  if (on) game.hard[land] = true; else delete game.hard[land];
  const here = (m) => landAt(m.home.x, m.home.y) === land;
  game.monsters = game.monsters.filter((m) => !(here(m) && (m.master || LAIRED.has(m.kind))));
  game.near = null;
  temperTo(game, land);
  // A lord killed on one side is still up on the other, but stays dead on its
  // own: going back and forth brings nobody back sooner.
  const dead = game.graves.filter((g) => LAIRED.has(g.kind) && !!g.hard === on && g.at > game.time && here(g));
  for (const b of BOSSES) {
    if (landAt(...b.at) !== land) continue;
    const i = dead.findIndex((g) => g.kind === b.kind);
    if (i >= 0) dead.splice(i, 1);
    else if (!game.occupied(...b.at)) spawn(game, b.kind, b2(b.at));
  }
  return null;
}

// ---- time passes ----

// input: { dx, dy, run }. A held direction overrides a clicked route.
export function update(game, dt, input) {
  game.time += dt;
  if (game.over) return;
  cast(game, dt, input);
  game.near = game.monsters.filter((m) => distance(m.to, game.me.to) <= NEAR + 10);
  clocks(game, dt);
  moveHero(game, dt, input);
  burn(game, dt);
  heroFights(game);
  if (game.stale) { game.stale = false; look(game); }
  hunt(game, dt, (m) => passable(game, m));
  allies(game, dt);
  weather(game, dt);
  trials(game);
  const active = game.monsters.filter((m) => alive(m) && distance(m.to, game.me.to) <= ACTIVE);
  bands(active, dt);
  for (const m of active) if (alive(m)) monsterTurn(game, m, dt);
  trap(game, dt);
  for (const f of game.folk) if (f.home) stroll(game, f, dt);
  shots(game, dt);
  zones(game, dt);
  perils(game, dt);
  rains(game, dt);
  doors(game, dt, active);
  graves(game);
  if (!game.monsters.every(alive)) game.monsters = game.monsters.filter(alive);
}

// How many beats, one `every` so many seconds, fall in the next `dt` of an effect with `left` to go.
function beats(left, dt, every) {
  const due = (t) => Math.ceil(Math.max(0, t) / every);
  return due(left) - due(left - dt);
}

function clocks(game, dt) {
  const { hero } = game;
  const tick = (o, k) => { o[k] = Math.max(0, o[k] - dt); };
  tick(game, 'swing');
  tick(game.me, 'stun');
  if (game.decoy) {
    game.decoy.flash = Math.max(0, (game.decoy.flash ?? 0) - dt);
    if ((game.decoy.left -= dt) <= 0) {
      game.events.push({ type: 'burst', ...position(game.decoy), radius: 0.9, look: 'curse' });
      game.decoy = null;
    }
  }
  for (const k of Object.keys(hero.cooldowns)) tick(hero.cooldowns, k);
  const poisoned = hero.status.poison > 0;
  if (hero.status.balm) {
    const { every, share } = POTIONS.balm;
    for (let n = beats(hero.status.balm, dt, every); n > 0; n--) heal(game, hero.maxHp * share);
  }
  if (hero.status.regen) for (let n = beats(hero.status.regen, dt, 1); n > 0; n--) mendAll(game);
  const spell = hero.status.refresh && classOf(hero).abilities.find((a) => a.kind === 'refresh');
  if (spell) {
    for (let n = beats(hero.status.refresh, dt, spell.every); n > 0; n--) {
      if (hero.hp < hero.maxHp) heal(game, hero.maxHp * spell.health);
      hero.mp = Math.min(hero.maxMp, hero.mp + hero.maxMp * spell.mana);
    }
  }
  for (const k of Object.keys(hero.status)) {
    hero.status[k] -= dt;
    if (hero.status[k] <= 0) {
      delete hero.status[k];
      if (k === 'light') look(game);
      if (k === 'cry' || BLESSINGS[k]) refresh(hero);
      if (k === 'brace') slam(game, (m) => passable(game, m));
    }
  }
  game.calm += dt;
  const resting = game.calm > 5;
  hero.hp = Math.min(hero.maxHp, hero.hp + dt * ((poisoned ? 0 : hero.maxHp * (hero.status.hidden ? SHADOWS : resting ? 0.035 : 0)) + hero.regen));
  if (hero.regen) mendPets(game, dt * hero.regen / hero.maxHp, true);
  outlast(game, dt);
  // ESTIMATE: the original's spells were this cheap, but how fast mana returned is not on record.
  hero.mp = Math.min(hero.maxMp, hero.mp + dt * (0.8 + hero.maxMp * (resting ? 0.04 : 0.012)));
  if (poisoned) {
    game.poisonTick = (game.poisonTick ?? 0) + dt;
    if (game.poisonTick >= 1) { game.poisonTick = 0; hurtHero(game, hero.poison, 'poison'); }
  }
  const t = game.world.at(game.me.to.x, game.me.to.y);
  if (t.fire) {
    game.burn = (game.burn ?? 0) + dt;
    if (game.burn > 0.5) { game.burn = 0; hurtHero(game, 3 + hero.maxHp * 0.04, 'fire', 'fire'); }
  }
  if (t.water) {
    hero.st -= 4.5 * dt * thrift(hero);
    if (hero.st <= 0) {
      hero.st = 0;
      game.drown = (game.drown ?? 0) + dt;
      if (game.drown > 1) { game.drown = 0; hurtHero(game, hero.maxHp * 0.1, 'the water'); }
    }
  } else if (!game.running) {
    hero.st = Math.min(hero.maxSt, hero.st + dt * (resting ? 14 : 8));
  }
}

function moveHero(game, dt, input) {
  const { world, me, hero } = game;
  if (me.shoved) {
    advance(me, dt, SHOVE.speed, () => me.shoved?.shift(), (cell) => arrive(game, cell));
    if (!isMoving(me) && !me.shoved?.length) me.shoved = null;
    return;
  }
  if (me.stun > 0) return;
  const { dx, dy } = input;
  if (dx || dy) { game.path = []; game.order = null; }
  if (hero.status.net) { game.running = false; return; }

  // Turning straight back takes effect at once, not at the end of the step.
  if (isMoving(me) && (dx || dy) && dx === me.from.x - me.to.x && dy === me.from.y - me.to.y
      && !game.occupied(me.from.x, me.from.y)) {
    [me.from, me.to, me.t] = [me.to, me.from, 1 - me.t];
  }
  const inWater = world.at(me.to.x, me.to.y).water;
  game.running = !!input.run && isMoving(me) && hero.st > 0 && !inWater;
  if (game.running && !hero.status.hidden) hero.st = Math.max(0, hero.st - 9 * dt * thrift(hero));
  const speed = WALK * (game.running ? RUN : 1) * (inWater ? SWIM : legs(hero) < 1 ? legs(hero) : world.at(me.to.x, me.to.y).mire && !hero.feather ? MIRE : 1) * (hero.status.speed ? 1.5 : 1) * (1 + (hero.fleet + hero.stride) / 100) * (game.drawing ? DRAWING : 1);

  advance(me, dt, speed, () => (dx || dy ? steer(game, dx, dy, dt) : follow(game)), (cell) => arrive(game, cell));
}

// Nobody walks into lava, but the hero can be pushed. ESTIMATE: how much it burns.
export const LAVA = { every: 0.5, share: 0.12 };
function burn(game, dt) {
  const { me, hero } = game;
  if (me.shoved || !game.world.at(me.to.x, me.to.y).lava) { me.burn = 0; return; }
  me.burn = (me.burn ?? 0) - dt;
  if (me.burn > 0) return;
  me.burn = LAVA.every;
  if (!(me.scorched > game.time)) { me.scorched = game.time + 3; tell(game, 'You’re in the lava. Get out!', 'bad'); }
  game.events.push({ type: 'burst', ...position(me), radius: 0.8, look: 'fire' });
  hurtHero(game, hero.maxHp * LAVA.share, 'the lava', 'fire');
}

// Holding a diagonal against a wall slides along it. Walking into a foe fights it.
function steer(game, dx, dy, dt) {
  const { world, me: { to: { x, y } } } = game;
  for (const [sx, sy] of [[dx, dy], [dx, 0], [0, dy]]) {
    if (!(sx || sy) || !world.canStep(x, y, sx, sy)) continue;
    if (facing(game, x + sx, y + sy)) continue;
    game.pushing = 0;
    return { x: x + sx, y: y + sy };
  }
  const t = world.at(x + dx, y + dy);
  if (t.secret && t.solid) {
    game.pushing += dt;
    if (game.pushing > 0.3) { game.pushing = 0; openSecret(game, x + dx, y + dy); }
  }
  return null;
}

// Whoever stands in the way becomes the target, unless one of them is already.
function facing(game, x, y) {
  const m = game.occupied(x, y);
  if (m && !kindOf(m).rock && !(alive(game.target) && game.target.to.x === x && game.target.to.y === y)) game.target = m;
  return m;
}

function follow(game) {
  const { world, me, order } = game;
  if (order?.type === 'attack') {
    const m = game.target;
    if (!alive(m)) { game.order = null; return null; }
    // With creatures to do it, a summoner only comes near enough to see to them.
    const reachOf = order.then?.range ?? (game.allies.length ? Math.max(STAY_BACK, game.hero.weapon.range) : game.hero.weapon.range);
    if (inReach(game, m, reachOf) || (order.leap && leapNow(game, m))) return null;
    // Across a cliff or a river there may be no way at all, and finding that out takes a search
    // of everything on this side. Not at every moment, then, while nobody has moved.
    const spot = `${me.to.x},${me.to.y},${m.to.x},${m.to.y}`;
    if (game.noWay?.spot === spot && game.time < game.noWay.until) return null;
    const [step] = route(game, m.to);
    game.noWay = step ? null : { spot, until: game.time + 0.3 };
    return step && !game.occupied(step.x, step.y) ? step : null;
  }
  const step = game.path[0];
  if (step) {
    if (!game.occupied(step.x, step.y)) return game.path.shift();
    const goal = game.path.at(-1);
    facing(game, step.x, step.y);
    if (distance(me.to, goal) > 1) {
      const again = route(game, goal);
      if (again[0] && !game.occupied(again[0].x, again[0].y)) { game.path = again; return game.path.shift(); }
    }
    return null;
  }
  if (order?.type === 'talk') {
    game.order = null;
    if (order.folk.npc && (distance(me.to, b2(order.folk.npc.front)) <= 1 || beside(game, order.folk))) game.events.push({ type: 'talk', npc: order.folk.npc });
  } else if (order?.type === 'search') {
    game.order = null;
    if (distance(me.to, order.at) <= 1 && world.at(order.at.x, order.at.y).solid) openSecret(game, order.at.x, order.at.y);
  }
  return null;
}

function inReach(game, m, range) {
  const { world, me } = game;
  const d = distance(me.to, m.to);
  if (d > range) return false;
  if (d > 1) return world.sees(me.to.x, me.to.y, m.to.x, m.to.y, game.doors);
  return world.canStep(me.to.x, me.to.y, m.to.x - me.to.x, m.to.y - me.to.y);
}

// The stair, rope or pit under the hero's feet. Walking over one does nothing:
// it is taken with `climb`.
export const stairHere = ({ world, me }) => world.stairs.get(world.key(me.to.x, me.to.y));
// A stair of the Final Test is shut until this hero has beaten the room it leads out of, and
// on Hard until they have beaten it there. Reed's.
export const shutStair = (game, { x, y }) => { const lock = LOCKS.find((l) => l.x === x && l.y === y); return !!lock && !(game.hard.trial ? game.hardSlain : game.slain).has(lock.needs); };
export function climb(game) {
  const stair = stairHere(game);
  // The other end is a stair too. A hasty second tap must not lead straight back.
  if (!stair || game.over || game.me.stun > 0 || game.hero.status.net || game.time < game.landed + 0.5) return;
  if (shutStair(game, game.me.to)) { game.events.push({ type: 'toast', text: 'It’s shut. Everyone in this room has to fall first.' }); return; }
  sound(game, 'stairs');
  travel(game, stair);
  game.landed = game.time;
}

// 50 damage for each floor, whatever the hero's level. ESTIMATE: the stun.
export const FALL = { damage: 50, stun: 3 };
function fall(game, { to, floors }) {
  const { hero, me } = game;
  travel(game, b2(to));
  if (hero.feather) {
    tell(game, 'You drift down, light as a feather.', 'good');
    sound(game, 'miss');
    return;
  }
  me.stun = FALL.stun;
  tell(game, `You fall ${floors === 1 ? 'a whole floor' : `${floors} floors`} and lie there stunned.`, 'bad');
  sound(game, 'boom');
  hurtHero(game, FALL.damage * floors, 'a long fall');
}

// The ring at the bottom of the well is dead until the Hollow Sun is.
export const shutRing = (game, p) => !!p.after && !beaten(game, p.after);
function arrive(game, { x, y }) {
  const { world, hero, rng } = game;
  const drop = world.falls.get(world.key(x, y));
  if (drop) { fall(game, drop); return true; }
  look(game);
  if (world.at(x, y).mire && !hero.feather && !(game.sunk > game.time)) { game.sunk = game.time + 60; tell(game, 'Quicksand. It pulls at your legs.', 'bad'); }
  mine(game, x, y);
  collect(game, { x, y });
  const { senses } = classOf(hero), far = senses ? SENSES : 1;
  for (let sy = y - far; sy <= y + far; sy++) for (let sx = x - far; sx <= x + far; sx++) {
    const t = world.at(sx, sy);
    if (!t.secret || !t.solid) continue;
    if (senses ? game.visible.has(world.key(sx, sy)) : rng() < 0.1 + hero.now.int * 0.01) openSecret(game, sx, sy);
  }
  const portal = PORTALS.find((p) => p.at[0] === x && p.at[1] === y);
  if (portal && !game.path.length && !shutRing(game, portal)) game.events.push({ type: 'portal', portal });
}

// The Overlord's concussion mines, the original's. Each is a mark on the floor,
// goes off a moment after it is stepped on, and is ready again later. ESTIMATE: the numbers.
export const MINE = { delay: 0.8, share: 0.25, again: 45 };
export const armed = (game, key) => !(game.mines.get(key) > game.time);
const MINED = new Set(MINES.map(([x, y]) => `${x},${y}`));
function mine(game, x, y) {
  const { world, hero } = game, key = world.key(x, y);
  if (!MINED.has(`${x},${y}`) || !armed(game, key)) return;
  game.mines.set(key, game.time + MINE.again);
  const cells = [[0, 0], ...DIRS].map(([dx, dy]) => ({ x: x + dx, y: y + dy })).filter((c) => world.open(c.x, c.y));
  game.zones.push({ cells, left: MINE.delay, total: MINE.delay, damage: hero.maxHp * MINE.share, look: 'force', by: 'a concussion mine' });
  sound(game, 'force');
}

function collect(game, at) {
  const { hero } = game;
  game.loot = game.loot.filter((l) => {
    if (distance(l, at) > (l.gold ? 1 : 0)) return true;
    if (l.gold) {
      hero.gold += l.gold;
      note(game, 'gold', l.gold);
      tell(game, `You pick up ${l.gold} gold.`);
      sound(game, 'coins');
      return false;
    }
    if (!addToBag(hero, l.item)) {
      tell(game, `Your bag is too full for the ${itemName(l.item)}.`, 'bad');
      return true;
    }
    game.events.push({ type: 'found', item: l.item });
    sound(game, 'pick');
    return false;
  });
}

function openSecret(game, x, y) {
  game.world.found.add(game.world.key(x, y));
  tell(game, 'You find a secret door.', 'good');
  sound(game, 'secret');
  look(game);
}
// How far the hero sees. In the deepest `gloom` even a light does little.
export function sightOf(hero, { dark, gloom }) {
  const lit = hero.status.light || hero.night;
  return gloom ? (lit ? 7 : 5) : dark ? (lit ? 11 : 7) : 13;
}
// What the hero can see from here, and the map they have built up.
export function look(game) {
  const { world, me: { to }, hero } = game;
  game.visible = world.view(to.x, to.y, sightOf(hero, LEVELS[levelAt(to.x, to.y)]), game.doors);
  // A ring that is not on the list from the start joins it when it is first seen.
  for (const p of PORTALS) {
    const k = world.key(...p.at);
    if (p.hidden && !p.after && !game.explored[k] && game.visible.has(k)) game.events.push({ type: 'ring', name: p.name });
  }
  for (const k of game.visible) game.explored[k] = 1;
}

// The hero's jumpkick, if it could go off at `m` this moment.
function leapNow(game, m) {
  const { hero, me } = game, a = leapOf(hero);
  return a && !(hero.cooldowns[a.id] > 0) && hero[purse(hero)] >= costOf(hero, a) && !hero.status.net && distance(me.to, m.to) >= 2
    && isVisible(game, m) && inReach(game, m, leapReach(hero, a)) && landing(game, m) ? a : null;
}

function heroFights(game) {
  const { hero, order } = game;
  if (game.me.stun > 0 || game.casting || game.drawing) return;
  let m = game.target;
  if (m && (!alive(m) || distance(m.to, game.me.to) > 14)) m = game.target = null;
  // Fear takes the weapon out of their hands, but not the words out of their mouth.
  const afraid = hero.status.fear > 0;
  if (order?.then && alive(m) && !(afraid && PHYSICAL.has(order.then.kind))) {
    const { then } = order;
    if (inReach(game, m, then.kind === 'strike' || then.kind === 'chain' ? hero.weapon.range : then.range ?? hero.weapon.range)) {
      delete order.then;
      use(game, then);
      return;
    }
  }
  if (afraid) return;
  if (order?.leap && m && isVisible(game, m)) {
    const jump = leapNow(game, m);
    if (jump || distance(m.to, game.me.to) < 2) order.leap = false; // or walked up to them first
    if (jump) { useAbility(game, jump, m); return; }
  }
  if (game.swing > 0) return;
  // Anyone who attacks up close gets an answer, unless the hero is hiding.
  // So does whoever stands between the hero and a target further back.
  const out = m && !inReach(game, m, hero.weapon.range);
  if ((!m || out) && !hero.status.hidden) m = game.monsters.find((n) => alive(n) && n.state === 'hunt' && !fooled(game, n) && !lastOne(game, n) && inReach(game, n, 1)) ?? m;
  if (!m || (hero.status.hidden && order?.type !== 'attack')) return;
  if (m.mirror > 0 && order?.type !== 'attack') return; // only whoever insists breaks a knuckle on the glass
  // Out of reach of the main hand, but not of what the other one throws.
  const thrown = hero.thrown && !inReach(game, m, hero.weapon.range);
  const w = thrown ? hero.thrown : hero.weapon;
  if (w.range > 1 && order?.type !== 'attack' && m.state !== 'hunt') return;
  if (!isVisible(game, m) || !inReach(game, m, w.range)) return;
  if (!out) game.target = m;
  game.swing = w.interval / (hero.status.speed ? 1.35 : 1) / (1 + ((hero.haste ?? 0) + (game.gust > game.time ? GUST.haste : 0)) / 100);
  if (thrown || w.bounces || w.stuns) heroThrow(game, m, w);
  else heroStrike(game, m);
}

// ---- creatures ----

function monsterTurn(game, m, dt) {
  const { world, me, hero, rng } = game;
  const kind = kindOf(m);
  if (kind.still) { stand(game, m, dt); return; }
  if (isStone(m)) { Object.assign(m, { poison: null, slowed: 0, stun: 0 }); return; }
  m.swing = Math.max(0, m.swing - dt);
  m.special = Math.max(0, m.special - dt);
  m.rush = Math.max(0, (m.rush ?? 0) - dt);
  m.ram = Math.max(0, (m.ram ?? 0) - dt);
  m.shove = Math.max(0, (m.shove ?? 0) - dt);
  m.net = Math.max(0, (m.net ?? rng() * 3) - dt); // so that a pack doesn't throw as one
  m.slowed = Math.max(0, (m.slowed ?? 0) - dt);
  m.flash = Math.max(0, (m.flash ?? 0) - dt);
  m.lunge = Math.max(0, (m.lunge ?? 0) - dt);
  if (m.poison) {
    m.poison.left -= dt;
    m.poison.tick = (m.poison.tick ?? 0) + dt;
    if (m.poison.tick >= 1 - 1e-9) { m.poison.tick -= 1; hurt(game, m, m.poison.dps, 'poison'); }
    if (m.poison?.left <= 0) m.poison = null;
    if (!alive(m)) return;
  }
  smoulders(game, m, dt);
  if (!alive(m)) return;
  if (kind.calls) court(game, m, dt);
  if (kind.boss) ways(game, m, dt);
  if (m.pushed) {
    advance(m, dt, SHOVE.speed, () => null);
    if (isMoving(m)) return;
    m.pushed = false;
  }
  if (m.stun > 0) { m.stun -= dt; m.dash = 0; if (m.plan?.name === 'mend') drop(m); return; }
  if (m.plan && carryOut(game, m, dt)) return;

  const d = distance(m.to, me.to);
  const seesHero = d <= 12 && (!hero.status.hidden || kind.sniffs) && !isSafe(me.to.x, me.to.y)
    && world.sees(m.to.x, m.to.y, me.to.x, me.to.y, game.doors);

  if (m.state !== 'hunt' && seesHero && d <= kind.sight) {
    if (m.state === 'idle' || d <= 3) wake(game, m);
  }
  if (m.state === 'hunt') {
    m.lost = seesHero ? 0 : m.lost + dt;
    if (seesHero) m.seen = null;
    if (m.lost > 6 || isSafe(me.to.x, me.to.y) || (kind.boss && (distance(m.to, m.home) > tether(kind).follows + 1 || distance(me.to, m.home) > FAR))) {
      m.state = 'home';
      m.way = null;
      m.seen = null;
    }
  }

  const can = passable(game, m);
  let speed = kind.speed * (m.rush > 0 ? 2.6 : 1) * (m.slowed > 0 && !kind.firm ? (kind.boss ? VENOM.slowBoss : VENOM.slow) : 1);
  if (m.state !== 'hunt') m.dash = 0;
  // The hero, if the next cell is theirs to be struck in.
  const touching = () => distance(m.to, me.to) === 1 && world.canStep(m.to.x, m.to.y, me.to.x - m.to.x, me.to.y - m.to.y);
  const stepsLeft = () => fieldFor(game, m).get(world.key(m.to.x, m.to.y)) ?? Infinity;
  const chase = () => {
    const steps = fieldFor(game, m), here = stepsLeft();
    const ways = DIRS.filter(([dx, dy]) => world.canStep(m.to.x, m.to.y, dx, dy) && can(m.to.x + dx, m.to.y + dy))
      .map(([dx, dy]) => ({ x: m.to.x + dx, y: m.to.y + dy }))
      .map((c) => ({ ...c, n: steps.get(world.key(c.x, c.y)) ?? Infinity }))
      .filter((c) => c.n <= here && c.n > 0 && c.n < Infinity);
    ways.sort((a, b) => a.n - b.n || distance(a, me.to) - distance(b, me.to));
    return ways[0] ? { ...ways[0], closer: ways[0].n < here } : null;
  };
  m.lured = m.state === 'hunt' && fooled(game, m);
  if (m.lured) { chaseOther(game, m, dt, speed, can, game.decoy, () => strikeDecoy(game, m)); return; }
  m.prey = m.state === 'hunt' ? preyOf(game, m, dt, seesHero) : null;
  if (m.state === 'hunt' && hero.status.hidden && !kind.sniffs) {
    m.dash = 0;
    search(game, m, dt, speed, can);
    return;
  }
  if (m.prey) {
    // Their great moves are still for the hero.
    m.dash = 0;
    if (seesHero && ready(game, m, d)) { begin(game, m); return; }
    if (seesHero && maySpecial(game, m, d) && special(game, m)) return;
    chaseOther(game, m, dt, speed, can, m.prey, () => strikeAlly(game, m, m.prey));
    return;
  }
  if (m.state === 'hunt') {
    // Whoever pushed the hero into lava leaves the way out open.
    const wading = kind.shoves && world.at(me.to.x, me.to.y).lava;
    if (kind.rams && seesHero && !wading && !m.dash && m.ram <= 0 && !isMoving(m) && !touching() && stepsLeft() <= RAM.squares + 1 && chase()?.closer) {
      m.dash = RAM.squares + 1; // the last is not a step, but the blow at the end
      m.ram = RAM.every;
      sound(game, 'roar');
    }
    if (m.dash > 0) {
      advance(m, dt, RAM.speed, () => {
        m.dash--;
        if (touching()) { m.dash = 0; ram(game, m); return null; }
        const step = m.dash > 0 ? chase() : null;
        if (!step?.closer) m.dash = 0;
        return m.dash ? step : null;
      });
      return;
    }
    if (kind.nets && seesHero && d <= NET.range && m.net <= 0) {
      m.net = NET.every[0] + rng() * (NET.every[1] - NET.every[0]);
      throwNet(game, m);
    }
    if (seesHero && ready(game, m, d)) { begin(game, m); return; }
    if (seesHero && maySpecial(game, m, d) && special(game, m)) return;
    // One who can both throw and charge comes closer once the charge is ready.
    const stalks = kind.rams && kind.ranged && !wading && m.ram <= 0 && !!chase()?.closer;
    if (kind.archer && m.band && seesHero && skirmish(game, m, dt, speed, can, d)) return;
    const far = kind.ranged && d > 1 && d <= kind.ranged && !stalks;
    const beside = touching();
    if (seesHero && (far || beside) && !isMoving(m)) {
      if (m.swing <= 0) {
        m.swing = kind.interval * (far ? 1.25 : 1) * (0.9 + rng() * 0.2);
        monsterStrike(game, m, { power: m.rush > 0 ? 1.6 : 1 });
        m.rush = 0;
      }
      return;
    }
    if (wading) return;
    if (kind.charges && seesHero && d >= 3 && d <= 7 && m.special <= 0) { m.rush = 1.2; m.special = 7; sound(game, 'roar'); }
    advance(m, dt, speed, () => {
      if (touching()) return null;
      const step = chase();
      // A step that is no closer still spreads a pack out around the hero.
      return step && (step.closer || rng() < 0.3) ? step : null;
    });
    return;
  }

  if (m.state === 'home') {
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.08 * dt);
    if (distance(m.to, m.home) <= 1) { m.state = 'idle'; return; }
    m.way ??= findPath(world, m.to, m.home, (x, y) => (world.at(x, y).water && !kind.swims ? 500 : 0), 1500);
    advance(m, dt, speed, () => {
      const c = m.way?.[0];
      if (!c || !can(c.x, c.y)) { m.way = null; if (!c) m.home = { ...m.to }; return null; }
      return m.way.shift();
    });
    return;
  }

  // Idle: a few steps near home, then a rest.
  // The first of a band leads, and the others keep up.
  const { lead } = m.band ?? {};
  if (lead && lead !== m && lead.state === 'idle') {
    advance(m, dt, speed * 0.4, () => stepTo(game, m, lead.to, can));
    return;
  }
  m.wait -= dt;
  advance(m, dt, speed * 0.4, () => (m.wait > 0 ? null : wander(game, m, m.home, kind.boss ? 1 : 3, can)));
}

// The next cell on the way to `goal`, if there is one and it is free.
function stepTo(game, m, goal, can) {
  if (!distance(m.to, goal)) return null;
  const { world } = game, { swims } = kindOf(m);
  const [step] = findPath(world, m.to, goal, (x, y) => (!!world.at(x, y).water && !swims ? 500 : game.taken(x, y, m) ? 4 : 0), 400);
  return step && can(step.x, step.y) ? step : null;
}

// ---- bands ----

// Where each stands who shares a cell, by how many they are.
const PLACES = [[[0, 0]], [[-0.23, -0.05], [0.23, 0.05]], [[0, -0.22], [-0.27, 0.08], [0.27, 0.08]]];
const SNUG = 0.85; // and how large they are drawn
function bands(active, dt) {
  const mates = new Map(), cells = new Map();
  const put = (map, key, m) => (map.has(key) ? map.get(key).push(m) : map.set(key, [m]));
  for (const m of active) if (m.band) { put(mates, m.band, m); put(cells, `${m.to.x},${m.to.y}`, m); }
  for (const [band, all] of mates) {
    band.lead = all[0];
    band.count = all.length;
    // They shoot before they run for the first time.
    band.hop = all.some((m) => m.state === 'hunt') ? Math.max(0, (band.hop ?? HOP.first) - dt) : HOP.first;
  }
  // They shift over smoothly as others come and go.
  const ease = Math.min(1, dt * 8);
  for (const all of cells.values()) all.forEach((m, i) => {
    const [x, y] = PLACES[Math.min(all.length, BAND) - 1][Math.min(i, BAND - 1)];
    m.off ??= { x, y };
    m.off.x += (x - m.off.x) * ease;
    m.off.y += (y - m.off.y) * ease;
    m.snug = (m.snug ?? 1) + ((all.length > 1 ? SNUG : 1) - (m.snug ?? 1)) * ease;
  });
}

// Archers don't stand still. Every few shots the whole band runs to another
// spot in sight of the hero, further off if it can, and shoots again from
// there. They are slower than the hero and can't back off without end.
// ESTIMATE: all the numbers.
export const HOP = { first: 1.8, every: [2.6, 4.2], cells: 3, near: 3, close: 2, time: 2.2 };
function skirmish(game, m, dt, speed, can, d) {
  const { world, me, rng } = game, kind = kindOf(m), { band } = m;
  if (band.lead === m && band.hop <= 0) {
    band.hop = HOP.every[0] + rng() * (HOP.every[1] - HOP.every[0]);
    const spots = [];
    for (let y = m.to.y - HOP.cells; y <= m.to.y + HOP.cells; y++) for (let x = m.to.x - HOP.cells; x <= m.to.x + HOP.cells; x++) {
      const far = distance({ x, y }, me.to);
      if ((x === m.to.x && y === m.to.y) || far < HOP.near || far > kind.ranged || !can(x, y) || world.at(x, y).door
        || !world.sees(x, y, me.to.x, me.to.y, game.doors)) continue;
      spots.push({ x, y, worth: rng() * 3 + (d <= HOP.close ? far : 0) });
    }
    spots.sort((a, b) => b.worth - a.worth);
    // Some spots are near only as the crow flies.
    const spot = spots.slice(0, 4).find((s) => {
      const way = findPath(world, m.to, s, (x, y) => (can(x, y) ? 0 : 50), 150);
      return way.length <= HOP.cells + 1 && way.at(-1)?.x === s.x && way.at(-1).y === s.y && way.every((c) => can(c.x, c.y));
    });
    band.spot = spot ? { x: spot.x, y: spot.y, until: game.time + HOP.time } : null;
  }
  const goal = band.spot?.until > game.time ? band.spot : null;
  const step = () => (goal ? stepTo(game, m, goal, can) : null);
  if (isMoving(m)) { advance(m, dt, speed, step); return true; }
  let next = step();
  if (!next) return false; // whoever is there, or stuck, shoots
  advance(m, dt, speed, () => { const cell = next ?? step(); next = null; return cell; });
  return true;
}

function passable(game, m) {
  const { world, me } = game;
  const kind = kindOf(m);
  // A boss after the hero stops at the edge of its ground, and only goes back,
  // and heals, once the hero has gone further still. See `tether` in monsters.js.
  const tied = kind.boss && m.state === 'hunt' && m.home, room = roomOf(m);
  return (x, y) => {
    const t = world.at(x, y);
    if (room && !inRoom({ x, y }, room)) return false;
    if (tied && distance({ x, y }, m.home) > tether(kind).follows && distance({ x, y }, m.home) > distance(m.to, m.home)) return false;
    if (kind.swims === 'only' ? !t.water : t.water && !kind.swims) return false;
    return !(t.door && !kind.opens && !game.doors.has(world.key(x, y))) && !t.fire && !t.air && !isSafe(x, y)
      && !(m.state === 'idle' && world.stairs.has(world.key(x, y))) && !game.taken(x, y, m) && !(me.to.x === x && me.to.y === y) && !(game.decoy?.to.x === x && game.decoy.to.y === y);
  };
}

// Distances to the hero, worked out once per hero step for each way of moving.
function fieldFor(game, m) {
  const { world, me } = game;
  const kind = kindOf(m);
  const way = `${kind.swims ?? ''}${!!kind.opens}`;
  const at = world.key(me.to.x, me.to.y);
  if (game.fields?.at !== at || game.fields.doors !== game.doors.size) game.fields = { at, doors: game.doors.size };
  return (game.fields[way] ??= world.field(me.to.x, me.to.y, 13, (x, y) => {
    const t = world.at(x, y);
    if (kind.swims === 'only' ? !t.water : t.water && !kind.swims) return false;
    return !t.fire && !t.air && !(t.door && !kind.opens && !game.doors.has(world.key(x, y)));
  }));
}

function wander(game, m, home, roam, can) {
  const { world, rng } = game;
  const options = DIRS.map(([dx, dy]) => ({ x: m.to.x + dx, y: m.to.y + dy, dx, dy }))
    .filter((c) => world.canStep(m.to.x, m.to.y, c.dx, c.dy) && !world.at(c.x, c.y).door && distance(c, home) <= roam && can(c.x, c.y));
  if (rng() < 0.35 || !options.length) {
    m.wait = 1 + rng() * 4;
    return null;
  }
  return options[Math.floor(rng() * options.length)];
}

// Goes up to a decoy or a summoner's creature and strikes it, or shoots at it from where it stands.
function chaseOther(game, m, dt, speed, can, { to }, strike) {
  const { world } = game, kind = kindOf(m);
  Object.assign(m, { dash: 0, rush: 0, lost: 0, seen: { ...to } });
  const d = distance(m.to, to);
  const beside = d <= 1 && (!d || world.canStep(m.to.x, m.to.y, to.x - m.to.x, to.y - m.to.y));
  if ((beside || d <= kind.ranged) && !isMoving(m)) {
    if (m.swing <= 0) { m.swing = kind.interval; strike(); }
    return;
  }
  advance(m, dt, speed, () => {
    if (distance(m.to, to) <= 1) return null;
    const [step] = findPath(world, m.to, to, (x, y) => (world.at(x, y).water && !kind.swims ? 500 : game.occupied(x, y) ? 4 : 0), 400);
    return step && can(step.x, step.y) ? step : null;
  });
}

// Goes to where the hero was last seen, and pokes about there.
function search(game, m, dt, speed, can) {
  m.seen ??= { ...game.me.to };
  m.wait = Math.max(0, Math.min(m.wait, 0.6) - dt);
  advance(m, dt, speed * 0.6, () => {
    if (distance(m.to, m.seen) <= 1) return m.wait > 0 ? null : wander(game, m, m.seen, 2, can);
    const [step] = findPath(game.world, m.to, m.seen, (x, y) => (game.world.at(x, y).water && !kindOf(m).swims ? 500 : 0), 400);
    return step && can(step.x, step.y) ? step : null;
  });
}

function stroll(game, f, dt) {
  const { world } = game;
  f.wait -= dt;
  advance(f, dt, 1.6, () => (f.wait > 0 ? null : wander(game, f, f.home, f.roam,
    (x, y) => !world.at(x, y).water && !world.at(x, y).air && !game.folk.some((o) => o.to.x === x && o.to.y === y))));
}

// Whether this is the last of a court that is called anew once all are dead.
// Nobody strikes it down without having been told to.
const lastOne = (game, m) => !!m.master && !!kindOf(m.master).calls?.again && !game.monsters.some((o) => o !== m && o.master === m.master && alive(o));

// The spectres of a king. Each share of health he loses brings more of them,
// and a king who has gone back to his throne and healed begins again. One who
// only lost sight of the hero for a moment calls the last of them once more.
// Others call by the clock, for as long as they fight, or whenever none are left.
function court(game, m, dt) {
  const { calls } = kindOf(m);
  const standing = game.monsters.filter((s) => s.master === m && alive(s) && !kindOf(s).still);
  m.guarded = standing.length > 0 && calls.guarded < 1;
  if (m.state !== 'hunt') {
    m.ward = 0;
    m.called = Math.max(0, (calls.at ?? []).filter((share) => m.hp / m.maxHp <= share).length - 1);
    if (standing.length) { game.monsters = game.monsters.filter((s) => s.master !== m); game.near = null; }
    return;
  }
  if (calls.again) {
    if (standing.length) { m.calling = calls.again; return; }
    m.calling = (m.calling ?? calls.first) - dt;
    if (m.calling > 0) return;
  } else if (calls.every) {
    m.calling = (m.calling ?? calls.first) - dt;
    if (m.calling > 0 || standing.length + calls.count > calls.most) return;
    m.calling = calls.every;
  } else if (!(m.hp / m.maxHp <= calls.at[m.called ?? 0])) return;
  m.called = (m.called ?? 0) + 1;
  if (calls.ward) m.ward = (m.ward ?? 0) + calls.ward;
  for (let n = 0; n < Math.min(calls.count, (calls.most ?? Infinity) - standing.length); n++) {
    const s = spawnBeside(game, calls.kind, m.to, calls.from ?? 3);
    if (!s) continue;
    Object.assign(s, { master: m, state: 'hunt', swing: 1.2, ...(calls.turns && { special: 0.3 + n * calls.turns }) });
    game.events.push({ type: 'burst', ...position(s), radius: 0.9, look: 'curse' });
  }
  m.guarded = calls.guarded < 1;
  sound(game, 'curse');
  tell(game, [calls.says].flat()[Math.min(m.called, [calls.says].flat().length) - 1], 'bad');
}

// A giant covers up to three squares in a moment, and whoever it runs into is stunned.
export const RAM = { squares: 3, speed: 14, stun: 0.5, every: 5 };
function ram(game, m) {
  const { me } = game;
  stunHero(game, RAM.stun);
  game.events.push({ type: 'burst', ...position(me), radius: 0.9, look: 'steel' });
  sound(game, 'thud');
  tell(game, `${called(kindOf(m)).replace(/^t/, 'T')} charges into you.`, 'bad');
  if (kindOf(m).shoves) shove(game, m.to, SHOVE.charge);
}

// Every wight calls down hail: a huge storm on the hero and more in sight of them.
// The ground is marked first, for long enough to walk out of the middle. Then it
// falls for `time` seconds, hurting every `beat` and slowing whoever is in it and
// for `lingers` more. It outlasts the wight. Its `power` grows with the wight's
// level, as gear does. However many wights there are, they take turns, `gap`
// seconds apart (from Act 4 on they are fiercer, and every other one is fire, see `storm`), there is always a way out, and where storms overlap they hurt no
// more than one does. ESTIMATE: the numbers.
export const HAIL = { size: 3, others: 3, apart: [6, 8], delay: 1.6, time: 5, beat: 1, power: [0.7, 0.012], lingers: 1, every: [7, 10], gap: 3, reach: 8, react: 0.3 };
function hail(game, m) {
  const { me, rng, world } = game, kind = kindOf(m);
  // Fire burns, but leaves the legs alone. The first is hail.
  const fiery = !!kind.storm && !!game.fiery;
  const marked = game.zones.flatMap((z) => z.cells);
  const fall = (at, delay) => {
    const cells = around(game, at, HAIL.size).filter((c) => Math.hypot(c.x - at.x, c.y - at.y) <= HAIL.size + 0.3 && !isSafe(c.x, c.y));
    if (!cells.length || !wayOut(game, [...marked, ...cells])) return false;
    marked.push(...cells);
    const damage = base(kind.level).dmg * kind.dmg * (HAIL.power[0] + HAIL.power[1] * kind.level) * (kind.storm ?? 1);
    game.zones.push({ cells, left: delay, total: delay, damage, look: fiery ? 'fire' : 'ice', by: called(kind), stays: HAIL.time, hail: true });
    return true;
  };
  // Whoever is hemmed in or slowed is left alone until they could walk away again.
  if (!fall({ ...me.to }, HAIL.delay)) { m.special = 0.5; return false; }
  m.special = HAIL.every[0] + rng() * (HAIL.every[1] - HAIL.every[0]);
  if (!(game.time - game.hailed < 30)) tell(game, `${called(kind).replace(/^t/, 'T')} calls down ${fiery ? 'fire' : 'the hail'}.`, 'bad');
  if (kind.storm) game.fiery = !fiery;
  game.hailed = game.time;
  const turn = Math.floor(rng() * 8);
  for (let n = 0, more = 0; n < 8 && more < HAIL.others; n++) {
    const a = ((turn + n * 3) * Math.PI) / 4, far = HAIL.apart[0] + rng() * (HAIL.apart[1] - HAIL.apart[0]); // thrice an eighth, so that they don't bunch up
    const at = { x: me.to.x + Math.round(Math.cos(a) * far), y: me.to.y + Math.round(Math.sin(a) * far) };
    if (world.open(at.x, at.y) && world.sees(me.to.x, me.to.y, at.x, at.y, game.doors) && fall(at, HAIL.delay + 0.4 * (more + 1))) more++;
  }
  sound(game, 'curse');
  return true;
}
// Whether the hero can walk to a cell that isn't among `marked` before the hail
// falls, and without passing through what has struck by then.
function wayOut(game, marked) {
  const { hero, me, world } = game, hot = new Set(marked.map((c) => world.key(c.x, c.y)));
  const pace = WALK * legs(hero), steps = Math.floor((HAIL.delay - HAIL.react) * pace);
  const struck = new Map(); // when each cell is first struck
  for (const z of game.zones) for (const c of z.cells) { const key = world.key(c.x, c.y); struck.set(key, Math.min(struck.get(key) ?? Infinity, Math.max(0, z.left))); }
  const seen = new Set([world.key(me.to.x, me.to.y)]);
  if (!hot.has(world.key(me.to.x, me.to.y))) return true;
  let edge = [me.to];
  for (let n = 0; n < steps; n++) {
    const next = [];
    for (const c of edge) for (const [dx, dy] of DIRS) {
      const x = c.x + dx, y = c.y + dy, key = world.key(x, y), t = world.at(x, y);
      if (seen.has(key) || !world.canStep(c.x, c.y, dx, dy) || t.water || t.air || t.fire || t.lava || game.occupied(x, y) || struck.get(key) <= HAIL.react + (n + 1) / pace) continue;
      if (!hot.has(key)) return true;
      seen.add(key);
      next.push({ x, y });
    }
    edge = next;
  }
  return false;
}

// The heavy hitters mark the ground before the blow lands, so the hero can step
// away. Bosses have moves of their own, in bosses.js.
function maySpecial(game, m, d) {
  const { special: move } = kindOf(m);
  if (!move || m.special > 0) return false;
  return move === 'hail' ? d <= HAIL.reach && !(game.time - game.hailed < HAIL.gap) : d <= 6;
}
function special(game, m) {
  const { me, rng, world } = game;
  const kind = kindOf(m);
  if (kind.special === 'hail') return hail(game, m);
  m.special = 8 + rng() * 4;
  const warn = (at, r, delay, power, look) => {
    const cells = [];
    for (let y = at.y - r; y <= at.y + r; y++) for (let x = at.x - r; x <= at.x + r; x++) if (world.open(x, y)) cells.push({ x, y });
    game.zones.push({ cells, left: delay, total: delay, damage: base(kind.level).dmg * kind.dmg * power, look, by: called(kind), stuns: kind.stuns, slows: look === 'ice' });
  };
  sound(game, 'roar');
  if (kind.special === 'slam') {
    warn(m.to, 2, 1.2, 1.8, 'steel');
    m.stun = 1.2;
  } else {
    warn(me.to, 1, 1.1, 1.6, kind.magic);
    for (let i = 0; i < 2; i++) warn({ x: me.to.x + Math.round(rng() * 6 - 3), y: me.to.y + Math.round(rng() * 6 - 3) }, 1, 1.5, 1.6, kind.magic);
  }
  return true;
}

// ---- the rest of the world ----

// What the sky does in the other lands. Storms mark the ground before they
// strike, as the big monsters do. ESTIMATE: how often, and all the damage.
const SKIES = {
  sand: { every: [9, 16], size: 2, share: 0.16, look: 'steel', by: 'a sandstorm', says: 'The wind rises.' },
  lightning: { every: [6, 11], size: 1, share: 0.2, look: 'lightning', by: 'the lightning', says: 'The air crackles.' },
  snow: { every: [12, 20], size: 2, share: 0.13, look: 'ice', by: 'the blizzard', says: 'The wind bites.' },
  engines: { every: [5, 8], size: 1, share: 0.14, look: 'steel', by: 'a stone from the war engines', says: 'An engine creaks, and a stone comes over the wall.', over: 'Nobody is left to load the war engines. They fall silent.' },
};
const CHILL = { every: 2.5, share: 0.03, warm: 20 };
function weather(game, dt) {
  const { hero, me, rng, world } = game;
  const level = LEVELS[levelAt(me.to.x, me.to.y)];
  const sky = SKIES[level.weather];
  if (isSafe(me.to.x, me.to.y)) return;
  // Some of it is somebody's work, and stops when they are dead.
  const served = !level.crew || game.monsters.some((m) => m.kind === level.crew && alive(m));
  if (level.crew && game.served && !served) tell(game, sky.over, 'good');
  game.served = !!level.crew && served;
  const within = !level.range || level.range.some(([x0, y0, x1, y1]) => me.to.x >= level.x0 + x0 && me.to.x <= level.x0 + x1 && me.to.y >= level.y0 + y0 && me.to.y <= level.y0 + y1);
  if (sky && served && within) {
    game.storm = (game.storm ?? 8) - dt;
    if (game.storm <= 0) {
      game.storm = sky.every[0] + rng() * (sky.every[1] - sky.every[0]);
      // It moves across: three patches, one after another.
      const [dx, dy] = DIRS[Math.floor(rng() * DIRS.length)];
      for (let n = 0; n < 3; n++) {
        const x = me.to.x + dx * (n - 1) * 3, y = me.to.y + dy * (n - 1) * 3, cells = [];
        for (let cy = y - sky.size; cy <= y + sky.size; cy++) for (let cx = x - sky.size; cx <= x + sky.size; cx++)
          if (Math.hypot(cx - x, cy - y) <= sky.size + 0.3 && world.open(cx, cy) && !isSafe(cx, cy)) cells.push({ x: cx, y: cy });
        const left = 1.3 + n * 0.5;
        game.zones.push({ cells, left, total: left, damage: hero.maxHp * sky.share, look: sky.look, by: sky.by });
      }
      tell(game, sky.says, 'dim');
    }
  }
  // From the original: without protection, the glacier itself freezes a hero.
  if (level.cold && world.at(me.to.x, me.to.y).ice && hero.fireproof < CHILL.warm) {
    game.chill = (game.chill ?? 0) + dt;
    if (game.chill >= CHILL.every) {
      game.chill = 0;
      hurtHero(game, hero.maxHp * CHILL.share, 'the cold');
      if (!(game.warned > game.time)) { game.warned = game.time + 60; tell(game, 'The ice burns through your boots. Fur would help, or anything against fire and ice.', 'bad'); }
    }
  }
}

function shots(game, dt) {
  if (game.flames) { game.shots.push(...game.flames); game.flames = null; }
  const { world, me } = game;
  game.shots = game.shots.filter((s) => {
    if (s.of && !alive(s.of)) return false;
    if (s.way) {
      if (s.homes) {
        // It turns after the hero, but only so fast.
        const to = position(me), now = Math.atan2(s.way.y, s.way.x);
        const off = ((Math.atan2(to.y - s.at.y, to.x - s.at.x) - now + Math.PI * 3) % (Math.PI * 2)) - Math.PI, turn = now + Math.max(-s.homes * dt, Math.min(s.homes * dt, off));
        s.way = { x: Math.cos(turn), y: Math.sin(turn) };
        s.life -= dt;
      }
      s.at.x += s.way.x * s.speed * dt;
      s.at.y += s.way.y * s.speed * dt;
      const burst = () => { game.events.push({ type: 'burst', ...s.at, radius: 0.7, look: s.look }); return false; };
      if (s.ours) {
        // The hero's own. They fly on through whoever they hit.
        for (const m of game.monsters) {
          if (!alive(m) || m.under || s.struck.has(m) || Math.hypot(s.at.x - position(m).x, s.at.y - position(m).y) >= 0.7) continue;
          s.struck.add(m);
          s.ours(m);
          if (s.stops) return false;
        }
        return Math.hypot(s.at.x - s.from.x, s.at.y - s.from.y) < s.range && (!world.at(Math.round(s.at.x), Math.round(s.at.y)).opaque || burst());
      }
      const there = position(me);
      if (!s.snow && Math.hypot(s.at.x - there.x, s.at.y - there.y) < FIREBALL.width) {
        if (s.of && repel(game, s.of, s.damage, s.look, s.at)) return false;
        if (me.struck !== s.volley) hurtHero(game, s.damage, s.by, s.look);
        me.struck = s.volley;
        return burst();
      }
      if (s.bounces !== undefined) s.life -= dt;
      const wall = (x, y) => { const t = world.at(Math.round(x), Math.round(y)); return t.opaque || (s.bounces !== undefined && t.solid); };
      if (wall(s.at.x, s.at.y)) {
        if (!(s.bounces-- > 0)) return burst();
        // Off the wall again, the way a ball goes.
        const was = { x: s.at.x - s.way.x * s.speed * dt, y: s.at.y - s.way.y * s.speed * dt }, side = wall(s.at.x, was.y), end = wall(was.x, s.at.y);
        s.way = { x: side || !end ? -s.way.x : s.way.x, y: end || !side ? -s.way.y : s.way.y };
        s.at = was;
        s.volley = `${s.volley} again`;
      }
      if (s.homes || s.bounces !== undefined) return s.life > 0 || burst();
      return Math.hypot(s.at.x - s.from.x, s.at.y - s.from.y) < FIREBALL.range;
    }
    const goal = position(s.target);
    const dx = goal.x - s.at.x, dy = goal.y - s.at.y, left = Math.hypot(dx, dy), step = s.speed * dt;
    if (left <= step) { s.land(); return false; }
    s.at.x += (dx / left) * step;
    s.at.y += (dy / left) * step;
    return true;
  });
}

function zones(game, dt) {
  const { me } = game;
  game.pools = game.pools.filter((p) => (p.left -= dt) > 0 && alive(p.of));
  game.zones = game.zones.filter((z) => {
    if (z.of && !alive(z.of)) return false; // a boss's marks go with it
    if (z.rides) {
      const { state, to, flight } = z.of;
      if (state !== 'hunt') return false;
      // It comes down with a boss that jumps, and not before.
      if (!flight && (z.at?.x !== to.x || z.at.y !== to.y)) { z.at = { ...to }; z.cells = around(game, to, z.rides).filter((c) => !isSafe(c.x, c.y)); }
    }
    const within = z.cells.some((c) => c.x === me.to.x && c.y === me.to.y);
    if (z.burning) return smoulder(game, z, within, dt);
    z.left -= dt;
    if (z.left > 0) return true;
    z.burning = !!z.stays;
    if (z.nets) { sound(game, 'net'); return z.burning; }
    if (z.hail) {
      sound(game, z.look);
      for (const a of game.allies) if (z.cells.some((c) => c.x === a.to.x && c.y === a.to.y)) hurtAlly(game, a, z.damage, z.look, true);
      return smoulder(game, z, within, 0);
    }
    game.events.push({ type: 'blast', cells: z.cells, look: z.look });
    sound(game, 'boom');
    for (const a of game.allies) if (z.cells.some((c) => c.x === a.to.x && c.y === a.to.y)) hurtAlly(game, a, z.damage, z.look, true);
    if (within && hurtHero(game, z.damage, z.by, z.look) !== false) {
      if (z.slows && !game.over && slowHero(game.hero, FROZEN)) { tell(game, 'The ice locks your legs.', 'bad'); }
      if (z.poisons) envenom(game, z.of);
      if (z.shoves && !game.over) shove(game, z.shoves, SHOVE.charge);
      if (z.stuns && !game.over && !(game.time < me.dazed) && stunHero(game, z.stuns)) {
        if (z.grace) me.dazed = game.time + z.stuns + z.grace;
        tell(game, 'It knocks the wits out of you.', 'bad');
      }
    }
    return z.burning;
  });
}
// Fire, venom, hail or a web that stays on the ground for a while. ESTIMATE: how much it burns.
const EMBERS = { every: 0.5, share: 0.18 };
function smoulder(game, z, within, dt) {
  z.stays -= dt;
  if (z.hail) {
    const { hero, me } = game;
    if (!within || me.shoved) return z.stays > 0;
    const walked = !hero.status.slow;
    if (z.look === 'ice' && slowHero(hero, HAIL.lingers) && walked) tell(game, 'The hail beats you to your knees.', 'bad');
    if (!(game.time < me.pelted)) { me.pelted = game.time + HAIL.beat - 1e-6; hurtHero(game, z.damage, z.by, z.look); }
    return z.stays > 0;
  }
  z.tick = Math.max(0, (z.tick ?? EMBERS.every) - dt);
  if (within && !game.me.shoved && !z.tick) {
    z.tick = EMBERS.every;
    if (z.nets) caught(game, called(kindOf(z.of)));
    else if (z.poisons) envenom(game, z.of);
    else hurtHero(game, z.damage * EMBERS.share, z.by, z.look);
  }
  return z.stays > 0;
}

function doors(game, dt, active) {
  const { world, me } = game;
  let changed = false;
  for (const [key, left] of game.doors) {
    if (left > dt) game.doors.set(key, left - dt);
    else { game.doors.delete(key); changed = true; }
  }
  for (const m of [me, ...game.allies, ...active]) {
    // Whoever leaps in the middle of a step does so from between two cells.
    for (const cell of [{ x: Math.round(m.from.x), y: Math.round(m.from.y) }, m.to]) {
      if (!world.at(cell.x, cell.y).door) continue;
      const key = world.key(cell.x, cell.y);
      if (!game.doors.has(key)) {
        changed = true;
        if (distance(cell, me.to) < 9) sound(game, 'door');
      }
      game.doors.set(key, DOOR_CLOSES_AFTER);
    }
  }
  if (changed) look(game);
}

// The dead come back in time, but never in front of the hero.
function graves(game) {
  game.graves = game.graves.filter((g) => {
    // A lord killed on the other side of Hard mode is up on this one.
    if (LAIRED.has(g.kind) && !!g.hard !== !!game.hard[landAt(g.home.x, g.home.y)]) return game.time < g.at;
    if (game.time < g.at || distance(g.home, game.me.to) < 16) return true;
    if (!game.taken(g.home.x, g.home.y, g)) spawn(game, g.kind, g.home, g.band && { band: g.band });
    return false;
  });
  game.loot = game.loot.filter((l) => game.time - (l.since ??= game.time) < 600);
}
