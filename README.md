# Legends of Kesmai v2

A single-player take on Legends of Kesmai with faster, continuous pacing.

## The game

A single-player game for the browser, in real time instead of rounds: the
original's six professions and two new ones, the summoner and the hunter, its townsfolk and monsters where it had them, four
dungeon levels, Trog Jr. and Sr., Ydnac and Daisy the dragon. Beyond Kesmai lie six more
lands: Leng, Oakvael, Axe Glacier, the UnderKingdom, Rift Glacier and the Ouradh Desert. The world waits while a panel is open, and the game saves by itself.

Convert the original data (below), then:

    python3 tools/build_area.py data game/area   # needs Pillow
    python3 -m http.server -d game               # then open localhost:8000

The keys are listed in the game's menu. The Pace slider there sets the speed of
the whole world. Its Normal is `NORMAL` in `game/main.js`, 80% of the seconds the
rules count in: 125% on the slider is one second for one second.

- `game/rules/` is the game itself. It never touches the page, so it also runs
  under Node. `places.js` holds the stairs, townsfolk, spawns, bosses and
  bounties; `monsters.js`, `items.js` and `classes.js` hold the numbers. Each of
  the other lands has a file in `lands/`.
- `game/render.js` draws the world, `game/ui/` is everything over it, and
  `game/main.js` connects input, the clock and saving.

### What is from the original, and what is not

The original files don't say where stairs lead or where creatures live. The
stairs were worked out from how the levels line up. The rest comes from what
players wrote down: the [Legends of Kesmai wiki](https://legendsofkesmai.wikidot.com/),
the [Lands of Kes](https://landsofkes.com/archive/) archive of player guides,
and, where those are silent, the [LoKFreedom](https://angelsofwrath.net/wiki/)
remake's wiki, which may differ from the original.

| From those sources | Estimated: no source has them |
| --- | --- |
| Which monsters live where, how many go together, which cast spells | How many packs there are, how common each kind is, how soon they return |
| Their order of danger, Trog Jr.'s experience and damage | Every level, all health, all other damage and experience |
| Most of what Trog Jr., Ydnac and Daisy carry | How often monsters and bosses drop each thing |
| Townsfolk, trainers and most of their places | The bowyer's and the apothecary's shops, what lessons cost |
| Health and mana per level, the experience each level takes | How fast mana returns |
| The spells, with their skill levels and mana | What spells do in figures, and their cooldowns |
| Prices of chain, plate, crossbow and recall ring; which armour beats which | All other prices, all weapon figures |
| Knighthood, the agate gem's 37 health, the black broadsword's ingredients | The forge's price, and where ore comes from |

Every wight calls down hail besides its curses, which is new. `HAIL` in
`game/rules/sim.js` holds the numbers.

Two things are new, not the original's: the stair between dungeon level 2 and
Trog Jr.'s cave (the rope from the Shrine of Bones is still there), and the
teleporter in the town square. The original's portals led to other lands. Here
they join up with the ones in the towns, and still lead to those lands too. Leng
and Oakvael have more rings further in, and Axe Glacier has one on the frozen river
and one in the Caverns of Doom, all new. Each is listed as a way to go once the hero has seen it. The tiles for
the stair and the teleporter are laid over the map by
`furnish` in `game/rules/world.js`.

The passage west of the lowest stair on dungeon level 4 is Darkness in the original's
map, which nobody could walk into here. It has a burnt floor now, and leads to the fire room.

The underworld is a place to visit, not a punishment. In the original, heroes
who died too often were sent there to win back their bodies by long quests.
Here, falling costs a tenth of the hero's gold and a little experience, and the
priest calls them back. The way down is the original's, the middle of the
graveyard. Its creatures, its places and the ice dragon in its far corner are
from the [Lands of Kes](https://landsofkes.com/archive/) archive's guides. Its map
(`game/rules/underworld.js`), levels, health and treasure are new.

### The other lands

The lands are shown as acts, numbered by difficulty (`ACTS` in `game/rules/places.js`).
The numbers are only a guide: any act can be visited at any time.

| Act | Land | Levels of what lives there | Bounties from | Ends with |
| --- | --- | --- | --- | --- |
| 1 | Kesmai | 3 to 15 | the sheriff | Daisy |
| 2 | Leng | 9 to 19 | the queen | Vlad |
| 3 | Oakvael | 14 to 22 | the sheriff in the trees | Wendy |
| 4 | Axe Glacier | 16 to 25 | Mother Phyliss | Mama, then Asmodeus |
| 5 | The UnderKingdom | 25 to 31 | the king's chamberlain | the Overlord |
| 6 | Rift Glacier | 29 to 35 | the warden | Lucy |
| 7 | The Ouradh Desert | 35 to 40 | the harbour mistress | the Hollow Sun |

The original files hold no map of these lands, so every map is new. Those of acts 2 to 6 are drawn with
the original's tiles after what the wiki and the guides say about each place.
From those sources: the places and how they join up, the townsfolk and where
they live, which creatures are where, the bosses, what weapon each boss takes,
most of what they carry, the trades (Puck, Brych, Gorfwylltra, Silvermoon,
Vulcan; what Puck’s gauntlets do is new, and so is the better pair Puck makes of them in Rift Glacier for the rift drake's moonsilver, and the Last Stand of the hummingbird amulet), the ice that burns bare feet, and the holes in the woods of Oakvael.
New: the bounties, all levels and numbers, the two sets of gear named
Yasnaki and dragonsteel, the teleporters in the towns, and the cursed king in
the castle of Axe Glacier (only that Poraph once took the castle is the
original's), and the floor below the Caverns of Doom with Asmodeus on it (the
original only says that he built the castle and was banished). Made simpler: the
right weapon is never the only way (others do about a third of the damage), prisoners walk
home by themselves, the Reptile Pit is open to everyone, and no forge or gate
asks for a ring, an axe or the right hour. Left out: Oakvael's black fog.

A level is painted by the calls in its land's file (`lands/draw.js` has the
brushes), the same way each time. `lands/index.js` lays the levels out below the
underworld. New lands go at the end of its list, and a plan keeps its size, or
old saves lose their place.

The levels are played smaller than they are drawn: `lands/cuts.js` lists the rows
and columns that are taken out of each plan, about a quarter of them, and a third
in the UnderKingdom. Everything in a land's file, and in the cuts, counts in the
plan as it is drawn. `node tools/cut_lands.mjs` works the cuts out anew; it keeps
whatever was joined joined, and leaves out nobody and nothing with a place of its
own. A level keeps the room on the big map that it had (`slot` if it was drawn
anew), so the others stay put. When cuts change, raise `LAYOUT` in `save.js` and
move the saves along, as `relocate` does for those from before there were any.
A level drawn anew goes into `REDRAWN` there, with the place where a hero who was in
it wakes. Act 6 above the town, and the tombs, the temple, the queen's halls, the pit and the camp of Act 7, were drawn anew: a hero should not walk more than a
dozen steps there without meeting somebody.
`CROWDING` in `lands/index.js` says how much closer together the creatures are.

Stairs, ropes and pits are taken with a button that shows while the hero stands
on one, or the E key. Walking over them does nothing.

Open air drops whoever steps into it one level down, for 50 damage and a
3-second stun. It has a red edge, and routes lead around it. In Kesmai only two
of its squares can be reached: in Trog Jr.'s cave, over the rope, and at the
ledge of the locker room, over the town. Oakvael's holes drop up to five levels,
at 50 damage each. Thieves land softly by themselves (the original's
had a spell for it), and so does anyone in feather fall boots, which the tanner sells.

A hero wears two bracers, leggings and four rings. The original had rings and
bracelets that gave strength or dexterity, and guarded against death magic; how
many could be worn is a choice made here. The golden jewelers, one in the square
of each town, are new. They sell a ring unseen, for 5,000 gold in Kesmai, 10,000 in
Leng, 15,000 in Oakvael and 20,000 in Axe Glacier, 25,000 in the UnderKingdom 30,000 in Rift Glacier and
35,000 in the Ouradh Desert. `ODDS` and `POINTS` in
`game/rules/items.js` say how likely each grade is and what it gives. Such a ring
also gives some of each stat it isn't named for, rolled one by one: at most 2 in
Kesmai, and up to 6 from Rift Glacier on (`MOST`). Better grades can't roll the lowest. The price
of a +6 strength ring is the original's, and the others follow from it. The odds,
the strengths and the prices from Oakvael on are estimates.

Bracers can shorten stuns and raise a stat besides, which is new: the bull's
strength, the cat's dexterity, the bear's constitution, the owl's intelligence and
wisdom. From level 8 on, half of the bracers that are found are of this kind, and
every armourer keeps two. They give 10 to 22%, the Autocrat's own 25%, and all of
it adds up with death rings to 50% at most (`CAP` in `hero.js`, for every resistance). A healer's blessing adds 25% for five minutes (`BLESSINGS` there). The numbers are `STEADY` in `items.js`.

The UnderKingdom and Rift Glacier are for heroes who have finished the others, and
take them from level 25 to 35. From the sources: the kobold city and
its king, the jungles, the princess and Googog's key, the Troll King, Carfel,
Shelob, the Swordmaster, the mined corridor and the Overlord; the well and the
haunted house, the Titan, the ice dragon, the drake, the apparition, Lucy behind
one of three doors, Ulfang's spear and Difrod's lesson. New: the maps, every
number, the bounties, the warden, the two gear sets (kobold steel and
Riftbound), each found and sold only in its own land, the Riftborn gear that the lords
of Rift Glacier leave, each piece named after its lord, the haunted house as a maze (`node tools/draw_house.mjs` draws it)
with the hallway below it, Pazuzu as a foe, and the ring behind the Overlord's throne that
leads to the rift. Changed: glowing weapons hurt the Overlord, where it used to
take magic, and anyone can reach Carfel. Each header in `lands/` says more.
From level 10 on, levels take more experience than plain doubling gives: 1.3 times as much at 10, growing by 19% a level to 5.3 times at 18, and 5.3 times from there on (`STEEP` in `hero.js`). Whoever has beaten an act can go on to the next at any level, except to the Final Test (`earned` in `hard.js`).
Above level 25 experience comes half as fast (`pay` in `monsters.js`), and armour
follows another curve (`armourShare` in `combat.js`), or good gear would have
stopped nearly everything.

The Ouradh Desert is new from top to bottom: names, story, maps, creatures, gear
and pictures. It takes heroes from level 35 to the cap of 40. A queen who would
not die sold the desert's noon to something at the bottom of a well; the way goes
from the camp of Tamarisk up the river, over the dunes, through the tombs
and the Temple of Noon, and down into the pit of darkness. Its lords are Old
Patience, Thessk, Master Odrun, the Doorkeeper, Queen Ismerai and the Hollow Sun.
Two moves are found only here: `sundial`, hands of light that go round a boss,
and `eclipse`, which burns everything in sight but a few pools of light.
Quicksand takes more than half off a walk (`MIRE` in `sim.js`), though not from
whoever falls like a feather. Only Tamarisk sells sunsteel. The ring behind Lucy
leads there, and so does the teleporter in every town.

It has pictures of its own beside the original's, drawn by code in `tools/art/`. `node tools/build_art.mjs` (needs
Playwright) paints them onto `game/art/sheet.png` and lists them in
`game/art/sheet.js`; `furnish` in `world.js` adds them to the original's.

Act 8, the Final Test, opens at level 38 once the Hollow Sun is dead: a camp and four rooms
(`rules/lands/trial.js`), in each of which a whole company of lords fights as one
(`rules/trials.js`): three guardians round an altar, all the trolls, all the dead and demons,
all the dragons. After each room the hero is healed, every ability is ready, and there is a gem.
Four gems make a weapon with the hero's name (`forgeNamed` in `town.js`). `rules/deeds.js` counts
what the page at the end tells. `node test/rooms.mjs [classes] [rooms] [rounds]` has bots fight them. On Hard the stairs are shut again until
each room is beaten there, every lord has twice the health and damage and no more (what eight levels
would add is taken off), and each room gives a Hard gem. Four of those make the One Ring, once.

The sheet holds pictures whose sources aren't in `tools/art/`, so don't build it anew:
`ADD=1 node tools/build_art.mjs` lays what is in `tools/art/trial.mjs` below what is there.

Some fights have a twist of their own, all new. A giant charges up to three
squares and stuns whoever it runs into for half a second, every five seconds.
The poison of snakes, ghouls and spectres, and any monster's ice storm or icy
breath, takes 70% off the hero's walking speed, though not off swimming. Spiders
throw nets that hold for a second. Strength or dexterity may shake a net off, and
whatever cures poison ends all of these but the stun. The numbers are `RAM` and
`SLOW` in `sim.js` and `NET` in `combat.js`.

Small fry go in bands of up to three that share a cell: they roam, wake, fight and
come back together, and a blow that takes in a cell strikes them all. Ghouls,
spectres and the other big ones go alone; trolls and wyverns keep near each other
without sharing a cell. `roams` in `monsters.js` says who does what. Archers, new
in every land, shoot from up to seven squares and run to another spot in sight
every few seconds. They are slower than the hero. The numbers are `HOP` in
`sim.js`, and their bows are drawn in `render.js`, as no picture has one.

From Act 4 on each boss also has a rule of its own that decides how the fight is
played (`game/rules/ways.js`): jars to break, a mirror not to strike, orders to
obey, a bolt to lead into a spire. Trog Sr. in Act 1 has one too: a barrel to
keep him from. `test/ways.test.mjs` holds each of them, and
that no such move is shared.

Every boss fights in its own way (`game/rules/bosses.js`): charges along a
marked line, jumps, rings that run outward, breath that sweeps across, pulls,
webs, bolts to walk between. Whatever strikes the ground marks it first, and can
be walked away from. As a boss's health falls the fight changes, and most say so.
The moves come in the same order each time. The ice dragon of the underworld jumps
up to four times in a row, with a half second's stun under each, and wears a storm of
hail (`slam` and `squall`). Daisy does the same in fire.
Bosses follow and jump up to 25 squares from their lairs, but for those that need something
there and those of the Final Test (`tether` in `monsters.js`). Vlad calls three
young vampires at every quarter of his health lost, and their hits heal him (`feeds`). Kosh jumps
too, and at every 7% lost two skeleton archers get up and a shield of 80 closes round him (`ward`). The Leng
drake stands in a hurricane that never ends (`gale` in `ways.js`) and jumps after whoever keeps
away (`leaps`). Shidosha's room is full of spinning blades that nothing breaks (`saws` in `ways.js`), he never leaves it, and nothing from outside it hurts him (`den`),
and he teleports about it, kicks his way in and cuts to all sides (`shadowkick`). The snakes and the spider (the
sand serpent, Cecil, Shelob, Thessk) carry a poison that takes a tenth of all health a second for six and slows (`toxin` in
`monsters.js`), and each hides in its own way while it works. Mugwort ends it, and `poison` on gear resists it.
The spiders and scorpions of Oakvael have a lesser one (`lesser` in `monsters.js`): 5% a second for six seconds and half
speed, begun again with every hit and never more than one at a time. Everyone in Oakvael but its bosses hits 15% harder (`OAKVAEL`).
Everyone in Axe Glacier, bosses and those they call included, has 15% more health and hits 15% harder (`AXE`). The last areas (the mountain top, the
lairs of the trio and the woods below) have creatures of level 22 and 23 of their own, and Yoric calls two of them into his fight. All of it is new. So is the extra
health of twelve bosses who used to fall before they could do anything.
`node test/duel.mjs knight smokey,mama 10` fights them ten times each and says
how it went.

The Autocrat of Leng is new as a foe. He sits in the dungeons under the mountain
wilderness, is a step harder than Vlad, and is the queen's eleventh bounty. Vlad
stays the lord whose fall opens Hard mode (`lord` in `lands/leng.js`). Twice in the fight he calls four
skeleton monks, who jump at the hero one after another.

What a boss leaves bears its name, and is as good as the boss was hard. That is new
too. The one to four things each is known for are its `loot` in `monsters.js`. Half of
its finds are from there, and the rest are made in `trophies.js`: the best make
for its level in its land, with health, the finder's main stat and a gift of the
boss's own, all from one curve over levels 7 to 40. From level 13 on, its weapons,
gloves, amulets and rings also do something: throw fire, ice or lightning, crush,
take back health, or strike faster, and its body armour and shields hurt whoever hits
the hero (`bear` in `combat.js`). Only the Overlord differs, who leaves his own set.
Each dragon's scales are better than the last one's, which `test/trophies.test.mjs` checks.
Weapons for two hands do more a second than any for one from the same act, and the + on a
slow weapon counts for more in each blow (`plusDamage` in `items.js`). `game/regear.js`
turns boss gear in older saves into what it is now, with its tempering on top.
`TROPHIES=1 node test/duel.mjs knight lucy 10` has a hero who wears such things.

Bracers and leggings with a power of their own are Reed's wish. In each of acts 4 to 7,
four bosses have one in their `loot`, two bracers and two pairs of leggings an act, and
each power comes from how its boss fights: Shelob's webbing sticks whoever hits the
hero, a copy of the hero strikes along with Carfel's bracer, blows go through the
Apparition's, and the Doorkeeper's hinge slams shut on a hard blow. They sit in
`combat.js` (`bear`, `answer`, `thunder`, `outlast`, `hurtHero`), their limits in `hero.js`,
and `test/trophies.test.mjs` checks each, and that every act's are better than the last one's.

Reed loved the fireballs of the Hollow Sun's ring, so other things that bosses of acts 4
to 7 are known for do something of the kind now and then, with a hit. `procs.js` has them all:
eight balls of lightning from the rift drake's torc, a storm cloud from Lucy's ring, a bell
that tolls three times, a scrap of the sun, a mirage that foes go for. Hummingbird, the sword the
Troll King hid, stuns everyone around the hero as the knight's Stunning roar does. A new one needs an
entry there, a name and a place in `EFFECTS` in `items.js`, and its limits in `hero.js` and `hard.js`.

The Noon Lantern, which Sefa makes in the desert, fills with light as the hero lands hits and
opens with every twentieth (`lampLight` in `procs.js`): it hurts and stuns every foe within 4
squares and heals the hero a little.

Asmodeus charges like a giant, and whoever he hits up close, runs into or stamps
on is pushed two or three squares, into lava if there is any that way. Nobody
walks into lava, but whoever is pushed there burns until they step out. His
fireballs fly straight in every direction, can be walked between, and stop at a
pillar. The numbers are `LAVA` in `sim.js`, and `SHOVE` and
`FIREBALL` in `combat.js`.

A boss leaves one find each time, new here, where the original's left several
things. Six times in ten it is from the boss's own list in `monsters.js`, or else
anything of its level. It is always something the hero's profession can use, and never
the same type twice running. Gold, and what a trade still needs, come on top.
The Overlord is the exception: his find is always from his own set of arms, one
for every profession, until the hero has all of it.
Tempering potions are new too: bosses have one seven times in ten, and about one in
three hundred other creatures does, unless it is more than eight levels below the
hero or the hero has five unused. One potion makes a
weapon or a piece of armour +1 better, or raises one power of a ring or an amulet.
A thing takes five. The numbers are in `game/rules/loot.js`.

A thief goes unseen with Hide in shadows until they strike, as in the original,
where it had no time limit. New here: it works anywhere, not only beside a wall, and
hides them from those next to them too. Foes search where they last saw the thief, and
after six seconds go home and heal. Meanwhile the thief's wounds close and running is
free. The next blow is a sure critical, and only then does the cooldown begin: a dagger does
four times its damage, a mace three times and stuns, anything else three times. Also new:
a thief can hold a dagger in either hand. With one, or with a mace in the main hand, they
parry a third of the blows struck up close (nearly half with two daggers) and answer each
with a blow that can't miss. A returning hammer or axe blocks as many, and arrows and bolts
too, but doesn't answer. Any other weapon blocks a quarter, and a bow none. Thieves land
criticals more often than others (15%), and one from a bow or a crossbow reloads it at
once. Venom is the original's, but there it came at magic 11. Here it coats the weapon for
six hits: arrows slow and poison for four seconds, and up close the poison builds up to
three times over. Riposte
parries everything aimed at them for three seconds. A decoy (new, in place of Find secret
doors) stands for five seconds where the thief was, and draws whoever hunts them until the
thief strikes them; bosses fall for it for two. Thieves notice secret doors by themselves,
within three squares and in sight. They start with two daggers, and a crossbow in the
second weapon set. A trap and a fan of knives, both new, stand in for Night vision and
Feather fall, whose effects a thief now always has. The trap goes off when a foe comes
next to it, and hurts and holds everything within two squares. The knives strike every
foe within three, with the poison of a coated weapon. Marked ground hurts all the
same, and Lucy smells whoever hides. The numbers are `SHADOWS` and `SENSES` in `sim.js`, `AMBUSH`, `CRITICAL`,
`DECOY`, `TRAP` and `VENOM` in `combat.js`, `guardOf` in `hero.js`, and the
thief's entry in `classes.js`.

Fighters and knights have a Brace slam (new): for two seconds they absorb half of all
damage and can't be stunned or pushed. Then everyone next to them, bosses too, is pushed
back a square and takes half of what was absorbed (`slam` in `combat.js`). Heal gives back
75% of their health every 60 seconds, and becomes the knight's vow, on the same button,
when Hermann knights them. War cry gives them and their allies 1 strength,
1 dexterity, 1% attack speed and 1% run speed for every 5 levels, for a minute. The shout
that stops foes is Stunning roar.

A martial artist mends (new): half their health, one ailment ended, and a shield
worth a tenth of their health, every 40 seconds. Roundhouse strikes everyone next to
them and stuns for 0.2 seconds. Chain kick, their first move, is one hard kick that staggers, and a
lighter one more at bare hands 10, 20, 30 and 38; a critical or a kill makes it ready again.
Bare hands block a fifth of the blows struck up close, up to three tenths with skill, and one
block in five strikes back without fail (`guardOf` in `hero.js`). Building bash is a Brace slam that reaches everyone within two squares and pushes them two. Jumpkick is a switch:
while it is on, each press on a foe with at least one square between is worth one leap
(`leap` on the order in `sim.js`). It reaches 3 squares, 4 at bare hands 10 and 5 at 20,
takes 5 seconds, and is ready again at once after a kill. A hero keeps the switch as `leapOff`.
Storm fist carries five squares in a straight line, strikes everyone on it, and leaves fire and
hail raining there for three seconds (`rain` in `combat.js`), which slows.

A land whose last lord has fallen can be put on Hard, and back, from Bounties or
any ring, though not from the wild of that same land. All of it is new
(`game/rules/hard.js`). Its creatures rise to the hero's level and past it: the last lord is
eight levels above the hero, and the others keep half their distance to it. They
keep up as the hero grows. Each has twice the health and does twice the damage it does off
Hard, on top of what the levels bring. The lords pause less, change sooner and
know one move more (`LEARNED` in `bosses.js`). Each leaves a tempering potion
every time, and its find is dire: as good as gear of the lord's new level would
be, and fit for ten potions instead of five. A lord killed on Hard stays dead
there for its usual time, but not off it, and the other way round.
`HARD=1 LEVEL=35 node test/duel.mjs knight dragon,lucy 10` fights them so, and
`DIRE=1` puts the hero in dire gear.

A recall ring takes 5 seconds to work, at the normal pace. The hero stands still for
it, and any attack or damage breaks it off, poison and misses included. The ring is
used up only when it works (`cast` in `sim.js`).

Healing is simpler too: no potions to buy or pick up, but two that fill again
by themselves. A knight is a fighter whose Heal has become a vow, instead of
the original's five spells. The returning hammer and the returning axe can be
held in the offhand by anyone but a wizard, and are thrown at whoever the main
weapon can't reach. Ironbar sells the axe. New: both bounce to two more foes for half a
blow and a third of one, then strike the first again on the way back, which is best in a
crowd. Daisy's hammer burns as well. Ydnac's hits one foe only, but has a 15% chance to
stun (`heroThrow` in `combat.js`). Vulcan's obsidian axe, for the King Wolf's egg, bounces to three. Each hit by
its owner, with either hand, leaves a shard of glass in the foe, and the fourth sets them off and hurts everyone beside them (`lodge` in `procs.js`).

The wizard's Refresh is new. It restores health and mana over a few seconds and
took the place of the original's Light, so wizards always see as far underground
as Light let them. Fireball opens at magic 3 instead of 6, and Refresh at 6. Magic
missile sends one more missile for every 5 magic. Nova, around the wizard, took
the place of Concussion. Ice storm is hail that keeps falling and slows whoever is
in it.

The hunter is new too, and Reed's: a bow or crossbow and two animals, a tank and an archer,
which change at levels 10, 20, 30 and 40. `hunter.js` holds the shots and the calling, the
animals are among the creatures of `allies.js` and fight for a share of what the hunter's bow
does in a second. One that falls is called back by standing still for 6 seconds without being
hit (`CALLING`), which shares the recall ring's `cast` in `sim.js`. Their numbers, and the levels at which abilities open, are ESTIMATES.
Every town has someone who trains hunters, and so does the thieves' house on
the griffins' cliffs. The camp of the last act has no trainers of any kind.
The animals go by the hunter: 70% of their health for the one in front and 40% for the
other, all of their armour and resistance, and a share of what their bow does, about a
quarter of all the damage for the two together. Whatever heals the hunter heals them by
the same share (`mendHero` in `combat.js`). Marked ground does them half its harm.
`node test/pets.mjs packs 13,30 12`, or `bosses dragon,lucy`, says how often they fall,
what hurt them and how much of the damage is theirs.

The summoner is new altogether, and so are the four spirits: their names, what
is told of them, their spells and their pictures (`tools/draw_summons.py` paints
them, `game/art.js` adds them to the original sheet at load). The summoner and the
hunter themselves are in `tools/draw_heroes.py`, made to the build of the
original heroes, and the hunter's animals in `tools/draw_pets.py`. A call costs 8% of
the health the summoner has at that moment, and no mana. A spirit wanders near
the summoner and fights whoever comes, until it is killed, and nearly anything
kills it: ice or lightning breaks a Cairn (tank), fire a Bramble (range), arrows
a Wisp (magic), and blows or curses a Bell (buff). Marked ground hurts them too.
When one goes, 30% of its price comes back as a shield, which pays for nothing.
They take up no room: everyone walks straight through them. Four can be out at
once, five from magic 15 and six from magic 30, several of a kind if wanted.
Unite uses up one of each kind that is there for a spell: there are eleven, one
for every combination of two, three or four. "To me!" brings all of them to the
summoner's side, where they hurt or stun the closest foes. Pressing a foe sends
the spirits, and the summoner stays six squares back. A boss turns on the
summoner for a while every few seconds. Old Wenna, at the edge of the wood in
town, teaches summoners, and in the other lands the wizards' teachers do. The
numbers are in `game/rules/allies.js` and the summoner's entry in `classes.js`.

There are two weapon sets, each a weapon and an offhand, swapped with one button
or the X key. The set that is put away takes no room in the bag, gives nothing,
and can't be sold by mistake. A shield stays on the arm when the other set has
nothing of its own for a free offhand, so one shield does for both.

Whoever gives out a land's bounties gives all of them at once, and all count from
then on. They can be done in any order, so what is said about one can't lean on
another being over. Each says whom to kill and how many (`quarry` in `monsters.js`,
from the monster's name, or `prey` on the bounty where that needs help). The hero can make one the primary, which the map and the
corner of the screen lead to. Finishing a land's list pays once more: 5,000 gold
in Act 1, up to 60,000 in Act 7 (`prize` in `game/rules/places.js`), and a potion
that adds 4 health for good.

The estimates are marked ESTIMATE in `game/rules/`. The sheriff's bounties, the
moves that cost stamina other than kicks, the knight's vow, and most of
level 4's ordinary monsters are new.

Saves from before the game followed the original still load: `game/save.js`
converts them.

There can be any number of heroes, each with a save of their own. The first
screen lists them, and Change hero in the menu goes back to it. `game/heroes.js`
keeps the saves in the browser and, on claude.ai, with the person's account, and
of two copies of one hero takes the later.

`node --test` checks the rules. Tests that need the real map are skipped until
`game/area` is built. `node test/bot.mjs wizard 1` plays the whole game by
itself, to check that it can be finished after a change in balance, and
`node test/bot.mjs wizard 1 only,leng,oakvael,axe` plays the other lands.
For the last two, `MADE=24 node test/bot.mjs fighter 1 only,underkingdom,rift` starts
with a hero of that level.

Icons are from [game-icons.net](https://game-icons.net) by Lorc, Delapouite and
others, under CC BY 3.0. `tools/build_icons.mjs` packs them.

## Converting the original data

The original maps and art are not in this repository. With `map.dbm`,
`terrain.dbt`, `critters.dbc`, `tiles.png` and `critters.png` in one folder:

    python3 tools/convert_kesmai.py SOURCE_DIR data
    cp SOURCE_DIR/tiles.png SOURCE_DIR/critters.png data/
    python3 tools/render_map.py data data/map.png   # optional check, needs Pillow

`data/` is ignored by git.

## Data format

- `map.json`: `rows[y][x]` is a list of tile ids, already in back-to-front draw
  order. `origin` is where the top-left cell sat in the original file.
- `terrain.json`: tiles by `id`. Draw the `sprite` rectangle of `tiles.png` at
  the cell's top-left corner minus `offsetX`, `offsetY`. Cells are 55 px.
- `critters.json`: critters by `id`, with 60 px sprites in `critters.png`.
  Several names repeat or are cut short in the original, so refer to ids.

`passable`, `underpile`, `action` and `restriction` are copied unchanged. The
editor never explained the last two; these `action` meanings are inferred from
the names of the tiles that use them:

| action | tiles |
| --- | --- |
| 1 | pits, climb down |
| 2 | climb up |
| 3 | open doors |
| 4 | door knobs |
| 5 | stairs up |
| 6 | stairs down |
| 13 | walls |
| 31 | lockers |
| 33 | price lists |
| 37 | compass roses |

The original files do not say where stairs, pits and ropes lead, or where
critters appear.
