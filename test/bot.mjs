// Plays the whole game by itself, to check that it can be finished and how long
// each part takes. Needs the packed area. Run: node test/bot.mjs [class] [seed]

import { existsSync, readFileSync } from 'node:fs';
import { createWorld, distance, furnish } from '../game/rules/world.js';
import { climb, createGame, currentQuest, finishQuest, foes, attack, questReady, quaff, rise, takeQuest, update, use, walkTo, isVisible } from '../game/rules/sim.js';
import { canWear, createHero, equip, rollStats, skillLevel, weaponDamage, refresh, lessonPrice } from '../game/rules/hero.js';
import { alive, known, purse } from '../game/rules/combat.js';
import { CLASSES } from '../game/rules/classes.js';
import { info, price } from '../game/rules/items.js';
import { NPCS } from '../game/rules/places.js';
import { MONSTERS, countsAs } from '../game/rules/monsters.js';
import { buy, knight, learn, sell, stock } from '../game/rules/town.js';

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class OutOfTime extends Error {}

export const AREA = new URL('../game/area/area.json', import.meta.url);
export const hasArea = () => existsSync(AREA);

export function play(cls, seed, { hours = Number(process.env.H ?? 6), log = () => {}, spy } = {}) {
  const rng = rngFrom(seed);
  const area = furnish(JSON.parse(readFileSync(AREA)));
  const world = createWorld(area);
  const hero = createHero({ name: 'Bot', cls, stats: rollStats(cls, rng) });
  const game = createGame(world, hero, { random: rng });
  const stats = { deaths: 0, kills: {}, quests: [], levels: [] };
  const onKill = game.onKill;
  game.onKill = (k) => { stats.kills[k] = (stats.kills[k] ?? 0) + 1; onKill(k); };

  const minutes = () => (game.time / 60).toFixed(1);
  const tick = (n = 1, input = { dx: 0, dy: 0 }) => {
    if (game.time > hours * 3600) throw new OutOfTime();
    for (let i = 0; i < n; i++) {
      update(game, 1 / 20, input);
      spy?.(game);
      for (const e of game.events) {
        if (e.type === 'level') { stats.levels.push([e.level, minutes()]); }
        if (e.type === 'fell') { stats.deaths++; log(`${minutes()} fell to ${e.by} at level ${hero.level}`); }
      }
      game.events.length = 0;
      if (game.over) { rise(game); game.mark = null; return false; }
    }
    return true;
  };

  // Where the stairs that lead to a cell begin. One rope leads up only.
  const ends = new Map();
  for (const [k, to] of world.stairs) {
    const end = world.key(to.x, to.y);
    ends.set(end, [...(ends.get(end) ?? []), { x: k % world.width, y: Math.floor(k / world.width) }]);
  }

  // Steps over the whole world, stairs included, from a goal back to the hero.
  const flow = (goal, dodge, all) => {
    const steps = new Map([[world.key(goal.x, goal.y), 0]]);
    let edge = [goal];
    const start = world.key(game.me.to.x, game.me.to.y);
    const pass = (x, y) => { const t = world.at(x, y); return (!t.solid || t.secret) && !t.air; };
    for (let n = 1; edge.length && (all || !steps.has(start)); n++) {
      const next = [];
      const add = (x, y) => { const k = world.key(x, y); if (!steps.has(k)) { steps.set(k, n); next.push({ x, y }); } };
      for (const { x, y } of edge) {
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          if ((dx || dy) && pass(x + dx, y + dy) && (!dx || !dy || (world.open(x + dx, y) && world.open(x, y + dy)) || world.slips(x, y, dx, dy)) && !world.at(x + dx, y + dy).fire
              && !(dodge && world.at(x + dx, y + dy).water && !world.at(x, y).water && rng() < 0.7)) add(x + dx, y + dy);
        }
        for (const from of ends.get(world.key(x, y)) ?? []) add(from.x, from.y);
      }
      edge = next;
    }
    return steps;
  };

  const care = () => {
    const share = hero.hp / hero.maxHp;
    const cure = known(hero).find((a) => a.kind === 'heal' && !(hero.cooldowns[a.id] > 0));
    if (share < (cure?.ward ? 0.4 : 0.6) && cure && hero[purse(hero)] >= cure.cost) use(game, cure);
    else if (share < 0.6 && !(hero.cooldowns.balm > 0)) quaff(game, 'balm');
    else if (!hero.status.balm && (share < 0.3 || (hero.maxMp && hero.mp / hero.maxMp < 0.1))) quaff(game, 'elixir');
    if (hero.status.poison && share < 0.7) quaff(game, 'antidote');
    game.events.length = 0;
  };
  const dodge = () => {
    const { x, y } = game.me.to;
    const hot = (cx, cy) => game.zones.some((z) => z.cells.some((c) => c.x === cx && c.y === cy));
    if (!hot(x, y)) return null;
    let best = null;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if ((!dx && !dy) || !world.canStep(x, y, dx, dy) || world.at(x + dx, y + dy).air || game.occupied(x + dx, y + dy)) continue;
      let d = 1;
      while (d < 4 && hot(x + dx * d, y + dy * d)) d++;
      if (!best || d < best.d) best = { dx, dy, d };
    }
    return best;
  };
  const fight = () => {
    const near = foes(game).filter((m) => m.state === 'hunt' || distance(m.to, game.me.to) <= 6);
    if (!near.length) return false;
    const m = near.find((n) => n.state === 'hunt') ?? near[0];
    const give = game.time + 60;
    while (alive(m) && isVisible(game, m) && game.time < give) {
      care();
      for (const a of known(hero).slice().reverse()) {
        if (['heal', 'reveal', 'cleanse'].includes(a.kind) || ['light', 'feather'].includes(a.status) || hero.cooldowns[a.id] > 0) continue;
        if (a.kind === 'buff' && hero.status[a.status]) continue;
        if (a.id === 'hide' && distance(m.to, game.me.to) < 3) continue;
        if (a.kind === 'turn' && !MONSTERS[m.kind].undead) continue;
        if (a.look === 'fire' && MONSTERS[m.kind].fireproof) continue;
        if (a.cost > hero[purse(hero)] * 0.7) continue;
        game.target = m;
        use(game, a);
        break;
      }
      if (game.order?.type !== 'attack') attack(game, m);
      const away = dodge();
      if (!tick(4, away ?? undefined)) return 'died';
    }
    return true;
  };
  const rest = () => {
    while (hero.hp < hero.maxHp * 0.85 || (hero.maxMp && hero.mp < hero.maxMp * 0.5)) {
      if (foes(game).some((m) => m.state === 'hunt')) return;
      if (!tick(20)) return;
    }
  };
  const goTo = (goal, stop = () => false) => {
    if (process.env.V) log(`${minutes()} from ${game.me.to.x},${game.me.to.y} to ${goal.x},${goal.y} hp ${Math.round(hero.hp)}`);
    let steps = flow(goal, true), stuck = 0;
    while (distance(game.me.to, goal) > 0 && !stop()) {
      if (fight() === 'died') return false;
      if (!world.at(game.me.to.x, game.me.to.y).water) rest();
      const { x, y } = game.me.to;
      let n = steps.get(world.key(x, y));
      if (n === undefined || stuck > 6) { steps = flow(goal, true); n = steps.get(world.key(x, y)); stuck = 0; if (n === undefined) return false; }
      const link = world.stairs.get(world.key(x, y));
      if (link && steps.get(world.key(link.x, link.y)) === n - 1) { climb(game); if (!tick(11)) return false; continue; }
      let at = { x, y }, next = null, first = null;
      // Look a few cells ahead so walking is smooth.
      for (let i = 0; i < 6; i++) {
        let found = null;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const c = { x: at.x + dx, y: at.y + dy }, v = steps.get(world.key(c.x, c.y));
          const t = world.at(c.x, c.y);
          if (v === n - 1 && (!dx || !dy || (world.open(at.x + dx, at.y) && world.open(at.x, at.y + dy)) || world.slips(at.x, at.y, dx, dy)) && (!t.solid || t.secret)) found = c;
        }
        if (!found) break;
        next = found; at = found; first ??= found; n--;
        if (world.stairs.has(world.key(at.x, at.y)) || world.at(at.x, at.y).solid) break;
      }
      if (!next) { stuck = 99; tick(10); continue; }
      walkTo(game, next);
      // Routes shy away from water. Where the way leads through it, steer.
      const swim = game.path.length > 8;
      if (!tick(swim ? 5 : 10, swim ? { dx: first.x - x, dy: first.y - y } : undefined)) return false;
      if (game.me.to.x === x && game.me.to.y === y) stuck++; else stuck = 0;
    }
    return true;
  };

  const worth = (item) => {
    const b = info(item), c = CLASSES[hero.cls];
    if (!canWear(hero, item)) return -1;
    let v = (b.ac ?? 0) * 3 + (item.plus ?? 0) * 3;
    for (const [k, n] of Object.entries({ ...b.mods, ...item.mods })) v += n * (k === 'hp' || k === 'mp' ? 0.4 : k === 'magic' && c.magicStat ? 4 : k === c.main || k === 'con' ? 2.5 : 1);
    if (b.slot === 'weapon') {
      if (cls === 'martial') return -1;
      const trial = { ...hero, gear: { ...hero.gear, weapon: item } };
      refresh(trial);
      const d = weaponDamage(trial);
      v += ((d.min + d.max) / 2 / trial.weapon.interval) * (0.55 + 0.045 * skillLevel(hero, b.skill)) * 2;
      if (b.twoHanded && c.shield) v -= (info(hero.gear.shield ?? { base: 'woodshield' }).ac ?? 0) * 3;
      if (b.skill === 'bow') v -= 10;
    }
    if (b.fist && cls === 'martial') v += b.fist * 3;
    if (b.weight === 'light' && b.icon === 'robe' && !c.magicStat) v -= 3;
    return v;
  };
  const dress = () => {
    for (const item of [...hero.bag]) {
      const b = info(item);
      if (!b.slot) continue;
      if (b.slot === 'shield' && hero.gear.weapon && info(hero.gear.weapon).twoHanded) continue;
      const now = hero.gear[b.slot];
      if (worth(item) > (now ? worth(now) : 0)) equip(hero, item);
    }
  };
  const teachers = () => (cls === 'martial' ? [skillLevel(hero, 'hand') < 7 ? 'neela' : 'phong'] : ['olaf', { wizard: 'oskar', thaum: 'sven', thief: 'lars' }[cls]].filter(Boolean));
  const errands = () => {
    for (const id of ['sheriff', 'armourer', 'tanner', 'pawnshop', 'bowyer', 'alchemist', ...teachers()]) {
      const npc = NPCS.find((n) => n.id === id);
      if (id !== 'sheriff' && hero.gold < 60 && !['armourer', 'alchemist'].includes(id)) continue;
      while (!goTo({ x: npc.front[0], y: npc.front[1] })) if (game.time > hours * 3600) return;
      if (id === 'sheriff') {
        const q = currentQuest(game);
        if (questReady(game)) { finishQuest(game); stats.quests.push([q.title, minutes(), hero.level]); log(`${minutes()} ${q.title} done, level ${hero.level}, ${hero.gold} gold`); }
        if (currentQuest(game) && !game.quest.taken) takeQuest(game);
      }
      dress();
      if (npc.role === 'shop') {
        for (const item of [...hero.bag]) if (info(item).slot && item.base !== 'blacksword') sell(game, item);
        if (npc.stock === 'potions') {
          const have = (b) => hero.bag.find((i) => i.base === b)?.qty ?? 0;
          for (const [b, n] of [['antidote', 2], ['recall', hero.gold > 600 ? 1 : 0]]) {
            const good = stock(game, npc).find((i) => i.base === b);
            while (have(b) < n && !buy(game, npc, good));
          }
        } else {
          for (let i = 0; i < 6; i++) {
            const best = stock(game, npc).filter((it) => price(it) <= hero.gold * 0.7)
              .map((it) => ({ it, gain: worth(it) - (hero.gear[info(it).slot] ? worth(hero.gear[info(it).slot]) : 0) })).sort((a, b) => b.gain - a.gain)[0];
            if (!best || best.gain < 1.5) break;
            buy(game, npc, best.it);
            dress();
          }
        }
      }
      if (npc.role === 'train') {
        for (const skill of npc.skills) if (skill === 'magic' || skill === hero.weapon.skill) while (lessonPrice(hero, skill) < hero.gold * 0.5 && !learn(game, npc, skill));
      }
    }
  };

  // Hunts whatever is worth it until strong enough for the bounty at hand.
  const hunt = () => {
    const prey = game.monsters.filter((m) => alive(m) && !MONSTERS[m.kind].boss && MONSTERS[m.kind].swims !== 'only'
      && MONSTERS[m.kind].level <= hero.level + 1 && MONSTERS[m.kind].level >= hero.level - 2);
    // Someone who plays would not cross the island for each one: pick among the nearest.
    const walk = flow(game.me.to, false, true);
    const far = (n) => walk.get(world.key(n.to.x, n.to.y)) ?? 999;
    prey.sort((a, b) => far(a) - far(b)).splice(8);
    const m = prey[Math.floor(rng() * prey.length)] ?? game.monsters.find((n) => MONSTERS[n.kind].level <= hero.level && MONSTERS[n.kind].swims !== 'only');
    goTo({ ...m.to }, () => !alive(m) || isVisible(game, m));
    for (let i = 0; i < 5 && fight() === true; i++);
  };

  let trips = 0;
  try {
  errands();
  while (!game.won && game.time < hours * 3600) {
    const q = currentQuest(game);
    const ready = MONSTERS[q.kind].level + (MONSTERS[q.kind].boss ? 1 : -1);
    // Past Smokey, a fighter goes on to Hermann and comes back a knight.
    if (hero.cls === 'fighter' && hero.level >= 8 && game.quest.index >= 7) {
      const [x, y] = NPCS.find((n) => n.id === 'hermann').front;
      if (goTo({ x, y })) { knight(game); log(`${minutes()} knighted at level ${hero.level}`); }
      continue;
    }
    if (questReady(game) || ++trips % 9 === 0) { errands(); continue; }
    if (hero.level < ready) { hunt(); continue; }
    const m = game.monsters.filter((n) => alive(n) && countsAs(n.kind, q.kind)).sort((a, b) => distance(a.to, game.me.to) - distance(b.to, game.me.to))[0];
    if (!m) { hunt(); continue; }
    if (hero.hp > hero.maxHp * 0.8) goTo({ ...m.to }, () => !alive(m) || isVisible(game, m));
    if (alive(m)) fight();
    if (stats.deaths > 80) break;
  }
  } catch (e) { if (!(e instanceof OutOfTime)) throw e; log(e.stack); }
  return { cls, seed, won: game.won, minutes: Number(minutes()), level: hero.level, gold: hero.gold, ...stats, hero, game };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [cls = 'fighter', seed = 1] = process.argv.slice(2);
  const r = play(cls, Number(seed), { log: console.log });
  console.log(cls, 'won', r.won, 'after', r.minutes, 'minutes, level', r.level, 'deaths', r.deaths);
  console.log('levels', r.levels.map(([l, t]) => `${l}@${t}`).join(' '));
  console.log(JSON.stringify(r.hero.gear), JSON.stringify(r.hero.skills), 'hp', r.hero.maxHp, 'ac', r.hero.ac, 'gold', r.gold);
}
