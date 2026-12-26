"""Draws the pictures of the summoner and the creatures. They are the game's own.

    python3 tools/draw_summons.py game/art/summons.png     # needs Pillow

Each is painted large and brought down to 60 by 60 pixels, with a dark edge and
a dotted shadow, so that it sits well beside the others. The order in the sheet
is that of SHEET in game/art.js.
"""

import math
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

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


def hound():
    b = Brush()
    coal, mid, ash = "#1d1a20", "#38323b", "#5f5661"
    ember, hot = "#ff7a1c", "#ffd05a"
    # The far legs, then the tail, which is a flame.
    b.limb([(20, 36), (17, 44), (20, 52)], "#141217", "#241f27", 4.5)
    b.limb([(38, 35), (43, 43), (41, 51)], "#141217", "#241f27", 4.5)
    b.poly([(15, 31), (8, 27), (4, 17), (9, 21), (9, 12), (14, 20), (17, 16), (19, 29)], "#d8430f")
    b.poly([(15, 30), (10, 25), (8, 20), (12, 23), (13, 17), (16, 24), (18, 29)], ember)
    b.poly([(16, 29), (13, 25), (13, 22), (17, 27)], hot)
    b.ball(20, 33, 9, 7.5, [coal, mid, ash])
    b.ball(30, 32, 11, 6.5, [coal, mid, "#4a434d"])
    b.ball(38, 30, 8, 8.5, [coal, mid, ash])
    b.limb([(16, 37), (14, 45), (11, 53)], coal, ash, 5.5)
    b.line([(11, 53), (15, 54)], coal, 4)
    b.limb([(41, 35), (44, 44), (47, 53)], coal, ash, 5.5)
    b.line([(47, 53), (51, 54)], coal, 4)
    # A burning mane.
    b.poly([(27, 27), (26, 17), (31, 21), (32, 12), (37, 18), (41, 10), (43, 19), (47, 22), (40, 33)], "#d8430f")
    b.poly([(30, 27), (30, 20), (34, 23), (35, 16), (39, 21), (41, 15), (43, 22), (40, 30)], ember)
    b.poly([(34, 27), (35, 21), (38, 24), (40, 20), (41, 27)], hot)
    b.ball(46, 25, 7, 6, [coal, mid, ash])
    b.poly([(48, 21), (57, 26), (57, 30), (47, 31)], mid)
    b.poly([(49, 21), (57, 26), (52, 26)], ash)
    b.poly([(49, 30), (56, 30), (54, 34), (48, 33)], coal)
    b.poly([(50, 30), (55, 30), (54, 32), (50, 32)], "#ffe9b0")
    b.poly([(42, 21), (42, 12), (47, 19)], coal)
    b.poly([(44, 19), (44, 15), (46, 19)], "#7a2a10")
    b.blob(49.5, 24.5, 1.7, 1.3, hot)
    for pts in ([(18, 31), (22, 34), (21, 38)], [(26, 31), (30, 35), (34, 32)], [(37, 34), (40, 38)]):
        b.line(pts, "#c23a0c", 2)
        b.line(pts, hot, 0.9)
    return finish(b, size=0.9)


def stoneback():
    b = Brush()
    skin, skin2, skin3 = "#4a4030", "#75674c", "#a08f6a"
    for x, y in ((17, 45), (40, 44)):
        b.limb([(x, y - 5), (x - 1, y + 7)], "#352d21", "#574b37", 8)
    b.ball(28, 39, 23, 10, [skin, skin2])
    # The back is a slope of old rock with moss in the seams.
    b.poly([(5, 38), (8, 25), (17, 16), (30, 12), (42, 17), (49, 28), (50, 39), (28, 44)], "#3c4043")
    b.poly([(9, 36), (11, 26), (19, 19), (20, 34)], "#5d6468")
    b.poly([(21, 34), (20, 18), (30, 14), (34, 32)], "#7b8488")
    b.poly([(35, 32), (32, 14), (41, 19), (47, 30)], "#99a3a6")
    b.poly([(12, 38), (20, 36), (34, 34), (47, 32), (48, 38), (28, 42)], "#565d61")
    b.line([(9, 37), (20, 35), (34, 33), (48, 31)], "#4f7a33", 2.4)
    b.line([(20, 19), (21, 34)], "#41672a", 2)
    b.line([(31, 14), (34, 32)], "#5f8f3c", 2)
    b.blob(24, 17, 6, 2.6, "#5f8f3c", -0.25)
    b.blob(25, 16.3, 4, 1.4, "#86b352", -0.25)
    # Standing stones.
    for x, y, h, lean in ((14, 21, 9, -2), (25, 15, 12, -1), (36, 15, 10, 2)):
        b.poly([(x - 3.2, y + 2), (x - 2.4 + lean, y - h), (x + 1.8 + lean, y - h + 1.5), (x + 3.4, y + 2)], "#4b5256")
        b.poly([(x, y + 2), (x + 0.2 + lean, y - h + 1), (x + 1.8 + lean, y - h + 1.5), (x + 3.4, y + 2)], "#aeb8ba")
    for x, y in ((11, 45), (33, 47)):
        b.limb([(x, y - 4), (x - 1, y + 7)], skin, skin3, 9)
        b.line([(x - 4, y + 9), (x + 3, y + 9)], "#c9bb95", 1.6)
    b.ball(50, 38, 8, 7, [skin, skin2, skin3])
    b.poly([(51, 33), (59, 38), (58, 43), (50, 44)], skin2)
    b.poly([(54, 40), (59, 39), (57, 44)], "#d9cda8")
    b.blob(52.5, 36, 1.8, 1.7, "#16120c")
    b.blob(53, 35.6, 0.8, 0.8, "#ffd66b")
    b.line([(48, 32.5), (54, 33.5)], "#565d61", 2.4)
    return finish(b, shadow=(-5, 3))


def moth():
    b = Brush()
    for side in (-1, 1):
        w = lambda pts: [(30 + side * x, y) for x, y in pts]
        b.poly(w([(2, 30), (12, 34), (18, 44), (12, 52), (5, 46)]), "#8a6a34")
        b.poly(w([(3, 32), (11, 36), (15, 44), (11, 49), (6, 44)]), "#cda75a")
        b.poly(w([(2, 27), (9, 14), (21, 7), (28, 11), (27, 24), (18, 33), (4, 33)]), "#9b7a3e")
        b.poly(w([(4, 27), (11, 16), (21, 10), (25, 13), (24, 23), (17, 30), (5, 31)]), "#e3c987")
        b.poly(w([(8, 24), (13, 17), (20, 13), (22, 16), (20, 23), (12, 27)]), "#f6e9c2")
        b.blob(30 + side * 17, 20, 4.4, 4.4, "#5b3a1c")
        b.blob(30 + side * 17, 20, 3, 3, "#ffb52e")
        b.blob(30 + side * 17.5, 19.4, 1.3, 1.3, "#fff6cf")
        b.blob(30 + side * 11, 43, 2.4, 2.4, "#5b3a1c")
        b.line(w([(1, 18), (4, 11), (9, 8)]), "#5b3a1c", 1.5)
        b.line(w([(4, 11), (7, 12)]), "#5b3a1c", 1.2)
    b.blob(30, 41, 6.5, 9.5, "#c06a10")
    b.blob(30, 41, 5, 8, "#ffae2b")
    b.blob(30, 41, 3.2, 6, "#fff0a8")
    for y in (36, 41, 46):
        b.line([(25, y), (35, y)], "#8a4a0c", 1.1)
    b.ball(30, 27, 6, 7, ["#6d5230", "#b39563", "#efe0b8"])
    b.ball(30, 19.5, 4, 3.6, ["#6d5230", "#a98a58"])
    b.blob(28, 18.6, 1.3, 1.5, "#120d08")
    b.blob(32, 18.6, 1.3, 1.5, "#120d08")
    return finish(b, turn=22, size=0.8, shadow=(-9, 8))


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


GREEN = ("#143a35", "#23665a", "#3f9a83")
PLUM = ("#3a1d33", "#6d3a58", "#a86585")
BROWN = ("#3b2a1c", "#6a4c30", "#987148")
PALE = ("#a06a48", "#e0a882", "#f6cda6")
TAN = ("#6d4128", "#a96f48", "#cf9668")

SHEET = [
    lambda: finish(person(GREEN, "#d9a441", TAN, ("#2b1d14", "#4c3524", "#7a5a3c"), False, "beard", "antler"), turn=33, size=0.84),
    lambda: finish(person(GREEN, "#d9a441", PALE, ("#5a1f10", "#a8431d", "#e07b3a"), True, "", "antler"), turn=33, size=0.84),
    lambda: finish(person(BROWN, "#b9563a", PALE, ("#7d8286", "#b9bfc2", "#eef1f2"), True, "", "stick"), turn=33, size=0.84),
    hound, stoneback, moth, hill,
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
