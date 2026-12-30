// Act 8, the Final Test: four rooms where a whole company of lords fights as one.
// They wake together, and nothing is won until the last of them is down: whoever
// leaves, or falls, finds all of them whole again. Then the hero is healed, every
// ability is ready, and there is a gem in it. The idea is Reed's, and so is who is in
// which room. ESTIMATE: every number.

import { MONSTERS, RISEN } from './monsters.js';
import { BOSSES, LEVELS, levelAt } from './places.js';
import { distance } from './world.js';

// `lead` can hardly be hurt while one of the others stands. `atOnce` is how many of them
// make a move of their own at the same time, so that there is always somewhere to stand.
const company = (room) => Object.keys(RISEN).filter((id) => RISEN[id].room === room);
export const TRIALS = {
  three: { level: 'trialsummit', kinds: ['hadrec', 'sunniva', 'orm'], stone: true, atOnce: 1, gem: 'summitgem', name: 'The three of the summit',
    wakes: 'The altar hums, and the stone runs off all three of them like water.', again: 'The three climb back onto their stones, whole again.' },
  trolls: { level: 'trialden', kinds: company('trolls'), lead: 'lasttrollking', atOnce: 2, gem: 'trollgem', name: 'The trolls',
    wakes: 'Five heads turn. You know every one of them.', again: 'The trolls get up again, all of them.' },
  grave: { level: 'trialcrypt', kinds: company('grave'), lead: 'lastoverlord', atOnce: 2, gem: 'gravegem', name: 'The dead and the damned',
    wakes: 'Everyone you ever put in the ground is in this room.', again: 'The dead don’t stay down. All of them are back.' },
  wings: { level: 'trialroost', kinds: company('wings'), lead: 'lastlucy', atOnce: 2, gem: 'dragongem', name: 'The dragons',
    wakes: 'Eleven dragons breathe in at the same time.', again: 'The dragons settle down again, every one of them whole.' },
};
export const GEMS = Object.values(TRIALS).map((t) => t.gem);
// On Hard, each room gives another gem. Reed's.
export const hardGem = (gem) => `hard${gem}`;
export const HARD_GEMS = GEMS.map(hardGem);

const nameOf = (kind) => MONSTERS[kind]?.trial;
export const trialOf = (kind) => TRIALS[nameOf(kind)];
export const standing = (game, name) => game.monsters.filter((m) => m.hp > 0 && nameOf(m.kind) === name);
// Those of the summit are stone until someone comes to the altar.
export const isStone = (m) => !!m.kind && m.state === 'idle' && !!trialOf(m.kind)?.stone;
// How much of a blow gets through to whoever leads them.
export const SHIELDED = 0.15;
export const sheltered = (game, m) => trialOf(m.kind)?.lead === m.kind && standing(game, nameOf(m.kind)).length > 1;
// Whether enough of the others are at it already.
export const waits = (game, m) => { const t = trialOf(m.kind); return !!t && standing(game, nameOf(m.kind)).filter((o) => o !== m && o.plan).length >= t.atOnce; };

const say = (game, text, tone = 'bad') => game.events.push({ type: 'log', text, tone });
export const altarOf = (level) => { const l = LEVELS[level]; return l.altar && { x: l.x0 + l.altar[0], y: l.y0 + l.altar[1] }; };

function begin(game, name) {
  const t = TRIALS[name];
  game.trial = { name, fallen: [], since: game.time };
  standing(game, name).forEach((m, i) => {
    Object.assign(m, { state: 'hunt', lost: 0, special: 1.5 + i * 1.3, swing: 0.8 + (i % 4) * 0.4 });
    game.events.push({ type: 'burst', x: m.to.x, y: m.to.y, radius: 1.2, look: MONSTERS[m.kind].magic ?? 'steel' });
  });
  say(game, t.wakes);
  if (t.lead) say(game, `While one of the others stands, your blows hardly touch ${MONSTERS[t.lead].proper ? '' : 'the '}${MONSTERS[t.lead].name}.`);
  game.events.push({ type: 'sound', name: 'roar' });
}
function again(game, name) {
  const t = TRIALS[name], fought = game.trial?.name === name;
  game.trial = null;
  const gone = new Set(standing(game, name));
  game.monsters = game.monsters.filter((m) => !gone.has(m) && !gone.has(m.master));
  game.near = null;
  for (const b of BOSSES) if (nameOf(b.kind) === name) game.spawn(b.kind, { x: b.at[0], y: b.at[1] });
  if (fought && !game.over && levelAt(game.me.to.x, game.me.to.y) === t.level) say(game, t.again, 'dim');
}
// Every moment: wakes them, holds them together, and starts them afresh when it is given up.
export function trials(game) {
  const here = levelAt(game.me.to.x, game.me.to.y);
  if (game.trial) {
    const { name } = game.trial, all = standing(game, name);
    if (here !== TRIALS[name].level || game.over || !all.some((m) => m.state === 'hunt')) again(game, name);
    else for (const m of all) if (m.state !== 'hunt') Object.assign(m, { state: 'hunt', lost: 0, way: null });
    return;
  }
  const name = LEVELS[here].trial;
  if (!name || game.over) return;
  const t = TRIALS[name], all = standing(game, name);
  if (all.length < t.kinds.length) return;
  if (t.stone) {
    if (distance(game.me.to, altarOf(here)) <= 1 && !game.me.shoved) begin(game, name);
    else if (game.told !== name) { game.told = name; game.events.push({ type: 'toast', title: LEVELS[here].name, text: 'Three figures of stone stand round an altar. Step up to it when you’re ready. If you leave, they start afresh.' }); }
  } else if (all.some((m) => m.state === 'hunt')) begin(game, name);
}

// Asked when one of them falls. Null as long as others stand, and then nothing is won yet;
// otherwise all who fell in this fight, the last one too.
export function fellWith(game, m) {
  const name = nameOf(m.kind), left = standing(game, name).filter((o) => o !== m);
  const { kind, home, hard } = m;
  if (left.length) {
    ((game.trial ??= { name, fallen: [], since: game.time }).fallen).push({ kind, home, hard });
    return null;
  }
  const before = game.trial?.name === name ? game.trial.fallen : [];
  game.trial = null;
  return [...before.map((f) => ({ ...f, to: { ...m.to } })), m];
}
