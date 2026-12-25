# Legends of Kesmai v2

A single-player take on Legends of Kesmai with faster, continuous pacing.

## The game

A single-player game for the browser, in real time instead of rounds: six
professions, bounties from the sheriff, shops, loot, four dungeon levels and a
dragon. The world waits while a panel is open, and the game saves by itself.

Convert the original data (below), then:

    python3 tools/build_area.py data game/area   # needs Pillow
    python3 -m http.server -d game               # then open localhost:8000

The keys are listed in the game's menu. The Pace slider there sets the speed of
the whole world.

- `game/rules/` is the game itself. It never touches the page, so it also runs
  under Node. `places.js` holds the stairs, townsfolk, spawns, bosses and
  bounties; `monsters.js`, `items.js` and `classes.js` hold the numbers.
- `game/render.js` draws the world, `game/ui/` is everything over it, and
  `game/main.js` connects input, the clock and saving.

The original files don't say where stairs lead or where creatures live. The
stairs were worked out from how the levels line up. Spawns, townsfolk, bounties
and balance are new.

`node --test` checks the rules. Tests that need the real map are skipped until
`game/area` is built. `node test/bot.mjs wizard 1` plays the whole game by
itself, to check that it can be finished after a change in balance.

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
