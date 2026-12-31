// Plays the whole game by itself, to check that it can be finished and how long
// each part takes. Needs the packed area. Run: node test/bot.mjs [class] [seed] [lands]
// Lands come after Kesmai, in the order given, such as leng,oakvael. With `only`
// in front, as in only,leng, a hero who has just killed Daisy is made up for it.

import { existsSync, readFileSync } from 'node:fs';
import { DIRS, createWorld, distance, furnish } from '../game/rules/world.js';
import { climb, createGame, leapOf, currentQuest, finishQuests, free, isPaid, readyQuests, takePrize, travel, foes, attack, quaff, rise, takeQuests, update, use, useItem, walkTo, isVisible } from '../game/rules/sim.js';
import { canWear, createHero, equip, placeFor, gainXp, xpFor, addToBag, rollStats, skillLevel, weaponDamage, refresh, lessonPrice } from '../game/rules/hero.js';
import { fallenOf } from '../game/rules/hunter.js';
import { alive, inNova, known, near, purse } from '../game/rules/combat.js';
import { balks, countOf } from '../game/rules/allies.js';
import { CLASSES } from '../game/rules/classes.js';
import { raises, temper } from '../game/rules/loot.js';
import { info, make, makeRing, price } from '../game/rules/items.js';
import { BOUNTIES, NPCS, PORTALS, homeOf, landAt } from '../game/rules/places.js';
import { MONSTERS, countsAs } from '../game/rules/monsters.js';
import { JEWELERS, gamble, buy, knight, learn, sell, stock, trade } from '../game/rules/town.js';

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How a thief lives: hides when it goes badly, keeps away from everyone while the
// wounds close, and strikes from the shadows before they give up looking.
// While hiding has to wait, a decoy buys time to get away instead.
// Returns which way to go, or null when it is time to fight.
export function lurker(game) {
  const { hero, me, world } = game;
  let since = 0;
  return () => {
    const hide = known(hero).find((a) => a.status === 'hidden');
    const hunters = game.monsters.filter((m) => alive(m) && m.state === 'hunt' && distance(m.to, me.to) <= 9);
    if (!hide || !hunters.length || hunters.some((m) => MONSTERS[m.kind].sniffs)) return null;
    const decoy = known(hero).find((a) => a.kind === 'decoy');
    if (decoy && hero.hp < hero.maxHp * 0.55 && !hero.status.hidden && hero.cooldowns.hide > 0 && !(hero.cooldowns.decoy > 0) && hero.mp >= decoy.cost && !(me.stun > 0)) use(game, decoy);
    if (!hero.status.hidden && !(game.decoy && hero.cooldowns.hide > 0)) {
      if (hero.hp > hero.maxHp * 0.55 || hero.cooldowns.hide > 0 || hero.mp < hide.cost || me.stun > 0) return null;
      use(game, hide);
      since = game.time;
    }
    if (hero.hp > hero.maxHp * 0.92 || (hero.status.hidden && game.time - since > 5)) return null;
    game.order = null;
    const room = (x, y) => Math.min(...hunters.map((m) => Math.hypot(m.to.x - x, m.to.y - y)));
    let best = { dx: 0, dy: 0, far: room(me.to.x, me.to.y) };
    for (const [dx, dy] of DIRS) {
      const x = me.to.x + dx, y = me.to.y + dy, t = world.at(x, y);
      if (!world.canStep(me.to.x, me.to.y, dx, dy) || t.water || t.air || t.fire || t.lava || t.door || game.occupied(x, y)
          || game.zones.some((z) => z.cells.some((c) => c.x === x && c.y === y))) continue;
      if (room(x, y) > best.far) best = { dx, dy, far: room(x, y) };
    }
    return { dx: best.dx, dy: best.dy, run: true };
  };
}

// How a summoner plays: calls whoever is missing while there is health to spare,
// unites them when a good spell is ready, and calls them in when it gets close.
export function herd(game) {
  const { hero, me } = game, can = (id) => known(hero).find((a) => a.id === id && !(hero.cooldowns[id] > 0) && hero.mp >= a.cost && !balks(game, a, game.target));
  if (hero.cls === 'hunter' && !(me.stun > 0)) {
    // Mends everyone in time, and sends back what is in the air.
    if (can('regenerate') && (hero.hp < hero.maxHp * 0.6 || game.allies.some((a) => a.hp < a.maxHp * 0.35))) use(game, can('regenerate'));
    if (game.allies.some((a) => a.hp < a.maxHp * 0.4) && !(hero.cooldowns.balm > 0)) quaff(game, 'balm');
    if (can('reflexes') && game.shots.some((s) => s.target === me || (s.way && !s.ours && Math.hypot(s.at.x - me.to.x, s.at.y - me.to.y) < 3))) use(game, can('reflexes'));
    return;
  }
  if (hero.cls !== 'summoner' || me.stun > 0) return;
  const hunters = game.monsters.filter((m) => alive(m) && m.state === 'hunt' && distance(m.to, me.to) <= 9), share = hero.hp / hero.maxHp;
  const beside = hunters.filter((m) => distance(m.to, me.to) <= 2);
  const spirits = ['cairn', 'bramble', 'wisp', 'bell'], open = spirits.filter((id) => known(hero).some((a) => a.id === id)), kinds = spirits.filter((id) => countOf(game, id));
  if (hunters.length && can('unite') && (kinds.length >= Math.min(3, open.length) || share < 0.45)) use(game, can('unite'));
  if (beside.length && can('rally')) use(game, can('rally'));
  if (can('trade') && share < 0.5 && beside.some((m) => !m.prey)) use(game, can('trade'));
  if (share > (hunters.length ? 0.4 : 0.8)) for (const id of open.sort((a, b) => countOf(game, a) - countOf(game, b))) if (can(id)) { use(game, can(id)); return; }
}
export const idle = (game, a) => ['call', 'unite', 'rally', 'trade', 'whistle', 'callback', 'regen'].includes(a.kind) || a.status === 'reflex' || (a.kind === 'circle' && !near(game, game.me.to, 4).length); // `herd` sees to these

// Presses the foe again when a jumpkick is ready and they are not close by.
export function leaps(game, m) {
  const jump = leapOf(game.hero);
  if (jump && !(game.hero.cooldowns[jump.id] > 0) && distance(m.to, game.me.to) > 1 && !game.order?.then && !game.order?.leap) attack(game, m);
}

class OutOfTime extends Error {}

export const AREA = new URL('../game/area/area.json', import.meta.url);
export const hasArea = () => existsSync(AREA);

// When it pays to brace: a blow is about to land here, or things look bad up close.
export const worthBracing = ({ hero, me, zones, monsters }) => zones.some((z) => z.left > 0 && z.left < 0.8 && z.cells.some((c) => c.x === me.to.x && c.y === me.to.y))
  || (hero.hp < hero.maxHp * 0.5 && monsters.some((m) => alive(m) && m.state === 'hunt' && distance(m.to, me.to) <= 1));

export function play(cls, seed, { hours = Number(process.env.H ?? 6), log = () => {}, spy, lands = [], made } = {}) {
  const rng = rngFrom(seed);
  const area = furnish(JSON.parse(readFileSync(AREA)));
  const world = createWorld(area);
  const hero = createHero({ name: 'Bot', cls, stats: rollStats(cls, rng) });
  const game = createGame(world, hero, { random: rng });
  const stats = { deaths: 0, kills: {}, quests: [], levels: [] };
  const onKill = game.onKill;
  game.onKill = (k, m) => { stats.kills[k] = (stats.kills[k] ?? 0) + 1; onKill(k, m); };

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

  // The rings in the towns lead to each other.
  const rings = PORTALS.filter((p) => p.id === 'town' || p.town).map((p) => ({ x: p.at[0], y: p.at[1] }));
  for (const r of rings) ends.set(world.key(r.x, r.y), [...(ends.get(world.key(r.x, r.y)) ?? []), ...rings.filter((o) => o !== r)]);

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
    herd(game);
    const share = hero.hp / hero.maxHp;
    const fresh = known(hero).find((a) => a.kind === 'refresh' && !(hero.cooldowns[a.id] > 0));
    if (fresh && (share < 0.7 || hero.mp < hero.maxMp * 0.4)) use(game, fresh);
    const cure = known(hero).find((a) => a.kind === 'heal' && !(hero.cooldowns[a.id] > 0));
    if (share < (cure?.share ? 0.4 : 0.6) && cure && hero[purse(hero)] >= cure.cost) use(game, cure);
    else if (share < 0.6 && !(hero.cooldowns.balm > 0)) quaff(game, 'balm');
    else if (!hero.status.balm && (share < 0.3 || (hero.maxMp && hero.mp / hero.maxMp < 0.1))) quaff(game, 'elixir');
    if (hero.status.poison && share < 0.7) quaff(game, 'antidote');
    game.events.length = 0;
  };
  const dodge = () => {
    const { x, y } = game.me.to;
    // Marked ground, and where a loose fireball will be in the next half second.
    const flies = (s, cx, cy) => s.way && [0, 0.15, 0.3, 0.45].some((t) => Math.hypot(s.at.x + s.way.x * s.speed * t - cx, s.at.y + s.way.y * s.speed * t - cy) < 0.6);
    const hot = (cx, cy) => world.at(cx, cy).lava || game.zones.some((z) => z.cells.some((c) => c.x === cx && c.y === cy)) || game.shots.some((s) => flies(s, cx, cy));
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
  const lurk = lurker(game);
  const fight = () => {
    const near = foes(game).filter((m) => m.state === 'hunt' || distance(m.to, game.me.to) <= 6);
    if (!near.length) return false;
    let m = near.find((n) => n.state === 'hunt') ?? near[0];
    const give = game.time + 60;
    while (alive(m) && isVisible(game, m) && game.time < give) {
      care();
      const out = lurk();
      if (out) { if (!tick(2, dodge() ?? out)) return 'died'; continue; }
      // A king's spectres go first: they keep him from harm.
      const shade = m.guarded && near.concat(foes(game)).filter((n) => n.master === m && alive(n) && isVisible(game, n)).sort((a, b) => distance(a.to, game.me.to) - distance(b.to, game.me.to))[0];
      if (shade) { m = shade; game.order = null; }
      leaps(game, m);
      for (const a of known(hero).slice().reverse()) {
        if (a.kind === 'leap' || (a.kind === 'spin' && distance(m.to, game.me.to) > 1)) continue;
        if (idle(game, a, m) || ['heal', 'refresh', 'decoy', 'cleanse'].includes(a.kind) || a.status === 'light' || hero.cooldowns[a.id] > 0) continue;
        if (a.kind === 'buff' && hero.status[a.status]) continue;
        if (a.status === 'brace' && !worthBracing(game)) continue;
        if (a.kind === 'nova' && !inNova(game, a).length) continue;
        if (a.id === 'hide' && distance(m.to, game.me.to) < 3) continue;
        if (a.id === 'riposte' && distance(m.to, game.me.to) > 2) continue;
        if (a.kind === 'turn' && !MONSTERS[m.kind].undead) continue;
        if (a.look === 'fire' && MONSTERS[m.kind].fireproof) continue;
        if (a.cost > hero[purse(hero)] * 0.7) continue;
        game.target = m;
        use(game, a);
        break;
      }
      if (game.allies.length) { if (!game.order && distance(m.to, game.me.to) > 6) attack(game, m); else if (!game.order?.then) game.order = null; }
      else if (game.order?.type !== 'attack') attack(game, m);
      const away = dodge();
      if (!tick(4, away ?? undefined)) return 'died';
    }
    return true;
  };
  const rest = () => {
    // Whoever fell is called back once it is quiet.
    if (fallenOf(game).length && !foes(game).some((m) => m.state === 'hunt')) {
      Object.assign(game, { path: [], order: null });
      use(game, known(hero).find((a) => a.id === 'callback'));
      while (game.casting) if (!tick()) return;
    }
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
      const ring = rings.some((r) => r.x === x && r.y === y) && rings.find((r) => steps.get(world.key(r.x, r.y)) === n - 1);
      if (ring) { travel(game, ring); if (!tick(2)) return false; continue; }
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
        if (world.stairs.has(world.key(at.x, at.y)) || rings.some((r) => r.x === at.x && r.y === at.y) || world.at(at.x, at.y).solid) break;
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
    for (const [k, n] of Object.entries({ ...b.mods, ...item.mods })) v += n * (k === 'hp' || k === 'mp' ? 0.4 : k === 'death' ? 0.1 : k === 'magic' && c.magicStat ? 4 : k === c.main || k === 'con' ? 2.5 : 1);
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
      const now = hero.gear[placeFor(hero, item)];
      if (worth(item) > (now ? worth(now) : 0)) equip(hero, item);
    }
  };
  // Tempering potions go to the weapon first, then to whatever is worn.
  const pour = () => {
    while (hero.bag.some((i) => i.base === 'temper')) {
      const [item] = [hero.gear.weapon, hero.gear.hands, hero.gear.ring, hero.gear.body, ...Object.values(hero.gear)].filter((i) => i && raises(i).length);
      if (!item || temper(game, item, raises(item)[0][0])) return;
      stats.tempered = (stats.tempered ?? 0) + 1;
    }
  };
  const teachers = () => (cls === 'martial' ? [skillLevel(hero, 'hand') < 7 ? 'neela' : 'phong'] : ['olaf', { wizard: 'oskar', summoner: 'wenna', thaum: 'sven', thief: 'lars' }[cls]].filter(Boolean));
  // The same round in another land, whose people go by other names.
  let land = 'kesmai';
  const round = () => {
    const there = NPCS.filter((n) => landAt(...n.at) === land);
    const teaches = (n) => n.role === 'train' && (!n.only || n.only.includes(cls)) && n.skills.some((s) => (s === 'magic' ? !!CLASSES[hero.cls].magicStat : s === hero.weapon.skill)) && skillLevel(hero, n.skills[0]) >= (n.from ?? 0);
    return [BOUNTIES[land].giver, ...there.filter((n) => n.role === 'shop' || n.role === 'jeweler').map((n) => n.id), ...there.filter(teaches).map((n) => n.id).slice(0, 2)];
  };
  const errands = () => {
    pour();
    for (const id of land !== 'kesmai' ? round() : ['sheriff', 'armourer', 'tanner', 'pawnshop', 'bowyer', 'alchemist', 'jeweler', ...teachers()]) {
      const npc = NPCS.find((n) => n.id === id);
      if (id !== BOUNTIES[land].giver && hero.gold < 60 && !['armourer', 'alchemist'].includes(id)) continue;
      while (!goTo({ x: npc.front[0], y: npc.front[1] })) if (game.time > hours * 3600) return;
      if (id === BOUNTIES[land].giver) {
        if (!game.quest.taken) takeQuests(game);
        for (const q of finishQuests(game)) { stats.quests.push([q.title, minutes(), hero.level]); log(`${minutes()} ${q.title} done, level ${hero.level}, ${hero.gold} gold, ${stats.deaths} deaths`); }
        if (takePrize(game)) { useItem(game, hero.bag.find((i) => i.base === 'thankspotion')); log(`${minutes()} the whole list of ${land} done`); }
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
              .map((it) => ({ it, gain: worth(it) - (hero.gear[placeFor(hero, it)] ? worth(hero.gear[placeFor(hero, it)]) : 0) })).sort((a, b) => b.gain - a.gain)[0];
            if (!best || best.gain < 1.5) break;
            buy(game, npc, best.it);
            dress();
          }
        }
      }
      if (npc.role === 'jeweler') for (let i = 0; i < 8 && hero.gold > 1.5 * JEWELERS[land].price; i++) {
        const { ring } = gamble(game, land);
        if (!ring) break;
        dress();
        if (hero.bag.includes(ring)) sell(game, ring);
      }
      if (npc.role === 'train') {
        for (const skill of npc.skills) if (skill === 'magic' || skill === hero.weapon.skill) while (lessonPrice(hero, skill) < hero.gold * 0.5 && !learn(game, npc, skill));
      }
    }
  };

  // Hunts whatever is worth it until strong enough for the bounty at hand.
  const hunt = () => {
    const prey = game.monsters.filter((m) => alive(m) && landAt(m.home.x, m.home.y) === land && !MONSTERS[m.kind].boss && MONSTERS[m.kind].swims !== 'only'
      && MONSTERS[m.kind].level <= hero.level + 1 && MONSTERS[m.kind].level >= hero.level - 2);
    // Someone who plays would not cross the island for each one: pick among the nearest.
    const walk = flow(game.me.to, false, true);
    const far = (n) => walk.get(world.key(n.to.x, n.to.y)) ?? 999;
    prey.sort((a, b) => far(a) - far(b)).splice(8);
    const m = prey[Math.floor(rng() * prey.length)] ?? game.monsters.find((n) => landAt(n.home.x, n.home.y) === land && MONSTERS[n.kind].level <= hero.level + 2 && MONSTERS[n.kind].swims !== 'only');
    goTo({ ...m.to }, () => !alive(m) || (isVisible(game, m) && distance(m.to, game.me.to) <= 6));
    for (let i = 0; i < 5 && fight() === true; i++);
  };

  // What a boss of the other lands takes is bought before the fight, if it can be.
  const arm = (needs) => {
    if (!needs || hero.weapon[needs] || ['wizard', 'summoner'].includes(hero.cls)) return;
    const fits = (i) => info(i).slot === 'weapon' && (info(i)[needs] || (needs === 'glow' && i.plus >= 3)) && hero.skills[info(i).skill];
    let item = hero.bag.filter(fits)[0];
    for (const npc of item ? [] : NPCS.filter((n) => landAt(...n.at) === land && n.role === 'shop')) {
      const good = stock(game, npc).filter((i) => fits(i) && price(i) <= hero.gold).sort((a, b) => worth(b) - worth(a))[0];
      if (!good || !goTo({ x: npc.front[0], y: npc.front[1] }) || buy(game, npc, good)) continue;
      item = hero.bag.at(-1);
      break;
    }
    if (item) { equip(hero, item); log(`${minutes()} takes up ${info(item).name}`); }
  };

  let trips = 0;
  const goOn = () => {
    errands();
    while (game.time < hours * 3600) {
      if (BOUNTIES[land].list.every((q) => isPaid(game, land, q))) return;
      if (landAt(game.me.to.x, game.me.to.y) !== land) { const [x, y] = homeOf(land); goTo({ x, y }); continue; }
      const q = currentQuest(game);
      if (!q || readyQuests(game).length || ++trips % 9 === 0) { errands(); continue; }
      const prisoner = NPCS.find((n) => n.id === q.kind);
      if (prisoner) {
        // Some cells need a key, and whoever has it wants money.
        const seller = prisoner.key && !hero.bag.some((i) => i.base === prisoner.key) && NPCS.find((n) => n.trade?.gives?.base === prisoner.key);
        if (seller && hero.gold < seller.trade.gold) { hunt(); continue; }
        const who = seller || prisoner;
        if (goTo({ x: who.front[0], y: who.front[1] })) { if (seller) trade(game, seller); else free(game, prisoner); }
        continue;
      }
      const kind = MONSTERS[q.kind];
      if (hero.level < kind.level - 1) { hunt(); continue; }
      arm(kind.needs);
      const m = game.monsters.filter((n) => alive(n) && countsAs(n.kind, q.kind) && landAt(n.home.x, n.home.y) === land).sort((a, b) => distance(a.to, game.me.to) - distance(b.to, game.me.to))[0];
      if (!m) { hunt(); continue; }
      if (hero.hp > hero.maxHp * 0.8) goTo({ ...m.to }, () => !alive(m) || (isVisible(game, m) && distance(m.to, game.me.to) <= 6));
      if (alive(m)) fight();
      rest();
      if (stats.deaths > 150) break;
    }
  };
  if (made) {
    // About what the bot has when it kills Daisy. `made` can be a higher level, and from
    // 22 on the gear is what Axe Glacier leaves a hero with. MADE sets it from outside.
    while (hero.level < Math.max(12, Number(made))) gainXp(hero, xpFor(hero.level));
    const late = hero.level >= 22;
    const skill = { wizard: 'staff', summoner: 'staff', thaum: 'mace', thief: 'dagger', martial: 'hand', hunter: 'bow', fighter: 'sword' }[cls];
    for (const s of [skill, 'magic']) if (hero.skills[s]) hero.skills[s].level = hero.level + 1;
    const kit = late
      ? [{ sword: 'dragonblade', mace: 'dragonmace', dagger: 'dragondagger', staff: 'dragonstaff' }[skill], { wizard: 'dragonrobe', summoner: 'dragonrobe', thaum: 'dragonrobe', fighter: 'dragonplate' }[cls] ?? 'wyrmhide', 'dragonhelm', 'dragongloves', 'dragonboots', 'dragonleggings', 'dragonbracer', 'dragonbracer', ['wizard', 'summoner', 'martial'].includes(cls) ? null : 'dragonshield']
      : [{ sword: 'broadsword', mace: 'flail', dagger: 'misericorde', staff: 'ebonystaff' }[skill], { wizard: 'archrobe', summoner: 'archrobe', thaum: 'archrobe', fighter: 'plate' }[cls] ?? 'lizard', 'winghelm', 'steelgloves', 'crocboots', ['wizard', 'summoner', 'martial'].includes(cls) ? null : 'steelshield'];
    // From 32 on it is the gear of Rift Glacier.
    for (const base of kit.filter(Boolean).map((b) => (hero.level < 32 ? b : b === 'wyrmhide' ? 'cloudscale' : b.replace('dragon', 'cloud')))) {
      addToBag(hero, { ...make(base), plus: late ? 3 : 2 });
      equip(hero, hero.bag.at(-1));
    }
    hero.gold = late ? 30000 : 6000;
    // Rings, and what the drakes of Axe Glacier leave behind.
    if (late) { for (const base of [['wizard', 'summoner'].includes(hero.cls) ? 'intring' : 'wisring', 'strring', 'dexring', 'deathring']) { addToBag(hero, makeRing(base, 'rare', 4)); equip(hero, hero.bag.at(-1)); } hero.drakes = 5; }
    if (cls === 'fighter') knight(game);
    refresh(hero);
    hero.hp = hero.maxHp;
    game.won = true;
    for (const q of BOUNTIES.kesmai.list) if (q.count === 1) game.slain.add(q.kind);
  }
  try {
  if (!made) errands();
  while (!game.won && game.time < hours * 3600) {
    const q = currentQuest(game);
    if (!q || readyQuests(game).length) { errands(); continue; }
    const ready = MONSTERS[q.kind].level + (MONSTERS[q.kind].boss ? 1 : -1);
    // Past Smokey, a fighter goes on to Hermann and comes back a knight.
    if (hero.cls === 'fighter' && hero.level >= 8 && game.quest.paid.length >= 7) {
      const [x, y] = NPCS.find((n) => n.id === 'hermann').front;
      if (goTo({ x, y })) { knight(game); log(`${minutes()} knighted at level ${hero.level}`); }
      continue;
    }
    if (++trips % 9 === 0) { errands(); continue; }
    if (hero.level < ready) { hunt(); continue; }
    const m = game.monsters.filter((n) => alive(n) && countsAs(n.kind, q.kind)).sort((a, b) => distance(a.to, game.me.to) - distance(b.to, game.me.to))[0];
    if (!m) { hunt(); continue; }
    if (hero.hp > hero.maxHp * 0.8) goTo({ ...m.to }, () => !alive(m) || (isVisible(game, m) && distance(m.to, game.me.to) <= 6));
    if (alive(m)) fight();
    if (stats.deaths > 80) break;
  }
  for (land of game.won ? lands : []) {
    travel(game, { x: homeOf(land)[0], y: homeOf(land)[1] });
    log(`${minutes()} to ${land}`);
    goOn();
  }
  } catch (e) { if (!(e instanceof OutOfTime)) throw e; log(`${minutes()} out of time`); }
  return { cls, seed, won: game.won, minutes: Number(minutes()), level: hero.level, gold: hero.gold, ...stats, hero, game };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [cls = 'fighter', seed = 1, list = ''] = process.argv.slice(2);
  const lands = list.split(',').filter(Boolean), made = lands[0] === 'only' && Number(process.env.MADE ?? 12);
  const r = play(cls, Number(seed), { log: console.log, lands: made ? lands.slice(1) : lands, made });
  console.log(cls, 'won', r.won, 'after', r.minutes, 'minutes, level', r.level, 'deaths', r.deaths);
  console.log('levels', r.levels.map(([l, t]) => `${l}@${t}`).join(' '));
  console.log(JSON.stringify(r.hero.gear), JSON.stringify(r.hero.skills), 'hp', r.hero.maxHp, 'ac', r.hero.ac, 'gold', r.gold, 'tempered', r.tempered ?? 0, 'kills', Object.values(r.kills).reduce((a, b) => a + b, 0));
}
