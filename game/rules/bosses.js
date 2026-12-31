// How the bosses fight. Each has moves of its own, made in the same order every
// time, so that a fight can be learned. Every move that hurts shows where it
// will land first. As a boss's health falls the fight changes: a new act, with
// other moves or a shorter pause between them.
//
// The idea is Reed's, after Asmodeus. All of it is new, not the original's, and
// every number here is an ESTIMATE, tuned with bots (test/duel.mjs).

import { FIREBALL, kindOf, legs, shove } from './combat.js';
import { base, called, tether } from './monsters.js';
import { advance, isMoving, place, position } from './movement.js';
import { inRoom, isSafe, roomOf } from './places.js';
import { waits } from './trials.js';
import { hatchling, OWN, round, tire } from './ways.js';
import { DIRS, distance } from './world.js';

const TURN = Math.PI * 2;
const tell = (game, text) => game.events.push({ type: 'log', text, tone: 'bad' });
const sound = (game, name) => game.events.push({ type: 'sound', name });
const Called = (m) => called(kindOf(m)).replace(/^t/, 'T');

// `every` is the pause before the next move, in seconds, and `reach` how far off
// the hero can be: 6 squares, or as far as the boss shoots, if it isn't given. The acts follow each other as the health falls to `at`.
// A move is its name, or its name with whatever sets it apart from the usual. After
// one with `tired` the boss is open for so many seconds. One with a `jar` is lost
// with it. One that `leaps` jumps at a hero who is that far `from` it, every so many
// seconds, whatever move is next. What belongs to one boss alone is in ways.js.
export const FIGHTS = {
  // Kesmai. For new heroes: long warnings, and one or two things to learn each.
  // Jumps at whoever keeps away, and beats the floor until they fall over. Reed's idea.
  trog: { every: [2.6, 3.6], leaps: { from: 3, every: 5 }, acts: [
    { moves: [['slam', { times: 2 }], ['stamp', { delay: 1.3, power: 1.7 }]] },
    { at: 0.65, says: 'Trog Jr. beats the floor with both fists.', opens: ['nova', { r: 2, delay: 1.2, look: 'steel' }], moves: [['slam', { times: 2 }], ['rain', { n: 3, delay: 1.4, power: 1.1 }], ['nova', { r: 2, delay: 1.2, look: 'steel' }]] },
    { at: 0.3, says: 'Trog Jr. tears rocks out of the wall.', every: [2, 2.8], opens: ['slam', { times: 3 }], moves: [['rain', { n: 4, delay: 1.3, power: 1.1 }], ['slam', { times: 3 }], ['nova', { r: 2, delay: 1.1, look: 'steel' }]] },
  ] },
  // Fights thirsty: see `barrel` in ways.js. Reed's idea, the father of the one above.
  trogsr: { every: [2, 2.8], reach: 8, leaps: { from: 3, every: 5 }, acts: [
    { moves: [['slam', { times: 2 }], ['stamp', { r: 1, delay: 1, power: 1.6 }], ['charge', { squares: 6, delay: 1, dazed: 1.2 }]] },
    { at: 0.7, says: '“That was my boy’s favourite tune you’re playing. On my ribs.”', opens: ['drink'], moves: [['slam', { times: 2, hold: 0.75 }], ['cleave', { back: true }], ['charge', { squares: 6, times: 2, dazed: 1.2 }], ['drink']] },
    { at: 0.35, says: 'Trog Sr. is thirsty, sore and very angry.', every: [1.5, 2.2], opens: ['drink'], moves: [['slam', { times: 3, hold: 0.75 }], ['cleave', { back: true }], ['drink', { time: 2.2 }]] },
  ] },
  ratking: { every: [4, 5.5], acts: [
    { moves: [['charge', { squares: 5, delay: 1.2, power: 1.2 }], ['stamp', { r: 1, delay: 1.2, power: 1.3 }]] },
  ] },
  smokey: { every: [4, 5.5], acts: [
    { moves: [['charge', { squares: 6, delay: 1.2, power: 1.4, dazed: 2.5 }], ['stamp', { delay: 1.4, power: 1.5 }]] },
    { at: 0.4, says: 'Smokey is furious now.', every: [3.5, 4.5], moves: [['charge', { squares: 6, power: 1.3, delay: 1, dazed: 2.5, times: 2 }], ['stamp', { delay: 1.3, power: 1.5 }]] },
  ] },
  ydnac: { every: [3.5, 5], acts: [
    { moves: [['rain', { n: 2, delay: 1.3 }], ['blink'], ['hunt', { n: 3, r: 0, gap: 0.6, delay: 1.1, power: 1.1 }]] },
    { at: 0.5, says: 'Ydnac’s staff begins to hum.', moves: [['rings', { rings: 2, count: 8, delay: 0.9, speed: 3.5 }], ['blink'], ['rain', { n: 3, delay: 1.3 }]] },
  ] },
  // Some of what the ice dragon does, in fire. She jumps from the start, and after
  // whoever keeps away, as far as she follows (`tether` in monsters.js). Reed's idea.
  dragon: { every: [3.4, 4.6], reach: 8, leaps: { from: 3, every: 5 }, acts: [
    { moves: [['slam', { times: 2 }], ['breath'], ['breath', { len: 5, stays: 3 }]] },
    { at: 0.66, says: 'Daisy takes to the air.', opens: ['slam', { times: 3 }], moves: [['squall', { time: 5, power: 0.35 }], ['breath'], ['slam', { times: 3 }]] },
    { at: 0.33, says: 'Daisy’s fire turns blue.', every: [2.8, 3.8], opens: ['squall', { time: 5, power: 0.35 }], moves: [['slam', { times: 3 }], ['sweep', { delay: 1.2, power: 1.6 }], ['squall', { time: 5, power: 0.35 }], ['breath', { stays: 3 }]] },
  ] },
  // Jumps, one after another, in a storm of its own, and after whoever keeps away. Reed's idea.
  icedragon: { every: [2.4, 3.2], reach: 8, leaps: { from: 3, every: 5 }, acts: [
    { moves: [['breath'], ['squall', { time: 8 }], ['slam', { times: 3 }]] },
    { at: 0.66, says: 'The ice dragon beats its wings, and the hail comes down harder.', opens: ['squall', { time: 8 }], moves: [['slam', { times: 3 }], ['breath'], ['squall', { time: 8 }], ['quake', { rings: 3, delay: 1.2, power: 1.4 }]] },
    { at: 0.33, says: 'Frost creeps out from under the ice dragon. It doesn’t stop jumping.', every: [2, 2.8], opens: ['slam', { times: 4 }], moves: [['squall', { time: 9 }], ['slam', { times: 4 }], ['sweep', { delay: 1.2, power: 1.6 }]] },
  ] },

  // Leng.
  bridgetroll: { every: [4, 5.5], acts: [
    { moves: [['quake', { rings: 3, delay: 1.2 }], ['stamp']] },
    { at: 0.5, says: 'The bridge troll puts its head down.', every: [3.5, 4.5], moves: [['charge', { squares: 6, delay: 1, dazed: 2 }], ['quake', { rings: 3, delay: 1.1 }]] },
  ] },
  // Its venom does the work (`toxin` in monsters.js). It strikes, and is gone under the sand. Reed's idea.
  sandserpent: { every: [2, 3], acts: [
    { moves: [['burrow', { times: 2, look: 'curse', poisons: true, stays: 3 }], ['strike', { times: 2 }]] },
    { at: 0.5, says: 'The sand itself begins to turn.', every: [1.6, 2.4], opens: ['strike', { times: 3 }], moves: [['burrow', { times: 3, look: 'curse', poisons: true, stays: 3 }], ['strike', { times: 3 }]] },
  ] },
  // Never where he was a moment ago, in a room full of blades (see ways.js). Reed's idea.
  shidosha: { every: [2.2, 3.2], acts: [
    { moves: [['shadowkick'], ['cleave', { back: true }], ['shadowkick', { times: 3 }]] },
    { at: 0.65, says: 'Shidosha claps his hands, and another blade begins to spin.', opens: ['shadowkick', { times: 3 }], moves: [['cleave', { back: true }], ['shadowkick', { times: 3 }], ['blink']] },
    { at: 0.35, says: 'Shidosha is everywhere at once.', every: [1.6, 2.4], opens: ['shadowkick', { times: 4 }], moves: [['blink', { times: 2 }], ['shadowkick', { times: 4 }]] },
  ] },
  // Jumps like Daisy, with archers all round and a shield to get through. Reed's idea.
  kosh: { every: [3.5, 4.5], acts: [
    { moves: [['slam', { times: 2 }], ['breath']] },
    { at: 0.6, says: 'Kosh climbs, and the ledge begins to burn.', opens: ['slam', { times: 3 }], moves: [['sweep'], ['slam', { times: 2 }], ['rain', { n: 5, stays: 3 }]] },
    { at: 0.25, says: 'Kosh throws himself about in rage.', every: [3, 4], opens: ['slam', { times: 4 }], moves: [['sweep'], ['slam', { times: 3 }]] },
  ] },
  // In a hurricane of its own (see ways.js), and there is no keeping away from it. Reed's
  // idea. Whoever fights up close is always slowed, so its marks give longer to leave.
  lengdrake: { every: [3.5, 4.5], reach: 9, leaps: { from: 3, every: 3 }, acts: [
    { moves: [['breath', { delay: 2.2, power: 1.8 }], ['stripes', { delay: 1.9, gap: 1.6 }]] },
    { at: 0.5, says: 'The Leng drake crackles from nose to tail.', every: [2.8, 3.8], opens: ['slam', { times: 3 }], moves: [['stripes', { times: 3, delay: 1.9, gap: 1.6 }], ['slam', { times: 2 }], ['breath', { delay: 2.2, power: 1.8 }]] },
  ] },
  vlad: { every: [4, 5.5], acts: [
    { moves: [['blink'], ['rain', { n: 3 }], ['hunt', { n: 4 }]] },
    { at: 0.6, says: 'Vlad comes apart into mist, and is behind you.', moves: [['blink'], ['fan', { shots: 5 }], ['blink'], ['cross']] },
    { at: 0.25, says: 'Vlad is starving.', every: [3.5, 5], moves: [['blink'], ['rings', { rings: 3 }], ['blink'], ['hunt', { n: 5 }]] },
  ] },
  autocrat: { every: [4, 5.5], reach: 9, acts: [
    { moves: [['noose'], ['hunt', { n: 4 }], ['blink']] },
    { at: 0.66, says: 'The Autocrat says a word, and the floor of the hall lights up.', moves: [['noose', { times: 2 }], ['stripes', { times: 3 }], ['blink'], ['fan', { shots: 5, times: 2 }]] },
    { at: 0.3, says: 'The Autocrat says his own name.', every: [3.5, 4.5], moves: [['noose', { times: 3 }], ['pull', { r: 2, delay: 1.4 }], ['rings', { rings: 3 }], ['blink']] },
  ] },

  // Oakvael.
  doomorc: { every: [4, 5.5], reach: 8, acts: [
    { moves: [['fan', { shots: 5, times: 2, look: 'arrow', speed: 6 }], ['stamp', { r: 1 }]] },
    { at: 0.5, says: 'DoomOrc drops the act and comes for you.', moves: [['charge', { squares: 7 }], ['fan', { shots: 7, times: 3, look: 'arrow', speed: 6 }], ['stamp']] },
  ] },
  // Gone into the ground, and through it, straight across from side to side. Its venom does the rest.
  cecil: { every: [3, 4], acts: [
    { moves: [['slither', { times: 3 }], ['pull', { r: 1 }]] },
    { at: 0.5, says: 'Cecil thrashes, and the ground shakes with it.', every: [2.4, 3.4], opens: ['slither', { times: 5 }], moves: [['slither', { times: 4 }], ['quake', { rings: 4 }], ['pull', { r: 2, delay: 1.4 }]] },
  ] },
  pesclanor: { every: [4, 5.5], reach: 8, acts: [
    { moves: [['rain', { n: 2 }], ['wave']] },
    { at: 0.5, says: 'The sea rises behind Pesclanor.', every: [3.5, 4.5], moves: [['wave', { times: 2 }], ['rings', { rings: 2 }], ['rain', { n: 4 }]] },
  ] },
  glamuzu: { every: [4.5, 6], acts: [
    { moves: [['cleave', { back: true }], ['charge', { dazed: 2 }]] },
    { at: 0.5, says: 'Glamuzu beats his chest until the roof answers.', every: [3.5, 5], moves: [['quake', { rings: 4 }], ['rain', { n: 5, look: 'steel' }], ['charge', { times: 2, dazed: 2 }]] },
  ] },
  driizalu: { every: [3.5, 5], reach: 8, acts: [
    { moves: [['fan', { shots: 5, look: 'arrow', speed: 6 }], ['blink'], ['hunt', { n: 3, look: 'steel' }]] },
    { at: 0.5, says: 'Driizalu stops playing.', moves: [['blink'], ['fan', { shots: 5, times: 3, look: 'arrow', speed: 6 }], ['pounce', { times: 2, look: 'steel' }]] },
  ] },
  // The two of them share a small room, with towers in it, and drag the hero in (see
  // ways.js). One goes from wall to wall, and the other jumps between curses. Reed's idea.
  larry: { every: [2.8, 3.8], reach: 12, leaps: { from: 3, every: 5 }, acts: [
    { moves: [['ricochet'], ['slam', { times: 2 }], ['cleave']] },
    { at: 0.66, says: 'Larry’s iron bones glow at the joints.', opens: ['ricochet', { times: 4 }], moves: [['slam', { times: 3 }], ['ricochet', { times: 4 }], ['cleave', { back: true }]] },
    { at: 0.33, says: 'Larry is more spark than bone now.', every: [2, 3], opens: ['ricochet', { times: 6 }], moves: [['slam', { times: 4 }], ['ricochet', { times: 5 }], ['quake', { rings: 3 }]] },
  ] },
  harvey: { every: [3, 4], reach: 12, leaps: { from: 4, every: 6 }, acts: [
    { moves: [['rain', { n: 3 }], ['slam', { times: 2, look: 'curse' }], ['rings', { rings: 2, count: 8 }]] },
    { at: 0.66, says: 'Harvey reads faster.', opens: ['nova', { r: 2, hold: 0.7, look: 'curse' }], moves: [['slam', { times: 2, look: 'curse' }], ['wheel', { arms: 2, n: 14 }], ['rain', { n: 4 }]] },
    { at: 0.33, says: 'Harvey tears out the last page and reads that.', every: [2.2, 3.2], opens: ['slam', { times: 3, look: 'curse' }], moves: [['nova', { r: 2, hold: 0.7, look: 'curse' }], ['hunt', { n: 4 }], ['slam', { times: 3, look: 'curse' }]] },
  ] },
  pitwyrm: { every: [4.5, 6], acts: [
    { moves: [['stamp'], ['burrow', { times: 2, look: 'steel' }]] },
  ] },
  // Rings of balls fly off her at set shares of her health besides (`pulses` in ways.js).
  wendy: { every: [3.2, 4.4], reach: 9, leaps: { from: 3, every: 5 }, acts: [
    { moves: [['slam', { times: 2 }], ['hailfall'], ['breath'], ['slam', { times: 2 }], ['pull', { r: 1 }]] },
    { at: 0.66, says: 'The wind goes round and round, and Wendy with it.', opens: ['slam', { times: 3 }], moves: [['hailfall', { n: 2 }], ['breath'], ['slam', { times: 3 }], ['stripes']] },
    { at: 0.33, says: 'Wendy is the storm now.', every: [2.6, 3.8], opens: ['wheel', { arms: 4 }], moves: [['hailfall', { n: 2 }], ['slam', { times: 3 }], ['wheel', { arms: 4 }], ['pull', { r: 2, delay: 1.4 }], ['breath']] },
  ] },

  // Axe Glacier.
  // Hit and run: he is out of breath after the last of his charges.
  kingwolf: { every: [1.8, 2.6], acts: [
    { moves: [['charge', { squares: 7, times: 2, tired: 2.2 }], ['leapaway'], ['pounce', { delay: 0.9, look: 'steel' }], ['leapaway']] },
    { at: 0.66, says: 'King Wolf howls, and is answered.', moves: [['charge', { squares: 7, times: 3, delay: 0.9, tired: 2.4 }], ['leapaway'], ['pounce', { times: 2, delay: 0.85, look: 'steel' }], ['leapaway']] },
    { at: 0.33, says: 'King Wolf howls again, and doesn’t stop running.', every: [1.4, 2], moves: [['charge', { squares: 7, times: 5, delay: 0.85, tired: 3 }], ['leapaway'], ['pounce', { times: 3, delay: 0.8, look: 'steel' }], ['leapaway']] },
  ] },
  // The ground goes, piece by piece, and his hammer goes out and comes back.
  giant: { every: [2.8, 3.8], reach: 9, leaps: { from: 4, every: 5 }, acts: [
    { moves: [['hammer'], ['slam', { times: 2 }], ['crumble', { times: 1 }], ['hammer'], ['stamp']] },
    { at: 0.6, says: 'The giant stamps, and the ledge begins to come away.', opens: ['crumble', { times: 3 }], moves: [['hammer', { legs: 2 }], ['slam', { times: 3 }], ['crumble', { times: 2 }], ['quake', { rings: 4 }]] },
    { at: 0.3, says: 'The mountain begins to come down.', every: [2.2, 3], opens: ['hammer', { legs: 3 }], moves: [['slam', { times: 3 }], ['crumble', { times: 2 }], ['hammer', { legs: 3 }], ['quake', { rings: 5, power: 1.6 }], ['rain', { n: 8, look: 'steel' }]] },
  ] },
  // Balls of lightning that spring off the walls.
  sparky: { every: [2.8, 3.6], reach: 9, leaps: { from: 4, every: 5 }, acts: [
    { moves: [['marbles', { n: 6 }], ['breath'], ['slam', { times: 2 }]] },
    { at: 0.7, says: 'Sparks run along the walls, and come back.', opens: ['marbles', { n: 8, times: 2 }], moves: [['breath'], ['marbles', { n: 6, times: 2 }], ['slam', { times: 2 }], ['hunt', { n: 5 }]] },
    { at: 0.4, says: 'Sparky can hardly hold it in. Then he doesn’t.', every: [2.2, 3], opens: ['marbles', { n: 8, times: 3 }], moves: [['hunt', { n: 6 }], ['marbles', { n: 7, times: 2 }], ['slam', { times: 3 }], ['breath']] },
  ] },
  // Poraph and Asmodeus are as Reed asked for them and liked them.
  cursedking: { every: [4.5, 6], reach: 6, acts: [
    { moves: [['lines'], ['icefall']] },
    { at: 0.3, every: [3, 4.5], moves: [['lines'], ['icefall']] },
  ] },
  // Snowballs that grow as they roll.
  yoric: { every: [2.6, 3.4], reach: 9, leaps: { from: 4, every: 5 }, acts: [
    { moves: [['snowball', { times: 2 }], ['pounce', { times: 2, delay: 1 }], ['snowball', { times: 3 }]] },
    { at: 0.7, says: 'Yoric begins to roll them one after another.', opens: ['snowball', { times: 4, chunks: 8 }], moves: [['wave'], ['snowball', { times: 3, chunks: 8 }], ['pounce', { times: 3 }]] },
    { at: 0.4, says: 'Yoric pounds the slope until all of it moves.', every: [2, 2.8], opens: ['snowball', { times: 6, chunks: 8 }], moves: [['wave', { times: 2 }], ['snowball', { times: 4, chunks: 8 }], ['pounce', { times: 3 }], ['snowball', { times: 3 }]] },
  ] },
  // The cold itself (see ways.js), and two fires to stand by.
  mama: { every: [2.8, 3.6], reach: 9, leaps: { from: 4, every: 5 }, acts: [
    { moves: [['breath'], ['pounce', { times: 2, delay: 1 }], ['sweep']] },
    { at: 0.7, says: 'Mama has stopped being patient.', opens: ['storm', { r: 4, delay: 1.8, rings: 1 }], moves: [['sweep'], ['pounce', { times: 3 }], ['breath', { stays: 2 }]] },
    { at: 0.4, says: 'Mama screams, and the ice screams back.', every: [2.2, 3], opens: ['storm', { r: 4, delay: 1.8 }], moves: [['sweep', { twice: true }], ['pounce', { times: 4 }], ['breath', { stays: 3 }]] },
  ] },
  asmodeus: { every: [5, 6], reach: 10, acts: [
    { moves: [['rings', { stamp: true }], ['wheel', { arms: 3 }], ['firestorm', { n: 6 }]] },
    { at: 0.4, says: 'Asmodeus burns white-hot.', every: [3, 4], moves: [['rings', { rings: 5, stamp: true }], ['wheel', { arms: 4 }], ['firestorm', { n: 10, times: 3 }]] },
  ] },

  // The UnderKingdom.
  // A dog, and a bone. Be there first.
  rover: { every: [2.6, 3.4], reach: 9, acts: [
    { moves: [['charge', { squares: 8, times: 2, look: 'fire' }], ['fetch'], ['breath']] },
    { at: 0.66, says: 'Rover wants to play fetch. You are what gets fetched.', moves: [['fetch'], ['charge', { squares: 8, times: 3, delay: 0.85, look: 'fire', stays: 3 }], ['breath']] },
    { at: 0.33, says: 'Rover howls, and his coat catches fire.', every: [2, 2.8], opens: ['charge', { squares: 8, times: 5, delay: 0.85, look: 'fire', stays: 3 }], moves: [['fetch', { time: 1.9 }], ['breath', { stays: 3 }], ['charge', { squares: 8, times: 3, delay: 0.85, look: 'fire', stays: 3 }]] },
  ] },
  // His wounds close if he is left in peace.
  trollking: { every: [2.8, 3.8], acts: [
    { moves: [['cleave', { back: true }], ['quake', { rings: 4, back: true }]] },
    { at: 0.75, says: 'The Troll King laughs at his wounds.', opens: ['regrow'], moves: [['quake', { rings: 5, back: true }], ['cleave', { back: true }], ['charge', { times: 2, dazed: 2 }], ['regrow']] },
    { at: 0.35, says: 'The Troll King has nothing left to lose.', every: [2.2, 3], opens: ['regrow'], moves: [['charge', { times: 3, dazed: 2 }], ['quake', { rings: 5, power: 1.7, back: true }], ['cleave', { back: true }], ['regrow']] },
  ] },
  // Do as you’re told.
  drillsergeant: { every: [2.6, 3.4], reach: 8, acts: [
    { moves: [['order'], ['stripes', { look: 'steel' }], ['order'], ['fan', { shots: 5, times: 2, look: 'arrow', speed: 6 }]] },
    { at: 0.66, says: 'The drill sergeant blows his whistle. “Again! From the top!”', opens: ['order', { times: 2 }], moves: [['stripes', { times: 3, look: 'steel' }], ['order', { times: 2 }], ['fan', { shots: 5, times: 3, look: 'arrow', speed: 6 }]] },
    { at: 0.33, says: 'The drill sergeant blows until the whistle breaks. “Double time!”', every: [2, 2.8], opens: ['order', { times: 4, wait: 1.1, hold: 1.2 }], moves: [['stripes', { times: 5, gap: 0.85, look: 'steel' }], ['order', { times: 3, wait: 1.1, hold: 1.2 }], ['fan', { shots: 7, times: 3, look: 'arrow', speed: 6 }]] },
  ] },
  // Webs to walk round, and eggs to break in time.
  shelob: { every: [2.6, 3.4], acts: [
    { moves: [['burrow', { times: 1, look: 'curse', up: true, poisons: true }], ['webs'], ['eggs', { n: 2 }], ['pounce', { look: 'curse', poisons: true }]] },
    { at: 0.66, says: 'Something small is running all over the walls. Something large is on the ceiling.', opens: ['eggs', { n: 3 }], moves: [['burrow', { times: 2, look: 'curse', up: true, poisons: true }], ['webs', { n: 6 }], ['pounce', { times: 2, look: 'curse', poisons: true }], ['eggs', { n: 2 }]] },
    { at: 0.33, says: 'Shelob goes up the wall again, and doesn’t come down in one place.', every: [2, 2.8], opens: ['eggs', { n: 4 }], moves: [['burrow', { times: 4, delay: 0.95, look: 'curse', up: true, poisons: true }], ['webs', { n: 7 }], ['eggs', { n: 3 }], ['pounce', { times: 3, look: 'curse', poisons: true }]] },
  ] },
  carfel: { every: [4.5, 6], acts: [
    { moves: [['blink'], ['cleave', { delay: 0.9 }], ['fan', { shots: 5, look: 'steel', speed: 6 }]] },
    { at: 0.5, says: 'Carfel stops playing with you.', every: [3.5, 5], moves: [['blink'], ['fan', { shots: 7, times: 2, look: 'steel', speed: 6 }], ['blink'], ['cleave', { delay: 0.9, back: true }], ['hunt', { n: 4, look: 'steel' }]] },
  ] },
  swordmaster: { every: [5, 6.5], acts: [
    { moves: [['cleave', { back: true }], ['cross'], ['charge', { delay: 0.8 }]] },
    { at: 0.5, says: 'The Swordmaster takes up the second sword.', every: [4, 5.5], moves: [['cross', { times: 3 }], ['cleave', { back: true, delay: 0.9 }], ['charge', { delay: 0.75, times: 3 }]] },
  ] },
  // Arms out of the pool.
  kinglurker: { every: [2.8, 3.6], reach: 8, acts: [
    { moves: [['arms', { n: 2 }], ['pull', { r: 1, delay: 1.6 }], ['rain', { n: 3, look: 'curse', delay: 1.8 }]] },
    { at: 0.66, says: 'The pool begins to boil.', opens: ['arms', { n: 3 }], moves: [['wave', { look: 'curse', delay: 2 }], ['pull', { r: 1, delay: 1.6 }], ['arms', { n: 2 }]] },
    { at: 0.33, says: 'Arms come out of the pool on every side.', every: [2.2, 3], opens: ['arms', { n: 4 }], moves: [['pull', { r: 1, delay: 1.6 }], ['rain', { n: 6, look: 'curse', delay: 1.8, stays: 3 }], ['arms', { n: 3 }], ['wave', { look: 'curse', delay: 2 }]] },
  ] },
  overlord: { every: [4.5, 5.5], reach: 10, acts: [
    { moves: [['rings', { stamp: true }], ['wheel', { arms: 3 }], ['firestorm', { n: 6 }]] },
    { at: 0.7, says: 'The Overlord closes his hand, and the room leans towards him.', moves: [['pull', { r: 2, delay: 1.4 }], ['wheel', { arms: 3 }], ['cross', { times: 2 }], ['firestorm', { n: 6 }]] },
    { at: 0.4, says: 'The Overlord’s shape comes apart, and the cold grows.', every: [3.5, 4.5], moves: [['rings', { rings: 5, stamp: true }], ['pull', { r: 2, delay: 1.4 }], ['wheel', { arms: 4 }], ['stripes', { times: 3 }], ['firestorm', { n: 10, times: 3 }]] },
  ] },

  // Rift Glacier.
  // Every other thing he does is a nova. Reed's idea, like the bats (see monsters.js).
  pazuzu: { every: [2, 2.6], reach: 8, acts: [
    { moves: [['nova'], ['hunt', { n: 4 }], ['nova'], ['pull', { r: 1 }], ['nova'], ['wave', { look: 'curse' }]] },
    { at: 0.5, says: 'The west wind gets up.', every: [1.8, 2.4], moves: [['nova'], ['wheel', { arms: 3 }], ['nova'], ['blink'], ['nova'], ['wave', { look: 'fire', times: 2 }], ['nova'], ['pull', { r: 2, delay: 1.4 }]] },
  ] },
  // Blocks of ice fall, and then everything outside their shelter freezes.
  riftdragon: { every: [2.6, 3.4], reach: 9, acts: [
    { moves: [['breath', { stays: 3 }], ['whiteout'], ['stripes']] },
    { at: 0.7, says: 'The ice dragon goes up into the dark. Watch its shadow.', opens: ['burrow', { times: 4, r: 1, up: true, look: 'ice' }], moves: [['whiteout'], ['stripes', { times: 3 }], ['breath', { stays: 3 }]] },
    { at: 0.35, says: 'The ice dragon goes up one last time, and the air freezes under it.', every: [2, 2.8], opens: ['burrow', { times: 5, r: 1, delay: 0.95, up: true, look: 'ice' }], moves: [['whiteout', { blocks: 2, delay: 2.4 }], ['breath', { stays: 3 }], ['burrow', { times: 2, r: 1, up: true, look: 'ice' }], ['stripes', { times: 4 }]] },
  ] },
  // Boulders, and a charge to lead into one of them.
  titan: { every: [2.8, 3.8], reach: 9, acts: [
    { moves: [['boulders', { n: 3 }], ['charge', { squares: 8, lured: 3.5 }], ['stamp']] },
    { at: 0.7, says: 'The Titan jumps, and the whole glacier with him.', opens: ['pounce', { r: 3, delay: 1.5, power: 1.8, look: 'steel' }], moves: [['boulders', { n: 3 }], ['charge', { squares: 8, times: 2, lured: 3.5 }], ['quake', { rings: 4, power: 1.6 }]] },
    { at: 0.35, says: 'The Titan doesn’t stop jumping.', every: [2.2, 3], opens: ['pounce', { r: 3, delay: 1.3, power: 1.8, look: 'steel', times: 3 }], moves: [['boulders', { n: 4 }], ['charge', { squares: 8, times: 3, lured: 3.5 }], ['pounce', { r: 2, delay: 1.2, look: 'steel', times: 2 }]] },
  ] },
  riftdrake: { every: [2.2, 3], reach: 9, acts: [
    { moves: [['wheel', { arms: 3 }], ['hunt', { n: 5 }], ['rings', { rings: 3, count: 12 }], ['breath']] },
    { at: 0.75, says: 'The rift drake draws a deep breath, and every coin in the hoard crackles. Run.', opens: ['storm'], moves: [['curtain', { times: 2 }], ['wheel', { arms: 2, both: true }], ['stripes', { times: 3 }], ['seeds', { n: 3 }], ['charge', { squares: 8, look: 'lightning' }]] },
    { at: 0.5, says: 'The rift drake breathes in again. Run.', opens: ['storm', { rings: 3 }], moves: [['wheel', { arms: 4 }], ['seeds', { n: 4 }], ['rings', { rings: 5, count: 12 }], ['hunt', { n: 6 }], ['curtain', { times: 3 }], ['breath']] },
    { at: 0.25, says: 'The air around the rift drake turns white. Run.', every: [1.6, 2.2], opens: ['storm', { rings: 4 }], moves: [['wheel', { arms: 3, both: true, n: 26 }], ['curtain', { times: 4 }], ['stripes', { times: 4 }], ['seeds', { n: 5 }], ['rings', { rings: 5, count: 14 }]] },
  ] },
  apparition: { every: [2.4, 3.2], reach: 9, acts: [
    { moves: [['blink'], ['rings', { rings: 2 }], ['blink'], ['rain', { n: 3 }]] },
    { at: 0.7, says: 'The walls of the hall begin to whisper.', moves: [['blink', { times: 2 }], ['cross', { times: 2 }], ['blink'], ['hunt', { n: 5 }], ['rings', { rings: 3 }]] },
    { at: 0.35, says: 'The apparition is everywhere at once.', every: [1.8, 2.4], moves: [['blink', { times: 3 }], ['rings', { rings: 4 }], ['cross', { times: 3 }], ['blink', { times: 2 }], ['hunt', { n: 5 }]] },
  ] },
  // A bolt that can only be led into a spire.
  lucy: { every: [2.4, 3.2], reach: 11, acts: [
    { moves: [['bolt'], ['breath'], ['firestorm', { n: 6 }]] },
    { at: 0.8, says: 'Lucy draws the whole sky in, and picks you.', opens: ['bolt'], moves: [['sweep'], ['wheel', { arms: 3 }], ['bolt'], ['stalkers', { n: 3 }]] },
    { at: 0.55, says: 'The whole cloud turns round Lucy.', opens: ['storm', { rings: 3 }], moves: [['bolt'], ['stalkers', { n: 3 }], ['sweep', { twice: true }], ['firestorm', { n: 8 }]] },
    { at: 0.3, says: 'Lucy lets go of the whole sky at once.', every: [1.8, 2.4], opens: ['storm', { rings: 4 }], moves: [['bolt', { time: 3.2 }], ['wheel', { arms: 4 }], ['stalkers', { n: 4 }], ['sweep', { twice: true }], ['firestorm', { n: 10, times: 3 }]] },
  ] },

  // The Ouradh Desert.
  // Under the mud, then up with its jaws open, then stuck.
  patience: { every: [1.6, 2.4], reach: 9, acts: [
    { moves: [['burrow', { times: 2, tired: 3, brood: 5 }], ['cleave', { back: true }]] },
    { at: 0.7, says: 'Old Patience slides under without a sound.', moves: [['burrow', { times: 3, delay: 0.95, tired: 3, brood: 5 }], ['cleave', { back: true }], ['charge', { squares: 7, times: 2, dazed: 2 }]] },
    { at: 0.35, says: 'Old Patience has waited long enough.', every: [1.2, 1.8], moves: [['burrow', { times: 5, delay: 0.95, tired: 3.4, brood: 5 }], ['charge', { squares: 7, times: 2, delay: 0.85, dazed: 2 }], ['cleave', { back: true }]] },
  ] },
  // The sand runs towards its mouth.
  thessk: { every: [2.6, 3.4], reach: 9, acts: [
    { moves: [['sinkhole'], ['burrow', { times: 2, poisons: true }], ['curtain', { times: 2, look: 'steel' }]] },
    { at: 0.7, says: 'The whole bowl begins to slide towards Thessk.', opens: ['sinkhole', { times: 9 }], moves: [['burrow', { times: 3, poisons: true }], ['curtain', { times: 3, look: 'steel' }], ['sinkhole']] },
    { at: 0.35, says: 'Thessk goes down, and the sand goes still.', every: [2, 2.8], opens: ['burrow', { times: 5, delay: 0.95, poisons: true }], moves: [['sinkhole', { times: 9, beat: 0.75 }], ['curtain', { times: 3, look: 'steel' }], ['burrow', { times: 3, delay: 0.95, poisons: true }]] },
  ] },
  // What he can do is in his jars. Which to break first is up to you.
  odrun: { every: [2.4, 3.2], reach: 9, acts: [
    { moves: [['noose', { look: 'curse', jar: 'jarhands' }], ['stalkers', { n: 3, look: 'curse', jar: 'jarlungs' }], ['fan', { shots: 5, times: 3, look: 'steel', speed: 6, jar: 'jareyes' }], ['transfuse', { jar: 'jarheart' }], ['rain', { n: 3 }]] },
    { at: 0.5, says: 'Master Odrun turns a page, and puts himself together again.', opens: ['rejar'], moves: [['noose', { times: 2, look: 'curse', jar: 'jarhands' }], ['stalkers', { n: 4, look: 'curse', jar: 'jarlungs' }], ['fan', { shots: 5, times: 4, look: 'steel', speed: 6, jar: 'jareyes' }], ['transfuse', { jar: 'jarheart' }], ['rain', { n: 5, stays: 4 }]] },
  ] },
  // A door in front, a keyhole behind.
  doorkeeper: { every: [3, 4], reach: 9, acts: [
    { moves: [['cleave', { len: 4 }], ['sundial', { look: 'fire', gap: 0.36 }]] },
    { at: 0.7, says: 'The door in the Doorkeeper’s chest opens, and what it kept in comes out.', opens: ['breath', { look: 'fire', len: 8 }], moves: [['sundial', { look: 'fire', gap: 0.36 }], ['cleave', { len: 4, back: true }], ['breath', { look: 'fire' }]] },
    { at: 0.35, says: 'The Doorkeeper shuts every way out but one.', every: [2.4, 3.2], opens: ['eclipse', { look: 'fire', times: 3, pools: 1 }], moves: [['sundial', { look: 'fire', turns: 2 }], ['breath', { look: 'fire', stays: 3 }], ['cleave', { len: 4, back: true }], ['eclipse', { look: 'fire', pools: 1 }]] },
  ] },
  // Glass. Whatever strikes it strikes back.
  ismerai: { every: [2.4, 3.2], reach: 10, acts: [
    { moves: [['mirror'], ['blink', { look: 'fire' }], ['cross', { times: 2, look: 'fire' }]] },
    { at: 0.7, says: 'Ismerai looks at you out of every mirror in the room.', opens: ['blink', { times: 3, look: 'fire' }], moves: [['mirror'], ['cross', { times: 3, look: 'fire' }], ['blink', { times: 2, look: 'fire' }], ['rings', { rings: 3, count: 12 }]] },
    { at: 0.35, says: 'Ismerai looks ninety years older, and furious.', every: [1.8, 2.6], opens: ['mirror', { time: 3.4 }], moves: [['blink', { times: 4, look: 'fire' }], ['cross', { times: 4, look: 'fire' }], ['mirror'], ['rings', { rings: 4, count: 12, stamp: true }]] },
  ] },
  // Dusk, when the light is where you live. Noon, when it is what kills you.
  hollowsun: { every: [2.8, 3.6], reach: 11, acts: [
    { moves: [['dusk'], ['rings', { rings: 3, count: 10 }], ['noon'], ['firestorm', { n: 6 }]] },
    { at: 0.7, says: 'The Hollow Sun shuts one eye, and the walls come closer.', opens: ['dusk', { time: 10 }], moves: [['wheel', { arms: 3 }], ['noon', { speed: 2.9 }], ['firestorm', { n: 8 }], ['dusk']] },
    { at: 0.35, says: 'The Hollow Sun remembers what it was, and hates it.', every: [2.2, 3], opens: ['storm', { r: 6, delay: 2.4, rings: 4 }], moves: [['noon', { speed: 3.2, time: 8 }], ['rings', { rings: 5, stamp: true }], ['dusk', { time: 9 }], ['wheel', { arms: 4 }], ['firestorm', { n: 10, times: 3 }]] },
  ] },
};

// The Final Test. The three of the summit: one spins, one throws and shouts, one leaps.
Object.assign(FIGHTS, {
  hadrec: { every: [3.4, 4.6], reach: 9, acts: [
    { moves: [['whirl'], ['cleave', { back: true }]] },
    { at: 0.5, says: 'Hadrec doesn’t stop turning.', every: [2.6, 3.6], moves: [['whirl', { time: 5.5 }], ['cleave', { back: true }]] },
  ] },
  sunniva: { every: [3.2, 4.4], reach: 12, acts: [
    { moves: [['hurl'], ['rally'], ['hurl', { times: 2 }]] },
    { at: 0.5, says: 'Sunniva takes an axe in each hand, and another in her teeth.', every: [2.6, 3.6], moves: [['hurl', { times: 3 }], ['rally'], ['hurl', { times: 2, axes: 3 }]] },
  ] },
  orm: { every: [3, 4.2], reach: 10, acts: [
    { moves: [['vault'], ['cross', { look: 'steel' }], ['vault', { times: 2 }]] },
    { at: 0.5, says: 'Orm’s feet hardly touch the ground.', every: [2.4, 3.4], moves: [['vault', { times: 3 }], ['cross', { look: 'steel' }]] },
  ] },
});
// The old lords have one or two moves each here, for they are many. Their leaders have more.
const crowd = (...moves) => ({ every: [7, 10], reach: 12, acts: [{ moves }] });
Object.assign(FIGHTS, Object.fromEntries(Object.entries({
  trog: crowd(['rain', { n: 3, look: 'steel', delay: 1.3 }]), trogsr: crowd(['drink'], ['slam', { times: 2 }]), bridgetroll: crowd(['charge', { squares: 7, delay: 1.05, dazed: 2.5 }]), glamuzu: crowd(['cleave', { back: true }], ['stamp', { r: 1 }]), drillsergeant: crowd(['fan', { shots: 5, times: 2, look: 'arrow', speed: 6 }]),
  vlad: crowd(['blink', { look: 'curse' }]), larry: crowd(['ricochet', { times: 2 }]), harvey: crowd(['hunt', { n: 2, look: 'curse' }]), cursedking: crowd(['icefall']), swordmaster: crowd(['cross']), apparition: crowd(['rings', { rings: 1, count: 10 }]),
  odrun: crowd(['stalkers', { n: 2, look: 'curse' }]), ismerai: crowd(['fan', { shots: 5, look: 'fire' }]), asmodeus: crowd(['firestorm', { n: 4, times: 1 }]), pazuzu: crowd(['nova', { r: 2 }]),
  dragon: crowd(['breath']), icedragon: crowd(['slam', { times: 2 }]), kosh: crowd(['sweep']), lengdrake: crowd(['hailfall', { n: 1, time: 4 }], ['stripes']), wendy: crowd(['hailfall', { n: 1, time: 4 }]), sparky: crowd(['marbles', { n: 4, life: 5 }]),
  mama: crowd(['wave']), rover: crowd(['charge', { squares: 7, look: 'fire', dazed: 2 }]), riftdragon: crowd(['burrow', { times: 2, up: true, look: 'ice' }]), riftdrake: crowd(['slam', { times: 2 }], ['seeds', { n: 2, count: 6 }]),
  trollking: { every: [3.4, 4.6], reach: 10, acts: [
    { moves: [['quake', { rings: 3 }], ['cleave', { back: true }]] },
    { at: 0.8, says: 'The Troll King looks round. There’s nobody left to stand behind.', every: [2.4, 3.2], opens: ['quake', { rings: 4, back: true }], moves: [['charge', { times: 2, dazed: 2 }], ['regrow'], ['quake', { rings: 4 }], ['cleave', { back: true }]] },
  ] },
  overlord: { every: [3.8, 5], reach: 12, acts: [
    { moves: [['pull', { r: 1, delay: 1.5 }], ['wheel', { arms: 2, n: 18 }]] },
    { at: 0.8, says: 'The Overlord gets up out of his chair.', every: [2.4, 3.4], opens: ['rings', { rings: 4, stamp: true }], moves: [['pull', { r: 2, delay: 1.4 }], ['wheel', { arms: 3 }], ['cross', { times: 2 }], ['firestorm', { n: 8, times: 3 }]] },
  ] },
  lucy: { every: [3.8, 5], reach: 13, acts: [
    { moves: [['sweep'], ['hailfall', { n: 1, time: 4 }], ['stalkers', { n: 2 }]] },
    { at: 0.8, says: 'Lucy spreads her wings from wall to wall. It’s just the two of you now.', every: [2, 2.8], opens: ['storm', { rings: 3 }], moves: [['sweep', { twice: true }], ['hailfall', { n: 2 }], ['slam', { times: 2 }], ['stalkers', { n: 3 }], ['firestorm', { n: 8, times: 3 }], ['wheel', { arms: 3 }]] },
    { at: 0.35, says: 'The last dragon there is lets go of the whole sky.', every: [1.8, 2.4], opens: ['storm', { rings: 4 }], moves: [['wheel', { arms: 4 }], ['hailfall', { n: 2 }], ['slam', { times: 3 }], ['sweep', { twice: true }], ['stalkers', { n: 4 }], ['firestorm', { n: 10, times: 3 }]] },
  ] },
}).map(([was, fight]) => [`last${was}`, fight])));

// On Hard, the one move more that each has. It can be got away from like all the
// others: test/hard.test.mjs tries each.
// Others who have moves of their own, though they are no bosses. They have one
// or two each, with a long pause, for they come several at a time.
export const TRICKS = {
  // Swings wide, and runs at whoever stays out of reach.
  trollfighter: { every: [5, 8], acts: [{ moves: [['cleave', { len: 2, delay: 1, power: 1.4 }], ['charge', { squares: 5, power: 1.3, dazed: 2 }]] }] },
  // Fire where the hero stands, and then gone from beside them.
  trollwizard: { every: [5, 7.5], reach: 7, acts: [{ moves: [['rain', { n: 1, delay: 1.2, power: 1.4 }], ['blink', { look: 'ice', power: 1.1 }]] }] },
  // Throws a hook on a chain, and hauls the hero in to be hit.
  jailer: { every: [5, 7.5], acts: [{ moves: [['pull', { r: 1, delay: 1, power: 1.3, look: 'steel' }], ['stamp', { r: 1, delay: 0.9, power: 1.2 }]] }] },
  // Heals the others. Kill it first, or stun it while it prays.
  trollthaum: { every: [4, 6], reach: 7, acts: [{ moves: [['mend'], ['hunt', { n: 2, r: 0, look: 'curse' }]] }] },
  // A flying kick, and a sweep that throws the hero back.
  // Comes in with a flying kick, and does it again.
  bonemonk: { every: [5, 7], reach: 9, acts: [{ moves: [['pounce', { delay: 0.8, power: 1.6, look: 'steel' }]] }] },
  trollmonk: { every: [4, 6], acts: [{ moves: [['pounce', { delay: 0.75, power: 1.3, look: 'steel' }], ['stamp', { r: 1, delay: 0.75, power: 1.1, push: true }]] }] },
};
const LEARNED = {
  trog: ['quake', { rings: 3, delay: 1.2 }], trogsr: ['quake', { rings: 4, back: true }], ratking: ['burrow', { times: 2 }], smokey: ['pounce', { times: 2, look: 'steel' }],
  ydnac: ['wheel', { arms: 2, n: 18 }], dragon: ['rain', { n: 5, stays: 3 }], icedragon: ['wave'],
  bridgetroll: ['rain', { n: 5, look: 'steel' }], sandserpent: ['quake', { rings: 4 }], shidosha: ['cross', { times: 2 }],
  kosh: ['rings', { rings: 3 }], lengdrake: ['wheel', { arms: 3 }], vlad: ['stripes', { times: 3 }], autocrat: ['sweep', { twice: true }],
  doomorc: ['hunt', { n: 4, look: 'steel' }], cecil: ['wave', { look: 'curse' }], pesclanor: ['stripes', { times: 3 }],
  glamuzu: ['pounce', { times: 2, look: 'steel' }], driizalu: ['cross', { times: 2 }], larry: ['pull', { r: 1, look: 'curse' }],
  harvey: ['stripes', { times: 3 }], pitwyrm: ['quake', { rings: 3 }], wendy: ['rings', { rings: 3 }],
  kingwolf: ['cleave', { back: true }], giant: ['wave', { look: 'steel' }], sparky: ['rings', { rings: 3 }],
  cursedking: ['rings', { rings: 3 }], yoric: ['rings', { rings: 3 }], mama: ['wave', { times: 2 }], asmodeus: ['stripes', { times: 3 }],
  rover: ['rings', { rings: 3 }], trollking: ['pounce', { times: 2, look: 'steel' }], drillsergeant: ['charge', { squares: 7, times: 2, dazed: 2.5 }], shelob: ['hunt', { n: 4, look: 'curse' }],
  carfel: ['cross', { times: 2 }], swordmaster: ['pounce', { times: 2, look: 'steel' }], kinglurker: ['hunt', { n: 4, look: 'curse', delay: 1.6 }],
  overlord: ['sweep', { twice: true }], pazuzu: ['rings', { rings: 3 }], riftdragon: ['wave', { times: 2 }],
  titan: ['rain', { n: 6, look: 'steel' }], riftdrake: ['pounce', { times: 2 }], apparition: ['sweep'], lucy: ['pull', { r: 2, delay: 1.4 }],
  patience: ['wave', { look: 'steel' }], thessk: ['stripes', { times: 3, look: 'steel' }], odrun: ['cross', { times: 2, look: 'curse' }],
  doorkeeper: ['quake', { rings: 5, back: true }], ismerai: ['sundial', { turns: 2 }], hollowsun: ['eclipse', { times: 2 }],
  hadrec: ['quake', { rings: 3 }], sunniva: ['rain', { n: 4, look: 'steel' }], orm: ['stamp'],
  ...Object.fromEntries(Object.keys(FIGHTS).filter((k) => k.startsWith('last')).map((k) => [k, ['lasttrog', 'lastcursedking', 'lasttrollking', 'lastoverlord', 'lastlucy'].includes(k) ? ['stripes', { times: 2 }] : ['rain', { n: 3 }]])),
};
const SHORTER = 0.8, SOONER = 0.1; // the pauses between moves, and how much earlier a fight changes
const HARD_FIGHTS = Object.fromEntries(Object.entries(FIGHTS).map(([kind, fight]) => {
  const quick = (every) => every && every.map((s) => s * SHORTER);
  return [kind, { ...fight, every: quick(fight.every), acts: fight.acts.map((a) => ({
    ...a, ...(a.at && { at: a.at + SOONER }), ...(a.every && { every: quick(a.every) }), moves: [...a.moves, LEARNED[kind]],
  })) }];
}));
export const fightOf = (m) => (m.hard ? HARD_FIGHTS : FIGHTS)[m.kind] ?? TRICKS[m.kind];

// ---- the moves ----

// Each gets the tools below and what sets it apart, and puts its steps in the plan.
const MOVES = {
  // The ground all round. Step away.
  stamp({ about, m, mark, root, stuns }, { r = 2, delay = 1.2, power = 1.8, look = 'steel', push, stays }) {
    mark(about(m.to, r), delay, power, look, { stuns, stays, ...(push && { shoves: { ...m.to } }) });
    root(delay);
  },
  // A burst all round, that stuns. Get out of it, or lose a second and whatever comes with it.
  nova({ about, m, mark, root, game }, { r = 3, delay = 1.1, power = 0.9, hold = 1, look }) {
    mark(about(m.to, r), delay, power, look, { stuns: hold, slows: false });
    sound(game, 'force');
    root(delay);
  },
  // Rings that run outward one after another. Step in behind one, or keep ahead.
  // With `back` they come in again.
  quake({ about, later, m, mark, root }, { rings = 4, delay = 1.1, gap = 0.4, power = 1.5, look = 'steel', back }) {
    const ring = (n, after) => mark(about(m.to, n).filter((c) => distance(c, m.to) === n), after, power, look, { slows: false });
    for (let n = 1; n <= rings; n++) ring(n, delay + (n - 1) * gap);
    if (back) later(delay + rings * gap, () => { for (let n = rings - 1; n >= 1; n--) ring(n, 0.5 + (rings - n) * gap); });
    root(delay + rings * gap * (back ? 2 : 1));
  },
  // A run along a marked line. One that ends at a wall, or at water it can't
  // cross, leaves the boss dazed there. One that is `lured` into a boulder breaks it,
  // and leaves the boss open for so many seconds.
  charge(f, { squares = 7, times = 1, delay = 0.95, power = 1.5, dazed = 1.5, look = 'steel', stays, lured }) {
    const { game, m, later, mark, root } = f, { me, world } = game;
    for (let n = 0; n < times; n++) later(n * (delay + 0.75), () => {
      const from = { ...m.to }, far = Math.hypot(me.to.x - from.x, me.to.y - from.y) || 1;
      const way = { x: (me.to.x - from.x) / far, y: (me.to.y - from.y) / far };
      const lane = [];
      let wall = false, rock = null;
      for (let s = 1; s <= squares; s++) {
        const c = { x: Math.round(from.x + way.x * s), y: Math.round(from.y + way.y * s) };
        const t = world.at(c.x, c.y);
        if ((t.solid && !t.lava) || !world.sees(from.x, from.y, c.x, c.y)) { wall = true; break; }
        if (!t.solid && t.water && !kindOf(m).swims) { wall = true; break; }
        if (t.solid || !f.mayStand(c, true)) break;
        rock = lured && game.monsters.find((o) => o.kind === 'boulder' && o.hp > 0 && o.to.x === c.x && o.to.y === c.y);
        if (rock) break;
        lane.push(c);
      }
      const shatter = () => {
        rock.hp = 0;
        game.events.push({ type: 'burst', ...position(rock), radius: 1.3, look: 'steel' });
        sound(game, 'boom');
        if (m.plan) m.plan.steps = [];
        tire(game, m, lured);
      };
      if (!lane.length) { if (rock) later(delay, () => { if (rock.hp > 0) shatter(); }); return; }
      const cells = round(from, squares + 1).filter((c) => {
        const x = c.x - from.x, y = c.y - from.y, along = x * way.x + y * way.y;
        return along > 0 && along <= distance(lane.at(-1), from) * 1.45 && Math.abs(x * way.y - y * way.x) <= 0.75 && lane.some((l) => distance(l, c) <= 1) && world.sees(from.x, from.y, c.x, c.y);
      });
      mark(cells, delay + 0.12, power, look, { stuns: 0.5, slows: false, shoves: from, stays });
      later(delay, () => {
        const end = lane.findLast((c) => f.mayStand(c));
        if (!end) return;
        sound(game, 'roar');
        f.fly(end, 17, () => {
          if (rock?.hp > 0) { shatter(); return; }
          if (!wall || n < times - 1) return;
          m.stun = Math.max(m.stun, dazed);
          game.events.push({ type: 'burst', ...position(m), radius: 1, look: 'steel' });
          sound(game, 'thud');
          game.events.push({ type: 'log', text: `${Called(m)} runs too far and reels.`, tone: 'good' });
        });
      });
    });
    root(times * (delay + 0.75) - 0.2);
  },
  // A jump to where the hero stands, or stood. Get out from under it.
  pounce(f, { times = 1, r = 1, delay = 0.9, power = 1.4, look, poisons }) {
    const { about, game: { me }, m, later, mark, root } = f, beat = delay + 0.5;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const at = { ...me.to };
      if (!f.landing(at)) return;
      mark(about(at, r), delay + 0.25, power, look, { stuns: 0, slows: false, poisons });
      later(delay, () => { const to = f.landing(at); if (to) f.fly(to, Math.max(6, distance(to, m.to) / 0.25), null, true); });
    });
    root(times * beat);
  },
  // Jumps that knock whoever stays under them off their feet. The next one waits
  // until they are up, and hangs in the air longer for someone who is slowed.
  slam(f, { times = 3, r = 1, delay = 1, power = 1.05, hold = 0.5, look }) {
    const { about, game: { hero, me }, m, later, mark, root } = f, late = 0.5;
    const jump = (n) => {
      const at = { ...me.to }, wait = delay + (legs(hero) < 1 ? late : 0);
      root(m.plan.time + wait + 0.6);
      if (n > 1) later(wait + 0.3 + hold, () => jump(n - 1));
      if (!f.landing(at)) return;
      mark(about(at, r), wait + 0.25, power, look, { stuns: hold, slows: false });
      later(wait, () => { const to = f.landing(at); if (to) f.fly(to, Math.max(6, distance(to, m.to) / 0.25), null, true); });
    };
    jump(times);
    root(times * (delay + 0.3 + hold));
  },
  // A storm it wears, that goes where it goes. Hail slows, and fire only burns.
  // Keep off until it is over, or strike through it and pay for it.
  squall({ about, game, m, mark, root }, { r = 1, delay = 1.1, time = 6, power = 0.45, look }) {
    game.zones = game.zones.filter((z) => !(z.of === m && z.rides));
    mark(about(m.to, r), delay, power, look, { hail: true, rides: r, stays: time, lasts: time });
    root(0.6);
  },
  // Out of sight, under the ground or up in the dark, and back beneath the hero.
  burrow(f, { times = 2, r = 1, delay = 1.05, power = 1.5, look = 'steel', up, poisons, stays, brood }) {
    const { about, game, m, later, mark, root } = f, { me } = game, beat = delay + 0.35;
    // Its young come up as it goes down.
    for (let i = 0; i < (brood ?? 0); i++) later(0.35 + i * 0.22, () => hatchling(game, m, i));
    game.events.push({ type: 'burst', ...position(m), radius: 1.1, look });
    m.under = up ? 'up' : 'down';
    let last = null;
    for (let n = 0; n < times; n++) later(0.5 + n * beat, () => { last = { ...me.to }; mark(about(last, r), delay, power, look, { stuns: 0, slows: false, poisons, stays }); });
    later(0.5 + (times - 1) * beat + delay - 0.02, () => {
      const to = last && f.landing(last);
      if (to) place(m, to);
      m.under = null;
    });
    root(0.7 + times * beat);
  },
  // Gone, and somewhere else, with a cut at whoever stays where they were.
  blink(f, { times = 1, delay = 0.95, power = 1.3, look }) {
    const { about, game, m, later, mark, root } = f, { me, rng, world } = game;
    for (let n = 0; n < times; n++) later(0.35 + n * 1.15, () => {
      const spots = round(me.to, 3).filter((c) => distance(c, me.to) >= 2 && f.mayStand(c) && world.sees(me.to.x, me.to.y, c.x, c.y) && distance(c, m.to) > 1);
      const to = spots[Math.floor(rng() * spots.length)];
      if (to) {
        const from = position(m);
        game.events.push({ type: 'burst', ...from, radius: 0.9, look: look ?? 'curse' }, { type: 'streak', from, to, look: look ?? 'curse' }, { type: 'burst', ...to, radius: 0.9, look: look ?? 'curse' });
        sound(game, 'force');
        place(m, to);
      }
      mark(about(me.to, 1), delay, power, look, { stuns: 0, slows: false });
    });
    root(0.9 + (times - 1) * 1.15);
  },
  // Half the ground around, and then the other half.
  cleave(f, { len = 3, delay = 1, power = 1.6, back, look = 'steel' }) {
    const { game: { me, world }, m, later, mark, root } = f;
    const x = me.to.x - m.to.x, y = me.to.y - m.to.y, far = Math.hypot(x, y) || 1;
    const half = (side) => round(m.to, len).filter((c) => {
      const cx = c.x - m.to.x, cy = c.y - m.to.y, along = ((cx * x + cy * y) / far) * side;
      return (cx || cy) && Math.hypot(cx, cy) <= len + 0.5 && (side > 0 ? along > 0.3 : along >= -0.3) && world.sees(m.to.x, m.to.y, c.x, c.y);
    });
    const front = half(1);
    mark(front, delay, power, look, { slows: false });
    const rest = back && half(-1).filter((c) => !front.some((h) => h.x === c.x && h.y === c.y));
    if (back) later(delay, () => mark(rest, 0.85, power, look, { slows: false }));
    root(delay + (back ? 0.85 : 0));
  },
  // A cone towards the hero, wider further off.
  breath(f, { len = 7, delay = 1.3, power = 2.1, look, stays }) {
    f.mark(cone(f, len), delay, power, look ?? f.look, { stuns: f.stuns, stays });
    f.root(delay + 0.1);
  },
  // The same, swung from one side to the other. Cross behind it once it has passed.
  sweep(f, { delay = 1.15, gap = 0.3, power = 1.7, twice, look }) {
    const { game: { me, rng }, m, later, mark, root } = f, parts = 6;
    const aim = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x), side = rng() < 0.5 ? 1 : -1;
    const slice = (n) => round(m.to, 7).filter((c) => {
      const x = c.x - m.to.x, y = c.y - m.to.y;
      if (!(x || y) || Math.hypot(x, y) > 7.3 || !f.game.world.sees(m.to.x, m.to.y, c.x, c.y)) return false;
      let off = (Math.atan2(y, x) - aim) * side;
      off = ((off + Math.PI * 3) % TURN) - Math.PI;
      return Math.floor((off / (Math.PI * 1.1) + 0.5) * parts) === n;
    });
    for (let n = 0; n < parts; n++) mark(slice(n), delay + n * gap, power, look, { stuns: 0, slows: false });
    if (twice) for (let n = 0; n < parts; n++) later(delay + parts * gap, () => mark(slice(parts - 1 - n), (2 + n) * gap + 0.2, power, look, { stuns: 0, slows: false }));
    root(delay + (twice ? 2 * parts + 2 : parts) * gap);
  },
  // From above: one where the hero stands, and others about.
  rain(f, { n = 4, delay = 1.2, power = 1.5, wide = 4, look, stays }) {
    const { about, game: { me, rng }, mark, root } = f;
    mark(about(me.to, 1), delay, power, look, { stuns: 0, stays });
    for (let i = 0; i < n; i++) mark(about({ x: me.to.x + Math.round((rng() * 2 - 1) * wide), y: me.to.y + Math.round((rng() * 2 - 1) * wide) }, 1), delay + 0.3 + i * 0.1, power, look, { stuns: 0, stays });
    root(0.8);
  },
  // One mark after another, each where the hero is just then. Keep moving. The boss doesn't wait.
  hunt({ about, game: { me }, mark, later, root }, { n = 4, r = 1, delay = 0.95, gap = 0.55, power = 1.2, look }) {
    for (let i = 0; i < n; i++) later(i * gap, () => mark(about(me.to, r), delay, power, look, { stuns: 0, slows: false }));
    root(0.4);
  },
  // A prayer for whichever friend is worst off, or for itself. A stun ends it.
  // With nobody hurt it curses instead.
  mend(f, { time = 1.6, share = 0.3, reach = 7 }) {
    const { game, m, later, root } = f;
    const [friend] = game.monsters.filter((o) => o.hp > 0 && o.hp < o.maxHp * 0.8 && !kindOf(o).boss && kindOf(o).like === kindOf(m).like && distance(o.to, m.to) <= reach
      && game.world.sees(m.to.x, m.to.y, o.to.x, o.to.y)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (!friend) { MOVES.hunt(f, { n: 2, r: 0, look: 'curse' }); return; }
    const reaches = () => friend.hp > 0 && distance(friend.to, m.to) <= reach + 2;
    for (let at = 0; at < time; at += 0.4) later(at, () => {
      if (reaches()) game.events.push({ type: 'streak', from: position(m), to: position(friend), look: 'holy' }, { type: 'burst', ...position(m), radius: 0.6, look: 'holy' });
    });
    later(time, () => {
      if (!reaches()) return;
      const more = Math.round(Math.min(friend.maxHp - friend.hp, friend.maxHp * share));
      friend.hp += more;
      game.events.push({ type: 'burst', ...position(friend), radius: 1, look: 'holy' }, { type: 'float', ...position(friend), text: `+${more}`, tone: 'heal' });
      sound(game, 'heal');
    });
    tell(game, `${Called(m)} prays over ${friend === m ? 'its own wounds' : called(kindOf(friend))}.`);
    root(time);
  },
  // Every other strip of ground, then the strips between.
  stripes(f, { times = 2, delay = 1.25, gap = 0.95, power = 1.5, look }) {
    const { game: { me, rng, world }, m, later, mark, root } = f;
    const across = rng() < 0.5, near = round(m.to, 8).filter((c) => world.sees(m.to.x, m.to.y, c.x, c.y));
    const strip = (c) => Math.floor((across ? c.y : c.x) / 2) & 1, first = strip(me.to);
    // Each half is marked only when the one before it has struck, so that there is always somewhere to go.
    for (let n = 0; n < times; n++) later(n && delay + (n - 1) * gap, () => mark(near.filter((c) => (strip(c) === first) === !(n & 1)), n ? gap : delay, power, look, { stuns: 0, slows: false }));
    root(delay + (times - 1) * gap);
  },
  // A wall that rolls over everything, with one gap in it.
  wave(f, { times = 1, delay = 1.5, gap = 0.14, power = 1.6, look }) {
    const { game: { me, rng, world }, m, later, mark, root } = f, beat = delay + 0.9;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const dx = me.to.x - m.to.x, dy = me.to.y - m.to.y, flat = Math.abs(dx) >= Math.abs(dy);
      const go = Math.sign(flat ? dx : dy) || 1, side = flat ? 'y' : 'x', along = flat ? 'x' : 'y';
      const open = round(me.to, 3).filter((c) => c[along] === me.to[along] && c[side] !== me.to[side] && world.open(c.x, c.y) && world.sees(me.to.x, me.to.y, c.x, c.y));
      const hole = (open.length ? open[Math.floor(rng() * open.length)] : me.to)[side];
      const rows = new Map();
      for (const c of round(m.to, 9)) {
        const far = (c[along] - m.to[along]) * go;
        if (far < 1 || Math.abs(c[side] - hole) <= 1 || !world.sees(m.to.x, m.to.y, c.x, c.y)) continue;
        rows.set(far, [...(rows.get(far) ?? []), c]);
      }
      for (const [far, cells] of rows) mark(cells, delay + far * gap, power, look, { stuns: 0, slows: false });
    });
    root(times * beat);
  },
  // Two hands of light, opposite each other, that go round the boss like a
  // clock's. Keep ahead of one, or step in behind it.
  sundial(f, { turns = 1, delay = 1.2, gap = 0.32, power = 1.6, look, long = 8 }) {
    const { game: { me, rng, world }, m, later, mark, root } = f, parts = 8;
    const near = round(m.to, long).filter((c) => (c.x !== m.to.x || c.y !== m.to.y) && Math.hypot(c.x - m.to.x, c.y - m.to.y) <= long + 0.3 && world.sees(m.to.x, m.to.y, c.x, c.y));
    // They start across from the hero, who so has time to see which way they go.
    const from = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x) + Math.PI / 2, side = rng() < 0.5 ? 1 : -1, half = Math.PI;
    const hour = (c) => Math.floor(((((Math.atan2(c.y - m.to.y, c.x - m.to.x) - from) * side) % half) + half) % half / (half / parts));
    for (let n = 0; n < parts * turns; n++) later(n * gap, () => mark(near.filter((c) => hour(c) === n % parts), delay, power, look, { stuns: 0, slows: false }));
    root(delay + parts * turns * gap);
  },
  // Everything in sight goes dark but a few pools of light. One of them is always
  // within three steps of the hero. Get into it.
  eclipse(f, { times = 1, pools = 3, delay = 2.3, power = 2.6, look = 'dark' }) {
    const { about, game, m, later, mark, root } = f, { me, rng, world } = game, beat = delay + 0.6;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const fits = (c) => f.mayStand(c, true) && distance(c, m.to) > 1 && about(c, 1).filter((o) => world.open(o.x, o.y)).length >= 6;
      const close = round(me.to, 3).filter((c) => distance(c, me.to) >= 2 && fits(c) && world.sees(me.to.x, me.to.y, c.x, c.y) && !between(me.to, c).some((o) => (o.x === m.to.x && o.y === m.to.y) || !world.open(o.x, o.y)));
      const far = round(m.to, 7).filter((c) => distance(c, me.to) > 4 && fits(c) && world.sees(m.to.x, m.to.y, c.x, c.y));
      const lit = [close[Math.floor(rng() * close.length)] ?? { ...me.to }];
      while (lit.length < pools && far.length) lit.push(far[Math.floor(rng() * far.length)]);
      const safe = (c) => lit.some((p) => distance(p, c) <= 1);
      const cells = new Map([...round(m.to, 9).filter((c) => world.sees(m.to.x, m.to.y, c.x, c.y)), ...about(me.to, 4)].filter((c) => !safe(c)).map((c) => [world.key(c.x, c.y), c]));
      mark([...cells.values()], delay, power, look, { stuns: 0, slows: false });
      for (const p of lit) game.pools.push({ ...p, left: delay + 0.3, of: m });
    });
    root(times * beat);
  },
  // Four lines like a cross, then the four between.
  cross(f, { times = 2, delay = 1.1, gap = 0.85, power = 1.6, look = 'steel' }) {
    const { m, later, mark, root, game: { me } } = f;
    const dx = me.to.x - m.to.x, dy = me.to.y - m.to.y, first = Math.abs(Math.abs(dx) - Math.abs(dy)) < Math.min(Math.abs(dx), Math.abs(dy)) ? 4 : 0;
    for (let n = 0; n < times; n++) later(n && delay + (n - 1) * gap, () => mark(rays(f, DIRS.slice(...((first / 4 + n) % 2 ? [4, 8] : [0, 4])), 8), n ? gap : delay, power, look, { stuns: 0, slows: false }));
    root(delay + (times - 1) * gap);
  },
  // Drags the hero close, then strikes there. Run as soon as it lets go.
  pull(f, { r = 1, delay = 1.2, power = 1.7, look }) {
    const { about, game, m, later, mark, root } = f, { me } = game;
    game.events.push({ type: 'burst', ...position(m), radius: 2.2, look: look ?? f.look });
    later(0.45, () => {
      game.events.push({ type: 'streak', from: position(me), to: position(m), look: look ?? f.look });
      const far = distance(me.to, m.to);
      if (far > 2 && game.world.sees(m.to.x, m.to.y, me.to.x, me.to.y)) shove(game, { x: 2 * me.to.x - m.to.x, y: 2 * me.to.y - m.to.y }, Math.min(5, far - 1));
      mark(about(m.to, r), delay, power, look, { stuns: 0 });
    });
    root(0.45 + delay);
  },
  // A ring of runes around the hero, that closes inward and stuns whoever is still
  // inside. It has one way out, a different one each time.
  noose(f, { times = 1, r = 3, delay = 1.15, gap = 0.2, power = 1.5, look }) {
    const { about, game, later, mark, root } = f, { me, rng, world } = game, beat = delay + r * gap;
    for (let n = 0; n < times; n++) later(n * beat, () => {
      const at = { ...me.to };
      const long = ([dx, dy]) => { let s = 0; while (s < r && world.canStep(at.x + dx * s, at.y + dy * s, dx, dy) && !game.occupied(at.x + dx * (s + 1), at.y + dy * (s + 1))) s++; return s; };
      const ways = DIRS.map((d) => [d, long(d)]), most = Math.max(...ways.map(([, s]) => s));
      const free = ways.filter(([, s]) => s === most), [[dx, dy]] = free[Math.floor(rng() * free.length)];
      const out = (c) => { const x = c.x - at.x, y = c.y - at.y; return x * dx + y * dy > 0 && Math.abs(x * dy - y * dx) < 1; };
      const cells = about(at, r).filter((c) => !out(c));
      for (let d = r; d >= 1; d--) mark(cells.filter((c) => (d === 1 ? distance(c, at) <= 1 : distance(c, at) === d)), delay + (r - d) * gap, power, look, { stuns: f.stuns, slows: false });
    });
    root(times * beat);
  },
  // Webs on the floor. They hold whoever walks into one.
  webs(f, { n = 4, delay = 1 }) {
    const { about, game: { me, rng }, mark, root } = f;
    mark(about(me.to, 1), delay, 0, 'net', { stays: 6, stuns: 0, slows: false, nets: true });
    for (let i = 0; i < n; i++) mark(about({ x: me.to.x + Math.round(rng() * 8 - 4), y: me.to.y + Math.round(rng() * 8 - 4) }, rng() < 0.5 ? 1 : 0), delay + 0.2, 0, 'net', { stays: 6, stuns: 0, slows: false, nets: true });
    root(0.8);
  },

  // Loose shots, that fly straight on at nobody and can be walked between.
  // Each ring's gaps are where the last one had its fireballs.
  rings(f, { rings = 3, count = 10, delay = 1.2, gap = 0.75, speed, stamp, look }) {
    // The stamp drives the hero back, into the rings.
    if (stamp) f.mark(f.about(f.m.to, 1), 1.1, 1.5, f.look, { stuns: f.stuns, shoves: { ...f.m.to } });
    for (let ring = 0; ring < rings; ring++) for (let n = 0; n < count; n++) f.ball(delay + ring * gap, ((n + ring / 2) / count) * TURN, { speed, look });
    f.root(delay + (rings - 1) * gap);
  },
  // With `both`, a second one turns against the first, and they cross like petals.
  wheel(f, { arms = 3, n = 22, both }) {
    const { rng } = f.game, spin = rng() < 0.5 ? 1 : -1, start = rng() * TURN, gap = both ? 0.26 : 0.16;
    for (let i = 0; i < n; i++) for (let arm = 0; arm < arms; arm++) for (const way of both ? [1, -1] : [1]) f.ball(0.7 + i * gap, start + (arm / arms) * TURN + way * spin * i * 0.21);
    f.root(0.7 + n * gap);
  },
  // A burst that fills the room, for the moments when a boss is worst hurt. Run
  // out of it, and then mind what flies out behind it.
  storm(f, { r = 5, delay = 2.1, power = 2.2, rings = 2, count = 14, gap = 0.7 }) {
    const { about, game, m, mark, root } = f;
    mark(about(m.to, r), delay, power, undefined, { stuns: 1, slows: false });
    game.events.push({ type: 'burst', ...position(m), radius: 2.5, look: f.look });
    for (let ring = 0; ring < rings; ring++) for (let n = 0; n < count; n++) f.ball(delay + ring * gap, ((n + ring / 2) / count) * TURN);
    root(delay + (rings - 1) * gap);
  },
  // Rows of shots that cross the room from one side after another, each with a gap to stand in.
  curtain(f, { times = 2, wide = 6, off = 6, delay = 0.5, gap = 1.7, speed, look }) {
    const { game: { me, rng, world }, later, root } = f;
    let last = -1;
    for (let n = 0; n < times; n++) later(delay + n * gap, () => {
      const at = { ...me.to }, sides = [0, 1, 2, 3].filter((s) => s !== last), side = last = sides[Math.floor(rng() * sides.length)];
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side], hole = Math.floor(rng() * 5) - 2;
      for (let k = -wide; k <= wide; k++) {
        if (Math.abs(k - hole) < 1) continue;
        // From as far off as the room allows.
        let from = null;
        for (let far = off; far >= 3 && !from; far--) {
          const c = { x: at.x - dx * far + dy * k, y: at.y - dy * far + dx * k };
          if (world.open(c.x, c.y) && world.sees(at.x, at.y, c.x, c.y)) from = c;
        }
        if (from) f.ball(0, Math.atan2(dy, dx), { from, speed, look });
      }
    });
    root(delay + (times - 1) * gap);
  },
  // Seeds on the ground, one of them under the hero, that each burst into a ring of shots.
  seeds(f, { n = 3, delay = 1.2, gap = 0.45, count = 8, power = 1.3, look }) {
    const { about, game: { me, rng, world }, later, mark, root } = f;
    for (let i = 0; i < n; i++) later(i * gap, () => {
      const spots = i ? round(me.to, 4).filter((c) => distance(c, me.to) >= 2 && world.open(c.x, c.y) && world.sees(me.to.x, me.to.y, c.x, c.y)) : [];
      const at = spots[Math.floor(rng() * spots.length)] ?? { ...me.to }, turn = rng() * TURN;
      mark(about(at, 1), delay, power, look, { stuns: 0, slows: false });
      for (let k = 0; k < count; k++) f.ball(delay, turn + (k / count) * TURN, { from: at, look });
    });
    root(delay + (n - 1) * gap);
  },
  // Slow shots that come after the hero for a while. They turn badly: walk round them.
  stalkers(f, { n = 2, delay = 0.7, gap = 0.5, speed = 2.6, life = 5, look }) {
    const { game: { me }, m, later, root } = f;
    for (let i = 0; i < n; i++) later(delay + i * gap, () => f.ball(0, Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x) + (i - (n - 1) / 2) * 0.9, { look, speed, homes: 1.1, life }));
    root(delay + (n - 1) * gap);
  },
  fan(f, { shots = 5, times = 1, delay = 0.7, gap = 0.65, spread = 0.32, look, speed = 5 }) {
    const { game: { me }, m, later, root } = f;
    for (let i = 0; i < times; i++) later(delay + i * gap, () => {
      const aim = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x);
      // Every other fan leaves a gap where the hero stands.
      const even = i & 1 ? 0.5 : 0;
      for (let n = 0; n < shots; n++) f.ball(0, aim + (n - (shots - 1) / 2 + even) * spread, { look, speed });
    });
    root(delay + (times - 1) * gap + 0.1);
  },
  firestorm(f, { n = 6, times = 2 }) {
    const { about, game: { me, rng }, m, mark } = f, aim = Math.atan2(me.to.y - m.to.y, me.to.x - m.to.x);
    mark(about(me.to, 1), 1.2, 1.5, undefined, { stuns: 0 });
    for (let i = 0; i < n; i++) mark(about({ x: me.to.x + Math.round(rng() * 10 - 5), y: me.to.y + Math.round(rng() * 10 - 5) }, 1), 1.4 + i * 0.12, 1.5, undefined, { stuns: 0 });
    for (let i = 0; i < times; i++) for (let k = -2; k <= 2; k++) f.ball(0.8 + i * 0.75, aim + k * 0.35);
    f.root(0.8 + (times - 1) * 0.75);
  },
  // Poraph's: fire along eight lines, or ice where the hero stands and all about.
  lines(f) { f.mark(rays(f, DIRS, 8), 1.3, 2, 'fire'); f.root(1); },
  icefall({ about, game: { me, rng }, mark, root }) {
    mark(about(me.to, 1), 1.2, 1.6, 'ice');
    for (let i = 0; i < 4; i++) mark(about({ x: me.to.x + Math.round(rng() * 8 - 4), y: me.to.y + Math.round(rng() * 8 - 4) }, 1), 1.5, 1.6, 'ice');
    root(1);
  },
};

Object.assign(MOVES, OWN);

// The cells a straight walk from one to the other goes through.
function between(a, b) {
  const steps = distance(a, b);
  return Array.from({ length: Math.max(0, steps - 1) }, (_, i) => ({ x: Math.round(a.x + ((b.x - a.x) * (i + 1)) / steps), y: Math.round(a.y + ((b.y - a.y) * (i + 1)) / steps) }));
}
function cone({ game: { world, me }, m }, len) {
  const vx = me.to.x - m.to.x, vy = me.to.y - m.to.y, far = Math.hypot(vx, vy) || 1;
  return round(m.to, len).filter((c) => {
    const cx = c.x - m.to.x, cy = c.y - m.to.y;
    const along = (cx * vx + cy * vy) / far, side = Math.abs(cx * vy - cy * vx) / far;
    return along > 0 && along <= len && side <= 0.6 + along * 0.45 && world.sees(m.to.x, m.to.y, c.x, c.y);
  });
}
function rays({ game: { world }, m }, ways, len) {
  return ways.flatMap(([dx, dy]) => {
    const line = [];
    for (let n = 1; n <= len && world.open(m.to.x + dx * n, m.to.y + dy * n); n++) line.push({ x: m.to.x + dx * n, y: m.to.y + dy * n });
    return line;
  });
}

// ---- the fight itself ----

// Some moves only reach so far, and are passed over while the hero is further off.
const EXTENT = { stamp: ({ r = 2 }) => r, nova: ({ r = 3 }) => r, quake: ({ rings = 4 }) => rings, cleave: ({ len = 3 }) => len };
function nextMove(m, act, d) {
  for (let n = 0; n < act.moves.length; n++) {
    const i = ((m.act === act.n ? m.next : 0) + n) % act.moves.length, [name, how = {}] = act.moves[i];
    if (how.jar && !m.jars?.includes(how.jar)) continue;
    if (d <= (EXTENT[name]?.(how) ?? Infinity)) return i;
  }
  return -1;
}
const actOf = (m) => {
  const { acts } = fightOf(m), n = Math.max(0, acts.findLastIndex((a) => m.hp <= m.maxHp * (a.at ?? 1)));
  return { ...acts[n], n };
};

// Some acts open with a move of their own, that doesn't wait for its turn.
const opener = (m, act) => (m.act !== act.n && act.n > (m.act ?? 0) ? act.opens : null);

// Whether the hero is keeping away from one who won't have it.
const chases = (game, m, d) => { const { leaps } = fightOf(m); return !!leaps && d >= leaps.from && !(game.time < m.leapt); };

// Whether the next move can begin.
export const ready = (game, m, d) => !!fightOf(m) && !m.plan && !waits(game, m) && (m.special <= 0 || !!opener(m, actOf(m)) || chases(game, m, d)) && d <= (fightOf(m).reach ?? Math.max(6, kindOf(m).ranged ?? 0)) && nextMove(m, actOf(m), d) >= 0
  // Nobody is struck while they can't step away.
  && !(game.me.stun > 0) && !game.hero.status.net && !game.me.shoved;

// Begins the next move of the act. `move` asks for one by itself, for tests.
export function begin(game, m, move) {
  const { rng, world } = game;
  const kind = kindOf(m), fight = fightOf(m), act = actOf(m), { n } = act;
  const first = !move && opener(m, act), after = !move && !first && chases(game, m, distance(m.to, game.me.to)), { special, next } = m, i = first ? -1 : nextMove(m, act, distance(m.to, game.me.to));
  if (m.act !== n) {
    // It can only be news when the health has fallen, not when the fight begins.
    if (act.says && n > (m.act ?? 0)) {
      tell(game, act.says);
      game.events.push({ type: 'burst', ...position(m), radius: 2.5, look: kind.magic ?? 'steel' });
    }
    m.act = n;
  }
  const [name, how = {}] = move ?? (first || (after ? ['slam', { times: 1 }] : act.moves[i]));
  m.next = i + 1;
  const every = act.every ?? fight.every;
  const plan = m.plan = { name, time: 0, steps: [], until: 0, balls: 0 };
  const room = roomOf(m), mayStand = (c, crowded) => {
    const t = world.at(c.x, c.y);
    if (t.solid || t.door || t.fire || t.air || isSafe(c.x, c.y) || world.stairs.has(world.key(c.x, c.y)) || distance(c, m.home) > tether(kind).jumps) return false;
    if (room && !inRoom(c, room)) return false;
    if (kind.swims === 'only' ? !t.water : t.water && !kind.swims) return false;
    if (crowded) return true;
    const who = game.occupied(c.x, c.y);
    return (!who || who === m) && !(c.x === game.me.to.x && c.y === game.me.to.y);
  };
  const f = {
    game, m, mayStand, about: (at, r) => round(at, r).filter((c) => world.sees(at.x, at.y, c.x, c.y)), stuns: kind.stuns, look: kind.magic ?? (kind.fireproof ? 'fire' : 'steel'),
    root: (seconds) => { plan.until = Math.max(plan.until, seconds); },
    later: (at, run) => {
      const due = plan.time + at;
      const i = plan.steps.findIndex((s) => s.at > due);
      plan.steps.splice(i < 0 ? plan.steps.length : i, 0, { at: due, run });
    },
    mark(cells, delay, power, look = f.look, more) {
      const open = cells.filter((c) => world.open(c.x, c.y) && !isSafe(c.x, c.y));
      if (!open.length) return;
      game.zones.push({ cells: open, left: delay, total: delay, damage: base(kind.level).dmg * kind.dmg * (kind.heavy ?? 1) * power, look, by: called(kind), of: m, slows: look === 'ice', ...(kind.grace && { grace: kind.grace }), ...more });
    },
    ball(at, turn, { look = f.look, speed = FIREBALL.speed, from: source, homes, life, bounces } = {}) {
      const loose = () => {
        // Of those let go at the same moment, only one can hit.
        const from = { ...(source ?? position(m)) }, volley = game.time;
        game.shots.push({ from, at: { ...from }, way: { x: Math.cos(turn), y: Math.sin(turn) }, look, speed, damage: base(kind.level).dmg * kind.dmg * (kind.heavy ?? 1) * FIREBALL.power, by: called(kind), of: m, volley, ...(homes && { homes, life }), ...(bounces && { bounces, life }) });
        plan.balls--;
        if (plan.heard !== plan.time) { plan.heard = plan.time; sound(game, look === 'steel' ? 'arrow' : look); }
      };
      plan.balls++;
      if (at) f.later(at, loose); else loose();
    },
    // The free place nearest to where it wants to come down.
    landing: (at) => round(at, 2).filter((c) => mayStand(c) && world.sees(at.x, at.y, c.x, c.y)).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0],
    fly(to, speed, then, high) { Object.assign(m, { from: position(m), to: { ...to }, t: 0, flight: speed, high }); plan.then = then; },
  };
  sound(game, 'roar');
  MOVES[name](f, how);
  if (how.tired && name !== 'sinkhole') f.later(plan.until, () => tire(game, m, how.tired));
  m.special = plan.until + every[0] + rng() * (every[1] - every[0]) - 1;
  // A jump after the hero comes between the others, and doesn't take the place of one.
  if (after) Object.assign(m, { next: next ?? 0, special: Math.max(special, plan.until + 0.6), leapt: game.time + plan.until + fight.leaps.every });
}

// Carries the plan on. Returns whether the boss is busy with it.
export function carryOut(game, m, dt) {
  const { plan } = m;
  if (m.state !== 'hunt') { drop(m); return false; }
  plan.time += dt;
  advance(m, dt, m.flight || kindOf(m).speed, () => null);
  if (m.flight && !isMoving(m)) {
    m.flight = 0;
    plan.then?.();
  }
  while (plan.steps.length && plan.steps[0].at <= plan.time) plan.steps.shift().run();
  if (m.flight || plan.time < plan.until) return true;
  if (!plan.steps.length) m.plan = null;
  return false;
}
// Whatever ends a fight ends the move too.
export function drop(m) {
  Object.assign(m, { plan: null, under: null, act: undefined, mirror: 0 });
  if (m.flight) { m.flight = 0; place(m, m.to); }
}
