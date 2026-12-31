// Everything that opens over the game. The world waits while a panel is open.

import { costOf, missShare } from '../rules/combat.js';
import { SKILLS, STATS, buttonsOf } from '../rules/classes.js';
import { BLESSING, BLESSINGS, CAP, GUILD, LOCKER_SIZE, MAX_LEVEL, attackRating, bagSize, oreHealth, canHold, canWear, guardOf, placeFor, classOf, equip, equipIn, gateOf, keepsOffhand, lessonPrice, setOf, skillCap, skillLevel, skillNeeds, takeFromBag, totalXp, unequipIn, weaponDamage, xpFor } from '../rules/hero.js';
import { sealed, barred, beaten, floorOf, middleOf, hardLevel, landLevels, lordOf, lordsOf } from '../rules/hard.js';
import { MONSTERS, called, quarry } from '../rules/monsters.js';
import { EFFECTS, GRADES, MOD_NAMES, MOST, ODDS, POINTS, SLOTS, THANKS, info, itemName, leastOf, make, mods, placesFor, plusDamage, powerOf, price, rarity, auraOf, questKind, sellPrice } from '../rules/items.js';
import { TEMPER, mostFor, raises, temper } from '../rules/loot.js';
import { BOUNTIES, LEVELS, NPCS, PORTALS, SPAWNS, byAct, landAt, landBefore, landTitle, levelAt } from '../rules/places.js';
import { choosePrimary, currentQuest, finishQuests, free, landOf, openQuests, prizeReady, readyQuests, setHard, takePrize, takeQuests, tally, travel, useItem } from '../rules/sim.js';
import { boxLevel, ringHealth } from '../rules/trophies.js';
import { deedsOf, lasted } from '../rules/deeds.js';
import { GEMS, HARD_GEMS } from '../rules/trials.js';
import { BOXES, SMITHS, boxPrice, giveOre, unbeaten, NAMED, forgeNamed, forgeRing, gemsMissing, hardMissing, hasRing, namedFor, ringFor, AGATE_HEALTH, AXE_PRICE, FORGE_PRICE, JEWELERS, KNIGHT_LEVEL, bedPrice, bless, buy, buyAxe, takeOut, forge, gamble, giveAgate, healPrice, isDone, knight, learn, refusal, restore, sell, stock, stow, trade } from '../rules/town.js';
import { el, icon, number, sprite } from './dom.js';

export function createPanels(root, art, maps, hooks) {
  let game = null;
  let open = null; // { id, arg }
  let chosen = null; // the item whose details are showing
  let back = null;
  let tapped = null; // the last tap on a tile: { item, ondouble, at, x, y }
  let settled = 0; // when stray taps after a double tap are over
  const box = el('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
  const veil = el('div', { class: 'veil', hidden: true, onpointerdown: (e) => { if (e.target === veil && !open?.stay) close(); } }, box);
  root.append(veil);
  // The panel is drawn anew at each tap, so the browser's own dblclick can't be relied on. And it
  // grows as an item's details open, which moves the tiles: what counts is where the finger fell,
  // and the item meant is the one the first tap hit.
  const DOUBLE_TAP = 400, NEAR = 24;
  box.addEventListener('click', (e) => {
    const now = performance.now(), first = tapped;
    tapped = null;
    if (first?.ondouble && now - first.at < DOUBLE_TAP && Math.hypot(e.clientX - first.x, e.clientY - first.y) < NEAR) {
      e.stopPropagation();
      settled = now + DOUBLE_TAP;
      first.ondouble(first.item);
    // What has moved can slide a button under the finger, such as the one that sells every plain
    // thing, so buttons stay dead until the tapping pauses.
    } else if (now < settled) {
      settled = now + DOUBLE_TAP;
      if (e.target.closest('.action')) e.stopPropagation();
    }
  }, true);

  const VIEWS = { bag, temper: tempering, person, map, quest, menu, shop, jeweler, train, heal, rest, advice, locker, forge: smithy, osiris, anubis, knighthood, agate, favour: master, lastsmith, deeds, hard, captive, bounties: quest, portal, fell, won };

  function show(id, arg) {
    if (!open) back = document.activeElement;
    open = { id, arg, stay: id === 'fell' };
    chosen = tapped = null;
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

  // What the ore turned in so far has come to, and what the next piece does.
  function guildNote() {
    const { hero } = game, given = hero.ore ?? 0;
    return given < GUILD.ore ? `Smiths’ guild: ${given} of ${GUILD.ore} turned in. The ${GUILD.ore}th sews another row into your bag.`
      : `Smiths’ guild: ${number(given)} turned in. Your bag has its extra row${given > GUILD.ore ? `, and you have ${number(oreHealth(hero))} more health` : ''}. Each ore now gives ${GUILD.health} health, for good.`;
  }
  // Every smith's counter has room for this, whatever else they do.
  function guild(npc) {
    if (!SMITHS.has(npc.id)) return null;
    const { hero } = game, have = hero.bag.find((i) => i.base === 'ore')?.qty ?? 0, given = hero.ore ?? 0;
    const give = (count) => {
      const got = giveOre(game, count);
      if (!got) return;
      if (chosen && !hero.bag.includes(chosen)) chosen = null;
      hooks.sound(got.row || got.health ? 'level' : 'coins');
      hooks.toast([got.row && 'Another row in your bag, for good.', got.health > 0 && `Your health is ${got.health} higher, for good.`].filter(Boolean).join(' ') || `${hero.ore} of ${GUILD.ore} ore turned in.`, got.row ? 'Smith’s satchel' : undefined);
      redo();
    };
    return el('section', { class: 'guild' }, el('h3', {}, icon('ore'), 'Ore for the smiths’ guild'),
      el('p', { class: 'lore' }, given < GUILD.ore ? `“Bring any of us ${GUILD.ore} ore, and we’ll sew another row into that bag of yours.”` : '“You’ve done right by the guild. Bring more, and we’ll put iron in your blood.”'),
      given < GUILD.ore && el('progress', { max: GUILD.ore, value: given, 'aria-label': 'Ore turned in' }),
      el('p', {}, given < GUILD.ore ? `${given} of ${GUILD.ore} turned in. After that, each ore gives ${GUILD.health} health for good.` : `${number(given)} turned in, ${number(oreHealth(hero))} health earned. Each ore gives ${GUILD.health} more.`),
      have ? el('div', { class: 'actions' }, button(have > 1 ? `Turn in all ${have}` : 'Turn in your ore', () => give(have), { class: 'action main' }), have > 1 && button('Turn in 1', () => give(1)))
        : el('p', { class: 'dim' }, 'You carry no ore. Rockworms are full of it, and other creatures drop it now and then.'));
  }

  function facts(item, against) {
    const b = info(item), out = [];
    const line = (text, tone) => out.push(el('li', { class: tone }, text));
    if (b.slot === 'weapon') {
      const more = plusDamage(b, item.plus), show = (n) => Number((n + more).toFixed(1));
      line(`${show(b.min)} to ${show(b.max)} damage, every ${b.interval} seconds: ${Math.round(((b.min + b.max) / 2 + more) / b.interval)} a second`);
      line(`Uses ${SKILLS[b.skill].toLowerCase()} (yours is ${skillLevel(game.hero, b.skill)})`);
      if (b.range) line(`Reaches ${b.range} squares`);
      if (b.twoHanded) line('Needs both hands');
      if (canHold(game.hero, item) && !b.offhand) line('Held in the offhand, it parries and strikes back');
      if (canHold(game.hero, item) && b.offhand) line('Held in the offhand, you throw it at whoever your other weapon can’t reach');
      if (b.bounces) line(`Bounces to ${b.bounces === true ? 'two' : 'three'} more foes near the first, then hits the first again on its way back`, 'effect');
      if (b.burns) line('Burns whoever it hits for 3 seconds', 'effect');
      if (b.stuns) line(`${b.stuns}% chance that a hit stuns`, 'effect');
      if (b.glow || item.plus >= 3) line('Glows blue: bites what common steel can’t');
    if (b.silver) line('Silver: hurts the undead more');
    }
    if (b.ac) line(`${b.ac + (item.plus ?? 0)} armour`);
    if (b.fist) line(`+${b.fist} damage with bare hands`);
    if (auraOf(item) && b.slot !== 'ring') line(`Glows ${auraOf(item) === 'gold' ? 'gold' : 'blue'}: bites what common steel can’t`);
    if (b.aura && b.silver) line('Silver: hurts the undead more');
    if (b.weight === 'heavy') line('Heavy: fighters and knights only');
    for (const [k, v] of Object.entries(mods(item))) line(`+${v}${MOD_NAMES[k].startsWith('%') ? '' : ' '}${MOD_NAMES[k]}`, EFFECTS.includes(k) ? 'effect' : 'good');
    const wait = mods(item).undying ? game.hero.cooldowns.undying : mods(item).laststand && game.hero.cooldowns.laststand;
    if (wait > 0) line(`${mods(item).undying ? 'It can save you' : 'Last Stand is ready'} again in ${wait > 60 ? `${Math.ceil(wait / 60)} minutes` : `${Math.ceil(wait)} seconds`}`);
    if (item.tempered) line(`Tempered ${item.tempered} of ${mostFor(item)} times`);
    if (item.dire) line(`Dire: made to outdo its kind, and takes ${TEMPER.dire} tempering potions`);
    if (b.text) line(b.text);
    if (item.base === 'ore') line(guildNote(), 'lore');
    if (b.slot && !canWear(game.hero, item)) line(`A ${classOf(game.hero).name.toLowerCase()} can’t use this.`, 'bad');
    if (against && against !== item && canWear(game.hero, item)) out.push(...compare(item));
    return el('ul', { class: 'facts' }, out);
  }
  const hit = (h, w) => { const d = weaponDamage(h, w); return ((d.min + d.max) / 2 / w.interval) * (1 + h.haste / 100) * Math.min(0.97, 0.8 + (attackRating(h, w) - h.level) * 0.035); };
  function compare(item) {
    const { hero } = game;
    const trial = structuredClone(hero);
    const at = hero.bag.indexOf(item);
    const mine = at >= 0 ? trial.bag[at] : structuredClone(item);
    if (at < 0) trial.bag.length = Math.min(trial.bag.length, bagSize(hero) - 3), trial.bag.push(mine);
    // What is thrown from the offhand is weighed there, for whoever holds something else in the main hand.
    const { skill, offhand } = info(item);
    const aside = !!offhand && canHold(hero, item) && (hero.cls === 'martial' || (!!hero.gear.weapon && skillLevel(hero, hero.weapon.skill) > skillLevel(hero, skill)));
    if (aside ? equip(trial, mine, 'shield') : equip(trial, mine)) return [];
    const blow = (h) => (h.thrown ? hit(h, h.thrown) : 0);
    const dps = (h) => hit(h, h.weapon);
    return [...(aside ? [['thrown damage a second', blow(trial) - blow(hero)]] : []), ['damage a second', dps(trial) - dps(hero)], ['armour', trial.ac - hero.ac], ['health', trial.maxHp - hero.maxHp], ['mana', trial.maxMp - hero.maxMp], ['magic power', trial.magicPower - hero.magicPower], ['% fire and ice protection', trial.fireproof - hero.fireproof], ['% death protection', trial.deathproof - hero.deathproof], ['% stun resistance', trial.stunproof - hero.stunproof], ['% poison resistance', trial.poisonproof - hero.poisonproof]]
      .filter(([, d]) => Math.abs(d) >= 0.1)
      .map(([label, d]) => el('li', { class: d > 0 ? 'better' : 'worse' }, `${d > 0 ? '▲' : '▼'} ${Math.abs(d) < 10 ? Number(Math.abs(d).toFixed(1)) : Math.round(Math.abs(d))}${label.startsWith('%') ? '' : ' '}${label} than now`)).map((l, i) => (aside && !i ? [el('li', {}, 'In your offhand:'), l] : l)).flat();
  }
  function tile(item, { onpick, ondouble, label } = {}) {
    if (!item) return el('div', { class: 'tile empty' }, label ? el('small', {}, label) : null);
    return el('button', {
      class: `tile ${rarity(item)} ${chosen === item ? 'chosen' : ''} ${info(item).power ? 'charged' : ''} ${auraOf(item) ? `aura ${auraOf(item)}` : ''}`, 'aria-label': itemName(item), title: itemName(item),
      onclick: (e) => { tapped = { item, ondouble, at: performance.now(), x: e.clientX, y: e.clientY }; onpick(item); redo(); },
    }, icon(info(item).icon, '', auraOf(item) === 'silver' && 'url(#moonsilver) #f4f8fc'), item.qty > 1 ? el('span', { class: 'count' }, String(item.qty)) : null, item.plus ? el('span', { class: 'plus' }, `+${item.plus}`) : null,
      info(item).power ? el('span', { class: 'power' }, `${info(item).short} ${powerOf(item).replace('%', '')}`) : null);
  }
  function details(actions, empty) {
    if (!chosen) return el('div', { class: 'details' }, el('p', { class: 'dim' }, empty));
    const { gear } = game.hero;
    const worn = Object.values(gear).includes(chosen) ? chosen : info(chosen).slot && gear[placeFor(game.hero, chosen)];
    return el('div', { class: `details ${rarity(chosen)} ${auraOf(chosen) ? `aura ${auraOf(chosen)}` : ''}` }, el('h3', {}, itemName(chosen)), (questKind(chosen) || chosen.grade) && el('p', { class: 'grade' }, questKind(chosen) ?? GRADES[chosen.grade]), facts(chosen, worn ?? {}), el('div', { class: 'actions' }, actions));
  }

  function bag() {
    const { hero } = game;
    const pick = (item) => { chosen = item; };
    const wear = (item) => { if (info(item).slot) attempt(() => equip(hero, item) ?? void (chosen = null), 'pick'); };
    const other = 3 - hero.set;
    // Where the chosen thing is worn, if it is: [slot, set]. Only the hands have a second set.
    const worn = chosen && [hero.set, other].flatMap((set) => Object.entries(setOf(hero, set)).map(([slot, i]) => ({ slot, set, i }))).find(({ i }) => i === chosen);
    const put = (label, set, slot) => button(label, () => attempt(() => equipIn(hero, set, chosen, slot) ?? void (chosen = null), 'pick'), { class: set === hero.set ? 'action main' : 'action' });
    const inHand = chosen && ['weapon', 'shield'].includes(info(chosen).slot);
    // With every place taken, the hero says what comes off. The first is what the facts compare with.
    const full = chosen && !worn && info(chosen).slot && canWear(hero, chosen) && placesFor(chosen).length > 1 && placesFor(chosen).every((slot) => hero.gear[slot]);
    const swaps = full && placesFor(chosen).sort((a) => (a === placeFor(hero, chosen) ? -1 : 0));
    const actions = !chosen ? [] : worn
      ? [button('Take off', () => attempt(() => unequipIn(hero, worn.set, worn.slot), 'pick'))]
      : [
        full && el('p', { class: 'dim' }, 'You have no place free. Swap it for:'),
        full && swaps.map((slot, i) => button(itemName(hero.gear[slot]), () => attempt(() => equip(hero, chosen, slot) ?? void (chosen = null), 'pick'), { class: i ? 'action' : 'action main' })),
        !full && !inHand && info(chosen).slot && canWear(hero, chosen) && button('Put on', () => wear(chosen), { class: 'action main' }),
        inHand && canWear(hero, chosen) && [1, 2].map((set) => put(`Put in set ${set}`, set)),
        canHold(hero, chosen) && [1, 2].map((set) => put(`Offhand, set ${set}`, set, 'shield')),
        info(chosen).use === 'temper' && button('Choose what to temper', () => show('temper'), { class: 'action main' }),
        info(chosen).use && info(chosen).use !== 'temper' && button('Use', () => { const item = chosen; if (info(item).use === 'recall') close(); useItem(game, item); if (open) { if (!hero.bag.includes(item)) chosen = null; redo(); } }, { class: 'action main' }),
        button('Throw away', () => { takeFromBag(hero, chosen, chosen.qty ?? 1); chosen = null; redo(); }),
      ];
    return { title: 'Bag', wide: true, body: el('div', { class: 'split' },
      el('div', {},
        el('div', { class: 'sets' }, [1, 2].map((set) => {
          const held = setOf(hero, set), on = set === hero.set;
          return el('section', { class: on ? 'on' : '' }, el('h3', {}, `Weapon set ${set}`, el('small', {}, on ? 'in use' : 'put away')),
            el('div', {}, tile(held.weapon, { onpick: pick, label: 'Weapon' }), tile(held.shield, { onpick: pick, label: !on && keepsOffhand(hero) ? 'Shared' : 'Offhand' })));
        })),
        el('h3', {}, 'Wearing'),
        el('div', { class: 'worn' }, Object.entries(SLOTS).filter(([slot]) => slot !== 'weapon' && slot !== 'shield').map(([slot, label]) => tile(hero.gear[slot], { onpick: pick, label }))),
        el('h3', {}, `Carrying ${hero.bag.length} of ${bagSize(hero)}`),
        el('div', { class: 'grid' }, Array.from({ length: bagSize(hero) }, (_, i) => tile(hero.bag[i], { onpick: pick, ondouble: wear })))),
      details([actions, chosen !== null && temperings(chosen)], 'Pick something to see what it does. Double-tap to put it on.')) };
  }

  // One button for each thing a potion can do for this item, if the hero has a potion.
  function temperings(item) {
    const potion = game.hero.bag.find((i) => i.base === 'temper');
    if (!potion) return null;
    const pour = (power) => attempt(() => temper(game, item, power), 'level');
    return raises(item).map(([power, n]) => button(power
      ? `Temper: +${n}${MOD_NAMES[power].startsWith('%') ? '' : ' '}${MOD_NAMES[power]}`
      : `Temper to +${(item.plus ?? 0) + 1}`, () => pour(power), { class: 'action temper' }));
  }
  function tempering() {
    const { hero } = game;
    const pick = (item) => { chosen = item; };
    const left = hero.bag.find((i) => i.base === 'temper')?.qty ?? 0;
    const grid = (title, items) => items.length > 0 && [el('h3', {}, title), el('div', { class: 'grid' }, items.map((item) => tile(item, { onpick: pick })))];
    const fit = (items) => items.filter((i) => i && info(i).slot);
    const other = fit(Object.values(hero.spare));
    const spent = chosen && info(chosen).slot && !raises(chosen).length;
    return { title: 'Tempering', wide: true, body: el('div', { class: 'split' },
      el('div', {},
        el('p', {}, left ? `You have ${left} tempering potion${left > 1 ? 's' : ''}. Each makes one thing better for good, and can’t be taken back. A thing takes ${TEMPER.most} at most, or ${TEMPER.dire} if it’s dire.` : 'That was your last tempering potion. Bosses often have one, other creatures now and then.'),
        grid('Wearing', fit(Object.values(hero.gear))), grid(`Weapon set ${3 - hero.set}`, other), grid('In your bag', fit(hero.bag))),
      details([left > 0 && chosen && temperings(chosen), spent && el('p', { class: 'dim' }, 'It takes no more.')], 'Pick what to temper.')) };
  }

  function shop(npc) {
    const { hero } = game;
    const goods = stock(game, npc);
    const mine = hero.bag.includes(chosen);
    const cost = chosen && (mine ? sellPrice(chosen) : price(chosen));
    const old = hero.bag.filter((i) => info(i).slot && rarity(i) === 'plain' && !i.grade);
    const sellOne = (item) => attempt(() => {
      const problem = sell(game, item);
      if (!problem) hooks.toast(`Sold: ${itemName(item)}, ${number(sellPrice(item))} gold.`);
      if (!hero.bag.includes(item)) chosen = null;
      return problem;
    }, 'coins');
    const actions = !chosen ? [] : mine
      ? [button(`Sell for ${number(cost)} gold`, () => sellOne(chosen), { class: 'action main' })]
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
        el('div', { class: 'grid' }, hero.bag.length ? hero.bag.map((item) => tile(item, { onpick: (i) => { chosen = i; }, ondouble: sellOne })) : el('p', { class: 'dim' }, 'Nothing to sell.')),
        old.length > 1 && button(`Sell ${old.length} plain things for ${number(old.reduce((n, i) => n + sellPrice(i), 0))} gold`, () => attempt(() => { chosen = null; for (const i of old) sell(game, i); }, 'coins'))),
      el('div', {}, el('p', { class: 'purse' }, icon('gold'), `${number(hero.gold)} gold`), details(actions, 'Pick something to buy or sell. Double-tap a thing in your bag to sell it at once.'), guild(npc))) };
  }

  // A ring, an amulet or a weapon for a price, and no saying which.
  function jeweler(npc) {
    const { hero } = game;
    const land = landOf(game), { tier } = JEWELERS[land], waits = unbeaten(game, land);
    if (waits) return { title: npc.name, body: [
      el('p', { class: 'speech' }, `The box stays shut. My customers have to live long enough to come back, and you haven’t shown me that. Bring me word that ${called(MONSTERS[waits])} is dead, and we’ll talk.`),
      el('p', { class: 'dim' }, `Opens once you’ve beaten the last boss of ${landTitle(landBefore(land))}.`)] };
    const kind = open.kind ?? 'ring', cost = boxPrice(land, kind), find = open.find, middle = middleOf(land);
    const fists = hero.cls === 'martial', nameOf = (k) => (k === 'weapon' && fists ? 'Gauntlets' : BOXES[k].name);
    const poor = hero.gold < cost, a = { ring: 'a ring', amulet: 'an amulet', weapon: fists ? 'gauntlets' : 'a weapon' }[kind];
    const buyOne = () => attempt(() => {
      const { find: got, problem } = gamble(game, land, kind);
      if (problem) return problem;
      open.find = chosen = got;
      hooks.sound(got.grade === 'legend' ? 'level' : got.grade === 'rare' ? 'quest' : 'coins');
      return null;
    });
    const mine = find && hero.bag.includes(find);
    const free = mine && canWear(hero, find) && placesFor(find).some((slot) => !hero.gear[slot]);
    return { title: npc.name, body: [
      el('p', { class: 'speech' }, find
        ? { plain: 'A modest one. The next could be the one they sing about.', fine: 'Better than most. You have an eye, or luck, and luck is cheaper.', rare: 'Oh, that is a good one. I nearly kept it.', legend: 'By all the gold on me. I have sold three of those in my life.' }[find.grade]
        : 'Everything you see on me is real, and I bought it with other people’s luck. Say what you want, pay me, close your eyes, and take one from the box. No looking, and no giving back.'),
      find && el('div', { class: `drawn ${find.grade}` }, icon(info(find).icon), el('div', {}, el('p', { class: 'grade' }, GRADES[find.grade]), el('h3', {}, itemName(find)), mine ? facts(find, hero.gear[placeFor(hero, find)] ?? {}) : el('p', { class: 'dim' }, 'You’re wearing it.'))),
      el('div', { class: 'tabs', role: 'group', 'aria-label': 'What to draw' }, Object.keys(BOXES).map((k) => el('button', { class: k === kind ? 'on' : '', 'aria-pressed': String(k === kind), onclick: () => { open.kind = k; open.find = chosen = null; redo(); } }, `${nameOf(k)}, ${number(boxPrice(land, k))}`))),
      el('p', { class: 'purse' }, icon('gold'), `${number(hero.gold)} gold`),
      el('div', { class: 'actions' },
        button(`${find ? 'Draw again' : `Draw ${a}`} for ${number(cost)} gold`, buyOne, { class: 'action main', disabled: poor }),
        free && button('Put it on', () => attempt(() => equip(hero, find), 'pick'))),
      mine && !free && canWear(hero, find) && el('p', { class: 'dim' }, `It’s in your bag. ${info(find).slot === 'ring' ? 'All four of your ring places are taken, so choose there what to swap.' : 'You’re wearing something there already, so swap it from your bag.'}`),
      poor && el('p', { class: 'dim' }, `You need ${number(cost - hero.gold)} more gold.`),
      el('h3', {}, 'What’s in the box'),
      kind === 'ring'
        ? el('table', { class: 'odds' },
          el('tr', {}, ['Ring', 'Odds', 'Its power', 'Other stats'].map((h) => el('th', { scope: 'col' }, h))),
          Object.keys(ODDS).map((g) => el('tr', { class: g }, el('th', { scope: 'row' }, GRADES[g]), el('td', {}, `${Math.round(ODDS[g] * 100)}%`),
            el('td', {}, `+${POINTS[g][tier]}`), el('td', {}, `${leastOf(g, tier) === MOST[tier] ? `+${MOST[tier]}` : `+${leastOf(g, tier)} to +${MOST[tier]}`}${g === 'legend' ? `, +${ringHealth(middle)} health` : ''}`))))
        : el('table', { class: 'odds' },
          el('tr', {}, [nameOf(kind), 'Odds', 'As good as'].map((h) => el('th', { scope: 'col' }, h))),
          Object.keys(ODDS).map((g) => el('tr', { class: g }, el('th', { scope: 'row' }, GRADES[g]), el('td', {}, `${Math.round(ODDS[g] * 100)}%`), el('td', {}, `A level ${boxLevel(g, middle)} boss’s`)))),
      el('p', { class: 'dim' }, kind === 'ring'
        ? `Strength, Dexterity, Intelligence, Wisdom and Death rings, each as likely as the others. A Death ring protects 5% for each point, and no resistance goes past ${CAP}%. Every ring also gives some of each stat it isn’t named for, rolled one by one. You can wear four, and they add up.`
        : `Always something your profession can use, with one of eight kinds of power by luck: fire, ice, lightning, poison, blood, the grave, speed or brute force. A legendary one matches what a boss from the middle of this act leaves.`)] };
  }

  // ---- people ----

  function train(npc) {
    const { hero } = game;
    // Someone with a single skill to teach says so at once if there's nothing to be done.
    const no = npc.only && !npc.only.includes(hero.cls) ? npc.refuse
      : npc.skills.length === 1 && skillLevel(hero, npc.skills[0]) < skillCap(hero) ? refusal(hero, npc, npc.skills[0]) : null;
    if (no) return { title: npc.name, body: [el('p', { class: 'speech' }, no)] };
    return { title: npc.name, body: [
      el('p', { class: 'speech' }, `${npc.says} You have ${number(hero.gold)} gold, and I can take a skill up to ${Math.min(npc.upTo ?? 99, skillCap(hero))} for now.`),
      el('div', { class: 'rows' }, npc.skills.map((s) => {
        const cost = lessonPrice(hero, s), full = !!refusal(hero, npc, s);
        return el('div', { class: 'line' }, el('span', {}, el('strong', {}, SKILLS[s]), ` ${skillLevel(hero, s)}${hero.weapon.skill === s ? ', in use now' : ''}`),
          button(full ? 'As far as you can go' : `Train for ${number(cost)}`, () => attempt(() => learn(game, npc, s), 'skill'), { disabled: full || hero.gold < cost }));
      }))] };
  }
  function service(npc, words, label, cost, blesses) {
    const { hero } = game;
    const serve = () => {
      const problem = restore(game, cost);
      if (problem) return hooks.toast(problem);
      const { name } = (blesses && BLESSINGS[bless(game)]) || {};
      hooks.sound('heal');
      open.stay = false;
      close();
      hooks.toast(name ? `You feel whole again, and blessed against ${name} for ${BLESSING.time / 60} minutes.` : 'You feel whole again.');
    };
    return { title: npc.name, body: [el('p', { class: 'speech' }, words),
      blesses && el('p', { class: 'dim' }, `You also get a ${BLESSING.time / 60} minute blessing: ${BLESSING.share}% resistance to fire and ice, to death and lightning, to stuns, or to poison. Come back for another and they add up.`),
      el('div', { class: 'actions' }, button(cost ? `${label} for ${number(cost)} gold` : label, serve, { class: 'action main', disabled: hero.gold < cost }))] };
  }
  function heal(npc) {
    const { hero } = game;
    const words = npc.words ?? (hero.level < 5 ? 'You are new here, so this one is on the temple. Sit still.' : 'The temple asks a little, to keep the roof on. If you ever fall out there, I will call you back.');
    return service(npc, words, 'Heal me', healPrice(hero), true);
  }
  function osiris(npc) {
    return service(npc, game.slain.has('icedragon')
      ? 'The ice dragon is dead, and the dead sleep better for it. She will be back. Here, everything comes back.'
      : 'You are not dead, so this is a visit. Good. We ask nothing of visitors now. Rest here when you need to, and leave by the ring.', 'Be made whole', 0);
  }
  function anubis(npc) {
    return { title: npc.name, body: [
      el('p', { class: 'speech' }, 'I show the way. Take the road east and the second bridge south, by the pyramid. Beyond the tiger woods, in the far corner, lies the ice dragon. Ice does nothing to her, and when the ground turns pale, move.'),
      el('p', { class: 'speech' }, 'Stay out of the river, for the hippos’ sake. And the rats north of the road have a king. He hides behind a wall that isn’t one.')] };
  }
  function rest(npc) {
    return service(npc, npc.words ?? 'There’s ale, there’s talk, and there’s a bed upstairs if you want it.', 'Sleep until you’re whole', bedPrice(game.hero));
  }
  function advice(npc) {
    const tips = npc.tips ?? [
      'The big ones wind up before they swing. When the floor lights up, be somewhere else.',
      'The halls are full of walls that aren’t walls. Lean on them.',
      'Swim with your wind up. The sea has sharks, and the sharks have time.',
      'The ring in the square goes to every other ring, down to the fourth level. It doesn’t ask if you’re ready.',
      'The one covered in gold, in the square, sells rings from a closed box. Five thousand each, and mostly you get what you deserve.',
      'Skeletons don’t mind daggers or arrows much. They mind a mace.',
      'The ring that brings you home will take you back again, if you use a second one here.',
      'There’s a graveyard in the east of the island, past the marsh. Stand in the middle and you can go below, and come back. Bring a strong arm: the ice dragon is down there.',
      'Fire won’t trouble a salamander, or Daisy. Try ice.',
      'Wraiths would rather curse you from across the room. Wights bring the hail down on it. Keep walking.',
      'Behind Daisy’s altar the wall doesn’t quite meet. What’s in the crypt can’t be seen until it bites.',
      'Ironbar, out east by the pit, can make something of ore and ytrill. Trog Jr. hoards ytrill.',
      'You’ve met Trog Jr.? His father lives by the fires at the bottom of the fourth level. Don’t let him near his barrel.',
      'Two old knights live in a cave in the far north-east. Fighters come back from there changed.',
      'The library on the first level is where the orcs learned to read. I blame the librarians.',
    ];
    const at = (open.turn ?? Math.floor(game.time / 60)) % tips.length;
    return { title: npc.name, body: [el('p', { class: 'speech' }, tips[at]),
      el('div', { class: 'actions' }, button('Ask again', () => { open.turn = at + 1; redo(); }, { class: 'action main' }))] };
  }
  function locker(npc) {
    const { hero } = game;
    const mine = hero.bag.includes(chosen);
    const move = (item) => attempt(() => { const problem = hero.bag.includes(item) ? stow(game, item) : takeOut(game, item); if (!problem) chosen = null; return problem; }, 'pick');
    const actions = chosen ? [button(mine ? 'Put it away' : 'Take it out', () => move(chosen), { class: 'action main' })] : [];
    const grid = (items, empty) => el('div', { class: 'grid' }, items.length ? items.map((item) => tile(item, { onpick: (i) => { chosen = i; }, ondouble: move })) : el('p', { class: 'dim' }, empty));
    return { title: npc.name, wide: true, body: el('div', { class: 'split' },
      el('div', {}, el('h3', {}, `Locker, ${hero.locker.length} of ${LOCKER_SIZE}`), grid(hero.locker, 'Empty. What you leave here is safe.'),
        el('h3', {}, `Bag, ${hero.bag.length} of ${bagSize(hero)}`), grid(hero.bag, 'Nothing to put away.')),
      details(actions, 'Pick something to move it, or double-tap it.')) };
  }

  // The old masters: what they say, and what they can do for the hero.
  const deal = (label, work, toast) => el('div', { class: 'actions' }, button(label, () => {
      const problem = work(game);
      if (problem) { hooks.toast(problem); return; }
      hooks.sound('level');
      close();
      hooks.changed();
      hooks.toast(toast);
    }, { class: 'action main' }));
  const favour = (npc, words, label, work, toast) => ({ title: npc.name, body: [el('p', { class: 'speech' }, words), label && deal(label, work, toast)] });
  function smithy(npc) {
    const has = (base) => game.hero.bag.some((i) => i.base === base);
    const missing = ['ore', 'ytrill'].filter((b) => !has(b));
    const view = missing.length
      ? favour(npc, `Bring me ore and ytrill, and I’ll forge you a black broadsword, the best there is. You’re short of ${missing.join(' and ')}. Trog Jr. hoards ytrill, and the big ones deep down sometimes carry ore.`)
      : favour(npc, 'That’s ore, and that’s ytrill. Stand back.', `Forge the sword for ${number(FORGE_PRICE)} gold`, forge, 'The black broadsword is yours.');
    view.body.push(
      el('p', { class: 'speech' }, 'Or there’s this: an axe that comes back when you throw it. Hold it in your other hand, where a shield would go.'),
      deal(`Buy a returning axe for ${number(AXE_PRICE)} gold`, buyAxe, 'The axe is in your bag. Choose Offhand there, for either weapon set.'), guild(npc));
    return view;
  }
  function knighthood(npc) {
    const { hero } = game;
    if (hero.cls === 'knight') return favour(npc, 'Well met. My sister Harriette has a use for the dragon’s gem, should you ever come by it.');
    if (hero.cls !== 'fighter') return favour(npc, 'You came a long way to see an old knight. I make knights of fighters, and you’re no fighter.');
    if (hero.level < KNIGHT_LEVEL) return favour(npc, `You got past the griffins, so you’ve something in you. Come back at level ${KNIGHT_LEVEL} and we’ll talk about knighthood.`);
    return favour(npc, 'Kneel, if you want it. You keep all you know of fighting. The ring makes a vow of your healing: say it when you’re nearly done for, and you’ll be mended, cleansed and shielded.', 'Become a knight', knight, 'Rise. You are a knight, and the ring is yours.');
  }
  function agate(npc) {
    const { hero } = game;
    if (hero.cls !== 'knight') return favour(npc, 'I deal only with knights. Speak to my brother.');
    if (hero.boon) return favour(npc, 'I have taught you what I know. Go well.');
    return hero.bag.some((i) => i.base === 'agate')
      ? favour(npc, 'So she’s dead, and you did it. Give me the stone, and I’ll teach you what I know.', `Give the agate gem for ${AGATE_HEALTH} health`, giveAgate, `Your health is ${AGATE_HEALTH} higher, for good.`)
      : favour(npc, 'When a knight kills the dragon and brings me the agate gem she carries, I’ll have something to teach. Not before.');
  }
  // The masters of the other lands. What they want and give is in rules/lands/.
  function master(npc) {
    const view = asked(npc);
    view.body.push(guild(npc));
    return view;
  }
  function asked(npc) {
    const { hero } = game;
    const { needs = [], cls, refuse, lacking, words, label, gold, done, after } = npc.trade;
    if (cls && hero.cls !== cls) return favour(npc, refuse);
    if (isDone(hero, npc)) return favour(npc, after);
    const has = (base) => [...hero.bag, ...Object.values(hero.gear), ...Object.values(hero.spare)].some((i) => i?.base === base && !i.dire);
    if (!needs.every(has)) return favour(npc, lacking);
    return favour(npc, words, gold ? `${label} ${needs.length ? 'and ' : 'for '}${number(gold)} gold` : label, () => trade(game, npc), done);
  }
  // The last smith: four gems for a weapon with the hero's own name on it, and then the tale of it all.
  function lastsmith(npc) {
    const { hero } = game, missing = gemsMissing(hero), hard = hardMissing(hero), deeds = deedsOf(game), wears = hasRing(hero);
    const gem = (g) => el('p', { class: missing.includes(g) ? 'dim' : 'reward' }, `${missing.includes(g) ? '○' : '✓'} ${itemName(make(g))}`);
    const rough = (g) => el('p', { class: hard.includes(g) ? 'dim' : 'reward' }, `${hard.includes(g) ? '○' : '✓'} ${itemName(make(g))}`);
    const past = deeds.passed && el('div', { class: 'actions' }, button('What you’ve done', () => show('deeds'), { class: 'action' }));
    // The ring first: whoever has the four Hard gems has come for it.
    if (!hard.length && !wears) {
      const ring = ringFor(hero);
      chosen = ring;
      return { title: npc.name, wide: true, body: [
        el('p', { class: 'speech' }, 'Put those down. Slowly. I’ve heard of this being done, and the person who told me was lying. There’s enough here for one ring. One, ever. Give me your hand, I need the size.'),
        details([button(`Give the four Hard gems for ${itemName(ring)}`, () => {
          const problem = forgeRing(game);
          if (problem) { hooks.toast(problem); return; }
          chosen = null;
          hooks.sound('level');
          hooks.changed();
          show('deeds', itemName(ring));
        }, { class: 'action main' })], ''), past] };
    }
    const quest = deeds.passed && !wears && [el('h3', {}, 'The One Ring'), el('p', { class: 'dim' }, 'Turn on Hard mode for this land, under Bounties, and the rooms are shut again. Each gives a Hard gem. Four of those make one ring with your name on it.'), ...HARD_GEMS.map(rough)];
    if (missing.length) return { title: npc.name, body: [
      el('p', { class: 'speech' }, deeds.passed ? 'You again. The rooms fill up after a while, and I’ve still got the hammer. Four more gems, another weapon.' : 'Four rooms, four gems. Bring me all of them and I’ll make you one weapon, any kind you like. It’ll have your name on it. I only do this for people who come back down.'),
      ...GEMS.map(gem), ...(quest || []), past] };
    const kinds = Object.keys(NAMED), kind = open.kind ?? { martial: 'gloves', thief: 'dagger', hunter: 'bow', wizard: 'staff', thaum: 'staff', summoner: 'staff' }[hero.cls] ?? 'sword', made = namedFor(hero, kind);
    chosen = made;
    return { title: npc.name, wide: true, body: [
      el('p', { class: 'speech' }, 'All four. Well. Tell me what you want in your hand, and mind you mean it.'),
      el('div', { class: 'actions' }, kinds.map((k) => button(info(namedFor(hero, k)).short, () => { open.kind = k; redo(); }, { class: k === kind ? 'action main' : 'action', 'aria-pressed': String(k === kind) }))),
      details([button(`Give the four gems for ${itemName(made)}`, () => {
        const problem = forgeNamed(game, kind);
        if (problem) { hooks.toast(problem); return; }
        chosen = null;
        hooks.sound('level');
        hooks.changed();
        show('deeds', itemName(made));
      }, { class: 'action main' })], ''), ...(quest || []), past] };
  }
  // The page at the end. Reed's idea.
  function deeds(prize) {
    const { hero } = game, d = deedsOf(game), end = d.passed;
    const fact = (name, value) => el('div', {}, el('dt', {}, name), el('dd', {}, value));
    const short = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(2)} million` : number(Math.round(n)));
    return { title: end ? `${hero.name} passed the Final Test` : `${hero.name}’s deeds`, wide: true, body: [
      prize && el('p', { class: 'reward' }, `${prize}: it’s in your bag, and it’s still glowing.`),
      el('p', {}, `${end ? `Level ${end.level}` : `Level ${hero.level}`} ${classOf(hero).name.toLowerCase()}. ${end ? 'Nobody is left who hasn’t lost to you at least once.' : ''}`),
      el('dl', { class: 'tallies' },
        fact(end ? 'Time to pass the test' : 'Time played', lasted(end?.time ?? game.time)),
        fact('Creatures killed', number(d.kills)), fact('Bosses killed', number(d.bosses)), fact('Different bosses beaten', `${[...game.slain].filter((k) => MONSTERS[k]?.boss).length}`),
        fact('Gold earned', number(d.gold)), fact('Damage dealt', short(d.dealt)), fact('Hardest hit', number(Math.round(d.best))), fact('Damage taken', short(d.taken)), fact('Deaths', number(d.deaths)),
        fact('Weapon in hand', hero.gear.weapon ? itemName(hero.gear.weapon) : hero.gear.hands ? itemName(hero.gear.hands) : 'bare hands')),
      el('h3', {}, 'You, now'),
      el('dl', { class: 'tallies' }, fact('Health', number(hero.maxHp)), hero.maxMp > 0 && fact('Mana', number(hero.maxMp)), ...['str', 'dex', 'int', 'wis', 'con'].map((k) => fact(MOD_NAMES[k].replace(/^[+% ]*/, '').replace(/^./, (c) => c.toUpperCase()), String(hero.now[k])))),
      d.since > 60 && el('p', { class: 'dim' }, `Kills, gold, damage and deaths have been counted since ${lasted(d.since)} into this hero’s life. The game kept no count before that. The time and the different bosses go all the way back.`)] };
  }
  function captive(npc) {
    if (npc.key && !game.hero.bag.some((i) => i.base === npc.key)) return favour(npc, npc.locked);
    return favour(npc, npc.words, npc.label, () => free(game, npc), npc.thanks);
  }
  function quest() {
    const land = landOf(game), here = BOUNTIES[land], near = open.id === 'bounties';
    const first = currentQuest(game), ready = readyQuests(game), left = openQuests(game).filter((q) => !ready.includes(q));
    const paid = here.list.length - openQuests(game).length;
    const level = (q) => { const n = q.level ?? MONSTERS[q.kind].level; return el('span', { class: n > game.hero.level + 2 ? 'worse' : '' }, `Level ${n}`); };
    const pays = (q) => `${number(q.gold)} gold and ${number(q.xp)} experience${q.item ? `, and a ${itemName(q.item).toLowerCase()}` : ''}`;
    const row = (q, pick) => el('section', { class: q === first && pick ? 'land bounty on' : 'land bounty' },
      el('div', { class: 'head' }, el('h3', {}, q.title),
        pick && button(q === first ? 'Primary' : 'Make primary', () => { choosePrimary(game, q); hooks.sound('pick'); redo(); }, { class: 'action switch', 'aria-pressed': String(q === first), 'aria-label': `${q.title}: primary` })),
      el('p', { class: 'dim' }, level(q), `. ${q.where}.`),
      quarry(q) && el('p', { class: 'quarry' }, `Kill ${quarry(q)}.${pick && q.count > 1 ? ` ${tally(game, land, q)} so far.` : ''}`),
      q === first && pick && [el('p', {}, q.ask), el('p', { class: 'reward' }, `Pays ${pays(q)}.`)]);
    const prize = `${number(here.prize)} gold and a potion that gives ${THANKS} health for good`;
    const promise = !game.quest.prize && el('p', { class: 'reward' }, `Finish all ${here.list.length} for ${prize}.`);
    let now;
    if (!game.quest.taken) now = near
      ? [el('p', { class: 'speech' }, here.offer), promise,
        el('div', { class: 'actions' }, button(`Take all ${here.list.length} bounties`, () => {
          takeQuests(game);
          hooks.sound('quest');
          if (readyQuests(game).length) { redo(); return; }
          close();
          hooks.toast('All of them count from now on. Choose one to follow under Bounties.', `${here.list.length} bounties`);
        }, { class: 'action main' })),
        here.list.map((q) => row(q))]
      : [el('p', {}, here.find), promise];
    else if (prizeReady(game)) now = near
      ? [el('p', { class: 'speech' }, here.over), el('p', { class: 'reward' }, `That was the whole list: ${prize}.`),
        el('div', { class: 'actions' }, button('Take your reward', () => { takePrize(game); hooks.toast('The potion is in your bag. Use it from there.', 'Potion of thanks'); redo(); }, { class: 'action main' }))]
      : [el('p', {}, `Every bounty is done. Return to ${here.call} for your reward: ${prize}.`)];
    else if (!first && !ready.length) now = [el('p', { class: 'speech' }, here.over)];
    else now = [
      near && ready.length > 0 && [ready.map((q) => [el('h3', {}, q.title), el('p', { class: 'speech' }, q.done), el('p', { class: 'reward' }, `Pays ${pays(q)}.`)]),
        el('div', { class: 'actions' }, button(`Take ${number(ready.reduce((n, q) => n + q.gold, 0))} gold`, () => { finishQuests(game); redo(); }, { class: 'action main' }))],
      !near && ready.length > 0 && el('p', { class: 'better' }, `Done: ${ready.map((q) => q.title).join(', ')}. Return to ${here.call} to be paid.`),
      el('p', { class: 'dim' }, `${paid + ready.length} of ${here.list.length} bounties done. They all count at once. The primary is the one the map leads to.`),
      promise,
      left.map((q) => row(q, true))];
    // How it stands in the other lands.
    const others = near ? [] : Object.keys(BOUNTIES).filter((l) => l !== land && game.quests[l].taken && !game.quests[l].prize).sort(byAct).map((l) => {
      const all = BOUNTIES[l].list.length, done = readyQuests(game, l).length;
      return el('p', { class: 'dim' }, `${landTitle(l)}. ${prizeReady(game, l) ? `Every bounty done, and a reward waiting with ${BOUNTIES[l].call}` : `${all - openQuests(game, l).length} of ${all} done${done ? `, and ${done} to be paid` : ''}`}.`);
    });
    return { title: near ? NPCS.find((n) => n.id === here.giver).name : 'Bounties', body: [!near && el('h3', {}, landTitle(land)), now, others, hardWay(land)] };
  }

  // ---- hard mode ----

  const nameOf = (kind) => MONSTERS[kind].name.replace(/^./, (c) => c.toUpperCase());
  // The way to the panel below, wherever there is something to choose there.
  const hardWay = (land) => Object.keys(BOUNTIES).some((l) => beaten(game, l)) && el('div', { class: 'actions' },
    button(game.hard[land] ? `Hard mode: on in ${landTitle(land)}` : 'Hard mode', () => show('hard'), { class: 'action hardway' }));
  function hard() {
    const lands = Object.entries(BOUNTIES), open = lands.filter(([id]) => beaten(game, id)), shut = lands.filter(([id]) => !beaten(game, id));
    return { title: 'Hard mode', body: [
      el('p', {}, 'A land you’ve beaten can be made harder, and back again. Its creatures rise to your level, its lords grow past it and fight with one move more, and each leaves a tempering potion and something dire: better than any other gear, and fit for ten potions instead of five.'),
      open.map(([id]) => {
        const name = landTitle(id), on = !!game.hard[id], lords = lordsOf[id], done = lords.filter((k) => game.hardSlain.has(k));
        return el('section', { class: on ? 'land on' : 'land' },
          el('div', { class: 'head' }, el('h3', {}, name),
            button(on ? 'On' : 'Off', () => { const problem = setHard(game, id, !on); if (problem) hooks.toast(problem); else hooks.sound(on ? 'pick' : 'roar'); redo(); }, { class: 'action switch', role: 'switch', 'aria-checked': String(on), 'aria-label': `Hard mode in ${name}` })),
          el('p', { class: 'dim' }, `${nameOf(lordOf(id))} ${on ? 'is' : 'would be'} level ${hardLevel(lordOf(id), id, game.hero.level)}. ${done.length} of ${lords.length} lords beaten on Hard.`),
          el('p', { class: 'lords' }, lords.map((k) => el('span', { class: game.hardSlain.has(k) ? 'done' : '' }, `${game.hardSlain.has(k) ? '✓ ' : ''}${nameOf(k)}`))));
      }),
      shut.length > 0 && el('p', { class: 'dim' }, `Not beaten yet: ${shut.map(([id]) => `${landTitle(id)} (${nameOf(lordOf(id))})`).join(', ')}.`)] };
  }

  function groups(here, ways) {
    const landOfRing = (p) => p.land ?? 'kesmai', own = landOfRing(here);
    const made = ways.find((p) => p.id === here.to), out = made ? [[`This ring was made for ${landTitle(landOfRing(made))}`, [made]]] : [];
    // From town to town first: on a phone the rest is a long way down.
    const towns = ways.filter((p) => p !== made && landOfRing(p) !== own && (p.town || p.id === 'town'));
    towns.sort((a, b) => byAct(landOfRing(a), landOfRing(b)));
    if (towns.length) out.push(['The other acts', towns.map((p) => ({ ...p, name: landTitle(landOfRing(p)), act: true }))]);
    for (const land of [own, ...Object.keys(BOUNTIES).filter((l) => l !== own).sort(byAct)]) {
      const list = ways.filter((p) => p !== made && !towns.includes(p) && landOfRing(p) === land);
      if (list.length) out.push([`${landTitle(land)}${land === own ? ', where you are' : ''}`, list]);
    }
    return out;
  }
  function portal(here) {
    const about = ({ id, town, act, at: [x, y] }) => {
      if (act) return `${landLevels(game, landAt(x, y))}${game.hard[landAt(x, y)] ? ' on Hard' : ''}. You arrive in town, where it’s safe`;
      if (id === 'town') return 'Safe';
      if (id === 'under') return 'The underworld. Safe in the temple, monsters of level 8 to 12 outside it';
      if (id === 'grave') return 'In the wild east of the island';
      const beyond = !!LEVELS[levelAt(x, y)].land;
      // A town with no creatures of its own speaks for the level right below it.
      const level = beyond && town ? SPAWNS.map((s) => levelAt(s.box[0], s.box[1])).find((l) => LEVELS[l].land === LEVELS[levelAt(x, y)].land) : levelAt(x, y);
      const near = SPAWNS.filter(({ box: [x0, y0, x1, y1], water }) => !water && (beyond ? levelAt(x0, y0) === level : x >= x0 && x <= x1 && y >= y0 && y <= y1));
      const land = LEVELS[levelAt(x, y)].land ?? 'kesmai', hard = game.hard[land] ? 'Hard. ' : '';
      const levels = near.flatMap((s) => s.kinds.map(([kind]) => (hard ? hardLevel(kind, land, game.hero.level) : MONSTERS[kind].level)));
      if (town) return `${hard}Safe. Outside it, monsters of level ${Math.min(...levels)} to ${Math.max(...levels)}`;
      return `${hard}${LEVELS[levelAt(x, y)].name}. Monsters of level ${Math.min(...levels)} to ${Math.max(...levels)}`;
    };
    const landOfRing = (p) => p.land ?? 'kesmai';
    const go = (p) => { if (barred(game, landOfRing(p))) return; close(); travel(game, { x: p.at[0], y: p.at[1] }); hooks.sound('portal'); };
    if (here.only) {
      const below = PORTALS.find((p) => p.id === here.only);
      if (here.after) return { title: here.name, body: [
        el('p', {}, `Where the Hollow Sun hung there is a door of light. Beyond it: ${landTitle(landOfRing(below))}. A fire to rest by, and then four rooms with everyone you ever beat in them. You are level ${game.hero.level}.`),
        el('div', { class: 'actions' }, button(barred(game, landOfRing(below)) ? `Opens at level ${floorOf[landOfRing(below)]}` : 'Step through', () => go(below), { class: 'action main', disabled: barred(game, landOfRing(below)) }))] };
      return { title: here.name, body: [
        el('p', { class: 'speech' }, 'Someone cut words into the stone between the graves: urruku ya zi xul.'),
        el('p', {}, `They lead to the underworld. You go in alive, with all you carry, and you can leave whenever you like. The creatures there are level 8 to 12, and their ruler is worse. You are level ${game.hero.level}.`),
        el('div', { class: 'actions' }, button('Say the words', () => go(below), { class: 'action main' }))] };
    }
    const shut = (p) => (p.id === 'under' || p.hidden) && !game.explored[game.world.key(...p.at)] || !!p.after;
    const ways = PORTALS.filter((p) => p.id !== here.id && !shut(p) && (!p.only || p.only === here.id));
    return { title: here.name, body: [
      el('p', {}, `The ring hums. Where to? You are level ${game.hero.level}.`),
      hardWay(landOf(game)),
      // Where this ring led in the original comes first, then the other towns, its own land, and the rest.
      groups(here, ways).map(([title, list]) => [el('h3', {}, title), el('div', { class: 'rows' }, list.map((p) => { const no = barred(game, landOfRing(p)); return el('button', { class: 'action ring', disabled: no, onclick: () => go(p) }, p.name, el('small', {}, no ? (game.hero.level >= floorOf[landOfRing(p)] ? `Opens when ${called(MONSTERS[lordOf(sealed(game, landOfRing(p)))])} is dead` : `Opens at level ${floorOf[landOfRing(p)]}. You are level ${game.hero.level}`) : about(p))); }))]),
      PORTALS.some((p) => p.id === 'under' && shut(p)) && el('p', { class: 'dim' }, 'One ring is missing: the underworld’s. The way there is the graveyard, in the east of the island. After a first visit it is listed here.')] };
  }

  // ---- the hero ----

  function person() {
    const { hero } = game;
    const c = classOf(hero), d = weaponDamage(hero), guard = guardOf(hero), t = hero.thrown && weaponDamage(hero, hero.thrown), gate = gateOf(hero);
    const cell = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
    return { title: hero.name, wide: true, body: el('div', { class: 'split even' },
      el('div', {},
        el('div', { class: 'portrait' }, sprite(art, c.sprites[hero.body], 2), el('p', {}, `Level ${hero.level} ${c.name.toLowerCase()}`, el('br'), el('span', { class: 'dim' }, hero.level < MAX_LEVEL ? `${number(totalXp(hero))} experience, ${number(xpFor(hero.level) - hero.xp)} to go` : 'As far as anyone has gone'))),
        el('dl', { class: 'stats' }, Object.entries(STATS).map(([k, label]) => cell(label, String(hero.now[k])))),
        el('dl', { class: 'stats' },
          cell('Damage', `${Math.round(d.min)} to ${Math.round(d.max)}`), cell('Blow every', `${hero.weapon.interval} s`),
          t && cell('Thrown', `${Math.round(t.min)} to ${Math.round(t.max)}`), t && cell('Throws reach', `${hero.thrown.range} squares`),
          cell('Armour', String(hero.ac)), cell('Blows turned', `${Math.round(missShare(hero, hero.level) * 100)}%`),
          (c.parries || guard.odds > 0) && cell(guard.counter && guard.answers === 1 ? 'Counter' : 'Block', `${Math.round(guard.odds * 100)}%`),
          [['Fire and ice', 'fireproof'], ['Death magic', 'deathproof'], ['Lightning', 'stormproof'], ['Stun', 'stunproof'], ['Poison', 'poisonproof']].map(([label, k]) => hero[k] > 0 && cell(`${label} resistance`, `${hero[k]}%${hero[k] === CAP ? ' (most)' : ''}`)),
          c.magicStat && cell('Magic power', String(Math.round(hero.magicPower)))),
        el('div', { class: 'actions' }, button('What you’ve done', () => show('deeds'), { class: 'action' }))),
      el('div', {},
        el('h3', {}, 'Skills'),
        el('div', { class: 'rows' }, Object.entries(hero.skills).map(([s, v]) => {
          const full = v.level >= skillCap(hero);
          return el('div', { class: 'line skill' }, el('span', {}, el('strong', {}, SKILLS[s]), ` ${v.level}`), el('progress', { max: skillNeeds(v.level), value: full ? skillNeeds(v.level) : v.xp, 'aria-label': `${SKILLS[s]} practice` }));
        })),
        el('p', { class: 'dim' }, `Skills grow as you use them, up to ${skillCap(hero)} at your level.`),
        el('h3', {}, 'Abilities'),
        el('div', { class: 'rows' }, c.abilities.map((a) => el('div', { class: `line ability ${a.level > gate.now ? 'locked' : ''}` }, icon(a.icon),
          el('span', {}, el('strong', {}, a.name), el('small', {}, a.level > gate.now ? `Opens at ${gate.name} ${a.level}. ${a.text}` : `Key ${buttonsOf(c).indexOf(a) + 1}. ${a.text}${a.cost ? ` Costs ${costOf(hero, a)} ${c.pool}.` : ''}`))))))) };
  }

  let shown = null;
  function map() {
    const here = levelAt(game.me.to.x, game.me.to.y);
    const been = Object.keys(LEVELS).filter((id) => {
      const { x0, y0, x1, y1 } = LEVELS[id];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (game.explored[game.world.key(x, y)]) return true;
      return false;
    }).filter((id) => id !== 'inn' || here === 'inn');
    const landOfLevel = (id) => LEVELS[id].land ?? 'kesmai';
    if (!been.includes(shown) || !box.classList.contains('map')) shown = here;
    const lands = [...new Set(been.map(landOfLevel))].sort(byAct), levels = been.filter((id) => landOfLevel(id) === landOfLevel(shown));
    const tabs = (ids, name, on, pick) => ids.length > 1 && el('div', { class: 'tabs' }, ids.map((id) => el('button', { class: on(id) ? 'on' : '', 'aria-pressed': String(on(id)), onclick: () => { shown = pick(id); redo(); } }, name(id))));
    const canvas = el('canvas', { class: 'atlas', 'aria-label': `Map of ${LEVELS[shown].name.toLowerCase()}` });
    canvas.width = LEVELS[shown].x1 - LEVELS[shown].x0 < 100 ? 1000 : 1450;
    maps.large(canvas, game, shown);
    return { title: LEVELS[shown].name, wide: true, body: [
      tabs(lands, landTitle, (id) => id === landOfLevel(shown), (id) => (landOfLevel(here) === id ? here : been.find((l) => landOfLevel(l) === id))),
      tabs(levels, (id) => LEVELS[id].name, (id) => id === shown, (id) => id),
      el('div', { class: shown === 'island' ? 'sheet long' : 'sheet' }, canvas),
      el('p', { class: 'dim' }, 'White dots are stairs, blue is you, yellow is your primary bounty, and orange the others.')] };
  }

  function menu() {
    const s = hooks.settings;
    const range = (id, label, min, max, step, value, text, onchange) => {
      const out = el('output', { for: id }, text(value));
      return el('div', { class: 'range' }, el('label', { for: id }, label), out,
        el('input', { id, type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), oninput: (e) => { const v = Number(e.target.value); onchange(v); out.textContent = text(v); } }));
    };
    const keys = [['W A S D or arrows', 'Walk'], ['Shift', 'Run'], ['Space', 'Attack the nearest foe'], ['Tab', 'Next target'], ['1 to 8', 'Abilities'], ['Q, R, F, T', 'Balm, elixir, mugwort, recall ring'], ['E', 'Take a stair, or talk to someone near'], ['X', 'Swap weapon sets'], ['I, C, M, J', 'Bag, hero, map, bounties']];
    return { title: 'Menu', wide: true, body: el('div', { class: 'split even' },
      el('div', {},
        el('p', { class: 'dim' }, 'The game waits while a panel is open, and saves by itself.'),
        range('pace', 'Pace of the whole world', 50, 200, 5, Math.round(s.speed * 100), (v) => (v === 100 ? 'Normal' : `${v}%`), (v) => hooks.set('speed', v / 100)),
        range('zoom', 'Zoom', 1, hooks.maxZoom(), 1, s.zoom, (v) => `${v}×`, (v) => hooks.set('zoom', v)),
        range('volume', 'Sound', 0, 100, 5, Math.round(s.volume * 100), (v) => (v ? `${v}%` : 'Off'), (v) => hooks.set('volume', v / 100)),
        el('div', { class: 'actions' }, button('Back to the game', close, { class: 'action main' }),
          button('Change hero', () => { close(); hooks.leave(); }))),
      el('div', {}, el('h3', {}, 'Keys'), el('dl', { class: 'keys' }, keys.flatMap(([k, what]) => [el('dt', {}, k), el('dd', {}, what)])),
        el('p', { class: 'dim' }, 'By mouse or touch: press where you want to go and hold to steer. Press a foe to fight it, or a townsperson to talk.'),
        el('p', { class: 'dim' }, 'Map and creature art from the original Legends of Kesmai files. Icons by Lorc, Delapouite and others at game-icons.net, CC BY 3.0.'))) };
  }

  function fell({ by }) {
    return { title: 'You fell', body: [
      el('p', {}, `${by === 'the water' ? 'The water took you' : by === 'poison' ? 'The poison finished you' : by === 'fire' ? 'You burned' : by === 'the cold' ? 'You froze' : `${by.replace(/^./, (c) => c.toUpperCase())} was too much`}. ${landOf(game) === 'kesmai' ? 'The priest can call you back to the temple' : `You can be carried back to the town of ${BOUNTIES[landOf(game)].name}`}, for a tenth of your gold and a little of what you’ve learned. You keep everything you carry.`),
      el('div', { class: 'actions' }, button('Go back', () => { open.stay = false; close(); hooks.rise(); }, { class: 'action main' }))] };
  }
  function won() {
    const h = Math.floor(game.time / 3600), m = Math.round((game.time % 3600) / 60);
    return { title: 'Daisy is dead', body: [
      el('div', { class: 'portrait' }, sprite(art, 28, 3)),
      el('p', {}, `${game.hero.name} came out of the great hall alive, ${h ? `${h} ${h === 1 ? 'hour' : 'hours'} and ` : ''}${m} minutes after setting out. No one else ever has.`),
      el('p', {}, 'Her treasure is on the floor behind you, with an agate gem in it. Harriette, in the far north-east, will teach a knight something for that. That was Act 1. Act 2 is Leng, for levels 9 to 19, and the ring in the town square leads there. Or stay: Kesmai can now be played on Hard, from Bounties or the ring.'),
      el('div', { class: 'actions' }, button('Pick up the treasure', close, { class: 'action main' }))] };
  }

  return {
    show, close,
    begin(next) { game = next; if (open) { open.stay = false; close(); } },
    get open() { return open?.id ?? null; },
    talk(npc) { show(npc.role, npc); },
    toggle(id) { if (open?.id === id) close(); else if (!open?.stay) show(id); },
    npcs: NPCS,
  };
}
