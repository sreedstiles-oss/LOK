// What stays on screen while playing.

import { PHYSICAL, alive, costOf, kindOf, purse } from '../rules/combat.js';
import { CREATURES, countOf, spellReady } from '../rules/allies.js';
import { fallenOf, petsOf } from '../rules/hunter.js';
import { classOf, gateOf, setOf, xpFor } from '../rules/hero.js';
import { buttonsOf, forThumb } from '../rules/classes.js';
import { POTIONS, info, itemName } from '../rules/items.js';
import { quarry } from '../rules/monsters.js';
import { currentQuest, isVisible, landOf, prizeReady, readyQuests, shutStair, stairHere, tally } from '../rules/sim.js';
import { BOUNTIES, LEVELS, levelAt, placeTitle } from '../rules/places.js';
import { el, icon, number, sprite } from './dom.js';

const STATUS = {
  reflex: 'Quick reflexes', regen: 'Regenerating',
  poison: 'Poisoned', slow: 'Slowed', drag: 'Slowed', net: 'Netted', fear: 'Disarmed by fear', strength: 'Strength', light: 'Light', balm: 'Healing', refresh: 'Refresh', ward: 'Shielded', brace: 'Braced', cry: 'War cry', focus: 'Focus', hidden: 'Hidden', riposte: 'Riposte',
  venom: 'Poisoned weapon', speed: 'Speed', shield: 'Shield', immune: 'Resistant',
  blessfire: 'Fire/ice blessing', blessdeath: 'Death/lightning blessing', blessstun: 'Stun blessing', blesspoison: 'Poison blessing',
};
const BAD = new Set(['poison', 'slow', 'drag', 'net', 'fear']);

export function createHud(root, art, maps, act) {
  let game = null;
  let slots = [];
  const bar = (cls, label) => {
    const fill = el('i'), text = el('span');
    return { fill, text, node: el('div', { class: `bar ${cls}`, 'aria-label': label }, fill, text) };
  };
  const set = (b, now, max, text) => {
    b.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, now / max))})`;
    const t = text ?? `${number(Math.ceil(now))} / ${number(max)}`;
    if (b.text.textContent !== t) b.text.textContent = t;
  };
  const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  const face = el('div', { class: 'face' });
  const name = el('strong'), rank = el('span', { class: 'rank' });
  const hp = bar('hp', 'Health'), mp = bar('mp', 'Mana'), st = bar('st', 'Stamina'), xp = bar('xp', 'Experience');
  // A hunter's animals: their health, or how far the call for one that fell has come.
  const pets = [bar('pet', 'Pet'), bar('pet', 'Pet')], herd = el('div', { class: 'herd', hidden: true }, pets.map((b) => b.node));
  const status = el('div', { class: 'status' });
  const plate = el('section', { class: 'plate', 'aria-label': 'Your hero' }, face,
    el('div', { class: 'vitals' }, el('div', { class: 'who' }, name, rank), hp.node, mp.node, st.node, xp.node), herd, status);

  const foeName = el('strong'), foeHp = bar('hp', 'Target’s health');
  const foe = el('section', { class: 'foe', hidden: true, 'aria-label': 'Your target' }, foeName, foeHp.node);

  const chart = el('canvas', { width: 246, height: 246, 'aria-label': 'Map of what is near you' });
  const place = el('strong'), gold = el('span', { class: 'gold' });
  const quest = el('button', { class: 'tracker', onclick: () => act.open('quest') });
  const corner = el('section', { class: 'corner' },
    el('button', { class: 'chart', onclick: () => act.open('map'), 'aria-label': 'Open the map' }, chart), el('div', { class: 'where' }, place, gold), quest);

  const log = el('div', { class: 'log', role: 'log', 'aria-live': 'polite' });
  const belt = el('div', { class: 'belt' });
  const doors = el('nav', { class: 'doors', 'aria-label': 'Panels' },
    ...[['bag', 'Bag', 'I'], ['person', 'Hero', 'C'], ['map', 'Map', 'M'], ['quest', 'Bounties', 'J'], ['menu', 'Menu', 'Esc']].map(([id, label, key]) =>
      el('button', { onclick: () => act.open(id), title: `${label} (${key})`, 'aria-label': label }, icon(id), el('kbd', {}, key))));
  const toasts = el('div', { class: 'toasts', role: 'status' });
  const hint = el('p', { class: 'hint', hidden: true });
  const pain = el('div', { class: 'pain' });
  root.append(pain, plate, foe, corner, el('div', { class: 'bottom' }, log, belt, doors), hint);
  document.body.append(toasts); // over the panels, which refuse things too

  // These act the moment they are touched. A tap by a second finger, while the
  // first one is walking, never becomes a click on a phone.
  const press = (act) => ({
    onpointerdown: (e) => { if (!e.button) act(); },
    onclick: (e) => { if (!e.detail) act(); }, // the keyboard
  });

  function slot(key, iconName, label, onclick, extra = {}) {
    const shade = el('i', { class: 'shade' }), count = el('span', { class: 'count' });
    const node = el('button', { class: `slot ${extra.class ?? ''}`, title: extra.title ?? label, 'aria-label': label, ...press(onclick) }, icon(iconName), shade, count, el('kbd', {}, key));
    return { node, shade, count };
  }

  const aboutOf = (hero, a) => `${a.name}: ${a.text}${a.cost ? ` Costs ${costOf(hero, a)} ${classOf(hero).pool}.` : ''}`;
  function begin(next) {
    game = next;
    const { hero } = game;
    face.replaceChildren(sprite(art, classOf(hero).sprites[hero.body], 1));
    log.replaceChildren();
    status.replaceChildren();
    mp.node.hidden = classOf(hero).pool !== 'mana';
    slots = buttonsOf(classOf(hero)).map((a, i, all) => ({ a, ...slot(String(i + 1), a.icon, a.name, () => act.ability(i), {
      class: forThumb(a) && !forThumb(all[i - 1]) ? 'thumb' : '',
      title: aboutOf(hero, a) }) }));
    const potions = [['balm', 'Q', 'balm', `Balm. ${POTIONS.balm.text}`], ['elixir', 'R', 'manapotion', `Elixir. ${POTIONS.elixir.text}`], ['antidote', 'F', 'herb', 'Mugwort, cures poison, breaks nets, and keeps both off for 3 seconds'], ['recall', 'T', 'recall', 'Recall ring, to town and back. Takes 5 seconds, and any attack or damage breaks it off']]
      .map(([base, key, pic, label]) => ({ base, ...slot(key, pic, label, () => act.quaff(base), { class: POTIONS[base] ? `potion ${base}` : 'small' }) }));
    // Holds its place while hidden, so nothing moves when it comes and goes.
    const stair = slot('E', 'stairs', 'Take the stair', () => act.climb(), { class: 'stair' });
    // Shows the weapon in use and the number of its set.
    const swap = slot('X', 'attack', 'Swap weapon sets', () => act.swap(), { class: 'small swap', title: 'Swap weapon sets (X)' });
    belt.replaceChildren(
      el('div', { class: 'row' }, slot('Space', 'attack', 'Attack the nearest foe', () => act.attack(), { class: 'main' }).node, slots.map((s) => s.node)),
      el('div', { class: 'row' }, stair.node, potions.map((p) => p.node), swap.node));
    belt.potions = potions;
    belt.swap = swap;
    belt.stair = stair;
  }

  function drawSwap(swap) {
    const { hero } = game;
    const [now, other] = [hero.set, 3 - hero.set].map((set) => setOf(hero, set)).map((held) => held.weapon ?? held.shield);
    if (swap.set === hero.set && swap.now === now && swap.other === other) return;
    Object.assign(swap, { set: hero.set, now, other });
    swap.node.querySelector('.icon').replaceWith(icon(now ? info(now).icon : 'flurry'));
    swap.node.classList.toggle('second', hero.set === 2);
    write(swap.count, String(hero.set));
    const name = (item) => (item ? itemName(item) : 'nothing');
    swap.node.setAttribute('aria-label', `Swap weapons. Set ${hero.set} is in use: ${name(now)}. Set ${3 - hero.set}: ${name(other)}`);
  }

  const secondsOf = (call) => Math.ceil(call.left * 1.25 - 1e-6); // on the clock, at the normal pace

  // How far the controls reach in from each side of the screen, in CSS pixels.
  const covered = { top: 0, right: 0, bottom: 0, left: 0 };
  function measure() {
    const { innerWidth: w, innerHeight: h } = window;
    const box = corner.getBoundingClientRect();
    // The map in the corner counts for the side where it costs less. A target's
    // panel counts even while there is none, or the view would jump.
    const high = box.bottom / h < (w - box.left) / w;
    covered.top = Math.max(plate.getBoundingClientRect().bottom, parseFloat(getComputedStyle(foe).top) + 54, high ? box.bottom : 0) + 6;
    covered.right = high ? 0 : w - box.left + 6;
    covered.bottom = h - Math.min(...[...belt.querySelectorAll('.slot')].map((s) => s.getBoundingClientRect().top)) + 6;
  }

  function drawPets() {
    const { hero } = game, ids = hero.cls === 'hunter' ? petsOf(hero.level) : [];
    herd.hidden = !ids.length;
    ids.forEach((id, i) => {
      const { name } = CREATURES[id], a = game.allies.find((o) => o.ally === id), b = pets[i];
      const call = !a && game.casting?.pets ? game.casting : null;
      if (a) set(b, a.hp, a.maxHp, name);
      else set(b, call ? call.total - call.left : 0, call?.total ?? 1, call ? `${name} ${secondsOf(call)}s` : `${name}: down`);
      b.node.classList.toggle('low', !!a && a.hp < a.maxHp * 0.3);
      b.node.classList.toggle('away', !a);
      b.node.classList.toggle('call', !!call);
      const label = a ? `${name}, ${Math.ceil((a.hp / a.maxHp) * 10) * 10}% health` : call ? `${name}, coming back` : `${name}, down`;
      if (b.node.getAttribute('aria-label') !== label) b.node.setAttribute('aria-label', label);
    });
  }

  let slow = 0;
  function update(dt) {
    const { hero } = game;
    set(hp, hero.hp, hero.maxHp);
    if (hero.maxMp) set(mp, hero.mp, hero.maxMp);
    set(st, hero.st, hero.maxSt, '');
    set(xp, hero.xp, xpFor(hero.level), '');
    hp.node.classList.toggle('low', hero.hp < hero.maxHp * 0.3);
    drawPets();
    const down = fallenOf(game).length > 0;
    pain.style.opacity = hero.hp < hero.maxHp * 0.3 && !game.over ? 0.75 : 0;
    const pool = purse(hero), gate = gateOf(hero), spell = hero.cls === 'summoner' ? spellReady(game) : null;
    for (const { a, node, shade, count } of slots) {
      const locked = gate.now < a.level, left = hero.cooldowns[a.id] ?? 0;
      node.classList.toggle('locked', locked);
      if (a.cost && node.dataset.cost !== String(costOf(hero, a))) { node.dataset.cost = costOf(hero, a); node.title = aboutOf(hero, a); }
      const afraid = hero.status.fear > 0 && PHYSICAL.has(a.kind);
      node.classList.toggle('dry', !locked && (afraid || hero[pool] < costOf(hero, a)));
      shade.style.transform = `scaleY(${locked ? 0 : Math.min(1, left / a.cooldown)})`;
      // A switch shows which way it is set.
      const on = a.kind === 'leap' && !locked && !hero.leapOff;
      if (a.kind === 'leap') {
        node.classList.toggle('out', on);
        node.classList.toggle('dry', !locked && (afraid || hero.leapOff || hero[pool] < costOf(hero, a)));
        if (node.getAttribute('aria-pressed') !== String(on)) node.setAttribute('aria-pressed', String(on));
      }
      if (a.kind === 'callback') { node.classList.toggle('ready', down); node.classList.toggle('dry', !down); }
      // How many of a spirit are there, and which spell they make together.
      const there = a.kind === 'call' ? countOf(game, a.id) : 0;
      if (a.kind === 'call') node.classList.toggle('out', there > 0);
      if (a.kind === 'unite') {
        node.classList.toggle('dry', locked || !spell || hero[pool] < costOf(hero, a));
        node.classList.toggle('ready', !!spell);
        const now = spell?.icon ?? a.icon;
        if (node.dataset.icon !== now) {
          node.dataset.icon = now;
          node.querySelector('.icon').replaceWith(icon(now));
          node.setAttribute('aria-label', spell ? `Unite: ${spell.name}, ${spell.text}` : a.name);
          node.title = spell ? `${spell.name}: ${spell.text}` : a.text;
        }
      }
      write(count, there ? String(there) : locked ? `${classOf(hero).gate ? 'Skill' : 'Lv'} ${a.level}` : left > 0.95 ? String(Math.ceil(left)) : a.kind === 'leap' ? (on ? 'On' : 'Off') : '');
    }
    for (const p of belt.potions) {
      if (POTIONS[p.base]) {
        const left = hero.cooldowns[p.base] ?? 0;
        write(p.count, left > 0 ? String(Math.ceil(left)) : '');
        p.shade.style.transform = `scaleY(${left / POTIONS[p.base].cooldown})`;
        continue;
      }
      const n = hero.bag.find((i) => i.base === p.base)?.qty ?? 0;
      const cast = p.base === 'recall' && !game.casting?.pets ? game.casting : null;
      write(p.count, cast ? String(Math.ceil((cast.left / cast.total) * 5)) : String(n));
      p.shade.style.transform = `scaleY(${cast ? cast.left / cast.total : 0})`;
      p.node.classList.toggle('ready', !!cast);
      p.node.classList.toggle('dry', !n);
    }
    drawSwap(belt.swap);
    const stair = stairHere(game);
    belt.stair.node.classList.toggle('away', !stair);
    if (stair) {
      write(belt.stair.count, shutStair(game, game.me.to) ? 'Shut' : stair.way === 'up' ? 'Go up' : 'Go down');
      belt.stair.node.setAttribute('aria-label', `${belt.stair.count.textContent} to ${LEVELS[levelAt(stair.x, stair.y)].name.toLowerCase()}`);
    }
    const m = alive(game.target) && isVisible(game, game.target) ? game.target : null;
    foe.hidden = !m;
    if (m) {
      const k = kindOf(m);
      write(foeName, `${k.name.replace(/^./, (c) => c.toUpperCase())}, level ${k.level}${k.hard && k.boss ? ', hard' : ''}${m.open > 0 ? ' (open!)' : m.stun > 0 ? ' (stunned)' : m.shut ? ' (blows glance off)' : m.ward > 0 ? ` (shield ${m.ward})` : ''}`);
      foeName.className = k.level > hero.level + 3 ? 'deadly' : '';
      set(foeHp, m.hp, m.maxHp);
    }

    slow -= dt;
    if (slow > 0) return;
    slow = 0.2;
    measure();
    write(name, hero.name);
    write(rank, `Level ${hero.level} ${classOf(hero).name.toLowerCase()}`);
    write(place, `${placeTitle(levelAt(game.me.to.x, game.me.to.y))}${game.hard[landOf(game)] ? ' · Hard' : ''}`);
    write(gold, `${number(hero.gold)} gold`);
    maps.small(chart, game);
    const active = Object.entries(hero.status).filter(([k, t]) => t > 0 && !(k === 'drag' && hero.status.slow > 0)).map(([k, t]) => ({ k, text: k === 'ward' ? `Shielded ${hero.ward}` : k === 'hidden' ? STATUS.hidden : k === 'venom' ? `Coated: ${hero.coats} left` : `${STATUS[k]} ${t > 60 ? `${Math.ceil(t / 60)}m` : `${Math.ceil(t)}s`}` }));
    const makes = hero.cls === 'summoner' && spellReady(game);
    if (makes) active.unshift({ k: 'spell', text: `Unite: ${makes.name}` });
    if (game.casting && !game.casting.pets) active.unshift({ k: 'recall', text: `Recall ${Math.ceil((game.casting.left / game.casting.total) * 5)}s` });
    if (game.me.stun > 0) active.unshift({ k: 'poison', text: 'Stunned' });
    if (game.world.at(game.me.to.x, game.me.to.y).water) active.push({ k: hero.st < 30 ? 'poison' : 'swim', text: hero.st < 30 ? 'Tiring: get to land' : 'Swimming' });
    const sum = active.map((s) => s.text).join();
    if (status.dataset.sum !== sum) {
      status.dataset.sum = sum;
      status.replaceChildren(...active.map((s) => el('span', { class: BAD.has(s.k) ? 'bad' : '' }, s.text)));
    }
    const q = currentQuest(game), done = readyQuests(game).length, { call } = BOUNTIES[landOf(game)];
    const lines = [
      q && `${q.title}${q.count > 1 ? `: ${tally(game, landOf(game), q)} of ${quarry(q)}` : ''}. ${q.where}.`,
      !game.quest.taken ? `See ${call} for bounties` : prizeReady(game) ? `Every bounty done. See ${call} for your reward` : done > 0 && `${done} done: see ${call}`,
    ].filter(Boolean);
    quest.hidden = !lines.length;
    write(quest, lines.join(' '));
  }

  // A line with a `tail` stays on one row: the text is cut short if it must be, the tail never.
  function say(text, tone = '', tail = '') {
    const line = tail ? el('p', { class: `tailed ${tone}` }, el('span', {}, text), ` ${tail}`) : el('p', { class: tone }, text);
    log.append(line);
    while (log.children.length > 30) log.firstChild.remove();
    setTimeout(() => line.classList.add('old'), 7000);
  }
  function toast(text, big = '') {
    const node = el('div', { class: big ? 'toast big' : 'toast' }, big ? el('strong', {}, big) : null, text);
    if (big) for (const old of [...toasts.querySelectorAll('.big')]) old.remove();
    toasts.append(node);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(() => node.remove(), big ? 4500 : 3500);
  }
  function guide(text) {
    hint.hidden = !text;
    if (text) write(hint, text);
  }
  return { begin, update, say, toast, guide, covered };
}
