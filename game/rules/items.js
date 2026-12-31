// Item types, random finds and shop stock. An item is { base, plus, mods, name, qty }.
// Saves name the bases, so rename what the hero reads, never the key.
//
// From the original: the prices of chain, plate, crossbow and recall
// ring, what the hides do, and which body armour beats which (three points here
// for each of its steps). ESTIMATE: every other price, and all weapon damage,
// speeds and drop rates. No source gives them.

const weapon = (name, icon, skill, min, max, interval, price, level, more) => ({ slot: 'weapon', name, icon, skill, min, max, interval, price, level, ...more });
const wear = (slot, name, icon, ac, price, level, more) => ({ slot, name, icon, ac, price, level, ...more });
const test = (short) => ({ short, glow: true, silver: true, rare: true, tone: 'legend', aura: 'gold', keep: true, text: 'Made of four gems and everything you did to get them. There is only one, and it knows whose it is.' });
const elite = { str: 18, dex: 18, int: 18, wis: 18, con: 14, hp: 220, regen: 6, haste: 10, nova: 6 };
// Riftborn things, by what each gives besides cold and stuns. See below.
const RARE = { rare: true, tone: 'legend' };
const born = (name, icon, skill, min, max, interval, mods, more, text) => weapon(name, icon, skill, min, max, interval, 45000, 34, { glow: true, ...RARE, ...more, mods: { flame: 8, ...mods }, text });
const wornBorn = (slot, name, icon, ac, fire, stun, mods, more, text) => wear(slot, name, icon, ac, 45000, 34, { ...RARE, ...more, mods: { fire, stun, ...mods }, text });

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
  // Reed's: the ones that return bounce from foe to foe, which is best in a crowd, and
  // Ydnac's is for one foe, and stuns. `stuns` is a chance, `burns` a share of the hero's
  // level each second. See heroThrow in combat.js.
  returnhammer: weapon('Returning hammer', 'hammer', 'mace', 12, 20, 1.2, 3000, 11, { blunt: true, range: 5, offhand: true, rare: true, bounces: true }),
  returnaxe: weapon('Returning axe', 'axe', 'mace', 11, 21, 1.2, 3000, 11, { range: 5, offhand: true, rare: true, bounces: true }),
  daisyhammer: weapon('Returning hammer', 'hammer', 'mace', 11, 19, 1.2, 3400, 11, { blunt: true, range: 5, offhand: true, rare: true, bounces: true, burns: 0.2 }),
  ydnachammer: weapon('Returning hammer', 'hammer', 'mace', 9, 17, 1.2, 3000, 11, { blunt: true, range: 5, offhand: true, rare: true, stuns: 15 }),
  lawhammer: weapon('Giant’s returning hammer', 'hammer', 'mace', 21, 36, 1.2, 13000, 20, { glow: true, blunt: true, range: 6, offhand: true, rare: true, bounces: true }),
  giantbow: weapon('Giant’s longbow', 'bow', 'bow', 28, 46, 1.5, 14000, 20, { glow: true, range: 9, twoHanded: true, rare: true }),
  giantcrossbow: weapon('Giant’s arbalest', 'crossbow', 'bow', 37, 61, 1.9, 14000, 20, { glow: true, range: 8, twoHanded: true, rare: true }),
  flail: weapon('Spiked flail', 'mace', 'mace', 9, 18, 1.2, 1500, 11, { blunt: true }),
  staff: weapon('Wooden staff', 'staff', 'staff', 1, 7, 1.1, 15, 1, { blunt: true, twoHanded: true }),
  ramstaff: weapon('Ram staff', 'staff', 'staff', 4, 11, 1.1, 450, 6, { blunt: true, twoHanded: true, mods: { magic: 1 } }),
  ebonystaff: weapon('Ebony staff', 'staff', 'staff', 8, 17, 1.1, 2200, 12, { blunt: true, twoHanded: true, mods: { magic: 3 } }),
  shortbow: weapon('Short bow', 'bow', 'bow', 1, 6, 1.2, 30, 1, { range: 6, twoHanded: true }),
  lightcrossbow: weapon('Crossbow', 'crossbow', 'bow', 3, 9, 1.8, 20, 3, { range: 6, twoHanded: true }),
  longbow: weapon('Longbow', 'bow', 'bow', 3, 10, 1.2, 240, 5, { range: 7, twoHanded: true }),
  crossbow: weapon('Heavy crossbow', 'crossbow', 'bow', 9, 20, 1.6, 1100, 10, { range: 7, twoHanded: true }),
  greatbow: weapon('Great bow', 'bow', 'bow', 11, 21, 1.2, 3000, 14, { range: 8, twoHanded: true }),

  // For the lands beyond Kesmai. `glow` weapons glow blue: they bite what common
  // steel can't, and so does anything of +3 or better (see hero.js). From the
  // original: that such weapons were needed, the greataxe, the halberd, the doom
  // crossbow and the gauntlets. The two sets, Yasnaki steel and dragonsteel, are new.
  silvermace: weapon('Silver mace', 'mace', 'mace', 9, 17, 1.15, 2600, 12, { silver: true, blunt: true, rare: true }),
  silverblade: weapon('Silver short sword', 'sword', 'sword', 7, 14, 0.95, 2400, 12, { silver: true, rare: true }),
  yasblade: weapon('Yasnaki longsword', 'katana', 'sword', 12, 22, 1, 5200, 15, { glow: true }),
  yasdagger: weapon('Yasnaki dagger', 'dagger', 'dagger', 10, 19, 0.75, 5000, 15, { glow: true }),
  yasmace: weapon('Yasnaki mace', 'mace', 'mace', 13, 24, 1.15, 5200, 15, { glow: true, blunt: true }),
  yasstaff: weapon('Yasnaki staff', 'staff', 'staff', 11, 21, 1.1, 5200, 15, { glow: true, blunt: true, twoHanded: true, mods: { magic: 5 } }),
  yasbow: weapon('Yasnaki bow', 'bow', 'bow', 14, 25, 1.2, 5400, 16, { glow: true, range: 8, twoHanded: true }),
  dragonblade: weapon('Dragonsteel sword', 'greatsword', 'sword', 17, 29, 1, 12000, 19, { glow: true }),
  dragondagger: weapon('Dragonsteel dagger', 'dagger', 'dagger', 14, 25, 0.75, 11500, 19, { glow: true }),
  dragonmace: weapon('Dragonsteel mace', 'mace', 'mace', 18, 31, 1.15, 12000, 19, { glow: true, blunt: true }),
  dragonstaff: weapon('Dragonsteel staff', 'staff', 'staff', 16, 27, 1.1, 12000, 19, { glow: true, blunt: true, twoHanded: true, mods: { magic: 8 } }),
  dragonbow: weapon('Dragonsteel bow', 'bow', 'bow', 19, 32, 1.2, 12500, 20, { glow: true, range: 8, twoHanded: true }),
  greataxe: weapon('Silver greataxe', 'axe', 'sword', 26, 44, 1.5, 9000, 16, { silver: true, glow: true, twoHanded: true, rare: true, text: 'Silver, and it glows. Nothing in the known lands is proof against it.' }),
  obsidianaxe: weapon('Obsidian axe', 'axe', 'mace', 23, 40, 1.2, 15000, 21, { range: 6, offhand: true, glow: true, rare: true, keep: true, bounces: 3, look: 'glass', text: 'Volcanic glass, older than the mountain. It comes back to the hand that threw it.' }),
  yetidagger: weapon('Brych’s misericorde', 'dagger', 'dagger', 13, 23, 0.75, 6000, 17, { glow: true, rare: true, keep: true, text: 'Brych, in the woods of Oakvael, lost it to the Yeti, and gives a knight a halberd for it.' }),
  halberd: weapon('Knight’s halberd', 'axe', 'sword', 24, 42, 1.4, 9000, 17, { glow: true, twoHanded: true, rare: true, keep: true }),
  doomcrossbow: weapon('Doom crossbow', 'crossbow', 'bow', 20, 34, 1.5, 9000, 16, { glow: true, range: 8, twoHanded: true, rare: true }),

  // For the UnderKingdom and Rift Glacier. The two sets, kobold steel and
  // Riftbound (once called cloudsteel, hence the keys), are new. `deep` things are
  // sold only down there, and what has a `land` turns up only in that one.
  // From the original: the hummingbird sword, the black rapier, Carfel's
  // daggers, the Overlord's staff, the Titan's maul, Thor's hammer and
  // Ulfang's spear, with who has each. ESTIMATE: all figures.
  koboldblade: weapon('Kobold steel sword', 'katana', 'sword', 24, 38, 1, 26000, 25, { glow: true, deep: true, land: 'underkingdom' }),
  kobolddagger: weapon('Kobold steel dagger', 'dagger', 'dagger', 19, 32, 0.75, 25000, 25, { glow: true, deep: true, land: 'underkingdom' }),
  koboldmace: weapon('Kobold steel mace', 'mace', 'mace', 25, 41, 1.15, 26000, 25, { glow: true, blunt: true, deep: true, land: 'underkingdom' }),
  koboldstaff: weapon('Kobold steel staff', 'staff', 'staff', 22, 35, 1.1, 26000, 25, { glow: true, blunt: true, twoHanded: true, deep: true, land: 'underkingdom', mods: { magic: 12 } }),
  koboldbow: weapon('Kobold steel bow', 'bow', 'bow', 26, 42, 1.2, 27000, 25, { glow: true, range: 8, twoHanded: true, deep: true, land: 'underkingdom' }),
  cloudblade: weapon('Riftbound sword', 'greatsword', 'sword', 32, 49, 1, 55000, 30, { glow: true, deep: true, land: 'rift' }),
  clouddagger: weapon('Riftbound dagger', 'dagger', 'dagger', 25, 41, 0.75, 53000, 30, { glow: true, deep: true, land: 'rift' }),
  cloudmace: weapon('Riftbound mace', 'mace', 'mace', 33, 53, 1.15, 55000, 30, { glow: true, blunt: true, deep: true, land: 'rift' }),
  cloudstaff: weapon('Riftbound staff', 'staff', 'staff', 29, 45, 1.1, 55000, 30, { glow: true, blunt: true, twoHanded: true, deep: true, land: 'rift', mods: { magic: 17 } }),
  cloudbow: weapon('Riftbound bow', 'bow', 'bow', 35, 54, 1.2, 56000, 30, { glow: true, range: 8, twoHanded: true, deep: true, land: 'rift' }),
  trollcleaver: weapon('Troll King’s cleaver', 'axe', 'sword', 62, 98, 1.6, 40000, 29, { glow: true, twoHanded: true, rare: true, tone: 'legend', mods: { str: 6, con: 3, crush: 15 }, text: 'He used it for the roast, and for guests who complained about the roast.' }),
  hummingbird: weapon('Hummingbird', 'katana', 'sword', 25, 38, 0.7, 40000, 27, { glow: true, silver: true, rare: true, keep: true, mods: { nova: 5, dex: 7, str: 5, con: 3 }, text: 'Vulcan’s best, stolen from his forge. So light that it strikes three times where another sword strikes twice.' }),
  blackrapier: weapon('Black rapier', 'sword', 'sword', 27, 42, 0.95, 40000, 28, { glow: true, rare: true, mods: { ac: 4 }, text: 'The Swordmaster’s. So narrow that it can hardly be seen.' }),
  carfeldagger: weapon('Carfel’s dagger', 'dagger', 'dagger', 21, 35, 0.75, 38000, 27, { silver: true, glow: true, range: 6, offhand: true, rare: true, text: 'Silver, with the mark of the Yasnaki. It comes back when thrown.' }),
  // The Overlord's own arms, new but for the staff. Only he leaves them, and what
  // he leaves is nearly always one of these. They are made for level 33: better than
  // Riftbound gear, which is sold in the next land, and not as good as Riftborn. ESTIMATE.
  overblade: weapon('Overlord’s sword', 'greatsword', 'sword', 36, 55, 1, 40000, 33, { glow: true, rare: true, tone: 'legend', mods: { str: 6, con: 3, leech: 4 }, text: 'He signed treaties with it. None of the others who signed are left.' }),
  overdagger: weapon('Overlord’s dagger', 'dagger', 'dagger', 28, 46, 0.75, 40000, 33, { glow: true, rare: true, tone: 'legend', mods: { dex: 6, str: 3 }, text: 'For matters he didn’t want to put to the council.' }),
  overmace: weapon('Overlord’s mace', 'mace', 'mace', 37, 59, 1.15, 40000, 33, { glow: true, blunt: true, rare: true, tone: 'legend', mods: { str: 4, wis: 6, magic: 6 }, text: 'It called the council to order, and kept it that way.' }),
  overlordstaff: weapon('Staff of the Overlord', 'staff', 'staff', 33, 50, 1.1, 40000, 33, { glow: true, blunt: true, twoHanded: true, rare: true, tone: 'legend', mods: { magic: 20, mp: 80, ac: 10, int: 6, wis: 6 }, text: 'Cold to the touch, and it hums when the dead are near.' }),
  overbow: weapon('Overlord’s bow', 'bow', 'bow', 40, 60, 1.2, 40000, 33, { glow: true, range: 9, twoHanded: true, rare: true, tone: 'legend', mods: { dex: 6, str: 3 }, text: 'His reach was longer than anyone at the far end of the corridor thought.' }),
  // Riftborn: what the lords of Rift Glacier leave, and nobody else. Better than the
  // Overlord's, not as good as sunsteel but for its powers. Each piece keeps out some
  // cold and shortens stuns, for that is how that land fights, and the weapons throw
  // fire now and then. The names are Reed's, the figures ESTIMATE.
  bornblade: born('Riftborn sword', 'greatsword', 'sword', 39, 58, 1, { str: 5 }, {}, 'It was never forged. Somebody pulled it out of the air, where the air was torn.'),
  borndagger: born('Riftborn dagger', 'dagger', 'dagger', 30, 49, 0.75, { dex: 5 }, {}, 'The edge is a gap. Whatever it touches ends up on both sides.'),
  bornmace: born('Riftborn mace', 'mace', 'mace', 40, 63, 1.15, { str: 4, wis: 6, magic: 8 }, { blunt: true }, 'It hums before a storm, and it’s always before a storm.'),
  bornstaff: born('Riftborn staff', 'staff', 'staff', 35, 53, 1.1, { magic: 22, mp: 100, int: 4, wis: 4 }, { blunt: true, twoHanded: true }, 'There’s a light at the end of it, a long way off.'),
  bornbow: born('Riftborn bow', 'bow', 'bow', 43, 64, 1.2, { dex: 5 }, { range: 9, twoHanded: true }, 'The arrow goes in at one place and comes out at another. Aim for the other.'),
  titanmaul: weapon('Titan’s maul', 'hammer', 'mace', 92, 142, 1.7, 60000, 31, { glow: true, blunt: true, twoHanded: true, rare: true, tone: 'legend', mods: { str: 7, con: 4, crush: 20 }, text: 'Few can lift it. Nobody forgets it.' }),
  thorhammer: weapon('Hammer of Thor', 'hammer', 'mace', 32, 52, 1.2, 60000, 31, { glow: true, blunt: true, range: 7, offhand: true, rare: true, mods: { flame: 10 }, text: 'It comes back when thrown.' }),
  ulfangspear: weapon('Ulfang’s spear', 'icespear', 'sword', 34, 52, 1.1, 60000, 32, { glow: true, silver: true, range: 7, offhand: true, rare: true, keep: true, bane: 'lucy', text: 'Made for one dragon. It bites Lucy half as deep again, and comes back when thrown.' }),

  // For the Ouradh Desert. All of it is new: sunsteel, which is sold only there
  // (`deep` is how far down a shop has to be to have it), and what its lords carry.
  sunblade: weapon('Sunsteel sword', 'katana', 'sword', 41, 61, 1, 100000, 35, { glow: true, deep: 35 }),
  sundagger: weapon('Sunsteel dagger', 'dagger', 'dagger', 32, 51, 0.75, 97000, 35, { glow: true, deep: 35 }),
  sunmace: weapon('Sunsteel mace', 'mace', 'mace', 42, 66, 1.15, 100000, 35, { glow: true, blunt: true, deep: 35 }),
  sunstaff: weapon('Sunsteel staff', 'staff', 'staff', 37, 56, 1.1, 100000, 35, { glow: true, blunt: true, twoHanded: true, deep: 35, mods: { magic: 23 } }),
  sunbow: weapon('Sunsteel bow', 'bow', 'bow', 45, 67, 1.2, 102000, 35, { glow: true, range: 8, twoHanded: true, deep: 35 }),
  // The last smith's, for the four gems. Each bears the name of whoever it was made for,
  // and all of them do about the same in a second. Reed's idea. ESTIMATE: the numbers.
  testsword: weapon('Sword of the Final Test', 'katana', 'sword', 76, 114, 1, 250000, 40, { ...test('Sword'), mods: { ...elite, leech: 6, flame: 45, spark: 45 } }),
  testgreat: weapon('Greatsword of the Final Test', 'axe', 'sword', 140, 210, 1.7, 250000, 40, { ...test('Greatsword'), twoHanded: true, mods: { ...elite, con: 20, hp: 320, leech: 6, crush: 30, flame: 45 } }),
  testdagger: weapon('Dagger of the Final Test', 'dagger', 'dagger', 57, 86, 0.75, 250000, 40, { ...test('Dagger'), mods: { ...elite, leech: 6, venom: 60, spark: 45 } }),
  testbow: weapon('Bow of the Final Test', 'bow', 'bow', 91, 137, 1.2, 250000, 40, { ...test('Bow'), range: 9, twoHanded: true, mods: { ...elite, leech: 6, twin: 15, frost: 45 } }),
  teststaff: weapon('Staff of the Final Test', 'staff', 'staff', 84, 125, 1.1, 250000, 40, { ...test('Staff'), blunt: true, twoHanded: true, mods: { ...elite, magic: 45, mp: 300, leech: 6, flame: 45, frost: 45 } }),
  patiencetooth: weapon('Patience’s tooth', 'dagger', 'dagger', 34, 54, 0.75, 110000, 35, { glow: true, silver: true, rare: true, mods: { con: 6, bleed: 18 }, text: 'She had about seventy of these, and was never in a hurry to use them.' }),
  thesskbow: weapon('Rib of Thessk', 'bow', 'bow', 48, 72, 1.2, 112000, 35, { glow: true, range: 9, twoHanded: true, rare: true, mods: { dex: 5 }, text: 'It bends as she did. It shoots further than any other bow.' }),
  mirage: weapon('Mirage', 'sword', 'sword', 38, 57, 0.8, 120000, 37, { glow: true, silver: true, rare: true, mods: { dex: 6, ac: 6 }, text: 'The queen’s. It’s never quite where it seems to be, so it gets there sooner.' }),
  noonstaff: weapon('Staff of Noon', 'staff', 'staff', 42, 62, 1.1, 120000, 37, { glow: true, blunt: true, twoHanded: true, rare: true, mods: { magic: 27, mp: 120, fire: 20 }, text: 'It casts no shadow.' }),
  doormaul: weapon('The Doorkeeper’s knocker', 'hammer', 'mace', 104, 160, 1.7, 118000, 36, { glow: true, blunt: true, twoHanded: true, rare: true, tone: 'legend', mods: { str: 9, con: 5, crush: 25 }, text: 'Once is enough. People come and see who it is.' }),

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
  griffinvest: wear('body', 'Griffin vest', 'scales', 9, 4200, 13, { weight: 'light', rare: true, mods: { dex: 1 } }),
  yasplate: wear('body', 'Yasnaki plate', 'plate', 13, 5600, 15, { weight: 'heavy' }),
  yasrobe: wear('body', 'Yasnaki robe', 'robe', 9, 5400, 15, { weight: 'light', mods: { mp: 40, magic: 4 } }),
  drakescale: wear('body', 'Drake scale armour', 'scales', 14, 12000, 17, { weight: 'light', rare: true, mods: { fire: 40 } }),
  dragonplate: wear('body', 'Dragonsteel plate', 'plate', 18, 13000, 19, { weight: 'heavy' }),
  dragonrobe: wear('body', 'Dragonsilk robe', 'robe', 13, 12500, 19, { weight: 'light', mods: { mp: 60, magic: 6 } }),
  wyrmhide: wear('body', 'Wyrm hide armour', 'scales', 15, 12500, 19, { weight: 'light' }),
  koboldplate: wear('body', 'Kobold steel plate', 'plate', 24, 27000, 25, { weight: 'heavy', deep: true, land: 'underkingdom' }),
  koboldrobe: wear('body', 'Kobold silk robe', 'robe', 18, 26500, 25, { weight: 'light', deep: true, land: 'underkingdom', mods: { mp: 90, magic: 9 } }),
  wyvernmail: wear('body', 'Royal wyvern armour', 'scales', 20, 26500, 25, { weight: 'light', deep: true, land: 'underkingdom' }),
  cloudplate: wear('body', 'Riftbound plate', 'plate', 31, 57000, 30, { weight: 'heavy', deep: true, land: 'rift' }),
  cloudrobe: wear('body', 'Riftbound robe', 'robe', 24, 56000, 30, { weight: 'light', deep: true, land: 'rift', mods: { mp: 130, magic: 13 } }),
  cloudscale: wear('body', 'Riftscale armour', 'scales', 26, 56000, 30, { weight: 'light', deep: true, land: 'rift' }),
  overplate: wear('body', 'Overlord’s plate', 'plate', 35, 40000, 33, { weight: 'heavy', rare: true, tone: 'legend', mods: { str: 5, con: 5, hp: 75, thorns: 30 }, text: 'Black, and so cold that frost grows on the inside.' }),
  overrobe: wear('body', 'Overlord’s robe', 'robe', 27, 40000, 33, { weight: 'light', rare: true, tone: 'legend', mods: { mp: 155, magic: 15, int: 5, wis: 5, con: 5, hp: 65, regen: 2 }, text: 'Purple, and much too long for anyone else.' }),
  overmail: wear('body', 'Overlord’s mail', 'scales', 29, 40000, 33, { weight: 'light', rare: true, tone: 'legend', mods: { dex: 5, con: 5, hp: 75, thorns: 30 }, text: 'He wore it under the purple. He trusted nobody.' }),
  bornplate: wornBorn('body', 'Riftborn plate', 'plate', 37, 10, 4, { str: 3, hp: 40 }, { weight: 'heavy' }, 'Snow falls on the inside of it, very slowly, and never lands.'),
  bornrobe: wornBorn('body', 'Riftborn robe', 'robe', 29, 10, 4, { mp: 165, magic: 16, int: 3, wis: 3, regen: 2 }, { weight: 'light' }, 'Cut from a piece of night sky. The stars on it aren’t ours.'),
  bornscale: wornBorn('body', 'Riftborn scales', 'scales', 31, 10, 4, { dex: 3, hp: 40 }, { weight: 'light' }, 'Shed by something that lives on the other side.'),
  sunplate: wear('body', 'Sunsteel plate', 'plate', 39, 103000, 35, { weight: 'heavy', deep: 35 }),
  sunrobe: wear('body', 'Sunsilk robe', 'robe', 31, 101000, 35, { weight: 'light', deep: 35, mods: { mp: 180, magic: 18 } }),
  sunscale: wear('body', 'Sun scale armour', 'scales', 33, 101000, 35, { weight: 'light', deep: 35 }),
  woodshield: wear('shield', 'Wooden shield', 'shield', 1, 25, 1),
  platedshield: wear('shield', 'Plated shield', 'shield', 2, 260, 5),
  steelshield: wear('shield', 'Steel shield', 'shield', 4, 1300, 11),
  yasshield: wear('shield', 'Yasnaki shield', 'shield', 6, 4600, 15),
  dragonshield: wear('shield', 'Dragonsteel shield', 'shield', 9, 11000, 19),
  koboldshield: wear('shield', 'Kobold steel shield', 'shield', 12, 24000, 25, { deep: true, land: 'underkingdom' }),
  cloudshield: wear('shield', 'Riftbound shield', 'shield', 16, 51000, 30, { deep: true, land: 'rift' }),
  overshield: wear('shield', 'Overlord’s shield', 'shield', 18, 40000, 33, { rare: true, tone: 'legend', mods: { death: 10, con: 5, hp: 45 }, text: 'His council stood behind it. He made sure of that.' }),
  bornshield: wornBorn('shield', 'Riftborn shield', 'shield', 19, 8, 4, { con: 4 }, {}, 'Whatever hits it goes somewhere else. Nobody has asked where.'),
  sunshield: wear('shield', 'Sunsteel shield', 'shield', 20, 93000, 35, { deep: 35 }),
  cap: wear('head', 'Leather cap', 'hood', 1, 20, 1),
  helm: wear('head', 'Steel helm', 'helm', 2, 200, 5),
  winghelm: wear('head', 'Winged helm', 'winghelm', 4, 1300, 11),
  yashelm: wear('head', 'Yasnaki helm', 'helm', 6, 4600, 15),
  dragonhelm: wear('head', 'Dragonsteel helm', 'winghelm', 8, 11000, 19),
  koboldhelm: wear('head', 'Kobold steel helm', 'winghelm', 11, 24000, 25, { deep: true, land: 'underkingdom' }),
  cloudhelm: wear('head', 'Riftbound helm', 'winghelm', 14, 51000, 30, { deep: true, land: 'rift' }),
  overcrown: wear('head', 'Overlord’s crown', 'crown', 16, 40000, 33, { rare: true, tone: 'legend', mods: { str: 5, dex: 5, int: 5, wis: 5, hp: 65 }, text: 'It never did come off easily.' }),
  bornhelm: wornBorn('head', 'Riftborn helm', 'winghelm', 17, 6, 4, { str: 3, dex: 3, int: 3, wis: 3 }, {}, 'You hear the west wind in it, even indoors.'),
  sunhelm: wear('head', 'Sunsteel helm', 'winghelm', 18, 93000, 35, { deep: 35 }),
  nooncrown: wear('head', 'Crown of the returned noon', 'winghelm', 20, 125000, 38, { rare: true, night: true, mods: { noon: 12, hp: 130, con: 6, str: 9, dex: 9, int: 9, wis: 9 }, text: 'You see further underground. It’s warm, and it’s always midday inside.' }),
  nighthelm: wear('head', 'Helm of night vision', 'winghelm', 13, 52000, 30, { rare: true, night: true, mods: { hp: 40 }, text: 'You see further underground.' }),
  gloves: wear('hands', 'Leather gloves', 'gloves', 1, 25, 1, { fist: 1 }),
  chaingloves: wear('hands', 'Chain gauntlets', 'gauntlet', 1, 260, 5, { fist: 4 }),
  steelgloves: wear('hands', 'Steel gauntlets', 'gauntlet', 2, 1200, 10, { fist: 9 }),
  crystalgloves: wear('hands', 'Crystal gauntlets', 'gauntlet', 3, 3000, 14, { fist: 15 }),
  yasgloves: wear('hands', 'Yasnaki gauntlets', 'gauntlet', 4, 5200, 16, { fist: 21, glow: true }),
  dragongloves: wear('hands', 'Dragonsteel gauntlets', 'gauntlet', 6, 12000, 20, { fist: 29, glow: true }),
  koboldgloves: wear('hands', 'Kobold steel gauntlets', 'gauntlet', 8, 26000, 25, { deep: true, land: 'underkingdom', fist: 38, glow: true }),
  cloudgloves: wear('hands', 'Riftbound gauntlets', 'gauntlet', 10, 55000, 30, { deep: true, land: 'rift', fist: 49, glow: true }),
  overgloves: wear('hands', 'Overlord’s gauntlets', 'gauntlet', 11, 40000, 33, { fist: 55, glow: true, rare: true, tone: 'legend', mods: { frost: 28, str: 5, dex: 5, int: 5, wis: 5, hp: 65 }, text: 'Whatever these take hold of goes numb.' }),
  borngloves: wornBorn('hands', 'Riftborn gauntlets', 'gauntlet', 12, 5, 3, { str: 3, dex: 4 }, { fist: 59, glow: true }, 'Your hands arrive a little before you do.'),
  sungloves: wear('hands', 'Sunsteel gauntlets', 'gauntlet', 13, 100000, 35, { deep: 35, fist: 62, glow: true }),
  puckgloves: wear('hands', 'Puck’s crystalline gauntlets', 'gauntlet', 6, 9000, 16, { fist: 42, glow: true, silver: true, rare: true, tone: 'legend', aura: 'blue', keep: true, mods: { dex: 5, laststand: 60 }, text: 'Puck folded the silk between the crystal and the Buddha’s patience. They shine brightest when things look worst. Puck, in Kaza’s hut on the glacier of the rift, can make them better.' }),
  // The same pair, made over in the rift: Reed's idea. `from` is what they were.
  moongloves: wear('hands', 'Puck’s moonsilver gauntlets', 'gauntlet', 12, 60000, 34, { fist: 66, glow: true, silver: true, rare: true, tone: 'legend', aura: 'silver', from: 'puckgloves', keep: true, mods: { dex: 10, str: 8, hp: 80, haste: 8, laststand: 180 }, text: 'The same crystal, with moonsilver poured into every crack. Puck says that the cracks were the point.' }),
  testgloves: wear('hands', 'Gauntlets of the Final Test', 'gauntlet', 22, 250000, 40, { ...test('Gauntlets'), fist: 104, mods: { ...elite, leech: 6, spark: 45, crush: 20 } }),
  boots: wear('feet', 'Leather boots', 'boots', 1, 20, 1),
  crocboots: wear('feet', 'Crocodile boots', 'boots', 2, 420, 7),
  steelboots: wear('feet', 'Steel boots', 'greaves', 3, 1300, 12),
  yasboots: wear('feet', 'Yasnaki boots', 'greaves', 5, 4600, 15),
  dragonboots: wear('feet', 'Dragonsteel boots', 'greaves', 7, 11000, 19),
  koboldboots: wear('feet', 'Kobold steel boots', 'greaves', 9, 24000, 25, { deep: true, land: 'underkingdom' }),
  cloudboots: wear('feet', 'Riftbound boots', 'greaves', 12, 51000, 30, { deep: true, land: 'rift' }),
  overboots: wear('feet', 'Overlord’s boots', 'greaves', 13, 40000, 33, { rare: true, tone: 'legend', mods: { dex: 4, fire: 15, hp: 35 }, text: 'You could hear him coming for the whole length of the corridor.' }),
  bornboots: wornBorn('feet', 'Riftborn boots', 'greaves', 14, 10, 3, { dex: 3 }, {}, 'They leave footprints in front of you.'),
  sunboots: wear('feet', 'Sunsteel boots', 'greaves', 15, 93000, 35, { deep: 35 }),
  furboots: wear('feet', 'Fur boots', 'boots', 3, 700, 8, { rare: true, mods: { fire: 25 }, text: 'Warm enough for the glacier.' }),
  // From the original, where a quest in another land gave them. Always at the tanner's here.
  featherboots: wear('feet', 'Feather fall boots', 'boots', 1, 600, 5, { rare: true, stocked: true, feather: true, text: 'You drift down through open air instead of falling.' }),
  // Bracers go on in pairs, one for each arm. ESTIMATE, as is all leg armour: the figures.
  bracer: wear('wrist', 'Leather bracer', 'bracer', 1, 20, 1),
  chainbracer: wear('wrist', 'Chain bracer', 'bracers', 1, 240, 5, { mods: { hp: 3 } }),
  steelbracer: wear('wrist', 'Steel bracer', 'bracers', 2, 1200, 11),
  yasbracer: wear('wrist', 'Yasnaki bracer', 'bracers', 3, 4400, 15),
  dragonbracer: wear('wrist', 'Dragonsteel bracer', 'bracers', 4, 10500, 19),
  koboldbracer: wear('wrist', 'Kobold steel bracer', 'bracers', 5, 23000, 25, { deep: true, land: 'underkingdom' }),
  cloudbracer: wear('wrist', 'Riftbound bracer', 'bracers', 7, 49000, 30, { deep: true, land: 'rift' }),
  overbracer: wear('wrist', 'Overlord’s bracer', 'bracers', 8, 40000, 33, { rare: true, tone: 'legend', mods: { str: 3, dex: 3, int: 3, wis: 3, stun: 10, hp: 24 }, text: 'One of two. He kept them in different rooms.' }),
  bornbracer: wornBorn('wrist', 'Riftborn bracer', 'bracers', 8, 4, 5, { str: 2, dex: 2, int: 2, wis: 2 }, {}, 'Cold on one side and warm on the other. It keeps changing its mind about which.'),
  sunbracer: wear('wrist', 'Sunsteel bracer', 'bracers', 9, 90000, 35, { deep: 35 }),
  leggings: wear('legs', 'Leather leggings', 'leggings', 1, 25, 1),
  chainleggings: wear('legs', 'Chain leggings', 'legplates', 2, 260, 5),
  steelleggings: wear('legs', 'Steel leggings', 'legplates', 3, 1300, 11),
  yasleggings: wear('legs', 'Yasnaki leggings', 'legplates', 5, 4800, 15),
  dragonleggings: wear('legs', 'Dragonsteel leggings', 'legplates', 7, 11500, 19),
  koboldleggings: wear('legs', 'Kobold steel leggings', 'legplates', 10, 25000, 25, { deep: true, land: 'underkingdom' }),
  cloudleggings: wear('legs', 'Riftbound leggings', 'legplates', 13, 53000, 30, { deep: true, land: 'rift' }),
  overleggings: wear('legs', 'Overlord’s leggings', 'legplates', 15, 40000, 33, { rare: true, tone: 'legend', mods: { con: 4, hp: 45 }, text: 'Worn thin at the knees, which is a surprise.' }),
  bornleggings: wornBorn('legs', 'Riftborn leggings', 'legplates', 16, 8, 3, { con: 3, hp: 30 }, {}, 'They have walked further than you have.'),
  sunleggings: wear('legs', 'Sunsteel leggings', 'legplates', 17, 96000, 35, { deep: 35 }),
  ring: wear('ring', 'Ring', 'ring', 0, 120, 3, { needsMods: true }),
  // Rings of one power each, in four grades: see makeRing. Their price goes by their strength.
  strring: wear('ring', 'Strength ring', 'ring', 0, 0, 1, { rare: true, power: 'str', short: 'Str' }),
  dexring: wear('ring', 'Dexterity ring', 'ring', 0, 0, 1, { rare: true, power: 'dex', short: 'Dex' }),
  intring: wear('ring', 'Intelligence ring', 'ring', 0, 0, 1, { rare: true, power: 'int', short: 'Int' }),
  wisring: wear('ring', 'Wisdom ring', 'ring', 0, 0, 1, { rare: true, power: 'wis', short: 'Wis' }),
  deathring: wear('ring', 'Death ring', 'ring', 0, 0, 1, { rare: true, power: 'death', short: 'Death', text: 'Weakens curses and death magic, and shortens fear and the stuns that some foes deal.' }),
  amulet: wear('amulet', 'Amulet', 'amulet', 0, 160, 5, { needsMods: true }),
  // For the four Hard gems, with the hero's name on it. Reed's idea. A power from each room:
  // twin from the summit, regrow from the trolls, gaze from the dead and breath from the dragons.
  onering: wear('ring', 'One Ring', 'ring', 0, 500000, 40, { rare: true, tone: 'legend', aura: 'gold', keep: true,
    mods: { undying: 100, str: 40, dex: 40, int: 40, wis: 40, con: 30, hp: 600, regen: 15, haste: 10, leech: 5, twin: 15, regrow: 2, gaze: 12, breath: 12 },
    text: 'Made of the four Hard gems. The smith put their hammer away afterwards. There won’t be another.' }),
  hummingbirdamulet: wear('amulet', 'Hummingbird amulet', 'amulet', 0, 30000, 26, { rare: true, keep: true, mods: { death: 40, dex: 4, str: 4, hp: 60, laststand: 70 }, text: 'The Troll King wore it. It calms the winds around the sword it’s named after.' }),
  noonlantern: wear('amulet', 'Noon Lantern', 'amulet', 0, 60000, 36, { rare: true, keep: true, night: true, mods: { lamp: 400, str: 9, dex: 9, int: 9, wis: 9, con: 9, hp: 130, regen: 4, death: 30 }, text: 'A little of the old noon, in black glass. It brightens as you fight, and then it’s midday. You see further underground, even in the pit of darkness.' }),

  antidote: { use: 'cure', name: 'Mugwort', icon: 'herb', price: 10, stack: true, text: 'Cures poison, breaks nets and frees your legs. For 3 seconds none of them can take hold again.' },
  recall: { use: 'recall', name: 'Recall ring', icon: 'recall', price: 150, sells: 25, stack: true, text: 'Takes you to the town square, once, after 5 seconds of standing still. Any attack or damage breaks it off, and you keep the ring. Use another in town to go back to where you left.' },

  ore: { name: 'Ore', icon: 'ore', price: 400, stack: true, keep: true, text: 'Any smith takes it for the guild. With ytrill, Ironbar forges it into a black broadsword, and Silvermoon into a silver greataxe.' },
  ytrill: { name: 'Ytrill', icon: 'ytrill', price: 400, stack: true, text: 'A rare metal. Ironbar can forge it, with ore, into a black broadsword.' },
  buddha: { name: 'Buddha figurine', icon: 'focus', price: 1000, stack: true, keep: true, text: 'Shidosha’s. Puck, in the garden over Leng’s gym, wants it, along with silk cloth.' },
  silkcloth: { name: 'Silk cloth', icon: 'scroll', price: 1000, stack: true, keep: true, text: 'A gift from Konran. Puck, in the garden over Leng’s gym, wants it, along with Shidosha’s Buddha.' },
  obsidianegg: { name: 'Obsidian egg', icon: 'agate', price: 1000, stack: true, keep: true, text: 'Vulcan, on the mountain top of Axe Glacier, makes an axe from it that comes back when thrown, and leaves its glass in whoever it hits.' },
  goldenegg: { name: 'Golden egg', icon: 'agate', price: 9000, stack: true, text: 'Of no use at all, and worth a great deal.' },
  drakepotion: { use: 'drake', name: 'Drake potion', icon: 'balm', price: 6000, stack: true, text: 'Raises your health by 8, for good. The body takes ten of them and no more.' },
  thankspotion: { use: 'thanks', name: 'Potion of thanks', icon: 'balm', price: 6000, stack: true, keep: true, tone: 'rare', text: 'Raises your health by 4, for good. There is one in each land, for whoever finishes every bounty there.' },
  temper: { use: 'temper', name: 'Tempering potion', icon: 'temper', price: 3000, stack: true, tone: 'rare', text: 'Pour it over a weapon, a piece of armour, a ring or an amulet to make it one better, for good. A thing takes five and no more, or ten if it’s dire.' },
  cellkey: { name: 'Key to a cell', icon: 'focus', price: 1000, stack: true, keep: true, text: 'Googog stole it from the Troll King. It opens the princess’s cell, in the jail below the palace.' },
  stockskey: { name: 'Key to the stocks', icon: 'focus', price: 1000, stack: true, keep: true, text: 'The drill sergeant had it on his belt. Someone in the Troll King’s courtyard has been waiting for it.' },
  crystalshaft: { name: 'Crystal shaft', icon: 'staff', price: 1000, stack: true, keep: true, text: 'Blue crystal, cracked at one end. Ulfang, the smith of Rift Glacier Town, has been looking for it.' },
  spearhead: { name: 'Spearhead', icon: 'icespear', price: 1000, stack: true, keep: true, text: 'It was broken off in a dragon. Ulfang, the smith of Rift Glacier Town, knows whose it is.' },
  moonsilver: { name: 'Moonsilver', icon: 'ore', price: 1000, stack: true, keep: true, text: 'Silver that shines blue in the dark. Puck, in Kaza’s hut on the glacier of the rift, can work it into the crystalline gauntlets.' },
  titanheart: { name: 'Titan’s heart', icon: 'agate', price: 1000, stack: true, keep: true, text: 'Stone, and still warm. Difrod, in Rift Glacier Town, teaches a knight something for it.' },
  riverheart: { name: 'The river’s heart', icon: 'agate', price: 2000, stack: true, keep: true, text: 'A green stone that beats, slowly. Haru, on the jetty of Tamarisk, knows what to do with it.' },
  blackglass: { name: 'Black glass', icon: 'ore', price: 2000, stack: true, keep: true, text: 'From the pit under the Temple of Noon. Sefa, the glassmaker of Tamarisk, can use it.' },
  summitgem: { name: 'Gem of the summit', icon: 'agate', price: 0, stack: true, keep: true, text: 'Cold and clear. The first of four. The last smith, by the last fire, can use them.' },
  trollgem: { name: 'Gem of the trolls', icon: 'agate', price: 0, stack: true, keep: true, text: 'Green, and it smells a little. The second of four, for the last smith.' },
  gravegem: { name: 'Gem of the dead', icon: 'agate', price: 0, stack: true, keep: true, text: 'If you hold it to your ear, somebody is complaining. The third of four, for the last smith.' },
  dragongem: { name: 'Gem of the dragons', icon: 'agate', price: 0, stack: true, keep: true, text: 'Still warm. The last of four, for the last smith.' },
  sunshard: { name: 'Splinter of noon', icon: 'agate', price: 2000, stack: true, keep: true, text: 'Warm, and too bright to look at. Sefa, the glassmaker of Tamarisk, can use it.' },
  bowl: { name: 'Bowl of peanut butter and bananas', icon: 'balm', price: 1000, stack: true, keep: true, text: 'It’s Elvis’s, and the Overlord stole it. Take it to Elvis, in the plaza of Kobold City, and he gives you the Immortal sapphire ring for it.' },
  kookoopotion: { use: 'royal', name: 'King Kookoo’s potion', icon: 'manapotion', price: 6000, stack: true, keep: true, text: 'Raises your health by 20 for good, and your mana too if you have any. It works once.' },
  // Those that the same rooms give on Hard. The last smith makes one ring of them.
  hardsummitgem: { name: 'Hard gem of the summit', icon: 'agate', price: 0, stack: true, keep: true, tone: 'legend', text: 'The same stone, but it hums. The first of four from Hard mode, for the last smith.' },
  hardtrollgem: { name: 'Hard gem of the trolls', icon: 'agate', price: 0, stack: true, keep: true, tone: 'legend', text: 'A chip in it closed up while you looked. The second of four from Hard mode.' },
  hardgravegem: { name: 'Hard gem of the dead', icon: 'agate', price: 0, stack: true, keep: true, tone: 'legend', text: 'Nobody in it is complaining. They’re waiting. The third of four from Hard mode.' },
  harddragongem: { name: 'Hard gem of the dragons', icon: 'agate', price: 0, stack: true, keep: true, tone: 'legend', text: 'Too hot to hold for long. The last of four from Hard mode, for the last smith.' },
  agate: { name: 'Agate gem', icon: 'agate', price: 1000, stack: true, keep: true, text: 'Daisy’s own. Harriette will know what to do with it, if you’re a knight.' },
};

// The two potions every hero has. They never run out, but each needs time to
// fill again. How they work is as a player remembers the original's. ESTIMATE: the waits.
export const DRAKE = { health: 8, most: 10 }; // ESTIMATE
export const THANKS = 4; // health that a potion of thanks gives
export const POTIONS = {
  balm: { name: 'Balm', icon: 'balm', cooldown: 12, time: 3.75, every: 0.75, share: 0.2, text: 'Heals 20% of your health every ¾ second, five times. Ready again after 12 seconds.' },
  elixir: { name: 'Elixir', icon: 'manapotion', cooldown: 20, text: 'Fills your health, mana and stamina at once. Ready again after 20 seconds.' },
};

export const MOD_NAMES = {
  str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intelligence', wis: 'wisdom',
  hp: 'health', mp: 'mana', ac: 'armour', magic: 'magic power', regen: 'healing', fire: '% protection from fire and ice', death: '% protection from death magic and stuns', stun: '% stun resistance', poison: '% poison resistance',
  flame: '% chance that a hit throws a fireball', spark: '% chance that a hit throws lightning, which jumps to two more foes',
  frost: '% chance that a hit throws ice, which slows for 3 seconds', crush: '% chance that a hit crushes and stuns',
  leech: '% of each blow’s damage comes back as health', haste: '% faster blows', thorns: 'damage to whoever hits you up close',
  venom: '% chance that a hit poisons and slows, up to three doses at once', barbs: '% chance that whoever hits you up close is poisoned and slowed',
  // Those of the lords' bracers and leggings: see trophies.js.
  stride: '% faster running', kick: '% harder kicks', wind: '% less stamina used', steady: '% chance to stand fast when something pushes you',
  chill: '% chance that whoever hits you up close is slowed for 3 seconds', web: '% chance that whoever hits you up close is stuck in a web for 2 seconds',
  quake: '% chance that a hit on you up close shakes the ground, which hurts and stuns everyone next to you',
  grit: '% less damage from foes while you have less than half your health', fury: '% more damage at the most, the more health you have lost',
  twin: '% chance that a copy of you strikes too', thunder: '% chance that a foe you kill calls lightning down on three others nearby',
  regrow: '% of your health back each second while you have less than half', mend: '% of your health back when you fall below a third, once a minute',
  fade: '% chance that a foe’s blow or spell goes right through you', guard: '% of a hard blow stopped, once every 10 seconds',
  scorch: 'damage each second to every foe next to you',
  laststand: 'health shield when you drop below 20% health, once every 10 minutes (Last Stand)',
  undying: '% of your health back instead of a killing blow, once every 10 minutes',
  // Those of procs.js.
  noon: '% chance that a hit brings a scrap of the sun down on them and everyone beside them', sand: '% chance that the ground swallows whoever you hit, which holds and hurts them',
  toll: '% chance that a hit rings the bell three times: hurts every foe within 3 squares and heals you a little', mirage: '% chance that a hit leaves a mirage of you, which foes go for instead',
  orbs: '% chance that a hit sends eight balls of lightning out in a ring', winter: '% chance that a hit bursts into ice around you, which hurts and slows every foe within 2 squares',
  gust: '% chance that a hit brings the west wind: half again as many blows for 4 seconds', cloud: '% chance that a hit leaves a storm cloud over them, which strikes four times',
  swords: '% chance that a hit sends three flying swords after them', bleed: '% chance that a hit makes them bleed for 4 seconds, and you drink it',
  gaze: '% chance that a hit draws the Overlord’s eye: they take a fifth more from everything for 5 seconds', ghosts: '% chance that a hit sends three spectres at them and those nearby',
  breath: '% chance that a hit breathes fire over everyone in front of you', drill: 'damage with every fifth hit in a row on the same foe',
  nova: '% chance that a hit stuns every foe within 2 squares for 2.5 seconds, bosses for 1',
  lamp: 'damage to every foe within 4 squares with every 20th hit: the lantern opens, stuns them for 1.5 seconds and heals you by 10%',
  shards: 'damage to a foe and everyone beside them with every fourth hit: each leaves a shard of glass in them, and the fourth blows them up',
};
// Damage that the + adds to a blow. A slow weapon strikes less often, so each of its
// blows gets more, or every point would be worth more on a quick one. ESTIMATE.
export const plusDamage = ({ interval }, plus = 0) => plus * 1.5 * Math.max(1, interval);
export const EFFECTS = ['flame', 'spark', 'frost', 'crush', 'leech', 'haste', 'thorns', 'venom', 'barbs',
  'stride', 'kick', 'wind', 'steady', 'chill', 'web', 'quake', 'grit', 'fury', 'twin', 'thunder', 'regrow', 'mend', 'fade', 'guard', 'scorch', 'laststand', 'undying',
  'noon', 'sand', 'toll', 'mirage', 'orbs', 'winter', 'gust', 'cloud', 'swords', 'bleed', 'gaze', 'ghosts', 'breath', 'drill', 'nova', 'lamp', 'shards']; // more than a number: shown in the colour of legends
const RANDOM_MODS = ['str', 'dex', 'con', 'int', 'wis', 'hp', 'mp', 'ac'];
// In the order the bag shows them.
export const SLOTS = {
  weapon: 'Weapon', shield: 'Offhand', head: 'Head', body: 'Body', legs: 'Legs', wrist: 'Bracer', wrist2: 'Bracer',
  hands: 'Hands', feet: 'Feet', amulet: 'Amulet', ring: 'Ring', ring2: 'Ring', ring3: 'Ring', ring4: 'Ring',
};
// Where a kind of thing can go, when there is more than one place for it.
const PLACES = { wrist: ['wrist', 'wrist2'], ring: ['ring', 'ring2', 'ring3', 'ring4'] };
export const placesFor = (item) => PLACES[info(item).slot] ?? [info(item).slot];

// What a dire thing has in place of its type's own figures is in `up`: see hard.js.
export const info = (item) => (item.up ? { ...BASES[item.base], ...item.up } : BASES[item.base]);
export const make = (base, qty = 1) => (BASES[base].stack ? { base, qty } : { base });

const OWNED = /’s|DoomOrc|Yasnaki|Rift(?:born|bound|scale)|Hummingbird|Overlord|Thor/; // names that keep their capital
export function itemName(item) {
  const b = info(item);
  let name = item.name ?? b.name;
  if (item.dire) name = `Dire ${item.name || OWNED.test(name) ? name : name.toLowerCase()}`;
  if (b.power) return `${name} ${powerOf(item)}`;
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
  // From the original: a +6 strength ring cost 6,000. ESTIMATE: the rest follow its square.
  // What else such a ring gives counts as on any other ring.
  const extra = Object.entries(item.mods ?? {}).filter(([k]) => k !== b.power).reduce((n, [k, v]) => n + v * (k === 'hp' || k === 'mp' || k === 'fire' ? 12 : k === 'stun' ? 40 : 70), 0);
  if (b.power) return Math.round((500 / 3) * pointsOf(item) ** 2 + extra);
  return Math.round((b.price + extra) * (1 + 0.6 * (item.plus ?? 0)));
}
// Dik was known for selling at three times what he paid, and here every shop does.
export const sellPrice = (item) => info(item).sells ?? Math.max(1, Math.round(price(item) / 3));
export const GRADES = { plain: 'Common', fine: 'Uncommon', rare: 'Rare', legend: 'Legendary' };
// What somebody makes for the hero, and what is wanted for that or for an errand. Reed's: purple.
const CRAFTED = new Set(['blacksword', 'greataxe', 'puckgloves', 'moongloves', 'halberd', 'obsidianaxe', 'hummingbird', 'ulfangspear', 'noonlantern', 'testsword', 'testgreat', 'testdagger', 'testbow', 'teststaff', 'testgloves', 'onering']);
const ERRANDS = new Set(['ore', 'ytrill', 'buddha', 'silkcloth', 'obsidianegg', 'cellkey', 'stockskey', 'crystalshaft', 'spearhead', 'moonsilver', 'titanheart', 'riverheart',
  'blackglass', 'sunshard', 'summitgem', 'trollgem', 'gravegem', 'dragongem', 'hardsummitgem', 'hardtrollgem', 'hardgravegem', 'harddragongem', 'bowl', 'agate', 'yetidagger', 'hummingbirdamulet', 'thankspotion', 'kookoopotion']);
export const questKind = (item) => (CRAFTED.has(item.base) ? 'Crafted' : ERRANDS.has(item.base) || item.name === 'Immortal sapphire ring' ? 'Quest item' : null);
export const rarity = (item) => (questKind(item) ? 'quest' : item.dire ? 'legend' : info(item).tone ? info(item).tone : item.grade ? item.grade : item.name ? 'legend' : (item.plus ?? 0) + Object.keys(item.mods ?? {}).length >= 3 ? 'rare' : item.plus || item.mods ? 'fine' : 'plain');

// How a thing glows by itself, 'blue', 'silver' or 'gold', if it does. Every legendary pair of gauntlets glows blue: Reed's.
export const auraOf = (item) => info(item).aura ?? (info(item).slot === 'hands' && rarity(item) === 'legend' ? 'blue' : null);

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

// `land` is where it is found: a set that belongs to another land is not.
export function randomGear(rng, level, { luck = 0, only, land } = {}) {
  const options = Object.entries(BASES).filter(([, b]) =>
    b.slot && !b.rare && !(land && b.land && b.land !== land) && b.level <= level + 1 && (b.needsMods || b.level >= (level > 25 ? level - 9 : Math.min(level - 6, 5))) && (!only || only(b)));
  if (!options.length) return null;
  const [base, b] = pick(rng, options);
  if (base === 'ring' && rng() < 0.5) return randomRing(rng, level < 10 ? 0 : level < 17 ? 1 : level < 28 ? 2 : level < 36 ? 4 : 5);
  if (b.slot === 'wrist' && level >= STEADY.from && rng() < STEADY.odds) return steadyBracer(rng, base, level, luck);
  const item = { base };
  if (!b.needsMods) {
    const plus = Math.min(level > 25 ? 7 : 5, Math.floor(rng() ** 2 * (1 + level / 3) + luck));
    if (plus) item.plus = plus;
  }
  const count = b.needsMods ? 1 + (rng() < 0.15 + luck * 0.3 ? 1 : 0) : rng() < 0.12 + luck * 0.3 ? 1 : 0;
  if (count) item.mods = randomMods(rng, level, count);
  return item;
}

// ---- bracers against stuns ----

// Reed's idea: bracers that shorten stuns and raise a stat besides. They turn up
// wherever bracers do, and every armourer keeps two. What they give adds up with
// a death ring's, to CAP at most (see hero.js). ESTIMATE: all of it.
export const STEADY = { from: 8, odds: 0.5, stun: { plain: 10, fine: 14, rare: 18, legend: 22 } };
const BEASTS = { bull: ['str'], cat: ['dex'], bear: ['con'], owl: ['int', 'wis'] };

export function steadyBracer(rng, base, level, luck = 0, beast = pick(rng, Object.keys(BEASTS))) {
  const grade = rollGrade(rng), rank = Object.keys(ODDS).indexOf(grade), n = 1 + Math.floor(level / 8) + rank;
  const plus = Math.min(level > 25 ? 7 : 5, Math.floor(rng() ** 2 * (1 + level / 3) + luck));
  return {
    base, grade, name: `${BASES[base].name} of the ${beast}`, ...(plus && { plus }),
    mods: { stun: STEADY.stun[grade], ...Object.fromEntries(BEASTS[beast].map((k) => [k, n])), ...(rank && { hp: rank * 6 }) },
  };
}

// ---- rings of one power, with a little of every stat besides ----

const POWERS = Object.keys(BASES).filter((base) => BASES[base].power);
export const DEATH = 5; // what one point is worth in a death ring, in per cent
const pointsOf = (item) => { const { power } = info(item), n = item.mods[power]; return power === 'death' ? n / DEATH : n; };
export const powerOf = (item) => { const { power } = info(item); return power === 'death' ? `${item.mods.death}%` : `+${item.mods[power]}`; };
// ESTIMATE: how likely each grade is, and what it gives by tier: what creatures
// drop on the first levels, then the jewelers of Kesmai, Leng, Oakvael, Axe
// Glacier, the UnderKingdom, Rift Glacier, the Ouradh Desert and the Final Test. The remake's strength rings run from +1 over +3 and +6 to +12.
export const ODDS = { plain: 0.5, fine: 0.3, rare: 0.15, legend: 0.05 };
export const POINTS = { plain: [1, 2, 3, 4, 5, 6, 7, 8, 9], fine: [2, 3, 5, 6, 7, 8, 9, 10, 12], rare: [3, 5, 7, 8, 9, 10, 11, 12, 14], legend: [6, 8, 10, 11, 12, 13, 14, 15, 17] };

// Reed's idea: every such ring also gives some of each stat it is not named for,
// each rolled by itself, and never more than 6. MOST is the best roll by tier. A
// better grade can't roll as low. A lord's ring gives more of them all at its level.
const STATS = ['str', 'dex', 'con', 'int', 'wis'];
export const MOST = [1, 2, 3, 4, 4, 5, 6, 6, 6]; // ESTIMATE, but for the 6
export const leastOf = (grade, tier) => 1 + Math.round((MOST[tier] - 1) * Object.keys(ODDS).indexOf(grade) / 5);
export function addStats(rng, ring, tier) {
  const { power } = info(ring), least = leastOf(ring.grade, tier);
  for (const k of STATS) if (k !== power) ring.mods[k] = least + Math.floor(rng() * (MOST[tier] - least + 1));
  return ring;
}
// Rings from before that have their one power only. How strong it is, without what
// tempering and Hard added, tells the tier.
export function enrich(rng, ring) {
  if (!ring || !info(ring).power || Object.keys(ring.mods).length > 1) return;
  const bare = pointsOf(ring) - (ring.tempered ?? 0) - (ring.dire ? DIRE_POINTS : 0);
  addStats(rng, ring, Math.max(0, POINTS[ring.grade].findLastIndex((n) => n <= bare)));
}

// For one day the jeweler of the last act sold rings with no numbers on them. They get them now.
export function mendRing(rng, ring) {
  const power = ring && info(ring).power, last = MOST.length - 1;
  if (!power || !ring.grade || Number.isFinite(ring.mods?.[power])) return;
  const { hp } = ring.mods ?? {};
  ring.mods = makeRing(ring.base, ring.grade, last).mods;
  addStats(rng, ring, last);
  if (hp) ring.mods.hp = hp;
}

export const DIRE_POINTS = 3; // what being dire adds to the power
export function makeRing(base, grade, tier) {
  const { power } = BASES[base], n = POINTS[grade][tier];
  return { base, grade, mods: { [power]: power === 'death' ? n * DEATH : n } };
}
export function rollGrade(rng) {
  let roll = rng();
  return Object.keys(ODDS).find((g) => (roll -= ODDS[g]) < 0) ?? 'plain';
}
export function randomRing(rng, tier) {
  const grade = rollGrade(rng);
  return addStats(rng, makeRing(pick(rng, POWERS), grade, tier), tier);
}

const STOCK = {
  armoury: (b) => ['sword', 'dagger', 'mace'].includes(b.skill) || ['chain', 'plate', 'shield', 'helm', 'winghelm', 'gauntlet', 'greaves', 'bracers', 'legplates'].includes(b.icon),
  weapons: (b) => b.slot === 'weapon',
  hides: (b) => ['leather', 'scales', 'hood', 'gloves', 'boots', 'bracer', 'leggings'].includes(b.icon),
  bows: (b) => b.skill === 'bow' || b.skill === 'staff' || b.icon === 'robe',
  jewels: (b) => b.needsMods,
};

export function stockFor(kind, level, rng, always = [], deep = 0) {
  if (kind === 'potions') return ['antidote', 'recall'].map((id) => make(id));
  // The two deep lands each sell their own set, whatever the hero's level.
  const land = !deep || deep >= 35 ? undefined : deep < 30 ? 'underkingdom' : 'rift';
  const wanted = (b) => STOCK[kind](b) && (!b.deep || deep >= (b.deep === true ? 1 : b.deep)) && !(land && b.land && b.land !== land);
  level = Math.min(level, !deep ? 24 : deep < 30 ? 31 : deep < 35 ? 35 : 40); // none of them has anything better to offer
  if (kind === 'jewels') return Array.from({ length: 6 }, () => randomGear(rng, level + 2, { only: wanted }));
  const plain = Object.entries(BASES)
    .filter(([, b]) => b.slot && wanted(b) && (b.stocked || (!b.rare && b.level <= level + 2 && b.level >= level - 7)))
    .map(([base]) => ({ base }));
  const special = Array.from({ length: 4 }, () => randomGear(rng, level + 1, { luck: 0.6, only: wanted }));
  const steady = [];
  if (kind === 'armoury' && level >= STEADY.from) {
    // Of the best make in the shop, and for two different kinds of hero.
    const best = plain.filter(({ base }) => BASES[base].slot === 'wrist').sort((a, b) => BASES[b.base].level - BASES[a.base].level)[0];
    const beasts = Object.keys(BEASTS), first = Math.floor(rng() * beasts.length);
    if (best) for (const n of [first, first + 1 + Math.floor(rng() * (beasts.length - 1))]) steady.push(steadyBracer(rng, best.base, level, 0, beasts[n % beasts.length]));
  }
  return [...always.map((base) => ({ base })), ...plain, ...steady, ...special];
}
