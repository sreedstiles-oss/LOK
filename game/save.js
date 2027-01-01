// Turning a game into plain data and back. `heroes.js` keeps what comes out.
//
// Version 1 was the game before it followed the original: heroes began at level
// 1, levels took less experience, and four of the bosses were others. Those
// saves still load: `current` turns one into version 2.

import { regear, reglass, rehammer, renew } from './regear.js';
import { CLASSES } from './rules/classes.js';
import { FIRST_LEVEL, LADDER, MAX_LEVEL, refresh, steepen, xpFor } from './rules/hero.js';
import { BASES, POTIONS, enrich, mendRing } from './rules/items.js';
import { CREATURES, join } from './rules/allies.js';
import { moved } from './rules/lands/index.js';
import { MONSTERS } from './rules/monsters.js';
import { place } from './rules/movement.js';
import { BOSSES, BOUNTIES, LEVELS, PORTALS, isSafe, levelAt, START } from './rules/places.js';
import { createGame, look, makeRoom, noQuests, reach, sendHome, takeQuests } from './rules/sim.js';
import { createWorld, distance } from './rules/world.js';

const VERSION = 2;
// How the other lands lie. Saves without it are from before they were made
// smaller (rules/lands/cuts.js), and `relocate` moves what they hold along.
const LAYOUT = 8;
// Levels drawn anew since then: the layout that brought each, and where whoever
// was in it wakes up. That is outside the front door of the haunted house, and
// where one comes in, for the rest. `rings` are the squares its portal was on, as
// it was drawn and as it was played: a hero who had found it still knows the way.
const REDRAWN = {
  riftmansion: { layout: 3, wake: ['riftmansion', 12, 25] },
  riftcellar: { layout: 3, wake: ['riftmansion', 12, 25] },
  riftglacier: { layout: 4, wake: ['riftglacier', 6, 28] },
  riftbridge: { layout: 4, wake: ['riftbridge', 7, 6], rings: [[40, 9], [33, 5]] },
  rifthoard: { layout: 4, wake: ['rifthoard', 36, 26], rings: [[56, 40], [47, 29]] },
  riftcrypt: { layout: 4, wake: ['riftcrypt', 21, 33] },
  riftclouds: { layout: 4, wake: ['riftclouds', 43, 7], rings: [[6, 39], [5, 29]] },
  ouradhtombs: { layout: 5, wake: ['ouradhtombs', 5, 6] },
  noontemple: { layout: 6, wake: ['noontemple', 4, 46], rings: [[50, 57], [40, 44]] },
  queenshalls: { layout: 6, wake: ['queenshalls', 17, 36] },
  darkpit: { layout: 6, wake: ['darkpit', 6, 6], rings: [[5, 7], [2, 5]] },
  tamarisk: { layout: 7, wake: ['tamarisk', 13, 14], rings: [[30, 25], [26, 19]] },
};

// Single rooms drawn anew, by the squares they took up as played. The liches in this one begin afresh.
const ROOMS = [{ layout: 8, box: ['undeadaltar', 18, 24, 34, 34], wake: ['undeadaltar', 26, 20] }];

// Saves without it hold boss gear as it was before it followed one curve, and those
// before 3 hold rings of one power that gave nothing else. Before 5 fewer of the
// bosses' things had a power of their own, and before 6 all returning hammers were alike.
const GEAR = 8;
// Saves without a ladder are from before levels 10 and up took more experience. Reed asked then
// for one hero, by this id, to have their level counted again from all their experience.
const RECOUNTED = 'my5afu94izbdljdu';

const pack = (bytes) => {
  const bits = new Uint8Array(Math.ceil(bytes.length / 8));
  bytes.forEach((b, i) => { if (b) bits[i >> 3] |= 1 << (i & 7); });
  return btoa(String.fromCharCode(...bits));
};
const unpack = (text, into) => {
  const bits = atob(text);
  for (let i = 0; i < into.length; i++) into[i] = (bits.charCodeAt(i >> 3) >> (i & 7)) & 1;
};

// The page can be closed or loaded again at any moment, also in the middle of a
// fight. Then a boss that is hunting the hero keeps its place and its wounds, one
// just killed stays dead, and what lies on the ground stays there. Further off
// than this, bosses begin afresh.
const NEARBY = 16;
const same = (home) => (m) => m.home?.x === home.x && m.home.y === home.y;

export function toSave(game) {
  const { hero } = game;
  const here = (at) => distance(at, game.me.to) < NEARBY;
  return {
    version: VERSION, layout: LAYOUT, gear: GEAR, ladder: LADDER, late: true, at: Date.now(),
    hero: structuredClone(hero),
    // Coming back in the middle of a fight would be unkind only to the hero.
    pos: { ...(game.world.at(game.me.to.x, game.me.to.y).lava ? game.me.ashore : game.me.to) }, time: Math.round(game.time), mark: game.mark,
    quests: structuredClone(game.quests), won: game.won, slain: [...game.slain], hard: { ...game.hard }, hardSlain: [...game.hardSlain],
    found: [...game.world.found], explored: pack(game.explored),
    // A company that fights as one starts afresh.
    fights: game.monsters.filter((m) => MONSTERS[m.kind].boss && !MONSTERS[m.kind].trial && m.state === 'hunt' && m.hp > 0 && here(m.to)).map(({ kind, home, to, hp, called, guarded, ward }) => ({
      // The helpers are not kept, so whoever they shielded calls them again.
      kind, home, to, hp, called: guarded ? called - 1 : called, ...(ward && { ward }),
    })),
    fallen: game.graves.filter((g) => MONSTERS[g.kind].boss && here(g.home)),
    loot: structuredClone(game.loot),
    allies: game.allies.map(({ ally, hp, paid }) => ({ ally, hp, paid })),
  };
}

// What old saves can hold that the game no longer has, and what it cost. The
// hero gets the money back.
const RETIRED = { balm: 16, mana: 16 };

export function readable(save) {
  return !!save && (save.version === 1 || save.version === VERSION) && !!CLASSES[save.hero?.cls]
    && [...save.hero.bag, ...Object.values(save.hero.gear), ...Object.values(save.hero.spare ?? {}), ...(save.hero.locker ?? [])].every((i) => BASES[i.base] || RETIRED[i.base]);
}

// Version 1's bounties in order, each with the bounty that now stands in its
// place: wolves, kobolds, Kobold King, skeletons, Troll King, great spider,
// lich, demon, dragon, and all done.
const OLD_BOUNTIES = [0, 0, 1, 1, 2, 4, 5, 7, 8, 9];

// Heroes from before there could be several have no id. Theirs is made of what
// never changes about them, so that the same hero gets the same id everywhere.
function idOf({ name, cls, body, stats }) {
  const { [CLASSES[cls].main]: _, ...fixed } = stats; // the main one grows with the level
  let hash = 0;
  for (const c of JSON.stringify([name, body, Object.entries(fixed).sort()])) hash = (Math.imul(hash, 31) + c.codePointAt(0)) >>> 0;
  return `old-${hash.toString(36)}`;
}

export function current(saved) {
  const save = saved.hero.id ? saved : { ...saved, hero: { ...saved.hero, id: idOf(saved.hero) } };
  if (save.version !== 1) return save;
  const { hero } = save;
  const share = Math.min(0.99, hero.xp / Math.round(10 * hero.level ** 1.2 * (7 + hero.level)));
  const level = Math.max(FIRST_LEVEL, hero.level);
  return {
    ...save, version: VERSION, ladder: LADDER,
    hero: { ...hero, level, xp: hero.level < FIRST_LEVEL ? 0 : Math.round(xpFor(level) * share), boon: 0, locker: [] },
    quest: { index: OLD_BOUNTIES[save.quest.index] ?? 0, taken: false, count: 0 },
    slain: save.slain.filter((kind) => MONSTERS[kind]),
  };
}

// Bounties were once given one at a time, and a save held the place in the list
// and the count of that one. Whoever had begun a list gets all of it.
function questsFrom(at, land) {
  if (at.paid) return { ...noQuests(), ...structuredClone(at) };
  const list = BOUNTIES[land].list.filter((o) => !o.late), q = list[at.index];
  return { ...noQuests(), taken: at.taken || at.index > 0, paid: list.slice(0, at.index).map((o) => o.kind), counts: q && at.taken ? { [q.kind]: at.count } : {} };
}

export function relocate(save, world) {
  if (save.layout === LAYOUT) return save;
  return rebuilt(save.layout ? save : shrunk(save, world), world);
}
// What a hero knew of a level that has been drawn anew no longer holds, and its
// lord begins afresh. What lay on its ground lies where the hero wakes.
function rebuilt(save, { width, height }) {
  const newer = (at) => {
    const id = levelAt(at.x, at.y), anew = REDRAWN[id];
    if (anew?.layout > save.layout) return anew;
    const { x0, y0 } = LEVELS[id], x = at.x - x0, y = at.y - y0;
    return ROOMS.find(({ layout, box: [level, a, b, c, d] }) => layout > save.layout && level === id && x >= a && x <= c && y >= b && y <= d) ?? null;
  };
  const spot = ([id, x, y]) => ({ x: LEVELS[id].x0 + x, y: LEVELS[id].y0 + y });
  const go = (at) => { const anew = at && newer(at); return anew ? { ...at, ...spot(anew.wake) } : at; };
  const cell = (k) => ({ x: k % width, y: Math.floor(k / width) });
  const explored = new Uint8Array(width * height);
  unpack(save.explored, explored);
  explored.forEach((seen, k) => { if (seen && newer(cell(k))) explored[k] = 0; });
  const known = (k) => {
    const at = cell(k), anew = newer(at), id = levelAt(at.x, at.y);
    if (!anew) return [k];
    if (!anew.rings?.some((r) => { const o = spot([id, ...r]); return o.x === at.x && o.y === at.y; })) return [];
    const [x, y] = PORTALS.find((p) => levelAt(...p.at) === id).at;
    return [y * width + x];
  };
  return {
    ...save, layout: LAYOUT, pos: go(save.pos), mark: go(save.mark), explored: pack(explored),
    found: save.found.flatMap(known),
    fights: save.fights?.filter((f) => !newer(f.home)),
    fallen: save.fallen?.flatMap((g) => {
      const anew = newer(g.home);
      if (!anew) return [g];
      // Whoever fell in a single room stays dead, where they now stand. Not for Reed's own hero, who asked for them back.
      const b = anew.box && save.hero.id !== RECOUNTED && BOSSES.find((o) => o.kind === g.kind);
      return b ? [{ ...g, home: { x: b.at[0], y: b.at[1] } }] : [];
    }),
    loot: save.loot?.map(go),
  };
}
function shrunk(save, { width, height }) {
  const go = (at) => { if (!at) return at; const { x, y } = moved(at); return { ...at, x, y }; };
  const cell = (k) => ({ x: k % width, y: Math.floor(k / width) });
  const before = new Uint8Array(width * height), explored = new Uint8Array(width * height);
  unpack(save.explored, before);
  before.forEach((seen, k) => {
    if (!seen) return;
    const { x, y, anew } = moved(cell(k));
    if (!anew) explored[y * width + x] = 1;
  });
  return {
    ...save, layout: 2, pos: go(save.pos), mark: go(save.mark), explored: pack(explored),
    found: save.found.map((k) => { const { x, y } = moved(cell(k)); return y * width + x; }),
    fights: save.fights?.map((f) => ({ ...f, home: go(f.home), to: go(f.to) })),
    fallen: save.fallen?.map((g) => ({ ...g, home: go(g.home) })),
    loot: save.loot?.map(go),
  };
}

// A place can be built over between two visits. Whoever, or whatever, was there
// is on the nearest open ground of the same level. `near` holds the cells that
// count, when not every open one does: nobody should wake up behind a counter.
export function settle(world, { x, y }, near) {
  if (world.open(x, y) && (!near || near.has(world.key(x, y)))) return { x, y };
  const { x0, y0, x1, y1 } = LEVELS[levelAt(x, y)];
  let best = null;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const t = world.at(cx, cy), d = Math.hypot(cx - x, cy - y);
    if (world.open(cx, cy) && !t.water && !t.lava && !t.air && !t.fire && !t.door && (!near || near.has(world.key(cx, cy))) && (!best || d < best.d)) best = { x: cx, y: cy, d };
  }
  return best && { x: best.x, y: best.y };
}

function walled(world, x, y) {
  for (let cy = y - 1; cy <= y + 1; cy++) for (let cx = x - 1; cx <= x + 1; cx++) if (!world.at(cx, cy).solid) return false;
  return true;
}

export function fromSave(area, saved) {
  const world = createWorld(area);
  const known = current(saved), save = relocate(known, world);
  const near = save === known ? null : reach(world);
  for (const k of save.found) world.found.add(k);
  const hero = structuredClone(save.hero), lying = structuredClone(save.loot ?? []);
  hero.cooldowns ??= {};
  for (const [id, { cooldown }] of Object.entries(POTIONS)) if (hero.cooldowns[id] > cooldown) hero.cooldowns[id] = cooldown; // they were once longer
  if (hero.status?.venom && !hero.coats) delete hero.status.venom; // it once lasted by the clock
  delete hero.status?.enchant; // a knight's spell, once
  delete hero.status?.feather; // and a thief's
  hero.drakes ??= 0;
  hero.thanks ??= 0;
  hero.ore ??= 0;
  hero.favours ??= [];
  hero.set ??= 1; // there was once a single weapon set
  hero.spare ??= {};
  for (const place of ['bag', 'locker']) hero[place] = (hero[place] ?? []).filter((i) => {
    if (RETIRED[i.base]) hero.gold += RETIRED[i.base] * (i.qty ?? 1);
    return !RETIRED[i.base];
  });
  // The Trog became Trog Jr. when his father turned up.
  // Riftbound gear was once called cloudsteel, and bracers against stuns keep their name with them.
  for (const i of [...hero.bag, ...hero.locker, ...Object.values(hero.gear), ...Object.values(hero.spare), ...lying.map((l) => l.item)])
    if (i?.name) i.name = i.name.replace(/^Cloudsteel/, 'Riftbound').replace(/^Trog’s /, 'Trog Jr.’s ');
  // Elvis's ring once gave none of these.
  for (const i of [...hero.bag, ...hero.locker, ...Object.values(hero.gear), ...Object.values(hero.spare)])
    if (i?.name === 'Immortal sapphire ring' && !i.mods.str) Object.assign(i.mods, { str: 4, dex: 4, int: 4, wis: 4 });
  for (const i of [...hero.bag, ...hero.locker, ...Object.values(hero.gear), ...Object.values(hero.spare), ...lying.map((l) => l.item)]) {
    mendRing(Math.random, i);
    if (!save.gear) regear(i);
    if ((save.gear ?? 0) < 3) enrich(Math.random, i);
    if ((save.gear ?? 0) < 6) rehammer(i);
    if ((save.gear ?? 0) < 8) reglass(i);
    if ((save.gear ?? 0) < 5) renew(i);
  }
  if (save.ladder !== LADDER) steepen(hero, save.ladder ?? 1, hero.id === RECOUNTED);
  // The cap was once lower, and what was earned at it went on adding up. That is worth one level, not several.
  if (hero.level < MAX_LEVEL) hero.xp = Math.min(hero.xp, xpFor(hero.level) - 1);
  refresh(hero);
  if (hero.hp <= 0) hero.hp = hero.maxHp;
  const { x, y } = settle(world, save.pos, near) ?? { x: START[0], y: START[1] };
  const game = createGame(world, hero, { at: [x, y], hard: save.hard });
  Object.assign(game, { time: save.time, mark: save.mark && settle(world, save.mark, near), won: save.won, slain: new Set(save.slain), hardSlain: new Set(save.hardSlain) });
  // Before there were other lands, there was one list of bounties.
  for (const [land, at] of Object.entries(save.quests ?? { kesmai: save.quest })) game.quests[land] = questsFrom(at, land);
  for (const land of Object.keys(BOUNTIES)) if (game.quests[land].taken) takeQuests(game, land); // those that came after it was saved
  // A list that was finished before it grew still earns its reward.
  if (!save.late) for (const [land, at] of Object.entries(game.quests)) {
    const { list } = BOUNTIES[land], first = list.filter((q) => !q.late);
    if (at.taken && !at.prize && first.length < list.length && first.every((q) => at.paid.includes(q.kind) || at.counts[q.kind] >= q.count)) at.spared = true;
  }
  sendHome(game);
  unpack(save.explored, game.explored);
  // Nobody can have seen the inside of a rock. Where a place has been built over, forget how it was.
  for (let y = 0; y < world.height; y++) for (let x = 0; x < world.width; x++) {
    const k = world.key(x, y);
    if (game.explored[k] && walled(world, x, y)) game.explored[k] = 0;
  }
  game.events = game.events.filter((e) => e.type !== 'ring'); // known already
  game.loot = lying.filter((l) => l.gold || BASES[l.item?.base]).map((l) => ({ ...l, ...settle(world, l, near) }));
  for (const g of save.fallen ?? []) {
    game.monsters = game.monsters.filter((m) => !(m.kind === g.kind && same(g.home)(m) && !!m.hard === !!g.hard));
    game.graves.push(g);
  }
  // Lesser creatures near the hero step aside for a while, so that nobody wakes
  // up in a crowd. A boss never does: there is only one of each.
  if (!isSafe(x, y)) game.monsters = game.monsters.filter((m) => {
    if (MONSTERS[m.kind].boss || Math.hypot(m.to.x - x, m.to.y - y) > 7) return true;
    game.graves.push({ kind: m.kind, home: m.home, at: game.time + 60, ...(m.band && { band: m.band }) });
    return false;
  });
  for (const m of game.monsters) if (MONSTERS[m.kind].boss && distance(m.to, game.me.to) < NEARBY) {
    const f = save.fights?.find((o) => o.kind === m.kind && same(o.home)(m));
    if (f) {
      Object.assign(m, { hp: Math.min(m.maxHp, f.hp), called: f.called, ward: f.ward ?? 0, state: 'hunt' });
      if (world.open(f.to.x, f.to.y)) place(m, f.to);
    }
    Object.assign(m, { swing: 2, special: 4, ram: 3 }); // time to find one's feet
  }
  makeRoom(game, game.me.to);
  for (const { ally, ...rest } of save.allies ?? []) if (CREATURES[ally]) join(game, ally, rest);
  look(game);
  return game;
}

export function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
export function writeLocal(value, key) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
