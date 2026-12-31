// Draws the game. It reads the rules' state and never changes it. Effects such
// as damage numbers live here, fed by the rules' events.

import { TRAP, alive, kindOf, purse } from './rules/combat.js';
import { HAIL, armed, isVisible, prizeReady, readyQuests, shutRing, shutStair, sightOf } from './rules/sim.js';
import { auraOf, info, rarity } from './rules/items.js';
import { altarOf, isStone } from './rules/trials.js';
import { LAMP } from './rules/procs.js';
import { isMoving, position } from './rules/movement.js';
import { wares } from './rules/furniture.js';
import { BOUNTIES, LEVELS, MINES, NPCS, PORTALS, landAt, levelAt } from './rules/places.js';
import { WAYS } from './rules/ways.js';
import { ICONS } from './ui/icons.js';

const STONE = ['#3a3e44', '#c6ccd4']; // the three of the summit, asleep
const LOOKS = {
  fire: ['#ffb02e', '#ff5a1f'], ice: ['#d8f4ff', '#59b8ff'], force: ['#f4e9ff', '#b07bff'], curse: ['#d6ff9a', '#6bbf2a'],
  lightning: ['#ffffff', '#9fd0ff'], dark: ['#c9b0ff', '#3a1f78'], holy: ['#fffbe0', '#ffd84d'], steel: ['#ffffff', '#c9d2d6'], arrow: ['#f2e2bd', '#8a6a3a'], net: ['#ffffff', '#c9d2d6'],
  glass: ['#7d5fd6', '#ff7a2e'], // volcanic
  gold: ['#fff3b0', '#ff9d1e'], blue: ['#a8e4ff', '#1f6fd0'], silver: ['#ffffff', '#3f8dff'], // what glows by itself, see auraOf in items.js
  spirit: ['#e6fff6', '#3fc7a0'], thorn: ['#e9ffb0', '#4f9a2e'], // a summoner's doing
};
const HAUNTED = ['#7a7a7a', '#5fd0c0'];
const TONES = {
  hit: '#ffffff', big: '#ffe14d', spell: '#c9b6ff', poison: '#a5e36b', miss: '#b9c2c4', hurt: '#ff6b57', heal: '#8dff9a', ally: '#ffb59a',
};
export const RARITY = { plain: '#e9edee', fine: '#7ec8ff', rare: '#ffd84d', legend: '#ff9a5c', quest: '#c792ff' };

const WARES = wares(NPCS);

export function createRenderer(canvas, area, atlas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const T = area.tileSize;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const shapes = new Map();
  const shape = (icon) => {
    if (!shapes.has(icon)) shapes.set(icon, new Path2D(ICONS[icon]));
    return shapes.get(icon);
  };

  // Split each kind of cell into floor and the things standing on it, for
  // closed doors, open doors and secret doors that have been found.
  const looks = area.stacks.map((ids) => {
    const shut = ids.map((id) => area.tiles[id]);
    const split = (tiles) => {
      const sorted = [...tiles].sort((a, b) => a.order - b.order);
      return { floor: sorted.filter((t) => !t.order), under: sorted.filter((t) => t.under), things: sorted.filter((t) => t.order && !t.under) };
    };
    const ajar = shut.filter((t) => !t.knob).map((t) => (t.opensTo ? area.tiles[t.opensTo] : t));
    const found = shut.map((t) => (t.foundAs ? area.tiles[t.foundAs] : t));
    return { shut: split(shut), ajar: split(ajar), found: split(found) };
  });

  let effects = [];
  let shake = 0;
  let view = { scale: 1, left: 0, top: 0 };

  // The same picture in shades of one colour: someone covered in gold, or long dead.
  const tints = new Map();
  function tinted(sprite, light, colour) {
    if (!tints.has(sprite + colour)) {
      const [sx, sy, w, h] = area.sprites[sprite];
      const plate = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const c = plate.getContext('2d');
      const lay = (how, paint) => { c.globalCompositeOperation = how; if (paint) { c.fillStyle = paint; c.fillRect(0, 0, w, h); } else c.drawImage(atlas, sx, sy, w, h, 0, 0, w, h); };
      lay('source-over');
      lay('color-dodge', light); // the robe is dark
      lay('color', colour);
      lay('destination-in');
      tints.set(sprite + colour, plate);
    }
    return tints.get(sprite + colour);
  }
  // Glints that come and go on the gold.
  function drawGlints(game, m) {
    const p = position(m);
    [[0.42, 0.2], [0.62, 0.45], [0.35, 0.55], [0.75, 0.75], [0.55, 0.3]].forEach(([dx, dy], i) => {
      const t = calm.matches ? 0.5 : (game.time * 0.7 + i * 0.37) % 1, s = 7 * Math.sin(Math.PI * t) ** 2;
      const x = (p.x + dx) * T, y = (p.y + dy) * T;
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.moveTo(x, y - s); ctx.lineTo(x + s / 5, y - s / 5); ctx.lineTo(x + s, y); ctx.lineTo(x + s / 5, y + s / 5);
      ctx.lineTo(x, y + s); ctx.lineTo(x - s / 5, y + s / 5); ctx.lineTo(x - s, y); ctx.lineTo(x - s / 5, y - s / 5);
      ctx.fill();
    });
  }

  const blit = ([sx, sy, w, h, ox, oy], x, y) => ctx.drawImage(atlas, sx, sy, w, h, x - ox, y - oy, w, h);
  const centre = (p) => [(p.x + 0.5) * T, (p.y + 0.5) * T];

  function handle(e) {
    const add = (life, more) => effects.push({ ...e, age: 0, life, ...more });
    if (e.type === 'float') {
      const stacked = effects.filter((f) => f.type === 'float' && f.age < 0.25 && Math.abs(f.x - e.x) < 0.6 && Math.abs(f.y - e.y) < 0.6).length;
      add(0.9, { lift: stacked * 14 });
    } else if (e.type === 'corpse') add(5);
    else if (e.type === 'burst') add(0.45);
    else if (e.type === 'streak' || e.type === 'fan') add(0.25);
    else if (e.type === 'blast') add(0.4);
    else if (e.type === 'rise') add(1.4);
    else if (e.type === 'lance') add(0.45);
    else if (e.type === 'swing' && !e.ranged) add(0.16);
    else if (e.type === 'swing') add(0.2, { type: 'streak', look: 'arrow' });
    else if (e.type === 'hurt' && e.share > 0.12) shake = Math.min(1, 0.3 + e.share);
    else if (e.type === 'travel') effects = [];
  }

  // `covered` is how much the controls hide at each side of the screen, in canvas pixels.
  function draw(game, scale, dt, hover, covered = { top: 0, right: 0, bottom: 0, left: 0 }) {
    const w = canvas.width / scale, h = canvas.height / scale;
    const { world, me } = game;
    const hero = position(me);
    const level = LEVELS[levelAt(me.to.x, me.to.y)];
    const dark = !!level.dark;
    const snap = (v) => Math.round(v * scale) / scale;
    // The view stays inside the level when the level is larger than the screen,
    // but goes past its edge by as much as the controls cover there, so the
    // hero never ends up under them.
    const camera = (at, size, first, last, before, after) => {
      const lo = first * T - before / scale, hi = (last + 1) * T + after / scale;
      if (hi - lo <= size) return (lo + hi - size) / 2;
      return Math.max(lo, Math.min(hi - size, (at + 0.5) * T - size / 2));
    };
    shake = Math.max(0, shake - dt * 4);
    const jolt = calm.matches ? 0 : shake * 6;
    const left = snap(camera(hero.x, w, level.x0, level.x1, covered.left, covered.right) + (Math.random() - 0.5) * jolt);
    const top = snap(camera(hero.y, h, level.y0, level.y1, covered.top, covered.bottom) + (Math.random() - 0.5) * jolt);
    view = { scale, left, top };

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);

    // One extra cell right and below, because walls and trees lean up and left.
    const x0 = Math.max(level.x0, Math.floor(left / T)), y0 = Math.max(level.y0, Math.floor(top / T));
    const x1 = Math.min(level.x1, Math.floor((left + w) / T) + 1), y1 = Math.min(level.y1, Math.floor((top + h) / T) + 1);
    const known = (x, y) => !dark || game.explored[world.key(x, y)];
    const seen = (x, y) => x >= level.x0 && x <= level.x1 && y >= level.y0 && y <= level.y1 && (!dark || game.visible.has(world.key(x, y)));
    const look = (x, y) => {
      const l = looks[area.cells[y][x]], k = world.key(x, y);
      return world.found.has(k) ? l.found : game.doors.has(k) ? l.ajar : l.shut;
    };

    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        if (known(x, y)) for (const t of look(x, y).floor) blit(t.sprite, x * T, y * T);

    // Holes wider than their cell: over the ground around them, and under everyone's feet.
    for (let y = y0; y <= Math.min(level.y1, y1 + 1); y++)
      for (let x = x0; x <= Math.min(level.x1, x1 + 1); x++)
        if (known(x, y)) for (const t of look(x, y).under) { blit(t.sprite, x * T, y * T); if (t.pit) drawEyes(game, x * T, y * T); }
    for (const p of PORTALS) if (seen(...p.at) && !shutRing(game, p)) drawPortal(game, p);
    // The altar calls, as long as those round it are stone.
    const altar = altarOf(levelAt(game.me.to.x, game.me.to.y));
    if (altar && seen(altar.x, altar.y) && game.monsters.some(isStone)) { const [ax, ay] = centre(altar); drawGlow(ax, ay, calm.matches ? 60 : 60 + Math.sin(game.time * 2.5) * 12, 'ice'); }
    if (level.land) for (const [k, { way }] of world.stairs) {
      const x = k % world.width, y = Math.floor(k / world.width);
      // A hole in the ground says it by itself.
      if (known(x, y) && seen(x, y) && !look(x, y).under.some((t) => t.hole)) { if (shutStair(game, { x, y })) drawBars(x, y); else drawWay(game, x, y, way); }
    }
    for (const { at } of world.falls.values()) if (known(...at) && seen(...at)) drawDrop(game, at);
    for (const at of MINES) if (seen(...at) && armed(game, world.key(...at))) drawMine(game, at);
    if (game.trap && seen(game.trap.x, game.trap.y)) drawTrap(game, game.trap);
    drawZones(game, seen);
    for (const r of game.rains) drawWet(r, seen);
    for (const e of effects) if (e.type === 'corpse' && seen(Math.round(e.x), Math.round(e.y))) {
      ctx.globalAlpha = 0.55 * Math.min(1, (e.life - e.age) / 1.5);
      ctx.save();
      const [cx, cy] = centre(e);
      ctx.translate(cx, cy + 8);
      ctx.scale(1, 0.55);
      blit(area.sprites[e.sprite], -T / 2, -T / 2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    for (const g of WARES) if (known(...g.at) && seen(...g.at)) drawGoods(...g.at, info(g).icon, RARITY[g.look]);
    for (const l of game.loot) if (seen(l.x, l.y)) drawLoot(game, l);
    if (hover && known(hover.x, hover.y)) {
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(hover.x * T + 2.5, hover.y * T + 2.5, T - 5, T - 5);
    }
    if (alive(game.target) && seen(game.target.to.x, game.target.to.y)) ring(position(game.target), '#ff5b45');

    // Whoever is between two cells is drawn with the one nearer the viewer.
    const people = new Map();
    for (const m of [...game.folk, ...game.monsters, ...game.allies, ...(game.decoy ? [game.decoy] : []), me]) {
      if (m !== me && !seen(m.to.x, m.to.y)) continue;
      const p = position(m), key = world.key(Math.ceil(p.x - (m.off?.x ?? 0)), Math.ceil(p.y - (m.off?.y ?? 0)));
      if (!people.has(key)) people.set(key, []);
      people.get(key).push(m);
    }
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (known(x, y)) for (const t of look(x, y).things) blit(t.sprite, x * T, y * T);
        for (const m of people.get(world.key(x, y)) ?? []) drawMover(game, m);
      }

    // Show the hero, the creatures, the decoy and the trap faintly through whatever is in front.
    if (game.trap && seen(game.trap.x, game.trap.y)) drawTrap(game, game.trap, 0.45);
    if (game.decoy && seen(game.decoy.to.x, game.decoy.to.y)) drawMover(game, game.decoy, 0.45);
    for (const a of game.allies) if (seen(a.to.x, a.to.y)) drawMover(game, a, 0.45);
    if (!game.over) drawMover(game, me, 0.45);

    if (dark) {
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) if (known(x, y) && !seen(x, y)) ctx.fillRect(x * T, y * T, T, T);
      const [cx, cy] = centre(hero);
      const reach = (sightOf(game.hero, level) + 1) * T;
      const glow = ctx.createRadialGradient(cx, cy, reach * 0.3, cx, cy, reach);
      glow.addColorStop(0, 'rgba(0,0,0,0)');
      glow.addColorStop(1, 'rgba(0,0,0,.62)');
      ctx.fillStyle = glow;
      ctx.fillRect(left, top, w, h);
    }

    if (level.tint) { ctx.fillStyle = level.tint; ctx.fillRect(left, top, w, h); }

    for (const r of game.rains) drawRain(game, r, seen);
    for (const z of game.zones) if (z.hail && z.burning) { drawRain(game, hailOf(z), seen); if (z.gale) drawGale(game, z); }
    drawDusk(game);
    drawBeams(game);
    for (const s of game.shots) drawShot(s);
    for (const e of effects) drawEffect(e);
    for (const m of game.monsters) if (seen(m.to.x, m.to.y) && !m.under && (m.hp < m.maxHp || m === game.target)) drawHealth(m, m === game.target);
    for (const a of game.allies) if (seen(a.to.x, a.to.y)) drawHealth(a, false);
    if (!game.over) drawVitals(game);
    for (const m of game.monsters) if (seen(m.to.x, m.to.y) && !m.under && m.hp > 0) drawMood(game, m);
    if (!game.over) drawMood(game, game.me);
    drawCue(game);
    for (const f of game.folk) if (f.npc && seen(f.to.x, f.to.y)) drawFolkMark(game, f);

    const goal = game.path.at(-1);
    if (goal && !game.order) {
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 2;
      ctx.strokeRect(goal.x * T + 6, goal.y * T + 6, T - 12, T - 12);
    }
    for (const e of effects) e.age += dt;
    effects = effects.filter((e) => e.age < e.life);
  }

  function ring(p, colour) {
    const [x, y] = centre(p);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 12, 24, 13, 0, 0, 7);
    ctx.stroke();
  }

  // Where something moves under the ground, or its shadow while it is overhead.
  function drawUnder(game, m) {
    const [x, y] = centre(position(m)), size = kindOf(m).size ?? 1;
    ctx.fillStyle = m.under === 'up' ? 'rgba(0,0,0,.55)' : 'rgba(60,40,20,.75)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, (22 + (calm.matches ? 0 : Math.sin(game.time * 16) * 3)) * size, 11 * size, 0, 0, 7);
    ctx.fill();
  }

  // A sword that flies by itself, point towards the hero. It draws back before
  // it strikes, and its edge goes red.
  function drawBlade(game, m, x, y) {
    const { to } = game.me, p = position(m), soon = m.state === 'hunt' && m.swing > 0 && m.swing < 0.6 ? 1 - m.swing / 0.6 : 0;
    const turn = Math.atan2(to.y - p.y, to.x - p.x), bob = calm.matches ? 0 : Math.sin(game.time * 5 + m.home.x * 2 + m.home.y) * 3;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 22, 17, 5, 0, 0, 7);
    ctx.fill();
    ctx.translate(x - Math.cos(turn) * soon * 9, y - 4 + bob - Math.sin(turn) * soon * 9);
    ctx.rotate(turn);
    const piece = (fill, ...points) => {
      ctx.beginPath();
      points.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.closePath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = soon ? `rgba(255,70,40,${0.4 + soon * 0.6})` : '#10141c';
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    piece('#dfe8f2', [-10, -4.5], [18, -4], [27, 0], [-10, 0]);
    piece('#8a9bb0', [-10, 0], [27, 0], [18, 4], [-10, 4.5]);
    piece('#d9a63a', [-14, -10], [-10, -10], [-10, 10], [-14, 10]);
    piece('#5b3a22', [-24, -2.5], [-14, -2.5], [-14, 2.5], [-24, 2.5]);
    ctx.restore();
  }

  // The sun with its middle gone, behind the head of whoever swallowed it.
  function drawEclipse(game, x, y) {
    const beat = calm.matches ? 0 : Math.sin(game.time * 2.2) * 1.5;
    drawGlow(x, y, 38 + beat * 2, 'fire');
    ctx.fillStyle = '#ffb52e';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + (calm.matches ? 0 : game.time * 0.25), far = (i % 2 ? 25 : 30) + beat;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
      ctx.lineTo(x + Math.cos(a + 0.2) * 18, y + Math.sin(a + 0.2) * 18);
      ctx.lineTo(x + Math.cos(a - 0.2) * 18, y + Math.sin(a - 0.2) * 18);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#120608';
    ctx.beginPath();
    ctx.arc(x, y, 15.5, 0, 7);
    ctx.fill();
  }

  const sizeOf = (m) => ((m.kind && kindOf(m).size) || m.size || 1) * (m.snug ?? 1);

  function drawMover(game, m, alpha = 1) {
    if (m.under) { drawUnder(game, m); return; }
    const p = position(m);
    const mine = m === game.me;
    let x = p.x * T, y = p.y * T;
    if (isMoving(m) && !calm.matches) y -= Math.sin(m.t * Math.PI) * (m.flight ? 0 : 3);
    if (m.flight && m.high) {
      drawUnder(game, m);
      y -= Math.sin(m.t * Math.PI) * 60;
    }
    if (m.lunge > 0) {
      const push = Math.sin((m.lunge / 0.18) * Math.PI) * 9;
      const foe = (m.lured && game.decoy) || m.prey || (m.ally && m.foe) || game.me;
      const d = Math.hypot(foe.to.x - p.x, foe.to.y - p.y) || 1;
      x += ((foe.to.x - p.x) / d) * push;
      y += ((foe.to.y - p.y) / d) * push;
    }
    if (mine && game.over) return;
    if (m === game.decoy) drawTimer(p, m.left / m.total);
    if (mine && game.drawing) { const share = 1 - game.drawing.left / game.drawing.total; drawTimer(p, share, LOOKS.gold[0]); drawGlow(x + T / 2, y + T / 2, 14 + share * 22, 'gold'); }
    if (mine && game.hero.status.reflex) { ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 3; ctx.setLineDash([14, 9]); ctx.lineDashOffset = calm.matches ? 0 : -game.time * 90; ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, 36, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (mine && game.casting) drawTimer(p, 1 - game.casting.left / game.casting.total, LOOKS.holy[0]);
    if (m.aloft) y -= 8 + (calm.matches ? 0 : Math.sin(game.time * 5) * 3);
    if (mine && game.hero.status.hidden) alpha *= 0.45;
    if (m.stun > 0) x += Math.sin(game.time * 40) * 1.5;
    ctx.globalAlpha = alpha;
    if (m.kind && kindOf(m).blade) { drawBlade(game, m, x + T / 2, y + T / 2); ctx.globalAlpha = 1; return; }
    if (m.kind && kindOf(m).still) { drawStill(game, m, x + T / 2, y + T); ctx.globalAlpha = 1; return; }
    const [sx, sy, w, h, ox, oy] = area.sprites[m.sprite];
    const size = sizeOf(m) / ((m.kind && kindOf(m).drawn) || 1);
    if (size !== 1) {
      // Larger than life, or smaller to share a cell, with its feet where they would have been.
      ctx.save();
      ctx.translate(x + T / 2, y + T);
      ctx.scale(size, size);
      ctx.translate(-x - T / 2, -y - T);
      if (m.plan?.balls > 0) { const [cx, cy] = centre(p); drawGlow(cx, cy, calm.matches ? 34 : 34 + Math.sin(game.time * 14) * 3, kindOf(m).magic); }
    }
    if (m.kind && kindOf(m).eclipse) drawEclipse(game, x + T / 2 - 4, y + 4);
    const at = game.world.at(m.to.x, m.to.y);
    if (at.water && m.kind && kindOf(m).floats) {
      // It lies in the water, low, with a ripple along it.
      ctx.drawImage(atlas, sx, sy, w, h, x - ox, y - oy + 3, w, h);
      ctx.strokeStyle = 'rgba(200,230,255,.55)';
      ctx.lineWidth = 2;
      const wide = w * 0.36, wave = calm.matches ? 0 : Math.sin(game.time * 3 + m.home.x) * 3;
      for (const [dy, part] of [[0.80, 1], [0.92, 0.6]]) {
        ctx.beginPath();
        ctx.ellipse(x - ox + w / 2 + wave, y - oy + h * dy, wide * part, h * 0.05, 0, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    } else if ((at.water || at.lava) && !m.npc && !(m.kind && kindOf(m).swims === 'only')) {
      // Up to the waist in it.
      const part = Math.round(h * 0.6);
      ctx.drawImage(atlas, sx, sy, w, part, x - ox, y - oy + 12, w, part);
      ctx.fillStyle = at.lava ? '#ffe08a' : 'rgba(200,230,255,.5)';
      ctx.fillRect(x + 10, y - oy + 12 + part, w - 24, 2);
    } else if (m.npc?.gilded) {
      ctx.drawImage(tinted(m.sprite, '#8a8a8a', '#ffb400'), x - ox, y - oy);
      drawGlints(game, m);
    } else {
      const paint = isStone(m) ? STONE : m.kind && (kindOf(m).tint ?? (kindOf(m).haunted && HAUNTED));
      if (paint) ctx.drawImage(tinted(m.sprite, ...paint), x - ox, y - oy);
      else ctx.drawImage(atlas, sx, sy, w, h, x - ox, y - oy, w, h);
      if (m.poison) {
        // One green drop for each dose.
        const [cx, cy] = centre(p);
        ctx.fillStyle = TONES.poison;
        for (let n = 0; n < m.poison.doses; n++) {
          ctx.beginPath();
          ctx.arc(cx + (n - (m.poison.doses - 1) / 2) * 11, cy + 33, 4, 0, 7);
          ctx.fill();
        }
      }
      if (m.shards) {
        // Vulcan's glass, one splinter for each hit so far.
        const [cx, cy] = centre(p);
        for (let n = 0; n < m.shards; n++) {
          const sx = cx + (n - 1) * 13, sy = cy - 2 + (n % 2) * 9;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy - 12); ctx.lineTo(sx + 4, sy - 9); ctx.lineTo(sx + 1, sy + 7);
          ctx.closePath();
          ctx.fillStyle = '#1b1230';
          ctx.strokeStyle = LOOKS.glass[1];
          ctx.lineWidth = 2.5;
          ctx.fill();
          ctx.stroke();
        }
      }
      if (m.alight) {
        const [cx, cy] = centre(p);
        for (let n = -1; n < 2; n++) drawGlow(cx + n * 11, cy + 14 - (calm.matches ? 0 : ((game.time * 2 + n / 3 + 1) % 1) * 12), 9);
      }
      if (m.kind && kindOf(m).boss) drawGuard(game, m, ...centre(p));
      if (m.guarded) {
        // The spectres' hold on their king.
        const [cx, cy] = centre(p), beat = calm.matches ? 0 : Math.sin(game.time * 5) * 2;
        ctx.strokeStyle = LOOKS.curse[0];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 27 + beat, 31 + beat, 0, 0, 7);
        ctx.stroke();
      }
      if (m.flash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8 * alpha;
        ctx.drawImage(atlas, sx, sy, w, h, x - ox, y - oy, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    const { hands, weapon } = game.hero.gear, aura = mine && ((weapon && auraOf(weapon)) || (hands && auraOf(hands)));
    if (aura) {
      // Gauntlets that glow blue, one on each side.
      const [cx, cy] = centre(p), beat = calm.matches ? 0 : Math.sin(game.time * 3) * 1.5;
      ctx.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) drawGlow(cx + side * 13 + x - p.x * T, cy + 6 + y - p.y * T, (aura === 'gold' ? 16 : aura === 'silver' ? 13 : 10) + beat, aura);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (mine && game.hero.undying) {
      // The One Ring: a thin band of gold that turns round whoever wears it, dim while it rests.
      const [cx, cy] = centre(p), at = calm.matches ? 0 : game.time * 1.6, rests = game.hero.cooldowns.undying > 0;
      for (const [i, width, colour] of [0, 1, 2].flatMap((n) => [[n, 5, '#5a3200'], [n, 2.6, '#ffd050']])) {
        ctx.globalAlpha = rests ? 0.3 : 0.95;
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.ellipse(cx + x - p.x * T, cy + 12 + y - p.y * T, 27, 13, 0, at + i * 2.1, at + i * 2.1 + 1.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (mine && game.hero.lamp && game.lamp) {
      // The Noon Lantern, by how much light is in it.
      const [cx, cy] = centre(p);
      drawGlow(cx + 15 + x - p.x * T, cy + 2 + y - p.y * T, 5 + 15 * (game.lamp / LAMP.hits), 'holy');
      ctx.globalCompositeOperation = 'source-over';
    }
    if (kindOf(m)?.archer) drawBow(game, m, x, y);
    if (size !== 1) ctx.restore();
    ctx.globalAlpha = 1;
    const { shield, ward, net, brace, riposte } = mine ? game.hero.status : { ward: m.ward > 0 };
    if (net) drawNet(...centre(p), 28);
    if (riposte) {
      // Two blades going round.
      const [cx, cy] = centre(p), turn = calm.matches ? 0 : game.time * 9;
      ctx.strokeStyle = '#e4edf7';
      ctx.lineWidth = 4;
      for (const side of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 31, turn + side, turn + side + 1.7);
        ctx.stroke();
      }
    }
    if (brace) {
      const [cx, cy] = centre(p);
      ctx.fillStyle = 'rgba(214,226,240,.22)';
      ctx.strokeStyle = '#e4edf7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    if ((shield || ward) && alpha === 1) {
      const [cx, cy] = centre(p);
      ctx.strokeStyle = ward ? 'rgba(255,216,77,.8)' : 'rgba(176,123,255,.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + Math.sin(game.time * 4), 0, 7);
      ctx.stroke();
    }
  }

  // None of the pictures has a bow, so an archer's is drawn over it: held out
  // towards the hero in a fight, and with an arrow on it when the next shot is due.
  function drawBow(game, m, x, y) {
    const hunts = m.state === 'hunt', foe = (m.lured && game.decoy) || m.prey || game.me, p = position(m);
    const turn = hunts ? Math.atan2(foe.to.y - p.y, foe.to.x - p.x) : 0.5;
    const drawn = hunts && !isMoving(m) && !(m.stun > 0) ? Math.max(0, 1 - m.swing / 0.8) * 8 : 0;
    ctx.save();
    ctx.translate(x + T / 2 + Math.cos(turn) * 15, y + T / 2 + 5 + Math.sin(turn) * 15);
    ctx.rotate(turn);
    ctx.scale(0.75, 0.75);
    ctx.lineCap = 'round';
    const limbs = new Path2D('M-4 -17 Q9 -11 7 0 Q9 11 -4 17'), string = new Path2D(`M-4 -17 L${-4 - drawn} 0 L-4 17`);
    const line = (path, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(path); };
    line(limbs, '#000', 7);
    line(string, '#000', 3);
    line(limbs, '#c98a45', 3.5);
    line(string, '#f4ead0', 1.2);
    if (drawn) {
      const arrow = new Path2D(`M${-4 - drawn} 0 L${15 - drawn} 0`);
      line(arrow, '#000', 4.5);
      line(arrow, LOOKS.arrow[0], 2);
    }
    ctx.restore();
  }

  // Under the decoy: which of the two it is, and how long it will stand. Under a
  // hero with a recall ring at work: how far along it is.
  function drawTimer(p, share, look = LOOKS.curse[0]) {
    const [x, y] = centre(p);
    ctx.lineWidth = 4;
    for (const [colour, part] of [['rgba(0,0,0,.6)', 1], [look, share]]) {
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.ellipse(x, y + 14, 27, 13, 0, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2);
      ctx.stroke();
    }
  }

  // A spider's net, in the air or over whoever it caught.
  function drawNet(x, y, r, turn = 0) {
    const spokes = 8, at = (i, far) => [x + Math.cos(turn + (i / spokes) * Math.PI * 2) * far, y + Math.sin(turn + (i / spokes) * Math.PI * 2) * far];
    ctx.beginPath();
    for (let i = 0; i < spokes; i++) {
      ctx.moveTo(x, y);
      ctx.lineTo(...at(i, r));
      // The threads sag towards the middle between two spokes.
      for (const far of [0.4, 0.7, 1]) {
        ctx.moveTo(...at(i, r * far));
        ctx.quadraticCurveTo(...at(i + 0.5, r * far * 0.72), ...at(i + 1, r * far));
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,.6)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawPortal(game, p) {
    const [x, y] = centre({ x: p.at[0], y: p.at[1] });
    for (let i = 0; i < 3; i++) {
      const t = calm.matches ? i / 3 : (game.time * 0.5 + i / 3) % 1;
      ctx.strokeStyle = `rgba(${p.only ? '205,150,255' : '120,220,255'},${1 - t})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 6 - t * 18, 22 - t * 8, 11 - t * 4, 0, 0, 7);
      ctx.stroke();
    }
  }

  // An arrow where a stair, a rope or a gate leads on. Some of the tiles are
  // hardly to be seen on rough ground.
  // A grating over a stair that is shut.
  function drawBars(x, y) {
    const left = x * T, top = y * T;
    for (const [colour, width] of [['#0b0d10', 8], ['#9aa7b5', 4]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const n of [0.14, 0.38, 0.62, 0.86]) { ctx.moveTo(left + T * n, top + 2); ctx.lineTo(left + T * n, top + T - 2); }
      for (const n of [0.2, 0.8]) { ctx.moveTo(left + 2, top + T * n); ctx.lineTo(left + T - 2, top + T * n); }
      ctx.stroke();
    }
    ctx.fillStyle = '#e0a92e';
    ctx.strokeStyle = '#3a2508';
    ctx.lineWidth = 3;
    ctx.fillRect(left + T * 0.32, top + T * 0.44, T * 0.36, T * 0.3);
    ctx.strokeRect(left + T * 0.32, top + T * 0.44, T * 0.36, T * 0.3);
    ctx.beginPath();
    ctx.arc(left + T / 2, top + T * 0.44, T * 0.11, Math.PI, 0);
    ctx.stroke();
  }
  function drawWay(game, x, y, way) {
    const [cx, cy] = centre({ x, y }), turn = way === 'up' ? -1 : 1;
    const up = cy + turn * (calm.matches ? 0 : Math.sin(game.time * 3) * 3);
    ctx.beginPath();
    ctx.moveTo(cx - 12, up - 6 * turn);
    ctx.lineTo(cx, up + 7 * turn);
    ctx.lineTo(cx + 12, up - 6 * turn);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,.75)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // What lives in the black pit: eyes that open here and there in the dark, look, and shut.
  // `x` is the line between its two cells.
  function drawEyes(game, x, y) {
    const spots = [[-38, 38, 1], [-17, 33, 1.4], [6, 42, 1], [24, 34, 1.7], [44, 36, 1], [-5, 50, 1.2]];
    spots.forEach(([dx, dy, size], i) => {
      const t = calm.matches ? 2 : (game.time * (0.8 + i * 0.07) + i * 2.3) % 7;
      const open = Math.min(1, t * 4, Math.max(0, (4 - t) * 4)) * (Math.abs(t - 2.4) < 0.08 && !calm.matches ? 0.1 : 1);
      if (open <= 0) return;
      const look = calm.matches ? 0 : Math.round(Math.sin(game.time * 0.9 + i)), wide = 2.6 * size, high = Math.max(0.5, 1.7 * size * open);
      for (const side of [-1, 1]) {
        const ex = x + dx + side * 4.2 * size + look, ey = y + dy;
        ctx.fillStyle = 'rgba(255,60,10,.22)';
        ctx.beginPath(); ctx.ellipse(ex, ey, wide * 1.9, high * 2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = i % 3 ? '#ff7a1c' : '#ffc22e';
        ctx.beginPath(); ctx.ellipse(ex, ey, wide, high, side * 0.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#120202';
        ctx.fillRect(Math.round(ex + look * 0.5) - 0.5, ey - high, 1.2, high * 2);
      }
    });
  }

  // Open air: a red edge that beats, so nobody takes it for a floor.
  function drawDrop(game, [x, y]) {
    ctx.strokeStyle = '#ff4a33';
    ctx.globalAlpha = calm.matches ? 0.9 : 0.8 + 0.2 * Math.sin(game.time * 4);
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 5]);
    ctx.strokeRect(x * T + 3, y * T + 3, T - 6, T - 6);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // A mine is a small light in the floor, for whoever looks where they walk.
  function drawMine(game, [x, y]) {
    const [cx, cy] = centre({ x, y }), [bright, deep] = LOOKS.force;
    ctx.strokeStyle = deep;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = calm.matches ? 0.9 : 0.65 + 0.35 * Math.sin(game.time * 5 + x);
    ctx.fillStyle = bright;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The thief's own trap: pale until it is ready, then ringed.
  function drawTrap(game, { x, y, age }, alpha = 1) {
    const [cx, cy] = centre({ x, y }), ready = age >= TRAP.ready;
    ctx.globalAlpha = alpha * (ready ? 1 : 0.5);
    if (ready) {
      ctx.strokeStyle = LOOKS.fire[0];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 24 + (calm.matches ? 0 : Math.sin(game.time * 5) * 2), 0, 7);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx - 18, cy - 18);
    ctx.scale(36 / 512, 36 / 512);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 50;
    ctx.stroke(shape('trap'));
    ctx.fillStyle = '#fff';
    ctx.fill(shape('trap'));
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // The outer edge of marked ground, so that it shows on snow and sand as well.
  const edges = new WeakMap();
  function edgeOf(z) {
    if (!edges.has(z.cells)) { // a storm that a boss wears gets new cells when it moves
      const path = new Path2D(), all = new Set(z.cells.map((c) => `${c.x},${c.y}`));
      for (const { x, y } of z.cells) for (const [dx, dy, ax, ay, bx, by] of [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1]]) {
        if (all.has(`${x + dx},${y + dy}`)) continue;
        path.moveTo((x + ax) * T - dx, (y + ay) * T - dy);
        path.lineTo((x + bx) * T - dx, (y + by) * T - dy);
      }
      edges.set(z.cells, path);
    }
    return edges.get(z.cells);
  }

  // What stands about in a boss's fight. Drawn by code, its foot at x, y.
  function drawStill(game, m, x, y) {
    const { still, look } = kindOf(m), [bright, deep] = LOOKS[look] ?? LOOKS.steel, beat = calm.matches ? 0 : Math.sin(game.time * 4 + m.home.x) * 2;
    const flash = m.flash > 0;
    const path = (fill, line, ...points) => {
      ctx.beginPath();
      points.forEach(([px, py]) => ctx.lineTo(x + px, y + py));
      ctx.closePath();
      ctx.fillStyle = flash ? '#fff' : fill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = line;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    const oval = (fill, line, px, py, rx, ry) => {
      ctx.beginPath();
      ctx.ellipse(x + px, y + py, rx, ry, 0, 0, 7);
      ctx.fillStyle = flash && line ? '#fff' : fill;
      ctx.fill();
      if (line) { ctx.lineWidth = 2.5; ctx.strokeStyle = line; ctx.stroke(); }
    };
    oval('rgba(0,0,0,.4)', null, 0, -5, 22, 7);
    if (still === 'boulder') {
      path('#8d8a84', '#2b2a28', [-23, -8], [-20, -30], [-6, -44], [12, -42], [23, -24], [21, -7], [4, -2]);
      path('#b1ada5', '#2b2a28', [-18, -29], [-6, -42], [10, -40], [2, -28]);
    } else if (still === 'ice') {
      path('#8fd0f7', '#24577f', [-22, -4], [-24, -44], [-8, -58], [14, -54], [24, -38], [22, -4]);
      path('#e6f7ff', '#8fd0f7', [-16, -40], [-6, -51], [2, -48], [-10, -20]);
    } else if (still === 'tower') {
      path('#3a3f4a', '#12141a', [-20, -3], [-13, -46], [13, -46], [20, -3]);
      path('#5b6272', '#12141a', [-16, -44], [-16, -56], [16, -56], [16, -44]);
      drawGlow(x, y - 62, (m.beam ? 30 : 15) + beat, 'fire');
      oval(m.beam ? '#fff' : '#ff5a4a', '#5a0f0a', 0, -62, 8, 8);
    } else if (still === 'spire') {
      drawGlow(x, y - 54, 20 + beat, 'lightning');
      path('#c27a3a', '#3d2410', [-9, -4], [-3, -54], [3, -54], [9, -4]);
      path('#e8b077', '#3d2410', [-13, -3], [13, -3], [10, -11], [-10, -11]);
      oval('#ffe0b8', '#3d2410', 0, -56, 6, 6);
    } else if (still === 'jar') {
      path('#d9c49a', '#3a2c18', [-13, -4], [-18, -26], [-11, -40], [11, -40], [18, -26], [13, -4]);
      path('#8a6a3a', '#3a2c18', [-12, -40], [-8, -52], [8, -52], [12, -40]);
      // What is in it.
      const ink = '#3f6b1d';
      if (m.kind === 'jareyes') { oval('#fff', ink, 0, -23, 9, 6); oval(ink, null, 0, -23, 3.5, 3.5); }
      if (m.kind === 'jarheart') { oval('#b8332a', null, -4, -25, 5 + beat / 3, 5); oval('#b8332a', null, 4, -25, 5 + beat / 3, 5); path('#b8332a', '#b8332a', [-8, -23], [8, -23], [0, -13]); }
      if (m.kind === 'jarhands') for (let n = -2; n <= 2; n++) oval(ink, null, n * 4, -26 + Math.abs(n) * 2, 1.7, 7);
      if (m.kind === 'jarlungs') { oval(ink, null, -5, -22, 4, 8 + beat / 2); oval(ink, null, 5, -22, 4, 8 + beat / 2); }
    } else if (still === 'egg') {
      const late = m.ripe < 3 && !calm.matches ? Math.sin(game.time * 26) * 2.5 : 0;
      oval('#e9e4d2', '#5b5440', late, -20, 17 + beat / 2, 20);
      for (const [px, py] of [[-6, -26], [5, -18], [-3, -11], [7, -29]]) oval('#6d7f45', null, px + late, py, 3.2, 3.2);
    } else if (still === 'arm') {
      ctx.lineCap = 'round';
      const sway = beat * 4;
      for (const [colour, wide] of [['#1c2b16', 19], [flash ? '#fff' : '#5e8a45', 14], [bright, 3]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.bezierCurveTo(x - 18, y - 25, x + 18 + sway, y - 40, x + sway, y - 60);
        ctx.quadraticCurveTo(x - 6 + sway, y - 72, x - 15 + sway, y - 62);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
  }

  // Whether a boss can be hurt just now: a golden ring while it is open, plates
  // while blows glance off, glass while they come back.
  function drawGuard(game, m, x, y) {
    const beat = calm.matches ? 0 : Math.sin(game.time * 8) * 3;
    if (m.open > 0) {
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, 31 + beat, 34 + beat, 0, 0, 7);
      ctx.stroke();
    }
    if (m.mirror > 0 || m.plan?.name === 'mirror') {
      ctx.fillStyle = m.mirror > 0 ? 'rgba(210,240,255,.55)' : 'rgba(210,240,255,.25)';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 40); ctx.lineTo(x + 25, y - 12); ctx.lineTo(x + 20, y + 28); ctx.lineTo(x - 20, y + 28); ctx.lineTo(x - 25, y - 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (WAYS[m.kind]?.faces && m.state === 'hunt' && Number.isFinite(m.face)) {
      // The door in front, and the keyhole behind.
      ctx.lineCap = 'round';
      for (const [colour, wide] of [['#2a1a10', 11], ['#c9853f', 6]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.arc(x, y, 37, m.face - 1.5, m.face + 1.5);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      const kx = x - Math.cos(m.face) * 34, ky = y - Math.sin(m.face) * 34;
      drawGlow(kx, ky, 17 + beat, 'holy');
      ctx.fillStyle = '#2a1a10';
      ctx.beginPath();
      ctx.arc(kx, ky - 2, 4, 0, 7);
      ctx.fill();
      ctx.fillRect(kx - 2, ky, 4, 8);
    }
  }

  // Where the ledge has broken away.
  function drawPit(z) {
    ctx.globalAlpha = Math.min(1, z.stays);
    ctx.fillStyle = '#0c0a0d';
    for (const c of z.cells) ctx.fillRect(c.x * T, c.y * T, T, T);
    ctx.strokeStyle = '#7d5a45';
    ctx.lineWidth = 5;
    ctx.stroke(edgeOf(z));
    ctx.globalAlpha = 1;
  }

  function drawPeril(game, p) {
    if (p.type === 'cold') for (const c of p.fires) {
      const [x, y] = centre(c), beat = calm.matches ? 0 : Math.sin(game.time * 9 + c.x) * 3;
      ctx.strokeStyle = 'rgba(255,190,90,.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, T * 1.6, 0, 7);
      ctx.stroke();
      drawGlow(x, y, 46 + beat);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#4a2c17';
      ctx.lineWidth = 7;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x - 15, y + 12 * s + 6); ctx.lineTo(x + 15, y - 12 * s + 6); ctx.stroke(); }
      ctx.lineCap = 'butt';
      drawGlow(x, y - 7, 17 - beat / 2);
    }
    if (p.type === 'hammer') {
      const [x, y] = centre(p.at), flies = p.goal && Math.hypot(p.goal.x - p.at.x, p.goal.y - p.at.y) > 0.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(flies ? game.time * 22 : 0.6);
      ctx.scale(62 / 512, 62 / 512);
      ctx.translate(-256, -256);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 36;
      ctx.stroke(shape('hammer'));
      ctx.fillStyle = '#e8eff7';
      ctx.fill(shape('hammer'));
      ctx.restore();
    }
    if (p.type === 'saw') {
      const [x, y] = centre(p.at), r = T * 0.6, there = p.wait > 0 ? 0.3 + 0.2 * Math.sin(game.time * 20) : 1;
      ctx.save();
      ctx.globalAlpha = there;
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath();
      ctx.ellipse(x, y + 12, r, r * 0.45, 0, 0, 7);
      ctx.fill();
      ctx.translate(x, y);
      ctx.strokeStyle = 'rgba(255,74,51,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 7);
      ctx.stroke();
      ctx.rotate(game.time * (calm.matches ? 2 : 13));
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(4, -5);
        ctx.quadraticCurveTo(r * 0.75, -9, r, 3);
        ctx.quadraticCurveTo(r * 0.55, 3, 4, 6);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? '#aebccd' : '#e8eff7';
        ctx.fill();
        ctx.strokeStyle = '#10141c';
        ctx.stroke();
      }
      ctx.fillStyle = '#d9a63a';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (p.type === 'barrel' && !p.taken) {
      const [x, y] = centre(p.at);
      drawGlow(x, y, 32, 'holy');
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + Math.max(0, p.left / p.total) * Math.PI * 2);
      ctx.stroke();
    }
    if (p.type === 'bone' && !p.taken) {
      const [x, y] = centre(p.at);
      drawGlow(x, y, 32, 'holy');
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + Math.max(0, p.left / p.total) * Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.6);
      ctx.fillStyle = '#fffdf2';
      ctx.strokeStyle = '#3a3226';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.rect(-12, -4, 24, 8);
      for (const [bx, by] of [[-13, -5], [-13, 5], [13, -5], [13, 5]]) { ctx.moveTo(bx + 5.5, by); ctx.arc(bx, by, 5.5, 0, 7); }
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    if (p.type === 'bolt') {
      const [x, y] = centre(position(game.me));
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 14 + 40 * Math.max(0, p.left / p.total), 0, 7);
      ctx.stroke();
    }
    if (p.type === 'noon') {
      const [x, y] = centre(p.at);
      drawGlow(x, y, p.r * T * 1.25, 'holy');
      ctx.strokeStyle = '#ff4a33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, p.r * T, 0, 7);
      ctx.stroke();
    }
  }
  // Everything but the last patch of light.
  function drawDusk(game) {
    const p = game.perils?.find((o) => o.type === 'dusk');
    if (!p) return;
    const [x, y] = centre(p.at), r = p.r * T, thick = Math.min(1, (p.age ?? 0) / 1.5);
    ctx.fillStyle = `rgba(8,4,20,${0.72 * thick})`;
    ctx.beginPath();
    ctx.rect(x - 60 * T, y - 60 * T, 120 * T, 120 * T);
    ctx.arc(x, y, r, 0, 7, true);
    ctx.fill();
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.stroke();
  }
  // What to do about it, over the hero's head, in a word or two.
  const CUES = { dusk: 'into the light!', noon: 'out of the light!', bolt: 'to a spire!', bone: 'get the bone!', barrel: 'onto the barrel!' };
  function drawCue(game) {
    if (game.over) return;
    const glass = game.monsters.find((m) => m.plan?.name === 'mirror' && m.hp > 0), ice = game.monsters.some((m) => m.kind === 'iceblock' && m.hp > 0);
    const p = game.perils?.find((o) => (o.type === 'saw' || o.type === 'hammer' ? false : o.type === 'order' ? true : o.type === 'cold' ? o.chill >= 0.7 : !o.taken && (o.type !== 'bone' || o.left > 0)));
    const held = p?.type === 'barrel' && game.me.to.x === p.at.x && game.me.to.y === p.at.y;
    const text = held ? 'stay there!' : p ? p.word ?? CUES[p.type] ?? 'get warm!' : glass ? 'don’t strike!' : ice ? 'behind the ice!' : null;
    const [x, y] = centre(position(game.me)), cold = game.perils?.find((o) => o.type === 'cold');
    if (cold?.chill > 0.05) {
      ctx.fillStyle = 'rgba(0,0,0,.7)';
      ctx.fillRect(x - 25, y + 33, 50, 8);
      ctx.fillStyle = cold.chill < 0.7 ? '#59b8ff' : '#e6f7ff';
      ctx.fillRect(x - 23, y + 35, 46 * Math.min(1, cold.chill), 4);
    }
    if (!text) return;
    ctx.font = `800 ${p?.word ? 38 : 25}px "Alegreya Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000';
    ctx.strokeText(text, x, y - 62);
    ctx.fillStyle = p?.word && p.wait <= 0 ? '#ff6b57' : '#ffe14d';
    ctx.fillText(text, x, y - 62);
  }

  // What the liches' towers do to whoever they see.
  function drawBeams(game) {
    const [tx, ty] = centre(position(game.me));
    for (const m of game.monsters) if (m.beam && m.hp > 0 && !game.over) {
      const [x, y] = centre(position(m)), wide = calm.matches ? 1 : 1 + 0.25 * Math.sin(game.time * 30);
      ctx.lineCap = 'round';
      for (const [colour, w] of [['rgba(255,40,30,.35)', 13], ['#ff4a33', 6], ['#fff', 2]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = w * wide;
        ctx.beginPath();
        ctx.moveTo(x, y - 34);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
  }

  function drawZones(game, seen) {
    // The only places left where the light still falls.
    for (const p of game.perils ?? []) drawPeril(game, p);
    for (const { x, y } of game.pools ?? []) drawGlow(...centre({ x, y }), 88, 'holy');
    for (const z of game.zones) {
      const colour = z.look === 'steel' ? '#e0654a' : (LOOKS[z.look] ?? LOOKS.steel)[1]; // grey is lost on snow and on stone
      if (z.hail && z.burning) {
        // Unlike the hero's own, it keeps the red edge for as long as it falls.
        drawWet(hailOf(z), seen);
        ctx.globalAlpha = Math.min(1, z.stays);
        ctx.strokeStyle = '#ff4a33';
        ctx.lineWidth = 2.5;
        ctx.stroke(edgeOf(z));
        ctx.globalAlpha = 1;
        continue;
      }
      if (z.burning && z.pit) { drawPit(z); continue; }
      if (z.burning) { drawEmbers(game, z); continue; }
      const t = 1 - z.left / z.total;
      for (const c of z.cells) {
        ctx.fillStyle = colour;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(c.x * T + 1, c.y * T + 1, T - 2, T - 2);
        ctx.globalAlpha = 0.55;
        const s = (T - 2) * t;
        ctx.fillRect(c.x * T + (T - s) / 2, c.y * T + (T - s) / 2, s, s);
      }
      ctx.lineCap = 'square';
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 5;
      ctx.stroke(edgeOf(z));
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ff4a33';
      ctx.lineWidth = 2.5;
      ctx.stroke(edgeOf(z));
      ctx.lineCap = 'butt';
    }
  }

  // What the hero brings down. The ground under it is tinted but has no red edge:
  // it is no danger to the hero.
  const hailOf = (z) => ({ cells: z.cells, look: z.look, left: z.stays, total: z.lasts ?? HAIL.time });
  const fades = (r) => Math.min(1, r.left / 0.4, (r.total - r.left) / 0.2 + 0.3);
  function drawWet(r, seen) {
    ctx.fillStyle = (LOOKS[r.look] ?? LOOKS.steel)[1];
    ctx.globalAlpha = 0.3 * fades(r);
    for (const { x, y } of r.cells) if (seen(x, y)) ctx.fillRect(x * T, y * T, T, T);
    ctx.globalAlpha = 1;
  }
  // The wind of a hurricane, going round whoever is its eye.
  function drawGale(game, z) {
    if (z.of.under || !isVisible(game, z.of)) return;
    const [cx, cy] = centre(position(z.of)), far = (z.rides + 0.5) * T;
    ctx.lineCap = 'round';
    for (let n = 0; n < 9; n++) {
      const r = far * (0.45 + 0.55 * ((n % 3) / 2)), turn = (calm.matches ? 0 : game.time * (5.5 - (n % 3))) + (Math.floor(n / 3) * Math.PI * 2) / 3 + (n % 3) * 0.7;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.92, 0, turn, turn + 1.1);
      ctx.strokeStyle = 'rgba(24,62,112,.6)'; // or it is lost on snow
      ctx.lineWidth = 6 - (n % 3) * 0.5;
      ctx.stroke();
      ctx.strokeStyle = n % 3 === 1 ? 'rgba(130,200,255,.75)' : 'rgba(235,248,255,.7)';
      ctx.lineWidth = 3 - (n % 3) * 0.5;
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  // Each stone falls on a spot of its own and leaves a small ring there.
  const STONES = 3, FALL = 0.75;
  function drawRain(game, r, seen) {
    const [bright, deep] = LOOKS[r.look] ?? LOOKS.steel, fade = fades(r);
    for (const c of r.cells) {
      if (!seen(c.x, c.y)) continue;
      const [x, y] = centre(c);
      for (let i = 0; i < STONES; i++) {
        const spot = c.x * 7 + c.y * 13 + i * 5 + (r.look === 'fire' ? 3 : 0), // apart from hail on the same cell
          sx = x + ((spot * 17) % 44) - 22, sy = y + ((spot * 29) % 40) - 18;
        const t = calm.matches ? 0.5 : (game.time * 1.7 + ((spot * 37) % 100) / 100) % 1;
        if (t < FALL) {
          const up = (1 - t / FALL) * 70;
          ctx.globalAlpha = 0.9 * fade;
          ctx.strokeStyle = deep;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx + up * 0.25 + 4, sy - up - 16);
          ctx.lineTo(sx + up * 0.25, sy - up);
          ctx.stroke();
          ctx.fillStyle = bright;
          ctx.beginPath();
          ctx.arc(sx + up * 0.25, sy - up, 3.5, 0, 7);
          ctx.fill();
        } else {
          const w = (t - FALL) / (1 - FALL);
          ctx.globalAlpha = 0.8 * fade * (1 - w);
          ctx.strokeStyle = bright;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 3 + w * 8, 2 + w * 4, 0, 0, 7);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // What a blow leaves on the ground: webs, or flames that sink as they go out.
  function drawEmbers(game, z) {
    const [bright, deep] = LOOKS[z.look] ?? LOOKS.steel, fade = Math.min(1, z.stays);
    for (const c of z.cells) {
      const [x, y] = centre(c);
      ctx.globalAlpha = fade;
      if (z.nets) { drawNet(x, y, 25, (c.x * 7 + c.y * 3) % 5); continue; }
      ctx.globalAlpha = 0.4 * fade;
      ctx.fillStyle = deep;
      ctx.fillRect(c.x * T + 1, c.y * T + 1, T - 2, T - 2);
      ctx.fillStyle = bright;
      for (let i = 0; i < 3; i++) {
        const beat = calm.matches ? 0.6 : (game.time * 1.4 + i / 3 + ((c.x * 5 + c.y * 3) % 7) / 7) % 1;
        ctx.globalAlpha = 0.75 * fade * (1 - beat);
        ctx.beginPath();
        ctx.arc(x + (i - 1) * 14, y + 12 - beat * 22, 5 * (1 - beat) + 1.5, 0, 7);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Goods on a shop's floor lie still. What can be picked up bobs.
  function drawLoot(game, l) {
    const hover = calm.matches ? 0 : Math.sin(game.time * 3 + l.x) * 2;
    const colour = l.gold ? '#ffd84d' : auraOf(l.item) === 'gold' ? '#ffcf5a' : auraOf(l.item) === 'silver' ? '#dcebff' : auraOf(l.item) ? '#7cc8ff' : RARITY[rarity(l.item)];
    drawGoods(l.x, l.y, l.gold ? 'gold' : info(l.item).icon, colour, hover);
  }
  function drawGoods(cx, cy, icon, colour, hover = 0) {
    const [x, y] = centre({ x: cx, y: cy });
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 12, 5, 0, 0, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(x - 13, y - 14 + hover);
    ctx.scale(26 / 512, 26 / 512);
    const path = shape(icon);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 60;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.fillStyle = colour;
    ctx.fill(path);
    ctx.restore();
  }

  function drawShot(s) {
    const [x, y] = centre(s.at);
    const big = s.way || s.ball, size = s.ball ? 26 : big ? 21 : 15;
    const [bright, deep] = LOOKS[s.look] ?? LOOKS.arrow;
    if (s.snow) {
      // It grows as it rolls.
      const r = 14 + Math.hypot(s.at.x - s.from.x, s.at.y - s.from.y) * 7;
      ctx.fillStyle = '#f4fbff';
      ctx.strokeStyle = '#6f9cc4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
      ctx.stroke();
      const turn = Math.hypot(s.at.x - s.from.x, s.at.y - s.from.y) * 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.6, turn, turn + 2);
      ctx.stroke();
      return;
    }
    if (s.icon) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.hypot(s.at.x - s.from.x, s.at.y - s.from.y) * 3);
      ctx.scale(30 / 512, 30 / 512);
      ctx.translate(-256, -256);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 50;
      ctx.stroke(shape(s.icon));
      ctx.fillStyle = bright;
      ctx.fill(shape(s.icon));
      ctx.restore();
      return;
    }
    if (s.look === 'arrow') {
      const goal = s.way ? null : position(s.target), a = s.way ? Math.atan2(s.way.y, s.way.x) : Math.atan2(goal.y - s.at.y, goal.x - s.at.x);
      ctx.strokeStyle = bright;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12);
      ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      ctx.stroke();
      return;
    }
    if (s.look === 'net') { drawNet(x, y, 14, calm.matches ? 0 : Math.hypot(s.at.x - s.from.x, s.at.y - s.from.y) * 2); return; }
    const g = ctx.createRadialGradient(x, y, 1, x, y, size);
    g.addColorStop(0, big && s.look === 'fire' ? '#fff3c4' : bright);
    if (big) g.addColorStop(0.25, bright);
    g.addColorStop(0.45, deep);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, 7);
    ctx.fill();
  }

  function drawEffect(e) {
    const t = e.age / e.life;
    if (e.type === 'float') {
      const [x, y] = centre(e);
      const size = e.tone === 'big' ? 24 : e.tone === 'miss' ? 14 : 18;
      ctx.globalAlpha = Math.min(1, 2.5 * (1 - t));
      ctx.font = `700 ${size}px "Alegreya Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      const up = y - 20 - e.lift - (calm.matches ? 0 : t * 26);
      ctx.strokeText(e.text, x, up);
      ctx.fillStyle = TONES[e.tone] ?? '#fff';
      ctx.fillText(e.text, x, up);
    } else if (e.type === 'burst') {
      const [x, y] = centre(e);
      const [bright, deep] = LOOKS[e.look] ?? LOOKS.steel;
      const r = e.radius * T * (0.4 + 0.6 * t);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, bright);
      g.addColorStop(0.6, deep);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (1 - t) * 0.65;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    } else if (e.type === 'blast') {
      const [bright, deep] = LOOKS[e.look] ?? LOOKS.steel;
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.fillStyle = t < 0.3 ? bright : deep;
      for (const c of e.cells) ctx.fillRect(c.x * T, c.y * T, T, T);
    } else if (e.type === 'streak') {
      const [ax, ay] = centre(e.from), [bx, by] = centre(e.to);
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = (LOOKS[e.look] ?? LOOKS.steel)[0];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax + (bx - ax) * t, ay + (by - ay) * t);
      ctx.lineTo(bx, by);
      ctx.stroke();
    } else if (e.type === 'lance') {
      // One arrow as wide as two squares, and the light it draws behind it.
      const [ax, ay] = centre(e.from), [bx, by] = centre(e.to), go = Math.min(1, t * 1.6), a = Math.atan2(by - ay, bx - ax);
      ctx.save();
      ctx.translate(ax + (bx - ax) * go, ay + (by - ay) * go);
      ctx.rotate(a);
      ctx.globalAlpha = Math.min(1, (1 - t) * 2);
      const far = Math.hypot(bx - ax, by - ay) * go, trail = ctx.createLinearGradient(-far, 0, 0, 0);
      trail.addColorStop(0, 'rgba(255,190,70,0)');
      trail.addColorStop(1, 'rgba(255,225,140,.75)');
      ctx.fillStyle = trail;
      ctx.fillRect(-far, -T * 0.7, far, T * 1.4);
      ctx.fillStyle = '#fff6d8';
      ctx.strokeStyle = '#6b3a08';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(T * 0.9, 0);
      ctx.lineTo(-T * 0.1, -T * 0.85);
      ctx.lineTo(T * 0.05, -T * 0.22);
      ctx.lineTo(-T * 1.3, -T * 0.16);
      ctx.lineTo(-T * 1.3, T * 0.16);
      ctx.lineTo(T * 0.05, T * 0.22);
      ctx.lineTo(-T * 0.1, T * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (e.type === 'rise') {
      // The hill comes up out of the ground, and sinks back.
      const [x, y] = centre(e), up = calm.matches ? 1 : Math.min(1, Math.sin(t * Math.PI) * 1.8), size = 3;
      ctx.globalAlpha = Math.min(1, (1 - t) * 3) * 0.85;
      const [sx, sy, w, h] = area.sprites[e.sprite], part = Math.max(1, Math.round(h * up));
      ctx.drawImage(atlas, sx, sy, w, part, x - (w * size) / 2, y + 60 - part * size, w * size, part * size);
    } else if (e.type === 'fan') {
      // Knives fly out all the way round.
      const [x, y] = centre(e), far = (0.5 + e.radius * t) * T;
      ctx.globalAlpha = 1 - t * 0.5;
      for (const [colour, width] of [['#000', 7], ['#fff', 4]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let n = 0; n < 12; n++) {
          const dx = Math.cos((n / 6) * Math.PI), dy = Math.sin((n / 6) * Math.PI);
          ctx.moveTo(x + dx * far, y + dy * far);
          ctx.lineTo(x + dx * (far + 16), y + dy * (far + 16));
        }
        ctx.stroke();
      }
    } else if (e.type === 'swing') {
      const [ax, ay] = centre(e.from), [bx, by] = centre(e.to);
      const a = Math.atan2(by - ay, bx - ax);
      ctx.globalAlpha = 1 - t * 0.6;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(ax, ay, 40, a - 0.8 + t * 1.2, a - 0.2 + t * 1.2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawGlow(x, y, r, look = 'fire') {
    const [bright, deep] = LOOKS[look];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, bright);
    g.addColorStop(0.5, deep);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }

  function drawHealth(m, chosen) {
    const p = position(m), boss = !m.ally && kindOf(m).boss, size = sizeOf(m);
    const w = boss ? 60 : m.snug < 0.95 ? 24 : 38, x = (p.x + 0.5) * T - w / 2, y = (p.y + 1 - size) * T - 12;
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 1, y - 1, w + 2, 6);
    ctx.fillStyle = m.ally ? '#7be08a' : chosen ? '#ff5b45' : '#c23a2b';
    ctx.fillRect(x, y, (w * m.hp) / m.maxHp, 4);
    if (m.ward > 0) { ctx.fillStyle = '#ffd84d'; ctx.fillRect(x, y - 4, w * Math.min(1, (4 * m.ward) / m.maxHp), 3); }
  }

  // Over the hero: health, and whatever their abilities cost, each in four parts, so
  // that a quarter, a half and three quarters can be told at a glance.
  function drawVitals(game) {
    const { hero } = game, p = position(game.me), w = 43, x = Math.round((p.x + 0.5) * T - w / 2), y = Math.round(p.y * T - 17);
    const mana = purse(hero) === 'mp';
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 1, y - 1, w + 2, 12);
    for (const [now, most, colour, empty, top, high] of [
      [hero.hp, hero.maxHp, hero.hp < hero.maxHp * 0.3 ? '#ff5b45' : '#e0402c', '#3b1512', y, 5],
      [mana ? hero.mp : hero.st, mana ? hero.maxMp : hero.maxSt, mana ? '#4d8cf5' : '#e0b034', mana ? '#14264a' : '#3a2e10', y + 6, 4]]) {
      const share = Math.max(0, Math.min(1, now / most));
      for (let n = 0; n < 4; n++) {
        ctx.fillStyle = empty;
        ctx.fillRect(x + n * 11, top, 10, high);
        ctx.fillStyle = colour;
        ctx.fillRect(x + n * 11, top, 10 * Math.max(0, Math.min(1, share * 4 - n)), high);
      }
    }
  }

  // What shows over someone's head: stars for the dazed, a broken sword for whoever is
  // too afraid to strike, and z's for creatures that stand about and have noticed nobody.
  function drawMood(game, m) {
    const mine = m === game.me, kind = m.kind && kindOf(m);
    if (kind && (kind.still || kind.blade || kind.rock)) return;
    const [cx, cy] = centre(position(m)), size = sizeOf(m), x = cx - 5 * size, y = cy + T / 2 - T * size + 5 - (m.aloft ? 8 : 0), t = calm.matches ? 0 : game.time;
    if (m.stun > 0) {
      // Three stars going round, those behind the head smaller.
      const stars = [0, 1, 2].map((n) => t * 5 + (n * Math.PI * 2) / 3).sort((a, b) => Math.sin(a) - Math.sin(b));
      ctx.lineJoin = 'round';
      for (const a of stars) {
        const sx = x + Math.cos(a) * 17 * size, sy = y + Math.sin(a) * 6 * size, r = 5.5 + Math.sin(a) * 1.5;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const turn = -Math.PI / 2 + (i * Math.PI) / 5, far = i % 2 ? r * 0.45 : r;
          ctx.lineTo(sx + Math.cos(turn) * far, sy + Math.sin(turn) * far);
        }
        ctx.closePath();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#ffe14d';
        ctx.fill();
      }
    } else if (kind && !isStone(m) && m.state === 'idle' && !isMoving(m) && kind.swims !== 'only' && ((m.band?.lead ?? m).wait > 0)) {
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      for (let n = 0; n < 3; n++) {
        const rise = calm.matches ? (n + 0.5) / 3 : (t * 0.45 + n / 3 + ((m.home.x * 7 + m.home.y * 3) % 10) / 10) % 1;
        ctx.globalAlpha = Math.min(1, rise * 5, (1 - rise) * 3);
        ctx.font = `800 ${10 + rise * 9}px "Alegreya Sans", system-ui, sans-serif`;
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#000';
        const zx = x + 8 + rise * 15 + Math.sin(rise * 6) * 2, zy = y + 6 - rise * 25;
        ctx.strokeText('z', zx, zy);
        ctx.fillStyle = '#cfe6ff';
        ctx.fillText('z', zx, zy);
      }
      ctx.globalAlpha = 1;
    }
    if (mine && game.hero.status.fear > 0) drawBrokenSword(cx, cy - T / 2 - 34 - (m.stun > 0 ? 8 : 0) + Math.sin(t * 6) * 1.5);
  }
  function drawBrokenSword(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, 7);
    ctx.fillStyle = 'rgba(30,10,45,.9)';
    ctx.fill();
    ctx.strokeStyle = LOOKS.curse[0];
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.rotate(Math.PI / 4);
    const piece = (fill, ...points) => {
      ctx.beginPath();
      points.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    // The hilt with a stump of the blade, and the point that came off, knocked aside.
    piece('#e4edf7', [-2.6, 5], [-2.6, -1], [-0.6, -3.5], [0.6, -0.5], [2.6, -2.5], [2.6, 5]);
    piece('#d9a63a', [-6.5, 4.5], [6.5, 4.5], [6.5, 7.2], [-6.5, 7.2]);
    piece('#8a5a34', [-1.6, 7.2], [1.6, 7.2], [1.6, 12.5], [-1.6, 12.5]);
    ctx.translate(4, -6);
    ctx.rotate(0.6);
    piece('#e4edf7', [-2.6, 2.5], [-2.6, -3.5], [0, -7.5], [2.6, -3.5], [2.6, 1], [0.8, -0.6], [-0.6, 3.2]);
    ctx.restore();
  }

  function drawFolkMark(game, f) {
    if (f.npc.role !== 'bounties' || f.npc.id !== BOUNTIES[landAt(game.me.to.x, game.me.to.y)].giver) return;
    const done = readyQuests(game).length > 0 || prizeReady(game);
    if (game.quest.taken && !done) return;
    const [x, y] = centre(position(f));
    ctx.font = '700 30px "Alegreya Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#000';
    const mark = done ? '?' : '!';
    const up = y - 28 + (calm.matches ? 0 : Math.sin(game.time * 4) * 2);
    ctx.strokeText(mark, x, up);
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(mark, x, up);
  }

  // Canvas pixels to a map cell, as last drawn. Pointing at a creature's body,
  // which stands up out of its cell, counts as pointing at the creature.
  const cellAt = (px, py) => ({
    x: Math.floor((px / view.scale + view.left) / T),
    y: Math.floor((py / view.scale + view.top) / T),
  });
  function creatureAt(game, px, py) {
    const x = (px / view.scale + view.left) / T, y = (py / view.scale + view.top) / T;
    let best = null, near = 1;
    for (const m of [...game.monsters, ...game.folk.filter((f) => f.npc)]) {
      const p = position(m), size = sizeOf(m), d = Math.hypot(p.x + 0.5 - x, p.y + 1 - 0.58 * size - y) / (0.62 * size);
      if (d < near && (m.npc || (alive(m) && isVisible(game, m)))) { best = m; near = d; }
    }
    return best;
  }

  return { draw, handle, cellAt, creatureAt };
}
