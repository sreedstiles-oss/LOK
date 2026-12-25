"""Pack the converted map and art into the files the game loads.

    python3 tools/build_area.py data game/area

Reads map.json, terrain.json, critters.json, tiles.png and critters.png from
the first folder. Writes area.json and atlas.png, with all the tiles and
critters: the lands that the game adds use many that the map doesn't. Needs Pillow.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ATLAS_WIDTH = 1024


def pack(images):
    """Place images on shelves. Returns the atlas and each image's (x, y)."""
    places, x, y, shelf = {}, 0, 0, 0
    for key, image in sorted(images.items(), key=lambda kv: -kv[1].height):
        if x + image.width > ATLAS_WIDTH:
            x, y, shelf = 0, y + shelf, 0
        places[key] = (x, y)
        x += image.width
        shelf = max(shelf, image.height)
    atlas = Image.new("RGBA", (ATLAS_WIDTH, y + shelf))
    for key, image in images.items():
        atlas.paste(image, places[key])
    return atlas, places


def crop(sheet, s):
    return sheet.crop((s["x"], s["y"], s["x"] + s["w"], s["y"] + s["h"]))


def main(source, target):
    source, target = Path(source), Path(target)
    world = json.loads((source / "map.json").read_text())
    terrain = json.loads((source / "terrain.json").read_text())["tiles"]
    critters = json.loads((source / "critters.json").read_text())["critters"]

    by_id = {t["id"]: t for t in terrain}
    # Some names have a space too many.
    by_name = {" ".join(t["name"].split()): t["id"] for t in terrain}
    rows = world["rows"]

    # Doors need their open picture too. A secret door, once found, is drawn as
    # an ordinary open door of the same style.
    used = set(by_id)
    opens, found = {}, {}
    for i in used:
        name = " ".join(by_id[i]["name"].split())
        hidden = re.fullmatch(r"(.*?) Wall \((horz|vert) SD\)", name)
        if name.endswith("Door (Closed)"):
            opens[i] = by_name[name.replace("(Closed)", "(Open)")]
        elif name.endswith("Wall (Secret Door)"):
            found[i] = by_name[name.replace("Wall (Secret Door)", "Door (Open)")]
        elif hidden:
            style, way = hidden.groups()
            style = "Skull Wall" if style == "Skull" else style
            found[i] = by_name[f"{'H' if way == 'horz' else 'V'} Secret {style} Door (Open)"]

    tile_sheet = Image.open(source / "tiles.png").convert("RGBA")
    critter_sheet = Image.open(source / "critters.png").convert("RGBA")
    images = {("t", i): crop(tile_sheet, by_id[i]["sprite"]) for i in used}
    images |= {("c", c["id"]): crop(critter_sheet, c["sprite"]) for c in critters}
    atlas, places = pack(images)

    def sprite(kind, record):
        s = record["sprite"]
        x, y = places[kind, record["id"]]
        return [x, y, s["w"], s["h"], s["offsetX"], s["offsetY"]]

    tiles = {}
    for i in sorted(used):
        t = by_id[i]
        out = {"name": t["name"], "sprite": sprite("t", t), "order": t["drawOrder"]}
        if not t["passable"]:
            out["solid"] = True
        if i in opens:
            out["opensTo"] = opens[i]
        if i in found:
            out["foundAs"] = found[i]
        if "Door Knob" in t["name"]:
            out["knob"] = True
        # One colour for the small map.
        dot = images["t", i].convert("RGBA").resize((1, 1), Image.Resampling.BOX)
        out["dot"] = "#%02x%02x%02x" % dot.getpixel((0, 0))[:3]
        tiles[i] = out

    # Most cells repeat the same few stacks, so rows index into a list of them.
    stacks = []
    index = {}
    cells = []
    for row in rows:
        line = []
        for stack in row:
            key = tuple(stack)
            if key not in index:
                index[key] = len(stacks)
                stacks.append(stack)
            line.append(index[key])
        cells.append(line)

    area = {
        "tileSize": world["tileSize"],
        "width": world["width"],
        "height": len(rows),
        "sprites": {c["id"]: sprite("c", c) for c in critters},
        "tiles": tiles,
        "stacks": stacks,
        "cells": cells,
    }
    target.mkdir(parents=True, exist_ok=True)
    (target / "area.json").write_text(json.dumps(area, separators=(",", ":")))
    atlas.save(target / "atlas.png")
    print(f"{area['width']}x{area['height']} cells, {len(tiles)} tiles, "
          f"{len(critters)} critters, atlas {atlas.width}x{atlas.height}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
