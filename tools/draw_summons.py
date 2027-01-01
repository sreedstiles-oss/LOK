"""Draws the pictures of the spirits, and lays the heroes of draw_heroes.py and
the hunter's animals of draw_pets.py beside them. They are the game's own.

    python3 tools/draw_summons.py game/art/summons.png     # needs Pillow and numpy

Each is painted large and brought down to 60 by 60 pixels, with a dark edge and
a dotted shadow, so that it sits well beside the others. The order in the sheet
is that of SHEET in game/art.js.
"""

import math
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

import draw_heroes
import draw_pets

SIZE, S = 60, 8


class Brush:
    def __init__(self):
        self.im = Image.new("RGBA", (SIZE * S, SIZE * S))
        self.d = ImageDraw.Draw(self.im)

    def blob(self, x, y, rx, ry, colour, turn=0):
        pts = []
        for i in range(48):
            a = i / 48 * math.tau
            px, py = math.cos(a) * rx, math.sin(a) * ry
            pts.append((x + px * math.cos(turn) - py * math.sin(turn), y + px * math.sin(turn) + py * math.cos(turn)))
        self.poly(pts, colour)

    # Light from the upper right: a dark shape, with lighter ones shifted inside it.
    def ball(self, x, y, rx, ry, shades, turn=0):
        n = len(shades)
        for i, c in enumerate(shades):
            k = 1 - i / n * 0.75
            self.blob(x + rx * 0.3 * i / n, y - ry * 0.4 * i / n, rx * k, ry * k, c, turn)

    def poly(self, pts, colour):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=colour)

    def line(self, pts, colour, width):
        self.d.line([(x * S, y * S) for x, y in pts], fill=colour, width=round(width * S), joint="curve")
        for x, y in pts:
            r = width / 2
            self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=colour)

    # A limb from thick to thin, lit along one side.
    def limb(self, pts, dark, light, width):
        self.line(pts, dark, width)
        self.line([(x + width * 0.14, y - width * 0.12) for x, y in pts], light, width * 0.45)


def finish(brush, turn=0, size=1, shadow=(-7, 3), grain=10, seed=1):
    im = brush.im
    if size != 1:
        # Smaller, with the feet where they were.
        w = round(im.width * size)
        whole = Image.new("RGBA", im.size)
        whole.paste(im.resize((w, w), Image.Resampling.BOX), ((im.width - w) // 2, round((im.height - w) * 0.75)))
        im = whole
    if turn:
        im = im.rotate(turn, Image.Resampling.BICUBIC, center=(30 * S, 32 * S))
    small = im.resize((SIZE, SIZE), Image.Resampling.BOX)
    mask = small.getchannel("A").point(lambda a: 255 if a > 110 else 0)
    # The colours of half covered pixels, without the emptiness around them.
    rgb = Image.new("RGB", small.size)
    rng, src, dst = random.Random(seed), small.load(), rgb.load()
    for y in range(SIZE):
        for x in range(SIZE):
            r, g, b, a = src[x, y]
            n = rng.randint(-grain, grain)
            dst[x, y] = tuple(max(0, min(255, c + n)) for c in (r, g, b))
    edge = ImageChops.subtract(mask.filter(ImageFilter.MaxFilter(3)), mask)
    out = Image.new("RGBA", small.size)
    if shadow:
        dots = Image.new("L", small.size)
        cast = ImageChops.offset(mask, *shadow).load()
        d = dots.load()
        for y in range(3, SIZE):
            for x in range(SIZE - 8):
                if cast[x, y] and (x + y) % 2:
                    d[x, y] = 255
        out.paste((0, 0, 0, 255), (0, 0), dots)
    out.paste((14, 12, 14, 255), (0, 0), edge)
    out.paste(rgb, (0, 0), mask)
    return out


def cairn():
    b = Brush()
    # Five stones, one on another, with moss in the gaps and a face on the largest.
    for x, y, rx, ry, turn, shades in (
        (22, 53, 9, 5, 0.1, ("#3c4043", "#666e72", "#929b9e")), (39, 53, 8, 5, -0.1, ("#34383b", "#5a6165", "#858e92")),
        (30, 42, 14, 9, 0.05, ("#3c4043", "#707a7e", "#a3adb0")), (32, 28.5, 10, 6.5, -0.12, ("#41463f", "#7a8276", "#a9b19f")),
        (29, 18.5, 6.5, 5, 0.15, ("#3c4043", "#707a7e", "#b2bbbd")), (31, 11, 3.6, 3, 0, ("#4b5256", "#8b9599"))):
        b.ball(x, y, rx, ry, shades, turn)
    for x, y, rx in ((24, 35, 5), (35, 23.5, 4), (30, 48.5, 6)):
        b.blob(x, y, rx, 1.6, "#4f7a33", -0.15)
        b.blob(x + 0.6, y - 0.6, rx * 0.6, 0.8, "#86b352", -0.15)
    for x in (25, 35):
        b.blob(x, 41, 2.8, 2.4, "#16181a")
        b.blob(x + 0.3, 41, 1.5, 1.5, "#8dffe0")
    b.line([(27, 46.5), (33, 46.2)], "#23272a", 1.3)
    return finish(b, size=0.8)


def bramble():
    b = Brush()
    rng = random.Random(4)
    for i in range(26):
        a = i / 26 * math.tau + rng.uniform(-0.08, 0.08)
        far = rng.uniform(20, 25)
        x, y = 30 + math.cos(a) * far, 34 + math.sin(a) * far * 0.9
        b.poly([(30 + math.cos(a - 0.14) * 14, 34 + math.sin(a - 0.14) * 13), (x, y), (30 + math.cos(a + 0.14) * 14, 34 + math.sin(a + 0.14) * 13)], "#c9b27a" if i % 2 else "#94793f")
    b.ball(30, 34, 17, 15.5, ["#1f3a17", "#35602a", "#4f8a38"])
    for i in range(9):
        a = i * 0.7
        pts = [(30 + math.cos(a + t * 0.5) * (15 - t * 2.2), 34 + math.sin(a + t * 0.5) * (14 - t * 2.1)) for t in range(6)]
        b.line(pts, "#234519" if i % 2 else "#7ab04b", 1.5)
    for x, y in ((18, 26), (41, 24), (43, 41), (22, 45)):
        for k in range(5):
            a = k / 5 * math.tau
            b.blob(x + math.cos(a) * 1.8, y + math.sin(a) * 1.8, 1.4, 1.4, "#f2b6d0")
        b.blob(x, y, 1.1, 1.1, "#ffe27a")
    for x in (25, 36):
        b.blob(x, 33, 4, 4.4, "#0f1a0b")
        b.blob(x + 0.4, 33, 2.3, 2.6, "#ffe14d")
        b.blob(x + 0.8, 33.4, 1, 1.4, "#0f1a0b")
    b.line([(27, 40), (30.5, 41.5), (34, 40)], "#0f1a0b", 1.4)
    return finish(b, size=0.72)


def wisp():
    b = Brush()
    b.poly([(30, 3), (37, 14), (45, 20), (48, 34), (43, 47), (35, 53), (30, 58), (27, 53), (17, 47), (12, 35), (17, 22), (24, 16)], "#2b5fc4")
    b.poly([(31, 9), (36, 18), (42, 24), (44, 35), (39, 45), (31, 50), (21, 45), (16, 35), (20, 25), (27, 19)], "#5fa8ff")
    b.poly([(31, 17), (35, 24), (39, 30), (39, 38), (34, 44), (27, 44), (21, 38), (22, 30), (28, 24)], "#b9e4ff")
    b.blob(30, 36, 7, 7.5, "#f4fcff")
    for x in (26.5, 34):
        b.blob(x, 34.5, 1.7, 2.6, "#1c3470")
    b.blob(30.3, 40.5, 1.8, 1.3, "#1c3470")
    for x, y, r in ((9, 20, 2.2), (50, 14, 2.6), (52, 44, 1.8), (10, 49, 1.6)):
        b.blob(x, y, r, r, "#5fa8ff")
        b.blob(x, y, r * 0.5, r * 0.5, "#f4fcff")
    return finish(b, size=0.7, shadow=(-8, 9))


def bell():
    b = Brush()
    # A bell without a tower, hung from a curl of mist.
    b.limb([(30, 12), (27, 6), (32, 2), (38, 4)], "#5b4a86", "#c9b6ff", 3)
    b.poly([(24, 13), (36, 13), (42, 22), (44, 36), (50, 44), (10, 44), (16, 36), (18, 22)], "#6b4410")
    b.poly([(26, 14), (36, 14), (41, 22), (43, 36), (48, 42), (22, 42), (23, 24)], "#b57f22")
    b.poly([(31, 15), (36, 15), (40, 23), (41.5, 36), (45, 41), (35, 41), (35, 24)], "#f0c85a")
    b.line([(17, 35), (43, 35)], "#6b4410", 1.6)
    b.line([(20, 21), (40, 21)], "#6b4410", 1.4)
    b.blob(30, 45, 20, 3.4, "#4a2e0a")
    b.blob(30, 44.4, 18, 2, "#d9a83c")
    b.limb([(30, 45), (31, 51)], "#4a2e0a", "#b57f22", 2)
    b.ball(31, 53, 4, 3.8, ["#6b4410", "#f0c85a"])
    for x in (25, 35):
        b.blob(x, 28, 2.6, 2.8, "#2a1a06")
        b.blob(x + 0.3, 28, 1.4, 1.6, "#d9c6ff")
    for side in (-1, 1):
        for r in (4, 9):
            b.line([(30 + side * (21 + r + math.cos(t) * 2), 26 + t * 6) for t in (-1, -0.5, 0, 0.5, 1)], "#a98bff", 1.6)
    return finish(b, size=0.72, shadow=(-8, 9))


def hill():
    b = Brush()
    for x, w in ((14, 11), (46, 11)):
        b.limb([(x, 40), (x, 51)], "#3d4144", "#7d868a", w)
        for n in (-3.5, 0, 3.5):
            b.blob(x + n, 55, 2.2, 1.8, "#99a3a6")
    # A slope of turf over rock.
    b.poly([(4, 45), (6, 30), (14, 18), (27, 12), (40, 15), (51, 27), (56, 45), (44, 50), (16, 50)], "#5a4a32")
    b.poly([(4, 38), (7, 28), (14, 18), (27, 12), (40, 15), (51, 27), (55, 38), (48, 35), (42, 39), (34, 34), (26, 38), (18, 34), (11, 39)], "#3f6a2b")
    b.poly([(12, 28), (17, 19), (28, 13), (40, 16), (49, 27), (44, 30), (36, 26), (27, 30), (20, 26)], "#5f9440")
    b.poly([(24, 17), (30, 14.5), (40, 17.5), (45, 24), (36, 21)], "#8cbf5a")
    # Two hollows to look out of, and a mouth like a badger's sett.
    for x in (21, 39):
        b.blob(x, 37, 5, 4.4, "#2a2118")
        b.blob(x + 0.5, 37.4, 2.2, 2.2, "#ffd25a")
        b.blob(x + 0.8, 36.8, 0.9, 0.9, "#fffbe0")
    b.poly([(22, 45), (27, 43), (34, 43), (39, 45), (35, 49), (26, 49)], "#1f1811")
    for x in (26, 30.5, 35):
        b.poly([(x - 1.6, 43), (x + 1.6, 43), (x, 46)], "#c9d0d2")
    # Its one tree, bent by the wind.
    b.limb([(30, 15), (31, 9), (35, 5)], "#3b2816", "#7a5632", 2.6)
    b.ball(36, 5.5, 8.5, 4.6, ["#27481c", "#457a2f", "#7ab04b"])
    for x, y in ((14, 25), (45, 27), (33, 24)):
        b.blob(x, y, 1.1, 1.1, "#fff3c0")
    b.poly([(6, 44), (13, 41), (15, 47), (9, 49)], "#7d868a")
    b.poly([(46, 44), (52, 41), (54, 46), (49, 49)], "#99a3a6")
    return finish(b, shadow=(-4, 2))


def person(cloak, trim, skin, hair, long_hair, hood, prop):
    b = Brush()
    dark, mid, light = cloak
    b.limb([(26, 50), (26, 57)], "#2c2016", "#5a4430", 5)
    b.limb([(34, 50), (35, 57)], "#2c2016", "#5a4430", 5)
    if prop == "antler":
        b.limb([(47, 14), (45, 57)], "#4a321c", "#8f6a3e", 2.6)
        for pts in ([(47, 14), (42, 8), (43, 2)], [(47, 14), (52, 8), (51, 1)], [(43.5, 9), (39, 8)], [(50.8, 9), (55, 7)]):
            b.limb(pts, "#6d6148", "#e6dcc0", 2)
        b.blob(47, 9, 3.4, 3.8, "#1f8f74")
        b.blob(47, 8.6, 2.1, 2.5, "#9dffe0")
    elif prop == "stick":
        b.limb([(46, 24), (46, 57)], "#4a321c", "#8f6a3e", 2.4)
        b.limb([(46, 24), (42, 21), (40, 24)], "#4a321c", "#8f6a3e", 2.4)
    if long_hair:
        b.poly([(22, 12), (38, 12), (40, 30), (20, 30)], hair[0])
    b.poly([(22, 20), (38, 20), (42, 34), (45, 53), (36, 55), (24, 55), (15, 53), (18, 34)], dark)
    b.poly([(25, 21), (38, 21), (41, 34), (43, 52), (34, 53), (27, 40)], mid)
    b.poly([(34, 22), (38, 22), (40, 35), (41.5, 50), (37, 51)], light)
    for pts in ([(24, 27), (21, 53)], [(30, 34), (29, 54)], [(36, 32), (38, 53)]):
        b.line(pts, dark, 1.3)
    b.line([(16, 52), (24, 54), (36, 54), (44, 52)], trim, 2)
    b.line([(29, 22), (28, 34)], trim, 1.8)
    # Arms, the right one out to the staff.
    b.limb([(37, 24), (43, 30), (45, 33)], dark, light, 5.5)
    b.blob(45.8, 33, 2.4, 2.4, skin[1])
    b.limb([(23, 24), (19, 32), (24, 37)], dark, mid, 5.5)
    b.blob(25, 37.4, 2.3, 2.3, skin[1])
    b.line([(22, 35), (37, 34)], "#6b4a22", 2.2)
    b.blob(30, 35, 1.8, 1.8, "#e0b04a")
    if hood:
        b.ball(30, 14, 9.5, 10, [dark, mid, light])
        b.ball(30.5, 15, 6, 7, [skin[0], skin[1], skin[2]])
        b.poly([(24, 12), (27, 7.5), (34, 7.5), (37, 12), (34, 10), (27, 10)], hair[1])
    else:
        b.ball(30, 13, 8, 9, [hair[0], hair[1]])
        b.ball(30.5, 15, 6, 7, [skin[0], skin[1], skin[2]])
        b.poly([(23.5, 14), (25, 6), (31, 4.5), (37, 7), (37.5, 14), (34, 9.5), (28, 9.5)], hair[1])
        b.line([(28, 6.5), (34, 7)], hair[2], 1.4)
    b.blob(28, 14.6, 1, 1.1, "#15100c")
    b.blob(33, 14.6, 1, 1.1, "#15100c")
    b.line([(29, 18.6), (32, 18.6)], skin[0], 1)
    if hood == "beard":
        b.poly([(24.5, 16), (27, 18), (34, 18), (36.5, 16), (35, 25), (30.5, 29), (26, 25)], hair[1])
        b.line([(29, 20), (30, 26)], hair[2], 1.4)
    if long_hair:
        b.limb([(37, 14), (39, 22), (37, 31)], hair[0], hair[2], 3.4)
    return b


BROWN = ("#3b2a1c", "#6a4c30", "#987148")
PALE = ("#a06a48", "#e0a882", "#f6cda6")

SHEET = [
    lambda: draw_heroes.summoner(False), lambda: draw_heroes.summoner(True),
    lambda: finish(person(BROWN, "#b9563a", PALE, ("#7d8286", "#b9bfc2", "#eef1f2"), True, "", "stick"), turn=33, size=0.84),
    cairn, bramble, wisp, bell, hill,
    lambda: draw_heroes.hunter(True), lambda: draw_heroes.hunter(False),
    *draw_pets.PETS,
    # Those who train hunters: in the woods, in the snow, and in the desert.
    lambda: draw_heroes.hunter(False, draw_heroes.RUSSET, draw_heroes.GREY),
    lambda: draw_heroes.hunter(True, draw_heroes.FROST, draw_heroes.GREY),
    lambda: draw_heroes.hunter(False, draw_heroes.DUST, draw_heroes.DARK),
]


def main(target):
    sheet = Image.new("RGBA", (SIZE * len(SHEET), SIZE))
    for i, draw in enumerate(SHEET):
        sheet.paste(draw(), (i * SIZE, 0))
    sheet.save(target, optimize=True)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
