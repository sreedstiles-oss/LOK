# Legends of Kesmai v2

A single-player take on Legends of Kesmai with faster, continuous pacing.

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
