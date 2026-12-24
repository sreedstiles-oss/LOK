#!/usr/bin/env python3
"""Draw a converted map as one PNG, to check it by eye. Needs Pillow.

    python3 tools/render_map.py DATA_DIR OUTPUT.png

DATA_DIR holds map.json and terrain.json from convert_kesmai.py, plus tiles.png.
"""

import json
import sys
from pathlib import Path

from PIL import Image


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    data, output = Path(sys.argv[1]), sys.argv[2]
    world = json.loads((data / "map.json").read_text(encoding="utf-8"))
    terrain = json.loads((data / "terrain.json").read_text(encoding="utf-8"))
    sheet = Image.open(data / terrain["image"]).convert("RGBA")

    sprites = {}
    for tile in terrain["tiles"]:
        s = tile["sprite"]
        if s["w"] > 0 and s["h"] > 0:
            art = sheet.crop((s["x"], s["y"], s["x"] + s["w"], s["y"] + s["h"]))
            sprites[tile["id"]] = art, s["offsetX"], s["offsetY"]

    size = world["tileSize"]
    # Walls lean up and left out of their cell, so leave a one-cell margin.
    image = Image.new("RGB", ((world["width"] + 2) * size, (world["height"] + 2) * size))
    for y, row in enumerate(world["rows"], 1):
        for x, cell in enumerate(row, 1):
            for tile_id in cell:
                if tile_id in sprites:
                    art, dx, dy = sprites[tile_id]
                    image.paste(art, (x * size - dx, y * size - dy), art)
    image.save(output)


if __name__ == "__main__":
    main()
