// Praetoseba, the underworld. The original files have no map of it, so this one
// is new. It is laid out after what players wrote down: the temple of Osiris in
// the west, a river running east to a waterfall, the city of the ghods, the
// pyramid, the swamp, the tiger woods, and the ice dragon in the far corner.
// It lies below the rest of the map, so nothing that was there has moved.

export const TOP = 86; // its first row on the big map

const MARBLE = 'Fine marble plates. The snow white marble shows a';
export const LEGEND = {
  '#': ['Solid Rock Cube'],
  '.': ['Short Grass'], ',': ['Sand'], '=': ['Worn cobbled stone road.'], 'i': ['Ice'], 'u': ['Tidal mud flats'],
  '~': ['Water'], 'w': ['Water', 'Reef'], 'V': ['V Bridge'], 'H': ['H Bridge'],
  'T': ['Forest Floor', 'Large Burnt Tree'], 'L': ['Forest Floor', 'Large Tree'], 't': ['Tidal mud flats', 'Small Tree'],
  'm': [MARBLE], 'P': [MARBLE, 'Pillar'], 'a': [MARBLE, 'A granite altar.'], 'o': [MARBLE, 'Fountain Pool', 'Fountain Center Piece (vertical)'],
  'd': ['Dirty marble floor'], 'Q': ['Dirty marble floor', 'Pillar'], 'F': ['Dirty marble floor', 'Fire'], 'k': ['Dirty marble floor', 'Altar of made of skulls'],
  'c': [MARBLE, 'Narrow crypt, sordid remains of ancient corpse tu'],
  'g': ['Short Grass', 'An overgrown grave.', 'Tombstone 2'],
  'b': ['Ice', 'Floor littered with crushed and splintered bones.'],
  'S': ['Tidal mud flats', 'H Dungeon Wall (Secret Door)'],
};

export const ROWS = [
  '############################################################',
  '############################################################',
  '############################################################',
  '###..#.........#uuuuu#......T......................#########',
  '###............#uuuuu#PmmmP..PmmmP..,,,,#########,,#FdkdF###',
  '###..PmmPaPmmP.#uuuuu#mmmmm.Tmmmmm..,,,,##cmmmc##,,#ddddd###',
  '###..mommmmmom.###S###mmmmm..mmmmm..,,,,##mmamm##,,#dQdQd###',
  '##...mmmmmmmmm..T..T...T..........T.,,,,##mmmmm##,,#ddddd###',
  '###..Pmmmmmmmm==========================##cmmmc##,,dddddd###',
  '##...mmmmmmmmm...=.............T....,,,,##mmmmm##,,ddQdQd###',
  '###..mmmmmmmmm...=..T.PmmmP.TPmmmP..,,,,####m####,,#ddddd###',
  '###..PmmPmPmmP...=..T.mmmmm..mmmmm..,,,,####m####,,#FdddF###',
  '##...............=..T.mmmmmT.mmmmm..,,,,,,,,,,,,,,,#########',
  '###..~.~~...~.~~~V....~~...~..~.~.~~..~~~V.~~.~~.~~~~#######',
  '##~~~~~~~~~~~~~~~V~~~~~~~~~~~~~~~~~~~~~~~V~~~~~~~~~~~~######',
  '##~~~~~~~~~~~~~~~V~~~~~~~~~~~~~~~~~~~~~~~V~~~~~~~~~~~~######',
  '##~~~~~~~~~~~~~~~V~~~~~~~~~~~~~~~~~~~~~~~V~~~~~~~~~~~~######',
  '###....~.~..~~~..V.~..~~~~.~.~.~~.~~~~..~V..~..~~~....######',
  '##...TTT...T.....=T.uuuuwuuuwuuuuwuw~~~.....LL......LL..L.##',
  '##.......T.......=uuuuuuuuuuuuuuuuuu~~~.....L.L.LL.....L..##',
  '###.g.g.............uwuuuuuuuuuuuuuw~~~.....LLL......L...L##',
  '###....Tg.T.........uuuuuuuuuwuuuuuuHHH......L.LL.LL.LL.L.##',
  '###..g...T....T..T..wttuuuuuuwuwuuuw~~~.......##############',
  '##.....g.g..T......Ttuwuuuuuuuuuwutu~~~L.L.L..##iiiiiiii####',
  '###.g........T.T....uwuuuwuuuuuwuuuu~~~LLL....#iiiii#iiii###',
  '###T..T............Tuwuuuuuwuuutuuuu~~~.L.L...iiiiiiibiii###',
  '##...T.T............uuutwuuuutuuwwwu~~~.L.....iiii#iiiibi###',
  '###...............TTuwuutwuwwuwuuuuu~~~L......#iiiiiiiiii###',
  '##...T.TT.........TTuuutwuuuutuwuutw~~~..L.L.L#iiiibiiiii###',
  '##..#.###..#######T....#..##......#.~~~.LLLL..###iiiiii#####',
  '####################################~~~#####################',
  '############################################################',
];
