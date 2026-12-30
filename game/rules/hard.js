// Hard mode. A land whose last lord has fallen can be opened again, harder: its
// creatures grow to the hero's own level and past it, its lords learn a move
// they never showed before (LEARNED in bosses.js), and what they leave is dire, better than anything
// else in the game. The idea is Reed's. ESTIMATE: every number here, tuned with
// bots (HARD=1 node test/duel.mjs).

import { DEATH, DIRE_POINTS, info } from './items.js';
import { MONSTERS, base } from './monsters.js';
import { BOSSES, BOUNTIES, SPAWNS, landAt } from './places.js';

// The lord a land ends with is the quarry of its last bounty, unless the land
// names another. Leng does: the Autocrat came later, and is there for whoever wants more.
export const lordOf = (land) => BOUNTIES[land].lord ?? BOUNTIES[land].list.at(-1).kind;
export const lordsOf = Object.fromEntries(Object.keys(BOUNTIES).map((land) => [land,
  [...new Set(BOSSES.filter((b) => landAt(...b.at) === land && MONSTERS[b.kind].boss).map((b) => b.kind))]]));
export const beaten = (game, land) => game.slain.has(lordOf(land)) || (land === 'kesmai' && game.won);

// How strong a creature is on Hard: the land's last lord is two levels above
// the hero, or above what it was, and the others keep half their distance to it.
const ABOVE = 2;
export function hardLevel(kind, land, heroLevel) {
  const { level } = MONSTERS[kind], top = MONSTERS[lordOf(land)].level;
  return Math.max(level + ABOVE, Math.round(Math.max(top, heroLevel) + ABOVE - Math.max(0, top - level) / 2));
}

// The levels a land is for: from its weakest creatures to the lord it ends with.
export function landLevels(game, land) {
  const levelOf = (kind) => (game.hard[land] ? hardLevel(kind, land, game.hero.level) : MONSTERS[kind].level);
  const kinds = SPAWNS.filter((s) => landAt(s.box[0], s.box[1]) === land).flatMap((s) => s.kinds.map(([kind]) => kind));
  return `Levels ${Math.min(...kinds.map(levelOf))} to ${levelOf(lordOf(land))}`;
}

// The same creature at that level. Lords who used to fall in a moment last
// longer. Up to level 25 good armour turns most blows aside, so there they hit
// harder too. Above it armour does less, so nobody hits like the worst of them
// did, least of all those whose bolts never stop. Whoever a lord calls up is
// weaker than the rest, or a hero would never get through to the lord.
const made = new Map();
const CALLED = new Set(Object.values(MONSTERS).flatMap((k) => k.calls?.kind ?? []));
export function hardKind(id, level) {
  const key = `${id} ${level}`;
  if (made.has(key)) return made.get(key);
  // What makes a whole land tougher comes on top of the limits below.
  const by = MONSTERS[id].tougher ?? 1, k = { ...MONSTERS[id], hp: MONSTERS[id].hp / by, dmg: MONSTERS[id].dmg / by }, kind = { ...k, level, hard: true, was: k.level };
  const low = level <= 25;
  if (k.boss) Object.assign(kind, { hp: Math.max(9, k.hp * (low ? 1.4 : 1.15)), dmg: low ? k.dmg * 1.35 : Math.min(Math.max(k.turns ? 1.3 : k.ranged ? 1.5 : 1.85, k.dmg * 0.86), k.dmg * 1.1), size: (k.size ?? 1) * 1.12 });
  // A shield keeps its share of the health behind it.
  if (k.calls?.ward) kind.calls = { ...k.calls, ward: Math.round((k.calls.ward * base(level).hp * kind.hp) / (base(k.level).hp * k.hp)) };
  if (!k.boss && CALLED.has(id)) Object.assign(kind, { hp: k.hp * 0.65, dmg: k.dmg * 0.75 });
  Object.assign(kind, { hp: kind.hp * by, dmg: kind.dmg * by });
  // What the called up are worth follows their level too, and stays little.
  if (k.xp) { delete kind.xp; if (!k.boss) kind.xp = Math.round(base(level).xp / 10); }
  made.set(key, kind);
  return kind;
}

// ---- what they leave ----

// How good gear of a level is. It follows the steps from one steel to the next in items.js.
const worth = (level) => 3 + 0.6 * level + 0.022 * level * level;
const MOST = { fire: 60, death: 60, stun: 35, flame: 40, spark: 45, frost: 45, crush: 25, leech: 8, haste: 14, poison: 60, venom: 55, barbs: 45,
  stride: 22, steady: 80, chill: 45, web: 28, quake: 28, grit: 20, fury: 30, twin: 25, thunder: 70, regrow: 2, mend: 40, fade: 13, guard: 65,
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
