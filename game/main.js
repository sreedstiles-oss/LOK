// Connects the page to the game: input, the clock, the panels and saving.

import { joinArt } from './art.js';
import { play, setVolume, wakeAudio } from './audio.js';
import { createRenderer } from './render.js';
import { createHeroes, newId, openAccount } from './heroes.js';
import { fromSave, readLocal, readable, toSave, writeLocal } from './save.js';
import { buttonsOf } from './rules/classes.js';
import { FIRST_LEVEL, LADDER, classOf, createHero, rollStats } from './rules/hero.js';
import { beaten, landLevels } from './rules/hard.js';
import { itemName } from './rules/items.js';
import { actAt, attack, attackNearest, climb, createGame, landOf, nextTarget, quaff, rise, stairHere, swapWeapons, talkTo, update, use } from './rules/sim.js';
import { BOUNTIES, PORTALS, landTitle } from './rules/places.js';
import { createWorld, distance, furnish } from './rules/world.js';
import { createHud } from './ui/hud.js';
import { createMaps } from './ui/map.js';
import { createPanels } from './ui/panels.js';
import { createTitle } from './ui/title.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');

// How fast the world runs when the Pace slider says Normal. The seconds in the
// rules are the world's own, so each takes 1.25 on the clock.
const NORMAL = 0.8;

const KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1], Numpad8: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1], Numpad2: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], Numpad4: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0], Numpad6: [1, 0],
  Numpad7: [-1, -1], Numpad9: [1, -1], Numpad1: [-1, 1], Numpad3: [1, 1],
};
const PANEL_KEYS = { KeyI: 'bag', KeyB: 'bag', KeyC: 'person', KeyM: 'map', KeyJ: 'quest', Escape: 'menu' };
const POTION_KEYS = { KeyQ: 'balm', KeyR: 'elixir', KeyF: 'antidote', KeyT: 'recall' };

const picture = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(`${src} did not load`));
  image.src = src;
});
async function load() {
  const [area, original, own] = await Promise.all([
    fetch('./area/area.json').then((r) => {
      if (!r.ok) throw new Error(`area.json: ${r.status}`);
      return r.json();
    }),
    picture('./area/atlas.png'), picture('./art/sheet.png'),
  ]);
  // Every sheet as one, so that nobody has to ask which a picture is on.
  const atlas = Object.assign(document.createElement('canvas'), { width: original.width, height: original.height + own.height });
  const ctx = atlas.getContext('2d');
  ctx.drawImage(original, 0, 0);
  ctx.drawImage(own, 0, original.height);
  return joinArt(furnish(area, original.height), atlas);
}

function browserStore() {
  try { return localStorage; } catch { return null; }
}

function start(art, revived) {
  const { area, atlas } = art;
  const renderer = createRenderer(canvas, area, atlas);
  const maps = createMaps(area);
  const dpr = () => window.devicePixelRatio || 1;
  // Whole screen pixels per art pixel keep the art crisp.
  const maxZoom = () => Math.ceil(3 * dpr());
  // `pace` was measured from a faster Normal, so what was chosen then no longer counts.
  const { pace: _, ...chosen } = readLocal('kesmai-settings') ?? {};
  const settings = { speed: 1, volume: 0.5, zoom: Math.max(1, Math.round(dpr() * (innerWidth < 700 ? 0.8 : 1))), ...chosen };
  settings.zoom = Math.max(1, Math.min(maxZoom(), Math.round(settings.zoom) || 1));
  setVolume(settings.volume);

  let game = null; // the hero's game, once there is one
  let scene = demo(area); // what is on screen; the empty town behind the first screen
  const heroes = createHeroes(browserStore());

  const hud = createHud($('hud'), art, maps, {
    open: (id) => panels.toggle(id),
    ability: (i) => cast(i),
    attack: () => attackNearest(game),
    quaff: (base) => quaff(game, base),
    climb: () => { if (playing()) climb(game); },
    swap: () => { if (playing()) swapWeapons(game); },
  });
  const panels = createPanels($('panels'), art, maps, {
    settings, maxZoom,
    set(key, value) {
      settings[key] = value;
      if (key === 'volume') setVolume(value);
      writeLocal(settings, 'kesmai-settings');
    },
    closed() { held.clear(); save(); },
    changed() { hud.begin(game); save(true); }, // the hero took up another profession
    toast: (text, big) => hud.toast(text, big),
    sound: play,
    rise() { rise(game); save(true); },
    // Closing the menu has just saved the one who leaves.
    leave() { game = null; scene = demo(area); $('hud').hidden = true; title.show(heroes.list()); },
  });
  const title = createTitle($('panels'), art, {
    onstart: (choice) => begin(createGame(createWorld(area), { ...createHero(choice), id: newId() }), true),
    oncontinue: (data) => begin(restore(data)),
    ondelete(id) { heroes.remove(id); return heroes.list(); },
  });

  // A copy of each hero as they were before levels last came to take more experience.
  function restore(data) {
    const key = `kesmai-before-${LADDER}-${data.hero.id}`;
    if (data.ladder !== LADDER && !readLocal(key)) writeLocal(data, key);
    return fromSave(area, data);
  }

  let lesson = null;
  function begin(next, fresh) {
    game = next;
    scene = next;
    $('hud').hidden = false;
    hud.begin(game);
    panels.begin(game);
    lesson = fresh ? 0 : null;
    if (fresh) hud.toast('The sheriff is looking for help.', `Welcome, ${game.hero.name}`);
    // Heroes from before there was a Hard mode hear of it once.
    const open = Object.keys(BOUNTIES).filter((land) => beaten(game, land));
    if (open.length && !game.hero.toldOfHard) hud.toast(`Lands you’ve beaten can be made harder, for better loot: ${open.map(landTitle).join(', ')}. See Bounties, or any ring.`, 'Hard mode');
    // And those from when bounties came one at a time, once, that they don't now.
    else {
      if (!fresh && !game.hero.toldOfBounties) hud.toast('You now have a land’s whole list at once, and there’s a reward for finishing it. See Bounties.', 'Bounties');
      game.hero.toldOfBounties = true;
    }
    if (open.length) game.hero.toldOfHard = true;
    save(true);
  }

  // A few pointers for a new hero, each until it has been done.
  const touch = matchMedia('(pointer: coarse)').matches;
  const LESSONS = [
    [touch ? 'Press where you want to go, and hold to steer.' : 'Hold WASD or the arrow keys to walk, or press a spot with the mouse.', () => distance(game.me.to, { x: 32, y: 18 }) > 2],
    ['Find the sheriff, in the office behind the gym, east of the square and round to the north. Press the sheriff to talk.', () => game.quest.taken],
    [touch ? 'Press a foe to fight it, or use the buttons below.' : 'Press a foe to fight it, or Space for the nearest. Number keys use your abilities.', () => game.hero.xp > 0 || game.hero.level > FIRST_LEVEL],
  ];
  function teach() {
    while (lesson !== null && lesson < LESSONS.length && LESSONS[lesson][1]()) lesson++;
    if (lesson !== null && lesson >= LESSONS.length) lesson = null;
    hud.guide(lesson === null || panels.open || landOf(game) !== 'kesmai' ? '' : LESSONS[lesson][0]);
  }

  // ---- saving ----

  let sent = 0;
  function save(now) {
    if (!game) return;
    const due = now || Date.now() - sent > 30000;
    if (due) sent = Date.now();
    heroes.keep(toSave(game), due);
  }
  setInterval(save, 5000);
  addEventListener('pagehide', () => save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held.clear(); save(true); } });
  window.claude?.hot?.snapshot?.(() => (game ? { save: toSave(game) } : {}));

  // ---- input ----

  const held = new Set();
  let run = false;
  const playing = () => game && !panels.open && !title.open && !game.over;
  const cast = (i) => {
    const ability = buttonsOf(classOf(game.hero))[i];
    if (ability && playing()) use(game, ability);
  };
  addEventListener('keydown', (e) => {
    wakeAudio();
    run = e.shiftKey;
    if (e.ctrlKey || e.metaKey || e.altKey || !game || title.open) return;
    if (panels.open) {
      if (e.code === 'Escape' || (PANEL_KEYS[e.code] === panels.open && e.target.tagName !== 'INPUT')) { panels.close(); e.preventDefault(); }
      return;
    }
    const digit = /^Digit([1-8])$/.exec(e.code);
    if (KEYS[e.code]) held.add(e.code);
    else if (e.repeat) { if (digit) cast(digit[1] - 1); else if (e.code !== 'Space' && e.code !== 'Tab') return; }
    else if (digit) cast(digit[1] - 1);
    else if (e.code === 'Space') attackNearest(game);
    else if (e.code === 'Tab') nextTarget(game);
    else if (e.code === 'KeyE') greet();
    else if (e.code === 'KeyX') swapWeapons(game);
    else if (POTION_KEYS[e.code]) quaff(game, POTION_KEYS[e.code]);
    else if (PANEL_KEYS[e.code]) panels.show(PANEL_KEYS[e.code]);
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => { run = e.shiftKey; held.delete(e.code); });
  addEventListener('pointerdown', wakeAudio);

  function greet() {
    if (stairHere(game)) { climb(game); return; }
    const ring = PORTALS.find((p) => p.at[0] === game.me.to.x && p.at[1] === game.me.to.y);
    if (ring) { release(); panels.show('portal', ring); return; }
    const far = (f) => Math.hypot(f.npc.front[0] - game.me.to.x, f.npc.front[1] - game.me.to.y);
    const near = game.folk.filter((f) => f.npc).sort((a, b) => far(a) - far(b))[0];
    if (near && distance(near.to, game.me.to) <= 6) talkTo(game, near);
    else hud.say('There’s no one near to talk to.', 'dim');
  }

  // Press to walk, fight or talk; keep holding and the hero follows the pointer.
  let pointer = null;
  let aimed = null;
  let hover = null;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary || !playing()) return;
    document.activeElement?.blur();
    const p = at(e);
    const who = renderer.creatureAt(game, p.x, p.y);
    if (who?.npc) { talkTo(game, who); return; }
    if (who) { attack(game, who); return; }
    canvas.setPointerCapture(e.pointerId);
    pointer = p;
    aimed = renderer.cellAt(p.x, p.y);
    if (actAt(game, aimed) !== 'walk') pointer = null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = at(e);
    if (pointer && e.isPrimary) pointer = p;
    hover = e.pointerType === 'mouse' && playing() ? p : null;
    canvas.style.cursor = hover && renderer.creatureAt(game, p.x, p.y) ? 'pointer' : 'crosshair';
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  const release = () => { pointer = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  addEventListener('blur', () => { held.clear(); run = false; release(); });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    settings.zoom = Math.max(1, Math.min(maxZoom(), settings.zoom - Math.sign(e.deltaY)));
    writeLocal(settings, 'kesmai-settings');
  }, { passive: false });

  const fit = () => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr()));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr()));
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  // ---- what the rules report ----

  function report(e) {
    renderer.handle(e);
    if (!game) return;
    if (e.type === 'log') hud.say(e.text, e.tone, e.tail);
    else if (e.type === 'sound') play(e.name);
    else if (e.type === 'toast') { if (e.title) hud.toast(e.text, e.title); else hud.toast(e.text); }
    else if (e.type === 'ring') hud.toast('You can come back here from other rings.', e.name);
    else if (e.type === 'found') { hud.say(`You pick up: ${itemName(e.item)}.`); if (e.item.base === 'temper') hud.toast('It makes one thing better for good. Use it from your bag.', 'Tempering potion'); }
    else if (e.type === 'level') hud.toast(e.learned.length ? `You learned ${e.learned.join(' and ')}.` : 'You feel stronger.', `Level ${e.level}`);
    else if (e.type === 'talk') { release(); panels.talk(e.npc); }
    else if (e.type === 'portal') { release(); panels.show('portal', e.portal); }
    else if (e.type === 'travel') { release(); held.clear(); if (e.land) hud.toast(`${landLevels(game, e.land)}. ${game.quests[e.land].taken ? 'Welcome back.' : `For work here, see ${BOUNTIES[e.land].call}.`}`, landTitle(e.land)); }
    else if (e.type === 'cast') { release(); held.clear(); } // a finger still on the ground would walk on
    else if (e.type === 'fell') setTimeout(() => { if (game?.over) panels.show('fell', e); }, 900);
    else if (e.type === 'won') { const winner = game; setTimeout(() => { if (game === winner) panels.show('won'); }, 2500); }
  }

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const real = Math.min(0.1, Math.max(0, (now - last) / 1000)); // a hidden tab doesn't catch up
    last = now;
    const waiting = scene === game && (panels.open || title.open);
    const dt = waiting ? 0 : real * NORMAL * (game ? settings.speed : 1);
    let dx = 0, dy = 0;
    if (playing()) {
      if (pointer) {
        const cell = renderer.cellAt(pointer.x, pointer.y);
        if (cell.x !== aimed.x || cell.y !== aimed.y) { aimed = cell; if (!game.world.at(cell.x, cell.y).air && actAt(game, cell) !== 'walk') release(); } // only a press of its own leads into open air
      }
      for (const code of held) { dx += KEYS[code][0]; dy += KEYS[code][1]; }
    }
    // Small steps keep fast fights fair on slow machines.
    for (let left = dt; left > 0; left -= 0.034) update(scene, Math.min(left, 0.034), { dx: Math.sign(dx), dy: Math.sign(dy), run });
    for (const e of scene.events.splice(0)) report(e);
    const covered = game && Object.fromEntries(Object.entries(hud.covered).map(([side, px]) => [side, px * dpr()]));
    renderer.draw(scene, settings.zoom, waiting ? 0 : real, hover && playing() ? renderer.cellAt(hover.x, hover.y) : null, covered || undefined);
    if (game) { hud.update(real); teach(); }
  };
  requestAnimationFrame(frame);

  if (readable(revived?.save)) begin(restore(revived.save));
  else title.show(heroes.list(), true);
  openAccount().then((account) => account && heroes.connect(account))
    .catch((e) => console.warn('The account copies were not read', e))
    .finally(() => title.found(heroes.list()));
  if (location.hash === '#test') window.kesmai = { get game() { return game; }, panels, settings, renderer };
}

// The town with no hero in it, for the first screen.
function demo(area) {
  const game = createGame(createWorld(area), createHero({ name: '', cls: 'fighter', stats: rollStats('fighter') }), { at: [31, 16] });
  game.over = null;
  game.me.sprite = 59;
  return game;
}

load().then((art) => {
  $('loading').remove();
  const hot = window.claude?.hot;
  if (hot?.ready) hot.ready((data) => start(art, data));
  else start(art, hot?.data);
}).catch((error) => {
  console.error(error);
  $('loading').textContent = 'The game didn’t load. Reload the page to try again.';
});
