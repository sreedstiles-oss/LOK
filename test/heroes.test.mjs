// Several heroes, each with a save of their own, in the browser and the account.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHeroes } from '../game/heroes.js';
import { createHero } from '../game/rules/hero.js';
import { current } from '../game/save.js';

const stats = { str: 16, dex: 12, con: 11, int: 9, wis: 10 };
const saveOf = (name, at, more = {}) => ({
  version: 2, at, pos: { x: 32, y: 18 },
  hero: { ...createHero({ name, cls: 'fighter', stats }), ...more },
});

// Like localStorage: what is stored shows up as its own keys.
function storage(items = {}) {
  const store = Object.create({
    getItem(k) { return Object.hasOwn(this, k) ? this[k] : null; },
    setItem(k, v) { this[k] = String(v); },
  });
  return Object.assign(store, items);
}
function account(docs = {}, { sure = true } = {}) {
  return {
    docs,
    async read() { return { sure, docs: Object.entries(docs).map(([id, data]) => ({ id: id.slice(5), data })) }; },
    async write(id, data) { docs[`hero-${id}`] = data; },
  };
}
const names = (heroes) => heroes.list().map((e) => e.save.hero.name);
const settle = () => new Promise((done) => { setTimeout(done, 5); });

test('the one old save becomes the first hero, and a new hero leaves it alone', () => {
  const old = JSON.stringify(saveOf('Knight', 100));
  const store = storage({ 'kesmai-save': old });
  const heroes = createHeroes(store);
  assert.deepEqual(names(heroes), ['Knight']);
  heroes.keep(saveOf('Thief', 200, { id: 't' }));
  assert.deepEqual(names(heroes), ['Thief', 'Knight']);
  assert.equal(store.getItem('kesmai-save'), old);
  assert.deepEqual(names(createHeroes(store)), ['Thief', 'Knight']);
});

test('an old hero has the same id after more levels, and another has another', () => {
  const a = saveOf('Adventurer', 1);
  const later = structuredClone(a);
  later.hero.level = 9;
  later.hero.stats.str += 3;
  later.hero.cls = 'knight';
  assert.equal(current(a).hero.id, current(later).hero.id);
  const b = structuredClone(a);
  b.hero.stats.con++;
  assert.notEqual(current(a).hero.id, current(b).hero.id);
});

test('the later copy counts, on either side', async () => {
  const ahead = account({ hero: { at: 300, save: JSON.stringify(saveOf('Knight', 300, { level: 20 })) } });
  const heroes = createHeroes(storage({ 'kesmai-save': JSON.stringify(saveOf('Knight', 100, { level: 8 })) }));
  await heroes.connect(ahead);
  assert.deepEqual(heroes.list().map((e) => e.save.hero.level), [20]);

  const behind = account({ hero: { at: 50, save: JSON.stringify(saveOf('Knight', 50, { level: 5 })) } });
  const again = createHeroes(storage({ 'kesmai-save': JSON.stringify(saveOf('Knight', 100, { level: 8 })) }));
  await again.connect(behind);
  await settle();
  assert.deepEqual(again.list().map((e) => e.save.hero.level), [8]);
  const { id } = again.list()[0];
  assert.equal(JSON.parse(behind.docs[`hero-${id}`].save).hero.level, 8);
  assert.equal(JSON.parse(behind.docs.hero.save).hero.level, 5, 'the old copy is left as it was');
});

test('heroes from the browser and the account come together', async () => {
  const there = account({ 'hero-a': { at: 5, save: JSON.stringify(saveOf('A', 5, { id: 'a' })) } });
  const store = storage({ 'kesmai-hero-b': JSON.stringify(saveOf('B', 9, { id: 'b' })) });
  const heroes = createHeroes(store);
  await heroes.connect(there);
  await settle();
  assert.deepEqual(names(heroes), ['B', 'A']);
  assert.ok(there.docs['hero-b']);
  assert.deepEqual(names(createHeroes(store)), ['B', 'A']);
});

test('nothing is sent on the word of an answer that may be out of date', async () => {
  const there = account({}, { sure: false });
  const heroes = createHeroes(storage({ 'kesmai-hero-b': JSON.stringify(saveOf('B', 9, { id: 'b' })) }));
  await heroes.connect(there);
  await settle();
  assert.deepEqual(there.docs, {});
});

test('two heroes saved at once both reach the account, each at their latest', async () => {
  const there = account();
  const heroes = createHeroes(storage());
  await heroes.connect(there);
  heroes.keep(saveOf('A', 1, { id: 'a' }), true);
  heroes.keep(saveOf('A', 2, { id: 'a' }), true);
  heroes.keep(saveOf('B', 3, { id: 'b' }), true);
  heroes.keep(saveOf('A', 4, { id: 'a' }), true);
  await settle();
  assert.deepEqual([there.docs['hero-a'].at, there.docs['hero-b'].at], [4, 3]);
});

test('a deleted hero stays away, here and on another device', async () => {
  const save = JSON.stringify(saveOf('Knight', 100));
  const there = account({ hero: { at: 100, save } });
  const store = storage({ 'kesmai-save': save });
  const heroes = createHeroes(store);
  await heroes.connect(there);
  heroes.keep(saveOf('Thief', 200, { id: 't' }), true);
  heroes.remove(heroes.list().find((e) => e.save.hero.name === 'Knight').id);
  await settle();
  assert.deepEqual(names(heroes), ['Thief']);
  assert.deepEqual(names(createHeroes(store)), ['Thief']);
  const other = createHeroes(storage({ 'kesmai-save': save }));
  await other.connect(there);
  assert.deepEqual(names(other), ['Thief']);
});

test('no storage and broken saves are no trouble', () => {
  const heroes = createHeroes(null);
  heroes.keep(saveOf('A', 1, { id: 'a' }));
  assert.deepEqual(names(heroes), ['A']);
  const mixed = createHeroes(storage({ 'kesmai-hero-x': '{', 'kesmai-hero-y': JSON.stringify({ version: 99 }), 'kesmai-hero-a': JSON.stringify(saveOf('A', 1, { id: 'a' })), 'kesmai-settings': '{}' }));
  assert.deepEqual(names(mixed), ['A']);
});
