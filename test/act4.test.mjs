// Axe Glacier's creatures: at least 12% more health and damage, on Hard as well.

import assert from 'node:assert/strict';
import test from 'node:test';
import { hardKind } from '../game/rules/hard.js';
import { AXE, MONSTERS, TOUGHER, base } from '../game/rules/monsters.js';
import { BOSSES, SPAWNS, landAt, levelAt } from '../game/rules/places.js';

test('all who live in Axe Glacier are on the list, bosses and whoever they call too, and nobody else is', () => {
  const here = new Set(), elsewhere = new Set();
  const add = (land, kind) => { if (kind) (land === 'axe' ? here : elsewhere).add(kind); };
  for (const s of SPAWNS) for (const [kind] of s.kinds) add(landAt(s.box[0], s.box[1]), kind);
  for (const b of BOSSES) for (const kind of [b.kind, b.guards?.[0], MONSTERS[b.kind].calls?.kind]) add(landAt(...b.at), kind);
  assert.deepEqual([...AXE].sort(), [...here].sort());
  for (const kind of here) assert.ok(!elsewhere.has(kind), kind);
});

test('they have at least 12% more health and damage than they had', () => {
  const was = { cursedking: [13, 2.2], throneshade: [0.75, 0.6], icegoblin: [0.8, 0.85], asmodeus: [15, 2.3] };
  assert.ok(TOUGHER >= 1.12);
  for (const [id, [hp, dmg]] of Object.entries(was)) {
    const m = MONSTERS[id], health = base(m.level).hp;
    assert.ok(Math.round(health * m.hp) >= Math.round(health * hp) * 1.12, id);
    assert.ok(m.dmg >= dmg * 1.12, id);
  }
});

test('on Hard they keep all of it, past the limits on a boss’s blows', () => {
  const was = { sparky: [17 * 1.15, 1.85], cursedking: [13 * 1.15, 2.2 * 0.86], throneshade: [0.75 * 0.65, 0.6 * 0.75], iceorc: [1.05, 1] };
  for (const [id, [hp, dmg]] of Object.entries(was)) {
    const kind = hardKind(id, 30);
    assert.ok(kind.hp >= hp * 1.12 && kind.dmg >= dmg * 1.12, id);
  }
});

test('nobody far below level 22 lives in the last parts of Axe Glacier', () => {
  const late = ['axetop', 'axelairs', 'axeabyss'];
  const found = SPAWNS.filter((s) => late.includes(levelAt(s.box[0], s.box[1])));
  assert.ok(found.length >= 5);
  for (const s of found) for (const [kind] of s.kinds) assert.ok(MONSTERS[kind].level >= 22, kind);
});
