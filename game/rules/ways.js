// What sets one boss apart from the next. A move is over in a moment, but these
// change how the whole fight is played: a hide that only opens at the right
// moment, a jar that has to be broken, an order that has to be obeyed.
// Reed found the bosses "super repetitive" when they only shared out the same
// moves, so each of these belongs to one boss alone (test/ways.test.mjs holds it).
//
// The ideas and the numbers are new, not the original's. ESTIMATE, tuned with bots.

import { FIREBALL, hurtHero, kindOf, legs, shove, stunHero } from './combat.js';
import { base, called } from './monsters.js';
import { isMoving, place, position } from './movement.js';
import { DEN_BARREL } from './lands/trial.js';
import { LEVELS, inRoom, isSafe, roomOf } from './places.js';
import { SHIELDED, sheltered } from './trials.js';
import { DIRS, distance, findPath } from './world.js';

const tell = (game, text, tone = 'bad') => game.events.push({ type: 'log', text, tone });
const sound = (game, name) => game.events.push({ type: 'sound', name });
const burst = (game, at, radius, look) => game.events.push({ type: 'burst', x: at.x, y: at.y, radius, look });
const float = (game, at, text, tone) => game.events.push({ type: 'float', x: at.x, y: at.y, text, tone });
const Called = (m) => called(kindOf(m)).replace(/^t/, 'T');
const might = (m, power) => base(kindOf(m).level).dmg * kindOf(m).dmg * power;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = (m) => m && m.hp > 0;
export const round = ({ x, y }, r) => {
  const out = [];
  for (let cy = y - r; cy <= y + r; cy++) for (let cx = x - r; cx <= x + r; cx++) out.push({ x: cx, y: cy });
  return out;
};

// `hide` is what is left of a blow, and `weak` what a blow does while the boss is
// open. `tired` is said when one of its moves leaves it open (see `tire`).
export const WAYS = {
  // Fights thirsty. Whoever stands on his `barrel` when he comes for it keeps him from it.
  trogsr: { barrel: { x: 126, y: 80 }, weak: 1.4, tip: 'Trog Sr. fights thirsty. When he goes for his barrel, stand on it before he gets there.' },
  // Comes up biting, and then its jaws are stuck in the ground.
  patience: { hide: 0.55, weak: 1.6, tip: 'Its hide turns your blows. Wait until its jaws are stuck in the ground.', tired: 'Old Patience bites the ground, and its jaws stick. Now!' },
  // Skin of stone. It cracks when he runs into one of his own boulders.
  titan: { hide: 0.55, weak: 1.6, tip: 'The Titan’s skin is stone. Stand so that a boulder is between you when he charges.', tired: 'The Titan runs into his own boulder, and his skin cracks. Now!' },
  // All door in front. The keyhole is at the back, and it turns slowly.
  doorkeeper: { faces: 1, hide: 0.45, weak: 1.35, tip: 'The Doorkeeper is all door in front. The keyhole is in its back, and it turns slowly.' },
  // Four jars, each with a part of him in it. While one stands he has the use of it.
  odrun: { jars: ['jarhands', 'jarlungs', 'jareyes', 'jarheart'], each: 0.16, tip: 'Four jars hold what Odrun took out of himself. Break one, and he can’t use it any more.' },
  // Its arms keep the blows off.
  kinglurker: { arms: 0.45, tip: 'Cut off the arms. While one stands, less than half of every blow reaches the king lurker.' },
  kingwolf: { weak: 1.4, tired: 'King Wolf is out of breath. Now!' },
  drillsergeant: { weak: 1.4 },
  rover: { weak: 1.5 },
  // His hands are empty while the hammer is out.
  giant: { weak: 1.35, tip: 'The giant’s hammer always comes back to him. Get off its line both times, and hit him while his hands are empty.' },
  trollking: { weak: 1.4 },
  lucy: { weak: 1.4 },
  thessk: { tip: 'Thessk’s venom takes a tenth of your health every second, and the sand carries you in while it works. Have mugwort ready.', weak: 1.4, tired: 'Thessk chokes on the sand it swallowed. Now!' },
  hollowsun: { weak: 1.4 },
  // The eye of a storm that never leaves it. `r` is how far it reaches, and `power` what a second in it does.
  lengdrake: { gale: { r: 1, power: 0.2 }, tip: 'A hurricane of hail turns round the Leng drake. It slows and hurts whoever is in it, and if you keep away the drake jumps after you.' },
  // Blades that spin about the room as long as he lives, and spring off the walls. Nothing
  // breaks them. `n` at first, and one more at each share of his health in `more`. Reed's idea.
  // He stays in the room with them, and a `den` is where he has to be fought: what comes from
  // outside does nothing, and after `wait` seconds of it he heals that share of his health a second.
  shidosha: { saws: { n: 5, more: [0.65, 0.35], speed: 2.4, power: 0.5 }, den: { wait: 1.5, heals: 0.04 }, tip: 'Blades spin all about the room, and nothing breaks them. Shidosha won’t come out to you, and brushes aside whatever comes from outside.' },
  sandserpent: { tip: 'The sand serpent’s venom takes a tenth of your health every second. Have mugwort ready, and don’t let it bite.' },
  cecil: { tip: 'Cecil’s venom takes a tenth of your health every second. Have mugwort ready, and step off its line when it goes under.' },
  shelob: { tip: 'Shelob’s venom takes a tenth of your health every second, and her webs hold you while it works. Have mugwort ready.' },
  lasttrogsr: { barrel: { x: LEVELS.trialden.x0 + DEN_BARREL[0], y: LEVELS.trialden.y0 + DEN_BARREL[1] }, weak: 1.4 }, // another barrel, in the room of trolls
  lasttrollking: { weak: 1.4, sheltered: true }, lastoverlord: { sheltered: true }, lastlucy: { sheltered: true },
  hadrec: { tip: 'Hadrec is dangerous to stand beside while he turns. Step away until he slows.' },
  sunniva: { tip: 'Sunniva’s axes can’t go through a pillar. Her shout puts a shield round all three.' },
  orm: { tip: 'When Orm lands, his poleaxe goes round. Stand right beside him, or well away.' },
  mama: { cold: true, tip: 'It gets colder as long as Mama lives. Stand by a fire now and then.' },
};

// The iron liches' room. Two towers stand in it for as long as either of them fights, and
// each burns whoever they see: `share` of all health, every `every` seconds. Nothing hurts
// them. And whoever the liches have seen is dragged back in. Reed's idea.
const LICHES = { towers: { share: 0.01, every: 0.5, wait: 1.2 }, drags: { wait: 0.9, every: 2.5, steps: 22, into: 3 } };
WAYS.larry = { ...LICHES, tip: 'Nothing hurts the towers while Larry or Harvey stands, and there is no walking away. Bring them down fast.' };
WAYS.harvey = { ...LICHES };
const twins = (game) => game.monsters.filter((s) => WAYS[s.kind]?.towers && alive(s) && s.state === 'hunt');
function raise(game, m, [x0, y0, x1, y1]) {
  for (const at of [{ x: x0, y: y0 }, { x: x1, y: y1 }]) {
    if (game.monsters.some((s) => s.kind === 'lasertower' && alive(s) && s.to.x === at.x && s.to.y === at.y) || !free(game, m, at)) continue;
    put(game, m, 'lasertower', at, { wait: LICHES.towers.wait + (at.x === x0 ? 0 : 0.25), tick: 0 });
  }
}
function lase(game, m, dt) {
  const { hero, me, world } = game;
  if (!twins(game).length) { m.hp = 0; burst(game, m.to, 1.4, 'fire'); return; }
  m.beam = (m.wait -= dt) <= 0 && !hero.status.hidden && !isSafe(me.to.x, me.to.y) && world.sees(m.to.x, m.to.y, me.to.x, me.to.y, game.doors);
  if (!m.beam) return;
  if ((m.tick -= dt) > 1e-6) return;
  m.tick += LICHES.towers.every;
  hurtHero(game, hero.maxHp * LICHES.towers.share, 'a laser tower');
}
// A hero outside the room is pulled along the way they came.
function drag(game, m, dt, room) {
  const { hero, me, world } = game, { wait, every, steps, into } = LICHES.drags;
  if (inRoom(me.to, room) || hero.status.hidden || isSafe(me.to.x, me.to.y)) { game.dragged = null; return; }
  if (game.dragged && game.dragged.by !== m && twins(game).includes(game.dragged.by)) return; // one of them is enough
  if (!game.dragged) {
    game.dragged = { by: m, left: wait };
    tell(game, `${Called(m)} has seen you, and reaches out.`);
    sound(game, 'force');
  }
  if ((game.dragged.left -= dt) > 0) return;
  game.dragged.left = every;
  if (hero.status.brace || me.shoved) return;
  const mid = { x: (room[0] + room[2]) >> 1, y: (room[1] + room[3]) >> 1 };
  const way = findPath(world, me.to, mid, (x, y) => (game.occupied(x, y) ? 6 : world.at(x, y).water ? 20 : 0), 1500), end = way.at(-1), cells = [];
  if (!end || distance(end, mid) > 1 || way.length > steps) return;
  for (const c of way) {
    if (game.occupied(c.x, c.y) || world.at(c.x, c.y).fire) break;
    cells.push({ x: c.x, y: c.y });
    if (cells.filter((o) => inRoom(o, room)).length >= into) break;
  }
  if (!cells.length) return;
  me.shoved = cells;
  me.ashore = { ...me.to };
  game.path = [];
  if (game.order && game.order.type !== 'attack') game.order = null;
  game.events.push({ type: 'streak', from: position(me), to: position(m), look: 'curse' });
  float(game, position(me), 'dragged in', 'hurt');
}

// Wendy: at each of these shares of her health a single ring of balls flies out, whatever
// else she is doing. Reed's idea, and Reed's numbers.
WAYS.wendy = { pulses: { at: [0.85, 0.7, 0.55, 0.2], delay: 1, gap: 0.8, count: 16 },
  tip: 'As Wendy is worn down, rings of lightning fly off her. Step back and slip between the balls, and get out of the hail.' };
function pulse(game, m, dt, { at, delay, gap: rest, count }) {
  const due = at.filter((share) => m.hp <= m.maxHp * share).length;
  m.pulsed = Math.min(m.pulsed ?? due, due); // those from before a save was loaded are over
  if (m.pulse === undefined) {
    if (m.pulsed === due) return;
    m.pulsed++;
    m.pulse = delay;
    burst(game, position(m), 2, 'lightning');
    sound(game, 'force');
  }
  if ((m.pulse -= dt) > 0) return;
  // Not at someone who can't step aside.
  if (m.pulse > -1.5 && !m.rung && (game.me.stun > 0 || game.me.shoved || game.hero.status.net)) return;
  if (!m.rung) {
    const from = position(m), start = game.rng() * Math.PI * 2, volley = game.time;
    for (let n = 0; n < count; n++) {
      const turn = start + (n / count) * Math.PI * 2;
      game.shots.push({ from, at: { ...from }, way: { x: Math.cos(turn), y: Math.sin(turn) }, look: 'lightning', speed: FIREBALL.speed, damage: might(m, FIREBALL.power), by: called(kindOf(m)), of: m, volley });
    }
    sound(game, 'lightning');
    m.rung = true;
    m.pulse = 0;
  }
  if (m.pulse <= -rest) { m.pulse = undefined; m.rung = false; }
}

// Leaves a boss open for a while: it does nothing, and every blow does more.
export function tire(game, m, seconds, text = WAYS[m.kind]?.tired) {
  m.open = Math.max(m.open ?? 0, seconds);
  m.stun = Math.max(m.stun, seconds);
  float(game, position(m), 'open!', 'big');
  if (text) tell(game, text, 'good');
}

const things = (game, m, kind) => game.monsters.filter((s) => s.master === m && alive(s) && kindOf(s).still && (!kind || s.kind === kind));
// How far round from where it looks the hero stands, 0 to pi.
const aside = (m, to) => Math.abs(((Math.atan2(to.y - m.to.y, to.x - m.to.x) - (m.face ?? 0) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
export const behind = (m, to) => aside(m, to) > 1.9;

// What is left of a blow. Asked by hurt() in combat.js.
export function toll(game, m, damage, tone) {
  const way = WAYS[m.kind];
  if (m.mirror > 0) {
    if (tone !== 'poison' && !(game.time < m.glint)) {
      m.glint = game.time + 0.6;
      game.events.push({ type: 'streak', from: position(m), to: position(game.me), look: 'holy' });
      hurtHero(game, might(m, 0.8), 'your own blow, out of the mirror', 'holy');
    }
    return 0;
  }
  if (!way) return damage;
  if (m.plan?.took !== undefined) m.plan.took += damage;
  return damage * shareOf(game, m, way);
}
// Whether the hero is out of the room that a boss keeps to. The doorway still counts as in.
function outside(game, m) {
  const room = roomOf(m);
  return !!room && !inRoom(game.me.to, [room[0] - 1, room[1] - 1, room[2] + 1, room[3] + 1]);
}
function shareOf(game, m, way = WAYS[m.kind]) {
  if (way.den && outside(game, m)) return 0;
  if (way.faces) return behind(m, game.me.to) || m.open > 0 ? way.weak : way.hide;
  if (way.sheltered && sheltered(game, m)) return SHIELDED;
  if (m.open > 0) return way.weak ?? 1;
  if (way.jars) return 1 - way.each * (m.jars?.length ?? 0);
  if (way.arms) return things(game, m, 'lurkerarm').length ? way.arms : 1;
  return way.hide ?? 1;
}

function put(game, m, kind, at, extra = {}) {
  const s = game.spawn(kind, at, { master: m, state: 'hunt', special: 0, ...extra });
  burst(game, at, 0.8, kindOf(s).look ?? 'steel');
  return s;
}
const clear = (game, m, kind) => { for (const s of things(game, m, kind)) { burst(game, s.to, 0.9, kindOf(s).look ?? 'steel'); s.hp = 0; } };
const free = (game, m, c) => {
  const t = game.world.at(c.x, c.y);
  return game.world.open(c.x, c.y) && !t.door && !t.fire && !t.air && !t.lava && !isSafe(c.x, c.y) && !game.world.stairs.has(game.world.key(c.x, c.y))
    && !game.occupied(c.x, c.y) && !(c.x === game.me.to.x && c.y === game.me.to.y);
};
const pick = (game, cells) => cells[Math.floor(game.rng() * cells.length)];
// Free ground in sight of `at`, between `least` and `most` squares from it.
const spots = (game, m, at, least, most) => round(at, most).filter((c) => distance(c, at) >= least && free(game, m, c) && game.world.sees(at.x, at.y, c.x, c.y));

// Old Patience's young, Reed's: one of the five that come up round the hero whenever it goes
// under. There are never more than `BROOD` of them, and they go when it dies or gives up.
const BROOD = 10;
export function hatchling(game, m, n) {
  if (m.state !== 'hunt' || game.over || game.monsters.filter((s) => s.master === m && alive(s)).length >= BROOD) return;
  const at = pick(game, spots(game, m, game.me.to, 2, 4)) ?? pick(game, spots(game, m, m.to, 1, 4));
  if (!at) return;
  put(game, m, 'croclet', at, { swing: 1, special: 5 });
  m.brood = true;
  if (!n) tell(game, m.told ? 'Five more pairs of eyes come up out of the river.' : 'Old Patience goes under, and her young come up. Five of them.');
  m.told = true;
}

// Every moment of a boss's turn, whatever else it is doing.
export function ways(game, m, dt) {
  if (m.brood && m.state !== 'hunt') {
    game.monsters = game.monsters.filter((s) => s.master !== m);
    Object.assign(m, { brood: false, told: false });
    game.near = null;
  }
  m.open = Math.max(0, (m.open ?? 0) - dt);
  const way = WAYS[m.kind];
  if (m.state !== 'hunt') {
    if (m.wild) { m.wild = m.open = m.mirror = m.alone = 0; m.jars = null; clear(game, m); game.perils = game.perils.filter((p) => p.of !== m); }
    return;
  }
  if (!m.wild) {
    m.wild = 1;
    m.face = Math.atan2(game.me.to.y - m.to.y, game.me.to.x - m.to.x);
    if (way?.tip) tell(game, way.tip);
    if (way?.jars) setJars(game, m, way.jars);
    if (way?.cold) {
      const fires = [];
      for (let n = 0; n < 2; n++) { const at = pick(game, spots(game, m, m.home, 3, 6).filter((c) => fires.every((o) => distance(o, c) >= 5))); if (at) fires.push(at); }
      if (fires.length) game.perils.push({ type: 'cold', of: m, chill: 0, fires, next: 12 });
    }
  }
  if (way?.gale && !game.zones.some((z) => z.gale && z.of === m)) {
    const { r, power } = way.gale, time = 3600;
    game.zones.push({ cells: [{ ...m.to }], left: 1.2, total: 1.2, damage: might(m, power), look: 'ice', by: called(kindOf(m)), of: m, hail: true, gale: true, rides: r, stays: time, lasts: time });
  }
  const room = way?.towers && roomOf(m);
  if (room) { raise(game, m, room); drag(game, m, dt, room); }
  if (way?.den) {
    const was = m.alone ?? 0;
    m.alone = outside(game, m) ? was + dt : 0;
    if (m.alone >= way.den.wait) {
      if (was < way.den.wait && m.hp < m.maxHp) tell(game, `${Called(m)} waits among his blades, and his wounds close. Go in to him.`);
      m.hp = Math.min(m.maxHp, m.hp + m.maxHp * way.den.heals * dt);
    }
  }
  if (way?.pulses) pulse(game, m, dt, way.pulses);
  if (way?.saws) {
    const { n, more } = way.saws, want = n + more.filter((share) => m.hp <= m.maxHp * share).length;
    for (let have = game.perils.filter((p) => p.type === 'saw' && p.of === m).length; have < want; have++) {
      const at = pick(game, spots(game, m, m.home, 1, SAW.roams).filter((c) => distance(c, game.me.to) >= 3)) ?? m.home, turn = game.rng() * Math.PI * 2;
      game.perils.push({ type: 'saw', of: m, at: { ...at }, way: { x: Math.cos(turn), y: Math.sin(turn) }, wait: 1.2, tick: 0 });
      burst(game, at, 0.8, 'steel');
    }
  }
  if (way?.jars) m.jars = things(game, m).map((s) => s.kind);
  if (way?.faces && !m.plan && !(m.stun > 0)) {
    const off = ((Math.atan2(game.me.to.y - m.to.y, game.me.to.x - m.to.x) - m.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    m.face += Math.max(-way.faces * dt, Math.min(way.faces * dt, off));
  }
  if (m.plan?.took >= m.plan?.breaks) {
    m.plan = null;
    m.special = 4;
    tire(game, m, 3, `${Called(m)} loses the thread, and the wounds stay open. Now!`);
  }
  m.shut = way ? shareOf(game, m, way) < 1 : false;
}
function setJars(game, m, kinds) {
  const used = things(game, m).map((s) => s.to);
  for (const kind of kinds) {
    const at = pick(game, spots(game, m, m.home, 3, 6).filter((c) => used.every((o) => distance(o, c) >= 4))) ?? pick(game, spots(game, m, m.home, 2, 6));
    if (at) used.push(put(game, m, kind, at).to);
  }
}

// What stands about in a fight and doesn't walk: it hatches, or strikes round itself.
export function stand(game, m, dt) {
  const { master } = m;
  m.flash = Math.max(0, (m.flash ?? 0) - dt);
  if (m.kind === 'lasertower') { lase(game, m, dt); return; }
  if (!alive(master)) { m.hp = 0; return; }
  if (m.kind === 'eggsac') {
    m.ripe = (m.ripe ?? 9) - dt;
    if (m.ripe > 0) return;
    m.hp = 0;
    burst(game, m.to, 1, 'curse');
    for (let n = 0; n < 2 && game.monsters.filter((s) => s.master === master && s.kind === 'spiderling' && alive(s)).length < 6; n++) {
      const at = pick(game, spots(game, m, m.to, 1, 1));
      if (at) game.spawn('spiderling', at, { master, state: 'hunt', swing: 1.2 });
    }
    tell(game, 'An egg sac bursts, and Shelob’s young pour out.');
  } else if (m.kind === 'lurkerarm') {
    m.special -= dt;
    if (m.special > 0 || master.under) return;
    m.special = 3.4;
    const cells = round(m.to, 2).filter((c) => (c.x !== m.to.x || c.y !== m.to.y) && gap(c, m.to) < 2.5 && game.world.open(c.x, c.y) && game.world.sees(m.to.x, m.to.y, c.x, c.y));
    game.zones.push({ cells, left: 1.25, total: 1.25, damage: might(master, 1), look: 'curse', by: called(kindOf(master)), of: m });
  }
}

// ---- moves ----

// Like those in bosses.js, with the same tools.
export const OWN = {
  // Hadrec: round and round, and after the hero as he goes. Keep away until it is over.
  whirl({ about, m, mark, root, game }, { time = 4, delay = 0.95, power = 0.55 }) {
    game.zones = game.zones.filter((z) => !(z.of === m && z.rides));
    mark(about(m.to, 1), delay, power, 'steel', { hail: true, rides: 1, stays: time, lasts: time, stuns: 0, slows: false });
    root(delay);
  },
  // Sunniva: axes along marked lines, as far as the first pillar.
  hurl(f, { axes = 2, times = 1, delay = 0.95, power = 1.35, long = 14 }) {
    const { game, m, later, mark, root } = f, { me, world } = game;
    for (let n = 0; n < times; n++) later(n * 0.8, () => {
      const aim = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x), from = { ...m.to }, cells = [], ends = [];
      for (let i = 0; i < axes; i++) {
        const turn = aim + (axes === 2 ? i * 0.42 : (i - (axes - 1) / 2) * 0.42) * (n % 2 ? -1 : 1);
        let end = null;
        for (let k = 1; k <= long; k++) {
          const c = { x: Math.round(from.x + Math.cos(turn) * k), y: Math.round(from.y + Math.sin(turn) * k) };
          if (!world.open(c.x, c.y) || !world.sees(from.x, from.y, c.x, c.y)) break;
          end = c;
          if (!cells.some((o) => o.x === c.x && o.y === c.y)) cells.push(c);
        }
        if (end) ends.push(end);
      }
      if (cells.length) mark(cells, delay, power, 'steel', { stuns: 0, slows: false });
      later(delay - 0.1, () => { for (const to of ends) game.events.push({ type: 'streak', from, to, look: 'steel' }); sound(game, 'arrow'); });
    });
    root(delay + (times - 1) * 0.8);
  },
  // And her shout: a shield round each of the three who still stands.
  rally(f, { share = 0.07, delay = 0.7 }) {
    const { game, m, later, root } = f, { trial } = kindOf(m);
    later(delay, () => {
      tell(game, 'Sunniva shouts, and a shield closes round everyone on her side.');
      sound(game, 'force');
      for (const o of game.monsters) if (alive(o) && o.state === 'hunt' && kindOf(o).trial === trial) { o.ward = Math.round(o.maxHp * share); burst(game, position(o), 1.3, 'holy'); }
    });
    root(delay + 0.3);
  },
  // Orm: down on the hero, and then the poleaxe goes round at arm's length. Right beside
  // him it goes over the hero's head.
  vault(f, { times = 1, delay = 0.95, power = 1.45, swing = 1.15 }) {
    const { about, game: { me }, m, later, mark, root } = f, beat = delay + 1.35;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const at = { ...me.to };
      if (!f.landing(at)) return;
      mark(about(at, 1), delay + 0.25, power, 'steel', { stuns: 0, slows: false });
      later(delay, () => { const to = f.landing(at); if (to) f.fly(to, Math.max(6, distance(to, m.to) / 0.25), null, true); });
      later(delay + 0.32, () => mark(about(m.to, 2).filter((c) => distance(c, m.to) === 2), 0.85, swing, 'steel', { stuns: 0, slows: false }));
    });
    root(times * beat);
  },
  // King Wolf: away again, out of reach.
  leapaway(f) {
    const { game, m, root } = f, { me } = game;
    const to = pick(game, round(m.to, 5).filter((c) => distance(c, me.to) >= 4 && distance(c, me.to) <= 6 && f.mayStand(c) && game.world.sees(m.to.x, m.to.y, c.x, c.y)));
    if (to) f.fly(to, 13, null, true);
    root(0.6);
  },
  // The giant: a piece of the ledge breaks off, and stays gone for a while.
  crumble(f, { times = 2, size = 14, delay = 1.6, power = 1.8, stays = 20 }) {
    const { game, later, mark, root } = f, { me, world } = game;
    for (let n = 0; n < times; n++) later(n * 0.9, () => {
      const from = n ? pick(game, spots(game, f.m, me.to, 2, 4)) ?? me.to : me.to, cells = [{ ...from }], has = new Set([world.key(from.x, from.y)]);
      while (cells.length < size) {
        const edge = cells.flatMap((c) => DIRS.slice(0, 4).map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))).filter((c) => !has.has(world.key(c.x, c.y)) && world.open(c.x, c.y) && distance(c, from) <= 2);
        const c = pick(game, edge);
        if (!c) break;
        has.add(world.key(c.x, c.y));
        cells.push(c);
      }
      mark(cells, delay, power, 'steel', { stays, pit: true, stuns: 0, slows: false });
    });
    root(delay + (times - 1) * 0.9);
  },
  // The giant: his hammer, thrown through the hero, thrown on from where it lies, and home
  // again. Each line is marked before the hammer comes along it.
  hammer(f, { legs: throws = 1, delay = 0.95, power = 1.35, hold = 0.5, long = 8 }) {
    const { game, m, later, mark, root } = f, { me, world } = game, beat = delay + 0.35, all = (throws + 1) * beat;
    const lane = (from, to, far) => {
      const d = Math.hypot(to.x - from.x, to.y - from.y) || 1, line = [];
      for (let n = 1; n <= far; n++) {
        const c = { x: Math.round(from.x + ((to.x - from.x) * n) / d), y: Math.round(from.y + ((to.y - from.y) * n) / d) };
        if (!world.open(c.x, c.y) || !world.sees(from.x, from.y, c.x, c.y)) break;
        if (!line.some((o) => o.x === c.x && o.y === c.y)) line.push(c);
      }
      return line;
    };
    const flying = { type: 'hammer', of: m, at: { ...m.to }, goal: null, left: all + 1 };
    let lies = { ...m.to };
    for (let n = 0; n <= throws; n++) later(n * beat, () => {
      const home = n === throws, line = home ? lane(lies, m.to, Math.ceil(gap(lies, m.to))) : lane(lies, me.to, long), end = home ? { ...m.to } : line.at(-1) ?? lies;
      if (line.length) mark(line, delay, power, 'steel', { stuns: hold, slows: false });
      later(delay - 0.12, () => {
        if (!n) {
          game.perils.push(flying);
          m.open = Math.max(m.open ?? 0, all - delay);
          tell(game, 'The giant’s hands are empty. Now!', 'good');
        }
        flying.goal = end;
        if (home) flying.left = 0.6;
        sound(game, 'arrow');
      });
      lies = end;
    });
    root(all);
  },
  // Sparky: balls that spring off the walls.
  marbles(f, { n = 5, times = 1, speed = 4.2, bounces = 5, life = 7 }) {
    const { game: { me }, m, later, root } = f;
    for (let i = 0; i < times; i++) later(0.7 + i * 1.1, () => {
      const aim = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x) + 0.25;
      for (let k = 0; k < n; k++) f.ball(0, aim + (k / n) * Math.PI * 2, { speed, life, bounces });
    });
    root(0.9 + (times - 1) * 1.1);
  },
  // Cecil: under the ground from one side of the hero to the other, across and then down.
  slither(f, { times = 3, delay = 1.05, gap: beat = 1.05, power = 1.1, len = 7 }) {
    const { game, m, later, mark, root } = f, { me, rng, world } = game;
    burst(game, position(m), 1.1, 'curse');
    m.under = 'down';
    let end = null, first = rng() < 0.5 ? 0 : 1;
    for (let n = 0; n < times; n++) later(0.5 + n * beat, () => {
      const [dx, dy] = (first + n) % 2 ? [0, 1] : [1, 0], at = { ...me.to }, cells = [at];
      for (const s of [1, -1]) for (let k = 1; k <= len && world.open(at.x + dx * k * s, at.y + dy * k * s); k++) cells.push({ x: at.x + dx * k * s, y: at.y + dy * k * s });
      mark(cells, delay, power, 'curse', { stuns: 0, slows: false, poisons: true });
      end = pick(game, cells.filter((c) => distance(c, at) >= 1 && distance(c, at) <= 3 && f.mayStand(c))) ?? f.landing(at) ?? end;
    });
    later(0.5 + (times - 1) * beat + delay, () => { if (end) place(m, f.mayStand(end) ? end : f.landing(end) ?? m.to); m.under = null; burst(game, position(m), 1.1, 'curse'); });
    root(0.8 + (times - 1) * beat + delay);
  },
  // The sand serpent: out of the sand and onto the hero, and off again while the venom works.
  strike(f, { times = 2, delay = 0.9, power = 0.9 }) {
    const { about, game, m, later, mark, root } = f, { hero, me, world } = game;
    const jump = (n) => {
      const at = { ...me.to }, wait = delay + (legs(hero) < 1 ? 0.4 : 0);
      root(m.plan.time + wait + 1.3);
      later(wait + 0.75, () => {
        const to = pick(game, round(m.to, 5).filter((c) => distance(c, me.to) >= 3 && f.mayStand(c) && world.sees(m.to.x, m.to.y, c.x, c.y)));
        if (to) f.fly(to, 11, null, true);
      });
      if (n > 1) later(wait + 1.3, () => jump(n - 1));
      if (!f.landing(at)) return;
      mark(about(at, 1), wait + 0.25, power, 'curse', { stuns: 0, slows: false, poisons: true });
      later(wait, () => { const to = f.landing(at); if (to) f.fly(to, Math.max(6, distance(to, m.to) / 0.25), null, true); });
    };
    jump(times);
    root(times * (delay + 1.3));
  },
  // Wendy: a patch of hail four squares each way that lies where the hero stood. Get out of it.
  hailfall(f, { n = 1, delay = 1.3, time = 6, power = 0.35 }) {
    const { game: { me, rng }, later, mark, root } = f, size = 4;
    for (let i = 0; i < n; i++) later(i * 1.2, () => {
      const x0 = me.to.x - 1 - Math.floor(rng() * 2), y0 = me.to.y - 1 - Math.floor(rng() * 2), cells = [];
      for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) if (f.game.world.sees(me.to.x, me.to.y, x, y)) cells.push({ x, y });
      mark(cells, delay, power, 'ice', { hail: true, stays: time, lasts: time });
    });
    root(0.6 + (n - 1) * 1.2);
  },
  // Larry: iron, thrown from wall to wall. Each line is marked before he flies along it.
  ricochet(f, { times = 3, delay = 0.8, power = 1.3, hold = 0.5 }) {
    const { game, m, later, mark, root } = f, { me, rng, world } = game, beat = delay + 0.55;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const lines = DIRS.map(([dx, dy]) => {
        const line = [];
        for (let k = 1; k <= 9; k++) { const c = { x: m.to.x + dx * k, y: m.to.y + dy * k }; if (!f.mayStand(c, true) || !world.open(c.x, c.y)) break; line.push(c); }
        while (line.length && !f.mayStand(line.at(-1))) line.pop();
        return line;
      }).filter((l) => l.length >= 2);
      // The line that comes nearest to the hero, or else any.
      const near = (l) => Math.min(...l.map((c) => gap(c, me.to))) + rng() * 0.2;
      const line = lines.map((l) => ({ l, n: near(l) })).sort((a, b) => a.n - b.n)[0]?.l;
      if (!line) return;
      mark(line, delay + 0.12, power, 'steel', { stuns: hold, slows: false });
      later(delay, () => {
        const to = [...line].reverse().find((c) => f.mayStand(c));
        if (to) f.fly(to, 22, () => { burst(game, m.to, 1.2, 'steel'); sound(game, 'thud'); });
      });
    });
    root(times * beat);
  },
  // Shidosha: gone, and there again somewhere else in the room. From there he kicks
  // his way in, and cuts to all sides of where he lands, straight or slantwise by turns.
  shadowkick(f, { times = 2, delay = 0.85, power = 1.3, cut = 1.2, len = 3 }) {
    const { about, game, m, later, mark, root } = f, { me, rng, world } = game, beat = 0.3 + delay + 1.05;
    const first = rng() < 0.5 ? 0 : 1;
    for (let n = 0; n < times; n++) later(0.2 + n * beat, () => {
      const seen = round(me.to, 6).filter((c) => distance(c, me.to) >= 2 && distance(c, m.to) >= 2 && distance(c, m.home) <= 7 && f.mayStand(c) && world.sees(me.to.x, me.to.y, c.x, c.y));
      const far = seen.filter((c) => distance(c, me.to) >= 3), to = pick(game, far.length ? far : seen);
      if (to) {
        const from = position(m);
        burst(game, from, 0.9, 'curse');
        game.events.push({ type: 'streak', from, to, look: 'curse' });
        burst(game, to, 0.9, 'curse');
        sound(game, 'force');
        place(m, to);
      }
      const at = { ...me.to };
      if (!f.landing(at)) return;
      mark(about(at, 1), delay + 0.25, power, 'steel', { stuns: 0, slows: false });
      later(delay, () => { const land = f.landing(at); if (land) f.fly(land, Math.max(6, distance(land, m.to) / 0.25), null, true); });
      later(delay + 0.3, () => {
        const cells = DIRS.filter(([dx, dy]) => (dx && dy ? 1 : 0) === (first + n) % 2).flatMap(([dx, dy]) => {
          const ray = [];
          for (let k = 1; k <= len && world.open(m.to.x + dx * k, m.to.y + dy * k); k++) ray.push({ x: m.to.x + dx * k, y: m.to.y + dy * k });
          return ray;
        });
        mark(cells, 0.75, cut, 'steel', { stuns: 0, slows: false });
      });
    });
    root(0.2 + times * beat);
  },
  // Yoric: a snowball that grows as it rolls, and takes the hero with it.
  snowball(f, { times = 1, delay = 1.05, power = 1.3, chunks }) {
    const { game: { me, world }, m, later, mark, root } = f, beat = 1.25;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const far = gap(me.to, m.to) || 1, way = { x: (me.to.x - m.to.x) / far, y: (me.to.y - m.to.y) / far }, rows = new Map();
      for (const c of round(m.to, 10)) {
        const x = c.x - m.to.x, y = c.y - m.to.y, along = x * way.x + y * way.y, off = Math.abs(x * way.y - y * way.x);
        if (along < 0.5 || along > 10 || off > 0.6 + along * 0.17 || !world.sees(m.to.x, m.to.y, c.x, c.y)) continue;
        const row = Math.round(along);
        rows.set(row, [...(rows.get(row) ?? []), c]);
      }
      for (const [row, cells] of rows) mark(cells, delay + row * 0.13, power, 'ice', { stuns: 0, slows: false, shoves: { ...m.to } });
      later(delay, () => f.game.shots.push({ from: { ...m.to }, at: { ...m.to }, way, look: 'ice', speed: 1 / 0.13, damage: 0, of: m, snow: true }));
      // Later on they go to pieces where they stop, and the pieces fly on.
      const last = Math.max(0, ...rows.keys()), end = rows.get(last)?.find((c) => gap(c, { x: m.to.x + way.x * last, y: m.to.y + way.y * last }) < 0.8);
      if (chunks && end && last > 2) for (let k = 0; k < chunks; k++) f.ball(delay + last * 0.13, ((k + 0.5) / chunks) * Math.PI * 2, { from: end, speed: 4 });
    });
    root(times * beat);
  },
  // Rover: something to fetch. Whoever gets there first has the better of it.
  fetch(f, { time = 2.2 }) {
    const { game, m, later, root } = f, { me } = game;
    const at = pick(game, spots(game, m, me.to, 3, 5).filter((c) => f.mayStand(c, true) && distance(c, m.to) >= 3)) ?? pick(game, spots(game, m, me.to, 2, 5));
    if (!at) return;
    const bone = { type: 'bone', of: m, at, left: time, total: time };
    game.perils.push(bone);
    sound(game, 'roar');
    later(time, () => {
      if (bone.taken) return;
      f.fly(f.landing(at) ?? { ...m.to }, 14, () => {
        if (bone.taken) return;
        bone.taken = true;
        m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.05));
        float(game, position(m), 'crunch', 'heal');
        tell(game, 'Rover gets to the bone first, and looks better for it.');
      });
    });
    root(time + 0.6);
  },
  // Trog Sr.: off to his barrel. If someone is standing on it he runs into them and sits
  // down. If not, a drink mends him, and he belches fire.
  drink(f, { time = 2.6, share = 0.1, balls = 8 }) {
    const { game, m, later, root } = f, at = WAYS[m.kind].barrel;
    if (distance(m.to, at) > 9) return;
    const p = { type: 'barrel', of: m, at: { ...at }, left: time, total: time };
    game.perils.push(p);
    tell(game, 'Trog Sr. licks his lips and looks at his barrel. Get on it!');
    // He can't be waiting on it himself.
    if (distance(m.to, at) === 0) {
      const off = pick(game, round(at, 2).filter((c) => distance(c, at) && f.mayStand(c)));
      if (off) f.fly(off, 9);
    }
    later(time, () => {
      p.taken = true;
      const inWay = (game.me.to.x === at.x && game.me.to.y === at.y) || game.allies.some((a) => alive(a) && a.to.x === at.x && a.to.y === at.y);
      const there = f.landing(at) ?? { ...m.to };
      f.fly(there, Math.max(10, distance(there, m.to) / 0.4), () => {
        if (inWay) { sound(game, 'thud'); tire(game, m, 2.5, 'There’s no getting at the barrel. Trog Sr. sits down and sulks. Now!'); return; }
        const more = Math.min(m.maxHp - m.hp, Math.round(m.maxHp * share));
        m.hp += more;
        float(game, position(m), `+${more}`, 'heal');
        tell(game, 'Trog Sr. has his drink, feels better, and belches fire.');
        const start = game.rng() * Math.PI * 2;
        for (let n = 0; n < balls; n++) f.ball(0.5, start + (n / balls) * Math.PI * 2, { look: 'fire' });
      });
    });
    root(time + 1.2);
  },
  // The Troll King: his wounds close, unless enough new ones are made meanwhile.
  regrow(f, { time = 5, share = 0.16 }) {
    const { game, m, later, root } = f;
    Object.assign(m.plan, { took: 0, breaks: m.maxHp * 0.045 });
    tell(game, 'The Troll King stands still, and his wounds begin to close. Hit him hard!');
    for (let at = 0.5; at <= time; at += 0.5) later(at, () => {
      const more = Math.min(m.maxHp - m.hp, Math.round((m.maxHp * share) / (time * 2)));
      if (more > 0) { m.hp += more; float(game, position(m), `+${more}`, 'heal'); }
      burst(game, position(m), 1.2, 'thorn');
    });
    later(time, () => { delete m.plan.took; delete m.plan.breaks; });
    root(time);
  },
  // The drill sergeant: halt, or march. Whoever doesn't is made to regret it.
  order(f, { times = 1, wait = 1.25, hold = 1.6 }) {
    const { game, m, later, root } = f, { rng } = game;
    for (let n = 0; n < times; n++) later(n * (wait + hold + 0.3), () => {
      game.perils.push({ type: 'order', of: m, word: rng() < 0.5 ? 'HALT!' : 'MARCH!', wait, left: hold, still: 0, last: n === times - 1, wrong: n && m.plan?.wrong });
      sound(game, 'roar');
    });
    root(times * (wait + hold + 0.3));
  },
  // Shelob: egg sacs, that hatch if they are left alone.
  eggs(f, { n = 3 }) {
    const { game, m, root } = f;
    for (let i = 0; i < n && things(game, m, 'eggsac').length < 4; i++) { const at = pick(game, spots(game, m, game.me.to, 2, 5)); if (at) put(game, m, 'eggsac', at, { ripe: 9 + i * 1.5 }); }
    tell(game, 'Shelob leaves egg sacs behind. Break them before they hatch.');
    root(0.8);
  },
  // The king lurker: arms come up round the hero.
  arms(f, { n = 2 }) {
    const { game, m, root } = f;
    for (let i = 0; i < n && things(game, m, 'lurkerarm').length < 4; i++) { const at = pick(game, spots(game, m, game.me.to, 2, 2).filter((c) => gap(c, game.me.to) < 2.5)); if (at) put(game, m, 'lurkerarm', at, { special: 1 + i * 0.7 }); }
    root(0.8);
  },
  // The ice dragon: blocks of ice fall, and then her breath takes everything
  // that isn't in the shelter of one.
  whiteout(f, { blocks = 3, delay = 2.7, power = 3 }) {
    const { about, game, m, later, mark, root } = f, { me, world } = game;
    const aim = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x), used = [];
    for (let i = 0; i < blocks; i++) {
      const turn = aim + [0.7, -0.9, Math.PI][i % 3] + (game.rng() - 0.5) * 0.4;
      const want = { x: Math.round(m.to.x + Math.cos(turn) * 2.6), y: Math.round(m.to.y + Math.sin(turn) * 2.6) };
      const at = round(want, 1).filter((c) => distance(c, m.to) >= 2 && free(game, m, c) && world.sees(m.to.x, m.to.y, c.x, c.y) && used.every((o) => distance(o, c) >= 2)).sort((a, b) => gap(a, want) - gap(b, want))[0];
      if (at) used.push(at);
    }
    for (const at of used) mark([at], 0.8, 1.2, 'ice', { stuns: 0, slows: false });
    later(0.82, () => {
      for (const at of used) if (free(game, m, at)) put(game, m, 'iceblock', at);
      const blocked = things(game, m, 'iceblock').map((s) => s.to);
      const shade = (c) => blocked.some((b) => {
        const bx = b.x - m.to.x, by = b.y - m.to.y, far = Math.hypot(bx, by), cx = c.x - m.to.x, cy = c.y - m.to.y;
        return (cx * bx + cy * by) / far > far + 0.4 && (cx * bx + cy * by) / far < far + 3.5 && Math.abs(cx * by - cy * bx) / far <= 0.95;
      });
      const seen = new Map([...round(m.to, 9).filter((c) => world.sees(m.to.x, m.to.y, c.x, c.y)), ...about(me.to, 5)].map((c) => [world.key(c.x, c.y), c]));
      const cells = [...seen.values()];
      let lee = shade;
      if (!cells.some((c) => shade(c) && free(game, m, c) && distance(c, me.to) <= 5 && world.sees(me.to.x, me.to.y, c.x, c.y))) {
        const at = pick(game, spots(game, m, me.to, 2, 3)) ?? me.to;
        lee = (c) => shade(c) || distance(c, at) <= 1;
        game.pools.push({ ...at, left: delay, of: m });
      }
      tell(game, 'The ice dragon draws in the cold. Get behind the ice!');
      mark(cells.filter((c) => !lee(c)), delay, power, 'ice', { stuns: 0 });
      later(delay + 0.05, () => clear(game, m, 'iceblock'));
    });
    root(0.9 + delay);
  },
  // The Titan: boulders, that lie where they fell.
  boulders(f, { n = 3, delay = 1.3, power = 1.6 }) {
    const { about, game, m, later, mark, root } = f;
    for (let i = 0; i < n; i++) later(i * 0.25, () => {
      const at = i ? pick(game, spots(game, m, game.me.to, 2, 4)) : { ...game.me.to };
      if (!at) return;
      mark(about(at, 1), delay, power, 'steel', { stuns: 0, slows: false });
      later(delay + 0.02, () => { if (free(game, m, at) && things(game, m, 'boulder').length < 6) put(game, m, 'boulder', at); });
    });
    root(delay * 0.8);
  },
  // Odrun: a little of his health back, for as long as he has his heart.
  transfuse({ game, m, later, root }, { time = 1.5, share = 0.05 }) {
    const heart = things(game, m, 'jarheart')[0];
    for (let at = 0; at < time; at += 0.5) later(at, () => { if (alive(heart)) game.events.push({ type: 'streak', from: position(heart), to: position(m), look: 'curse' }); });
    later(time, () => {
      if (!alive(heart)) return;
      const more = Math.min(m.maxHp - m.hp, Math.round(m.maxHp * share));
      m.hp += more;
      if (more) float(game, position(m), `+${more}`, 'heal');
      sound(game, 'heal');
    });
    root(time);
  },
  // Odrun: the jars he lost are filled again, once.
  rejar(f) {
    const { game, m, root } = f, standing = things(game, m).map((s) => s.kind);
    setJars(game, m, WAYS.odrun.jars.filter((k) => !standing.includes(k)));
    root(0.8);
  },
  // Lucy: a bolt that can't be outrun, only led into a spire.
  bolt(f, { time = 3.8 }) {
    const { game, m, root } = f, { me } = game;
    for (let n = things(game, m, 'spire').length; n < 3; n++) { const at = pick(game, spots(game, m, n ? m.home : me.to, 3, n ? 6 : 4).filter((c) => things(game, m, 'spire').every((s) => distance(s.to, c) >= 3))); if (at) put(game, m, 'spire', at); }
    if (!things(game, m, 'spire').some((s) => distance(s.to, me.to) <= 6)) { const at = pick(game, spots(game, m, me.to, 3, 4)); if (at) put(game, m, 'spire', at); }
    game.perils.push({ type: 'bolt', of: m, left: time, total: time });
    tell(game, 'Your hair stands on end. Lead the bolt into a spire!');
    root(0.8);
  },
  // Thessk: the sand runs towards its mouth, and the hero with it.
  sinkhole(f, { times = 7, beat = 0.85, tired = 3.5 }) {
    const { about, game, m, later, mark, root } = f, { me } = game;
    tell(game, 'The sand runs towards Thessk’s mouth. Keep walking away from it!');
    for (let n = 0; n < times; n++) later(0.8 + n * beat, () => {
      burst(game, position(m), 1 + (n % 3), 'steel');
      if (!me.shoved && distance(me.to, m.to) > 1 && distance(me.to, m.to) < 9) shove(game, { x: 2 * me.to.x - m.to.x, y: 2 * me.to.y - m.to.y }, 1);
      if (n % 2 === 0) mark(about(m.to, 2), 1.3, 1.5, 'steel', { stuns: 0, slows: false });
    });
    const end = 0.8 + times * beat + 0.4;
    later(end, () => tire(game, m, tired));
    root(end);
  },
  // Ismerai: whatever strikes the mirror strikes back.
  mirror(f, { delay = 0.9, time = 2.6 }) {
    const { game, m, later, root } = f;
    tell(game, 'Ismerai turns to glass. Don’t strike her!');
    m.glass = delay;
    later(delay, () => { m.mirror = 1; });
    later(delay + time, () => { m.mirror = 0; burst(game, position(m), 1.2, 'holy'); });
    root(delay + time);
  },
  // The Hollow Sun: dark, with one patch of light that wanders. Or light, that comes after the hero.
  dusk({ game, m, root }, { time = 8 }) {
    const { me } = game, at = pick(game, spots(game, m, me.to, 2, 3)) ?? me.to;
    game.perils.push({ type: 'dusk', of: m, at: { ...at }, r: 1.9, left: time, wait: 1.7, tick: 0 });
    tell(game, 'The Hollow Sun goes out. Stay in the light that is left!');
    root(1);
  },
  noon({ game, m, root }, { time = 7, speed = 2.6 }) {
    const { me } = game, at = pick(game, spots(game, m, me.to, 4, 6)) ?? m.to;
    game.perils.push({ type: 'noon', of: m, at: { ...at }, r: 1.6, left: time, wait: 1, tick: 0, speed });
    tell(game, 'The Hollow Sun opens its eye, and noon comes after you. Keep out of the light!');
    root(1);
  },
};

// ---- what hangs over the hero in the meantime ----

// A blade reaches `r` from its middle, hurts again after `again` seconds, and stays
// within `roams` squares of where its master stands guard.
const SAW = { r: 0.62, again: 0.9, roams: 6 };
const PERILS = {
  // Only to be seen: its marks do the hitting.
  hammer(game, p, dt) {
    if (p.goal) drift(p, p.goal, 26 * dt);
    return (p.left -= dt) > 0 && !(p.left < 0.55 && gap(p.at, p.of.to) < 0.2);
  },
  saw(game, p, dt, at) {
    if ((p.wait -= dt) > 0) return true;
    const { speed, power } = WAYS[p.of.kind].saws, { home } = p.of, step = speed * dt;
    const shut = (x, y) => { const c = { x: Math.round(x), y: Math.round(y) }; return !game.world.open(c.x, c.y) || distance(c, home) > SAW.roams; };
    const lead = (v) => Math.sign(v) * 0.3;
    const offX = shut(p.at.x + p.way.x * step + lead(p.way.x), p.at.y), offY = shut(p.at.x, p.at.y + p.way.y * step + lead(p.way.y));
    if (offX || offY) {
      // Off the wall at a slant of its own, so that no two rounds of the room are the same.
      const turn = Math.atan2(offY ? -p.way.y : p.way.y, offX ? -p.way.x : p.way.x) + (game.rng() - 0.5) * 0.7;
      const x = Math.cos(turn), y = Math.sin(turn);
      p.way = { x: offX ? -Math.sign(p.way.x) * Math.abs(x) : x, y: offY ? -Math.sign(p.way.y) * Math.abs(y) : y };
    } else if (shut(p.at.x + p.way.x * step, p.at.y + p.way.y * step)) p.way = { x: -p.way.x, y: -p.way.y };
    else { p.at.x += p.way.x * step; p.at.y += p.way.y * step; }
    p.tick = Math.max(0, p.tick - dt);
    if (!p.tick && gap(at, p.at) < SAW.r) {
      p.tick = SAW.again;
      burst(game, at, 0.6, 'steel');
      hurtHero(game, might(p.of, power), 'a spinning blade', 'steel');
    }
    return true;
  },
  dusk(game, p, dt, at) {
    if (p.wait <= 0) {
      if (!p.goal || gap(p.at, p.goal) < 0.2) p.goal = pick(game, round({ x: Math.round(p.at.x), y: Math.round(p.at.y) }, 4).filter((c) => distance(c, p.at) >= 2 && distance(c, p.of.to) >= 1 && distance(c, p.of.to) <= 2 && game.world.open(c.x, c.y) && game.world.sees(Math.round(p.at.x), Math.round(p.at.y), c.x, c.y)));
      if (p.goal) drift(p, p.goal, 1.3 * dt);
    }
    return scorch(game, p, dt, gap(at, p.at) > p.r + 0.3, 'dark');
  },
  noon(game, p, dt, at) {
    if (p.wait <= 0) drift(p, at, p.speed * dt);
    if (scorch(game, p, dt, gap(at, p.at) < p.r, 'fire')) return true;
    if (!p.burnt) tire(game, p.of, 3, 'Noon goes by and hasn’t caught you. The Hollow Sun blinks. Now!');
    return false;
  },
  bolt(game, p, dt, at) {
    p.left -= dt;
    if (p.left > 0) return true;
    const { of: m } = p, spire = things(game, m, 'spire').find((s) => distance(s.to, game.me.to) <= 1);
    sound(game, 'lightning');
    burst(game, at, 1.6, 'lightning');
    if (spire) {
      spire.hp = 0;
      game.events.push({ type: 'streak', from: position(spire), to: position(m), look: 'lightning' });
      burst(game, position(m), 1.6, 'lightning');
      tire(game, m, 3, 'The spire takes the bolt, and gives it back to Lucy. Now!');
    } else if (hurtHero(game, might(m, 2.4), called(kindOf(m)), 'lightning') !== false && !game.over) stunHero(game, 1);
    return false;
  },
  order(game, p, dt) {
    const { me, hero } = game, { of: m } = p;
    if ((p.wait -= dt) > 0) return true;
    p.left -= dt;
    const held = me.stun > 0 || me.shoved || hero.status.net;
    p.still = isMoving(me) || held ? 0 : p.still + dt;
    if (!held && (p.word === 'HALT!' ? isMoving(me) : p.still > 0.5)) {
      if (m.plan) m.plan.wrong = true;
      burst(game, position(me), 1, 'steel');
      sound(game, 'thud');
      tell(game, p.word === 'HALT!' ? '“I said HALT!”' : '“I said MARCH!”');
      hurtHero(game, might(m, 1.7), called(kindOf(m)), 'steel');
      return false;
    }
    if (p.left > 0) return true;
    float(game, position(me), 'yes, sir', 'heal');
    if (p.last && !p.wrong && !m.plan?.wrong) tire(game, m, 2.5, 'The drill sergeant finds nothing to shout about. Now!');
    return false;
  },
  // Only to be seen: his move looks who is on it.
  barrel(game, p, dt) { return (p.left -= dt) > -1 && !p.taken; },
  bone(game, p, dt) {
    if (p.taken) return false;
    if (game.me.to.x === p.at.x && game.me.to.y === p.at.y) {
      p.taken = true;
      const { of: m } = p;
      if (m.plan) m.plan = null;
      if (m.flight) { m.flight = 0; place(m, m.to); }
      m.special = 4;
      tire(game, m, 3.5, 'You have the bone. Rover sits down and looks at it. Now!');
      return false;
    }
    p.left -= dt;
    return p.left > -2;
  },
  cold(game, p, dt, at) {
    const { me } = game, warm = p.fires.some((c) => gap(at, c) < 1.6), was = p.chill;
    p.chill = Math.max(0, p.chill + (warm ? -dt / 1.6 : dt / 11));
    if (was < 0.7 && p.chill >= 0.7) tell(game, 'You’re freezing. Get to a fire!');
    if (p.chill >= 1) {
      p.chill = 0.45;
      burst(game, position(me), 1.2, 'ice');
      sound(game, 'ice');
      if (hurtHero(game, might(p.of, 1.7), 'the cold of Mama’s winter', 'ice') !== false && !game.over) stunHero(game, 1);
    }
    if ((p.next -= dt) <= 0 && p.fires.length) {
      p.next = 10;
      const near = [...p.fires].sort((a, b) => gap(a, at) - gap(b, at))[0];
      const to = pick(game, spots(game, p.of, p.of.home, 3, 6).filter((c) => p.fires.every((o) => distance(o, c) >= 4)));
      if (to) {
        burst(game, near, 1, 'ice');
        burst(game, to, 1, 'fire');
        p.fires = [...p.fires.filter((c) => c !== near), to];
        tell(game, 'Mama beats out a fire. Another one catches.');
      }
    }
    return true;
  },
};
function drift(p, to, step) {
  const far = gap(p.at, to);
  if (far <= step) p.at = { x: to.x, y: to.y };
  else { p.at.x += ((to.x - p.at.x) / far) * step; p.at.y += ((to.y - p.at.y) / far) * step; }
}
function scorch(game, p, dt, struck, look) {
  if (p.wait > 0) { p.wait -= dt; return true; }
  p.tick = Math.max(0, p.tick - dt);
  if (struck && !p.tick) { p.tick = 0.6; p.burnt = true; hurtHero(game, might(p.of, 0.55), called(kindOf(p.of)), look); }
  return (p.left -= dt) > 0;
}
export function perils(game, dt) {
  if (!game.perils.length) return;
  const at = position(game.me);
  for (const p of [...game.perils]) {
    p.age = (p.age ?? 0) + dt;
    if (!alive(p.of) || p.of.state !== 'hunt' || game.over || !PERILS[p.type](game, p, dt, at)) p.over = true;
  }
  game.perils = game.perils.filter((p) => !p.over);
}
