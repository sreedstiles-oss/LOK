// The hunter: a bow or a crossbow, and two animals. One stands in front, the other
// strikes from a distance, and at levels 10, 20, 30 and 40 stronger ones take their places.
//
// The class, its animals and what each skill does are Reed's: so many arrows by the skill
// with the bow, volleys all round, an arrow through four squares, the shot that has to be
// drawn, three seconds in which whatever is thrown flies back, and 120% of all health in
// 20 seconds, the animals' too. ESTIMATE: damage, costs and the waits he didn't name.

import { alive, float, heal, heroStrike, hurt, isVisible, kindOf, lineTo, near, sound, stun } from './combat.js';
import { CREATURES, gather, join } from './allies.js';
import { skillLevel, weaponDamage } from './hero.js';
import { position } from './movement.js';
import { distance } from './world.js';

const say = (game, text, tone) => game.events.push({ type: 'log', text, tone });
const TIERS = [[3, 'cat', 'monkey'], [10, 'puma', 'macaw'], [20, 'tiger', 'raven'], [30, 'bear', 'eagle'], [40, 'stormbear', 'fireeagle']];
export const petsOf = (level) => TIERS.findLast(([from]) => level >= from).slice(1);
// Reed's: one that fell can be called back at any time, by standing still for 6 seconds on
// the clock without being hit. At the normal pace that is 4.8 of these, see RECALL in sim.js.
export const CALLING = 4.8;
export const fallenOf = (game) => (game.hero.cls === 'hunter' ? petsOf(game.hero.level).filter((id) => !game.allies.some((a) => a.ally === id)) : []);

// Every moment. The first two are there from the start, and those of a higher level take over by themselves.
export function hunt(game, dt, mayStand) {
  const { hero } = game;
  if (hero.cls !== 'hunter') return;
  const pets = petsOf(hero.level);
  if (!hero.pack) for (const id of pets) join(game, id);
  else if (hero.pack !== pets[0]) {
    for (const id of pets) {
      const old = game.allies.find((a) => CREATURES[a.ally].role === CREATURES[id].role);
      if (old) game.allies = game.allies.filter((a) => a !== old);
      for (const m of game.monsters) if (m.prey === old) m.prey = null;
      const a = join(game, id);
      game.events.push({ type: 'burst', x: a.to.x, y: a.to.y, radius: 0.9, look: 'holy' });
    }
    const [tank, other] = pets.map((id) => CREATURES[id].name.toLowerCase());
    game.events.push({ type: 'toast', title: 'New companions', text: `Your old friends go home, and a ${tank} and ${/^[aeiou]/.test(other) ? 'an' : 'a'} ${other} come out of the trees instead.` });
  }
  hero.pack = pets[0];
  for (const v of game.volleys ?? []) if ((v.left -= dt) <= 0) v.fire();
  if (game.volleys) game.volleys = game.volleys.filter((v) => v.left > 0);
  draw(game, dt, mayStand);
}
// One of them is down.
export function fallen(game, a) {
  say(game, `Your ${CREATURES[a.ally].name.toLowerCase()} is hurt too badly and runs off. Resummon pets brings it back.`, 'bad');
}
// The call has been heard.
export function comeBack(game) {
  const back = fallenOf(game);
  for (const id of back) {
    const { to } = join(game, id);
    game.events.push({ type: 'burst', x: to.x, y: to.y, radius: 0.8, look: 'holy' });
  }
  sound(game, 'force');
  if (back.length) say(game, `Your ${back.map((id) => CREATURES[id].name.toLowerCase()).join(' and ')} ${back.length > 1 ? 'are' : 'is'} back.`, 'good');
}

// ---- arrows ----

const grown = (hero, levels) => levels.filter((n) => skillLevel(hero, 'bow') >= n).length;
// A slow crossbow's bolts are heavier, so an ability's count for less.
const even = (hero) => 1.2 / hero.weapon.interval;
const later = (game, left, fire) => { if (left > 0) (game.volleys ??= []).push({ left, fire }); else fire(); };
const hunted = (game, reach) => near(game, game.me.to, reach).filter((m) => isVisible(game, m) && m.state === 'hunt')
  .sort((p, q) => distance(p.to, game.me.to) - distance(q.to, game.me.to));

// ---- the drawn shot ----

const LEAN = { reach: 5, wide: 1 }; // how far it carries everyone, and half of how wide it is
export const DRAWING = 0.25; // what is left of the walk meanwhile
function draw(game, dt, mayStand) {
  const d = game.drawing;
  if (!d) return;
  if (alive(d.target)) d.at = { ...d.target.to };
  d.left -= dt;
  if (d.left > 0 || game.me.stun > 0) return;
  game.drawing = null;
  loose(game, d, mayStand);
}
function loose(game, { ability, at }, mayStand) {
  const { hero, me, world } = game, from = { ...me.to }, turn = Math.atan2(at.y - from.y, at.x - from.x);
  const ux = Math.cos(turn), uy = Math.sin(turn);
  const along = (c) => (c.x - from.x) * ux + (c.y - from.y) * uy, aside = (c) => (c.y - from.y) * ux - (c.x - from.x) * uy;
  // Two squares wide, on whichever side more of them stand.
  const within = (side) => game.monsters.filter((m) => alive(m) && !m.under && along(m.to) > 0.4 && along(m.to) <= LEAN.reach + 0.5 && Math.abs(aside(m.to) - side * 0.5) < LEAN.wide
    && world.sees(from.x, from.y, m.to.x, m.to.y, game.doors));
  const [side, foes] = [1, -1].map((s) => [s, within(s)]).sort((p, q) => q[1].length - p[1].length)[0];
  const start = { x: from.x - uy * side * 0.5, y: from.y + ux * side * 0.5 };
  game.events.push({ type: 'lance', from: start, to: { x: start.x + ux * LEAN.reach, y: start.y + uy * LEAN.reach } });
  sound(game, 'boom');
  sound(game, 'arrow');
  for (const m of foes.sort((p, q) => along(q.to) - along(p.to))) {
    if (kindOf(m).speed && !m.flight) {
      const { off, ...was } = m, begin = position(was), can = mayStand(m);
      for (let n = 0; n < LEAN.reach && along(m.to) < LEAN.reach - 0.4; n++) {
        const { x, y } = m.to, way = [0, 1, -1].map((k) => ({ dx: Math.round(Math.cos(turn + (k * Math.PI) / 4)), dy: Math.round(Math.sin(turn + (k * Math.PI) / 4)) }))
          .find(({ dx, dy }) => world.canStep(x, y, dx, dy) && can(x + dx, y + dy));
        if (!way) break;
        Object.assign(m, { from: begin, to: { x: x + way.dx, y: y + way.dy }, t: 0, pushed: true, dash: 0, rush: 0, way: null });
      }
    }
    heroStrike(game, m, ability.power * even(hero), hero.weapon, true, true);
  }
  game.swing = Math.max(game.swing, 0.3);
}

// ---- what flies back ----

// Whether a hunter's reflexes send something back at `m`. It does what it would have done to
// the hero, or most of what an arrow would, whichever is more.
export function repel(game, m, damage, look, from) {
  const { hero, me } = game;
  if (!hero.status.reflex || !m) return false;
  const { min, max } = weaponDamage(hero);
  float(game, me, 'sent back', 'heal');
  sound(game, 'force');
  const at = from ? { ...from } : position(me);
  if (alive(m)) (game.flames ??= []).push({ from: at, at: { ...at }, target: m, look: look ?? 'arrow', speed: 15, land: () => { if (alive(m)) hurt(game, m, Math.max(damage, ((min + max) / 2) * 0.8), 'big'); } });
  return true;
}

export const REGEN = { time: 20, share: 1.2 };
// One second's worth.
export function mendAll(game) {
  const { hero } = game, share = REGEN.share / REGEN.time;
  if (hero.hp < hero.maxHp) heal(game, hero.maxHp * share);
  for (const a of game.allies) {
    if (a.hp >= a.maxHp) continue;
    a.hp = Math.min(a.maxHp, a.hp + a.maxHp * share);
    float(game, a, `+${Math.round(a.maxHp * share)}`, 'heal');
  }
}

// Why one of these can't be done now, or null.
export function hinders(game, ability) {
  const { hero } = game;
  if (ability.bow && hero.weapon.skill !== 'bow') return 'You need a bow or a crossbow in your hands.';
  if (game.drawing) return 'You’re drawing the bow.';
  if (ability.kind === 'circle' && !near(game, game.me.to, ability.range).some((m) => !m.under)) return 'No one is close enough.';
  if (ability.kind === 'whistle' && !game.allies.length) return 'Both are down. Resummon pets brings them back.';
  if (ability.kind === 'callback') {
    if (game.casting?.pets) return 'You’re calling them already.';
    if (!fallenOf(game).length) return 'Both your animals are with you.';
    if (hero.status.net) return 'The net holds you.';
  }
  return null;
}

export const HUNT = {
  arrows(game, a, target) {
    const { hero } = game, count = 1 + grown(hero, a.more), w = hero.weapon;
    const one = (i) => {
      const m = alive(target) ? target : hunted(game, w.range)[0];
      if (!m) return;
      const from = position(game.me), turn = Math.atan2(m.to.y - from.y, m.to.x - from.x) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35;
      sound(game, 'arrow');
      (game.flames ??= []).push({ from, at: { x: from.x + Math.cos(turn) * 0.6, y: from.y + Math.sin(turn) * 0.6 }, target: m, look: 'arrow', speed: 17,
        land: () => { if (alive(m) && !m.under) heroStrike(game, m, (i ? a.extra : a.power) * even(hero), w, false, true); } });
    };
    for (let i = 0; i < count; i++) later(game, i * 0.08, () => one(i));
    game.swing = Math.max(game.swing, 0.4);
  },
  // Through the first foe on the line and the three squares behind it.
  pierce(game, a, target) {
    const { hero, me } = game, w = hero.weapon, line = lineTo(game, target, w.range + a.through);
    const on = (c) => game.monsters.find((m) => alive(m) && !m.under && m.to.x === c.x && m.to.y === c.y);
    const first = line.findIndex(on), cells = line.slice(first < 0 ? 0 : first, (first < 0 ? 0 : first) + a.through);
    const end = cells.at(-1) ?? target.to;
    game.events.push({ type: 'streak', from: position(me), to: end, look: 'arrow' }, { type: 'streak', from: position(me), to: end, look: 'force' });
    sound(game, 'arrow');
    for (const m of new Set(cells.map(on).filter(Boolean))) {
      if (!heroStrike(game, m, a.power * even(hero), w, false, true) || !alive(m)) continue;
      stun(game, m, a.time);
      m.stun = Math.max(m.stun, a.time); // bosses too, for all of it
      float(game, m, 'stunned', 'spell');
    }
    game.swing = Math.max(game.swing, 0.4);
  },
  // Sixteen arrows a volley. A volley hits each foe once, with the first of them that gets there.
  circle(game, a) {
    const { hero } = game, w = hero.weapon, N = 16;
    const volley = (v) => {
      const from = position(game.me), struck = new Set();
      sound(game, 'arrow');
      for (let i = 0; i < N; i++) {
        const turn = ((i + (v % 2) / 2) / N) * 2 * Math.PI;
        (game.flames ??= []).push({ from, at: { ...from }, way: { x: Math.cos(turn), y: Math.sin(turn) }, look: 'arrow', speed: 14, range: a.range + 0.5, struck, stops: true,
          ours: (m) => heroStrike(game, m, a.power * even(hero), w, false, true) });
      }
    };
    for (let v = 0; v < 1 + grown(hero, a.more); v++) later(game, v * 0.25, () => volley(v));
    game.swing = Math.max(game.swing, 0.4);
  },
  charge(game, a, target) {
    game.drawing = { ability: a, target, at: { ...target.to }, left: a.time, total: a.time };
    sound(game, 'door');
  },
  whistle(game) {
    gather(game);
    for (const a of game.allies) game.events.push({ type: 'burst', x: a.to.x, y: a.to.y, radius: 0.8, look: 'holy' });
    sound(game, 'force');
  },
  // `cast` in sim.js does the rest.
  callback(game) {
    Object.assign(game, { path: [], order: null, casting: { left: CALLING, total: CALLING, pets: true } });
    game.events.push({ type: 'cast' });
    sound(game, 'holy');
    say(game, 'You call for them. Stand still.');
  },
  regen(game, a) {
    game.hero.status.regen = a.time; // `clocks` in sim.js does the rest
    game.events.push({ type: 'burst', ...position(game.me), radius: 1, look: 'thorn' });
    sound(game, 'heal');
  },
};
