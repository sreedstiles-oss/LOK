// The lands beyond Kesmai: that each can be walked, played and left again.

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { addToBag, createHero, gainXp, refresh, rollStats, xpFor } from '../game/rules/hero.js';
import { heroStrike, hurt } from '../game/rules/combat.js';
import { BASES, DRAKE, make } from '../game/rules/items.js';
import { MONSTERS, countsAs } from '../game/rules/monsters.js';
import { BOUNTIES, LEVELS, NPCS, PORTALS, homeOf, isSafe, isTown, landAt, levelAt } from '../game/rules/places.js';
import { createGame, finishQuest, free, questReady, rise, spawn, takeQuest, travel, update, useItem } from '../game/rules/sim.js';
import { stock, trade } from '../game/rules/town.js';
import { LANDS } from '../game/rules/lands/index.js';
import { DIRS, createWorld, furnish } from '../game/rules/world.js';
import { fromSave, toSave } from '../game/save.js';
import { AREA, hasArea, play, rngFrom } from './bot.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const load = () => furnish(JSON.parse(readFileSync(AREA)));
const spot = ([x, y]) => ({ x, y });
function setup({ cls = 'fighter', populate = false, seed = 2 } = {}) {
  const rng = rngFrom(seed);
  return createGame(createWorld(load()), createHero({ name: 'T', cls, stats: rollStats(cls, rng) }), { populate, random: rng });
}

test('each land can be crossed on foot from its own town', real, () => {
  const world = createWorld(load());
  for (const { id } of LANDS) {
    const pass = (x, y) => { const t = world.at(x, y); return !t.solid || t.secret; };
    const seen = new Set([world.key(...homeOf(id))]), todo = [homeOf(id)];
    while (todo.length) {
      const [x, y] = todo.pop();
      const next = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => pass(nx, ny) && (nx === x || ny === y || (pass(nx, y) && pass(x, ny))));
      const link = world.stairs.get(world.key(x, y));
      if (link) next.push([link.x, link.y]);
      for (const c of next) if (!seen.has(world.key(...c))) { seen.add(world.key(...c)); todo.push(c); }
    }
    for (const n of NPCS) if (landAt(...n.at) === id) assert.ok(seen.has(world.key(...n.front)), `${n.name} of ${id}`);
    for (const q of BOUNTIES[id].list) assert.ok(seen.has(world.key(...(q.lair ?? q.at))), `${q.title} of ${id}`);
    for (const p of PORTALS) if (p.land === id) assert.ok(seen.has(world.key(...p.at)), p.name);
  }
});

test('no hidden door stands on the way from the stables to the dark city', real, () => {
  const world = createWorld(load());
  const at = (id, x, y) => [LEVELS[id].x0 + x, LEVELS[id].y0 + y];
  const start = at('stables', 5, 14), seen = new Set([world.key(...start)]), todo = [start];
  while (todo.length) {
    const [x, y] = todo.pop();
    const next = DIRS.slice(0, 4).map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => !world.at(nx, ny).solid);
    const link = world.stairs.get(world.key(x, y));
    if (link) next.push([link.x, link.y]);
    for (const c of next) if (['stables', 'darkcity'].includes(levelAt(...c)) && !seen.has(world.key(...c))) { seen.add(world.key(...c)); todo.push(c); }
  }
  assert.ok(seen.has(world.key(...at('stables', 38, 3))), 'the stairs');
  assert.ok(seen.has(world.key(...at('darkcity', 57, 20))), 'the avenue');
});

test('no bounty or stair of the lands is behind a hidden door', real, () => {
  const world = createWorld(load());
  for (const { id } of LANDS) {
    const pass = (x, y) => !world.at(x, y).solid;
    const seen = new Set([world.key(...homeOf(id))]), todo = [homeOf(id)];
    while (todo.length) {
      const [x, y] = todo.pop();
      const next = DIRS.slice(0, 4).map(([dx, dy]) => [x + dx, y + dy]).filter((c) => pass(...c));
      const link = world.stairs.get(world.key(x, y));
      if (link) next.push([link.x, link.y]);
      for (const c of next) if (!seen.has(world.key(...c))) { seen.add(world.key(...c)); todo.push(c); }
    }
    for (const q of BOUNTIES[id].list) assert.ok(seen.has(world.key(...(q.lair ?? q.at))), `${q.title} of ${id}`);
    for (const [key, to] of world.stairs) if (landAt(to.x, to.y) === id) assert.ok(seen.has(world.key(to.x, to.y)), `stair ${key} of ${id}`);
  }
});

test('a ring out in the lands is news once, when it is first seen, and a save remembers it', real, () => {
  const rings = PORTALS.filter((p) => p.hidden && p.land);
  assert.ok(rings.length >= 12);
  const news = (g) => g.events.filter((e) => e.type === 'ring').map((e) => e.name);
  for (const p of rings) {
    const game = setup(), key = game.world.key(...p.at);
    assert.ok(!game.explored[key] && !news(game).length, p.name);
    travel(game, spot(p.at));
    assert.deepEqual(news(game), [p.name]);
    game.events.length = 0;
    travel(game, spot(homeOf(p.land)));
    travel(game, spot(p.at));
    assert.deepEqual(news(game), []);
    const again = fromSave(load(), JSON.parse(JSON.stringify(toSave(game))));
    assert.ok(again.explored[key]);
    assert.deepEqual(news(again), []);
  }
});

test('every bounty of the lands has its quarry, and pays no less than the one before', real, () => {
  const game = setup({ populate: true, seed: 3 });
  for (const { id } of LANDS) {
    let last = 0;
    for (const q of BOUNTIES[id].list) {
      const where = levelAt(...(q.lair ?? q.at));
      const there = NPCS.some((n) => n.id === q.kind && n.role === 'captive' && levelAt(...n.at) === where) ? 1
        : game.monsters.filter((m) => countsAs(m.kind, q.kind) && levelAt(m.home.x, m.home.y) === where).length;
      assert.ok(there >= Math.min(q.count, 3), `${id}, ${q.title}: ${there}`);
      assert.ok(q.gold > 0 && q.xp >= last, q.title);
      last = q.xp;
    }
  }
});

test('what the lands name exists: monsters, goods, gifts and their pictures', real, () => {
  const { sprites } = JSON.parse(readFileSync(AREA));
  const has = (id, what) => assert.ok(!sprites || sprites[id], `${what} has no picture ${id}`);
  for (const land of LANDS) for (const [id, level] of Object.entries(land.levels)) {
    assert.ok(LEVELS[id]?.land === land.id, id);
    for (const s of level.spawns ?? []) for (const [kind] of s.kinds) { assert.ok(MONSTERS[kind], kind); has(MONSTERS[kind].sprite, kind); }
    for (const b of level.bosses ?? []) for (const kind of [b.kind, b.guards?.[0]].filter(Boolean)) assert.ok(MONSTERS[kind], kind);
    for (const n of level.npcs ?? []) {
      has(n.sprite, n.name);
      for (const base of [...(n.sells ?? []), ...(n.trade?.needs ?? []), n.trade?.gives?.base].filter(Boolean)) assert.ok(BASES[base], `${n.name}: ${base}`);
    }
  }
  const game = setup();
  for (const n of NPCS) if (n.role === 'shop' && n.sells) for (const base of n.sells) assert.ok(stock(game, n).some((i) => i.base === base), `${n.name} is out of ${base}`);
});

test('whatever a trade asks for can be found somewhere', real, () => {
  const drops = new Set(Object.values(MONSTERS).flatMap((m) => (m.loot ?? []).flatMap((l) => (l.choice ?? [l]).map((i) => i.base)).concat(m.treasure ?? [])));
  const sold = new Set(NPCS.flatMap((n) => n.sells ?? []));
  const given = new Set([...NPCS.map((n) => n.trade?.gives?.base ?? n.gives?.base), ...Object.values(BOUNTIES).flatMap((b) => b.list.map((q) => q.item?.base))]);
  const missing = NPCS.flatMap((n) => (n.trade?.needs ?? []).filter((b) => !drops.has(b) && !sold.has(b) && !given.has(b)));
  assert.deepEqual(missing, []);
});

test('each land keeps its own bounties, and death brings the hero back to its town', real, () => {
  const game = setup();
  takeQuest(game);
  for (const { id } of LANDS) {
    travel(game, spot(homeOf(id)));
    assert.ok(isTown(...homeOf(id)) && isSafe(...homeOf(id)));
    assert.deepEqual(game.quest, { index: 0, taken: false, count: 0 });
    takeQuest(game);
    const q = BOUNTIES[id].list[0];
    for (let n = 0; n < q.count; n++) game.onKill(q.kind);
    assert.ok(questReady(game));
    assert.equal(finishQuest(game), q);
    travel(game, spot(q.at));
    game.over = { by: 'a test' };
    rise(game);
    assert.deepEqual([game.me.to.x, game.me.to.y], homeOf(id));
    assert.equal(game.quests[id].index, 1);
  }
  assert.deepEqual(game.quests.kesmai, { index: 0, taken: true, count: 0 });
});

test('a save keeps the place, prisoners and bounties of the lands, and a save from before them loads', real, () => {
  const game = setup({ populate: true });
  const ianta = NPCS.find((n) => n.id === 'ianta');
  travel(game, spot(ianta.front));
  takeQuest(game);
  free(game, ianta);
  assert.ok(!game.folk.some((f) => f.npc === ianta));
  const save = JSON.parse(JSON.stringify(toSave(game)));
  const again = fromSave(load(), save);
  assert.deepEqual(again.me.to, game.me.to);
  assert.deepEqual(again.quests, game.quests);
  assert.ok(!again.folk.some((f) => f.npc === ianta));

  delete save.quests;
  delete save.hero.drakes;
  delete save.hero.favours;
  save.pos = { x: 30, y: 17 };
  save.quest = { index: 9, taken: false, count: 0 };
  const old = fromSave(load(), save);
  assert.equal(old.quests.kesmai.index, 9);
  for (const { id } of LANDS) assert.deepEqual(old.quests[id], { index: 0, taken: false, count: 0 });
  assert.equal(old.hero.maxHp, game.hero.maxHp);
});

test('Puck trades once the silk and the Buddha are both there', real, () => {
  const { hero } = setup(), game = { hero };
  const puck = NPCS.find((n) => n.id === 'puck');
  addToBag(hero, make('buddha'));
  assert.ok(trade(game, puck));
  assert.ok(hero.bag.some((i) => i.base === 'buddha'));
  addToBag(hero, make('silkcloth'));
  assert.equal(trade(game, puck), null);
  assert.ok(hero.bag.some((i) => i.base === 'puckgloves'));
  assert.ok(!hero.bag.some((i) => i.base === 'buddha' || i.base === 'silkcloth'));
});

test('a drake potion raises health for good, up to a limit', real, () => {
  const game = setup();
  const { hero } = game, before = hero.maxHp;
  for (let n = 0; n <= DRAKE.most; n++) { addToBag(hero, make('drakepotion')); useItem(game, hero.bag.find((i) => i.base === 'drakepotion')); }
  refresh(hero);
  assert.equal(hero.maxHp, before + DRAKE.most * DRAKE.health);
  assert.equal(hero.bag.filter((i) => i.base === 'drakepotion').length, 1);
});

test('the vampire hardly feels steel, and feels silver', real, () => {
  const hit = (base) => {
    const game = setup();
    const { hero } = game;
    hero.gear.weapon = make(base);
    refresh(hero);
    const m = spawn(game, 'vlad', { x: game.me.to.x + 1, y: game.me.to.y }, { hp: 1e6, maxHp: 1e6 });
    for (let n = 0; n < 400; n++) heroStrike(game, m);
    return 1e6 - m.hp;
  };
  assert.ok(hit('silverblade') > hit('shortsword') * 2);
});

test('sandstorms strike out on the plains, and never in town', real, () => {
  const game = setup();
  const zones = (at) => {
    travel(game, spot(at));
    let n = 0;
    for (let i = 0; i < 1200; i++) { game.hero.hp = game.hero.maxHp; update(game, 0.05, { dx: 0, dy: 0 }); n = Math.max(n, game.zones.length); }
    return n;
  };
  assert.equal(zones(homeOf('leng')), 0);
  assert.ok(zones(BOUNTIES.leng.list[0].at) > 0);
});

test('a bot goes to each land and brings home its first bounty', real, () => {
  for (const { id } of LANDS) {
    const r = play('fighter', 4, { hours: 0.25, lands: [id], made: BOUNTIES[id].list[0].level + 1 });
    assert.ok(r.game.quests[id].index > 0, id);
  }
});

test('a teacher who turns someone away says why', () => {
  for (const n of NPCS) {
    if (n.only) assert.ok(n.refuse, n.name);
    if (n.from) assert.ok(n.early, n.name);
    if (n.upTo) assert.ok(n.beyond, n.name);
    if (n.trade?.cls) assert.ok(n.trade.refuse, n.name);
  }
});

test('the cursed king throws fire and ice, and hides behind his spectres', real, () => {
  const game = setup({ populate: true });
  const king = game.monsters.find((m) => m.kind === 'cursedking');
  assert.equal(levelAt(king.home.x, king.home.y), 'axe60');
  assert.ok(LEVELS.axe60);
  game.monsters = [king];
  game.near = null;
  const { hero } = game;
  while (hero.level < 23) gainXp(hero, xpFor(hero.level));
  const looks = new Set(), marks = new Set();
  const run = (seconds) => {
    for (let t = 0; t < seconds; t += 0.05) {
      hero.hp = hero.maxHp = 1e6;
      update(game, 0.05, { dx: 0, dy: 0 });
      for (const s of game.shots) looks.add(s.look);
      for (const z of game.zones) marks.add(z.look);
    }
  };
  const court = () => game.monsters.filter((m) => m.master === king);
  travel(game, { x: king.to.x, y: king.to.y + 5 });
  run(15);
  for (const look of ['fire', 'ice']) assert.ok(looks.has(look) && marks.has(look), look);
  assert.equal(court().length, 0);

  king.hp = king.maxHp * 0.7;
  run(0.2);
  assert.equal(court().length, 3);
  const hp = king.hp;
  hurt(game, king, 100);
  assert.equal(hp - king.hp, 40);

  // They leave nothing, and the king is open again without them.
  const loot = game.loot.length;
  for (const s of court()) hurt(game, s, 1e6);
  assert.equal(game.loot.length, loot);
  run(0.2);
  const now = king.hp;
  hurt(game, king, 100);
  assert.equal(now - king.hp, 100);

  // The last of them fall with him, and none of them come back.
  king.hp = king.maxHp * 0.5;
  run(0.2);
  assert.equal(court().length, 3);
  king.guarded = false;
  hurt(game, king, 1e6);
  assert.ok(court().every((m) => m.hp === 0));
  assert.ok(game.loot.some((l) => l.item?.name === 'Crown of the cursed king'));
  assert.ok(!game.graves.some((g) => g.kind === 'throneshade'));
});
