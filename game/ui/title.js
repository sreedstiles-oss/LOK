// The first screen: carry on with a hero, or make one.

import { CLASSES, SKILLS, STATS } from '../rules/classes.js';
import { FIRST_LEVEL, rollStats } from '../rules/hero.js';
import { el, icon, sprite } from './dom.js';

export function createTitle(root, art, { onstart, oncontinue }) {
  const page = el('div', { class: 'title', hidden: true });
  root.append(page);
  let cls = 'fighter', body = 0, name = '', stats = null, saved = null, making = false;
  const rolls = {};

  function draw() {
    stats = rolls[cls] ??= rollStats(cls);
    const c = CLASSES[cls];
    const heading = el('header', {}, el('h1', {}, 'Legends of Kesmai'), el('p', {}, 'One hero, one island, and the halls beneath it.'));
    if (saved && !making) {
      const h = saved.hero;
      page.replaceChildren(el('div', { class: 'board small' }, heading,
        el('div', { class: 'portrait' }, sprite(art, CLASSES[h.cls].sprites[h.body], 2), el('p', {}, el('strong', {}, h.name), el('br'), `Level ${h.level} ${CLASSES[h.cls].name.toLowerCase()}`)),
        el('div', { class: 'actions' }, el('button', { class: 'action main', onclick: () => { hide(); oncontinue(saved); } }, 'Carry on'), el('button', { class: 'action', onclick: () => { making = true; draw(); } }, 'Make a new hero'))));
      page.querySelector('.main').focus({ preventScroll: true });
      return;
    }
    const field = el('input', { id: 'hero-name', maxlength: '16', autocomplete: 'off', spellcheck: 'false', placeholder: 'Name your hero', value: name, oninput: (e) => { name = e.target.value; } });
    page.replaceChildren(el('form', { class: 'board', onsubmit: (e) => { e.preventDefault(); hide(); onstart({ name: name.trim() || 'Adventurer', cls, body, stats }); } }, heading,
      el('div', { class: 'classes', role: 'group', 'aria-label': 'Profession' }, Object.entries(CLASSES).filter(([, k]) => !k.earned).map(([id, k]) =>
        el('button', { type: 'button', class: id === cls ? 'on' : '', 'aria-pressed': String(id === cls), onclick: () => { cls = id; draw(); } }, sprite(art, k.sprites[body], 1), k.name))),
      el('div', { class: 'choice' },
        el('div', {}, el('p', { class: 'about' }, c.text),
          el('ul', { class: 'learns' }, c.abilities.map((a) => el('li', { title: a.text }, icon(a.icon), el('span', {}, a.name, el('small', {}, a.level <= (c.gate ? c.start[c.gate] : FIRST_LEVEL) ? 'from the start' : `${c.gate ? SKILLS[c.gate].toLowerCase() : 'level'} ${a.level}`)))))),
        el('div', {},
          el('dl', { class: 'stats' }, Object.entries(STATS).map(([k, label]) => el('div', { class: k === c.main ? 'main' : '' }, el('dt', {}, label), el('dd', {}, String(stats[k]))))),
          el('button', { type: 'button', class: 'action', onclick: () => { rolls[cls] = rollStats(cls); draw(); } }, 'Roll again'))),
      el('div', { class: 'begin' },
        el('label', { for: 'hero-name', class: 'hush' }, 'Name'), field,
        el('button', { type: 'button', class: 'action', onclick: () => { body = 1 - body; draw(); } }, 'Change look'),
        el('button', { class: 'action main' }, 'Enter Kesmai'))));
  }
  function show(save) { saved = save; making = !save; page.hidden = false; draw(); }
  function hide() { page.hidden = true; document.activeElement?.blur(); }
  return { show, hide, get open() { return !page.hidden; }, offer(save) { if (!page.hidden && !making) { saved = save; draw(); } else if (!page.hidden && !saved && !name) show(save); } };
}
