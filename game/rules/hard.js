// Hard mode. A land whose last lord has fallen can be opened again, harder: its
// creatures grow to the hero's own level and past it, its lords learn a move
// they never showed before (LEARNED in bosses.js), and what they leave is dire, better than anything
// else in the game. The idea is Reed's. ESTIMATE: every number here, tuned with
// bots (HARD=1 node test/duel.mjs).

import { DEATH, DIRE_POINTS, info } from './items.js';
import { MONSTERS, base } from './monsters.js';
import { BOSSES, BOUNTIES, SPAWNS, landAt, landBefore } from './places.js';

// The lord a land ends with is the quarry of its last bounty, unless the land
// names another. Leng does: the Autocrat came later, and is there for whoever wants more.
export const lordOf = (land) => BOUNTIES[land].lord ?? BOUNTIES[land].list.at(-1).kind;
export const lordsOf = Object.fromEntries(Object.keys(BOUNTIES).map((land) => [land,
  [...new Set(BOSSES.filter((b) => landAt(...b.at) === land && MONSTERS[b.kind].boss).map((b) => b.kind))]]));
export const beaten = (game, land) => game.slain.has(lordOf(land)) || (land === 'kesmai' && game.won);

// How strong a creature is on Hard: the land's last lord is eight levels above
// the hero, or above what it was, and the others keep half their distance to it.
const ABOVE = 8;
export function hardLevel(kind, land, heroLevel) {
  const { level } = MONSTERS[kind], top = MONSTERS[lordOf(land)].level;
  return Math.max(level + ABOVE, Math.round(Math.max(top, heroLevel) + ABOVE - Math.max(0, top - level) / 2));
}

// Everyone who lives in a land, or only its lords, if nobody else does.
const living = (land) => { const those = SPAWNS.filter((s) => landAt(s.box[0], s.box[1]) === land).flatMap((s) => s.kinds.map(([kind]) => kind)); return those.length ? those : lordsOf[land]; };
const weakest = (land) => Math.min(...living(land).map((kind) => MONSTERS[kind].level));

// The level a hero needs before a ring takes them to a land: that of its weakest
// creatures. Reed's. Nobody is turned out of a land they are in already, and
// recall and a carrier home never leave it. Since levels from 10 on got slower
// (STEEP in hero.js) the play that used to reach a floor can end a level or two short
// of it, so whoever has beaten the act before is let in at any level.
export const floorOf = Object.fromEntries(Object.keys(BOUNTIES).map((land) => [land, land === 'kesmai' ? 1
  : BOUNTIES[land].floor ?? weakest(land)]));
// The Final Test has a door besides: the lord of the act before it has to be dead.
export const sealed = (game, land) => (land === 'trial' && !beaten(game, landBefore(land)) ? landBefore(land) : null);
export const earned = (game, land) => land !== 'trial' && landBefore(land) && beaten(game, landBefore(land));
export const barred = (game, land) => land !== landAt(game.me.to.x, game.me.to.y) && ((game.hero.level < floorOf[land] && !earned(game, land)) || !!sealed(game, land));
// Half way from there to the lord it ends with.
export const middleOf = (land) => Math.round((weakest(land) + MONSTERS[lordOf(land)].level) / 2);

// The levels a land is for: from its weakest creatures to the lord it ends with.
export function landLevels(game, land) {
  const levelOf = (kind) => (game.hard[land] ? hardLevel(kind, land, game.hero.level) : MONSTERS[kind].level);
  const kinds = living(land);
  return `Levels ${Math.min(...kinds.map(levelOf))} to ${levelOf(lordOf(land))}`;
}

// The same creature at that level, with twice the health and twice the damage that
// it has off Hard, on top of what the levels bring. Reed's, as are the eight levels.
// Whoever a lord calls up gets less of both, or a hero would never get through to the lord.
const TWICE = 2, FEWEST = 9; // a lord who used to fall in a moment counts as having at least so much health
const CALL = { hp: 0.65, dmg: 0.75 };
const made = new Map();
const CALLED = new Set(Object.values(MONSTERS).flatMap((k) => k.calls?.kind ?? []));
export function hardKind(id, level) {
  const key = `${id} ${level}`;
  if (made.has(key)) return made.get(key);
  const k = MONSTERS[id], less = !k.boss && CALLED.has(id) ? CALL : { hp: 1, dmg: 1 };
  const kind = { ...k, level, hard: true, was: k.level, hp: (k.boss && !k.trial ? Math.max(FEWEST, k.hp) : k.hp) * TWICE * less.hp, dmg: k.dmg * TWICE * less.dmg };
  // A whole room of the Final Test at once has twice of both and no more: what the levels
  // would add on top is taken off again, or no hero could stand it.
  if (k.trial) { kind.hp *= base(k.level).hp / base(level).hp; kind.dmg *= base(k.level).dmg / base(level).dmg; }
  if (k.boss) kind.size = (k.size ?? 1) * 1.12;
  // A shield keeps its share of the health behind it.
  if (k.calls?.ward) kind.calls = { ...k.calls, ward: Math.round((k.calls.ward * base(level).hp * kind.hp) / (base(k.level).hp * k.hp)) };
  // What the called up are worth follows their level too, and stays little.
  if (k.xp) { delete kind.xp; if (!k.boss) kind.xp = Math.round(base(level).xp / 10); }
  made.set(key, kind);
  return kind;
}

// ---- what they leave ----

// How good gear of a level is. It follows the steps from one steel to the next in items.js.
const worth = (level) => 3 + 0.6 * level + 0.022 * level * level;
const MOST = { fire: 60, death: 60, stun: 35, flame: 40, spark: 45, frost: 45, crush: 25, leech: 8, haste: 14, poison: 60, venom: 55, barbs: 45,
  stride: 22, kick: 18, wind: 18, steady: 80, chill: 45, web: 28, quake: 28, grit: 20, fury: 30, twin: 25, thunder: 70, regrow: 2, mend: 40, fade: 13, guard: 65,
  noon: 20, sand: 20, toll: 20, mirage: 20, orbs: 20, winter: 20, gust: 20, cloud: 20, swords: 20, bleed: 20, gaze: 20, ghosts: 20, breath: 20, nova: 10 };
const raised = (mods, by) => Object.fromEntries(Object.entries(mods).map(([k, v]) => [k, Math.max(v, Math.min(MOST[k] ?? Infinity, Math.round(v * by)))]));

// Makes a find dire: whatever it was made of, it is as good as something of
// `level`, and at least a seventh better than it was. `was` is the level that
// its own powers were meant for, when a lord is known for it.
export function dire(item, level, rng, was = level) {
  const b = info(item);
  if (!b.slot) return item;
  const out = { ...structuredClone(item), dire: true };
  if (b.power) {
    // A ring of one power says how strong it is, and goes by that.
    out.mods[b.power] += DIRE_POINTS * (b.power === 'death' ? DEATH : 1);
    return out;
  }
  const by = Math.max(1.15, worth(level) / worth(b.level)), up = {};
  for (const k of ['min', 'max', 'ac', 'fist']) if (b[k]) up[k] = Math.round(b[k] * by);
  if (b.mods) up.mods = raised(b.mods, by);
  if (Object.keys(up).length) out.up = up;
  if (item.mods) out.mods = raised(item.mods, Math.max(1.35, worth(level) / worth(was)));
  if (!b.needsMods && !(b.slot === 'ring' || b.slot === 'amulet')) out.plus = Math.max((item.plus ?? 0) + 1, Math.floor(level / 8 + rng() * 4));
  return out;
}
