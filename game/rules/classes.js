// Professions and what they can do. Abilities unlock by level.
// `power` multiplies the hero's magic power (spells) or weapon damage (moves).

const A = (id, name, icon, level, cost, cooldown, kind, more) => ({ id, name, icon, level, cost, cooldown, kind, ...more });

export const CLASSES = {
  fighter: {
    name: 'Fighter', main: 'str', sprites: [29, 30], hp: 36, hpPer: 10.5, mp: 0, mpPer: 0, pool: 'stamina', edge: 1.15,
    heavy: true, shield: true, start: { sword: 3 }, gear: ['shortsword', 'leather', 'woodshield'],
    text: 'The most health, the best with any weapon, and no magic at all.',
    abilities: [
      A('power', 'Heavy blow', 'heavyblow', 1, 22, 4, 'strike', { power: 2, text: 'One blow for double damage.' }),
      A('sweep', 'Sweep', 'sweep', 4, 30, 6, 'sweep', { power: 1.3, text: 'Strikes everyone next to you.' }),
      A('roar', 'War cry', 'roar', 7, 30, 18, 'roar', { time: 2.5, text: 'Stops everything within 2 squares for a moment.' }),
      A('wind', 'Second wind', 'heal', 10, 20, 45, 'heal', { share: 0.4, text: 'Restores 40% of your health.' }),
    ],
  },
  knight: {
    name: 'Knight', main: 'str', sprites: [32, 31], hp: 34, hpPer: 9.5, mp: 12, mpPer: 2, pool: 'mana', edge: 1,
    heavy: true, shield: true, magicStat: 'wis', start: { sword: 2, magic: 1 }, gear: ['shortsword', 'leather', 'woodshield'],
    text: 'Hard to kill: heavy armour, and a healing spell that never fails.',
    abilities: [
      A('cure', 'Cure', 'heal', 1, 8, 8, 'heal', { share: 0.45, text: 'Restores 45% of your health.' }),
      A('bash', 'Shield bash', 'bash', 2, 4, 7, 'strike', { power: 1.3, stun: 2, text: 'A blow that stuns for 2 seconds.' }),
      A('strength', 'Strength', 'strength', 4, 10, 30, 'buff', { status: 'strength', time: 40, text: 'You hit much harder for 40 seconds.' }),
      A('light', 'Light', 'light', 5, 5, 5, 'buff', { status: 'light', time: 180, text: 'You see further underground for 3 minutes.' }),
      A('enchant', 'Enchant weapon', 'enchant', 8, 16, 40, 'buff', { status: 'enchant', time: 40, text: 'Your weapon hits more often and harms anything for 40 seconds.' }),
    ],
  },
  martial: {
    name: 'Martial artist', main: 'dex', sprites: [33, 34], hp: 30, hpPer: 9, mp: 0, mpPer: 0, pool: 'stamina', edge: 1,
    start: { hand: 3 }, gear: ['gloves', 'boots'],
    text: 'Fast fists, fast feet, and a leaping kick. Fights best with empty hands.',
    abilities: [
      A('kick', 'Kick', 'kick', 1, 16, 3, 'strike', { power: 1.8, stun: 0.7, text: 'A hard kick that staggers.' }),
      A('jumpkick', 'Jumpkick', 'jumpkick', 3, 26, 6, 'leap', { power: 2.2, range: 5, text: 'Leap up to 5 squares and land on your target.' }),
      A('focus', 'Focus', 'focus', 6, 25, 20, 'buff', { status: 'focus', time: 10, text: 'Most blows miss you for 10 seconds.' }),
      A('flurry', 'Flurry', 'flurry', 9, 40, 10, 'strike', { power: 0.9, hits: 4, text: 'Four blows at once.' }),
    ],
  },
  thief: {
    name: 'Thief', main: 'dex', sprites: [35, 36], hp: 28, hpPer: 8, mp: 14, mpPer: 3, pool: 'mana', edge: 1, senses: true,
    magicStat: 'int', start: { dagger: 3, magic: 1 }, gear: ['dagger', 'leather'],
    text: 'Hides, strikes from the shadows, and notices secret doors.',
    abilities: [
      A('hide', 'Hide in shadows', 'hide', 1, 6, 9, 'buff', { status: 'hidden', time: 15, text: 'Foes lose sight of you for 15 seconds. Your first blow does triple damage.' }),
      A('secrets', 'Find secret doors', 'secrets', 2, 4, 3, 'reveal', { range: 7, text: 'Opens every secret door within 7 squares.' }),
      A('venom', 'Venom', 'venom', 4, 9, 20, 'buff', { status: 'venom', time: 30, text: 'Your blows poison for 30 seconds.' }),
      A('speed', 'Speed', 'speed', 6, 14, 30, 'buff', { status: 'speed', time: 15, text: 'You move and strike faster for 15 seconds.' }),
      A('shadowstep', 'Shadowstep', 'shadowstep', 9, 14, 10, 'leap', { power: 3, range: 6, text: 'Appear beside a foe and strike for triple damage.' }),
    ],
  },
  wizard: {
    name: 'Wizard', main: 'int', sprites: [37, 38], hp: 24, hpPer: 6, mp: 26, mpPer: 6, pool: 'mana', edge: 0.85,
    magicStat: 'int', start: { staff: 1, magic: 3 }, gear: ['staff', 'robe'],
    text: 'Fire, ice and force from a distance. Keep out of reach.',
    abilities: [
      A('missile', 'Magic missile', 'missile', 1, 3, 1.1, 'bolt', { power: 2.1, range: 8, look: 'force', text: 'Strikes one foe from a distance.' }),
      A('shield', 'Shield', 'magicshield', 2, 9, 10, 'buff', { status: 'shield', time: 60, text: 'Turns many blows aside for a minute.' }),
      A('fireball', 'Fireball', 'fireball', 4, 11, 4, 'bolt', { power: 2.4, range: 8, radius: 1, look: 'fire', text: 'Bursts on a foe and burns those around it.' }),
      A('light', 'Light', 'light', 5, 5, 5, 'buff', { status: 'light', time: 180, text: 'You see further underground for 3 minutes.' }),
      A('icespear', 'Ice spear', 'icespear', 7, 14, 5, 'bolt', { power: 5, range: 8, look: 'ice', text: 'One heavy strike that nothing resists.' }),
      A('firestorm', 'Firestorm', 'firestorm', 11, 28, 10, 'bolt', { power: 3.6, range: 8, radius: 2, look: 'fire', text: 'Burns everything within 2 squares of your target.' }),
    ],
  },
  thaum: {
    name: 'Thaumaturge', main: 'wis', sprites: [39, 40], hp: 27, hpPer: 7, mp: 26, mpPer: 5.5, pool: 'mana', edge: 0.9,
    shield: true, magicStat: 'wis', start: { mace: 1, magic: 3 }, gear: ['mace', 'robe', 'woodshield'],
    text: 'Curses, heals, stuns, and turns the undead to dust.',
    abilities: [
      A('curse', 'Curse', 'curse', 1, 3, 1.2, 'bolt', { power: 1.9, range: 7, look: 'curse', text: 'Harms one foe from a distance.' }),
      A('heal', 'Heal', 'heal', 1, 9, 6, 'heal', { share: 0.5, text: 'Restores half of your health.' }),
      A('stun', 'Stun', 'stun', 3, 7, 9, 'stun', { time: 4, range: 7, text: 'Holds one foe still for 4 seconds. Bosses shake it off sooner.' }),
      A('turn', 'Turn undead', 'turn', 5, 12, 8, 'turn', { power: 3.5, range: 5, text: 'Burns every undead thing within 5 squares.' }),
      A('lightning', 'Lightning', 'lightning', 8, 16, 5, 'bolt', { power: 3.2, range: 8, radius: 1, look: 'lightning', text: 'Strikes a foe and those next to it.' }),
      A('death', 'Death', 'death', 12, 26, 8, 'bolt', { power: 7, range: 7, look: 'curse', text: 'The strongest spell there is, for one foe.' }),
    ],
  },
};

export const STATS = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intellect', wis: 'Wisdom' };
export const SKILLS = { sword: 'Swords', dagger: 'Daggers', mace: 'Maces', staff: 'Staves', bow: 'Bows', hand: 'Bare hands', magic: 'Magic' };
