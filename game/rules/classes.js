// Professions and what they can do. `level` on an ability is what opens it: the
// class's `gate` skill where it has one, as spells did in the original, or else
// the hero's own level. The cooldown of one with `after` starts when its effect
// ends. One that is a `call` brings a summoner's creature, and once that is
// there has it do its trick: see allies.js. `power` multiplies the hero's magic power (spells) or
// weapon damage (moves).
//
// From the original: health and mana at level 3 and per level, every spell with
// its skill level and its mana, and kicks. ESTIMATE: what spells do in figures,
// their cooldowns. NEW: what costs stamina, Focus and Flurry, because the original
// left fighters with nothing but blows, a thief's parry, riposte, decoy, trap,
// knives and healing in the shadows, the whole summoner, and the wizard's Refresh, which took the
// place of Light: wizards always see that far (`night`). Reed's: how magic missile
// grows, Fireball at the level that was Light's, and Nova where Concussion was. A knight is a fighter with one ability
// more, where the original's had five small spells.

const A = (id, name, icon, level, cost, cooldown, kind, more) => ({ id, name, icon, level, cost, cooldown, kind, ...more });
const LIGHT = { status: 'light', time: 180, text: 'You see further underground for 3 minutes.' };
const CURE = { wounds: [0.3, 0.8], text: 'Closes 30 to 80% of your wounds.' };
const MOVES = [
  A('power', 'Heavy blow', 'heavyblow', 3, 22, 4, 'strike', { power: 2, text: 'One blow for double damage.' }),
  A('sweep', 'Sweep', 'sweep', 5, 30, 6, 'sweep', { power: 1.3, text: 'Strikes everyone next to you.' }),
  A('brace', 'Brace', 'brace', 6, 15, 10, 'buff', { status: 'brace', time: 1, text: 'For 1 second you take 60% less damage, and nothing can stun or push you.' }),
  A('roar', 'War cry', 'roar', 7, 30, 18, 'roar', { time: 2.5, text: 'Stops everything within 2 squares for a moment.' }),
  A('wind', 'Second wind', 'heal', 9, 20, 45, 'heal', { share: 0.4, text: 'Restores 40% of your health.' }),
];
const STRENGTH = { status: 'strength', time: 40, text: 'You hit much harder for 40 seconds.' };

export const CLASSES = {
  fighter: {
    name: 'Fighter', main: 'str', sprites: [29, 30], hp: 44, hpPer: 10, mp: 0, mpPer: 0, pool: 'stamina', edge: 1.15,
    heavy: true, shield: true, offhand: true, start: { sword: 3 }, gear: ['shortsword', 'leather', 'woodshield'],
    text: 'The best with any weapon, and no magic. From level 8, Hermann can make a fighter a knight.',
    abilities: MOVES,
  },
  knight: {
    earned: true, // not chosen at the start: Hermann makes knights of fighters
    name: 'Knight', main: 'str', sprites: [32, 31], hp: 44, hpPer: 10, mp: 0, mpPer: 0, pool: 'stamina', edge: 1.15,
    heavy: true, shield: true, offhand: true, start: { sword: 3 }, gear: ['shortsword', 'leather', 'woodshield'],
    text: 'A fighter with the ring of knighthood, and the vow that goes with it.',
    abilities: [
      ...MOVES,
      A('vow', 'Knight’s vow', 'vow', 1, 0, 60, 'heal', { share: 0.75, cleanses: true, ward: 0.1, time: 30,
        text: 'Restores 75% of your health, cures poison, breaks nets, keeps both off for 3 seconds, and shields you for 30 seconds against damage worth 10% of your health.' }),
    ],
  },
  martial: {
    name: 'Martial artist', main: 'dex', sprites: [33, 34], hp: 44, hpPer: 14, mp: 0, mpPer: 0, pool: 'stamina', edge: 1, offhand: true,
    gate: 'hand', start: { hand: 3 }, gear: ['gloves', 'boots'],
    text: 'More health than anyone, fast fists, and kicks that come with the belts. Fights best with empty hands.',
    abilities: [
      A('kick', 'Kick', 'kick', 1, 16, 3, 'strike', { power: 1.8, stun: 0.7, text: 'A hard kick that staggers.' }),
      A('jumpkick', 'Jumpkick', 'jumpkick', 5, 26, 6, 'leap', { power: 2.2, range: 3, text: 'Leap up to 3 squares and land on your target.' }),
      A('focus', 'Focus', 'focus', 7, 25, 20, 'buff', { status: 'focus', time: 10, text: 'Most blows miss you for 10 seconds.' }),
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
      A('icestorm', 'Ice storm', 'icestorm', 7, 6, 7, 'bolt', { power: 2.2, range: 8, radius: 2, look: 'ice', text: 'Hail on everything within 2 squares of your target.' }),
      A('nova', 'Nova', 'nova', 8, 10, 8, 'nova', { power: 3, hold: 1, wider: [10, 20, 30, 38], look: 'force',
        text: 'Bursts around you. Every foe it reaches takes the same damage and is stunned for 1 second. It reaches 1 square, and one more at magic 10, 20, 30 and 38.' }),
      A('icespear', 'Ice spear', 'icespear', 14, 14, 5, 'bolt', { power: 5.5, range: 8, look: 'ice', text: 'One heavy strike.' }),
      A('firestorm', 'Firestorm', 'firestorm', 15, 16, 10, 'bolt', { power: 4, range: 8, radius: 2, look: 'fire', text: 'Burns everything within 2 squares of your target.' }),
    ],
  },
  summoner: {
    name: 'Summoner', main: 'int', sprites: [2001, 2002], hp: 36, hpPer: 8, mp: 9, mpPer: 7, pool: 'mana', edge: 0.85,
    gate: 'magic', magicStat: 'int', start: { staff: 2, magic: 3 }, gear: ['staff', 'robe'],
    text: 'Knows the names of a few old things that sleep under the hills, and asks them nicely. They do the fighting. Pick their foe, keep them mended, and stay behind them.',
    abilities: [
      A('goad', 'Goad', 'goad', 1, 1, 1.8, 'goad', { power: 1.1, range: 8, text: 'A small bolt. For 4 seconds every creature of yours goes for whoever it was aimed at, and strikes them a third harder.' }),
      A('hound', 'Cinder hound', 'hound', 1, 3, 8, 'call', { text: 'Calls the cinder hound, quick and always hungry. It stays until it is killed. While it is with you, this makes it pounce on your target and set them alight for 4 seconds.' }),
      A('mend', 'Mend', 'heal', 3, 4, 9, 'mend', { share: 0.25, creatures: 0.4, text: 'Restores 25% of your health and 40% of each creature’s.' }),
      A('stoneback', 'Stoneback', 'stoneback', 4, 4, 12, 'call', { text: 'Calls the stoneback, slow and hard to hurt. Foes would rather hit it than you. While it is with you, this makes it bellow: everyone within 4 squares goes for it for 5 seconds, bosses for half that, and it takes half the damage.' }),
      A('trade', 'Trade places', 'trade', 5, 3, 10, 'trade', { text: 'You and whichever creature stands safest change places at once. Gets you out of nets, and whoever was on you goes for the creature.' }),
      A('frenzy', 'Frenzy', 'frenzy', 6, 6, 24, 'frenzy', { time: 8, text: 'For 8 seconds your creatures strike more than half again as fast, and run faster.' }),
      A('moth', 'Lantern moth', 'moth', 7, 5, 12, 'call', { text: 'Calls the lantern moth, which keeps back and throws light. While it is with you, this makes it flash: your target and everyone next to them are stunned for 2 seconds, bosses for less.' }),
      A('hill', 'Old Hill', 'hill', 12, 14, 60, 'call', { time: 20, text: 'A hill gets up and walks with you for 20 seconds. Every step strikes and shakes all foes within 2 squares.' }),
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
const THUMB = ['light', 'venom', 'speed', 'strength', 'focus', 'frenzy', 'trade', 'decoy', 'hide', 'riposte', 'brace', 'shield', 'wind', 'cleanse', 'heal', 'mend', 'refresh', 'vow'];
export const forThumb = (a) => THUMB.includes(a.id);
export const buttonsOf = (c) => [...c.abilities].sort((a, b) => THUMB.indexOf(a.id) - THUMB.indexOf(b.id));
