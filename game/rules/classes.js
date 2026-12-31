// Professions and what they can do. `level` on an ability is what opens it: the
// class's `gate` skill where it has one, as spells did in the original, or else
// the hero's own level. The cooldown of one with `after` starts when its effect
// ends. One that is a `call` brings a summoner's spirit: see allies.js. `power` multiplies the hero's magic power (spells) or
// weapon damage (moves).
//
// From the original: health and mana at level 3 and per level, every spell with
// its skill level and its mana, and kicks. ESTIMATE: what spells do in figures,
// their cooldowns. NEW: what costs stamina, Focus and Flurry, because the original
// left fighters with nothing but blows, a martial artist's Roundhouse, Storm fist and Mend, a thief's parry, riposte, decoy, trap,
// knives and healing in the shadows, the whole summoner, and the wizard's Refresh, which took the
// place of Light: wizards always see that far (`night`). Reed's: how magic missile
// and the martial artist's kicks grow, what Mend does, Fireball at the level that was Light's, and Nova where Concussion was. A knight is a fighter whose Heal
// has become a vow, where the original's had five small spells. Brace slam, Building bash, Heal and War cry are Reed's.

const A = (id, name, icon, level, cost, cooldown, kind, more) => ({ id, name, icon, level, cost, cooldown, kind, ...more });
const LIGHT = { status: 'light', time: 180, text: 'You see further underground for 3 minutes.' };
const CURE = { wounds: [0.3, 0.8], text: 'Closes 30 to 80% of your wounds.' };
const MOVES = [
  A('power', 'Heavy blow', 'heavyblow', 3, 22, 4, 'strike', { power: 2, text: 'One blow for double damage.' }),
  A('sweep', 'Sweep', 'sweep', 5, 30, 6, 'sweep', { power: 1.3, text: 'Strikes everyone next to you.' }),
  A('brace', 'Brace slam', 'brace', 6, 15, 10, 'buff', { status: 'brace', time: 2,
    text: 'For 2 seconds you absorb 50% of all damage, and nothing can stun or push you. Then you push everyone next to you back a square, and strike each of them for half of what you absorbed.' }),
  A('roar', 'Stunning roar', 'stunroar', 7, 30, 18, 'roar', { time: 2.5, text: 'Stops everything within 2 squares for a moment.' }),
  A('cry', 'War cry', 'roar', 9, 20, 30, 'buff', { status: 'cry', time: 60, glow: 'fire', radius: 2.5, sound: 'warcry',
    text: 'A great shout. For 1 minute, you and your allies have 1 strength, 1 dexterity, 1% attack speed and 1% run speed more for every 5 levels you have.' }),
];
// One skill, which knighthood makes more of. It keeps its id, and so its button.
const HEAL = A('vow', 'Heal', 'heal', 8, 0, 60, 'heal', { share: 0.75, text: 'Restores 75% of your health. A knight’s does more.' });
const STRENGTH = { status: 'strength', time: 40, text: 'You hit much harder for 40 seconds.' };

export const CLASSES = {
  fighter: {
    name: 'Fighter', main: 'str', sprites: [29, 30], hp: 44, hpPer: 10, mp: 0, mpPer: 0, pool: 'stamina', edge: 1.15,
    heavy: true, shield: true, offhand: true, start: { sword: 3 }, gear: ['shortsword', 'leather', 'woodshield'],
    text: 'The best with any weapon, and no magic. From level 8, Hermann can make a fighter a knight.',
    abilities: [...MOVES, HEAL],
  },
  knight: {
    earned: true, // not chosen at the start: Hermann makes knights of fighters
    name: 'Knight', main: 'str', sprites: [32, 31], hp: 44, hpPer: 10, mp: 0, mpPer: 0, pool: 'stamina', edge: 1.15,
    heavy: true, shield: true, offhand: true, start: { sword: 3 }, gear: ['shortsword', 'leather', 'woodshield'],
    text: 'A fighter with the ring of knighthood, and a vow in place of Heal.',
    abilities: [
      ...MOVES,
      A('vow', 'Knight’s vow', 'vow', 1, 0, 60, 'heal', { share: 0.75, cleanses: true, ward: 0.1, time: 30,
        text: 'Restores 75% of your health, cures poison, breaks nets, keeps both off for 3 seconds, and shields you for 30 seconds against damage worth 10% of your health.' }),
    ],
  },
  martial: {
    name: 'Martial artist', main: 'dex', sprites: [33, 34], hp: 44, hpPer: 14, mp: 0, mpPer: 0, pool: 'stamina', edge: 1, offhand: true, blocks: true,
    gate: 'hand', start: { hand: 3 }, gear: ['gloves', 'boots'],
    text: 'More health than anyone, fast fists, and kicks that come with the belts. Empty hands fight best: they block blows as they come in, and strike back on one block in five.',
    abilities: [
      A('chainkick', 'Chain kick', 'kick', 1, 16, 3, 'chain', { power: 1.8, stun: 0.7, extra: 0.45, more: [10, 20, 30, 38],
        text: 'A hard kick that staggers, and one more, lighter, at bare hands 10, 20, 30 and 38. If a foe falls, the rest go to the next one beside you. Ready again at once if any of them is critical or kills.' }),
      A('mend', 'Mend', 'mend', 3, 0, 40, 'heal', { share: 0.5, cures: 1, ward: 0.1, time: 30,
        text: 'Restores 50% of your health, ends one of poison, slowed legs or a net, and shields you for 30 seconds against damage worth 10% of your health.' }),
      A('roundhouse', 'Roundhouse', 'roundhouse', 4, 26, 6, 'spin', { power: 1.2, hold: 0.2, text: 'Kicks everyone next to you and stuns them for 0.2 seconds.' }),
      A('jumpkick', 'Jumpkick', 'jumpkick', 5, 26, 5, 'leap', { power: 2.2, range: 3, wider: [10, 20],
        text: 'Switches on and off. While it’s on, pressing a foe with at least one square between you leaps at them. It reaches 3 squares, and one more at bare hands 10 and 20. Ready again after 5 seconds, or at once if it kills.' }),
      A('bash', 'Building bash', 'bash', 6, 15, 10, 'buff', { status: 'brace', time: 2, reach: 2, push: 2,
        text: 'For 2 seconds you absorb 50% of all damage, and nothing can stun or push you. Then you push everyone within 2 squares back 2 squares, and strike each of them for half of what you absorbed.' }),
      A('focus', 'Focus', 'focus', 7, 25, 20, 'buff', { status: 'focus', time: 10, text: 'Most blows miss you for 10 seconds.' }),
      A('stormfist', 'Storm fist', 'stormfist', 8, 30, 10, 'line', { power: 1.3, range: 5, rain: 0.25, time: 3, every: 1,
        text: 'A punch that carries 5 squares in a straight line and strikes everyone on it. Fire and hail rain down on the line for 3 seconds, and the hail slows.' }),
      A('flurry', 'Flurry', 'flurry', 9, 40, 10, 'strike', { power: 0.9, hits: 4, text: 'Four blows at once.' }),
    ],
  },
  thief: {
    name: 'Thief', main: 'dex', sprites: [35, 36], hp: 38, hpPer: 9, mp: 8, mpPer: 5, pool: 'mana', edge: 1.05, senses: true, night: true, feather: true, offhand: true, parries: true, daggers: true, crit: 0.15, reloads: true,
    gate: 'magic', magicStat: 'int', start: { dagger: 3, bow: 2, magic: 2 }, gear: ['dagger', 'leather'], off: 'dagger', spare: 'lightcrossbow',
    text: 'Two daggers up close, a crossbow from afar, and a quick swap between them. Two daggers parry nearly half of all blows and hit back. With a bow, a critical hit reloads at once. Goes unseen, heals in the shadows, and strikes out of them. Notices secret doors nearby, sees further underground and lands softly from any fall.',
    abilities: [
      A('hide', 'Hide in shadows', 'hide', 1, 3, 10, 'buff', { status: 'hidden', time: 3600, after: true,
        text: 'You go unseen until you strike. Your wounds close, running costs nothing, and your first blow is a sure critical: a dagger does four times its damage, a mace three times and stuns, a bow three times and reloads at once. Foes search for 6 seconds, then give up.' }),
      A('riposte', 'Riposte', 'riposte', 2, 5, 14, 'buff', { status: 'riposte', time: 3, text: 'For 3 seconds you turn aside every blow, arrow and bolt. With a dagger in either hand, or a mace, you strike back at whoever is next to you. Marked ground still hurts.' }),
      A('decoy', 'Decoy', 'decoy', 3, 5, 16, 'decoy', { time: 5, text: 'Leaves your likeness where you stand for 5 seconds. Foes who are after you go for it, until you strike them. Bosses see through it in 2 seconds.' }),
      A('venom', 'Coat weapon', 'venom', 4, 6, 14, 'buff', { status: 'venom', time: 30, coats: 6, text: 'Poisons your next 6 hits for 4 seconds each. Arrows slow as well, and up close the poison builds up to three times over. The undead don’t feel it, and bosses are slowed less.' }),
      A('cleanse', 'Neutralize poison', 'herb', 5, 4, 5, 'cleanse', { text: 'Cures poison, breaks nets and frees your legs. For 3 seconds none of them can take hold again.' }),
      A('trap', 'Trap', 'trap', 6, 8, 14, 'trap', { time: 60, text: 'Set where you stand, and ready after a second. It goes off when a foe comes next to it, hurts everything within 2 squares and holds them for 2.5 seconds, bosses for 1. It never hurts you. A new one replaces the old.' }),
      A('knives', 'Fan of knives', 'knives', 7, 7, 7, 'knives', { power: 1.3, hidden: 2, range: 3, text: 'A knife for every foe within 3 squares. Each one poisons if your weapon is coated. From hiding, none of them misses and they do double damage.' }),
      A('speed', 'Speed', 'speed', 8, 20, 30, 'buff', { status: 'speed', time: 20, text: 'You move and strike faster for 20 seconds.' }),
    ],
  },
  wizard: {
    name: 'Wizard', main: 'int', sprites: [37, 38], hp: 36, hpPer: 9, mp: 8, mpPer: 7, pool: 'mana', edge: 0.85,
    gate: 'magic', magicStat: 'int', night: true, start: { staff: 2, magic: 3 }, gear: ['staff', 'robe'],
    text: 'Fire, ice and force from a distance. Keep out of reach. Sees further underground than others.',
    abilities: [
      A('missile', 'Magic missile', 'missile', 1, 3, 10, 'volley', { power: 1.85, range: 8, look: 'force', per: 5,
        text: 'One missile, and one more for every 5 magic. They go for the nearest foes, one each, and then round again. Ready again after 10 seconds, or at once if a missile kills.' }),
      A('shield', 'Shield', 'magicshield', 3, 4, 10, 'buff', { status: 'shield', time: 60, text: 'Turns many blows aside for a minute.' }),
      A('fireball', 'Fireball', 'fireball', 3, 5, 4, 'bolt', { power: 2.4, range: 8, radius: 1, look: 'fire', ball: true, text: 'A ball of fire that bursts on a foe and burns everyone on the eight squares around it.' }),
      A('refresh', 'Refresh', 'refresh', 6, 0, 30, 'refresh', { status: 'refresh', time: 3.75, every: 0.75, health: 0.1, mana: 0.15,
        text: 'Restores 10% of your health and 15% of your mana every ¾ second, five times. Ready again after 30 seconds.' }),
      A('icestorm', 'Ice storm', 'icestorm', 7, 6, 7, 'bolt', { power: 0.9, range: 8, radius: 2, look: 'ice', rains: { time: 5, every: 1 },
        text: 'Hail falls for 5 seconds on everything within 2 squares of where your target stood. It hurts every second and slows whoever is in it by half, bosses less.' }),
      A('nova', 'Nova', 'nova', 8, 10, 8, 'nova', { power: 3, hold: 1, wider: [10, 20, 30, 38], look: 'force',
        text: 'Bursts around you. Every foe it reaches takes the same damage and is stunned for 1 second. It reaches 1 square, and one more at magic 10, 20, 30 and 38.' }),
      A('icespear', 'Ice spear', 'icespear', 14, 14, 5, 'bolt', { power: 5.5, range: 8, look: 'ice', text: 'One heavy strike.' }),
      A('firestorm', 'Firestorm', 'firestorm', 15, 16, 10, 'bolt', { power: 4, range: 8, radius: 2, look: 'fire', text: 'Burns everything within 2 squares of your target.' }),
    ],
  },
  summoner: {
    name: 'Summoner', main: 'int', sprites: [2001, 2002], hp: 36, hpPer: 8, mp: 9, mpPer: 7, pool: 'mana', edge: 0.85,
    gate: 'magic', magicStat: 'int', start: { staff: 2, magic: 3 }, gear: ['staff', 'robe'],
    text: 'Knows the names of small things that sleep under the hills. Each has a part to play and costs 8% of the health you have, never mana. They are weak and die easily, but give some of it back as a shield. Two or more different ones make a spell together.',
    abilities: [
      A('cairn', 'Cairn', 'cairn', 1, 0, 2, 'call', { text: 'Calls a small heap of stones that stands in the way. Foes go for it first, and blows and arrows hardly hurt it. Ice and lightning break it at once. Costs 8% of the health you have. 30% of that comes back as a shield when the spirit goes.' }),
      A('bramble', 'Bramble', 'bramble', 1, 0, 2, 'call', { text: 'Calls a ball of thorns that shoots them. Fire ends it at once. Costs 8% of the health you have. 30% of that comes back as a shield when the spirit goes.' }),
      A('unite', 'Unite', 'unite', 1, 5, 5, 'unite', { text: 'One of each kind of spirit goes into a spell. Which one it is depends on who is with you, and the button shows it. Two different spirits make a spell, three a stronger one, and all four wake the hill.' }),
      A('rally', 'To me!', 'rally', 3, 2, 10, 'rally', { text: 'All spirits rush to your side and throw themselves at the foes closest to you, within 3 squares. Cairns and Bells stun for 2 seconds (bosses 1), Brambles and Wisps hurt. They live through it.' }),
      A('wisp', 'Wisp', 'wisp', 4, 0, 2, 'call', { text: 'Calls a light that throws magic, which hurts those next to its foe too. Arrows end it at once. Costs 8% of the health you have. 30% of that comes back as a shield when the spirit goes.' }),
      A('bell', 'Bell', 'bell', 6, 0, 2, 'call', { text: 'Calls a bell that rings by itself. While it does, the others hit a quarter harder and your wounds slowly close. Any blow or curse ends it at once. Costs 8% of the health you have. 30% of that comes back as a shield when the spirit goes.' }),
      A('trade', 'Trade places', 'trade', 8, 3, 10, 'trade', { text: 'You and whichever spirit stands safest change places at once. Gets you out of nets, and whoever was on you goes for the spirit.' }),
    ],
  },
  hunter: {
    name: 'Hunter', main: 'dex', sprites: [2004, 2005], hp: 42, hpPer: 10, mp: 0, mpPer: 0, pool: 'stamina', edge: 0.95,
    start: { bow: 3 }, gear: ['shortbow', 'leather', 'boots'],
    text: 'A bow or a crossbow, and two animals that fight beside you: one stands in front, the other strikes from a distance. Stronger ones come at levels 10, 20, 30 and 40. Your health, armour and bow make them stronger, and whatever heals you heals them.',
    abilities: [
      A('powershot', 'Power shot', 'powershot', 3, 20, 5, 'arrows', { bow: true, power: 1.6, extra: 0.55, more: [5, 15, 25, 35],
        text: 'A hard shot at your target, with one more arrow behind it at bow skill 5, 15, 25 and 35.' }),
      A('whistle', 'Gather pets', 'whistle', 3, 10, 3, 'whistle', { text: 'Brings your animals to your side at once. One that fell needs Resummon pets.' }),
      A('stunshot', 'Stun shot', 'stunshot', 5, 20, 8, 'pierce', { bow: true, power: 1.4, through: 4, time: 0.75,
        text: 'An arrow that goes through the first foe on its way and three squares on. It hurts one foe on each square and stuns them for ¾ second.' }),
      A('circleshot', 'Circle shot', 'circleshot', 6, 30, 8, 'circle', { bow: true, power: 0.62, range: 6, more: [10, 20, 30],
        text: 'A volley in every direction, 6 squares far. One more volley follows at bow skill 10, 20 and 30.' }),
      A('reflexes', 'Quick reflexes', 'reflexes', 7, 20, 12, 'buff', { status: 'reflex', time: 3, glow: 'force',
        text: 'For 3 seconds, every arrow, missile and spell that flies at you goes back to whoever sent it.' }),
      A('regenerate', 'Regenerate', 'regenerate', 8, 0, 60, 'regen', { time: 20, text: 'Restores 120% of all health over 20 seconds, yours and your animals’.' }),
      A('callback', 'Resummon pets', 'callback', 3, 0, 1, 'callback', { text: 'Brings back every animal that fell, at any time. You stand still and call for 6 seconds, and a hit breaks it off.' }),
      A('chargeshot', 'Charged shot', 'chargeshot', 9, 35, 12, 'charge', { bow: true, power: 3.6, range: 5, time: 1,
        text: 'You draw for a second, at a quarter of your walk. Then an enormous arrow, two squares wide, carries everyone in its way off to the fifth square.' }),
    ],
  },
  thaum: {
    name: 'Thaumaturge', main: 'wis', sprites: [39, 40], hp: 42, hpPer: 9, mp: 8, mpPer: 7, pool: 'mana', edge: 0.95,
    gate: 'magic', shield: true, offhand: true, magicStat: 'wis', start: { mace: 2, magic: 3 }, gear: ['mace', 'robe', 'woodshield'],
    text: 'Curses, heals, stuns, and turns the undead to dust.',
    abilities: [
      A('curse', 'Curse', 'curse', 1, 3, 1.2, 'bolt', { power: 1.75, range: 7, look: 'curse', text: 'Harms one foe from a distance.' }),
      A('strength', 'Strength', 'strength', 1, 3, 30, 'buff', STRENGTH),
      A('light', 'Light', 'light', 3, 3, 5, 'buff', LIGHT),
      A('stun', 'Stun', 'stun', 4, 4, 9, 'stun', { time: 4, range: 7, text: 'Holds one foe still for 4 seconds. The strongest shake it off sooner.' }),
      A('heal', 'Cure', 'heal', 5, 3, 7, 'heal', CURE),
      A('turn', 'Turn undead', 'turn', 6, 5, 8, 'turn', { power: 3.5, range: 5, text: 'Burns every undead thing within 5 squares.' }),
      A('lightning', 'Lightning', 'lightning', 6, 5, 5, 'bolt', { power: 2.6, range: 8, radius: 1, look: 'lightning', text: 'Strikes a foe and those next to it.' }),
      A('death', 'Death', 'death', 7, 6, 9, 'bolt', { power: 5, range: 7, look: 'curse', text: 'The harshest word there is, for one foe.' }),
    ],
  },
};

export const STATS = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intellect', wis: 'Wisdom' };
export const SKILLS = { sword: 'Swords', dagger: 'Daggers', mace: 'Maces', staff: 'Staves', bow: 'Bows', hand: 'Bare hands', magic: 'Magic' };

// The order of the buttons, and so of the number keys. Attacks come first, by
// level. These follow, with the heal at the far right: on a phone the right thumb
// has the buffs and heals.
const THUMB = ['whistle', 'reflexes', 'light', 'venom', 'speed', 'strength', 'focus', 'trade', 'decoy', 'hide', 'riposte', 'brace', 'cry', 'shield', 'cleanse', 'heal', 'refresh', 'mend', 'vow', 'regenerate', 'callback'];
export const forThumb = (a) => THUMB.includes(a.id);
// A summoner's spirits stand together, and what they do together comes after them.
// The martial artist's switch is the last before the buffs, within easy reach of the right thumb.
const LATER = ['unite', 'rally', 'jumpkick'];
export const buttonsOf = (c) => [...c.abilities].sort((a, b) => THUMB.indexOf(a.id) - THUMB.indexOf(b.id) || LATER.indexOf(a.id) - LATER.indexOf(b.id));
