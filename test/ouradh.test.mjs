// The Ouradh Desert: its maps, its way in, its quicksand, and the two moves that
// only its lords have.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPRITES, TILES } from '../game/art/sheet.js';
import { alive } from '../game/rules/combat.js';
import { MAX_LEVEL, addToBag, createHero, equip, gainXp, rollStats, xpFor } from '../game/rules/hero.js';
import { BASES, make } from '../game/rules/items.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { BOSSES, LEVELS, NPCS, PORTALS, SPAWNS, landAt } from '../game/rules/places.js';
import { createGame, travel, update, walkTo } from '../game/rules/sim.js';
import { stock } from '../game/rules/town.js';
import { createWorld, distance, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea, rngFrom } from './bot.mjs';
import { dodger, meet } from './duel.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const area = () => furnish(JSON.parse(readFileSync(AREA)));
function setup({ level = 35, cls = 'fighter' } = {}) {
  const rng = rngFrom(4), hero = createHero({ name: 'T', cls, stats: rollStats(cls, rng) });
  while (hero.level < level) gainXp(hero, xpFor(hero.level));
  return createGame(createWorld(area()), hero, { populate: false, random: rng });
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

test('every creature of the desert has a picture of its own, not one of the original’s', () => {
  const kinds = new Set([...SPAWNS.filter((s) => landAt(s.box[0], s.box[1]) === 'ouradh').flatMap((s) => s.kinds.map(([k]) => k)), ...BOSSES.filter((b) => landAt(...b.at) === 'ouradh').map((b) => b.kind)]);
  assert.ok(kinds.size >= 20);
  for (const kind of kinds) assert.ok(SPRITES[MONSTERS[kind].sprite], kind);
  for (const n of NPCS.filter((p) => landAt(...p.at) === 'ouradh')) assert.ok(SPRITES[n.sprite], n.name);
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

test('what the Hollow Sun’s dark leaves lit is close enough to reach, and safe', real, () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { game, boss } = meet('knight', 'hollowsun', seed), away = dodger(game);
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

test('the queen’s light goes round: its parts strike one after another, and none twice in a turn', real, () => {
  const { game, boss } = meet('knight', 'ismerai', 2);
  game.hero.hp = game.hero.maxHp = 1e6;
  const turn = new Map();
  for (let t = 0; t < 12; t += 1 / 20) {
    for (const z of game.zones) if (!turn.has(z)) turn.set(z, game.time);
    update(game, 1 / 20, { dx: 0, dy: 0 });
    if (boss.fight?.move === 'fan') break;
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
