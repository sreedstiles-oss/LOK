#!/usr/bin/env python3
"""Convert the original Kesmai map, terrain and critter files to JSON.

    python3 tools/convert_kesmai.py SOURCE_DIR OUTPUT_DIR

SOURCE_DIR holds map.dbm, terrain.dbt and critters.dbc. The files are raw
little-endian C structs, laid out as in guilayout.cpp (the LoKEdit map editor).
"""

import json
import struct
import sys
from pathlib import Path

TILE_SIZE = 55
CRITTER_SIZE = 60
MAP_STRIDE = 255  # the file is always a 255x255 grid; the world fills part of it

TERRAIN = struct.Struct("<IBB2x4I2i50s4B2x")
CRITTER = struct.Struct("<I15sx4I2i")
CELL = struct.Struct("<II")

# Terrain type_code -> draw order within a cell, lowest first (from LoKEdit).
DRAW_ORDER = {0: 0, 8: 1, 7: 2, 4: 3, 1: 4, 2: 5, 6: 6, 5: 7}
DEFAULT_DRAW_ORDER = 8


def text(raw):
    return raw.split(b"\0")[0].decode("latin-1").strip()


def records(path, layout):
    data = path.read_bytes()
    if len(data) % layout.size:
        raise ValueError(f"{path}: {len(data)} bytes is not a multiple of {layout.size}")
    return layout.iter_unpack(data)


def sprite(left, top, right, bottom, offset_x, offset_y):
    """Draw the source rect at (cell_x - offsetX, cell_y - offsetY)."""
    return {
        "x": left,
        "y": top,
        "w": right - left,
        "h": bottom - top,
        "offsetX": offset_x,
        "offsetY": offset_y,
    }


def read_terrain(path):
    tiles = []
    for tile_id, piece, kind, *rect, name, action, restriction, passable, underpile in records(path, TERRAIN):
        tiles.append({
            "id": tile_id,
            "name": text(name),
            "pieceId": piece,
            "typeCode": kind,
            "drawOrder": DRAW_ORDER.get(kind, DEFAULT_DRAW_ORDER),
            "sprite": sprite(*rect),
            "action": action,
            "restriction": restriction,
            "passable": bool(passable),
            "underpile": bool(underpile),
        })
    return tiles


def read_critters(path):
    return [
        {"id": critter_id, "name": text(name), "sprite": sprite(*rect)}
        for critter_id, name, *rect in records(path, CRITTER)
    ]


def read_map(path, tiles):
    """Return the used part of the grid, each cell a back-to-front list of tile ids."""
    by_code = {(t["pieceId"], t["typeCode"]): t for t in tiles}
    grid = []
    for graphic, graphic2 in records(path, CELL):
        # Each 32-bit value packs two (piece, type) pairs; graphic2 comes first.
        codes = struct.unpack("8B", struct.pack(">II", graphic2, graphic))
        cell = []
        for code in zip(codes[::2], codes[1::2]):
            if code == (0, 0):
                continue
            if code not in by_code:
                raise ValueError(f"cell {len(grid)}: no terrain for piece/type {code}")
            cell.append(by_code[code])
        cell.sort(key=lambda t: t["drawOrder"])
        grid.append([t["id"] for t in cell])
    if len(grid) != MAP_STRIDE ** 2:
        raise ValueError(f"{path}: expected {MAP_STRIDE}x{MAP_STRIDE} cells, found {len(grid)}")

    used = [divmod(i, MAP_STRIDE) for i, cell in enumerate(grid) if cell]
    if not used:
        raise ValueError(f"{path}: the map is empty")
    top, bottom = min(y for y, _ in used), max(y for y, _ in used)
    left, right = min(x for _, x in used), max(x for _, x in used)
    return {
        "tileSize": TILE_SIZE,
        "width": right - left + 1,
        "height": bottom - top + 1,
        "origin": {"x": left, "y": top},
        "rows": [grid[y * MAP_STRIDE + left:y * MAP_STRIDE + right + 1] for y in range(top, bottom + 1)],
    }


def write_table(path, header, key, items):
    """Write JSON with one item per line, so the files diff and read well."""
    lines = [f"  {json.dumps(k)}: {json.dumps(v)}," for k, v in header.items()]
    body = ",\n".join("    " + json.dumps(i, separators=(",", ":"), ensure_ascii=False) for i in items)
    path.write_text("\n".join(["{", *lines, f'  "{key}": [', body, "  ]", "}"]) + "\n", encoding="utf-8")


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source, output = Path(sys.argv[1]), Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)

    tiles = read_terrain(source / "terrain.dbt")
    critters = read_critters(source / "critters.dbc")
    world = read_map(source / "map.dbm", tiles)

    write_table(output / "terrain.json", {"image": "tiles.png", "tileSize": TILE_SIZE}, "tiles", tiles)
    write_table(output / "critters.json", {"image": "critters.png", "spriteSize": CRITTER_SIZE}, "critters", critters)
    rows = world.pop("rows")
    write_table(output / "map.json", world, "rows", rows)
    print(f"{len(tiles)} tiles, {len(critters)} critters, {world['width']}x{world['height']} map")


if __name__ == "__main__":
    main()
