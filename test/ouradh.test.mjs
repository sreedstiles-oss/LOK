// The Ouradh Desert: its maps, its way in, its quicksand, and the two moves that
// only its lords have.

import { IDS } from '../game/art.js'; // the pictures the page joins to the original's
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin } from '../game/rules/bosses.js';
import { readFileSync } from 'node:fs';
import { SPRITES, TILES } from '../game/art/sheet.js';
import { alive } from '../game/rules/combat.js';
import { MAX_LEVEL, addToBag, createHero, equip, gainXp, rollStats, xpFor } from '../game/rules/hero.js';
import { BASES, make } from '../game/rules/items.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { BOSSES, LEVELS, NPCS, PORTALS, SPAWNS, landAt, levelAt } from '../game/rules/places.js';
import { createGame, travel, update, walkTo } from '../game/rules/sim.js';
import { stock } from '../game/rules/town.js';
import { createWorld, distance, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea, rngFrom } from './bot.mjs';
import { dodger, meet } from './duel.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const area = () => furnish(JSON.parse(readFileSync(AREA)));
function setup({ level = 35, cls = 'fighter', populate = false } = {}) {
  const rng = rngFrom(4), hero = createHero({ name: 'T', cls, stats: rollStats(cls, rng) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  return createGame(createWorld(area()), hero, { populate, random: rng });
}
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 20) { update(game, 1 / 20, { dx: 0, dy: 0 }); each(); } };

test('the game’s own pictures lie below the original ones, and its tiles know their doors', real, () => {
  const original = JSON.parse(readFileSync(AREA)), before = JSON.stringify(original.sprites), all = furnish(original, 1000);
  assert.equal(JSON.stringify(original.sprites), before);
  for (const [id, s] of Object.entries(SPRITES)) assert.equal(all.sprites[id][1], s[1] + 1000);
  const own = Object.values(all.tiles).filter((t) => TILES.some((o) => o.name === t.name));
  assert.equal(own.length, TILES.length);
  for (const t of own.filter((o) => o.opensTo)) assert.match(all.tiles[t.opensTo].name, /Door \(Open\)$/);
});

test('every creature of the desert, and everyone in it, has a picture', real, () => {
  const kinds = new Set([...SPAWNS.filter((s) => landAt(s.box[0], s.box[1]) === 'ouradh').flatMap((s) => s.kinds.map(([k]) => k)), ...BOSSES.filter((b) => landAt(...b.at) === 'ouradh').map((b) => b.kind)]);
  assert.ok(kinds.size >= 20);
  const { sprites } = area(); // the original's, and those drawn for this game
  for (const kind of kinds) assert.ok(sprites[MONSTERS[kind].sprite], kind);
  for (const n of NPCS.filter((p) => landAt(...p.at) === 'ouradh')) assert.ok(sprites[n.sprite] || IDS.includes(n.sprite), n.name);
});

test('sunsteel is sold in Tamarisk and nowhere else', real, () => {
  const game = setup({ level: 37 }), sun = Object.keys(BASES).filter((id) => BASES[id].deep === 35), sold = new Set();
  for (const n of NPCS.filter((p) => p.role === 'shop' && p.stock !== 'potions')) for (const i of stock(game, n)) {
    if (!sun.includes(i.base)) continue;
    assert.equal(landAt(...n.at), 'ouradh', n.name);
    sold.add(i.base);
  }
  assert.deepEqual([...sold].sort(), sun.sort());
});

test('quicksand slows whoever walks in it, but not those who fall like a feather', real, () => {
  // Somewhere with five squares of it in a row.
  const L = LEVELS.ouradhdunes, { world } = setup();
  let from = null;
  for (let y = L.y0; y <= L.y1 && !from; y++) for (let x = L.x0; x <= L.x1 && !from; x++) if ([0, 1, 2, 3, 4].every((n) => world.at(x, y + n).mire)) from = { x, y };
  const steps = (boots) => {
    const game = setup();
    if (boots) { addToBag(game.hero, make(boots)); equip(game.hero, game.hero.bag.at(-1)); }
    travel(game, from);
    assert.ok(game.world.at(from.x, from.y).mire);
    walkTo(game, { x: from.x, y: from.y + 4 });
    run(game, 0.8);
    return game.me.to.y - from.y;
  };
  const feather = Object.keys(BASES).find((id) => BASES[id].slot === 'feet' && BASES[id].feather);
  assert.ok(feather);
  assert.ok(steps(feather) > steps() * 1.6, `${steps(feather)} against ${steps()}`);
});

test('a stair, a trail and the well lead from the town to the bottom, and back', real, () => {
  const { world } = setup();
  const links = [['tamarisk', 'sennriver'], ['sennriver', 'ouradhdunes'], ['ouradhdunes', 'ouradhtombs'], ['ouradhdunes', 'noontemple'], ['noontemple', 'queenshalls'], ['queenshalls', 'darkpit'], ['darkpit', 'wellbottom']];
  const levelOf = ({ x, y }) => Object.keys(LEVELS).find((id) => { const l = LEVELS[id]; return x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1; });
  for (const [a, b] of links) for (const [from, to] of [[a, b], [b, a]]) {
    const l = LEVELS[from];
    let found = false;
    for (let y = l.y0; y <= l.y1; y++) for (let x = l.x0; x <= l.x1; x++) {
      const s = world.stairs.get(world.key(x, y));
      if (s && levelOf(s.to ?? s) === to) found = true;
    }
    assert.ok(found, `${from} to ${to}`);
  }
  assert.equal(PORTALS.find((p) => p.id === 'riftsky').to, 'tamarisk');
});

test('what the Doorkeeper leaves open is close enough to reach, and safe', real, () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { game, boss } = meet('knight', 'doorkeeper', seed), away = dodger(game);
    game.monsters = [boss];
    boss.state = 'hunt';
    begin(game, boss, ['eclipse', { pools: 1 }]);
    game.hero.hp = game.hero.maxHp = 1e6;
    let darks = 0, last = null;
    for (let t = 0; t < 60 && alive(boss); t += 1 / 20) {
      const dark = game.zones.find((z) => z.look === 'dark' && z.cells.length > 60);
      if (dark && dark !== last && game.pools.length) {
        last = dark;
        darks++;
        const lit = (c) => !dark.cells.some((o) => o.x === c.x && o.y === c.y);
        const pool = game.pools.toSorted((a, b) => distance(a, game.me.to) - distance(b, game.me.to))[0];
        assert.ok(distance(pool, game.me.to) <= 3, `seed ${seed}`);
        for (const p of game.pools) assert.ok(lit(p));
      }
      update(game, 1 / 20, away() ?? { dx: 0, dy: 0 });
    }
    assert.ok(darks >= 1, `seed ${seed}: never went dark`);
  }
});

test('the Doorkeeper’s light goes round: its parts strike one after another, and none twice in a turn', real, () => {
  const { game, boss } = meet('knight', 'doorkeeper', 2);
  boss.state = 'hunt';
  begin(game, boss, ['sundial']);
  game.hero.hp = game.hero.maxHp = 1e6;
  const turn = new Map();
  for (let t = 0; t < 5; t += 1 / 20) {
    for (const z of game.zones) if (!turn.has(z)) turn.set(z, game.time);
    update(game, 1 / 20, { dx: 0, dy: 0 });
  }
  const marks = [...turn].slice(0, 8);
  assert.equal(marks.length, 8);
  for (let n = 1; n < 8; n++) assert.ok(marks[n][1] > marks[n - 1][1]);
  const cells = marks.flatMap(([z]) => z.cells.map((c) => `${c.x},${c.y}`));
  assert.equal(new Set(cells).size, cells.length);
});

test('experience banked at the old cap is worth one level, not five', real, () => {
  const game = setup({ level: 35 });
  const save = JSON.parse(JSON.stringify(toSave(game)));
  save.hero.xp = xpFor(35) * 9;
  const { hero } = fromSave(area(), save);
  assert.equal(hero.level, 35);
  gainXp(hero, 10);
  assert.equal(hero.level, 36);
  gainXp(hero, 10);
  assert.equal(hero.level, 36);
  assert.ok(MAX_LEVEL === 40);
});

test('the embalmers’ tombs are narrow, with somebody in every small tomb and a ring of ways through them', real, () => {
  const { world } = setup(), L = LEVELS.ouradhtombs, at = (x, y) => ({ x: L.x0 + x, y: L.y0 + y });
  const flood = (shut) => {
    const seen = new Set(), todo = [at(5, 5)];
    while (todo.length) {
      const { x, y } = todo.pop(), k = world.key(x, y);
      if (seen.has(k) || levelAt(x, y) !== 'ouradhtombs' || !world.open(x, y) || shut?.(x - L.x0, y - L.y0)) continue;
      seen.add(k);
      todo.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
    }
    return seen;
  };
  const open = [];
  for (let y = L.y0; y <= L.y1; y++) for (let x = L.x0; x <= L.x1; x++) if (world.open(x, y)) open.push({ x, y });
  assert.equal(flood().size, open.length);
  // Through the tomb with two doors, or round it.
  const master = world.key(L.x0 + 35, L.y0 + 35);
  assert.ok(flood((x, y) => x === 15 && y === 12).has(master) && flood((x, y) => x >= 5 && x <= 6 && y === 18).has(master));
  // Nothing but the workshop is wide: no five by five squares of open ground elsewhere.
  const free = new Set(open.map((c) => world.key(c.x, c.y)));
  for (const c of open.filter((o) => o.y - L.y0 < 28)) {
    let wide = true;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) wide &&= free.has(world.key(c.x + dx, c.y + dy));
    assert.ok(!wide, `${c.x - L.x0},${c.y - L.y0}`);
  }
  const all = setup({ populate: true }).monsters.filter((m) => levelAt(m.home.x, m.home.y) === 'ouradhtombs');
  assert.ok(all.length >= 30, String(all.length));
});

test('a hero who was in the old tombs wakes by the stair', real, () => {
  const { x0, y0 } = LEVELS.ouradhtombs, pos = { x: x0 + 17, y: y0 + 14 };
  const fresh = JSON.parse(JSON.stringify(toSave(setup())));
  for (const layout of [4, 3, undefined]) {
    const back = fromSave(area(), { ...fresh, layout, pos, mark: pos, loot: [{ ...pos, gold: 5, age: 0 }], fallen: [], fights: [{ kind: 'odrun', home: pos, to: pos, hp: 7 }] });
    assert.ok(distance(back.me.to, { x: x0 + 5, y: y0 + 5 }) <= 2);
    assert.deepEqual([back.mark, back.loot[0].x, back.loot[0].y], [back.me.to, back.me.to.x, back.me.to.y]);
    const [lord] = back.monsters.filter((m) => m.kind === 'odrun');
    assert.equal(lord.hp, lord.maxHp);
  }
});

test('the temple, the queen’s halls and the pit are small and full, and all of each can be reached, two ways', real, () => {
  const game = setup({ populate: true }), { world } = game;
  // Where one comes in, where one goes on, a way through that is shut, and another.
  for (const [id, from, to, one, other, most] of [
    ['noontemple', [3, 46], [14, 11], [9, 26], [19, 25], 750],
    ['queenshalls', [17, 36], [18, 9], [21, 35], [12, 35], 750],
    ['darkpit', [6, 6], [39, 37], null, null, 700],
  ]) {
    const L = LEVELS[id], key = ([x, y]) => world.key(L.x0 + x, L.y0 + y);
    const flood = (shut) => {
      const seen = new Set(), todo = [{ x: L.x0 + from[0], y: L.y0 + from[1] }];
      while (todo.length) {
        const { x, y } = todo.pop(), k = world.key(x, y);
        if (seen.has(k) || levelAt(x, y) !== id || !world.open(x, y) || (shut && k === key(shut))) continue;
        seen.add(k);
        if (world.stairs.has(k)) todo.push(world.stairs.get(k)); // the door between the paws
        todo.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
      }
      return seen;
    };
    let open = 0;
    for (let y = L.y0; y <= L.y1; y++) for (let x = L.x0; x <= L.x1; x++) if (world.open(x, y)) open++;
    assert.equal(flood().size, open, id);
    assert.ok(open <= most, `${id}: ${open}`);
    for (const shut of one ? [one, other] : []) assert.ok(flood(shut).has(key(to)), `${id} without ${shut}`);
    const all = game.monsters.filter((m) => levelAt(m.home.x, m.home.y) === id).length;
    assert.ok(all / open >= 0.028, `${id}: ${all} on ${open}`);
  }
});

test('a hero who was in the old temple, halls or pit wakes where one comes in, and still knows the ring', real, () => {
  const fresh = JSON.parse(JSON.stringify(toSave(setup()))), { width } = createWorld(area());
  for (const [id, way, ring] of [['noontemple', [3, 46], [40, 44]], ['queenshalls', [17, 37]], ['darkpit', [7, 7], [2, 5]]]) {
    const { x0, y0 } = LEVELS[id], pos = { x: x0 + 20, y: y0 + 20 }, found = ring ? [(y0 + ring[1]) * width + x0 + ring[0]] : [];
    for (const layout of [5, 4]) {
      const back = fromSave(area(), { ...fresh, layout, pos, mark: pos, found });
      assert.ok(distance(back.me.to, { x: x0 + way[0], y: y0 + way[1] }) <= 2, id);
      if (ring) { const [x, y] = PORTALS.find((p) => p.id === id).at; assert.ok(back.world.found.has(y * width + x), id); }
    }
  }
});

test('the sphinx stands in one piece, and the door between her paws leads in and out', real, () => {
  const { world } = setup(), { x0, y0 } = LEVELS.noontemple, all = area();
  const names = (x, y) => all.stacks[all.cells[y0 + y][x0 + x]].map((id) => all.tiles[id].name);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 11; x++) if (y < 7 || x < 3 || x > 7) assert.ok(names(9 + x, 31 + y).includes(`Sphinx ${x},${y}`), `${x},${y}`);
  assert.ok(world.open(x0 + 14, y0 + 37));
  const inside = world.stairs.get(world.key(x0 + 14, y0 + 37));
  assert.deepEqual([inside.x, inside.y], [x0 + 14, y0 + 28]);
  const out = world.stairs.get(world.key(inside.x, inside.y));
  assert.deepEqual([out.x, out.y], [x0 + 14, y0 + 37]);
});

test('Tamarisk is a small camp: no walls or doors but what the lockers hang on, and everyone round the fire, each on open ground', real, () => {
  const { world } = setup(), all = area(), L = LEVELS.tamarisk, folk = NPCS.filter((n) => levelAt(...n.at) === 'tamarisk');
  assert.ok((L.x1 - L.x0 + 1) * (L.y1 - L.y0 + 1) <= 58 * 43 * 0.34); // a third of what it was
  for (let y = L.y0; y <= L.y1; y++) for (let x = L.x0; x <= L.x1; x++) {
    const names = all.stacks[all.cells[y][x]].map((id) => all.tiles[id].name);
    assert.ok(names.includes('H Locker') || !names.some((n) => /Wall|Door/.test(n)), `${x}, ${y}`);
  }
  assert.equal(folk.length, 17);
  const fire = { x: L.x0 + 13, y: L.y0 + 12 };
  for (const n of folk) {
    assert.ok(world.open(...n.at) && world.open(...n.front) && !folk.some((o) => o.at.join() === n.front.join()), n.name);
    assert.ok(distance({ x: n.front[0], y: n.front[1] }, fire) <= 9, n.name);
  }
});

test('a hero saved in the old Tamarisk wakes by the fire', real, () => {
  const fresh = JSON.parse(JSON.stringify(toSave(setup()))), { x0, y0 } = LEVELS.tamarisk, { width } = createWorld(area());
  const back = fromSave(area(), { ...fresh, layout: 6, pos: { x: x0 + 40, y: y0 + 33 }, mark: null, found: [(y0 + 19) * width + x0 + 26] });
  assert.ok(distance(back.me.to, { x: x0 + 13, y: y0 + 12 }) <= 3);
  const [x, y] = PORTALS.find((p) => p.id === 'tamarisk').at;
  assert.ok(back.world.found.has(y * width + x));
});
