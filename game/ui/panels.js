// Everything that opens over the game. The world waits while a panel is open.

import { armourShare } from '../rules/combat.js';
import { SKILLS, STATS } from '../rules/classes.js';
import { BAG_SIZE, MAX_LEVEL, attackRating, canWear, classOf, equip, lessonPrice, skillCap, skillLevel, skillNeeds, takeFromBag, unequip, weaponDamage, xpFor } from '../rules/hero.js';
import { MOD_NAMES, SLOTS, info, itemName, mods, price, rarity, sellPrice } from '../rules/items.js';
import { LEVELS, NPCS, PORTALS, levelAt } from '../rules/places.js';
import { currentQuest, finishQuest, questReady, takeQuest, travel, useItem } from '../rules/sim.js';
import { bedPrice, buy, healPrice, learn, restore, sell, stock } from '../rules/town.js';
import { el, icon, number, sprite } from './dom.js';

export function createPanels(root, art, maps, hooks) {
  let game = null;
  let open = null; // { id, arg }
  let chosen = null; // the item whose details are showing
  let back = null;
  const box = el('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
  const veil = el('div', { class: 'veil', hidden: true, onpointerdown: (e) => { if (e.target === veil && !open?.stay) close(); } }, box);
  root.append(veil);

  const VIEWS = { bag, person, map, quest, menu, shop, train, heal, rest, bounties: quest, portal, fell, won };

  function show(id, arg) {
    if (!open) back = document.activeElement;
    open = { id, arg, stay: id === 'fell' };
    chosen = null;
    veil.hidden = false;
    draw();
    box.focus({ preventScroll: true });
  }
  function close() {
    if (!open || open.stay) return;
    open = null;
    veil.hidden = true;
    hooks.closed();
    if (back?.isConnected) back.blur();
  }
  function draw(keep) {
    const top = box.querySelector('.scroll')?.scrollTop ?? 0;
    const { title, body, wide } = VIEWS[open.id](open.arg);
    box.className = `panel ${wide ? 'wide' : ''} ${open.id}`;
    box.setAttribute('aria-label', title);
    box.replaceChildren(
      el('header', {}, el('h2', {}, title), !open.stay && el('button', { class: 'close', onclick: close, 'aria-label': 'Close' }, '×')),
      el('div', { class: 'scroll' }, body));
    if (keep) box.querySelector('.scroll').scrollTop = top;
    // On a phone the island is wider than the screen: start it at the hero.
    const sheet = box.querySelector('.sheet.long');
    if (sheet) sheet.scrollLeft = (game.me.to.x / game.world.width) * sheet.scrollWidth - sheet.clientWidth / 2;
  }
  const redo = () => draw(true);
  // Runs something that may refuse, and says why.
  const attempt = (work, noise) => {
    const problem = work();
    if (problem) hooks.toast(problem);
    else if (noise) hooks.sound(noise);
    redo();
  };
  const button = (text, onclick, more = {}) => el('button', { class: 'action', onclick, ...more }, text);

  // ---- items ----

  function facts(item, against) {
    const b = info(item), out = [];
    const line = (text, tone) => out.push(el('li', { class: tone }, text));
    if (b.slot === 'weapon') {
      line(`${b.min + (item.plus ?? 0) * 1.5} to ${b.max + (item.plus ?? 0) * 1.5} damage, every ${b.interval} seconds`);
      line(`Uses ${SKILLS[b.skill].toLowerCase()} (yours is ${skillLevel(game.hero, b.skill)})`);
      if (b.range) line(`Reaches ${b.range} squares`);
      if (b.twoHanded) line('Needs both hands');
      if (b.silver) line('Silver: hurts the undead more');
    }
    if (b.ac) line(`${b.ac + (item.plus ?? 0)} armour`);
    if (b.fist) line(`+${b.fist} damage with bare hands`);
    if (b.weight === 'heavy') line('Heavy: fighters and knights only');
    for (const [k, v] of Object.entries(mods(item))) line(`+${v} ${MOD_NAMES[k]}`, 'good');
    if (b.text) line(b.text);
    if (b.slot && !canWear(game.hero, item)) line(`A ${classOf(game.hero).name.toLowerCase()} can’t use this.`, 'bad');
    if (against && against !== item && canWear(game.hero, item)) out.push(...compare(item));
    return el('ul', { class: 'facts' }, out);
  }
  function compare(item) {
    const { hero } = game;
    const trial = structuredClone(hero);
    const at = hero.bag.indexOf(item);
    const mine = at >= 0 ? trial.bag[at] : structuredClone(item);
    if (at < 0) trial.bag.length = Math.min(trial.bag.length, BAG_SIZE - 3), trial.bag.push(mine);
    if (equip(trial, mine)) return [];
    const dps = (h) => { const d = weaponDamage(h); return ((d.min + d.max) / 2 / h.weapon.interval) * Math.min(0.97, 0.8 + (attackRating(h) - h.level) * 0.035); };
    return [['damage a second', dps(trial) - dps(hero)], ['armour', trial.ac - hero.ac], ['health', trial.maxHp - hero.maxHp], ['mana', trial.maxMp - hero.maxMp], ['magic power', trial.magicPower - hero.magicPower]]
      .filter(([, d]) => Math.abs(d) >= 0.1)
      .map(([label, d]) => el('li', { class: d > 0 ? 'better' : 'worse' }, `${d > 0 ? '▲' : '▼'} ${Math.abs(d) < 10 ? Number(Math.abs(d).toFixed(1)) : Math.round(Math.abs(d))} ${label} than now`));
  }
  function tile(item, { onpick, ondouble, label } = {}) {
    if (!item) return el('div', { class: 'tile empty' }, label ? el('small', {}, label) : null);
    return el('button', {
      class: `tile ${rarity(item)} ${chosen === item ? 'chosen' : ''}`, 'aria-label': itemName(item), title: itemName(item),
      onclick: () => { onpick(item); redo(); }, ondblclick: ondouble && (() => ondouble(item)),
    }, icon(info(item).icon), item.qty > 1 ? el('span', { class: 'count' }, String(item.qty)) : null, item.plus ? el('span', { class: 'plus' }, `+${item.plus}`) : null);
  }
  function details(actions, empty) {
    if (!chosen) return el('div', { class: 'details' }, el('p', { class: 'dim' }, empty));
    const worn = game.hero.gear[info(chosen).slot];
    return el('div', { class: `details ${rarity(chosen)}` }, el('h3', {}, itemName(chosen)), facts(chosen, worn ?? {}), el('div', { class: 'actions' }, actions));
  }

  function bag() {
    const { hero } = game;
    const pick = (item) => { chosen = item; };
    const wear = (item) => { if (info(item).slot) attempt(() => equip(hero, item) ?? void (chosen = null), 'pick'); };
    const worn = chosen && Object.entries(hero.gear).find(([, i]) => i === chosen)?.[0];
    const actions = !chosen ? [] : worn
      ? [button('Take off', () => attempt(() => unequip(hero, worn), 'pick'))]
      : [
        info(chosen).slot && canWear(hero, chosen) && button('Put on', () => wear(chosen), { class: 'action main' }),
        info(chosen).use && button('Use', () => { const item = chosen; if (info(item).use === 'recall') close(); useItem(game, item); if (open) { if (!hero.bag.includes(item)) chosen = null; redo(); } }, { class: 'action main' }),
        button('Throw away', () => { takeFromBag(hero, chosen, chosen.qty ?? 1); chosen = null; redo(); }),
      ];
    return { title: 'Bag', wide: true, body: el('div', { class: 'split' },
      el('div', {},
        el('h3', {}, 'Wearing'),
        el('div', { class: 'worn' }, Object.entries(SLOTS).map(([slot, label]) => tile(hero.gear[slot], { onpick: pick, label }))),
        el('h3', {}, `Carrying ${hero.bag.length} of ${BAG_SIZE}`),
        el('div', { class: 'grid' }, Array.from({ length: BAG_SIZE }, (_, i) => tile(hero.bag[i], { onpick: pick, ondouble: wear })))),
      details(actions, 'Pick something to see what it does. Double-click to put it on.')) };
  }

  function shop(npc) {
    const { hero } = game;
    const goods = stock(game, npc);
    const mine = hero.bag.includes(chosen);
    const cost = chosen && (mine ? sellPrice(chosen) : price(chosen));
    const old = hero.bag.filter((i) => info(i).slot && rarity(i) === 'plain');
    const actions = !chosen ? [] : mine
      ? [button(`Sell for ${number(cost)} gold`, () => attempt(() => { const c = chosen; sell(game, c); if (!hero.bag.includes(c)) chosen = null; }, 'coins'), { class: 'action main' })]
      : [
        button(`Buy for ${number(cost)} gold`, () => attempt(() => buy(game, npc, chosen), 'coins'), { class: 'action main', disabled: hero.gold < cost }),
        info(chosen).slot && canWear(hero, chosen) && button('Buy and put on', () => attempt(() => {
          const problem = buy(game, npc, chosen);
          if (problem) return problem;
          const got = hero.bag.at(-1);
          chosen = null;
          return equip(hero, got);
        }, 'coins'), { disabled: hero.gold < cost }),
      ];
    return { title: npc.name, wide: true, body: el('div', { class: 'split' },
      el('div', {},
        el('h3', {}, 'For sale'),
        el('div', { class: 'grid goods' }, goods.map((item) => el('div', { class: 'priced' }, tile(item, { onpick: (i) => { chosen = i; } }), el('small', { class: price(item) > hero.gold ? 'bad' : '' }, number(price(item)))))),
        el('h3', {}, 'Your bag'),
        el('div', { class: 'grid' }, hero.bag.length ? hero.bag.map((item) => tile(item, { onpick: (i) => { chosen = i; } })) : el('p', { class: 'dim' }, 'Nothing to sell.')),
        old.length > 1 && button(`Sell ${old.length} plain things for ${number(old.reduce((n, i) => n + sellPrice(i), 0))} gold`, () => attempt(() => { chosen = null; for (const i of old) sell(game, i); }, 'coins'))),
      el('div', {}, el('p', { class: 'purse' }, icon('gold'), `${number(hero.gold)} gold`), details(actions, 'Pick something to buy or sell.'))) };
  }

  // ---- people ----

  function train(npc) {
    const { hero } = game;
    const own = npc.skills.filter((s) => s !== 'magic' || classOf(hero).magicStat);
    const words = own.length ? `Practice makes a fighter. I make it quicker. You have ${number(hero.gold)} gold, and I can take a skill up to ${skillCap(hero)} for now.` : 'I teach magic, and you have none to train. No offence.';
    return { title: npc.name, body: [
      el('p', { class: 'speech' }, words),
      el('div', { class: 'rows' }, own.map((s) => {
        const cost = lessonPrice(hero, s), full = skillLevel(hero, s) >= skillCap(hero);
        return el('div', { class: 'line' }, el('span', {}, el('strong', {}, SKILLS[s]), ` ${skillLevel(hero, s)}${hero.weapon.skill === s ? ', in use now' : ''}`),
          button(full ? 'As far as you can go' : `Train for ${number(cost)}`, () => attempt(() => learn(game, s), 'skill'), { disabled: full || hero.gold < cost }));
      }))] };
  }
  function service(npc, words, label, cost) {
    const { hero } = game;
    return { title: npc.name, body: [el('p', { class: 'speech' }, words),
      el('div', { class: 'actions' }, button(cost ? `${label} for ${number(cost)} gold` : label, () => { const p = restore(game, cost); if (p) hooks.toast(p); else { hooks.sound('heal'); open.stay = false; close(); hooks.toast('You feel whole again.'); } }, { class: 'action main', disabled: hero.gold < cost }))] };
  }
  function heal(npc) {
    const { hero } = game;
    return service(npc, hero.level < 4 ? 'You are new here, so this one is on the temple. Sit still.' : 'The temple asks a little, to keep the roof on. If you ever fall out there, I will call you back.', 'Heal me', healPrice(hero));
  }
  function rest(npc) {
    const tips = [
      'The big ones wind up before they swing. When the floor lights up, be somewhere else.',
      'The halls are full of walls that aren’t walls. Lean on them.',
      'Swim with your wind up. The sea has sharks, and the sharks have time.',
      'Stand on a portal ring and it wakes. After that, any ring takes you to any other.',
      'Skeletons don’t mind daggers or arrows much. They mind a mace.',
      'The scroll that brings you home will take you back again, if you read a second one here.',
      'Fire won’t trouble a salamander or a demon. Try ice.',
    ];
    return service(npc, `“${tips[Math.floor(game.time / 60) % tips.length]}” There’s a bed if you want it.`, 'Sleep until you’re whole', bedPrice(game.hero));
  }
  function quest() {
    const { hero } = game;
    const q = currentQuest(game);
    const near = open.id === 'bounties';
    const past = game.quest.index;
    let now;
    if (!q) now = [el('p', { class: 'speech' }, 'Nothing left on my list. The island is yours to wander, and what lives below always comes back.')];
    else if (!game.quest.taken) now = near
      ? [el('h3', {}, q.title), el('p', { class: 'speech' }, q.ask), el('p', { class: 'reward' }, `Pays ${number(q.gold)} gold and ${number(q.xp)} experience.`),
        el('div', { class: 'actions' }, button('I’ll do it', () => { takeQuest(game); hooks.sound('quest'); close(); hooks.toast(q.where, q.title); }, { class: 'action main' }))]
      : [el('p', {}, 'Sheriff Hale has a bounty for you. The sheriff’s office is the house north-west of the town square, west of the pond.')];
    else if (questReady(game)) now = near
      ? [el('h3', {}, q.title), el('p', { class: 'speech' }, q.done), el('div', { class: 'actions' }, button(`Take ${number(q.gold)} gold`, () => { finishQuest(game); redo(); }, { class: 'action main' }))]
      : [el('h3', {}, q.title), el('p', {}, 'Done. Sheriff Hale has your reward.')];
    else now = [el('h3', {}, q.title), el('p', { class: near ? 'speech' : '' }, q.ask), el('p', { class: 'reward' }, `${q.where}. ${q.count > 1 ? `${game.quest.count} of ${q.count} so far.` : ''}`)];
    return { title: near ? 'Sheriff Hale' : 'Bounties', body: [now, past > 0 && el('p', { class: 'dim' }, `${past} of 9 bounties done. ${hero.name} is getting a name.`)] };
  }

  function portal(here) {
    const known = PORTALS.filter((p) => game.portals.has(p.id) && p.id !== here.id);
    return { title: here.name, body: [
      el('p', {}, known.length ? 'The ring hums. Where to?' : 'The ring hums, but knows no other yet.'),
      el('div', { class: 'rows' }, known.map((p) => button(p.name, () => { close(); travel(game, { x: p.at[0], y: p.at[1] }); hooks.sound('portal'); })))] };
  }

  // ---- the hero ----

  function person() {
    const { hero } = game;
    const c = classOf(hero), d = weaponDamage(hero);
    const cell = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
    return { title: hero.name, wide: true, body: el('div', { class: 'split even' },
      el('div', {},
        el('div', { class: 'portrait' }, sprite(art, c.sprites[hero.body], 2), el('p', {}, `Level ${hero.level} ${c.name.toLowerCase()}`, el('br'), el('span', { class: 'dim' }, hero.level < MAX_LEVEL ? `${number(hero.xp)} of ${number(xpFor(hero.level))} experience` : 'As far as anyone has gone'))),
        el('dl', { class: 'stats' }, Object.entries(STATS).map(([k, label]) => cell(label, String(hero.now[k])))),
        el('dl', { class: 'stats' },
          cell('Damage', `${Math.round(d.min)} to ${Math.round(d.max)}`), cell('Blow every', `${hero.weapon.interval} s`),
          cell('Armour', String(hero.ac)), cell('Blows turned', `${Math.round((0.18 + armourShare(hero, hero.level)) * 100)}%`),
          c.magicStat && cell('Magic power', String(Math.round(hero.magicPower))))),
      el('div', {},
        el('h3', {}, 'Skills'),
        el('div', { class: 'rows' }, Object.entries(hero.skills).map(([s, v]) => {
          const full = v.level >= skillCap(hero);
          return el('div', { class: 'line skill' }, el('span', {}, el('strong', {}, SKILLS[s]), ` ${v.level}`), el('progress', { max: skillNeeds(v.level), value: full ? skillNeeds(v.level) : v.xp, 'aria-label': `${SKILLS[s]} practice` }));
        })),
        el('p', { class: 'dim' }, `Skills grow as you use them, up to ${skillCap(hero)} at your level.`),
        el('h3', {}, 'Abilities'),
        el('div', { class: 'rows' }, c.abilities.map((a, i) => el('div', { class: `line ability ${a.level > hero.level ? 'locked' : ''}` }, icon(a.icon),
          el('span', {}, el('strong', {}, a.name), el('small', {}, a.level > hero.level ? `Opens at level ${a.level}. ${a.text}` : `Key ${i + 1}. ${a.text} Costs ${a.cost} ${c.pool}.`))))))) };
  }

  let shown = null;
  function map() {
    const here = levelAt(game.me.to.x, game.me.to.y);
    const been = Object.keys(LEVELS).filter((id) => {
      const { x0, y0, x1, y1 } = LEVELS[id];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (game.explored[game.world.key(x, y)]) return true;
      return false;
    }).filter((id) => id !== 'inn' || here === 'inn');
    if (!been.includes(shown) || !box.classList.contains('map')) shown = here;
    const canvas = el('canvas', { class: 'atlas', 'aria-label': `Map of ${LEVELS[shown].name.toLowerCase()}` });
    canvas.width = LEVELS[shown].dark ? 1000 : 1450;
    maps.large(canvas, game, shown);
    return { title: LEVELS[shown].name, wide: true, body: [
      been.length > 1 && el('div', { class: 'tabs' }, been.map((id) => el('button', { class: id === shown ? 'on' : '', 'aria-pressed': String(id === shown), onclick: () => { shown = id; redo(); } }, LEVELS[id].name))),
      el('div', { class: shown === 'island' ? 'sheet long' : 'sheet' }, canvas),
      el('p', { class: 'dim' }, 'White dots are stairs, blue is you, yellow is your bounty.')] };
  }

  let sure = false;
  function menu() {
    const s = hooks.settings;
    const range = (id, label, min, max, step, value, text, onchange) => {
      const out = el('output', { for: id }, text(value));
      return el('div', { class: 'range' }, el('label', { for: id }, label), out,
        el('input', { id, type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), oninput: (e) => { const v = Number(e.target.value); onchange(v); out.textContent = text(v); } }));
    };
    const asked = sure;
    sure = false;
    const keys = [['W A S D or arrows', 'Walk'], ['Shift', 'Run'], ['Space', 'Attack the nearest foe'], ['Tab', 'Next target'], ['1 to 6', 'Abilities'], ['Q, R, F, T', 'Balm, mana, mugwort, recall scroll'], ['E', 'Talk to someone near'], ['I, C, M, J', 'Bag, hero, map, bounties']];
    return { title: 'Menu', wide: true, body: el('div', { class: 'split even' },
      el('div', {},
        el('p', { class: 'dim' }, 'The game waits while a panel is open, and saves by itself.'),
        range('pace', 'Pace of the whole world', 50, 200, 10, Math.round(s.pace * 100), (v) => (v === 100 ? 'Normal' : `${v}%`), (v) => hooks.set('pace', v / 100)),
        range('zoom', 'Zoom', 1, hooks.maxZoom(), 1, s.zoom, (v) => `${v}×`, (v) => hooks.set('zoom', v)),
        range('volume', 'Sound', 0, 100, 5, Math.round(s.volume * 100), (v) => (v ? `${v}%` : 'Off'), (v) => hooks.set('volume', v / 100)),
        el('div', { class: 'actions' }, button('Back to the game', close, { class: 'action main' }),
          button(asked ? `Leave ${game.hero.name} for good?` : 'Start a new hero', () => { if (asked) { open.stay = false; close(); hooks.restart(); } else { sure = true; redo(); } }))),
      el('div', {}, el('h3', {}, 'Keys'), el('dl', { class: 'keys' }, keys.flatMap(([k, what]) => [el('dt', {}, k), el('dd', {}, what)])),
        el('p', { class: 'dim' }, 'By mouse or touch: press where you want to go and hold to steer. Press a foe to fight it, or a townsperson to talk.'),
        el('p', { class: 'dim' }, 'Map and creature art from the original Legends of Kesmai files. Icons by Lorc, Delapouite and others at game-icons.net, CC BY 3.0.'))) };
  }

  function fell({ by }) {
    return { title: 'You fell', body: [
      el('p', {}, `${by === 'the water' ? 'The water took you' : by === 'poison' ? 'The poison finished you' : by === 'fire' ? 'You burned' : `The ${by} was too much`}. The priest can call you back to the temple, for a tenth of your gold and a little of what you’ve learned. You keep everything you carry.`),
      el('div', { class: 'actions' }, button('Go back', () => { open.stay = false; close(); hooks.rise(); }, { class: 'action main' }))] };
  }
  function won() {
    const h = Math.floor(game.time / 3600), m = Math.round((game.time % 3600) / 60);
    return { title: 'The dragon is dead', body: [
      el('div', { class: 'portrait' }, sprite(art, 28, 3)),
      el('p', {}, `${game.hero.name} came out of the great hall alive, ${h ? `${h} ${h === 1 ? 'hour' : 'hours'} and ` : ''}${m} minutes after setting out. No one else ever has.`),
      el('p', {}, 'Her treasure is on the floor behind you. The island stays open for as long as you like.'),
      el('div', { class: 'actions' }, button('Pick up the treasure', close, { class: 'action main' }))] };
  }

  return {
    show, close,
    begin(next) { game = next; if (open) { open.stay = false; close(); } },
    get open() { return open?.id ?? null; },
    talk(npc) { show({ shop: 'shop', train: 'train', heal: 'heal', rest: 'rest', bounties: 'bounties' }[npc.role], npc); },
    toggle(id) { if (open?.id === id) close(); else if (!open?.stay) show(id); },
    npcs: NPCS,
  };
}
