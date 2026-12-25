// What stays on screen while playing.

import { alive, kindOf, purse } from '../rules/combat.js';
import { classOf, gateOf, setOf, xpFor } from '../rules/hero.js';
import { POTIONS, info, itemName, rarity } from '../rules/items.js';
import { currentQuest, isVisible, landOf, questReady, stairHere } from '../rules/sim.js';
import { BOUNTIES, LEVELS, levelAt } from '../rules/places.js';
import { el, icon, number, sprite } from './dom.js';

const STATUS = {
  poison: 'Poisoned', slow: 'Slowed', net: 'Netted', strength: 'Strength', light: 'Light', balm: 'Healing', ward: 'Shielded', focus: 'Focus', hidden: 'Hidden',
  venom: 'Venom', speed: 'Speed', shield: 'Shield', feather: 'Feather fall',
};
const BAD = new Set(['poison', 'slow', 'net']);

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
  const status = el('div', { class: 'status' });
  const plate = el('section', { class: 'plate', 'aria-label': 'Your hero' }, face,
    el('div', { class: 'vitals' }, el('div', { class: 'who' }, name, rank), hp.node, mp.node, st.node, xp.node), status);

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
  root.append(pain, plate, foe, corner, el('div', { class: 'bottom' }, log, belt, doors), toasts, hint);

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

  function begin(next) {
    game = next;
    const { hero } = game;
    face.replaceChildren(sprite(art, classOf(hero).sprites[hero.body], 1));
    log.replaceChildren();
    status.replaceChildren();
    mp.node.hidden = classOf(hero).pool !== 'mana';
    slots = classOf(hero).abilities.map((a, i) => ({ a, ...slot(String(i + 1), a.icon, a.name, () => act.ability(i), {
      title: `${a.name}: ${a.text}${a.cost ? ` Costs ${a.cost} ${classOf(hero).pool}.` : ''}` }) }));
    const potions = [['balm', 'Q', 'balm', `Balm. ${POTIONS.balm.text}`], ['elixir', 'R', 'manapotion', `Elixir. ${POTIONS.elixir.text}`], ['antidote', 'F', 'herb', 'Mugwort, cures poison and breaks nets'], ['recall', 'T', 'recall', 'Recall ring, to town and back']]
      .map(([base, key, pic, label]) => ({ base, ...slot(key, pic, label, () => act.quaff(base), { class: POTIONS[base] ? `potion ${base}` : 'small' }) }));
    // Holds its place while hidden, so nothing moves when it comes and goes.
    const stair = slot('E', 'stairs', 'Take the stair', () => act.climb(), { class: 'stair' });
    // Both weapon sets side by side, the one in use lit up. A tap anywhere on it swaps them.
    const sets = [1, 2].map((set) => ({ set, node: el('span', { class: 'set' }), held: undefined }));
    const swap = { sets, node: el('button', { class: 'slot swap', title: 'Swap weapon sets (X)', ...press(() => act.swap()) }, sets.map((s) => s.node), el('kbd', {}, 'X')) };
    belt.replaceChildren(
      el('div', { class: 'row' }, slot('Space', 'attack', 'Attack the nearest foe', () => act.attack(), { class: 'main' }).node, slots.map((s) => s.node)),
      el('div', { class: 'row' }, stair.node, swap.node, potions.map((p) => p.node)));
    belt.potions = potions;
    belt.swap = swap;
    belt.stair = stair;
  }

  function drawSwap({ sets, node }) {
    const { hero } = game;
    let stale = false;
    for (const s of sets) {
      const item = setOf(hero, s.set).weapon ?? setOf(hero, s.set).shield ?? null, on = s.set === hero.set;
      if (s.held === item && s.on === on) continue;
      Object.assign(s, { held: item, on });
      stale = true;
      const b = item && info(item);
      s.node.className = `set ${on ? 'on' : ''} ${item ? rarity(item) : 'none'}`;
      s.node.replaceChildren(el('b', {}, String(s.set)), item ? icon(b.icon) : hero.cls === 'martial' ? icon('flurry') : '', el('small', {}, b?.silver ? 'Silver' : item?.plus ? `+${item.plus}` : item || hero.cls === 'martial' ? '' : 'Empty'));
    }
    if (!stale) return;
    const name = ({ held }) => (held ? itemName(held) : 'nothing');
    node.setAttribute('aria-label', `Swap weapons. Set ${hero.set} is in use: ${name(sets[hero.set - 1])}. Set ${3 - hero.set}: ${name(sets[2 - hero.set])}`);
  }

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

  let slow = 0;
  function update(dt) {
    const { hero } = game;
    set(hp, hero.hp, hero.maxHp);
    if (hero.maxMp) set(mp, hero.mp, hero.maxMp);
    set(st, hero.st, hero.maxSt, '');
    set(xp, hero.xp, xpFor(hero.level), '');
    hp.node.classList.toggle('low', hero.hp < hero.maxHp * 0.3);
    pain.style.opacity = hero.hp < hero.maxHp * 0.3 && !game.over ? 0.75 : 0;
    const pool = purse(hero), gate = gateOf(hero);
    for (const { a, node, shade, count } of slots) {
      const locked = gate.now < a.level, left = hero.cooldowns[a.id] ?? 0;
      node.classList.toggle('locked', locked);
      node.classList.toggle('dry', !locked && hero[pool] < a.cost);
      shade.style.transform = `scaleY(${locked ? 0 : left / a.cooldown})`;
      write(count, locked ? `${classOf(hero).gate ? 'Skill' : 'Lv'} ${a.level}` : left > 0.95 ? String(Math.ceil(left)) : '');
    }
    for (const p of belt.potions) {
      if (POTIONS[p.base]) {
        const left = hero.cooldowns[p.base] ?? 0;
        write(p.count, left > 0 ? String(Math.ceil(left)) : '');
        p.shade.style.transform = `scaleY(${left / POTIONS[p.base].cooldown})`;
        continue;
      }
      const n = hero.bag.find((i) => i.base === p.base)?.qty ?? 0;
      write(p.count, String(n));
      p.node.classList.toggle('dry', !n);
    }
    drawSwap(belt.swap);
    const stair = stairHere(game);
    belt.stair.node.classList.toggle('away', !stair);
    if (stair) {
      write(belt.stair.count, stair.way === 'up' ? 'Go up' : 'Go down');
      belt.stair.node.setAttribute('aria-label', `${belt.stair.count.textContent} to ${LEVELS[levelAt(stair.x, stair.y)].name.toLowerCase()}`);
    }
    const m = alive(game.target) && isVisible(game, game.target) ? game.target : null;
    foe.hidden = !m;
    if (m) {
      const k = kindOf(m);
      write(foeName, `${k.name.replace(/^./, (c) => c.toUpperCase())}, level ${k.level}${m.stun > 0 ? ' (stunned)' : ''}`);
      foeName.className = k.level > hero.level + 3 ? 'deadly' : '';
      set(foeHp, m.hp, m.maxHp);
    }

    slow -= dt;
    if (slow > 0) return;
    slow = 0.2;
    measure();
    write(name, hero.name);
    write(rank, `Level ${hero.level} ${classOf(hero).name.toLowerCase()}`);
    write(place, LEVELS[levelAt(game.me.to.x, game.me.to.y)].name);
    write(gold, `${number(hero.gold)} gold`);
    maps.small(chart, game);
    const active = Object.entries(hero.status).filter(([, t]) => t > 0).map(([k, t]) => ({ k, text: k === 'ward' ? `Shielded ${hero.ward}` : `${STATUS[k]} ${t > 60 ? `${Math.ceil(t / 60)}m` : `${Math.ceil(t)}s`}` }));
    if (game.me.stun > 0) active.unshift({ k: 'poison', text: 'Stunned' });
    if (game.world.at(game.me.to.x, game.me.to.y).water) active.push({ k: hero.st < 30 ? 'poison' : 'swim', text: hero.st < 30 ? 'Tiring: get to land' : 'Swimming' });
    const sum = active.map((s) => s.text).join();
    if (status.dataset.sum !== sum) {
      status.dataset.sum = sum;
      status.replaceChildren(...active.map((s) => el('span', { class: BAD.has(s.k) ? 'bad' : '' }, s.text)));
    }
    const q = currentQuest(game);
    quest.hidden = !q;
    if (q) {
      write(quest, !game.quest.taken ? `See ${BOUNTIES[landOf(game)].call} for a bounty` : questReady(game) ? `${q.title}: done. See ${BOUNTIES[landOf(game)].call}` : `${q.title}${q.count > 1 ? `: ${game.quest.count} of ${q.count}` : ''}. ${q.where}.`);
    }
  }

  function say(text, tone = '') {
    const line = el('p', { class: tone }, text);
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
