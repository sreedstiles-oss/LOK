// Picks the icons the game uses out of the game-icons.net set.
//
//   npm pack @iconify-json/game-icons   (then unpack it)
//   node tools/build_icons.mjs path/to/icons.json > game/ui/icons.js

import { readFileSync } from 'node:fs';

const PICKS = {
  dagger: 'plain-dagger', sword: 'broadsword', greatsword: 'two-handed-sword', katana: 'katana', mace: 'flanged-mace',
  hammer: 'warhammer', axe: 'battle-axe', staff: 'wizard-staff', bow: 'pocket-bow', crossbow: 'crossbow', robe: 'robe', leather: 'leather-armor',
  scales: 'scale-mail', chain: 'chain-mail', plate: 'breastplate', shield: 'round-shield', hood: 'light-helm', helm: 'visored-helm',
  winghelm: 'viking-helmet', crown: 'crown', gloves: 'gloves', gauntlet: 'gauntlet', boots: 'boots', greaves: 'steeltoe-boots', bracer: 'bracer', bracers: 'bracers', leggings: 'trousers', legplates: 'armored-pants', ring: 'ring',
  amulet: 'gem-pendant', balm: 'health-potion', manapotion: 'round-potion', temper: 'fizzing-flask', herb: 'herbs-bundle', scroll: 'tied-scroll', gold: 'two-coins',
  heavyblow: 'sword-clash', sweep: 'spinning-sword', roar: 'shouting', stunroar: 'sonic-shout', heal: 'healing', brace: 'vibrating-shield', strength: 'biceps',
  light: 'sun', refresh: 'health-normal', vow: 'templar-shield', kick: 'high-kick', jumpkick: 'jump-across', focus: 'meditation', flurry: 'punch-blast', mend: 'lotus-flower', roundhouse: 'tornado-discs', bash: 'mighty-force', stormfist: 'fire-punch',
  hide: 'hooded-figure', decoy: 'scarecrow', trap: 'wolf-trap', knives: 'thrown-daggers', venom: 'poison-bottle', speed: 'sprint', shadowstep: 'cloak-dagger', riposte: 'fencer',
  missile: 'missile-swarm', magicshield: 'magic-shield', fireball: 'fireball', icespear: 'ice-spear', firestorm: 'fire-zone',
  curse: 'evil-hand', stun: 'star-swirl', turn: 'holy-symbol', lightning: 'lightning-storm', death: 'death-skull',
  icestorm: 'ice-bolt', nova: 'beams-aura', recall: 'engagement-ring', ore: 'ore', ytrill: 'crystal-cluster', agate: 'gems',
  cairn: 'stone-pile', bramble: 'thorny-vine', wisp: 'candle-flame', bell: 'ringing-bell', unite: 'linked-rings', rally: 'convergence-target', trade: 'body-swapping',
  thornring: 'crown-of-thorns', fallingstone: 'burning-meteor', standingstones: 'stone-wall', firethorns: 'flame-spin', greenhour: 'sprout', longnote: 'sound-waves',
  rockslide: 'falling-rocks', hedgewall: 'vines', moonrise: 'moon', wildfire: 'fluffy-flame', hill: 'rock-golem',
  powershot: 'arrow-cluster', whistle: 'whistle', callback: 'paw-heart', stunshot: 'pierced-body', circleshot: 'pentarrows-tornado', reflexes: 'divert', regenerate: 'regeneration', chargeshot: 'heavy-arrow',
  bag: 'knapsack', person: 'character', map: 'treasure-map', quest: 'scroll-unfurled', menu: 'cog', attack: 'crossed-swords', run: 'run', stairs: 'stairs',
};

const { icons } = JSON.parse(readFileSync(process.argv[2]));
const missing = Object.values(PICKS).filter((name) => !icons[name]);
if (missing.length) throw new Error(`Not in the set: ${missing.join(', ')}`);

console.log('// Icons from game-icons.net by Lorc, Delapouite and contributors, CC BY 3.0.');
console.log('// Made by tools/build_icons.mjs. Each is the path of a 512 by 512 drawing.');
console.log('export const ICONS = {');
for (const [id, name] of Object.entries(PICKS)) {
  const paths = [...icons[name].body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  console.log(`  ${id}: '${paths.join(' ')}',`);
}
console.log('};');
