// One boss, one hero of a fitting level, in the boss's own lair, many times over.
// It says how often the hero wins, how long it takes, how much health is
// left, and how low it went. Needs the packed area. Run: node test/duel.mjs [class] [bosses] [rounds]
// LEVEL sets the hero's level. Otherwise it is the boss's own, or 23 for the
// lords of Axe Glacier, or `over` levels more with OVER. IGNORE=1 goes for the boss alone. HARD=1 has the land on Hard.

import { readFileSync } from 'node:fs';
import { CLASSES } from '../game/rules/classes.js';
import { alive, inNova, known, purse } from '../game/rules/combat.js';
import { dire } from '../game/rules/hard.js';
import { addToBag, createHero, equip, gainXp, refresh, rollStats, xpFor } from '../game/rules/hero.js';
import { info, make, makeRing } from '../game/rules/items.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { suits } from '../game/rules/loot.js';
import { LORDS, makes, trophy } from '../game/rules/trophies.js';
import { BOSSES, landAt } from '../game/rules/places.js';
import { attack, createGame, foes, isVisible, quaff, spawn, travel, update, use, walkTo } from '../game/rules/sim.js';
import { AGATE_HEALTH } from '../game/rules/town.js';
import { DIRS, createWorld, distance, findPath, furnish } from '../game/rules/world.js';
import { behind } from '../game/rules/ways.js';
import { AREA, herd, idle, leaps, lurker, rngFrom, worthBracing } from './bot.mjs';

const REACTS = 0.3; // seconds before the hero sees that the ground is marked

// Gear a hero has at about that level.
const KITS = [
  [1, 1, 'chain', 'steelshield', 'helm', 'gloves', 'boots'],
  [9, 2, 'plate', 'steelshield', 'winghelm', 'steelgloves', 'crocboots'],
  [16, 2, 'yasplate', 'yasshield', 'yashelm', 'yasgloves', 'yasboots'],
  [20, 3, 'dragonplate', 'dragonshield', 'dragonhelm', 'dragongloves', 'dragonboots', 'dragonleggings', 'dragonbracer', 'dragonbracer'],
  [27, 3, 'koboldplate', 'koboldshield', 'koboldhelm', 'koboldgloves', 'koboldboots', 'koboldleggings', 'koboldbracer', 'koboldbracer'],
  [32, 3, 'cloudplate', 'cloudshield', 'cloudhelm', 'cloudgloves', 'cloudboots', 'cloudleggings', 'cloudbracer', 'cloudbracer'],
  [37, 3, 'sunplate', 'sunshield', 'sunhelm', 'sungloves', 'sunboots', 'sunleggings', 'sunbracer', 'sunbracer'],
];
const CLOTH = { chain: 'robe', plate: 'archrobe', yasplate: 'yasrobe', dragonplate: 'dragonrobe', koboldplate: 'koboldrobe', cloudplate: 'cloudrobe', sunplate: 'sunrobe' };
const SCALES = { chain: 'leather', plate: 'lizard', yasplate: 'griffinvest', dragonplate: 'wyrmhide', koboldplate: 'wyvernmail', cloudplate: 'cloudscale', sunplate: 'sunscale' };
const THIEF = { mace: ['mace', 'flail', 'yasmace', 'dragonmace', 'koboldmace', 'cloudmace', 'sunmace'], bow: ['lightcrossbow', 'crossbow', 'yasbow', 'dragonbow', 'koboldbow', 'cloudbow', 'sunbow'] };
const ARMS = { bow: THIEF.bow, dagger: ['dagger', 'misericorde', 'yasdagger', 'dragondagger', 'kobolddagger', 'clouddagger', 'sundagger'], sword: ['shortsword', 'broadsword', 'yasblade', 'dragonblade', 'koboldblade', 'cloudblade', 'sunblade'], staff: ['staff', 'ebonystaff', 'yasstaff', 'dragonstaff', 'koboldstaff', 'cloudstaff', 'sunstaff'] };

const LOOT = ['Crown of the cursed king', 'Claws of Asmodeus', 'Rover’s jade collar', 'Carfel’s ring', 'Signet of the Autocrat', 'Wendy’s whirlwind ring', 'Daisy’s ring of fire and ice'];

// TROPHIES=1 is a hero who has been after the bosses: two thirds of the gear bears
// the name of one up to six levels below, and the best armour of a dragon, rings,
// amulet, bracers and leggings that any of those before this level are known for.
function decorate(hero, level, rng, needs) {
  const lords = Object.entries(MONSTERS).filter(([id, m]) => m.boss && m.level < level).sort(([, a], [, b]) => a.level - b.level);
  const known = lords.flatMap(([, m]) => m.loot.flatMap((l) => l.choice ?? [l])).filter((l) => info(l).slot && suits(hero, l));
  const late = lords.filter(([id, m]) => LORDS[id] && m.level >= level - 6);
  for (const [slot, item] of Object.entries(hero.gear)) {
    if (/^ring|amulet/.test(slot) || (slot === 'weapon' && needs === 'silver') || !late.length || rng() > 0.67) continue;
    const [id, m] = late[Math.floor(rng() * late.length)], { slot: type, skill, icon } = info(item);
    const base = makes(id, m.level, landAt(...BOSSES.find((b) => b.kind === id).at), type).find((b) => (type === 'weapon' ? info(make(b)).skill === skill : type !== 'body' || (info(make(b)).icon === icon)));
    const glows = !base || type !== 'weapon' || needs !== 'glow' || info(make(base)).glow; // never a step back from what bites
    if (base && glows) hero.gear[slot] = trophy(hero, id, m.level, base);
  }
  const hide = known.filter((l) => info(l).slot === 'body' && info(l).icon === 'scales').at(-1), amulet = known.filter((l) => info(l).slot === 'amulet').at(-1);
  if (hide && rng() < 0.67) hero.gear.body = structuredClone(hide);
  if (amulet) hero.gear.amulet = structuredClone(amulet);
  known.filter((l) => l.base === 'ring').slice(-4).forEach((l, i) => { hero.gear[`ring${i ? i + 1 : ''}`] = structuredClone(l); });
  // And the last leggings and two bracers with a power of their own.
  const last = (type) => known.filter((l) => l.name && info(l).slot === type);
  for (const [slot, item] of [['legs', last('legs').at(-1)], ['wrist', last('wrist').at(-1)], ['wrist2', last('wrist').at(-2)]]) if (item) hero.gear[slot] = structuredClone(item);
  Object.assign(hero, { drakes: Math.min(10, Math.floor(level / 3)), boon: level > 15 ? AGATE_HEALTH : 0 });
}

export function dressed(cls, level, needs) {
  const rng = rngFrom(level);
  const hero = createHero({ name: 'Duel', cls: cls === 'knight' ? 'fighter' : cls, stats: rollStats(cls === 'knight' ? 'fighter' : cls, rng) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  if (cls === 'knight') hero.cls = 'knight';
  const caster = !!CLASSES[hero.cls].magicStat && cls !== 'thief', skill = caster ? 'staff' : { thief: 'dagger', martial: 'hand', hunter: 'bow' }[cls] ?? 'sword';
  if (cls === 'thief' && process.env.WITH) hero.skills[process.env.WITH] = { level: level + 1, xp: 0 };
  for (const s of [skill, 'magic']) if (hero.skills[s]) hero.skills[s].level = level + 1;
  const tier = KITS.findLastIndex(([from]) => level >= from), [, plus, ...kit] = KITS[tier];
  // OFF=returnhammer, or whatever else, goes in the offhand.
  // WITH=mace or WITH=bow gives a thief that instead of a dagger.
  const arm = cls === 'thief' && process.env.WITH ? (needs === 'silver' && process.env.WITH === 'mace' ? 'silvermace' : THIEF[process.env.WITH][tier]) : needs === 'silver' && skill === 'sword' ? (level < 16 ? 'silversword' : 'silverblade') : needs === 'silver' && skill === 'dagger' ? 'silverdagger' : ARMS[skill]?.[tier];
  for (const base of [arm, ...kit]) {
    if (!base || ((caster || ['thief', 'martial', 'hunter'].includes(cls)) && /shield/.test(base))) continue; // a martial artist's hands are empty
    addToBag(hero, { ...make((caster ? CLOTH[base] : (['thief', 'martial', 'hunter'].includes(cls)) && SCALES[base]) || base), plus: base === arm && needs ? Math.max(3, plus) : plus }); equip(hero, hero.bag.at(-1));
  }
  // OVERLORD=1 is a hero who has all that the Overlord leaves.
  if (process.env.OVERLORD) for (const [slot, item] of Object.entries(hero.gear)) {
    const base = { dagger: 'overdagger', sword: 'overblade', mace: 'overmace', staff: 'overlordstaff', bow: 'overbow' }[info(item).skill]
      ?? { shield: 'overshield', head: 'overcrown', body: caster ? 'overrobe' : skill === 'sword' ? 'overplate' : 'overmail', hands: 'overgloves', feet: 'overboots', legs: 'overleggings', wrist: 'overbracer', wrist2: 'overbracer' }[slot];
    hero.gear[slot] = { ...make(base), plus: 4 };
  }
  if (process.env.OFF && cls === 'thief') { addToBag(hero, { ...make(process.env.OFF), plus }); equip(hero, hero.bag.at(-1), 'shield'); }
  // DIRE=1 is a hero who has been at it for a while: dire gear, tempered twice.
  if (process.env.DIRE) {
    for (const [slot, item] of Object.entries(hero.gear)) { hero.gear[slot] = dire(item, level + 2, rng); hero.gear[slot].plus += 2; }
  }
  if (level >= 20) {
    for (const base of [caster ? 'intring' : 'deathring', 'strring', 'dexring', 'wisring']) { addToBag(hero, makeRing(base, 'rare', 4)); equip(hero, hero.bag.at(-1)); }
    hero.drakes = 5;
  }
  // LOOTED=1 is a hero who has beaten the lords on the way and wears what they
  // left, as Reed's does: 729 health at level 29, twice that of the plain one.
  if (process.env.LOOTED && level >= 27) {
    for (const [slot, item] of Object.entries(hero.gear)) if (/^kobold/.test(item.base)) hero.gear[slot].plus = 6;
    for (const slot of Object.keys(hero.gear)) if (/^ring|amulet/.test(slot)) delete hero.gear[slot];
    const won = Object.values(MONSTERS).flatMap((m) => m.loot ?? []).flatMap((l) => l.choice ?? [l]);
    for (const name of LOOT) { addToBag(hero, { ...make(won.find((l) => l.name === name).base), ...won.find((l) => l.name === name) }); equip(hero, hero.bag.at(-1)); }
    Object.assign(hero, { drakes: 10, boon: AGATE_HEALTH });
  }
  if (process.env.TROPHIES) decorate(hero, level, rng, needs);
  for (let n = 0; n < Number(process.env.CURES ?? 5); n++) addToBag(hero, make('antidote'));
  refresh(hero);
  Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp, st: hero.maxSt });
  return hero;
}

// Someone who sees marked ground a moment after it is marked, and leaves it by the
// shortest way. Call it at every step.
export function dodger(game) {
  const { world } = game;
  // Whoever fights hand to hand has to stand in a storm that never ends.
  const borne = (z) => z.gale && game.hero.weapon.range <= 1;
  const seen = new Map(); // marks, by when they were first there
  const hot = (x, y) => world.at(x, y).lava
    || game.zones.some((z) => !borne(z) && game.time - (seen.get(z) ?? game.time) >= REACTS && z.cells.some((c) => c.x === x && c.y === y))
    || game.perils.some((p) => p.type === 'saw' && [0, 0.15, 0.3, 0.45].some((t) => Math.hypot(p.at.x + p.way.x * 2.4 * t - x, p.at.y + p.way.y * 2.4 * t - y) < 0.7))
    || game.shots.some((s) => s.way && [0, 0.15, 0.3, 0.45].some((t) => Math.hypot(s.at.x + s.way.x * s.speed * t - x, s.at.y + s.way.y * s.speed * t - y) < 0.6));
  const hail = (x, y) => game.zones.some((z) => z.hail && z.burning && !borne(z) && z.cells.some((c) => c.x === x && c.y === y));
  // The first step of the shortest way to quiet ground, and not through hail for whoever is still out of it.
  return () => {
    const { to } = game.me;
    for (const z of game.zones) if (!seen.has(z)) seen.set(z, game.time);
    if (!hot(to.x, to.y)) return null;
    const known = new Set([world.key(to.x, to.y)]);
    const inside = hail(to.x, to.y);
    let edge = [{ ...to, first: null }];
    for (let n = 0; n < 7 && edge.length; n++) {
      const next = [];
      for (const c of edge) for (const [dx, dy] of DIRS) {
        const x = c.x + dx, y = c.y + dy, k = world.key(x, y);
        if (known.has(k) || !world.canStep(c.x, c.y, dx, dy) || world.at(x, y).air || world.at(x, y).fire || game.occupied(x, y) || (!inside && hail(x, y))) continue;
        known.add(k);
        const first = c.first ?? { dx, dy };
        if (!hot(x, y)) return first;
        next.push({ x, y, first });
      }
      edge = next;
    }
    return null;
  };
}

// What someone does who has read what is said about a boss's own ways, a moment
// after it begins. A step, or 'hold' for no blow and no step, or null for nothing special.
export function wits(game, boss) {
  const { world, me } = game, at = me.to;
  const seen = (p) => (p.age ?? 0) >= REACTS + 0.1;
  const step = (worth) => DIRS.filter(([dx, dy]) => world.canStep(at.x, at.y, dx, dy) && !world.at(at.x + dx, at.y + dy).water && !game.occupied(at.x + dx, at.y + dy)
    && !game.zones.some((z) => z.cells.some((c) => c.x === at.x + dx && c.y === at.y + dy)))
    .map(([dx, dy]) => ({ dx, dy, n: worth({ x: at.x + dx, y: at.y + dy }) })).sort((a, b) => a.n - b.n)[0];
  const to = (goal) => {
    const [next] = findPath(world, at, goal, (x, y) => (game.occupied(x, y) ? 50 : world.at(x, y).water ? 20 : 0), 900);
    return next && !game.occupied(next.x, next.y) ? { dx: next.x - at.x, dy: next.y - at.y } : step((c) => Math.hypot(c.x - goal.x, c.y - goal.y));
  };
  for (const p of game.perils) {
    if (p.type === 'order' && seen(p)) return p.word === 'HALT!' ? 'hold' : step(() => game.rng()) ?? null;
    if (p.type === 'dusk' && seen(p) && Math.hypot(at.x - p.at.x, at.y - p.at.y) > p.r - 0.6) return to({ x: Math.round(p.at.x), y: Math.round(p.at.y) });
    if (p.type === 'noon' && seen(p) && Math.hypot(at.x - p.at.x, at.y - p.at.y) < p.r + 0.9) return step((c) => 0.6 * distance(c, boss.to) - Math.hypot(c.x - p.at.x, c.y - p.at.y));
    if (p.type === 'bolt' && seen(p)) {
      const [spire] = game.monsters.filter((m) => m.kind === 'spire').sort((a, b) => distance(a.to, at) - distance(b.to, at));
      if (spire) return distance(spire.to, at) <= 1 ? 'stay' : to(spire.to);
    }
    if (p.type === 'barrel' && seen(p) && !p.taken) return distance(p.at, at) ? to(p.at) : 'stay';
    if (p.type === 'bone' && seen(p) && !p.taken) return to(p.at);
    if (p.type === 'cold') {
      const [fire] = [...p.fires].sort((a, b) => distance(a, at) - distance(b, at));
      if (p.chill > 0.72) p.going = true;
      if (p.chill < 0.15) p.going = false;
      if (p.going && fire) return Math.hypot(fire.x - at.x, fire.y - at.y) < 1.6 ? 'stay' : to(fire);
    }
  }
  if (boss.mirror > 0) return 'hold';
  if (boss.kind === 'doorkeeper' && boss.state === 'hunt' && game.hero.weapon.range <= 1 && distance(boss.to, at) <= 2 && !behind(boss, at)) {
    const back = { x: boss.to.x - Math.cos(boss.face) * 1.2, y: boss.to.y - Math.sin(boss.face) * 1.2 };
    return step((c) => Math.hypot(c.x - back.x, c.y - back.y));
  }
  return null;
}

let area = null;
export const areaNow = () => (area ??= furnish(JSON.parse(readFileSync(AREA))));
// The two of them, a few steps apart.
export function meet(cls, kind, seed, level = Math.min(40, MONSTERS[kind].level), hard = false) {
  const lair = BOSSES.find((b) => b.kind === kind);
  const world = createWorld(areaNow()), rng = rngFrom(seed), hero = dressed(cls, level, MONSTERS[kind].needs);
  const game = createGame(world, hero, { random: rng, populate: false, hard: hard ? { [landAt(...lair.at)]: true } : {} });
  const { at: [hx, hy], guards } = lair, home = { x: hx, y: hy };
  const boss = spawn(game, kind, home, { special: 1 });
  for (let n = 0; n < (guards?.[2] ? 0 : guards?.[1] ?? 0); n++) {
    const side = DIRS.map(([dx, dy]) => ({ x: hx + dx, y: hy + dy })).find((c) => world.open(c.x, c.y) && !game.occupied(c.x, c.y));
    if (side) spawn(game, guards[0], side);
  }
  // The hero comes in from a few steps off, on ground that is not next to a wall if there is any.
  const near = [];
  for (let y = home.y - 5; y <= home.y + 5; y++) for (let x = home.x - 5; x <= home.x + 5; x++) {
    const t = world.at(x, y), d = distance({ x, y }, home);
    if (!t.solid && !t.air && !t.fire && !t.door && d >= 2 && d <= 5 && world.sees(home.x, home.y, x, y) && !game.occupied(x, y)) near.push({ x, y, roomy: DIRS.filter(([dx, dy]) => world.open(x + dx, y + dy)).length - (t.water ? 5 : 0) });
  }
  near.sort((a, b) => b.roomy - a.roomy);
  travel(game, near[Math.floor(rng() * Math.min(6, near.length))]);
  return { game, boss };
}
// Larry and Harvey share a room, and so a fight.
const TWIN = { larry: 'harvey', harvey: 'larry' };
function pair({ game, boss }) {
  if (!TWIN[boss.kind]) return { game, boss };
  const [x, y] = BOSSES.find((b) => b.kind === TWIN[boss.kind]).at;
  if (game.me.to.x === x && game.me.to.y === y) travel(game, { x: x - 2, y: y - 2 });
  const other = spawn(game, TWIN[boss.kind], { x, y }, { special: 2 });
  return { game, boss, next: () => [boss, other].find(alive) };
}
export function duel(cls, kind, seed, { level, hard = !!process.env.HARD, spy = () => {}, set, ignore } = {}) {
  // With `ignore`, the hero goes for the boss whoever else is there.
  // `set` is another fight than one in a boss's lair: { game, boss, next }, where `next` says who follows a dead foe.
  const { game, boss: first, next } = set ?? pair(meet(cls, kind, seed, level, hard)), { hero } = game;
  let boss = first;
  const away = dodger(game), lurk = lurker(game), start = game.time;
  let input = { dx: 0, dy: 0 }, moves = 0, plan = null, low = 1;
  while ((alive(boss) || (boss = next?.() ?? boss, alive(boss))) && !game.over && game.time - start < 400) {
    const about = MONSTERS[boss.kind];
    const wise = process.env.DULL ? null : wits(game, boss), step = away() ?? (typeof wise === 'object' ? wise : null);
    if (Math.round(game.time * 20) % 3 === 0) {
      const share = hero.hp / hero.maxHp;
      herd(game);
      const fresh = known(hero).find((a) => a.kind === 'refresh' && !(hero.cooldowns[a.id] > 0));
      // CURES=0 is a hero who has brought no mugwort.
      if (hero.status.poison > 0 && hero.status.poison < 5.2 && hero.poison > hero.maxHp * 0.05) quaff(game, 'antidote');
      if (fresh && (share < 0.7 || hero.mp < hero.maxMp * 0.4)) use(game, fresh);
      const cure = known(hero).find((a) => a.kind === 'heal' && !(hero.cooldowns[a.id] > 0));
      if (cure && share < (cure.share ? 0.4 : 0.6) && hero[purse(hero)] >= cure.cost) use(game, cure);
      else if (share < 0.6 && !(hero.cooldowns.balm > 0)) quaff(game, 'balm');
      else if (!hero.status.balm && (share < 0.3 || (hero.maxMp && hero.mp / hero.maxMp < 0.1))) quaff(game, 'elixir');
      const out = lurk();
      if (out) { input = step ?? out; update(game, 1 / 20, input); game.events.length = 0; continue; }
      if (wise === 'hold') { Object.assign(game, { order: null, path: [], target: null }); input = step ?? { dx: 0, dy: 0 }; update(game, 1 / 20, input); game.events.length = 0; low = Math.min(low, hero.hp / hero.maxHp); continue; }
      const helpers = foes(game).filter((m) => m !== boss && m.state === 'hunt');
      // Of a court that comes back once all are dead, one is left alive. ALL=1 is a hero who hasn't noticed.
      if (about.calls?.again && helpers.length < 2 && !process.env.ALL) helpers.length = 0;
      const m = (!ignore && helpers.find((h) => !boss.guarded || h.master === boss)) || boss;
      if (isVisible(game, m)) {
        leaps(game, m);
        for (const a of known(hero).slice().reverse()) {
          if (a.kind === 'leap' || (a.kind === 'spin' && distance(m.to, game.me.to) > 1)) continue;
          if (idle(game, a, m) || ['heal', 'refresh', 'decoy', 'cleanse', 'turn'].includes(a.kind) || a.status === 'light' || hero.cooldowns[a.id] > 0 || a.id === 'hide' || (a.id === 'riposte' && distance(m.to, game.me.to) > 2)) continue;
          if (a.status === 'brace' && !worthBracing(game)) continue;
          if (a.kind === 'nova' && !inNova(game, a).length) continue;
          if ((a.kind === 'buff' && hero.status[a.status]) || about[`${a.look}proof`] || a.cost > hero[purse(hero)] * 0.7) continue;
          game.target = m;
          use(game, a);
          break;
        }
        if (game.allies.length) { game.target = m; if (distance(m.to, game.me.to) > 7) { if (!game.order) attack(game, m); } else if (!game.order?.then) game.order = null; }
        else if (game.order?.type !== 'attack' || game.target !== m) { const then = game.order?.then; attack(game, m); if (then) game.order.then = then; }
      }
      else if (!boss.under && !step) walkTo(game, boss.to);
      if (wise === 'stay' && !step && game.order) game.order = null;
      input = step ?? { dx: 0, dy: 0 };
    }
    update(game, 1 / 20, input);
    if (boss.plan && boss.plan !== plan) moves++;
    plan = boss.plan;
    low = Math.min(low, hero.hp / hero.maxHp);
    spy(game, boss);
    game.events.length = 0;
  }
  return { won: !alive(boss) && !game.over, time: game.time - start, left: game.over ? 0 : hero.hp / hero.maxHp, foe: boss.hp / boss.maxHp, by: game.over?.by, moves, low: Math.max(0, low) };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [cls = 'fighter', list = 'all', rounds = 6] = process.argv.slice(2);
  const kinds = list === 'all' ? [...new Set(BOSSES.map((b) => b.kind))] : list.split(',');
  for (const kind of kinds) {
    const level = Number(process.env.LEVEL ?? 0) || MONSTERS[kind].level + Number(process.env.OVER ?? 0);
    const all = Array.from({ length: Number(rounds) }, (_, i) => duel(cls, kind, i + 1, { level, ignore: !!process.env.IGNORE }));
    const mean = (key, of = all) => of.reduce((n, r) => n + r[key], 0) / (of.length || 1);
    const won = all.filter((r) => r.won);
    console.log(kind.padEnd(12), `level ${level}`.padEnd(9), `won ${won.length}/${all.length}`.padEnd(10), `${mean('time').toFixed(0)} s`.padEnd(6), `${mean('moves').toFixed(1)} moves`.padEnd(11), `left ${(mean('left', won) * 100).toFixed(0)}%`.padEnd(10), `lowest ${(mean('low') * 100).toFixed(0)}%`.padEnd(12), won.length < all.length ? `foe had ${(mean('foe', all.filter((r) => !r.won)) * 100).toFixed(0)}%` : '');
  }
}
