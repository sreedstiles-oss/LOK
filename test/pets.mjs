// How the hunter's animals fare: how often they fall, what hurts them, and how much of
// the damage is theirs. Four waves of three ordinary foes with no rest between, or a boss in its lair.
// The bot never calls back one that fell. Run: node test/pets.mjs [packs|bosses] [levels or bosses] [rounds]
// GEAR as in duel.mjs. MINE=<file> takes a saved hero, `{ "hero": … }`, instead of a made one.

import { readFileSync } from 'node:fs';
import { alive } from '../game/rules/combat.js';
import { CREATURES } from '../game/rules/allies.js';
import { refresh } from '../game/rules/hero.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { dressed, duel, meet } from './duel.mjs';
import { fieldGame, watch } from './measure.mjs';

const mine = () => {
  const { hero } = JSON.parse(readFileSync(process.env.MINE));
  Object.assign(hero, { status: {}, cooldowns: {}, ward: 0 });
  delete hero.pack;
  refresh(hero);
  return Object.assign(hero, { hp: hero.maxHp, st: hero.maxSt });
};

export function petFight(set, kind, seed) {
  const { game } = set, w = watch(game), seen = new Set(), roles = {};
  const at = () => roles, start = game.time;
  for (const role of ['tank', 'range']) roles[role] = { up: 0, end: null, direct: 0, ground: 0, low: 1, hits: 0 };
  let steps = 0;
  const r = duel('hunter', kind, seed, { set, spy() {
    w.look();
    steps++;
    for (const a of game.allies) {
      const it = roles[CREATURES[a.ally].role];
      it.up++;
      it.low = Math.min(it.low, a.hp / a.maxHp);
      it.max = a.maxHp;
      if (seen.has(a)) continue;
      seen.add(a);
      let hp = a.hp;
      Object.defineProperty(a, 'hp', { get: () => hp, set(v) {
        if (v < hp) { const s = new Error().stack; if (/hurtAlly/.test(s)) { it[/at zones|at smoulder /.test(s) ? 'ground' : 'direct'] += hp - v; it.hits++; } }
        if (v <= 0) it.end = game.time - start;
        hp = v;
      } });
    }
  } });
  const dealt = Object.values(w.tally.dealt).reduce((a, b) => a + b, 0);
  return { ...r, won: !game.over && (kind === 'pack' ? !set.next() : !alive(set.boss)), steps, roles: at(), share: (w.tally.dealt.Pets ?? 0) / dealt, dps: dealt / r.time, hp: game.hero.maxHp };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [test = 'packs', list = '5,13,20,30,40', rounds = 12] = process.argv.slice(2);
  for (const what of list.split(',')) {
    const all = Array.from({ length: Number(rounds) }, (_, i) => {
      const seed = i + 1;
      if (test === 'packs') return petFight(fieldGame(process.env.MINE ? mine() : dressed('hunter', Number(what)), seed, Number(what)), 'pack', seed);
      const set = meet('hunter', what, seed, Number(process.env.LEVEL ?? 0) || Math.min(40, MONSTERS[what].level));
      if (process.env.MINE) { Object.assign(set.game.hero, mine()); }
      return petFight(set, what, seed);
    });
    const mean = (of) => all.reduce((n, r) => n + of(r), 0) / all.length, pc = (n) => `${Math.round(n * 100)}%`;
    const pet = (role) => { const p = (r) => r.roles[role]; return `${role} ${Math.round(mean((r) => p(r).max ?? 0))} hp: falls ${pc(mean((r) => (p(r).end !== null ? 1 : 0)))} at ${(all.reduce((n, r) => n + (p(r).end ?? 0), 0) / (all.filter((r) => p(r).end !== null).length || 1)).toFixed(0)}s, up ${pc(mean((r) => p(r).up / r.steps))}, low ${pc(mean((r) => Math.max(0, p(r).low)))}, ground ${pc(mean((r) => p(r).ground) / (mean((r) => p(r).ground + p(r).direct) || 1))}`; };
    console.log(`${what.padEnd(10)} won ${all.filter((r) => r.won).length}/${all.length} ${mean((r) => r.time).toFixed(0)}s low ${pc(mean((r) => r.low))} hp ${Math.round(mean((r) => r.hp))} dps ${mean((r) => r.dps).toFixed(0)} | pets ${pc(mean((r) => r.share))} | ${pet('tank')} | ${pet('range')}`);
  }
}
