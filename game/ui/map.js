// The small map in the corner and the large one.

import { BOUNTIES, LEVELS, NPCS, PORTALS, levelAt } from '../rules/places.js';
import { alive } from '../rules/combat.js';
import { currentQuest, isVisible, landOf, openQuests, prizeReady, readyQuests } from '../rules/sim.js';

export function createMaps(area) {
  const colours = area.stacks.map((ids) => {
    const tiles = ids.map((id) => area.tiles[id]);
    if (!tiles.length) return '#000';
    const top = [...tiles].sort((a, b) => b.order - a.order).find((t) => t.solid || t.opensTo || /Tree$|Stairs?/.test(t.name));
    if (top?.opensTo) return '#c8553d';
    if (top && /Town Wall|Counter/.test(top.name)) return '#d9b25a';
    if (top && /Temple Wall/.test(top.name)) return '#e8e8e8';
    if (top && /Wall|Rock|Pillar/.test(top.name)) return '#7f9488';
    return (top ?? tiles.reduce((a, b) => (b.order < a.order ? b : a))).dot;
  });

  function paint(ctx, game, level, s, ox, oy) {
    const { x0, y0, x1, y1 } = LEVELS[level];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const k = game.world.key(x, y);
        if (!game.explored[k]) continue;
        ctx.fillStyle = game.world.found.has(k) ? '#c8553d' : colours[area.cells[y][x]];
        ctx.fillRect(Math.floor(ox + (x - x0) * s), Math.floor(oy + (y - y0) * s), Math.ceil(s), Math.ceil(s));
      }
  }

  function dot(ctx, x, y, r, colour) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.lineWidth = Math.max(1, r / 3);
    ctx.strokeStyle = '#000';
    ctx.stroke();
  }

  function small(canvas, game) {
    const ctx = canvas.getContext('2d');
    const size = canvas.width, s = size / 41;
    const { x: cx, y: cy } = game.me.to;
    const level = levelAt(cx, cy);
    const { x0, y0, x1, y1 } = LEVELS[level];
    ctx.fillStyle = '#0c0f10';
    ctx.fillRect(0, 0, size, size);
    for (let y = Math.max(y0, cy - 20); y <= Math.min(y1, cy + 20); y++)
      for (let x = Math.max(x0, cx - 20); x <= Math.min(x1, cx + 20); x++) {
        const k = game.world.key(x, y);
        if (!game.explored[k]) continue;
        ctx.fillStyle = game.world.found.has(k) ? '#c8553d' : colours[area.cells[y][x]];
        ctx.fillRect(Math.floor((x - cx + 20) * s), Math.floor((y - cy + 20) * s), Math.ceil(s), Math.ceil(s));
      }
    const at = (x, y) => [(x - cx + 20.5) * s, (y - cy + 20.5) * s];
    const near = (x, y) => Math.abs(x - cx) <= 20 && Math.abs(y - cy) <= 20;
    for (const [k] of game.world.stairs) {
      const x = k % game.world.width, y = Math.floor(k / game.world.width);
      if (near(x, y) && levelAt(x, y) === level && game.explored[k]) dot(ctx, ...at(x, y), s * 0.9, '#fff');
    }
    for (const m of game.monsters)
      if (alive(m) && near(m.to.x, m.to.y) && isVisible(game, m)) dot(ctx, ...at(m.to.x, m.to.y), s * 0.8, '#ff4a36');
    const goal = questGoal(game);
    if (goal && levelAt(...goal) === level) {
      // Held at the edge when it is further off.
      const [gx, gy] = [goal[0] - cx, goal[1] - cy];
      const f = Math.min(1, 19 / Math.max(Math.abs(gx), Math.abs(gy), 1));
      dot(ctx, ...at(cx + gx * f, cy + gy * f), s * 1.1, '#ffe14d');
    }
    dot(ctx, ...at(cx, cy), s * 1.1, '#6fd3ff');
  }

  function large(canvas, game, level) {
    const { x0, y0, x1, y1 } = LEVELS[level];
    const s = canvas.width / (x1 - x0 + 1);
    canvas.height = Math.round(s * (y1 - y0 + 1));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0c0f10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    paint(ctx, game, level, s, 0, 0);
    const at = (x, y) => [(x - x0 + 0.5) * s, (y - y0 + 0.5) * s];
    const r = Math.max(4, s * 0.55);
    const placed = [];
    ctx.font = `700 ${Math.max(13, Math.round(canvas.width / 75))}px "Alegreya Sans", system-ui, sans-serif`;
    const label = (text, x, y) => {
      const [px, py] = at(x, y);
      const w = ctx.measureText(text).width, h = 16;
      let lx = Math.min(canvas.width - w - 4, px + r + 4), ly = py + 5;
      for (let i = 0; i < 6 && placed.some((p) => lx < p.x + p.w && lx + w > p.x && Math.abs(ly - p.y) < h); i++) ly += h;
      placed.push({ x: lx, y: ly, w });
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      ctx.strokeText(text, lx, ly);
      ctx.fillStyle = '#fff';
      ctx.fillText(text, lx, ly);
    };
    for (const [k, to] of game.world.stairs) {
      const x = k % game.world.width, y = Math.floor(k / game.world.width);
      if (levelAt(x, y) !== level || !game.explored[k]) continue;
      dot(ctx, ...at(x, y), r * 0.8, '#fff');
      if (level === 'island' || (LEVELS[level].land && levelAt(to.x, to.y) !== level)) label(`To ${LEVELS[levelAt(to.x, to.y)].name.toLowerCase()}`, x, y);
    }
    for (const p of PORTALS) if (levelAt(...p.at) === level && (p.id === 'town' || p.town || game.explored[game.world.key(...p.at)])) { dot(ctx, ...at(...p.at), r, '#59d8ff'); label(p.id === 'town' || p.town ? 'Teleporter' : p.name, ...p.at); }
    for (const n of canvas.width > 900 ? game.folk.flatMap((f) => f.npc ?? []) : []) if (levelAt(...n.at) === level && game.explored[game.world.key(...n.front)]) label(n.name.replace(/^.* the /, '').replace(/^./, (c) => c.toUpperCase()), ...n.at);
    const goal = questGoal(game);
    // The one to follow in yellow, and the rest of the list in brown. Some share a stair.
    const first = currentQuest(game), spots = new Map();
    for (const q of openQuests(game).filter((o) => o !== first && !readyQuests(game).includes(o))) {
      const spot = [q.lair, q.at].find((s) => s && levelAt(...s) === level);
      if (spot) spots.set(spot.join(), [...(spots.get(spot.join()) ?? []), { q, spot }]);
    }
    if (goal && levelAt(...goal) === level) { dot(ctx, ...at(...goal), r * 1.2, '#ffe14d'); label(first?.title ?? 'Bounties', ...goal); spots.delete(goal.join()); }
    for (const there of spots.values()) { const [{ q, spot }] = there; dot(ctx, ...at(...spot), r * 0.9, '#e09a3e'); label(there.length > 1 ? `${there.length} bounties` : q.title, ...spot); }
    const { x, y } = game.me.to;
    if (levelAt(x, y) === level) { dot(ctx, ...at(x, y), r * 1.2, '#6fd3ff'); label('You', x, y); }
  }
  return { small, large };
}

export function questGoal(game) {
  const q = currentQuest(game);
  if (!q && game.quest.taken && !readyQuests(game).length && !prizeReady(game)) return null;
  if (!q) return NPCS.find((n) => n.id === BOUNTIES[landOf(game)].giver).front;
  // Once the hero is on the quarry's own level, the lair itself.
  if (q.lair && levelAt(...q.lair) === levelAt(game.me.to.x, game.me.to.y)) return q.lair;
  return q.at;
}
