// The UnderKingdom and Rift Glacier: what is new in them, and that neither
// changes anything for a hero who stays above.

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { FAVOURS, MAX_LEVEL, addToBag, createHero, equip, gainXp, refresh, rollStats, weaponDamage, xpFor } from '../game/rules/hero.js';
import { armourShare, heroStrike } from '../game/rules/combat.js';
import { BASES, auraOf, info, make } from '../game/rules/items.js';
import house from '../game/rules/lands/house.js';
import { spoils, wanted } from '../game/rules/loot.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { LEVELS, MINES, NPCS, PORTALS, SPAWNS, landAt, levelAt } from '../game/rules/places.js';
import { moved } from '../game/rules/lands/index.js';
import { MINE, armed, createGame, free, sightOf, spawn, travel, update, useItem } from '../game/rules/sim.js';
import { isDone, stock, trade } from '../game/rules/town.js';
import { createWorld, distance, findPath, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea, rngFrom } from './bot.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const load = () => furnish(JSON.parse(readFileSync(AREA)));
const who = (id) => NPCS.find((n) => n.id === id);
function setup({ cls = 'fighter', seed = 2, level = 3 } = {}) {
  const rng = rngFrom(seed);
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls, stats: rollStats(cls, rng) }), { populate: false, random: rng });
  while (game.hero.level < level) gainXp(game.hero, xpFor(game.hero.level));
  game.hero.hp = game.hero.maxHp;
  return game;
}
const has = (game, base) => game.hero.bag.some((i) => i.base === base);

test('heroes grow to level 40 and no further', () => {
  const hero = createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(1)) });
  for (let n = 0; n < 60; n++) gainXp(hero, xpFor(hero.level));
  assert.equal(MAX_LEVEL, 40);
  assert.equal(hero.level, 40);
});

test('armour above level 25 always helps, and never turns everything aside', () => {
  const at = (ac, level) => armourShare({ ac, status: {}, level }, level);
  for (const level of [26, 30, 35, 40]) {
    let last = -1;
    for (let ac = 0; ac <= 300; ac += 20) { const now = at(ac, level); assert.ok(now > last && now < 0.75); last = now; }
  }
  assert.equal(at(100, 20), 0.62); // as before
});

test('every shop has goods for a hero of any level, and the strongest gear is sold only in the deep lands', real, () => {
  const setups = {};
  for (const level of [3, 12, 24, 25, 26, 30, 35, 40]) for (const n of NPCS.filter((s) => s.role === 'shop' && s.stock !== 'potions')) {
    const game = setups[level] ??= setup({ level });
    const deep = stock(game, n).filter((i) => info(i).deep);
    if (n.deep) { if (n.stock !== 'jewels') assert.ok(deep.length, `${n.name} sells nothing deep`); }
    else assert.deepEqual(deep.map((i) => i.base), [], n.name);
  }
  for (const s of SPAWNS) for (const [kind] of s.kinds) if (!['underkingdom', 'rift', 'ouradh'].includes(landAt(s.box[0], s.box[1]))) assert.ok(MONSTERS[kind].level <= 25, kind);
});

test('the purple portal in Harper Woods leads to Kobold City, and the Overlord’s ring to the rift', real, () => {
  for (const [from, to] of [['purple', 'koboldcity'], ['uklair', 'rifttown'], ['riftsky', 'tamarisk']]) {
    const p = PORTALS.find((r) => r.id === from);
    assert.equal(p.to, to);
    assert.ok(p.hidden && PORTALS.some((r) => r.id === to && r.town));
  }
});

test('the princess’s cell opens only with the key, and Googog sells it for 20,000', real, () => {
  const game = setup({ level: 28 }), princess = who('princess'), googog = who('googog');
  assert.equal(free(game, princess), princess.locked);
  assert.ok(!game.slain.has('princess'));
  game.hero.gold = 19999;
  assert.ok(trade(game, googog));
  game.hero.gold = 20000;
  assert.equal(trade(game, googog), null);
  assert.ok(game.hero.gold === 0 && has(game, 'cellkey'));
  assert.equal(free(game, princess), null);
  assert.ok(game.slain.has('princess') && !has(game, 'cellkey'));
});

test('King Kookoo’s potion works once, and a save remembers it', real, () => {
  const game = setup({ cls: 'wizard', level: 28 }), { hero } = game, was = [hero.maxHp, hero.maxMp];
  for (let n = 0; n < 2; n++) { addToBag(hero, make('kookoopotion')); useItem(game, hero.bag.find((i) => i.base === 'kookoopotion')); }
  const after = [was[0] + FAVOURS.kookoo.hp, was[1] + FAVOURS.kookoo.mp];
  assert.deepEqual([hero.maxHp, hero.maxMp], after);
  assert.ok(has(game, 'kookoopotion'), 'the second is not wasted');
  const { hero: back } = fromSave(load(), JSON.parse(JSON.stringify(toSave(game))));
  assert.deepEqual([back.maxHp, back.maxMp], after);
});

test('Hummingbird is given once, only to whoever has the amulet, who keeps it', real, () => {
  const game = setup({ level: 29 }), ghost = who('swordghost');
  addToBag(game.hero, { base: 'amulet', mods: { hp: 5 } });
  assert.ok(trade(game, ghost), 'any other amulet won’t do');
  addToBag(game.hero, make('hummingbirdamulet'));
  equip(game.hero, game.hero.bag.find((i) => i.base === 'hummingbirdamulet'));
  assert.equal(trade(game, ghost), null);
  assert.ok(has(game, 'hummingbird') && game.hero.gear.amulet.base === 'hummingbirdamulet');
  assert.ok(isDone(game.hero, ghost) && trade(game, ghost));
});

test('Difrod teaches knights once, for the Titan’s heart, and Ulfang mends his spear', real, () => {
  const game = setup({ level: 33 }), { hero } = game, difrod = who('difrod');
  addToBag(hero, make('titanheart'));
  assert.equal(trade(game, difrod), difrod.trade.refuse);
  hero.cls = 'knight';
  refresh(hero);
  const was = hero.maxHp;
  assert.equal(trade(game, difrod), null);
  assert.equal(hero.maxHp, was + FAVOURS.difrod.hp);
  addToBag(hero, make('crystalshaft'));
  assert.ok(trade(game, who('ulfang')));
  addToBag(hero, make('spearhead'));
  assert.equal(trade(game, who('ulfang')), null);
  assert.ok(has(game, 'ulfangspear') && !has(game, 'spearhead') && !has(game, 'crystalshaft'));
});

test('Puck makes the crystalline gauntlets over for moonsilver, and tempering stays', real, () => {
  const game = setup({ level: 33 }), { hero } = game, puck = who('riftpuck');
  hero.cls = 'martial';
  const wear = (item) => { hero.gear = { hands: item }; refresh(hero); };
  const drops = () => spoils(game, MONSTERS.riftdrake).some((d) => d.item?.base === 'moonsilver');
  assert.ok(drops(), 'the drake always has it');
  wear({ base: 'puckgloves', plus: 3, tempered: 3 });
  assert.ok(trade(game, puck) && hero.gear.hands, 'nothing is taken without the silver');
  addToBag(hero, make('moonsilver'));
  assert.equal(trade(game, puck), null);
  assert.ok(!hero.gear.hands && !has(game, 'moonsilver'));
  const made = hero.bag.find((i) => i.base === 'moongloves');
  assert.deepEqual([made.plus, made.tempered, auraOf(made)], [11, 3, 'silver']);
  assert.ok(!drops() && !wanted(hero, 'buddha'), 'nobody needs more of what they were made of');
  const dps = (item) => { wear(item); const d = weaponDamage(hero); return (d.min + d.max) / hero.weapon.interval * (1 + hero.haste / 100); };
  const mine = dps(structuredClone(puck.trade.gives));
  assert.equal(hero.laststand, 180);
  for (const other of [{ base: 'puckgloves' }, { base: 'overgloves', plus: 7 }, MONSTERS.lucy.loot.find((l) => l.base === 'borngloves')]) assert.ok(mine > dps(structuredClone(other)), other.base);
});

test('every legendary pair of gauntlets glows blue, and bites like it', () => {
  assert.equal(auraOf({ base: 'overgloves', plus: 7 }), 'blue');
  assert.equal(auraOf({ base: 'puckgloves' }), 'blue');
  assert.equal(auraOf({ base: 'steelgloves', plus: 1, name: 'Smokey’s claws' }), 'blue');
  assert.equal(auraOf({ base: 'steelgloves', plus: 6 }), null);
  assert.equal(auraOf({ base: 'overcrown', plus: 7 }), null);
});

test('Ulfang’s spear bites Lucy half as deep again', real, () => {
  const total = (bane) => {
    const game = setup({ level: 35, seed: 9 }), m = spawn(game, 'lucy', { x: 0, y: 0 });
    m.hp = m.maxHp = 1e9;
    addToBag(game.hero, make('ulfangspear'));
    equip(game.hero, game.hero.bag.at(-1));
    for (let n = 0; n < 400; n++) heroStrike(game, m, 1, { ...game.hero.weapon, bane });
    return 1e9 - m.hp;
  };
  const ratio = total('lucy') / total(undefined);
  assert.ok(Math.abs(ratio - 1.5) < 0.1, String(ratio));
});

test('the haunted house has one way through it, which takes in every room but the closets', real, () => {
  const { x0, y0 } = LEVELS.riftmansion, world = createWorld(load()), way = house.rooms.length - house.closets;
  const roomOf = (x, y) => house.rooms.findIndex(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  const joins = house.rooms.map(() => new Set());
  for (const [x, y] of house.doors) {
    assert.ok(world.at(x0 + x, y0 + y).door);
    const [a, b] = roomOf(x - 1, y) < 0 ? [roomOf(x, y - 1), roomOf(x, y + 1)] : [roomOf(x - 1, y), roomOf(x + 1, y)];
    joins[a].add(b); joins[b].add(a);
  }
  // Without loops, the way from the first room to the last is the only one.
  assert.equal(house.doors.length, house.rooms.length - 1);
  for (let n = 1; n < way; n++) assert.ok(joins[n].has(n - 1), `room ${n}`);
  for (let n = way; n < house.rooms.length; n++) assert.equal(joins[n].size, 1);
  assert.ok(way >= 35 && house.closets >= 4);
  for (const [a, b, c, d] of house.rooms) assert.ok(c - a <= 9 && d - b <= 8, 'a room is too large');
  assert.equal(roomOf(...house.stair), way - 1);
  // It can be walked, past all the furniture.
  const at = (x, y) => ({ x: x0 + x, y: y0 + y }), path = findPath(world, at(...house.front), at(...house.stair), () => 0, 50000);
  assert.deepEqual(path.at(-1), at(...house.stair));
  assert.equal(new Set(path.map((c) => roomOf(c.x - x0, c.y - y0)).filter((n) => n >= 0)).size, way);
});

test('ghouls, wraiths and vampires fill the hallway to Pazuzu, and none of them is in his shrine', real, () => {
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(1)) }), { random: rngFrom(1) });
  const there = game.monsters.filter((m) => levelAt(m.home.x, m.home.y) === 'riftcellar');
  for (const kind of ['houseghoul', 'housewraith', 'housevampire']) assert.ok(there.filter((m) => m.kind === kind).length >= 3, kind);
  const { x0, y0 } = LEVELS.riftcellar;
  assert.deepEqual(there.filter((m) => m.home.x - x0 < 45 && m.home.y - y0 < 28).map((m) => m.kind), ['pazuzu']);
});

test('a hero who was in the old house, or its shrine, wakes at the front door with what lay there', real, () => {
  const { x0, y0 } = LEVELS.riftcellar, pos = { x: x0 + 30, y: y0 + 15 }, { width } = createWorld(load());
  const game = setup({ level: 32 });
  addToBag(game.hero, { base: 'cloudbracer', name: 'Cloudsteel bracer of the bull', mods: { stun: 10, str: 5 } });
  const save = { ...JSON.parse(JSON.stringify(toSave(game))), layout: 2, pos, mark: pos, loot: [{ ...pos, gold: 5, age: 0 }],
    found: [], fights: [{ kind: 'pazuzu', home: pos, to: pos, hp: 7 }], fallen: [{ kind: 'pazuzu', home: { x: pos.x + 1, y: pos.y }, at: 1e6 }] };
  const back = fromSave(load(), save), { me } = back;
  assert.equal(levelAt(me.to.x, me.to.y), 'riftmansion');
  assert.ok(me.to.x < LEVELS.riftmansion.x0 + house.box[0]);
  assert.deepEqual([back.loot[0].x, back.loot[0].y], [me.to.x, me.to.y]);
  const lords = back.monsters.filter((m) => m.kind === 'pazuzu');
  assert.ok(lords.length === 1 && lords[0].hp === lords[0].maxHp && !back.graves.some((g) => g.kind === 'pazuzu'));
  assert.ok(back.explored.every((seen, k) => !seen || levelAt(k % width, Math.floor(k / width)) !== 'riftcellar'));
  assert.ok(back.hero.bag.some((i) => i.name === 'Riftbound bracer of the bull'));
  assert.deepEqual(fromSave(load(), JSON.parse(JSON.stringify(toSave(back)))).me.to, me.to);
});

test('fast bats fly in bands through the maze and along the hall, and one that hunts gets through doors', real, () => {
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(3)) }), { random: rngFrom(3) }), bats = game.monsters.filter((m) => m.kind === 'housebat');
  for (const [id, least] of [['riftmansion', 30], ['riftcellar', 9]]) {
    const here = bats.filter((m) => levelAt(m.to.x, m.to.y) === id);
    assert.ok(here.length >= least, `${id}: ${here.length}`);
    assert.ok(here.every((m) => here.filter((o) => o.band === m.band).length >= 2));
  }
  const { housebat, vampirebat } = MONSTERS;
  assert.ok(housebat.opens && housebat.speed > 5 && housebat.speed > vampirebat.speed);
});

test('above the rift’s town the walks are short, with creatures all along them, and fast ones hunt in packs', real, () => {
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(4)) }), { random: rngFrom(4) }), { world } = game;
  const at = (id, x, y) => ({ x: LEVELS[id].x0 + x, y: LEVELS[id].y0 + y });
  for (const [id, from, to, most] of [['riftglacier', [6, 29], [44, 5], 45], ['riftbridge', [6, 6], [37, 32], 48], ['rifthoard', [37, 26], [6, 7], 42], ['riftcrypt', [21, 34], [21, 6], 50], ['riftclouds', [43, 6], [12, 17], 42]]) {
    const path = findPath(world, at(id, ...from), at(id, ...to), () => 0, 50000), here = game.monsters.filter((m) => levelAt(m.home.x, m.home.y) === id);
    assert.ok(path.length && path.length <= most, `${id}: ${path.length} steps`);
    let quiet = 0;
    for (const c of path) {
      quiet = here.some((m) => distance(m.home, c) <= 6) ? 0 : quiet + 1;
      assert.ok(quiet <= 12, `${id}: nobody for ${quiet} steps`);
    }
  }
  for (const kind of ['rifttiger', 'riftgriffin']) {
    // Faster than a hero walks, but not than one who runs.
    assert.ok(MONSTERS[kind].speed > 5 && MONSTERS[kind].speed < 7.5);
    const all = game.monsters.filter((m) => m.kind === kind);
    assert.ok(all.length >= 6 && all.filter((m) => !all.some((o) => o !== m && distance(o.home, m.home) <= 5)).length <= 2, kind);
  }
});

test('a hero from the long bridge wakes by the rope of the new one, and still knows its portal', real, () => {
  const { x0, y0 } = LEVELS.riftbridge, { width } = createWorld(load()), pos = { x: x0 + 34, y: y0 + 14 };
  const fresh = JSON.parse(JSON.stringify(toSave(setup({ level: 33 }))));
  const [ring] = PORTALS.filter((p) => p.id === 'riftbridge');
  for (const [layout, x, y] of [[3, 33, 5], [undefined, 40, 9]]) {
    const back = fromSave(load(), { ...fresh, layout, pos, mark: pos, loot: [{ ...pos, gold: 5, age: 0 }], found: [(y0 + y) * width + x0 + x] });
    assert.ok(distance(back.me.to, { x: x0 + 6, y: y0 + 6 }) <= 2);
    assert.deepEqual([back.loot[0].x, back.loot[0].y], [back.me.to.x, back.me.to.y]);
    assert.ok(back.world.found.has(back.world.key(...ring.at)));
    assert.deepEqual(fromSave(load(), JSON.parse(JSON.stringify(toSave(back)))).me.to, back.me.to);
  }
});

test('the rift has its own gear: no kobold steel there, and what its lords leave is Riftborn', real, () => {
  const lords = ['pazuzu', 'riftdragon', 'titan', 'riftdrake', 'apparition', 'lucy'];
  const wrong = { rift: /^kobold|^wyvernmail/, underkingdom: /^cloud/ };
  for (const [land, kind] of [['rift', 'ironwraith'], ['underkingdom', 'councilmummy']]) for (const cls of ['fighter', 'wizard', 'thief']) {
    const game = setup({ cls, level: 32 });
    for (let n = 0; n < 1500; n++) for (const { item } of spoils(game, MONSTERS[kind], land)) assert.ok(!item || !wrong[land].test(item.base), item?.base);
  }
  for (const cls of ['fighter', 'wizard', 'thief', 'martial', 'thaum']) for (const game = setup({ cls, level: 33 }), kinds = [...lords]; kinds.length;) {
    const kind = kinds.pop();
    let born = 0;
    for (let n = 0; n < 20; n++) for (const { item } of spoils(game, MONSTERS[kind], 'rift')) {
      assert.ok(!item || !wrong.rift.test(item.base), item?.base);
      if (item && /^born/.test(item.base)) born++;
    }
    assert.ok(born > 0, `${kind} leaves a ${cls} nothing Riftborn`);
  }
  for (const n of NPCS.filter((s) => s.role === 'shop' && s.stock !== 'potions' && landAt(...s.at) in wrong)) {
    const goods = stock(setup({ level: 31 }), n);
    assert.ok(goods.length && goods.every((i) => !wrong[landAt(...n.at)].test(i.base)), n.name);
  }
  // Better than the Overlord's, piece by piece.
  for (const [base, b] of Object.entries(BASES)) if (/^born/.test(base)) {
    const [, o] = Object.entries(BASES).find(([k, v]) => /^over/.test(k) && v.slot === b.slot && v.skill === b.skill && (b.slot !== 'body' || v.icon === b.icon));
    assert.ok((b.max ?? 0) + (b.ac ?? 0) >= (o.max ?? 0) + (o.ac ?? 0) && b.level > o.level, base);
  }
});

test('a mine goes off a moment after it is trodden on, and can be outrun', real, () => {
  const walk = (run) => {
    const game = setup({ level: 31 }), [x, y] = MINES[0], key = game.world.key(x, y);
    travel(game, { x: x - 1, y });
    for (let t = 0; t < 40 && armed(game, key); t++) update(game, 1 / 20, { dx: 1, dy: 0 });
    assert.ok(!armed(game, key), 'never went off');
    const hp = game.hero.hp;
    for (let t = 0; t < (MINE.delay + 0.4) * 20; t++) update(game, 1 / 20, run ? { dx: 1, dy: 0 } : { dx: 0, dy: 0 });
    return { game, key, lost: hp - game.hero.hp };
  };
  const { game, key, lost } = walk(false);
  assert.ok(lost > game.hero.maxHp * 0.1, String(lost));
  game.time += MINE.again;
  assert.ok(armed(game, key));
  assert.ok(walk(true).lost <= 0);
});

test('the Overlord’s corridor is darker than any other place, and a light helps', real, () => {
  const crypt = LEVELS.ukcrypt, plain = LEVELS.uklightning, bare = { status: {} }, lit = { status: { light: 5 } };
  assert.ok(sightOf(bare, crypt) < sightOf(lit, crypt) && sightOf(lit, crypt) <= sightOf(bare, plain));
  assert.equal(sightOf({ status: {}, night: true }, plain), sightOf(lit, plain));
});

test('Lucy smells a hidden hero, and calls four spirits who shield her', real, () => {
  const game = setup({ level: 35 }), { x0, y0 } = LEVELS.riftclouds, lair = { x: x0 + 12, y: y0 + 17 };
  travel(game, { x: lair.x, y: lair.y + 5 });
  const m = spawn(game, 'lucy', lair);
  Object.assign(game.hero, { maxHp: 1e6, hp: 1e6 });
  game.hero.status.hidden = 5;
  for (let t = 0; t < 20; t++) update(game, 1 / 20, { dx: 0, dy: 0 });
  assert.equal(m.state, 'hunt');
  m.hp = m.maxHp * 0.6;
  for (let t = 0; t < 20 && !m.guarded; t++) update(game, 1 / 20, { dx: 0, dy: 0 });
  assert.equal(game.monsters.filter((n) => n.kind === 'lucyspirit').length, 4);
  assert.ok(m.guarded);
});

test('what the bosses of the deep carry exists', () => {
  for (const [id, m] of Object.entries(MONSTERS)) for (const l of m.loot ?? []) for (const i of l.choice ?? [l]) assert.ok(BASES[i.base], `${id}: ${i.base}`);
});

test('the Troll King’s courtyard is small, with two ways round and nothing shut off', real, () => {
  const world = createWorld(load()), l = LEVELS.ukcourt, at = (x, y) => [l.x0 + x, l.y0 + y];
  const reach = (closed = () => false) => {
    const seen = new Set(), todo = [at(46, 29)];
    while (todo.length) {
      const [x, y] = todo.pop(), key = `${x},${y}`;
      if (seen.has(key) || x < l.x0 || y < l.y0 || x > l.x1 || y > l.y1 || !world.open(x, y) || closed(x - l.x0, y - l.y0)) continue;
      seen.add(key);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return seen;
  };
  const all = reach(), steps = String(at(15, 28));
  let open = 0;
  for (let y = l.y0; y <= l.y1; y++) for (let x = l.x0; x <= l.x1; x++) if (world.open(x, y)) open++;
  assert.equal(all.size, open);
  assert.ok(open < 1300, String(open));
  const north = (x, y) => y === 21, south = (x, y) => y === 36;
  assert.ok(reach(north).has(steps) && reach(south).has(steps));
  assert.ok(!reach((x, y) => north(x, y) || south(x, y)).has(steps));
});

test('the war engines throw while somebody serves them, and only into their own yards', real, () => {
  const game = setup({ level: 28 }), { x0, y0 } = LEVELS.ukcourt;
  Object.assign(game.hero, { maxHp: 1e6, hp: 1e6 });
  const stones = (x, y) => {
    travel(game, { x: x0 + x, y: y0 + y });
    let seen = 0;
    game.events.length = 0;
    for (let t = 0; t < 20 * 20; t++) {
      const was = game.zones.length;
      update(game, 1 / 20, { dx: 0, dy: 0 });
      if ((game.zones.length) > was) seen++;
    }
    return seen;
  };
  assert.equal(stones(30, 17), 0);
  const crew = spawn(game, 'stonecrew', { x: x0 + 39, y: y0 + 42 });
  Object.assign(crew, { asleep: true });
  assert.ok(stones(30, 17) > 0);
  assert.equal(stones(10, 40), 0);
  game.monsters = game.monsters.filter((m) => m !== crew);
  assert.equal(stones(30, 17), 0);
  assert.ok(game.events.some((e) => e.text?.includes('fall silent')));
});

test('the sergeant’s key frees the cook, once', real, () => {
  const game = setup({ level: 28 }), cook = who('kingscook');
  assert.ok(MONSTERS.drillsergeant.loot.some((l) => l.base === 'stockskey'));
  assert.ok(!isDone(game.hero, cook));
  addToBag(game.hero, make('stockskey'));
  trade(game, cook);
  assert.ok(isDone(game.hero, cook) && has(game, 'drakepotion') && !has(game, 'stockskey'));
});

test('a hero saved where the old courtyard was built over wakes on the nearest open ground', real, () => {
  const { x0, y0 } = LEVELS.ukcourt, world = createWorld(load());
  const wake = (x, y, { x0, y0 } = LEVELS.ukcourt) => {
    const game = setup({ level: 28 }), save = JSON.parse(JSON.stringify(toSave(game)));
    save.pos = { ...save.pos, x: x0 + x, y: y0 + y };
    return fromSave(load(), save).me.to;
  };
  const kept = wake(15, 28), moved = wake(72, 40);
  assert.deepEqual([kept.x - x0, kept.y - y0], [15, 28]);
  assert.ok(world.open(moved.x, moved.y) && moved.x - x0 >= 40 && moved.x - x0 <= 50);
  // The jail had a hall, a library and a guard room beyond where it now ends.
  for (const [x, y] of [[43, 20], [50, 8], [14, 35], [30, 6]]) {
    const { x: at, y: down } = wake(x, y, LEVELS.ukjail);
    assert.ok(world.open(at, down) && levelAt(at, down) === 'ukjail', `${x},${y}`);
  }
});

test('trolls of all four trades are about in and around the palace, in company', real, () => {
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(3)) }), { random: rngFrom(3) });
  const trades = ['trollfighter', 'trollwizard', 'trollthaum', 'trollmonk'];
  const there = (id) => game.monsters.filter((m) => trades.includes(m.kind) && levelAt(m.to.x, m.to.y) === id);
  for (const id of ['ukpalace', 'ukcourt', 'ukjail', 'uklightning', 'ukjungle']) assert.ok(there(id).length, id);
  const hall = there('ukpalace');
  for (const kind of trades) assert.ok(hall.some((m) => m.kind === kind), kind);
  const alone = hall.filter((m) => m.kind !== 'trollfighter' && !hall.some((o) => o !== m && Math.hypot(o.to.x - m.to.x, o.to.y - m.to.y) <= 6));
  assert.deepEqual(alone, []);
});

test('the jail has its jailers, and the library those who read', real, () => {
  const game = createGame(createWorld(load()), createHero({ name: 'T', cls: 'fighter', stats: rollStats('fighter', rngFrom(4)) }), { random: rngFrom(4) });
  const here = game.monsters.filter((m) => levelAt(m.to.x, m.to.y) === 'ukjail');
  assert.ok(here.filter((m) => m.kind === 'jailer').length >= 3);
  assert.ok(here.some((m) => m.kind === 'trollwizard'));
  assert.ok(here.every((m) => ['jailer', 'trollwizard', 'trollthaum'].includes(m.kind)));
});

test('a map forgets what has been built over, and nothing else', real, () => {
  const { x0, y0, x1, y1 } = LEVELS.ukcourt, game = setup({ level: 28 }), key = (x, y) => game.world.key(x0 + x, y0 + y);
  for (const [x, y] of [[72, 40], [90, 5], [25, 30], [17, 20], [41, 20]]) game.explored[key(x, y)] = 1;
  travel(game, { x: x0 + 15, y: y0 + 28 });
  update(game, 1 / 20, { dx: 0, dy: 0 });
  const back = fromSave(load(), JSON.parse(JSON.stringify(toSave(game))));
  assert.ok(!back.explored[key(72, 40)] && !back.explored[key(90, 5)]);
  for (const [x, y] of [[25, 30], [17, 20], [41, 20], [15, 28]]) assert.ok(back.explored[key(x, y)], `${x},${y}`);
  assert.equal(back.explored.reduce((n, v) => n + v, 0), game.explored.reduce((n, v) => n + v, 0) - 2);
});

test('an Immortal sapphire ring from before it raised any stat gets them, once', real, () => {
  const game = setup({ level: 30 }), { hero } = game;
  const old = () => ({ base: 'ring', name: 'Immortal sapphire ring', plus: 1, tempered: 1, mods: { ac: 12, death: 20, hp: 76 } });
  hero.gear.ring = old();
  hero.locker.push(old());
  const again = (g) => fromSave(load(), JSON.parse(JSON.stringify(toSave(g))));
  const once = again(game), twice = again(once);
  const now = { ...old(), mods: { ac: 12, death: 20, hp: 76, str: 4, dex: 4, int: 4, wis: 4 } };
  for (const { hero: back } of [once, twice]) {
    assert.deepEqual([back.gear.ring, back.locker.at(-1)], [now, now]);
    assert.equal(back.now.str, back.stats.str + 4);
  }
});
