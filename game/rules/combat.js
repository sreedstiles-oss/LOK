// Blows, spells and their effects, for both sides.

import { addToBag, attackRating, classOf, doubled, gainXp, gateOf, guardOf, practise, refresh, shortXp, skillLevel, weaponDamage, xpFor } from './hero.js';
import { SKILLS } from './classes.js';
import { info, make, mods } from './items.js';
import { note, noteBlow, passed } from './deeds.js';
import { fellWith, hardGem, isStone, trialOf } from './trials.js';
import { earned, floorOf, hardKind } from './hard.js';
import { spoils } from './loot.js';
import { MONSTERS, base, called } from './monsters.js';
import { mover, position } from './movement.js';
import { landAt, landTitle } from './places.js';
import { distance, DIRS } from './world.js';
import { PACT, balks, mendPets } from './allies.js';
import { HUNT, hinders, repel } from './hunter.js';
import { toll } from './ways.js';
import { GAZE, PROCS, beat, count, due, lodge, lampLight } from './procs.js';

const between = (rng, min, max) => min + rng() * (max - min);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// `hard` is the level a creature has been raised to, in a land on Hard.
export const kindOf = (m) => (m.hard ? hardKind(m.kind, m.hard) : MONSTERS[m.kind]);
export const alive = (m) => m && m.hp > 0;

// What a cure ends: poison, slowed legs and a spider's net.
const AILS = ['poison', 'slow', 'drag', 'net'];
export const ailing = ({ status }) => AILS.some((k) => status[k] > 0);
// What is left of the hero's walk: `slow` takes 70% of it, and `drag`, from the lesser venom of Oakvael, half.
export const legs = ({ status }) => (status.slow > 0 ? 0.3 : status.drag > 0 ? 0.5 : 1);
// For a moment afterwards none of them takes hold again.
export const IMMUNE = 3;
export function cure(hero) {
  for (const k of AILS) delete hero.status[k];
  hero.status.immune = IMMUNE;
}
// Ends only as many of them as `count`, the worst first, and they can come back.
function relieve(hero, count) {
  for (const k of AILS.filter((k) => hero.status[k] > 0).slice(0, count)) delete hero.status[k];
}

const say = (game, text, tone, tail) => game.events.push({ type: 'log', text, tone, tail });
export const sound = (game, name) => game.events.push({ type: 'sound', name });
export const float = (game, who, text, tone) => game.events.push({ type: 'float', ...position(who), text, tone });

// ---- the hero strikes ----

export function heroHitChance(game, m, w = game.hero.weapon) {
  const { hero } = game;
  const bonus = m.stun > 0 ? 6 : 0;
  return clamp(0.8 + (attackRating(hero, w) + bonus - kindOf(m).level - kindOf(m).def * 1.5) * 0.035, 0.2, 0.97);
}

// ESTIMATE: in the original, the wrong weapon did nothing at all.
const GLANCES = 0.35;
export const NEEDS = {
  glow: 'It takes a weapon that glows blue, one of +3 or better, or magic.',
  silver: 'It takes silver, or magic.',
};

// Out of the shadows. Only now does the time begin until the hero can hide again.
export function unhide(hero) {
  delete hero.status.hidden;
  const hide = classOf(hero).abilities.find((a) => a.status === 'hidden');
  if (hide) hero.cooldowns[hide.id] = hide.cooldown;
}

// The first blow out of the shadows never misses, and what it does goes by the
// weapon. ESTIMATE: all of it. `stun` is in seconds, and less for bosses.
const AMBUSH = { dagger: { power: 4 }, mace: { power: 3, stun: 2.5 } };
const CRITICAL = { odds: 0.06, power: 1.8, reload: 0.25 };

// What a coated weapon does. An arrow is worth two doses and slows. Up close
// each hit adds a dose, up to three. ESTIMATE: all of it.
export const VENOM = { time: 4, doses: 3, slow: 0.5, slowBoss: 0.8 };
function poison(game, m, w) {
  const { hero } = game;
  if (!dose(game, m, w.kind === 'bow')) { float(game, m, 'immune', 'miss'); return; }
  if (--hero.coats <= 0) delete hero.status.venom;
}
function dose(game, m, arrow) {
  const { hero } = game;
  if (kindOf(m).undead) return false;
  const doses = Math.min(VENOM.doses, Math.max(arrow ? 2 : 1, (m.poison?.doses ?? 0) + (arrow ? 0 : 1)));
  m.poison = { doses, dps: doses * (0.5 + hero.level * 0.4), left: VENOM.time, tick: m.poison?.tick ?? 0 };
  if (arrow) m.slowed = VENOM.time;
  return true;
}

// What boss gear does besides. ESTIMATE: all of it. Fire is as much as a good blow at
// the hero's level, and lightning less, but it jumps on. Ice slows, and a
// crushing blow stuns, for so many seconds.
const LEECH = 0.02; // the most of the hero's health that a single blow gives back
const FROST = 3, CRUSH = 1.2, JUMPS = 2;
const GEAR = {
  flame: (game, m) => throwAt(game, m, 'fire', 13, 2, 3),
  spark: (game, m) => {
    throwAt(game, m, 'lightning', 20, 1.6, 2.6);
    for (const n of hunters(game, m.to, 3).filter((o) => o !== m).slice(0, JUMPS)) throwAt(game, n, 'lightning', 20, 1, 1.6, m);
  },
  frost: (game, m) => throwAt(game, m, 'ice', 13, 1.4, 2.2, game.me, () => { m.slowed = Math.max(m.slowed ?? 0, FROST); }),
  crush: (game, m) => {
    sound(game, 'thud');
    hurt(game, m, game.hero.level * between(game.rng, 1.4, 2.2), 'big');
    if (alive(m)) stun(game, m, CRUSH);
  },
  // As a coated weapon does, but it needs no coating, and slows.
  venom: (game, m) => { if (dose(game, m, false)) m.slowed = Math.max(m.slowed ?? 0, FROST); },
  twin: (game, m) => {
    game.events.push({ type: 'swing', from: position(game.me), to: position(m) });
    hurt(game, m, game.hero.level * between(game.rng, 1.8, 2.8), 'big');
  },
};
// What bracers and leggings do when the hero is hit up close, killed someone, or is
// in a bad way. ESTIMATE: all of it.
const WEB = 2, SHAKE = 1;
const ANSWERS = {
  chill: (game, m) => { m.slowed = Math.max(m.slowed ?? 0, FROST); float(game, m, 'slowed', 'spell'); },
  barbs: (game, m) => { dose(game, m, true); },
  web: (game, m) => { sound(game, 'net'); stun(game, m, WEB); float(game, m, 'stuck', 'spell'); },
  quake: (game) => {
    sound(game, 'boom');
    game.events.push({ type: 'burst', ...position(game.me), radius: 1.5, look: 'steel' });
    for (const m of hunters(game, game.me.to, 1)) { hurt(game, m, game.hero.level * between(game.rng, 1.2, 2), 'big'); if (alive(m)) stun(game, m, SHAKE); }
  },
};
function answer(game, m) {
  for (const [k, effect] of Object.entries(ANSWERS)) if (game.hero[k] && alive(m) && game.rng() * 100 < game.hero[k]) effect(game, m);
}
const STORM = { reach: 5, bolts: 3 };
function thunder(game, m) {
  if (!game.hero.thunder || game.rng() * 100 >= game.hero.thunder) return;
  for (const n of hunters(game, m.to, STORM.reach).filter((o) => o !== m && !kindOf(o).lightningproof).slice(0, STORM.bolts)) throwAt(game, n, 'lightning', 20, 2.5, 4, m);
}
// Called at every step: health that comes back in need, and the heat of the Hollow Sun.
const LOW = 0.5, MEND = { below: 1 / 3, every: 60 };
export function outlast(game, dt) {
  const { hero } = game;
  if (game.over || hero.hp <= 0) return;
  due(game, dt);
  if (hero.regrow && hero.hp < hero.maxHp * LOW) mendHero(game, Math.min(hero.maxHp * LOW - hero.hp, dt * hero.maxHp * hero.regrow / 100));
  if (hero.mend && hero.hp < hero.maxHp * MEND.below && !(game.time < game.mended)) {
    game.mended = game.time + MEND.every;
    const back = Math.round(hero.maxHp * hero.mend / 100);
    mendHero(game, back, true);
    say(game, 'The bandage pulls tight, and the worst of it closes.', 'good');
  }
  if (!hero.scorch) return;
  game.scorch = (game.scorch ?? 0) + dt;
  if (game.scorch < 1) return;
  game.scorch = 0;
  for (const m of hunters(game, game.me.to, 1)) if (!kindOf(m).fireproof) hurt(game, m, hero.scorch, 'spell');
}
const PROOF = { flame: 'fireproof', spark: 'lightningproof', frost: 'iceproof' };
// A shot from the hero's gear, and not from the hero: so many times their level in damage.
export function throwAt(game, target, look, speed, low, high, from = game.me, then, icon) {
  sound(game, look);
  // The list of shots may be being gone through just now, so these start after it.
  (game.flames ??= []).push({ from: position(from), at: position(from), target, look, speed, ...(icon && { icon }), land: () => { hurt(game, target, game.hero.level * between(game.rng, low, high), 'spell'); if (alive(target)) then?.(); } });
}
export const hunters = (game, at, reach) => near(game, at, reach).filter((o) => alive(o) && !o.under && o.state === 'hunt');
// Rolls for each effect the hero's gear has, after a blow or a bolt at `m`.
function bear(game, m) {
  const { hero, rng } = game;
  for (const [k, effect] of Object.entries(GEAR)) if (hero[k] && alive(m) && !kindOf(m)[PROOF[k]] && rng() * 100 < hero[k]) effect(game, m);
  for (const [k, effect] of Object.entries(PROCS)) if (hero[k] && alive(m) && rng() * 100 < hero[k]) effect(game, m);
  if (alive(m)) count(game, m);
  lampLight(game);
  lodge(game, m);
}
// Something goes off around `at`, who or whatever that is.
export function bang(game, at, radius, look) {
  sound(game, look === 'ice' ? 'ice' : 'boom');
  game.events.push({ type: 'burst', ...position(at), radius, look });
}

// What a weapon does to `m`, by what each is made of.
function bite(game, m, w, power) {
  const { hero, rng } = game, kind = kindOf(m), d = weaponDamage(hero, w);
  let damage = between(rng, d.min, d.max) * power;
  if (hero.status.strength) damage = damage * 1.3 + 2;
  if (kind.bones && !w.blunt && !w.silver && (w.skill === 'dagger' || w.skill === 'bow')) damage *= 0.4;
  if (kind.undead && w.silver) damage *= 1.4;
  if (kind.needs && !w[kind.needs]) {
    damage *= GLANCES;
    if (!(m.told > game.time)) { m.told = game.time + 8; say(game, `Your ${w.name.toLowerCase()} barely bites. ${NEEDS[kind.needs]}`, 'bad'); }
  }
  return w.bane === m.kind ? damage * 1.5 : damage;
}

// Damage from one weapon blow. `power` multiplies it, and a `sure` one can't miss.
// `flew` is for one that was thrown. Returns whether it hit, and 'critical' if it was one.
export function heroStrike(game, m, power = 1, w = game.hero.weapon, sure = false, flew = w === game.hero.thrown) {
  const { hero, rng } = game;
  const kind = kindOf(m);
  const ambush = hero.status.hidden && (AMBUSH[w.kind] ?? { power: 3 });
  if (ambush) {
    unhide(hero);
    power *= ambush.power;
    sure = true;
  }
  if (!game.decoy?.mirage) m.wise = game.decoy; // whoever is struck knows where the hero is
  if (!flew) game.events.push({ type: 'swing', from: position(game.me), to: position(m), ranged: w.range > 1 });
  wake(game, m);
  if (!sure && rng() > heroHitChance(game, m, w)) {
    float(game, m, 'miss', 'miss');
    sound(game, 'miss');
    return false;
  }
  let damage = bite(game, m, w, power);
  const c = classOf(hero), lucky = !ambush && rng() < (c.crit ?? CRITICAL.odds), big = ambush || lucky;
  if (lucky) damage *= CRITICAL.power;
  // The next shot is ready at once.
  if (big && c.reloads && w.kind === 'bow') game.swing = Math.min(game.swing, CRITICAL.reload);
  if (hero.status.venom) poison(game, m, w);
  sound(game, w.range > 1 && !flew ? 'arrow' : w.blunt ? 'thud' : 'hit');
  learn(game, w.skill, 1, kind.level);
  if (big) float(game, m, 'critical', 'big');
  hurt(game, m, damage, big || power > 1.5 ? 'big' : 'hit');
  if (ambush?.stun && alive(m)) { stun(game, m, ambush.stun); float(game, m, 'stunned', 'spell'); }
  if (hero.leech && hero.hp > 0) mendHero(game, Math.min(damage * hero.leech / 100, hero.maxHp * LEECH));
  bear(game, m);
  if (w.stuns && alive(m) && rng() * 100 < w.stuns) { stun(game, m, DAZE); float(game, m, 'stunned', 'spell'); }
  if (w.burns) burn(game, m, w);
  return big ? 'critical' : true;
}

// Hammers and axes that come back. ESTIMATE: all of it. One that `bounces` goes on from
// whoever it hit to the nearest foe and the next, for these shares of a blow, and then
// strikes the first again on its way back. That is two more foes, or as many as `bounces` says. Alone with one foe it only comes back, or it
// would beat Ydnac's there too. Bounces can't miss, and nothing the hero wears goes off with them.
export const BOUNCE = { reach: 3, shares: [0.5, 0.35, 0.35], back: 0.35 };
const DAZE = 1.2, BURN = 3; // seconds
function burn(game, m, w) {
  if (!alive(m) || kindOf(m).fireproof || m.burnt > game.time) return;
  m.burnt = game.time + BURN;
  beat(game, m, 1, 1, BURN, () => hurt(game, m, game.hero.level * w.burns, 'spell'));
}
// Throws a weapon that comes back. It strikes when it gets there.
export function heroThrow(game, m, w = game.hero.thrown) {
  const { me } = game, struck = new Set([m]);
  // The list of shots may be being gone through just now, so these start after it.
  const fly = (of, target, land) => {
    const from = position(of);
    (game.flames ??= []).push({ from, at: { ...from }, target, look: w.look ?? (w.burns ? 'fire' : 'steel'), icon: w.icon, speed: 15, land });
  };
  const home = (of) => fly(of, me, () => {});
  const glance = (n, share) => {
    if (!alive(n) || n.under || n.mirror > 0) return;
    sound(game, w.blunt ? 'thud' : 'hit');
    hurt(game, n, bite(game, n, w, share));
    if (w.burns) burn(game, n, w);
    lodge(game, n, true);
  };
  const hop = (of, n) => {
    const next = n < (w.bounces === true ? 2 : w.bounces) && hunters(game, of.to, BOUNCE.reach).filter((o) => !struck.has(o) && !kindOf(o).rock && !(o.mirror > 0))
      .sort((a, b) => distance(a.to, of.to) - distance(b.to, of.to))[0];
    if (next) {
      struck.add(next);
      fly(of, next, () => { glance(next, BOUNCE.shares[n]); hop(next, n + 1); });
    } else if (n && alive(m)) fly(of, m, () => { glance(m, BOUNCE.back); home(m); });
    else home(of);
  };
  sound(game, 'miss');
  fly(me, m, () => {
    if (alive(m) && heroStrike(game, m, 1, w, false, true) && w.bounces) hop(m, 0);
    else home(m);
  });
}

export function learn(game, skill, amount, level) {
  if (practise(game.hero, skill, amount, level)) {
    say(game, `${SKILLS[skill]} improved to ${game.hero.skills[skill].level}.`, 'good');
    sound(game, 'skill');
    opened(game, skill);
  }
}

// Spells and kicks come with skill. Called after `skill` has gone up by one.
export function opened(game, skill) {
  const c = classOf(game.hero);
  if (c.gate !== skill) return;
  for (const a of c.abilities) {
    if (a.level !== game.hero.skills[skill].level) continue;
    say(game, `You learned ${a.name}.`, 'good');
    game.events.push({ type: 'toast', text: `You learned ${a.name}.` });
  }
}

export function hurt(game, m, damage, tone = 'hit') {
  if (!alive(m) || kindOf(m).rock) return;
  if (isStone(m)) { float(game, m, 'stone', 'miss'); return; }
  if (kindOf(m).boss) {
    damage = toll(game, m, damage, tone);
    if (!damage) { float(game, m, m.mirror > 0 ? 'glass' : 'brushed aside', 'miss'); return; }
  }
  if (m.guarded) damage *= kindOf(m).calls.guarded;
  if (m.seenBy > game.time) damage *= 1 + GAZE.more;
  if (game.hero.fury) damage *= 1 + (game.hero.fury / 100) * (1 - Math.max(0, game.hero.hp) / game.hero.maxHp);
  damage = Math.max(1, Math.round(damage));
  const { calls } = kindOf(m), next = calls?.splits && calls.at[m.called ?? 0];
  if (next) damage = Math.min(damage, Math.max(0, m.hp - Math.floor(m.maxHp * next)));
  if (m.ward > 0) {
    const held = Math.min(m.ward, damage);
    m.ward -= held;
    damage -= held;
    float(game, m, m.ward > 0 ? `shield ${held}` : 'shield breaks', 'miss');
    if (!damage) { m.flash = 0.12; wake(game, m); return; }
  }
  noteBlow(game, Math.min(damage, m.hp));
  m.hp -= damage;
  m.flash = 0.12;
  wake(game, m);
  float(game, m, String(damage), tone);
  if (m.hp <= 0) kill(game, m);
}

export function wake(game, m) {
  if (kindOf(m).still || isStone(m)) return;
  if (m.state === 'hunt') { m.lost = 0; return; }
  m.state = 'hunt';
  m.lost = 0;
  for (const mate of game.monsters)
    if (mate !== m && mate.state === 'idle' && distance(mate.to, m.to) <= 4 && ((m.band && mate.band === m.band) || kindOf(mate).level <= kindOf(m).level + 1)
        && game.world.sees(m.to.x, m.to.y, mate.to.x, mate.to.y, game.doors)) {
      mate.state = 'hunt';
      mate.lost = 0;
    }
}

// What is seen of the dead for a moment. A sword goes to pieces.
function leaves(game, m) {
  const { sprite, blade, still, look = 'steel' } = kindOf(m);
  game.events.push(blade || still ? { type: 'burst', ...position(m), radius: still ? 1 : 0.7, look } : { type: 'corpse', sprite, ...position(m) });
}

function kill(game, m) {
  const { hero, rng } = game;
  const kind = kindOf(m), { level } = kind;
  m.hp = 0;
  leaves(game, m);
  sound(game, kind.boss ? 'bossdeath' : 'death');
  if (game.target === m) game.target = null;
  note(game, 'kills');
  if (kind.boss) note(game, 'bosses');
  if (!kind.trial) { finish(game, m); return; }

  // Those who fight as one leave nothing until all of them are down.
  const all = fellWith(game, m);
  if (!all) { say(game, `${called(kind).replace(/^t/, 'T')} falls. The others fight on.`, 'good'); return; }
  const lucky = new Set([m, ...all.filter((o) => o !== m).sort(() => rng() - 0.5).slice(0, 2)]);
  for (const o of all) finish(game, o, lucky.has(o));
  triumph(game, trialOf(m.kind), m.hard);
}

// One of the four rooms is done: whole again, every ability ready, and a gem.
function triumph(game, { gem: usual, name }, hard) {
  const gem = hard ? hardGem(usual) : usual;
  const { hero } = game;
  cure(hero);
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt, cooldowns: {} });
  Object.assign(game, { gust: 0, shut: 0, zones: [], shots: [], perils: [], pools: [] });
  sound(game, 'level');
  float(game, game.me, 'whole again', 'heal');
  let words = 'You’re healed, and everything you can do is ready again.';
  if (![...hero.bag, ...hero.locker].some((i) => i.base === gem)) {
    if (!addToBag(hero, make(gem))) hero.locker.push(make(gem));
    words += ` ${info(make(gem)).name}${hero.bag.some((i) => i.base === gem) ? ' is yours' : ' is in your locker, for your bag is full'}.`;
  }
  if (usual === 'dragongem') { passed(game); words += ` The way back to the fire is open. Take the four ${hard ? 'Hard gems' : 'gems'} to the last smith.`; }
  game.events.push({ type: 'toast', title: `${name} have fallen`, text: words });
}

// What anyone who has fallen is worth, and leaves. Without a `find`, a lord leaves only gold.
function finish(game, m, find = true) {
  const { hero, rng } = game, kind = kindOf(m), { level } = kind;
  // One lucky kill far above the hero's level never gives more than a share of a level.
  const worth = kind.xp ?? base(level).xp * (kind.boss ? 6 : 1);
  const xp = Math.max(1, Math.round(Math.min(worth, doubled(hero.level) * (kind.boss ? 0.6 : 0.09))));
  say(game, `Killed ${called(kind)}.`, '', `${shortXp(xp)} xp.`);
  reward(game, xp);
  thunder(game, m);

  // Those that were called up leave nothing behind, and go when their master does.
  if (m.master) return;
  for (const s of game.monsters) if (s.master === m && alive(s)) { s.hp = 0; leaves(game, s); }

  const at = { x: m.to.x, y: m.to.y };
  for (const thing of spoils(game, kind, landAt(at.x, at.y))) if (find || thing.gold) game.loot.push({ ...at, ...thing, age: 0 });
  game.onKill?.(m.kind, m);
  if (m.home) {
    const back = game.time + (kind.boss ? 1200 : between(rng, 150, 240));
    // Those who went together come back together.
    if (m.band) for (const g of game.graves) if (g.band === m.band) g.at = back;
    game.graves.push({ kind: m.kind, home: m.home, at: back, ...(m.band && { band: m.band }), ...(m.hard && { hard: true }) });
  }
  if (m.kind === 'dragon' && !game.won) {
    game.won = true;
    game.events.push({ type: 'won' });
  }
}

export function reward(game, xp) {
  const gained = gainXp(game.hero, xp);
  if (!gained) return;
  const { level } = game.hero;
  say(game, `You are now level ${level}.`, 'good');
  for (const [land, floor] of Object.entries(floorOf)) if (floor > 1 && floor <= level && floor > level - gained && !earned(game, land)) game.events.push({ type: 'toast', text: `The rings will take you to ${landTitle(land)} now.` });
  const c = classOf(game.hero);
  const learned = c.gate ? [] : c.abilities.filter((a) => a.level <= level && a.level > level - gained);
  for (const a of learned) say(game, `You learned ${a.name}.`, 'good');
  game.events.push({ type: 'level', level, learned: learned.map((a) => a.name) });
  sound(game, 'level');
}

// ---- the hero's abilities ----

export const NEEDS_TARGET = new Set(['strike', 'chain', 'line', 'leap', 'bolt', 'volley', 'stun', 'arrows', 'pierce', 'charge']);
// What takes a hand or a foot, and so can't be done by whoever is afraid.
export const PHYSICAL = new Set(['strike', 'sweep', 'spin', 'chain', 'line', 'knives', 'leap', 'arrows', 'pierce', 'circle', 'charge']);
export const known = (hero) => classOf(hero).abilities.filter((a) => a.level <= gateOf(hero).now);
export const purse = (hero) => (classOf(hero).pool === 'mana' ? 'mp' : 'st');
// What an ability costs this hero, and how much of any stamina they would lose they do lose:
// Old Patience's bracers save some.
export const thrift = (hero) => 1 - (hero.wind ?? 0) / 100;
export const costOf = (hero, a) => (purse(hero) === 'st' ? Math.round(a.cost * thrift(hero) * 10) / 10 : a.cost);
// Kicks are the martial artist's. Old Patience's boots make them harder.
const kick = (hero) => 1 + (hero.kick ?? 0) / 100;

// Tries an ability. Returns a short reason when it can't be used.
export function useAbility(game, ability, target) {
  const { hero, me } = game;
  const pool = purse(hero);
  const gate = gateOf(hero);
  if (gate.now < ability.level) return `${ability.name} opens at ${gate.name} ${ability.level}.`;
  if (hero.cooldowns[ability.id] > 0) return null;
  if (hero.status.fear > 0 && PHYSICAL.has(ability.kind)) return 'You’re too afraid to strike. Spells still work.';
  if (hero[pool] < costOf(hero, ability)) return pool === 'mp' ? 'Not enough mana.' : 'Not enough stamina.';
  if (ability.kind === 'heal' && hero.hp >= hero.maxHp && !((ability.cleanses || ability.cures) && ailing(hero))) return 'You aren’t hurt.';
  if (ability.kind === 'refresh' && hero.hp >= hero.maxHp && hero.mp >= hero.maxMp) return 'You don’t need it now.';
  if (ability.after && hero.status[ability.status]) return 'You are hidden already.';
  if (ability.kind === 'cleanse' && !ailing(hero)) return 'There is nothing to cure.';
  if (ability.kind === 'leap' && hero.status.net) return 'The net holds you.';
  if (ability.kind === 'spin' && !near(game, me.to, 1).length) return 'No one is close enough.';
  if (ability.kind === 'knives' && !inFan(game, ability).length) return 'No one is close enough.';
  if (ability.kind === 'trap' && game.world.at(me.to.x, me.to.y).water) return 'Not in the water.';

  const why = balks(game, ability, target) ?? (hero.cls === 'hunter' ? hinders(game, ability) : null);
  if (why) return why;
  if (ability.kind === 'nova' && !inNova(game, ability).length) return 'No one is close enough.';
  if (ability.kind === 'volley' && !marks(game, ability).length) return alive(target) ? 'far' : 'No one to use that on.';
  if (NEEDS_TARGET.has(ability.kind) && ability.kind !== 'volley') {
    if (!alive(target)) return 'No one to use that on.';
    const range = ability.kind === 'strike' || ability.kind === 'chain' ? hero.weapon.range : ability.kind === 'leap' ? leapReach(hero, ability) : ability.range ?? hero.weapon.range;
    if (distance(me.to, target.to) > range || !game.world.sees(me.to.x, me.to.y, target.to.x, target.to.y, game.doors)) return 'far';
    if (ability.kind === 'leap' && distance(me.to, target.to) < 2) return 'They’re too close to leap at.';
    if (ability.kind === 'leap' && !landing(game, target)) return 'There’s no room to land.';
  }
  breakCast(game, 'You acted.');
  hero[pool] -= costOf(hero, ability);
  hero.cooldowns[ability.id] = ability.after ? 0 : ability.cooldown;
  if (pool === 'mp') learn(game, 'magic', 2, target ? kindOf(target).level : hero.level);
  if (hero.status.hidden && ability.id !== 'hide' && ability.kind === 'bolt') unhide(hero);
  (EFFECTS[ability.kind] ?? PACT[ability.kind] ?? HUNT[ability.kind])(game, ability, target);
  return null;
}

export const near = (game, at, radius) => game.monsters.filter((m) => alive(m) && distance(m.to, at) <= radius
  && game.world.sees(at.x, at.y, m.to.x, m.to.y, game.doors));

const inFan = (game, a) => near(game, game.me.to, a.range).filter((m) => !m.under);

// A thief's trap goes off when a creature comes next to it, once it is ready.
// ESTIMATE: all of it. The damage is about a blow and a half at the hero's level.
export const TRAP = { ready: 1, trigger: 1, radius: 2, hold: 2.5 };
export function trap(game, dt) {
  const { trap: set, hero, rng } = game;
  if (!set) return;
  set.age += dt;
  if (set.age > set.time) { game.trap = null; return; }
  if (set.age < TRAP.ready || !near(game, set, TRAP.trigger).some((m) => !m.under)) return;
  game.trap = null;
  game.events.push({ type: 'burst', x: set.x, y: set.y, radius: TRAP.radius + 0.5, look: 'fire' });
  sound(game, 'boom');
  for (const m of near(game, set, TRAP.radius)) {
    // Whoever comes looking for a hidden thief looks here.
    if (hero.status.hidden) m.seen = { x: set.x, y: set.y };
    hurt(game, m, (6 + hero.level * 3) * between(rng, 0.85, 1.15), 'big');
    if (alive(m)) stun(game, m, TRAP.hold);
  }
}

export function stun(game, m, seconds) {
  m.stun = Math.max(m.stun, kindOf(m).boss ? seconds * 0.4 : seconds);
  m.windup = null;
  wake(game, m);
}

// The fighter's and knight's Stunning roar, which Hummingbird lets out too (`nova` in procs.js).
export const ROAR = { reach: 2, time: 2.5 };
export function roar(game, foes, seconds) {
  game.events.push({ type: 'burst', ...position(game.me), radius: ROAR.reach + 0.5, look: 'steel' });
  sound(game, 'roar');
  for (const m of foes) stun(game, m, seconds);
}

export const isVisible = (game, m) => !m.under && !(m.kind && kindOf(m).rock) && game.visible.has(game.world.key(m.to.x, m.to.y))
  && !isStone(m) && !(m.kind && kindOf(m).unseen && distance(m.to, game.me.to) > 2);

// How many of the levels in a list the skill behind the hero's abilities has reached.
const grown = (hero, levels) => levels.filter((level) => gateOf(hero).now >= level).length;

export const leapReach = (hero, a) => a.range + grown(hero, a.wider);
// Where a leap at `m` comes down: the free cell next to it that is nearest to the hero.
export function landing(game, m) {
  const { world, me } = game;
  return DIRS.map(([dx, dy]) => ({ x: m.to.x + dx, y: m.to.y + dy, dx, dy }))
    .filter((c) => world.canStep(m.to.x, m.to.y, c.dx, c.dy) && !world.stairs.has(world.key(c.x, c.y)) && !game.occupied(c.x, c.y)
      && !['air', 'fire', 'lava'].some((k) => world.at(c.x, c.y)[k]))
    .sort((p, q) => distance(p, me.to) - distance(q, me.to))[0];
}

// The cells from the hero through a target, and on as far as `range` or the first wall.
export function lineTo(game, { to }, range) {
  const { world, me } = game, far = distance(me.to, to), cells = [];
  for (let i = 1; far && i <= range; i++) {
    const c = { x: me.to.x + Math.round(((to.x - me.to.x) * i) / far), y: me.to.y + Math.round(((to.y - me.to.y) * i) / far) };
    if (!world.sees(me.to.x, me.to.y, c.x, c.y, game.doors) || world.at(c.x, c.y).solid) break;
    cells.push(c);
  }
  return cells;
}

// Whom a nova reaches, seen or not.
const novaReach = (hero, a) => 1 + grown(hero, a.wider);
export const inNova = (game, a) => near(game, game.me.to, novaReach(game.hero, a)).filter((m) => !m.under);

// Whom a volley can reach, nearest first. Of those equally near, the target goes first.
const marks = (game, a, target) => near(game, game.me.to, a.range).filter((m) => isVisible(game, m))
  .sort((p, q) => distance(p.to, game.me.to) - distance(q.to, game.me.to) || (q === target) - (p === target));

// Ice or fire that keeps falling on some cells, [{ x, y }], for `time` seconds.
// Whoever of the hero's foes stands there takes `damage` at once and then every
// `every` seconds, and is slowed as by a poisoned arrow if it `slows`. ESTIMATE:
// the numbers of what uses it.
const LINGERS = 0.5; // seconds a foe stays slow once it is out
export function rain(game, { cells, time, every, damage, look, slows }) {
  game.rains.push({ cells, left: time, total: time, next: 0, beats: Math.round(time / every), every, damage, look, slows, proof: new Set() });
  sound(game, look);
}
export function rains(game, dt) {
  game.rains = game.rains.filter((r) => {
    r.next -= dt;
    const beat = r.beats > 0 && r.next <= 1e-9;
    if (beat) { r.next += r.every; r.beats--; }
    for (const m of game.monsters) {
      if (!alive(m) || m.under || !r.cells.some((c) => c.x === m.to.x && c.y === m.to.y)) continue;
      if (kindOf(m)[`${r.look}proof`]) {
        if (!r.proof.has(m)) { r.proof.add(m); float(game, m, `${r.look}proof`, 'miss'); wake(game, m); }
        continue;
      }
      if (r.slows) m.slowed = Math.max(m.slowed ?? 0, LINGERS);
      if (beat) hurt(game, m, r.damage, 'spell');
    }
    r.left -= dt;
    return r.left > 1e-9;
  });
}
// The open cells within `radius` of one, as far as nothing stands between.
export function around(game, at, radius) {
  const cells = [];
  for (let y = at.y - radius; y <= at.y + radius; y++) for (let x = at.x - radius; x <= at.x + radius; x++) {
    if (game.world.open(x, y) && game.world.sees(at.x, at.y, x, y, game.doors)) cells.push({ x, y });
  }
  return cells;
}

const EFFECTS = {
  nova(game, a) {
    game.events.push({ type: 'burst', ...position(game.me), radius: novaReach(game.hero, a) + 0.5, look: a.look });
    sound(game, 'boom');
    const damage = game.hero.magicPower * a.power;
    for (const m of inNova(game, a)) {
      hurt(game, m, damage, 'spell');
      if (!alive(m)) continue;
      stun(game, m, a.hold);
      m.stun = Math.max(m.stun, a.hold); // Reed's: bosses too, for all of it
    }
  },
  volley(game, a, target) {
    const { hero, rng } = game, foes = marks(game, a, target), from = position(game.me);
    const count = 1 + Math.floor(skillLevel(hero, 'magic') / a.per);
    sound(game, a.look);
    for (let i = 0; i < count; i++) {
      const m = foes[i % foes.length], damage = hero.magicPower * a.power * between(rng, 0.85, 1.15);
      // They fan out from the hero, each a little slower than the last, so that all can be seen.
      const turn = (i / count) * 2 * Math.PI, out = count > 1 ? 0.4 : 0;
      game.shots.push({ from, at: { x: from.x + Math.cos(turn) * out, y: from.y + Math.sin(turn) * out }, target: m, look: a.look, speed: 13 - Math.min(5, i * 0.7),
        land() {
          if (!alive(m)) return;
          if (kindOf(m)[`${a.look}proof`]) { float(game, m, `${a.look}proof`, 'miss'); wake(game, m); return; }
          hurt(game, m, damage, 'spell');
          if (!i) bear(game, m); // the first of them stands for the lot
          if (!alive(m)) hero.cooldowns[a.id] = 0;
        } });
    }
  },
  refresh(game, a) {
    game.hero.status[a.status] = a.time; // `clocks` in sim.js does the rest
    sound(game, 'heal');
  },
  strike(game, a, m) {
    for (let i = 0; i < (a.hits ?? 1); i++) if (alive(m) && heroStrike(game, m, a.power) && a.stun) stun(game, m, a.stun);
    game.swing = game.hero.weapon.interval;
  },
  sweep(game, a) {
    game.events.push({ type: 'burst', ...position(game.me), radius: 1.3, look: 'steel' });
    for (const m of near(game, game.me.to, 1)) heroStrike(game, m, a.power);
    sound(game, 'miss');
  },
  spin(game, a) {
    game.events.push({ type: 'burst', ...position(game.me), radius: 1.3, look: 'steel' });
    sound(game, 'miss');
    for (const m of near(game, game.me.to, 1)) {
      if (!heroStrike(game, m, a.power * kick(game.hero)) || !alive(m)) continue;
      stun(game, m, a.hold);
      m.stun = Math.max(m.stun, a.hold); // bosses too, for all of it, as with a nova
    }
    game.swing = game.hero.weapon.interval;
  },
  chain(game, a, m) {
    const { hero, me } = game;
    const kicks = 1 + grown(hero, a.more);
    let again = false;
    for (let i = 0; i < kicks; i++) {
      if (!alive(m)) m = near(game, me.to, 1).find((n) => !n.under);
      if (!m) break;
      const hit = heroStrike(game, m, (i ? a.extra : a.power) * kick(hero));
      again ||= hit === 'critical' || !alive(m);
      if (!i && hit && alive(m)) stun(game, m, a.stun);
    }
    if (again) hero.cooldowns[a.id] = 0;
    game.swing = hero.weapon.interval;
  },
  line(game, a, m) {
    const { hero, me } = game;
    const cells = lineTo(game, m, a.range), on = (n) => cells.some((c) => c.x === n.to.x && c.y === n.to.y);
    for (const look of ['fire', 'ice']) game.events.push({ type: 'streak', from: position(me), to: cells.at(-1), look });
    sound(game, 'fire');
    for (const n of game.monsters.filter((o) => alive(o) && !o.under && on(o))) heroStrike(game, n, a.power);
    const { min, max } = weaponDamage(hero), damage = ((min + max) / 2) * a.rain;
    for (const look of ['fire', 'ice']) rain(game, { cells, time: a.time, every: a.every, damage, look, slows: look === 'ice' });
    game.swing = hero.weapon.interval;
  },
  trap(game, a) {
    game.trap = { ...game.me.to, age: 0, time: a.time };
    sound(game, 'door');
  },
  knives(game, a) {
    const { hero } = game, hidden = !!hero.status.hidden;
    if (hidden) unhide(hero);
    // They hit like the dagger in either hand, or else like whatever the main
    // hand holds. A slow weapon's blow counts for less, as its blows are heavier.
    const held = [hero.weapon, hero.off].find((w) => w?.kind === 'dagger') ?? hero.weapon;
    const blade = { ...held, kind: 'dagger', range: a.range };
    game.events.push({ type: 'fan', ...position(game.me), radius: a.range });
    sound(game, 'miss');
    for (const m of inFan(game, a)) heroStrike(game, m, a.power * (0.75 / held.interval) * (hidden ? a.hidden : 1), blade, hidden);
  },
  leap(game, a, m) {
    const { me } = game, spot = landing(game, m);
    game.events.push({ type: 'streak', from: position(me), to: spot, look: 'steel' });
    me.from = { x: spot.x, y: spot.y };
    me.to = { x: spot.x, y: spot.y };
    me.t = 0;
    game.path = [];
    heroStrike(game, m, a.power * kick(game.hero));
    if (!alive(m)) game.hero.cooldowns[a.id] = 0;
    game.swing = 0.4;
  },
  bolt(game, a, m) {
    const { hero, rng } = game;
    const damage = hero.magicPower * a.power * between(rng, 0.85, 1.15);
    sound(game, a.look);
    game.shots.push({ from: position(game.me), at: { ...position(game.me) }, target: m, look: a.look, ball: a.ball, speed: a.look === 'lightning' ? 40 : a.ball ? 10 : 13,
      land() {
        if (a.rains) {
          rain(game, { cells: around(game, m.to, a.radius), ...a.rains, damage, look: a.look, slows: a.look === 'ice' });
          return;
        }
        const hit = a.radius ? near(game, m.to, a.radius) : [m];
        if (a.radius) {
          game.events.push({ type: 'burst', ...position(m), radius: a.radius + 0.5, look: a.look });
          sound(game, 'boom');
        }
        for (const foe of hit) {
          if (kindOf(foe)[`${a.look}proof`]) { float(game, foe, `${a.look}proof`, 'miss'); wake(game, foe); }
          else {
            hurt(game, foe, foe === m ? damage : damage * 0.7, 'spell');
            if (foe === m) bear(game, m);
          }
        }
      } });
  },
  stun(game, a, m) {
    game.events.push({ type: 'streak', from: position(game.me), to: position(m), look: 'force' });
    float(game, m, 'stunned', 'spell');
    sound(game, 'force');
    stun(game, m, a.time);
  },
  roar(game, a) {
    roar(game, near(game, game.me.to, ROAR.reach), a.time);
  },
  turn(game, a) {
    game.events.push({ type: 'burst', ...position(game.me), radius: a.range, look: 'holy' });
    sound(game, 'holy');
    for (const m of near(game, game.me.to, a.range)) if (kindOf(m).undead) hurt(game, m, game.hero.magicPower * a.power, 'spell');
  },
  heal(game, a) {
    const { hero, rng } = game;
    // The original's cure closed 30 to 80% of the wounds, not of all health.
    heal(game, a.wounds ? (hero.maxHp - hero.hp) * between(rng, ...a.wounds) : hero.maxHp * a.share);
    if (a.cleanses) cure(hero);
    if (a.cures) relieve(hero, a.cures);
    if (a.ward) {
      // On top of what a Last Stand left: healing right after it shouldn't cost any of it.
      hero.ward = (hero.status.ward ? hero.ward : 0) + Math.round(hero.maxHp * a.ward);
      hero.status.ward = a.time;
      game.events.push({ type: 'burst', ...position(game.me), radius: 0.8, look: 'holy' });
    }
  },
  cleanse(game) {
    cure(game.hero);
    sound(game, 'heal');
  },
  buff(game, a) {
    game.hero.status[a.status] = a.time;
    if (a.coats) game.hero.coats = a.coats;
    if (a.status === 'brace') game.hero.absorbed = 0;
    if (a.status === 'cry') refresh(game.hero);
    game.events.push({ type: 'burst', ...position(game.me), radius: a.radius ?? 0.8, look: a.glow ?? 'holy' });
    sound(game, a.sound ?? 'holy');
    if (a.status === 'hidden') {
      game.target = null;
      game.order = null;
      for (const m of game.monsters) {
        if (m.state !== 'hunt' || kindOf(m).sniffs) continue;
        // They look for a while where they last saw the hero.
        Object.assign(m, { lost: 0, seen: { ...game.me.to }, dash: 0, rush: 0 });
        float(game, m, '?', 'miss');
      }
    }
  },
  decoy(game, a) {
    const { me } = game, { x, y } = position(me);
    game.decoy = { ...mover(me.sprite, Math.round(x), Math.round(y)), left: a.time, total: a.time };
    // Going on with a fight would give the game away.
    game.target = null;
    game.order = null;
    game.events.push({ type: 'burst', x, y, radius: 0.9, look: 'curse' });
    sound(game, 'force');
  },
};

// Everything that gives a hero health back goes through this, so that a hunter's animals have their share.
export function mendHero(game, amount, loud = false) {
  const { hero } = game, before = hero.hp;
  hero.hp = Math.min(hero.maxHp, hero.hp + amount);
  if (loud && (hero.hp > before || !game.allies.length)) float(game, game.me, `+${Math.round(hero.hp - before)}`, 'heal');
  mendPets(game, amount / hero.maxHp, !loud);
}
export function heal(game, amount) {
  mendHero(game, amount, true);
  sound(game, 'heal');
}

// ---- creatures strike ----

// Whether a creature that hunts the hero takes the decoy for them. ESTIMATE.
export const DECOY = { range: 9, boss: 2 };
export function fooled(game, m) {
  const { decoy } = game, kind = kindOf(m);
  return !!decoy && m.wise !== decoy && !kind.sniffs && !(kind.boss && decoy.total - decoy.left >= DECOY.boss)
    && distance(m.to, decoy.to) <= DECOY.range && game.world.sees(m.to.x, m.to.y, decoy.to.x, decoy.to.y, game.doors);
}
// A blow or a shot at the decoy, which does it no harm.
export function strikeDecoy(game, m) {
  const { decoy } = game, kind = kindOf(m);
  const hit = () => { decoy.flash = 0.12; sound(game, 'thud'); };
  if (distance(m.to, decoy.to) <= 1) { m.lunge = 0.18; hit(); return; }
  const look = kind.magic ?? kind.turns?.[0] ?? 'arrow';
  sound(game, look);
  game.shots.push({ from: position(m), at: position(m), target: decoy, look, speed: 10, land: hit });
}

const POISONED = 8; // seconds
// The worst poison there is: a share of all the hero's health each second. Another
// dose begins the time again, and doesn't add to what it does. Reed's numbers. Whoever
// gave it hides at once, if it can, and lets it work. Resistance makes it do less, and slow for less long.
// The spiders and scorpions of Oakvael have a `lesser` one: half as strong, slows by half, and
// gives way to any worse poison the hero already has. There is only ever one at a time.
const SNEAKS = 5; // seconds between one hiding and the next, at least
export function envenom(game, m) {
  const { hero, me } = game, kind = kindOf(m), { time, share } = kind.toxin;
  if (game.over) return;
  if (hero.status.immune) { float(game, me, 'resisted', 'heal'); return; }
  if (kind.toxin.lesser && hero.status.poison && hero.poison > hero.maxHp * share) return;
  if (!hero.status.poison) {
    game.poisonTick = 0;
    say(game, `The venom of ${called(kind)} burns in your veins. Mugwort cures it!`, 'bad');
  }
  hero.status.poison = time;
  hero.poison = hero.maxHp * share;
  const lasts = time * (1 - hero.poisonproof / 100);
  if (kind.toxin.lesser) { hero.status.drag = lasts; return; }
  slowHero(hero, lasts);
  if (!m.plan && !(game.time < m.sneaks)) Object.assign(m, { sneaks: game.time + SNEAKS, special: Math.min(m.special, 0.3), next: 0 });
}
const DRAIN = 0.12;
const armourOf = (hero) => hero.ac + (hero.status.shield ? 4 + hero.level * 0.35 : 0) + (hero.status.focus ? 14 : 0);
// How often armour turns a blow aside. ESTIMATE. Past level 25, where good gear
// had reached the limit, more armour always helps a little, and never that much.
export function armourShare(hero, level) {
  const ac = armourOf(hero);
  return level > 25 ? (0.75 * Math.max(0, ac)) / (Math.max(0, ac) + 3.2 * level) : clamp((ac - level * 0.8) * 0.03, -0.12, 0.62);
}

// The share of blows that miss the hero, armour and luck together. Past level 25 it is half
// of them at most, or 70% while a martial artist's Focus lasts. Reed's. Before that armour
// may still turn more aside, for those lands were made for it. A bolt of magic minds armour half as much.
export const MISS = { luck: 0.18, most: 0.5, focus: 0.2 };
export function missShare(hero, level, bolt = false) {
  const share = MISS.luck + armourShare(hero, level) * (bolt ? 0.5 : 1), focus = hero.status.focus ? MISS.focus : 0;
  return level > 25 ? Math.min(MISS.most, share) + focus : share;
}

// Whether the hero turns a blow aside: some of them, for a thief, by what
// the hands hold, or for a martial artist with none, and all that are aimed at one who is set to riposte. Whoever is next to
// the hero gets a blow back at once, from a weapon made for it.
function parries(game, m) {
  const { hero, me, rng } = game;
  const beside = distance(m.to, me.to) <= 1;
  if (me.stun > 0) return false;
  const { odds, far, answers, counter: weapon } = guardOf(hero);
  if (!hero.status.riposte && rng() >= (beside ? odds : far)) return false;
  const counter = weapon && !(hero.status.fear > 0) && (answers === 1 || rng() < answers) ? weapon : null;
  float(game, me, !beside ? 'dodged' : counter ? 'parried' : 'blocked', 'heal');
  sound(game, 'miss');
  // A blow back would give away a hero who is hidden.
  if (counter && beside && alive(m) && !hero.status.hidden) heroStrike(game, m, 1, counter, true);
  return true;
}

// What its hits take from the hero, or from a friend of theirs, goes to its master.
export function feed(game, m) {
  const { master } = m;
  if (!master || !alive(master) || master.hp >= master.maxHp) return;
  const given = Math.min(master.maxHp - master.hp, Math.round(master.maxHp * kindOf(m).feeds));
  master.hp += given;
  game.events.push({ type: 'streak', from: position(m), to: position(master), look: 'fire' });
  float(game, master, `+${given}`, 'heal');
}

export function monsterStrike(game, m, { power = 1, sure = false } = {}) {
  const { hero, me, rng } = game;
  if (!game.casting?.pets) breakCast(game);
  const kind = kindOf(m);
  const far = distance(m.to, me.to) > 1 || !!kind.turns;
  const magic = kind.turns ? kind.turns[(m.turn = (m.turn ?? -1) + 1) % kind.turns.length] : kind.magic;
  if (far) {
    const look = magic ?? 'arrow';
    sound(game, look);
    game.shots.push({ from: position(m), at: position(m), target: me, look, speed: 10, land: () => land() });
  } else {
    m.lunge = 0.18;
    if (land() && kind.shoves && !(m.shove > 0) && !game.over) { m.shove = SHOVE.every; shove(game, m.to, SHOVE.blow); }
  }
  function land() {
    if (far && !game.over && repel(game, m, base(kind.level).dmg * kind.dmg * power, magic)) return;
    if (game.over || (!sure && parries(game, m))) return;
    if (!sure && rng() < missShare(hero, kind.level, !!kind.magic && far)) {
      float(game, me, 'miss', 'miss');
      sound(game, 'miss');
      return;
    }
    const damage = base(kind.level).dmg * kind.dmg * between(rng, 0.65, 1.35) * power;
    if (hurtHero(game, damage, called(kind), far ? magic : null) === false) return; // it went right through
    if (far && magic === 'curse' && !game.over && rng() < FEAR.odds) frighten(game, called(kind));
    if (kind.feeds) feed(game, m);
    if (hero.thorns && !far && alive(m)) hurt(game, m, hero.thorns, 'spell');
    if (!far && !game.over) answer(game, m);
    if (kind.drains && !game.over) {
      // From the original: their touch takes the vigour out of a hero. ESTIMATE: how much.
      hero.st = Math.max(0, hero.st - hero.maxSt * DRAIN * thrift(hero));
      hero.mp = Math.max(0, hero.mp - hero.maxMp * DRAIN);
    }
    if (kind.toxin && !game.over) {
      if (rng() < kind.toxin.odds) envenom(game, m);
    } else if (kind.poison && rng() < 0.3 && !game.over && !(hero.status.poison && hero.poison > 0.5 + kind.level * 0.28)) {
      if (hero.status.immune) { float(game, me, 'resisted', 'heal'); return true; }
      if (!hero.status.poison) say(game, `${called(kind).replace(/^t/, 'T')} poisoned you.${kind.slows ? ' Your legs turn to lead.' : ''}`, 'bad');
      hero.status.poison = POISONED;
      if (kind.slows) slowHero(hero, POISONED * (1 - hero.poisonproof / 100));
      hero.poison = 0.5 + kind.level * 0.28;
    }
    return true;
  }
}

// Loose shots, that fly straight on, aimed at nobody: speed, how near is a hit,
// how far they get, and how hard they hit. ESTIMATE.
export const FIREBALL = { speed: 4, width: 0.45, range: 14, power: 0.75 };

// Pushes the hero away from `from`, a few squares at most. If one of the three
// ways that lead away ends in lava, it is that one. ESTIMATE: all the numbers.
export const SHOVE = { blow: 2, charge: 3, every: 6, speed: 14 };
// What a hero who has braced gives back in the end, to everyone within `reach`: a
// push of `push` squares, bosses too, and this share of the damage absorbed. It is a
// blow like any other to those who only silver or a glowing weapon hurts. Reed's.
export const SLAM = 0.5;
export function slam(game, mayStand) {
  const { hero, me, world } = game, blow = (hero.absorbed ?? 0) * SLAM;
  const { reach = 1, push = 1 } = classOf(hero).abilities.find((a) => a.status === 'brace');
  hero.absorbed = 0;
  game.events.push({ type: 'burst', ...position(me), radius: reach + 0.5, look: 'steel' });
  sound(game, 'boom');
  // Those further out go first, and make room for the others.
  for (const m of near(game, me.to, reach).sort((a, b) => distance(b.to, me.to) - distance(a.to, me.to))) {
    if (m.under || m.flight) continue;
    const { needs, speed } = kindOf(m), { off, ...at } = m, start = position(at);
    const turn = Math.atan2(m.to.y - me.to.y, m.to.x - me.to.x);
    let ways = [0, 1, -1].map((n) => ({ dx: Math.round(Math.cos(turn + (n * Math.PI) / 4)), dy: Math.round(Math.sin(turn + (n * Math.PI) / 4)) }));
    for (let i = 0; speed && i < push; i++) {
      const { x, y } = m.to, can = mayStand(m);
      const way = ways.find(({ dx, dy }) => world.canStep(x, y, dx, dy) && can(x + dx, y + dy));
      if (!way) break;
      ways = [way]; // straight on from there
      Object.assign(m, { from: start, to: { x: x + way.dx, y: y + way.dy }, t: 0, pushed: true, dash: 0, rush: 0, way: null });
    }
    if (blow) hurt(game, m, blow * (needs && !hero.weapon[needs] ? GLANCES : 1), 'big');
    else wake(game, m);
  }
}

export function shove(game, from, squares) {
  const { world, me } = game;
  const at = me.to;
  if (world.at(at.x, at.y).lava || game.hero.status.brace) return; // no deeper
  if (game.hero.steady && game.rng() * 100 < game.hero.steady) { float(game, me, 'stood fast', 'heal'); return; }
  const turn = Math.atan2(at.y - from.y, at.x - from.x);
  const ways = [0, 1, -1].map((n) => {
    const dx = Math.round(Math.cos(turn + (n * Math.PI) / 4)), dy = Math.round(Math.sin(turn + (n * Math.PI) / 4));
    const cells = [];
    let { x, y } = at;
    while (cells.length < squares) {
      const t = world.at(x + dx, y + dy);
      if (dx && dy && !(world.open(x + dx, y) && world.open(x, y + dy))) break;
      if ((t.solid && !t.lava) || t.air || t.door || game.occupied(x + dx, y + dy)) break;
      cells.push({ x: (x += dx), y: (y += dy) });
      if (t.lava) return { cells, lava: true };
    }
    return { cells };
  });
  const { cells } = ways.filter((w) => w.lava).sort((a, b) => a.cells.length - b.cells.length)[0] ?? ways[0];
  if (!cells.length) return;
  me.shoved = [...cells];
  me.ashore = cells.at(-2) ?? { ...at };
  game.path = [];
  if (game.order && game.order.type !== 'attack') game.order = null;
}

// A spider's net pins the hero for a second. They can still fight, drink and
// cast. ESTIMATE: the odds of shaking it off, and all but how long it holds.
export const NET = { hold: 1, range: 5, every: [7, 10], grace: 2 };
export const netResist = (hero) => clamp(0.1 + (Math.max(hero.now.str, hero.now.dex) - 10) * 0.025, 0.1, 0.5);
export function throwNet(game, m) {
  const { me } = game;
  if (!game.casting?.pets) breakCast(game);
  sound(game, 'net');
  game.shots.push({ from: position(m), at: position(m), target: me, look: 'net', speed: 11, land() {
    caught(game, called(kindOf(m)));
  } });
}
export function caught(game, by) {
  const { hero, me, rng } = game;
  // A pack can't hold anyone for good: whoever gets loose stays loose for a moment.
  if (game.over || hero.status.net || game.time < (me.loose ?? 0)) return;
  if (hero.status.immune || rng() < netResist(hero)) {
    float(game, me, 'resisted', 'heal');
    me.loose = game.time + 0.5;
    return;
  }
  hero.status.net = NET.hold;
  me.loose = game.time + NET.hold + NET.grace;
  float(game, me, 'netted', 'hurt');
  say(game, `${by.replace(/^t/, 'T')} nets you.`, 'bad');
}

// Whoever has braced keeps their wits. Returns whether the hero was stunned.
export function stunHero(game, seconds) {
  const { hero, me } = game;
  if (hero.status.brace) return false;
  me.stun = Math.max(me.stun, seconds * (1 - hero.stunproof / 100));
  return true;
}

// The fear of death, Reed's: a bolt of death magic may leave the hero unable to strike,
// throw or shoot for a moment. Spells, potions and legs still work, and blows can still
// be blocked. Protection from death magic shortens it, and once it has passed it leaves
// the hero alone for `grace` seconds, however many there are. ESTIMATE: the numbers.
export const FEAR = { odds: 0.15, time: 3, grace: 8 };
export function frighten(game, by) {
  const { hero, me } = game;
  if (game.over || hero.status.fear || game.time < (me.brave ?? 0)) return false;
  if (hero.status.brace || hero.status.immune) { float(game, me, 'resisted', 'heal'); return false; }
  hero.status.fear = FEAR.time * (1 - hero.deathproof / 100);
  me.brave = game.time + hero.status.fear + FEAR.grace;
  float(game, me, 'disarmed', 'hurt');
  sound(game, 'curse');
  say(game, `${by.replace(/^t/, 'T')} puts the fear of death in you. You can’t strike, but you can cast.`, 'bad');
  return true;
}

export function slowHero(hero, seconds) {
  if (hero.status.immune) return false;
  hero.status.slow = Math.max(hero.status.slow ?? 0, seconds);
  return true;
}

// Ends a recall ring's work early. Whatever is aimed at the hero does, hit or miss. A hunter's
// call for the animals ends the same way, but there only what hits counts.
export function breakCast(game, why) {
  if (!game.casting) return;
  const what = game.casting.pets ? 'Resummoning' : 'Recall';
  game.casting = null;
  float(game, game.me, 'interrupted', 'miss');
  say(game, why ? `${why} ${what} broken off.` : `${what} broken off.${what === 'Recall' ? ' Ring kept.' : ''}`, 'bad');
}

export const BRACED = 0.5; // what is left of the damage to a hero who has braced. Reed's
// Reed's: a shield worth `hero.laststand` when health drops below a fifth. Several things
// that give one make a single, stronger shield, with one wait for them all. The wait is
// among the hero's cooldowns, so it goes on when the page is loaded again.
export const LAST_STAND = { below: 0.2, every: 600, time: 30 };
function lastStand(game) {
  const { hero } = game;
  if (!hero.laststand || hero.hp >= hero.maxHp * LAST_STAND.below || hero.cooldowns.laststand > 0) return;
  hero.cooldowns.laststand = LAST_STAND.every;
  hero.ward = hero.laststand;
  hero.status.ward = LAST_STAND.time;
  sound(game, 'holy');
  game.events.push({ type: 'burst', ...position(game.me), radius: 1.2, look: 'lightning' });
  float(game, game.me, 'Last Stand', 'heal');
  const by = Object.entries(hero.gear).filter(([, i]) => i && mods(i).laststand).map(([slot]) => (slot === 'hands' ? 'gauntlets' : slot));
  say(game, `The ${by.join(' and ') || 'shield'} ${by.length === 1 && by[0] !== 'gauntlets' ? 'blazes' : 'blaze'} blue. Last Stand: a shield of ${hero.laststand} holds in front of you.`, 'good');
}
// The One Ring's: a blow that would kill fills the hero up instead. Reed asked for something
// super powered. ESTIMATE: how often.
export const UNDYING = 600;
function undying(game) {
  const { hero } = game;
  if (!hero.undying || hero.cooldowns.undying > 0) return false;
  hero.cooldowns.undying = UNDYING;
  hero.hp = Math.round(hero.maxHp * Math.min(100, hero.undying) / 100);
  cure(hero);
  sound(game, 'level');
  game.events.push({ type: 'burst', ...position(game.me), radius: 3, look: 'holy' });
  float(game, game.me, 'not today', 'heal');
  say(game, 'You should be dead. The ring disagrees, and you’re whole again. It needs ten minutes before it can do that again.', 'good');
  return true;
}
// What no gear turns aside: it isn't a foe's.
const NATURE = new Set(['poison', 'fire', 'the water', 'the lava', 'a long fall', 'the cold']);
const DOOR = { from: 0.06, every: 10 }; // a hard blow takes this share of the hero's health
// Returns false if it went right through the hero.
// What a hero's resistance leaves of a kind of damage.
export const resisted = (hero, look) => 1 - ({ fire: hero.fireproof, ice: hero.fireproof, curse: hero.deathproof, dark: hero.deathproof, lightning: hero.stormproof }[look] ?? 0) / 100;
export function hurtHero(game, damage, by, look) {
  const { hero } = game, foes = !NATURE.has(by);
  if (game.over) return;
  breakCast(game);
  if (foes && hero.fade && game.rng() * 100 < hero.fade) { float(game, game.me, 'right through', 'heal'); return false; }
  damage *= resisted(hero, look);
  if (by === 'poison') damage *= 1 - hero.poisonproof / 100;
  if (hero.status.brace) {
    hero.absorbed = (hero.absorbed ?? 0) + damage * (1 - BRACED);
    damage *= BRACED;
  }
  if (foes && hero.hp < hero.maxHp * LOW) damage *= 1 - hero.grit / 100;
  if (foes && hero.guard && damage > hero.maxHp * DOOR.from && !(game.time < game.shut)) {
    game.shut = game.time + DOOR.every;
    damage *= 1 - hero.guard / 100;
    float(game, game.me, 'slammed shut', 'heal');
    sound(game, 'thud');
  }
  damage = Math.max(1, Math.round(damage));
  note(game, 'taken', damage);
  game.calm = 0;
  if (hero.status.ward) {
    const kept = Math.min(hero.ward, damage);
    hero.ward -= kept;
    damage -= kept;
    if (!hero.ward) delete hero.status.ward;
    float(game, game.me, `${kept} blocked`, 'heal');
    if (!damage) return;
  }
  hero.hp -= damage;
  float(game, game.me, String(damage), 'hurt');
  sound(game, 'hurt');
  game.events.push({ type: 'hurt', share: damage / hero.maxHp });
  if (hero.hp > 0) return void lastStand(game);
  if (undying(game)) return;
  hero.hp = 0;
  game.over = { by };
  note(game, 'deaths');
  hero.status = {};
  refresh(hero);
  sound(game, 'fall');
  game.events.push({ type: 'fell', by });
}
