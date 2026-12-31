// What bosses and creatures leave, and the tempering potion.

import assert from 'node:assert/strict';
import test from 'node:test';
import { CAP, addToBag, createHero, refresh, rollStats, skillCap } from '../game/rules/hero.js';
import { CLASSES } from '../game/rules/classes.js';
import { BASES, info, itemName, make, makeRing, mods, stockFor } from '../game/rules/items.js';
import { TEMPER, raises, spoils, suits, temper, wanted } from '../game/rules/loot.js';
import { MONSTERS } from '../game/rules/monsters.js';
import { NPCS } from '../game/rules/places.js';
import { rngFrom } from './bot.mjs';

function setup(cls = 'knight', level = 23, seed = 1) {
  const rng = rngFrom(seed);
  const hero = createHero({ name: 'T', cls, stats: rollStats(cls, rng) });
  hero.level = level;
  for (const s of Object.values(hero.skills)) s.level = skillCap(hero);
  refresh(hero);
  return { hero, rng };
}
const bosses = Object.entries(MONSTERS).filter(([, m]) => m.boss);
const itemsOf = (drops) => drops.filter((d) => d.item).map((d) => d.item);
const QUEST = new Set(['ytrill', 'agate', ...NPCS.flatMap((n) => n.trade?.needs ?? [])]);

test('every boss leaves gold and one find, for any profession, never of one type twice running', () => {
  for (const cls of Object.keys(CLASSES)) for (const [id, kind] of bosses) {
    const game = setup(cls, Math.min(35, kind.level));
    // With everything a trade wants in hand, there is nothing on top but the potion.
    for (const base of QUEST) addToBag(game.hero, make(base));
    let last = null;
    for (let n = 0; n < 40; n++) {
      const drops = spoils(game, kind);
      assert.equal(drops.filter((d) => d.gold).length, 1, id);
      const finds = itemsOf(drops).filter((i) => i.base !== 'temper');
      assert.equal(finds.length, 1, `${cls} ${id}`);
      assert.ok(BASES[finds[0].base] && suits(game.hero, finds[0]), `${cls} ${id} ${finds[0].base}`);
      const type = info(finds[0]).slot ?? finds[0].base;
      assert.notEqual(type, last, id);
      last = type;
    }
  }
});

test('all that a boss is known for can still be won, along with many other types', () => {
  const game = setup(), seen = new Set(), types = new Set();
  for (let n = 0; n < 1500; n++) for (const i of itemsOf(spoils(game, MONSTERS.cursedking))) { seen.add(i.name ?? i.base); types.add(info(i).slot ?? i.base); }
  for (const what of ['Crown of the cursed king', 'drakepotion', 'Poraph’s royal plate', 'Poraph’s cursed sword', 'temper']) assert.ok(seen.has(what), what);
  for (const slot of ['weapon', 'shield', 'head', 'body', 'legs', 'wrist', 'hands', 'feet', 'amulet', 'ring']) assert.ok(types.has(slot), slot);
});

test('the Overlord leaves his own arms and nothing else until the hero has them all', () => {
  const body = { fighter: 'overplate', knight: 'overplate', martial: 'overmail', thief: 'overmail', hunter: 'overmail', wizard: 'overrobe', summoner: 'overrobe', thaum: 'overrobe' };
  const arm = { fighter: 'overblade', knight: 'overblade', martial: 'overgloves', thief: 'overdagger', hunter: 'overbow', wizard: 'overlordstaff', summoner: 'overlordstaff', thaum: 'overmace' };
  for (const cls of Object.keys(CLASSES)) {
    const game = setup(cls, 31), { hero } = game;
    addToBag(hero, make('bowl'));
    const got = [];
    for (let n = 0; n < 20; n++) {
      const [find] = itemsOf(spoils(game, MONSTERS.overlord)).filter((i) => i.base !== 'temper');
      if (!/^over/.test(find.base) && find.name !== 'Eye of the Overlord') break;
      hero.locker.push(find);
      got.push(find.base);
    }
    for (const base of [body[cls], arm[cls], 'overcrown', 'overgloves', 'overboots', 'overleggings', 'overbracer', 'amulet']) assert.ok(got.includes(base), `${cls}: ${base} not in ${got}`);
    assert.equal(got.filter((b) => ['overplate', 'overmail', 'overrobe'].includes(b)).length, 1, cls);
    assert.equal(got.filter((b) => b === 'overbracer').length, 2, cls);
  }
});

test('what a trade needs comes on top until the hero has it, or has what it was for', () => {
  for (const [boss, base, gives] of [['kingwolf', 'obsidianegg', 'obsidianaxe'], ['shidosha', 'buddha', 'puckgloves'], ['yoric', 'yetidagger', 'halberd'], ['trog', 'ytrill'], ['dragon', 'agate'], ['titan', 'titanheart'], ['overlord', 'bowl'], ['trollking', 'hummingbirdamulet', 'hummingbird']]) {
    const game = setup();
    const got = itemsOf(spoils(game, MONSTERS[boss])).map((i) => i.base);
    assert.ok(got.includes(base) && got.filter((b) => b !== 'temper').length === 2, `${boss}: ${got}`);
    addToBag(game.hero, make(base));
    assert.ok(!wanted(game.hero, base), base);
    if (!gives) continue;
    game.hero.bag = [structuredClone(NPCS.find((n) => n.trade?.gives?.base === gives)?.trade.gives ?? make(gives))];
    assert.ok(!wanted(game.hero, base), `${base} after ${gives}`);
  }
  // Any old ring is not the ring the bowl is wanted for.
  const { hero } = setup();
  hero.bag.push({ base: 'ring', mods: { str: 1 } });
  assert.ok(wanted(hero, 'bowl'));
});

test('Trog Sr. leaves an archer a good bow, more often than anything else', () => {
  const game = setup('hunter', 11), n = {};
  for (let i = 0; i < 2000; i++) { game.hero.lastFind = null; for (const { name } of itemsOf(spoils(game, { ...MONSTERS.trogsr, id: 'trogsr' }))) if (name) n[name] = (n[name] ?? 0) + 1; }
  const bow = n['Trog Sr.’s barrel-stave bow'] / 2000;
  assert.ok(bow > 0.2 && bow < 0.35, String(bow));
});

test('a hero who has had ten drake potions finds something else', () => {
  const game = setup();
  game.hero.drakes = 10;
  for (let n = 0; n < 300; n++) assert.ok(!itemsOf(spoils(game, MONSTERS.asmodeus)).some((i) => i.base === 'drakepotion'));
});

test('tempering potions: often from bosses, seldom from others, never from the far weaker', () => {
  const game = setup();
  const share = (id, n) => { let k = 0; for (let i = 0; i < n; i++) k += itemsOf(spoils(game, MONSTERS[id])).some((i) => i.base === 'temper'); return k / n; };
  assert.ok(Math.abs(share('asmodeus', 2000) - TEMPER.boss) < 0.05);
  const other = Object.keys(MONSTERS).find((id) => !MONSTERS[id].boss && MONSTERS[id].level === 20);
  assert.ok(Math.abs(share(other, 100000) - TEMPER.other) < 0.001);
  // Whoever has plenty, also in the locker, gets more only from bosses.
  addToBag(game.hero, make('temper', 3));
  game.hero.locker.push(make('temper', 2));
  assert.equal(share(other, 20000), 0);
  assert.ok(share('asmodeus', 200) > 0);
  assert.equal(share('kobold', 5000), 0);
});

test('a tempering potion makes a thing one better, five times', () => {
  const game = setup(), { hero } = game;
  assert.equal(temper(game, hero.gear.weapon), 'You have no tempering potion.');
  addToBag(hero, make('temper', 8));
  const potion = () => hero.bag.find((i) => i.base === 'temper')?.qty ?? 0;
  const [ac, plus] = [hero.ac, hero.weapon.plus];
  assert.equal(temper(game, hero.gear.body), null);
  assert.equal(hero.ac, ac + 1);
  for (let n = 1; n <= 5; n++) assert.equal(temper(game, hero.gear.weapon), null);
  assert.equal(hero.weapon.plus, plus + 5);
  assert.ok(hero.weapon.glow);
  assert.equal(potion(), 2);
  assert.match(temper(game, hero.gear.weapon), /no more/);
  assert.match(temper(game, make('dagger')), /with you/);
  assert.match(temper(game, hero.bag.find((i) => i.base === 'recall')), /nothing/);
  assert.equal(potion(), 2);
});

test('rings and amulets grow in the one power that is chosen', () => {
  const game = setup(), { hero } = game;
  const listed = MONSTERS.cursedking.loot[0];
  const ring = makeRing('deathring', 'rare', 2), amulet = { base: 'amulet', name: 'Heart', mods: { str: 3, hp: 40 } }, given = make('hummingbirdamulet');
  hero.bag.push(ring, amulet, given);
  addToBag(hero, make('temper', 5));
  assert.deepEqual(raises(amulet), [['str', 1], ['hp', 6]]);
  assert.equal(temper(game, amulet, 'hp'), null);
  assert.deepEqual([amulet.mods, itemName(amulet)], [{ str: 3, hp: 46 }, 'Heart +1']);
  assert.match(temper(game, amulet), /nothing/);
  assert.equal(temper(game, ring, 'death'), null);
  assert.equal(itemName(ring), 'Death ring 40%');
  assert.equal(temper(game, given, 'dex'), null);
  assert.equal(mods(given).dex, 5);
  assert.equal(BASES.hummingbirdamulet.mods.dex, 4);
  assert.ok(!listed.tempered);
});

test('bracers against stuns: two at every armourer from level 8, for different heroes, and they add up with a death ring, to the cap', () => {
  const { hero } = setup(), rng = rngFrom(3);
  for (const level of [8, 16, 24]) for (let n = 0; n < 50; n++) {
    const steady = stockFor('armoury', level, rng).filter((i) => mods(i).stun);
    assert.ok(steady.length >= 2 && steady[0].name !== steady[1].name);
    for (const i of steady) assert.ok(info(i).slot === 'wrist' && i.grade && Object.keys(i.mods).length >= 2, itemName(i));
  }
  assert.ok(!stockFor('armoury', 5, rng).some((i) => mods(i).stun));
  const lords = MONSTERS.autocrat.loot[0].choice;
  Object.assign(hero.gear, { wrist: lords[0], wrist2: lords[1] });
  refresh(hero);
  assert.deepEqual([hero.stunproof, hero.deathproof], [50, 0]);
  delete hero.gear.wrist2;
  hero.gear.ring = makeRing('deathring', 'plain', 0);
  refresh(hero);
  assert.ok(hero.deathproof > 0 && hero.deathproof < 25);
  assert.equal(hero.stunproof, 25 + hero.deathproof);
  hero.gear.ring = makeRing('deathring', 'legend', 2);
  refresh(hero);
  assert.equal(hero.stunproof, CAP);
});

test('the Autocrat’s bracers are often what he leaves, and never one for casters to a hero who isn’t', () => {
  const game = setup();
  let bracers = 0;
  for (let n = 0; n < 1000; n++) for (const i of itemsOf(spoils(game, MONSTERS.autocrat))) if (/Autocrat’s bracer/.test(i.name)) { bracers++; assert.ok(!mods(i).int); }
  assert.ok(bracers > 150, String(bracers));
});
