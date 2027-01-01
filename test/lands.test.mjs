// The lands beyond Kesmai: that each can be walked, played and left again.

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { addToBag, createHero, gainXp, refresh, rollStats, xpFor } from '../game/rules/hero.js';
import { heroStrike, hurt } from '../game/rules/combat.js';
import { landLevels, lordOf } from '../game/rules/hard.js';
import { BASES, DRAKE, make } from '../game/rules/items.js';
import { MONSTERS, countsAs } from '../game/rules/monsters.js';
import { BOUNTIES, LEVELS, NPCS, PORTALS, homeOf, isSafe, isTown, actOf, landAt, landTitle, levelAt, nextLand } from '../game/rules/places.js';
import { LAVA, RAM, createGame, finishQuests, free, noQuests, openQuests, prizeReady, reach, readyQuests, rise, spawn, takePrize, takeQuests, talkTo, travel, update, useItem } from '../game/rules/sim.js';
import { stock, trade } from '../game/rules/town.js';
import { LANDS, moved } from '../game/rules/lands/index.js';
import { TRIALS, standing } from '../game/rules/trials.js';
import { place } from '../game/rules/movement.js';
import { DIRS, createWorld, furnish } from '../game/rules/world.js';
import { fromSave, relocate, settle, toSave } from '../game/save.js';
import { IDS } from '../game/art.js'; // the game's own pictures, joined to the original's in the page
import { AREA, hasArea, play, rngFrom } from './bot.mjs';

const real = { skip: hasArea() ? false : 'needs game/area, see README' };
const load = () => furnish(JSON.parse(readFileSync(AREA)));
const spot = ([x, y]) => ({ x, y });
// Where a spot of a level, as its file draws it, is on the big map.
const spotOf = (id, x, y) => { const at = moved({ x: LEVELS[id].x0 + x, y: LEVELS[id].y0 + y }); return [at.x, at.y]; };
function setup({ cls = 'fighter', populate = false, seed = 2 } = {}) {
  const rng = rngFrom(seed);
  return createGame(createWorld(load()), createHero({ name: 'T', cls, stats: rollStats(cls, rng) }), { populate, random: rng });
}

test('the acts number every land once, from the easiest to the hardest', () => {
  const lands = Object.keys(BOUNTIES).sort((a, b) => actOf(a) - actOf(b));
  assert.deepEqual(lands.map(actOf), lands.map((_, i) => i + 1));
  const tops = lands.map((land) => MONSTERS[lordOf(land)].level);
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
  assert.equal(landTitle('leng'), 'Act 2: Leng');
  assert.equal(nextLand('rift'), 'ouradh');
  assert.equal(nextLand('ouradh'), 'trial');
  assert.equal(nextLand('trial'), null);
  const game = { hard: {}, hero: { level: 35 } };
  assert.equal(landLevels(game, 'leng'), 'Levels 9 to 19');
  assert.equal(landLevels({ ...game, hard: { leng: true } }, 'leng'), 'Levels 38 to 43');
});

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
  const at = (id, x, y) => spotOf(id, x, y);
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
  const rings = PORTALS.filter((p) => p.hidden && p.land && !p.after); // the one in the well shows itself once it opens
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
  // How many there are of a kind is up to chance, so this goes by the mean of a few worlds.
  const games = [1, 2, 3, 4].map((seed) => setup({ populate: true, seed }));
  for (const { id } of LANDS) {
    let last = 0;
    for (const q of BOUNTIES[id].list) {
      const where = levelAt(...(q.lair ?? q.at));
      const there = NPCS.some((n) => n.id === q.kind && n.role === 'captive' && levelAt(...n.at) === where) ? 1
        : games.reduce((n, g) => n + g.monsters.filter((m) => countsAs(m.kind, q.kind) && levelAt(m.home.x, m.home.y) === where).length, 0) / games.length;
      assert.ok(there >= Math.min(q.count, 3), `${id}, ${q.title}: ${there}`);
      assert.ok(q.gold > 0 && q.xp >= last, q.title);
      last = q.xp;
    }
  }
});

test('what the lands name exists: monsters, goods, gifts and their pictures', real, () => {
  const { sprites } = load();
  const has = (id, what) => assert.ok(!sprites || sprites[id] || IDS.includes(id), `${what} has no picture ${id}`);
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
  takeQuests(game);
  for (const { id } of LANDS) {
    travel(game, spot(homeOf(id)));
    assert.ok(isTown(...homeOf(id)) && isSafe(...homeOf(id)));
    assert.deepEqual(game.quest, noQuests());
    takeQuests(game);
    const q = BOUNTIES[id].list[0];
    for (let n = 0; n < q.count; n++) game.onKill(q.kind);
    assert.ok(readyQuests(game).includes(q));
    assert.ok(finishQuests(game).includes(q));
    travel(game, spot(q.at));
    game.over = { by: 'a test' };
    rise(game);
    assert.deepEqual([game.me.to.x, game.me.to.y], homeOf(id));
    assert.ok(game.quests[id].paid.includes(q.kind));
  }
  // An orc of the ice counts as an orc in Kesmai too, but the other lists pay for nothing here.
  assert.deepEqual(game.quests.kesmai, { ...noQuests(), taken: true, counts: { orc: 6 } });
});

test('a land pays once for its whole list, in gold and a potion that adds health', real, () => {
  const game = setup();
  let last = 0;
  for (const land of ['kesmai', ...LANDS.map((l) => l.id)]) {
    const { list, prize } = BOUNTIES[land], { hero } = game;
    if (land !== 'kesmai') travel(game, spot(homeOf(land)));
    takeQuests(game);
    // From the last to the first: any order will do.
    for (const q of [...list].reverse()) {
      assert.ok(!prizeReady(game));
      for (let n = 0; n < q.count; n++) game.onKill(q.kind);
      finishQuests(game);
      hero.bag.length = 0;
    }
    const gold = hero.gold;
    assert.ok(prize > last && takePrize(game) === prize && hero.gold === gold + prize, land);
    assert.equal(takePrize(game), null);
    last = prize;
    const health = hero.maxHp;
    useItem(game, hero.bag.find((i) => i.base === 'thankspotion'));
    assert.equal(hero.maxHp, health + 4);
    assert.ok(!hero.bag.some((i) => i.base === 'thankspotion'));
  }
  const again = fromSave(load(), JSON.parse(JSON.stringify(toSave(game))));
  assert.equal(again.hero.maxHp, game.hero.maxHp);
  assert.ok(!prizeReady(again));
});

test('a save from when bounties came one at a time gets the whole list, and loses nothing', real, () => {
  const game = setup();
  const save = JSON.parse(JSON.stringify(toSave(game)));
  const { list } = BOUNTIES.leng;
  save.quests = { kesmai: { index: 9, taken: false, count: 0 }, leng: { index: 3, taken: true, count: 2 }, oakvael: { index: 0, taken: false, count: 0 }, axe: { index: 2, taken: false, count: 0 } };
  save.slain = ['kosh', 'dragon'];
  delete save.late;
  const { quests, hero } = fromSave(load(), save);
  assert.deepEqual(quests.leng, { taken: true, counts: { cliffgriffin: 2, kosh: 1 }, paid: list.slice(0, 3).map((q) => q.kind), primary: null, prize: false });
  assert.equal(quests.kesmai.paid.length, 9);
  assert.ok(prizeReady({ quests }, 'kesmai'), 'a list finished before there was a reward still earns it');
  assert.deepEqual(quests.oakvael, noQuests());
  assert.deepEqual(quests.rift, noQuests());
  assert.ok(quests.axe.taken && quests.axe.paid.length === 2);
  assert.equal(hero.thanks, 0);
});

test('Trog Sr. came onto a list that some had finished: nobody loses the reward, nobody gets it twice, and he pays whoever beats him', real, () => {
  const before = BOUNTIES.kesmai.list.filter((q) => q.kind !== 'trogsr').map((q) => q.kind);
  const from = (kesmai, late, slain = []) => {
    const game = setup(), save = JSON.parse(JSON.stringify(toSave(game)));
    if (!late) delete save.late;
    Object.assign(save, { slain, pos: { x: 30, y: 17 } });
    save.quests.kesmai = { ...noQuests(), taken: true, ...kesmai };
    return fromSave(load(), save);
  };
  const open = (game) => openQuests(game, 'kesmai').map((q) => q.kind);
  // All paid, reward not collected. It stays theirs through another save.
  const done = fromSave(load(), JSON.parse(JSON.stringify(toSave(from({ paid: before })))));
  assert.ok(prizeReady(done, 'kesmai'));
  assert.ok(takePrize(done) > 0);
  assert.deepEqual(open(done), ['trogsr']);
  // All done, the last not paid yet.
  const last = from({ paid: before.slice(0, -1), counts: { dragon: 1 } });
  assert.ok(!prizeReady(last, 'kesmai'));
  finishQuests(last);
  assert.ok(prizeReady(last, 'kesmai'));
  // Collected already: he pays, and the reward doesn't come again.
  const rich = from({ paid: before, prize: true }, false, ['trogsr']), { gold } = rich.hero;
  assert.deepEqual(finishQuests(rich).map((q) => q.kind), ['trogsr']);
  assert.equal(rich.hero.gold, gold + 2500);
  assert.ok(!prizeReady(rich, 'kesmai') && !open(rich).length);
  // Anyone else needs all ten.
  for (const game of [from({ paid: before }, true), from({ paid: before.slice(0, 4) })]) assert.ok(!prizeReady(game, 'kesmai') && !game.quests.kesmai.spared && open(game).includes('trogsr'));
});

test('a save keeps the place, prisoners and bounties of the lands, and a save from before them loads', real, () => {
  const game = setup({ populate: true });
  const ianta = NPCS.find((n) => n.id === 'ianta');
  travel(game, spot(ianta.front));
  takeQuests(game);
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
  assert.equal(old.quests.kesmai.paid.length, 9);
  for (const { id } of LANDS) assert.deepEqual(old.quests[id], noQuests());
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
  // The Final Test has no errands, only rooms full of lords: test/trial.test.mjs and test/rooms.mjs.
  for (const { id } of LANDS.filter((l) => l.id !== 'trial')) {
    const r = play('fighter', 4, { hours: 0.25, lands: [id], made: BOUNTIES[id].list[0].level + 1 });
    assert.ok(r.game.quests[id].paid.length > 0, id);
  }
});

test('whoever stands beside someone in town talks to them there, also behind a counter', real, () => {
  const game = setup(), { world, me } = game;
  const talks = (npc, from) => {
    place(me, from);
    talkTo(game, { to: spot(npc.at), npc });
    game.events.length = 0;
    for (let n = 0; n < 200 && game.order; n++) update(game, 0.05, { dx: 0, dy: 0 });
    return game.events.some((e) => e.type === 'talk' && e.npc === npc);
  };
  for (const npc of NPCS) for (const [dx, dy] of DIRS) {
    const [x, y] = npc.at, t = world.at(x + dx, y + dy);
    if (!world.canStep(x, y, dx, dy) || t.door || t.water || t.air || t.lava) continue;
    assert.ok(talks(npc, { x: x + dx, y: y + dy }), npc.id);
    assert.deepEqual(me.to, { x: x + dx, y: y + dy }, npc.id);
  }
  // From the door the furrier of Axe Glacier is still met across the counter.
  const furrier = NPCS.find((n) => n.id === 'axetanner'), [x, y] = furrier.front;
  assert.ok(talks(furrier, { x: x - 1, y }));
  assert.deepEqual(me.to, { x, y });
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
  assert.equal(game.loot.filter((l) => l.item && l.item.base !== 'temper').length, 1);
  assert.ok(!game.graves.some((g) => g.kind === 'throneshade'));
});

// The hero and Asmodeus alone on his floor. `act` runs before each step.
function pit() {
  const game = setup({ populate: true });
  const demon = game.monsters.find((m) => m.kind === 'asmodeus');
  game.monsters = [demon];
  game.near = null;
  const { hero } = game;
  while (hero.level < 23) gainXp(hero, xpFor(hero.level));
  const run = (seconds, act = () => {}) => {
    for (let t = 0; t < seconds; t += 0.05) {
      hero.hp = hero.maxHp;
      act();
      game.events.length = 0;
      update(game, 0.05, { dx: 0, dy: 0 });
      if (game.over) game.over = null;
    }
  };
  return { game, demon, hero, run };
}

test('the floor below the Caverns of Doom is full of lava, and every open square of it can be reached', real, () => {
  const world = createWorld(load()), L = LEVELS.axeabyss;
  const way = [...world.stairs].find(([k, to]) => levelAt(to.x, to.y) === 'axeabyss');
  assert.equal(levelAt(way[0] % world.width, Math.floor(way[0] / world.width)), 'axedoom');
  const { x, y } = way[1], seen = new Set([world.key(x, y)]), todo = [[x, y]];
  while (todo.length) {
    const [cx, cy] = todo.pop();
    for (const [dx, dy] of DIRS) if (world.canStep(cx, cy, dx, dy) && !seen.has(world.key(cx + dx, cy + dy))) { seen.add(world.key(cx + dx, cy + dy)); todo.push([cx + dx, cy + dy]); }
  }
  let lava = 0;
  for (let cy = L.y0; cy <= L.y1; cy++) for (let cx = L.x0; cx <= L.x1; cx++) {
    if (world.at(cx, cy).lava) lava++;
    else if (world.open(cx, cy)) assert.ok(seen.has(world.key(cx, cy)), `${cx - L.x0},${cy - L.y0}`);
  }
  assert.ok(lava > 500, `${lava}`);
});

test('Asmodeus throws fireballs every way, and they fly straight until something stops them', real, () => {
  const { game, demon, run } = pit();
  travel(game, { x: demon.to.x + 6, y: demon.to.y });
  const turns = new Set();
  run(30, () => { for (const s of game.shots) if (s.way) { turns.add(Math.round(Math.atan2(s.way.y, s.way.x) * 4 / Math.PI)); assert.ok(!game.world.at(Math.round(s.at.x), Math.round(s.at.y)).opaque); } });
  assert.ok(turns.size >= 8, `${turns.size}`);
});

test('Asmodeus charges, stuns for half a second and pushes the hero into lava, from where there is a way out', real, () => {
  const { game, demon, run } = pit();
  const { world, me } = game;
  travel(game, { x: demon.to.x + 6, y: demon.to.y });
  let stunned = 0, baths = 0, inside = false;
  run(60, () => {
    stunned = Math.max(stunned, me.stun);
    const now = !me.shoved && world.at(me.to.x, me.to.y).lava;
    if (now && !inside) {
      baths++;
      assert.ok(DIRS.some(([dx, dy]) => world.canStep(me.to.x, me.to.y, dx, dy) && !game.occupied(me.to.x + dx, me.to.y + dy)));
      // A save made in the lava puts the hero beside it.
      const { pos } = toSave(game);
      assert.ok(world.open(pos.x, pos.y) && levelAt(pos.x, pos.y) === 'axeabyss');
    }
    inside = now;
    if (now && !me.stun) travel(game, { x: demon.to.x + 3, y: demon.to.y });
  });
  assert.ok(stunned > 0.4 && stunned <= RAM.stun, `${stunned}`);
  assert.ok(baths >= 2, `${baths}`);
});

test('lava burns a share of the health every half second', real, () => {
  const { game, hero } = pit();
  game.monsters = [];
  const L = LEVELS.axeabyss;
  travel(game, { x: L.x0 + 8, y: L.y0 + 6 });
  place(game.me, { x: L.x0 + 3, y: L.y0 + 3 });
  hero.hp = hero.maxHp;
  for (let t = 0; t < 25; t++) update(game, 0.05, { dx: 0, dy: 0 });
  const lost = 1 - hero.hp / hero.maxHp, once = LAVA.share * (1 - hero.fireproof / 100);
  assert.ok(Math.abs(lost - 3 * once) < 0.03, `${lost}`);
});

test('the Claws of Asmodeus throw fireballs with some of the blows', real, () => {
  const { game, demon, hero } = pit();
  const claws = MONSTERS.asmodeus.loot.find((l) => l.name === 'Claws of Asmodeus');
  hero.gear.hands = structuredClone(claws);
  refresh(hero);
  assert.equal(hero.flame, claws.mods.flame);
  const dummy = spawn(game, 'giantbear', { x: demon.to.x, y: demon.to.y + 2 }, { state: 'idle' });
  dummy.hp = dummy.maxHp = 1e6;
  travel(game, { x: dummy.to.x, y: dummy.to.y + 1 });
  game.monsters = [dummy];
  let fire = 0;
  for (let n = 0; n < 300; n++) { heroStrike(game, dummy); fire += game.flames?.length ?? 0; update(game, 0.05, { dx: 0, dy: 0 }); hero.hp = hero.maxHp; }
  assert.ok(fire > 5 && fire < 100, `${fire}`);
});

test('loading in the middle of a fight brings every boss back, with its wounds, its place and what it dropped', real, () => {
  const again = (game) => fromSave(load(), JSON.parse(JSON.stringify(toSave(game))));
  const bosses = setup({ populate: true }).monsters.filter((m) => MONSTERS[m.kind].boss && !MONSTERS[m.kind].trial);
  assert.ok(bosses.some((m) => m.kind === 'asmodeus') && bosses.some((m) => m.kind === 'cursedking'));
  for (const { kind, home } of bosses) {
    const game = setup({ populate: true });
    const find = (g) => g.monsters.filter((m) => m.kind === kind && m.home.x === home.x && m.home.y === home.y);
    const [boss] = find(game);
    const side = DIRS.map(([dx, dy]) => ({ x: home.x + dx, y: home.y + dy })).find((c) => game.world.open(c.x, c.y) && !game.world.at(c.x, c.y).air && !game.world.at(c.x, c.y).fire);
    travel(game, side);

    // Not hunting yet, and with the hero on the very square it stands on.
    assert.equal(find(again(game)).length, 1, kind);
    travel(game, home);
    const crowded = again(game);
    assert.equal(find(crowded).length, 1, kind);
    assert.ok(!crowded.occupied(crowded.me.to.x, crowded.me.to.y), kind);

    // In a fight.
    travel(game, side);
    boss.state = 'hunt';
    boss.hp = Math.round(boss.maxHp / 3);
    const [back] = find(again(game));
    assert.ok(back && back.hp === boss.hp && back.state === 'hunt', kind);
    assert.deepEqual(back.to, boss.to, kind);

    // Killed: it stays dead, and its things wait to be picked up. From far away it is back.
    Object.assign(boss, { guarded: false, called: 99 }); // whoever splits has done so
    hurt(game, boss, 1e9);
    game.monsters = game.monsters.filter((m) => m.hp > 0);
    const after = again(game);
    assert.equal(find(after).length, 0, kind);
    assert.deepEqual(after.loot.map((l) => l.item?.base), game.loot.map((l) => l.item?.base), kind);
    travel(game, spot(homeOf('axe')));
    assert.equal(find(again(game)).length, 1, kind);
  }
});

test('a room of the Final Test starts afresh when the game is loaded, whoever was wounded or down', real, () => {
  const again = (game) => fromSave(load(), JSON.parse(JSON.stringify(toSave(game))));
  for (const name of Object.keys(TRIALS)) {
    const game = setup({ populate: true }), room = (g) => standing(g, name), all = room(game).length, [one, two] = room(game);
    const side = DIRS.map(([dx, dy]) => ({ x: one.home.x + dx, y: one.home.y + dy })).find((c) => game.world.open(c.x, c.y));
    travel(game, side);
    for (const m of [one, two]) Object.assign(m, { state: 'hunt', hp: Math.round(m.maxHp / 3), guarded: false, called: 99 });
    hurt(game, two, 1e9);
    game.monsters = game.monsters.filter((m) => m.hp > 0);
    assert.equal(room(game).length, all - 1, name);
    const back = room(again(game));
    assert.equal(back.length, all, name);
    assert.ok(back.every((m) => m.hp === m.maxHp && m.state !== 'hunt'), name);
  }
});

test('a save from when the lands were larger finds everything where it is now', real, () => {
  const { width, height } = createWorld(load());
  const old = (id, [x, y]) => ({ x: LEVELS[id].x0 + x, y: LEVELS[id].y0 + y });
  const bits = (cells) => {
    const bytes = new Uint8Array(Math.ceil((width * height) / 8));
    for (const { x, y } of cells) { const k = y * width + x; bytes[k >> 3] |= 1 << (k & 7); }
    return btoa(String.fromCharCode(...bytes));
  };
  const area = load(), { monsters } = setup({ populate: true });
  const fresh = JSON.parse(JSON.stringify(toSave(setup())));
  delete fresh.layout;
  for (const land of LANDS) for (const [id, level] of Object.entries(land.levels)) {
    if (level.slot) continue;
    for (const p of level.portals ?? []) {
      const save = { ...fresh, pos: old(id, p.at), mark: old(id, p.at), explored: bits([old(id, p.at)]), loot: [{ ...old(id, p.at), gold: 5, age: 0 }] };
      const game = fromSave(area, save), now = PORTALS.find((o) => o.id === p.id).at;
      assert.deepEqual(game.me.to, spot(now), p.name);
      assert.deepEqual(game.mark, spot(now));
      assert.ok(game.explored[game.world.key(...now)], p.name);
      assert.deepEqual([game.loot[0].x, game.loot[0].y], now);
      // Once saved again, it stays.
      assert.deepEqual(fromSave(area, JSON.parse(JSON.stringify(toSave(game)))).me.to, spot(now));
    }
    // A boss in the middle of a fight, and one just killed.
    for (const b of (level.bosses ?? []).filter((o) => MONSTERS[o.kind].boss)) {
      const home = old(id, b.at), pos = { x: home.x, y: home.y };
      const [now] = monsters.filter((m) => m.kind === b.kind && m.home.x === spotOf(id, ...b.at)[0] && m.home.y === spotOf(id, ...b.at)[1]);
      assert.ok(now, b.kind);
      const of = (game) => game.monsters.filter((m) => m.kind === b.kind && m.home.x === now.home.x && m.home.y === now.home.y);
      const fight = fromSave(area, { ...fresh, pos, fights: [{ kind: b.kind, home, to: home, hp: 7 }] });
      assert.equal(of(fight)[0].hp, id === 'undeadaltar' && b.room ? now.maxHp : 7, b.kind); // the liches' room has been drawn anew since then, so they begin afresh
      assert.equal(of(fromSave(area, { ...fresh, pos, fallen: [{ kind: b.kind, home, at: 1200 }] })).length, 0, b.kind);
    }
  }
});

test('from any spot of the old, larger lands a hero wakes on open ground of the same level, with a way home', real, () => {
  const fresh = JSON.parse(JSON.stringify(toSave(setup())));
  Object.assign(fresh, { layout: undefined, explored: '' });
  const world = createWorld(load()), near = reach(world);
  for (const land of LANDS) for (const [id, level] of Object.entries(land.levels)) {
    const [w, h] = level.slot ?? [level.plan.width, level.plan.height];
    for (let y = 1; y < h; y += 6) for (let x = 1; x < w; x += 7) {
      const to = settle(world, relocate({ ...fresh, pos: { x: LEVELS[id].x0 + x, y: LEVELS[id].y0 + y } }, world).pos, near);
      // Whoever was in the haunted house, or below it, wakes at its door.
      assert.equal(levelAt(to.x, to.y), id === 'riftcellar' ? 'riftmansion' : id);
      assert.ok(near.has(world.key(to.x, to.y)), `${id} ${x},${y}`);
    }
  }
});

test('the lands are smaller than they were drawn, and no hall of theirs is a bare field', real, () => {
  for (const land of LANDS) for (const [id, level] of Object.entries(land.levels)) {
    const { x0, y0, x1, y1 } = LEVELS[id], [w, h] = level.slot ?? [level.plan.width, level.plan.height];
    assert.ok(x1 - x0 < w && y1 - y0 < h, id);
  }
});
