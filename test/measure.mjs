// Measures what each class deals, takes and heals, and by which ability, for the
// class dashboard. The game itself knows nothing of it: health is watched from
// outside. Run: node test/measure.mjs packs|bosses|act1|mine <class> [save.json]
// It prints one line of JSON for each fight or, for act1, for each level played.

import { readFileSync } from 'node:fs';
import { CLASSES } from '../game/rules/classes.js';
import { alive } from '../game/rules/combat.js';
import { refresh, swapSets } from '../game/rules/hero.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { createGame, spawn } from '../game/rules/sim.js';
import { createWorld } from '../game/rules/world.js';
import { current } from '../game/save.js';
import { play, rngFrom } from './bot.mjs';
import { dressed, duel, meet } from './duel.mjs';

export const LEVELS = [3, 5, 8, 10, 15, 20, 25, 30, 35, 40];
export const LADDER = ['trog', 'ydnac', 'dragon', 'vlad', 'mama', 'overlord', 'lucy', 'hollowsun'];
Error.stackTraceLimit = 14;

// Who called, by the names of functions on the way here.
const callers = () => new Error().stack;
const from = (stack, ...names) => names.some((n) => new RegExp(`at (?:Object\\.)?${n} `).test(stack));

// Watches one game. `tally.dealt` and `tally.healed` are by source, the rest are sums.
export function watch(game) {
  const { hero } = game, names = Object.fromEntries(Object.values(CLASSES).flatMap((c) => c.abilities.map((a) => [a.id, a.name]))); // of all, since a fighter can become a knight
  const tally = { dealt: {}, healed: {}, taken: 0, blocked: 0, paid: 0, used: {} };
  let ability = null, shot = null;
  const add = (o, k, n) => { if (n > 0) o[k] = (o[k] ?? 0) + n; };

  const dealer = () => {
    const s = callers();
    if (from(s, 'rains') && hero.cls === 'wizard') return names.icestorm;
    if (from(s, 'smoulders')) return hero.cls === 'hunter' ? 'Pets' : names.unite;
    if (from(s, 'trap')) return names.trap;
    if (from(s, 'rains') && hero.cls === 'martial') return names.stormfist;
    if (shot) return shot;
    if (from(s, 'useAbility')) return names[ability];
    if (s.includes('allies.js') && from(s, 'allyTurn')) return hero.cls === 'hunter' ? 'Pets' : names.cairn;
    if (from(s, 'heroStrike', 'heroFights', 'monsterStrike')) return 'Weapon';
    if (from(s, 'monsterTurn')) return names.venom ?? 'Weapon';
    return 'Weapon';
  };
  const healer = () => {
    const s = callers();
    if (from(s, 'clocks') && from(s, 'heal')) return hero.status.balm ? 'Potions' : names.refresh ?? 'Potions';
    if (from(s, 'drink', 'quaff')) return 'Potions';
    if (from(s, 'useAbility')) return names[ability];
    if (from(s, 'allies')) return names.bell;
    if (from(s, 'clocks')) return hero.status.hidden ? names.hide : 'Rest and gear';
    return null;
  };
  const guard = (o, key, change) => {
    let now = o[key];
    Object.defineProperty(o, key, { enumerable: true, configurable: true, get: () => now, set(v) { const was = now; now = v; if (v !== was) change(was, v); } });
  };

  guard(hero, 'hp', (was, now) => {
    if (now > was) { const by = healer(); if (by) add(tally.healed, by, now - was); return; }
    const s = callers();
    if (from(s, 'hurtHero')) tally.taken += was - Math.max(0, now); else if (from(s, 'call')) tally.paid += was - now;
  });
  guard(hero, 'ward', (was, now) => { if (now < was && from(callers(), 'hurtHero')) tally.blocked += was - now; });
  hero.cooldowns = new Proxy(hero.cooldowns, { set(o, k, v) {
    if (names[k] && (v > (o[k] ?? 0) || (v === 0 && !o[k])) && from(callers(), 'useAbility')) { ability = k; tally.used[names[k]] = (tally.used[names[k]] ?? 0) + 1; }
    o[k] = v;
    return true;
  } });

  // A shot is remembered with whoever sent it, for when it lands.
  const tag = (list) => {
    list.push = (...all) => {
      for (const s of all) {
        if (!s.land || s.target === game.me || s.target?.ally) continue;
        const stack = callers();
        const by = from(stack, 'useAbility') ? names[ability] : from(stack, 'allyTurn') ? hero.cls === 'hunter' ? 'Pets' : (s.look === 'thorn' ? names.bramble : names.wisp) : 'Weapon';
        const { land } = s;
        s.land = (...args) => { shot = by; try { return land(...args); } finally { shot = null; } };
      }
      return Array.prototype.push.apply(list, all);
    };
    return list;
  };
  let shots = tag(game.shots);
  Object.defineProperty(game, 'shots', { configurable: true, get: () => shots, set(v) { shots = tag(v); } });

  // Call it at every step: it finds whoever is new.
  const seen = new WeakSet();
  const look = () => {
    for (const m of game.monsters) {
      if (seen.has(m)) continue;
      seen.add(m);
      guard(m, 'hp', (was, now) => { if (now < was && from(callers(), 'hurt')) add(tally.dealt, dealer(), was - Math.max(0, now)); });
    }
  };
  look();
  return { tally, look };
}

const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 10) / 10]));
const line = (about, { hero }, { tally }, more) => console.log(JSON.stringify({ ...about, maxHp: hero.maxHp, ...more, taken: Math.round(tally.taken), blocked: Math.round(tally.blocked), paid: Math.round(tally.paid), dealt: round(tally.dealt), healed: round(tally.healed), used: tally.used }));

// Four waves of three ordinary foes of about the hero's level, in an open field, with
// no rest between. A seed gives the same twelve to every class.
const WAVES = 4;
const TILES = { 1: { name: 'Floor', order: 0 } }, FIELD = { width: 31, height: 21 };
const ordinary = Object.entries(MONSTERS).filter(([, k]) => !k.boss && !k.needs && k.swims !== 'only' && !k.calls);
export const fieldGame = (hero, seed, level) => {
  const pick = rngFrom(seed * 977 + level), near = [...ordinary].filter(([, k]) => k.level <= level);
  const top = Math.max(...near.map(([, k]) => k.level)), kinds = near.filter(([, k]) => k.level >= top - 1).map(([id]) => id);
  const world = createWorld({ ...FIELD, tiles: TILES, stacks: [[1]], cells: Array.from({ length: FIELD.height }, () => Array(FIELD.width).fill(0)) }, []);
  const game = createGame(world, hero, { at: [15, 10], random: rngFrom(seed), populate: false });
  const from = (o) => Math.hypot(o.to.x - game.me.to.x, o.to.y - game.me.to.y);
  let waves = 0;
  const wave = () => {
    waves++;
    const { x, y } = game.me.to, right = x <= FIELD.width / 2 ? 1 : -1, low = Math.min(FIELD.height - 6, Math.max(5, y));
    return [[x + 6 * right, low], [x + 5 * right, low - 4], [x + 5 * right, low + 4]].map(([cx, cy]) => spawn(game, kinds[Math.floor(pick() * kinds.length)], { x: cx, y: cy }, { state: 'hunt' }))[0];
  };
  const next = () => game.monsters.filter(alive).sort((a, b) => from(a) - from(b))[0] ?? (waves < WAVES ? wave() : null);
  return { game, boss: wave(), next };
};
function fight(about, cls, kind, seed, set) {
  const w = watch(set.game);
  const r = duel(cls, kind, seed, { set, spy: w.look });
  line({ ...about, seed }, set.game, w, { won: !set.game.over && (kind === 'pack' ? !set.next() : !alive(set.boss)), time: Math.round(r.time * 10) / 10, left: Math.round(r.left * 100) / 100, by: r.by });
}

// A saved hero, rested, with the weapon set in hand.
export function mine(file, name) {
  const lines = readFileSync(file, 'utf8').split('\n').filter((l) => l.includes('"id"')).map((l) => JSON.parse(l));
  for (const d of lines) {
    if (!d.data.save) continue;
    const save = current(JSON.parse(d.data.save));
    if (save.hero.name === name) return save.hero;
  }
  throw new Error(`no ${name}`);
}
const rested = (hero) => {
  const h = structuredClone(hero);
  Object.assign(h, { status: {}, cooldowns: {}, ward: 0 });
  // Reed carries a bow as well: the bots fight with whatever is the class's own.
  if (h.weapon.kind === 'bow' && h.spare.weapon) swapSets(h);
  refresh(h);
  return Object.assign(h, { hp: h.maxHp, mp: h.maxMp, st: h.maxSt });
};

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [test, cls, file] = process.argv.slice(2), N = Number(process.env.N ?? 20);
  const levels = LEVELS.filter((l) => cls !== 'knight' || l >= 8);
  if (test === 'packs') for (const level of levels) for (let seed = 1; seed <= N; seed++) {
    fight({ test, cls, level }, cls, 'pack', seed, fieldGame(dressed(cls, level), seed, level));
  }
  if (test === 'bosses') for (const kind of LADDER) for (let seed = 1; seed <= N; seed++) {
    const { level } = MONSTERS[kind];
    if (cls === 'knight' && level < 8) continue;
    fight({ test, cls, level, kind, name: MONSTERS[kind].name }, cls, kind, seed, meet(cls, kind, seed, level));
  }
  if (test === 'mine') {
    const hero = mine(file, cls);
    for (let seed = 1; seed <= N; seed++) {
      const at = { cls: hero.cls, level: hero.level };
      fight({ test: 'mine', who: cls, ...at }, hero.cls, 'pack', seed, fieldGame(rested(hero), seed, hero.level));
      fight({ test: 'typical', who: cls, ...at }, hero.cls, 'pack', seed, fieldGame(dressed(hero.cls, hero.level), seed, hero.level));
    }
  }
  if (test === 'act1') for (const seed of (process.env.SEEDS ?? '1').split(',').map(Number)) {
    let w = null, was = null, at = null, start = 0, deaths = 0;
    const falls = [];
    const close = (game) => { if (w) { const t = structuredClone(w.tally); line({ test, cls, seed, level: at }, game, { tally: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' ? v - was[k] : Object.fromEntries(Object.entries(v).map(([n, x]) => [n, x - (was[k][n] ?? 0)]))])) }, { time: Math.round(game.time - start), deaths }); was = t; } };
    const r = play(cls, seed, { hours: Number(process.env.H ?? 1.5), spy(game) {
      if (!w) { w = watch(game); was = structuredClone(w.tally); at = game.hero.level; }
      w.look();
      if (game.over && !falls.includes(game.over)) { falls.push(game.over); deaths++; }
      if (game.hero.level !== at) { close(game); at = game.hero.level; start = game.time; deaths = 0; }
    } });
    close(r.game);
    console.log(JSON.stringify({ test: 'run', cls, seed, won: r.won, minutes: r.minutes, level: r.level, deaths: r.deaths, by: falls.map((f) => f.by), kills: Object.values(r.kills).reduce((a, b) => a + b, 0) }));
  }
}
