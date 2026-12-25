// Item types, random finds and shop stock. An item is { base, plus, mods, name, qty }.
// Saves name the bases, so rename what the hero reads, never the key.
//
// From the original: the prices of chain, plate, crossbow and recall
// ring, what the hides do, and which body armour beats which (three points here
// for each of its steps). ESTIMATE: every other price, and all weapon damage,
// speeds and drop rates. No source gives them.

const weapon = (name, icon, skill, min, max, interval, price, level, more) => ({ slot: 'weapon', name, icon, skill, min, max, interval, price, level, ...more });
const wear = (slot, name, icon, ac, price, level, more) => ({ slot, name, icon, ac, price, level, ...more });

export const BASES = {
  dagger: weapon('Dagger', 'dagger', 'dagger', 1, 5, 0.75, 10, 1),
  silverdagger: weapon('Silver dagger', 'dagger', 'dagger', 2, 7, 0.75, 260, 5, { silver: true }),
  misericorde: weapon('Misericorde', 'dagger', 'dagger', 5, 11, 0.75, 900, 9),
  nightblade: weapon('Night blade', 'dagger', 'dagger', 8, 16, 0.75, 2600, 13),
  shortsword: weapon('Short sword', 'sword', 'sword', 2, 6, 1, 20, 1),
  longsword: weapon('Longsword', 'sword', 'sword', 2, 9, 1, 60, 3),
  greatsword: weapon('Greatsword', 'greatsword', 'sword', 5, 15, 1.4, 220, 5, { twoHanded: true }),
  katana: weapon('Katana', 'katana', 'sword', 5, 12, 1, 480, 8),
  broadsword: weapon('Broadsword', 'sword', 'sword', 8, 16, 1, 1400, 11),
  blacksword: weapon('Black broadsword', 'sword', 'sword', 12, 23, 1.05, 3000, 13, { rare: true }),
  silversword: weapon('Silver longsword', 'sword', 'sword', 8, 16, 1, 2400, 11, { silver: true, rare: true }),
  mace: weapon('Mace', 'mace', 'mace', 2, 7, 1.1, 25, 1, { blunt: true }),
  hammer: weapon('War hammer', 'hammer', 'mace', 5, 12, 1.2, 260, 6, { blunt: true }),
  returnhammer: weapon('Returning hammer', 'hammer', 'mace', 9, 17, 1.2, 3000, 11, { blunt: true, range: 5, offhand: true, rare: true }),
  returnaxe: weapon('Returning axe', 'axe', 'mace', 8, 18, 1.2, 3000, 11, { range: 5, offhand: true, rare: true }),
  flail: weapon('Spiked flail', 'mace', 'mace', 9, 18, 1.2, 1500, 11, { blunt: true }),
  staff: weapon('Wooden staff', 'staff', 'staff', 1, 7, 1.1, 15, 1, { blunt: true, twoHanded: true }),
  ramstaff: weapon('Ram staff', 'staff', 'staff', 4, 11, 1.1, 450, 6, { blunt: true, twoHanded: true, mods: { magic: 1 } }),
  ebonystaff: weapon('Ebony staff', 'staff', 'staff', 8, 17, 1.1, 2200, 12, { blunt: true, twoHanded: true, mods: { magic: 3 } }),
  shortbow: weapon('Short bow', 'bow', 'bow', 1, 6, 1.2, 30, 1, { range: 6, twoHanded: true }),
  lightcrossbow: weapon('Crossbow', 'crossbow', 'bow', 3, 9, 1.8, 20, 3, { range: 6, twoHanded: true }),
  longbow: weapon('Longbow', 'bow', 'bow', 3, 10, 1.2, 240, 5, { range: 7, twoHanded: true }),
  crossbow: weapon('Heavy crossbow', 'crossbow', 'bow', 9, 20, 1.6, 1100, 10, { range: 7, twoHanded: true }),
  greatbow: weapon('Great bow', 'bow', 'bow', 11, 21, 1.2, 3000, 14, { range: 8, twoHanded: true }),

  robe: wear('body', 'Robe', 'robe', 1, 20, 1, { weight: 'light', mods: { mp: 5 } }),
  magerobe: wear('body', 'Mage’s robe', 'robe', 3, 400, 6, { weight: 'light', mods: { mp: 12, magic: 1 } }),
  archrobe: wear('body', 'Archmage’s robe', 'robe', 6, 2200, 12, { weight: 'light', mods: { mp: 25, magic: 2 } }),
  leather: wear('body', 'Leather armour', 'leather', 2, 25, 1, { weight: 'light' }),
  chain: wear('body', 'Chainmail', 'chain', 5, 25, 3, { weight: 'heavy' }),
  plate: wear('body', 'Plate armour', 'plate', 8, 100, 4, { weight: 'heavy' }),
  trollvest: wear('body', 'Troll hide armour', 'leather', 5, 320, 6, { weight: 'light' }),
  wyvernplate: wear('body', 'Wyvern scale armour', 'scales', 5, 320, 7, { weight: 'light' }),
  lizard: wear('body', 'Salamander scale armour', 'scales', 5, 700, 8, { weight: 'light', mods: { fire: 30 } }),
  dragonscale: wear('body', 'Dragon scale armour', 'scales', 11, 9000, 13, { weight: 'light', rare: true, mods: { fire: 50 } }),
  woodshield: wear('shield', 'Wooden shield', 'shield', 1, 25, 1),
  platedshield: wear('shield', 'Plated shield', 'shield', 2, 260, 5),
  steelshield: wear('shield', 'Steel shield', 'shield', 4, 1300, 11),
  cap: wear('head', 'Leather cap', 'hood', 1, 20, 1),
  helm: wear('head', 'Steel helm', 'helm', 2, 200, 5),
  winghelm: wear('head', 'Winged helm', 'winghelm', 4, 1300, 11),
  gloves: wear('hands', 'Leather gloves', 'gloves', 1, 25, 1, { fist: 1 }),
  chaingloves: wear('hands', 'Chain gauntlets', 'gauntlet', 1, 260, 5, { fist: 4 }),
  steelgloves: wear('hands', 'Steel gauntlets', 'gauntlet', 2, 1200, 10, { fist: 9 }),
  crystalgloves: wear('hands', 'Crystal gauntlets', 'gauntlet', 3, 3000, 14, { fist: 15 }),
  boots: wear('feet', 'Leather boots', 'boots', 1, 20, 1),
  crocboots: wear('feet', 'Crocodile boots', 'boots', 2, 420, 7),
  steelboots: wear('feet', 'Steel boots', 'greaves', 3, 1300, 12),
  // From the original, where a quest in another land gave them. Always at the tanner's here.
  featherboots: wear('feet', 'Feather fall boots', 'boots', 1, 600, 5, { rare: true, stocked: true, feather: true, text: 'You drift down through open air instead of falling.' }),
  ring: wear('ring', 'Ring', 'ring', 0, 120, 3, { needsMods: true }),
  amulet: wear('amulet', 'Amulet', 'amulet', 0, 160, 5, { needsMods: true }),

  antidote: { use: 'cure', name: 'Mugwort', icon: 'herb', price: 10, stack: true, text: 'Cures poison.' },
  recall: { use: 'recall', name: 'Recall ring', icon: 'recall', price: 150, sells: 25, stack: true, text: 'Takes you to the town square, once. Use another in town to go back to where you left.' },

  ore: { name: 'Ore', icon: 'ore', price: 400, stack: true, text: 'Ironbar can forge this, with ytrill, into a black broadsword.' },
  ytrill: { name: 'Ytrill', icon: 'ytrill', price: 400, stack: true, text: 'A rare metal. Ironbar can forge it, with ore, into a black broadsword.' },
  agate: { name: 'Agate gem', icon: 'agate', price: 1000, stack: true, keep: true, text: 'Daisy’s own. Harriette will know what to do with it, if you’re a knight.' },
};

// The two potions every hero has. They never run out, but each needs time to
// fill again. How they work is as a player remembers the original's. ESTIMATE: the waits.
export const POTIONS = {
  balm: { name: 'Balm', icon: 'balm', cooldown: 12, time: 3.75, every: 0.75, share: 0.2, text: 'Heals 20% of your health every ¾ second, five times. Ready again after 12 seconds.' },
  elixir: { name: 'Elixir', icon: 'manapotion', cooldown: 20, text: 'Fills your health, mana and stamina at once. Ready again after 20 seconds.' },
};

export const MOD_NAMES = {
  str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intellect', wis: 'wisdom',
  hp: 'health', mp: 'mana', ac: 'armour', magic: 'magic power', regen: 'healing', fire: '% protection from fire and ice',
};
const RANDOM_MODS = ['str', 'dex', 'con', 'int', 'wis', 'hp', 'mp', 'ac'];
export const SLOTS = { weapon: 'Weapon', shield: 'Offhand', body: 'Body', head: 'Head', hands: 'Hands', feet: 'Feet', ring: 'Ring', amulet: 'Amulet' };

export const info = (item) => BASES[item.base];
export const make = (base, qty = 1) => (BASES[base].stack ? { base, qty } : { base });

export function itemName(item) {
  const b = info(item);
  let name = item.name ?? b.name;
  if (!item.name && b.needsMods && item.mods) name += ` of ${MOD_NAMES[Object.keys(item.mods)[0]]}`;
  return item.plus ? `${name} +${item.plus}` : name;
}

// All bonuses of an item, with those of its type.
export function mods(item) {
  const out = { ...info(item).mods };
  for (const [k, v] of Object.entries(item.mods ?? {})) out[k] = (out[k] ?? 0) + v;
  return out;
}

export function price(item) {
  const b = info(item);
  const extra = Object.entries(item.mods ?? {}).reduce((n, [k, v]) => n + v * (k === 'hp' || k === 'mp' || k === 'fire' ? 12 : 70), 0);
  return Math.round((b.price + extra) * (1 + 0.6 * (item.plus ?? 0)));
}
// Dik was known for selling at three times what he paid, and here every shop does.
export const sellPrice = (item) => info(item).sells ?? Math.max(1, Math.round(price(item) / 3));
export const rarity = (item) => (item.name ? 'legend' : (item.plus ?? 0) + Object.keys(item.mods ?? {}).length >= 3 ? 'rare' : item.plus || item.mods ? 'fine' : 'plain');

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

function randomMods(rng, level, count) {
  const out = {};
  for (let i = 0; i < count; i++) {
    const k = pick(rng, RANDOM_MODS);
    const size = 1 + Math.floor((rng() * level) / 6);
    out[k] = (out[k] ?? 0) + (k === 'hp' || k === 'mp' ? size * 6 : size);
  }
  return out;
}

export function randomGear(rng, level, { luck = 0, only } = {}) {
  const options = Object.entries(BASES).filter(([, b]) =>
    b.slot && !b.rare && b.level <= level + 1 && b.level >= Math.min(level - 6, 5) && (!only || only(b)));
  const [base, b] = pick(rng, options);
  const item = { base };
  if (!b.needsMods) {
    const plus = Math.min(5, Math.floor(rng() ** 2 * (1 + level / 3) + luck));
    if (plus) item.plus = plus;
  }
  const count = b.needsMods ? 1 + (rng() < 0.15 + luck * 0.3 ? 1 : 0) : rng() < 0.12 + luck * 0.3 ? 1 : 0;
  if (count) item.mods = randomMods(rng, level, count);
  return item;
}

const STOCK = {
  armoury: (b) => ['sword', 'dagger', 'mace'].includes(b.skill) || ['chain', 'plate', 'shield', 'helm', 'winghelm', 'gauntlet', 'greaves'].includes(b.icon),
  weapons: (b) => b.slot === 'weapon',
  hides: (b) => ['leather', 'scales', 'hood', 'gloves', 'boots'].includes(b.icon),
  bows: (b) => b.skill === 'bow' || b.skill === 'staff' || b.icon === 'robe',
  jewels: (b) => b.needsMods,
};

export function stockFor(kind, level, rng) {
  if (kind === 'potions') return ['antidote', 'recall'].map((id) => make(id));
  const wanted = STOCK[kind];
  if (kind === 'jewels') return Array.from({ length: 6 }, () => randomGear(rng, level + 2, { only: wanted }));
  const plain = Object.entries(BASES)
    .filter(([, b]) => b.slot && wanted(b) && (b.stocked || (!b.rare && b.level <= level + 2 && b.level >= level - 7)))
    .map(([base]) => ({ base }));
  const special = Array.from({ length: 4 }, () => randomGear(rng, level + 1, { luck: 0.6, only: wanted }));
  return [...plain, ...special];
}
