// The first screen: carry on with one of the heroes, or make another.

import { CLASSES, SKILLS, STATS } from '../rules/classes.js';
import { FIRST_LEVEL, rollStats } from '../rules/hero.js';
import { placeTitle, levelAt } from '../rules/places.js';
import { el, icon, sprite } from './dom.js';

export function createTitle(root, art, { onstart, oncontinue, ondelete }) {
  const page = el('div', { class: 'title', hidden: true });
  root.append(page);
  let cls = 'fighter', body = 0, name = '', stats = null, making = false;
  let heroes = [], doomed = null, looking = false; // `doomed` is the one about to be deleted, once that is confirmed
  const rolls = {};

  function draw() {
    stats = rolls[cls] ??= rollStats(cls);
    const c = CLASSES[cls];
    const heading = el('header', {}, el('h1', {}, 'Legends of Kesmai'), el('p', {}, 'An island, and the halls beneath it.'));
    if (heroes.length && !making) {
      page.replaceChildren(el('div', { class: 'board small' }, heading,
        el('ul', { class: 'heroes' }, heroes.map(row)),
        looking && el('p', { class: 'dim looking' }, 'Checking your account for later saves…'),
        el('div', { class: 'actions' }, el('button', { class: 'action', onclick: () => { making = true; draw(); } }, 'Make a new hero'))));
      page.querySelector('.keep, .play').focus({ preventScroll: true });
      return;
    }
    // Always there, as heroes can turn up from the account while someone types a name.
    const back = el('button', { type: 'button', class: 'action back', hidden: !heroes.length, onclick: () => { making = false; draw(); } }, 'Your heroes');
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
        back,
        el('button', { class: 'action main' }, 'Enter Kesmai'))));
  }
  function row({ id, save }) {
    const h = save.hero, k = CLASSES[h.cls];
    if (id === doomed) return el('li', { class: 'doomed' }, el('p', {}, `Delete ${h.name}, level ${h.level} ${k.name.toLowerCase()}, for good?`),
      el('div', { class: 'actions' },
        el('button', { class: 'action keep', onclick: () => { doomed = null; draw(); } }, 'Keep'),
        el('button', { class: 'action delete', onclick: () => { doomed = null; heroes = ondelete(id); making = !heroes.length; draw(); } }, 'Delete')));
    return el('li', {},
      el('button', { class: 'play', onclick: () => { hide(); oncontinue(save); } }, sprite(art, k.sprites[h.body], 1),
        el('span', {}, el('strong', {}, h.name), el('small', {}, `Level ${h.level} ${k.name.toLowerCase()}, ${placeTitle(levelAt(save.pos.x, save.pos.y))}`))),
      el('button', { class: 'forget', 'aria-label': `Delete ${h.name}`, onclick: () => { doomed = id; draw(); } }, '×'));
  }
  function show(list, wait = false) {
    heroes = list; looking = wait; doomed = null; making = !list.length; name = '';
    page.hidden = false;
    draw();
  }
  function hide() { page.hidden = true; document.activeElement?.blur(); }
  // The account has answered. Nobody who is busy making a hero is interrupted.
  function found(list) {
    const first = !heroes.length;
    heroes = list; looking = false;
    if (page.hidden) return;
    if (making && first && list.length && !name && document.activeElement?.id !== 'hero-name') making = false;
    if (!making) draw();
    else page.querySelector('.back').hidden = !list.length;
  }
  return { show, hide, found, get open() { return !page.hidden; } };
}
