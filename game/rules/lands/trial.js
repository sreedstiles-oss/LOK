// The Final Test, Act 8: a fire to rest by, and four rooms. It opens once the Hollow
// Sun has gone out. Reed's idea: three guardians who wake together, then all the trolls,
// all the dead and the damned, and all the dragons, each lot in one room. The rules of
// such a fight are in ../trials.js. The place, its people and its words are new.

import { plan } from './draw.js';

const camp = plan(17, 15, 120, 'snow', 'greyrock');
{
  const p = camp;
  p.blob(8, 7, 7, 5.6, 'snow', 0.03).put('clear', ...[6, 7, 8, 9].flatMap((y) => [[2, y], [14, y]])).box(7, 1, 9, 5, 'snow').blob(8, 7, 3, 2.4, 'summitstone', 0);
  p.put('campfire', [8, 7]).put('snowpine', [3, 4], [13, 4], [3, 11], [13, 11]).put('brazier', [6, 2], [10, 2]);
  p.edge('greyrock');
}
// A round floor on top of everything, and nothing but air beside it.
const summit = plan(25, 27, 121, 'summitdrop');
{
  const p = summit, [cx, cy] = [12, 13], far = (x, y) => Math.hypot(x - cx, y - cy);
  for (let y = 0; y < 27; y++) for (let x = 0; x < 25; x++) {
    const d = far(x, y);
    if (d <= 10.6) p.put(Math.abs(d - 4) < 0.55 || Math.abs(d - 9) < 0.55 || d < 1.5 ? 'summitring' : d > 9.6 ? 'snow' : 'summitstone', [x, y]);
  }
  p.box(11, 23, 13, 25, 'summitstone').box(11, 1, 13, 3, 'summitstone');
  p.put('summitaltar', [cx, cy]);
  p.put('summitpillar', [5, 10], [19, 10], [5, 17], [19, 17], [9, 6], [15, 6], [9, 20], [15, 20]);
  p.put('brazier', [10, 3], [14, 3]);
}
export const DEN_BARREL = [8, 8]; // Trog Sr.'s
const den = plan(17, 15, 122, 'cave', 'brownrock');
{
  const p = den;
  p.box(1, 1, 15, 13, 'cave').house(0, 0, 16, 14, 'dungeon', 'cave').sow('bones', 0.07, 'cave').sow('stain', 0.03, 'cave');
  p.put('banner', [2, 1], [14, 1]).put('cauldron', [1, 7]).put('barrel', DEN_BARREL).put('brazier', [1, 1], [15, 1], [1, 13], [15, 13]).put('clear', [8, 1], [8, 2], [8, 12], [8, 13]);
}
const crypt = plan(21, 17, 123, 'slate', 'greyrock');
{
  const p = crypt;
  p.house(0, 0, 20, 16, 'skull', 'slate').sow('stain', 0.03, 'slate').sow('bones', 0.03, 'slate').box(9, 1, 11, 15, 'dirty');
  p.put('opencoffin', [1, 3], [1, 8], [1, 13], [19, 3], [19, 8], [19, 13]).put('brazier', [7, 1], [13, 1], [1, 15], [19, 15]).put('clear', [10, 1], [10, 14], [10, 15]);
}
const roost = plan(25, 19, 124, 'slate', 'greyrock');
{
  const p = roost;
  p.house(0, 0, 24, 18, 'dragon', 'marble').blob(12, 8, 8, 5, 'yellowbrick', 0.06).sow('bones', 0.02, 'marble');
  p.put('brazier', [1, 1], [23, 1], [1, 17], [23, 17]).put('clear', [12, 1], [12, 16], [12, 17]);
}

const at = (kinds) => Object.entries(kinds).map(([kind, spot]) => ({ kind: `last${kind}`, at: spot }));

export default {
  id: 'trial', name: 'The Final Test', rose: 'Compass Rose (unaligned)', home: ['trialcamp', 8, 9], giver: 'wick', call: 'the keeper of the fire', lord: 'lastlucy',
  floor: 38, // nobody weaker has any business there
  find: 'Wick keeps the fire, and has four things to ask.',
  offer: 'You’ll have wondered whether that was all. It wasn’t. There’s a stair behind me, and four rooms, and everyone who ever got the better of somebody is up there waiting. Go in, and don’t come out until it’s quiet.',
  over: 'That’s all four. There isn’t a fifth, I’ve looked. Sit down. Tell it from the beginning, and don’t leave out the kobolds.',
  levels: {
    trialcamp: {
      name: 'The last fire', plan: camp, safe: [[1, 1, 15, 13]],
      portals: [{ id: 'trialcamp', name: 'The last fire', at: [8, 11], town: true }],
      npcs: [
        { id: 'wick', name: 'Wick, who keeps the fire', sprite: 152, at: [6, 6], front: [7, 6], role: 'bounties' },
        { id: 'lastsmith', name: 'The last smith', sprite: 85, at: [11, 6], front: [10, 6], role: 'lastsmith' },
        { id: 'trialhealer', name: 'The healer', sprite: 39, at: [4, 8], front: [5, 8], role: 'heal', words: 'I mend them, they go up, they come down in worse shape. I’ve stopped asking what’s in there. Hold still.' },
        { id: 'triallockers', name: 'Your locker', sprite: 59, at: [12, 8], front: [11, 8], role: 'locker' },
        { id: 'trialherbs', name: 'The apothecary', sprite: 60, at: [5, 10], front: [6, 10], role: 'shop', stock: 'potions' },
        { id: 'trialjeweler', name: 'The golden jeweler', sprite: 93, gilded: true, at: [11, 10], front: [10, 10], role: 'jeweler' },
      ],
    },
    trialsummit: {
      name: 'The summit', plan: summit, trial: 'three', altar: [12, 13],
      bosses: [{ kind: 'hadrec', at: [12, 9] }, { kind: 'sunniva', at: [9, 16] }, { kind: 'orm', at: [15, 16] }],
    },
    trialden: {
      name: 'The room of trolls', plan: den, trial: 'trolls',
      bosses: at({ trollking: [8, 3], drillsergeant: [12, 4], glamuzu: [4, 4], bridgetroll: [3, 8], trog: [13, 8], trogsr: [12, 10] }),
    },
    trialcrypt: {
      name: 'The room of the dead', plan: crypt, trial: 'grave', tint: 'rgba(46, 22, 84, .2)',
      bosses: at({ overlord: [10, 3], asmodeus: [6, 3], pazuzu: [14, 3], cursedking: [3, 5], ismerai: [17, 5], larry: [3, 9], harvey: [17, 9], vlad: [6, 7], swordmaster: [14, 7], apparition: [4, 12], odrun: [16, 12] }),
    },
    trialroost: {
      name: 'The room of dragons', plan: roost, trial: 'wings',
      bosses: at({ lucy: [12, 3], riftdragon: [8, 3], riftdrake: [16, 3], mama: [4, 4], rover: [20, 4], sparky: [3, 8], wendy: [21, 8], kosh: [7, 7], lengdrake: [17, 7], dragon: [4, 12], icedragon: [20, 12] }),
    },
  },
  links: [
    { from: ['trialcamp', 8, 2], to: ['trialsummit', 12, 24] },
    { from: ['trialsummit', 12, 2], to: ['trialden', 8, 13], needs: 'hadrec' },
    { from: ['trialden', 8, 1], to: ['trialcrypt', 10, 15], needs: 'lasttrollking' },
    { from: ['trialcrypt', 10, 1], to: ['trialroost', 12, 17], needs: 'lastoverlord' },
    { from: ['trialroost', 12, 1], to: ['trialcamp', 8, 3], by: 'gate', only: 'down', needs: 'lastlucy' },
  ],
  quests: [
    { kind: 'hadrec', count: 3, prey: 'guardians of the summit', level: 41, title: 'The three who stayed', where: 'The summit, up the stair behind the fire', at: ['trialcamp', 8, 2], lair: ['trialsummit', 12, 11],
      ask: 'Hadrec, Sunniva and Orm. They were the first who ever got this far, and they said somebody ought to see who came next. So they stayed. They’re stone until you step up to the altar. Hadrec spins, and you don’t want to be beside it. Sunniva throws, so keep a pillar between you. Orm jumps. All three together, mind, and if you leave they start again.', done: 'They shook your hand? They never shake hands.' },
    { kind: 'lasttrollking', count: 6, prey: 'trolls', level: 42, title: 'Every troll you ever met', where: 'The room past the summit', at: ['trialsummit', 12, 2], lair: ['trialden', 8, 6],
      ask: 'Trog Jr. and Trog Sr., the one from the bridge, Glamuzu, the drill sergeant and their King. In one room. It’s not a big room. They’ve let the old man bring his barrel. The King hides behind the others, so he’s last.', done: 'I could smell it from here. I moved the fire.' },
    { kind: 'lastoverlord', count: 11, prey: 'of the dead and the damned', level: 43, title: 'Everyone you put in the ground', where: 'The room past the trolls', at: ['trialden', 8, 1], lair: ['trialcrypt', 10, 8],
      ask: 'You’ve killed a lot of people who were dead already. Vlad, the liches, Poraph, the Swordmaster, the lot of them, and two demons who came for the company. The Overlord has the chair, of course. He’ll be the last to get up from it.', done: 'And they’ll stay there this time? No. Well. Good enough.' },
    { kind: 'lastlucy', count: 11, prey: 'dragons and drakes', level: 44, title: 'All the dragons', where: 'The last room', at: ['trialcrypt', 10, 1], lair: ['trialroost', 12, 8],
      ask: 'Daisy’s in there. So is Mama. So is every other thing with wings you ever ran away from the first time, and Lucy on top of the heap. That’s the last door I know of. After that you bring the four gems to the smith, and it’s your name that goes on the thing.', done: 'Listen to that. Nothing. I’ve never heard nothing up there before.' },
  ],
};
