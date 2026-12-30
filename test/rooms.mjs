// The four rooms of the Final Test, fought over and over by the hero of duel.mjs.
// It says how often the hero wins, how long it takes and how low health went.
// Run: node test/rooms.mjs [classes] [rooms] [rounds]. LEVEL, DIRE and TROPHIES as in duel.mjs.
// HARD=1 has them on Hard, NAMED=1 gives the hero the last smith's weapon at +10 and RING=1 the One Ring.

import { alive } from '../game/rules/combat.js';
import { BOSSES, LEVELS } from '../game/rules/places.js';
import { refresh } from '../game/rules/hero.js';
import { createGame, travel, update } from '../game/rules/sim.js';
import { namedFor, ringFor } from '../game/rules/town.js';
import { TRIALS, altarOf, sheltered, standing } from '../game/rules/trials.js';
import { createWorld, distance } from '../game/rules/world.js';
import { areaNow, dressed, duel } from './duel.mjs';
import { rngFrom } from './bot.mjs';

const DOORS = { three: [12, 22], trolls: [8, 12], grave: [10, 14], wings: [12, 16] };
export function enter(cls, name, seed, level = 40) {
  const { level: id, kinds, stone } = TRIALS[name], { x0, y0 } = LEVELS[id];
  const hero = dressed(cls, level, 'glow'), game = createGame(createWorld(areaNow()), hero, { random: rngFrom(seed), populate: false });
  if (process.env.HARD) game.hard.trial = true;
  if (process.env.NAMED) { delete hero.gear.shield; const kind = { martial: 'gloves', thief: 'dagger', hunter: 'bow', wizard: 'staff', summoner: 'staff', thaum: 'staff' }[cls] ?? 'sword'; hero.gear[kind === 'gloves' ? 'hands' : 'weapon'] = namedFor(hero, kind); }
  if (process.env.RING) hero.gear.ring = ringFor(hero);
  if (process.env.NAMED || process.env.RING) { refresh(hero); hero.hp = hero.maxHp; }
  for (const kind of kinds) { const { at: [x, y] } = BOSSES.find((b) => b.kind === kind); game.spawn(kind, { x, y }); }
  const altar = stone && altarOf(id);
  travel(game, stone ? { x: altar.x, y: altar.y + 1 } : { x: x0 + DOORS[name][0], y: y0 + DOORS[name][1] });
  update(game, 1 / 20, { dx: 0, dy: 0 });
  const near = () => standing(game, name).sort((a, b) => sheltered(game, a) - sheltered(game, b) || distance(a.to, game.me.to) - distance(b.to, game.me.to))[0];
  return { game, boss: near(), next: near };
}
if (process.argv[1]?.endsWith('rooms.mjs')) {
  const [, , classes = 'knight,martial,wizard,thief', rooms = Object.keys(TRIALS).join(), rounds = 6] = process.argv, level = Number(process.env.LEVEL ?? 40);
  for (const name of rooms.split(',')) for (const cls of classes.split(',')) {
    const all = [];
    for (let seed = 1; seed <= rounds; seed++) {
      const set = enter(cls, name, seed, level), hp = set.game.hero.maxHp;
      const r = duel(cls, set.boss.kind, seed, { level, set, ignore: true });
      all.push({ ...r, hp, left: standing(set.game, name).length, by: set.game.over ? set.game.killer : '' });
    }
    if (process.env.RAW) console.log(all[0]);
    const mid = (k) => all.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(all.length / 2)];
    console.log(`${name.padEnd(7)}${cls.padEnd(9)} hp ${all[0].hp}  won ${all.filter((r) => !r.left).length}/${all.length}  time ${Math.round(mid('time') ?? 0)}  lowest ${Math.round(100 * (mid('low') ?? 0))}%  still up ${all.map((r) => r.left)}`);
  }
}
