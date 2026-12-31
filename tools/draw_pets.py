"""Draws the ten animals that go with the hunter. They are the game's own.

The old creatures beside them were small models, lit from one side and brought
down to 60 pixels, so these are made in that way too. An animal is a set of
rods, thick or thin at either end, `x` forward, `y` up and `z` towards us, in
pixels. It is turned to lie across its square as the old ones do.
They are laid on the sheet by draw_summons.py.
"""

import math
import random

import numpy as np
from PIL import Image

SIZE, FINE = 60, 6
LIGHT = np.array([0.5, -0.55, 0.67])


def ramp(*colours):
    return [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in colours]


class Model:
    def __init__(self, at, turn, size=1):
        n = SIZE * FINE
        y, x = np.mgrid[0:n, 0:n]
        x, y = ((x + 0.5) / FINE - at[0]) / size, ((y + 0.5) / FINE - at[1]) / size
        a = math.radians(turn)
        self.x = x * math.cos(a) - y * math.sin(a)
        self.y = -x * math.sin(a) - y * math.cos(a)
        self.z = np.full((n, n), -99.0)
        self.part = np.zeros((n, n), int)
        self.shade = np.zeros((n, n))
        self.ramps = [None]
        self.turn, self.size = a, size

    # A run of points (x, y, z, radius), joined. `mark` picks another ramp by place, `dim` darkens.
    def rod(self, points, colours, mark=None, dim=0.0, flat=1.0):
        if len(points) == 1:
            points = points * 2
        z = np.full(self.z.shape, -99.0)
        for (x1, y1, z1, r1), (x2, y2, z2, r2) in zip(points, points[1:]):
            dx, dy = x2 - x1, y2 - y1
            t = np.clip(((self.x - x1) * dx + (self.y - y1) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            r = r1 + (r2 - r1) * t
            d2 = (self.x - x1 - t * dx) ** 2 + (self.y - y1 - t * dy) ** 2
            h = np.where(d2 < r * r, z1 + (z2 - z1) * t + flat * np.sqrt(np.maximum(r * r - d2, 0)), -99)
            z = np.maximum(z, h)
        # How it slopes, and so how the light falls on it.
        solid = z > -90
        gy, gx = np.gradient(np.where(solid, z, np.nan), 1 / FINE / self.size)
        nx, ny = np.nan_to_num(-gx), np.nan_to_num(-gy)
        k = (nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / np.sqrt(nx ** 2 + ny ** 2 + 1)
        on = solid & (z > self.z)
        self.ramps.append(colours)
        me = np.full(z.shape, len(self.ramps) - 1)
        if mark:
            where, other = mark
            self.ramps.append(other)
            me[where(self.x, self.y)] = len(self.ramps) - 1
        self.z[on], self.part[on], self.shade[on] = z[on], me[on], (k[on] - 0.62) * 1.25 + 0.55 - dim

    def finish(self, seed=1, grain=0.05, shadow=(-6, 3), glow=()):
        rng = random.Random(seed)
        out, body = np.zeros((SIZE, SIZE, 4), np.uint8), np.zeros((SIZE, SIZE), bool)
        tone, which = np.zeros((SIZE, SIZE)), np.zeros((SIZE, SIZE), int)
        for y in range(SIZE):
            for x in range(SIZE):
                box = (slice(y * FINE, y * FINE + FINE), slice(x * FINE, x * FINE + FINE))
                votes = np.bincount(self.part[box].ravel(), minlength=len(self.ramps))
                if votes[0] > FINE * FINE * 0.55:
                    continue
                votes[0] = 0
                p = int(votes.argmax())
                body[y, x], which[y, x] = True, p
                tone[y, x] = self.shade[box][self.part[box] == p].mean() + rng.uniform(-grain, grain) + ((x + y) % 2 - 0.5) * 0.05
        for y, x in zip(*np.nonzero(body)):
            colours = self.ramps[which[y, x]]
            n = len(colours)
            k = int(np.clip(tone[y, x] * n, 0, n - 1))
            if y + 1 < SIZE and not body[y + 1, x]:
                k = max(0, k - 2)
            elif x and not body[y, x - 1]:
                k = max(0, k - 1)
            out[y, x] = (*colours[k], 255)
        for y in range(SIZE):
            for x in range(SIZE):
                sx, sy = x - shadow[0], y - shadow[1]
                if not body[y, x] and (x + y) % 2 == 0 and 0 <= sx < SIZE and 0 <= sy < SIZE and body[sy, sx]:
                    out[y, x] = (0, 0, 0, 255)
        for x, y, colour in glow:
            out[y, x] = (*ramp(colour)[0], 255)
        return Image.fromarray(out)


BLACK = ramp("#000000", "#0c0808", "#181410", "#282018", "#383028", "#504840")
WHITE = ramp("#504840", "#807468", "#b0a490", "#d8ccb8", "#f0e8d8", "#ffffff")
CREAM = ramp("#3c2814", "#745434", "#ac8860", "#dcc09c", "#f4e4cc", "#ffffff")
GINGER = ramp("#1c0c04", "#40200c", "#704018", "#a06428", "#cc8c44", "#e8b470", "#fcdca4")
TABBY = ramp("#0c0400", "#241004", "#442008", "#643410", "#84481c", "#a0602c")
SAND = ramp("#180c04", "#3c2410", "#644020", "#8c6034", "#b08450", "#d0a874", "#ecd0a0")
ORANGE = ramp("#240800", "#5c1c00", "#983800", "#d05c00", "#f08018", "#ffa844", "#ffd48c")
BEAR = ramp("#080400", "#1c1008", "#342010", "#50341c", "#6c4a2c", "#8c6640", "#ac8860")
MUZZLE = ramp("#2c1808", "#583818", "#886034", "#b48c58", "#d8b484", "#f0d8b0")
STORM = ramp("#000418", "#081440", "#102870", "#2048a4", "#3c78d0", "#74b0f0", "#c4ecff")
SPARK = ramp("#60a0ff", "#a0d0ff", "#d8f0ff", "#ffffff")
FUR = ramp("#0c0400", "#241004", "#40200c", "#603818", "#805028", "#a47040", "#c49860")
FACE = ramp("#3c1c0c", "#74442c", "#a87050", "#d09c78", "#ecc4a0", "#fce4c8")
STONE = ramp("#202020", "#484848", "#747474", "#a0a0a0", "#d0d0d0", "#f8f8f8")
SCARLET = ramp("#280000", "#5c0000", "#980808", "#cc1814", "#f03828", "#ff7458")
BLUE = ramp("#000c30", "#042060", "#0c4098", "#1c68cc", "#48a0f0", "#98d4ff")
YELLOW = ramp("#4c2c00", "#8c5800", "#c88c00", "#f0bc18", "#ffe05c", "#fff4a8")
RAVEN = ramp("#000000", "#08080c", "#141420", "#242838", "#3c4458", "#646c84", "#98a4b8")
EAGLE = ramp("#080400", "#201004", "#3c200c", "#5c3818", "#7c5428", "#a07840", "#c8a468")
HORN = ramp("#000000", "#181414", "#302c2c", "#504c4c", "#807c7c")
BEAK = ramp("#5c3000", "#9c5c00", "#d89010", "#f8c038", "#ffe88c")
FIRE = ramp("#500800", "#901800", "#cc3400", "#f06000", "#ff9820", "#ffd050", "#fff8b8")
FLAME = ramp("#c02800", "#e85000", "#ff8810", "#ffc030", "#fff080", "#ffffff")


# On four legs, looking to the right before it is turned. Every length is for an
# animal some 40 long; `g` is how heavy it is built.
def beast(at, size, coat, belly, *, g=1.0, head=4.6, muzzle=2.4, snout=3.2, ears="cat", tail=(), leg=1.0, paw=None, mark=None, eye="#f0d040", neck=3.6, low=0.0, turn=42, hump=0.0, seed=1, glow=()):
    m = Model(at, turn, size)
    paw = paw or coat
    y0 = 0
    # Far legs, in the shade.
    m.rod([(10, y0 - 2, -4, 4 * g), (13, -9, -4, 2.3 * leg), (15.4, -15, -4, 1.7 * leg), (18, -16, -4, 1.7 * leg)], coat, dim=0.3)
    m.rod([(-9, y0 - 2, -4, 4.4 * g), (-3, -8, -4, 2.7 * leg), (-3.6, -12.4, -4, 1.8 * leg), (0.4, -16, -4, 1.6 * leg), (2.6, -16, -4, 1.6 * leg)], coat, dim=0.3)
    if tail:
        m.rod(tail, coat, mark)
    # The barrel, the shoulder and the haunch.
    m.rod([(-9.5, 0.4, 0, 6 * g), (0, -0.4 - low, 0, 6.1 * g), (9.5, 0.6 + hump, 0, 6.5 * g)], coat, mark)
    m.rod([(-5, -5.2 * g - low, 3.4, 1.7 * g), (5, -5.4 * g - low, 3.4, 1.8 * g)], belly, dim=0.1, flat=1.6)
    m.rod([(-10.4, -0.6, 2.2, 5.2 * g), (-9, -7, 3.6, 3.1 * leg)], coat, mark)
    m.rod([(-9, -7, 3.6, 3 * leg), (-14, -12.4, 3.6, 1.8 * leg), (-13, -17, 3.6, 1.6 * leg)], coat, mark)
    m.rod([(-13, -17.2, 3.8, 1.7 * leg), (-10, -17.6, 3.8, 1.7 * leg)], paw)
    m.rod([(9.4, 0, 2.4, 4.6 * g), (8.4, -7, 3.8, 2.7 * leg)], coat, mark)
    m.rod([(8.4, -7, 3.8, 2.6 * leg), (7.4, -12, 3.8, 2 * leg), (6.6, -17, 3.8, 1.7 * leg)], coat, mark)
    m.rod([(6.6, -17, 4, 1.9 * leg), (9.4, -17.4, 4, 1.9 * leg)], paw)
    # Neck and head.
    hx, hy = 17.4 + neck * 0.5, 4.6 + hump * 0.4
    m.rod([(9, 1.6 + hump, 0.4, 5.6 * g), (hx - 1, hy, 1.4, head * 0.86)], coat, mark)
    if ears == "cat":
        m.rod([(hx - 1.6, hy + head * 0.6, -0.6, 1.7), (hx - 2.2, hy + head * 1.34, -0.6, 0.5)], coat, dim=0.25)
    m.rod([(hx, hy, 2.4, head), (hx + head * 0.4, hy - 0.5, 2.4, head * 0.8)], coat, mark)
    m.rod([(hx + head * 0.5, hy - head * 0.34, 5.6, muzzle), (hx + head * 0.5 + snout, hy - head * 0.44, 5, muzzle * 0.8)], belly)
    m.rod([(hx + head * 0.5 + snout + muzzle * 0.5, hy - head * 0.26, 8, 1.05)], BLACK)
    m.rod([(hx + head * 0.9, hy - head * 0.66, 9, 0.4), (hx + head * 0.5 + snout, hy - head * 0.74, 9, 0.4)], BLACK)
    if ears == "cat":
        m.rod([(hx - 1.9, hy + head * 0.5, 5, 2), (hx - 2.8, hy + head * 1.4, 5, 0.6)], coat)
        m.rod([(hx - 1.8, hy + head * 0.7, 6.6, 0.7)], MUZZLE, dim=0.3)
    else:
        m.rod([(hx - 1.2, hy + head * 0.92, 0, 1.7)], coat, dim=0.2)
        m.rod([(hx - 3.2, hy + head * 0.66, 5, 2)], coat)
        m.rod([(hx - 3, hy + head * 0.62, 6.4, 0.9)], coat, dim=0.4)
    m.rod([(hx + head * 0.46, hy + head * 0.26, 7, 1.15)], BLACK)
    m.rod([(hx + head * 0.5, hy + head * 0.28, 9, 0.75)], [ramp(eye)[0]] * 3)
    return m.finish(seed, glow=glow)


def stripes(step, wide, bend=0.25, seed=0.0):
    return lambda x, y: (np.mod(x + bend * np.abs(y + 1) + 0.9 * np.sin(y * 0.9 + seed), step) < wide * (1 - 0.05 * np.abs(y))) & (y > -11)


def cat():
    return beast((33, 41), 0.62, GINGER, CREAM, g=0.84, head=5, muzzle=2, snout=1.6, paw=CREAM, leg=0.95, neck=1.5,
                 tail=[(-14, 2, -1, 1.7), (-20, 5, -1, 1.6), (-23, 11, -1, 1.5), (-20, 16, -1, 1.2)], mark=(stripes(5, 1.9), TABBY), eye="#70f040", seed=3)


def puma():
    return beast((27, 37), 0.9, SAND, CREAM, g=0.84, head=4.4, muzzle=2, snout=2.2, leg=1, low=0.3,
                 tail=[(-14, 2, -1, 1.9), (-20, -1, -1, 1.6), (-24, -6, -1, 1.5), (-29, -7, -1, 1.6)], eye="#f0e040", seed=5)


def tiger():
    return beast((27, 37), 1.0, ORANGE, CREAM, g=1.0, head=5.2, muzzle=2.6, snout=2.2, leg=1.2,
                 tail=[(-14, 2, -1, 2), (-19, 6, -1, 1.8), (-19, 13, -1, 1.7), (-14, 17, -1, 1.5)], mark=(stripes(4.6, 1.7), BLACK), eye="#60e030", seed=7)


def bear():
    return beast((27, 36), 1.02, BEAR, MUZZLE, g=1.36, head=5.6, muzzle=2.7, snout=3, leg=1.6, ears="round", neck=2, hump=1.6,
                 tail=[(-15, 2, 0, 2), (-17.5, 2.4, 0, 1.4)], eye="#e8a040", seed=9)


def storm():
    bolts = []
    for x, y, steps in ((16, 25, "ulululuuluru"), (28, 11, "ulululuu"), (9, 38, "luldlulul"), (52, 21, "rururuur"), (37, 53, "rdrdrrdr")):
        for d in steps:
            x, y = x + (d == "r") - (d == "l"), y + (d == "d") - (d == "u")
            bolts.append((x, y))
    veins = lambda x, y: (np.abs(y - 1.5 - 2.4 * np.abs(np.mod(x * 0.34, 2) - 1) * 1.6 + 1.6) < 0.5) & (x < 13)
    return beast((27, 36), 1.02, STORM, STORM, g=1.36, head=5.6, muzzle=2.7, snout=3, leg=1.6, ears="round", neck=2, hump=1.6,
                 tail=[(-15, 2, 0, 2), (-17.5, 2.4, 0, 1.4)], mark=(veins, SPARK), eye="#ffffff", seed=9,
                 glow=[(x, y, "#ffffff" if i % 3 else "#80c0ff") for i, (x, y) in enumerate(bolts) if 0 <= x < SIZE and 0 <= y < SIZE])


# Sitting on its heels, a stone in the hand that is up. It leans as people do.
def monkey():
    m = Model((36, 41), 40, 0.86)
    m.rod([(-3, -10, -3, 1.6), (-10, -11, -3, 1.5), (-14, -6, -3, 1.4), (-13, 1, -3, 1.3), (-9, 3, -3, 1.2), (-7.4, 0, -3, 1.1)], FUR, dim=0.05)
    m.rod([(2, 5, -3, 2.4), (8, 1, -3, 1.7), (11, -5, -3, 1.4)], FUR, dim=0.25)
    m.rod([(11, -5, -3, 1.5), (12, -7, -3, 1.2)], FACE, dim=0.2)
    m.rod([(1, -9, -2, 3.2), (8, -8, -2, 2.2), (6, -14, -2, 1.6), (10, -14.6, -2, 1.4)], FUR, dim=0.25)
    m.rod([(-1, -9, 0, 5.4), (0, -2, 0, 5), (1, 5, 0, 4.8)], FUR)
    m.rod([(3, -7, 3, 2.6), (3.4, 2, 3, 2.4)], FACE, dim=0.15, flat=0.8)
    m.rod([(-2, -10, 3, 4), (5.4, -6, 4, 2.6), (2.6, -13.6, 4, 1.8)], FUR)
    m.rod([(2.6, -14.4, 4, 1.7), (7, -15, 4, 1.4)], FACE, dim=0.1)
    m.rod([(-1.4, 6, 3, 2.6), (-8, 8, 4, 1.9), (-9.4, 15, 4, 1.6)], FUR)
    m.rod([(-9.4, 16.6, 4, 1.7)], FACE)
    m.rod([(-9.6, 19.4, 5, 2.4)], STONE)
    m.rod([(-1.6, 13, 1.4, 1.9)], FACE, dim=0.15)
    m.rod([(2.4, 13, 1, 5), (3, 14, 1, 4.8)], FUR)
    m.rod([(4.4, 13.8, 3.4, 3)], FACE)
    m.rod([(5, 10.8, 4, 2.6), (6.4, 10.8, 4, 2.3)], FACE)
    m.rod([(5, 9.6, 6.6, 0.4), (8, 10, 6.6, 0.4)], BLACK)
    m.rod([(7.8, 11.8, 6.6, 0.5)], BLACK)
    m.rod([(3.6, 14.2, 7, 0.75)], BLACK)
    m.rod([(6.4, 14.2, 7, 0.75)], BLACK)
    return m.finish(11)


# In flight, wings up. A wing is a row of long feathers, shorter ones laid over them.
def bird(at, size, body, wing, cover, tail, *, head=None, beak=BEAK, hook=1.0, span=1.0, long=1.0, wide=1.0, legs=BEAK, eye="#f0e060", turn=38, seed=1, bulk=1.0, crest=None, shadow=(-6, 3)):
    m = Model(at, turn, size)
    head = head or body

    def spread(root, z, lean, dim):
        rx, ry = root
        for i in range(9):
            a = math.radians(lean + 8 + i * 9.5)
            n = (23 - abs(i - 2) * 1.6) * span
            ex, ey = rx + math.cos(a) * n, ry + math.sin(a) * n
            sx, sy = rx + math.cos(a) * 5, ry + math.sin(a) * 5
            m.rod([(sx, sy, z - i * 0.25, 1.6), ((sx + ex) / 2, (sy + ey) / 2, z - i * 0.25, 2.1), (ex, ey, z - i * 0.25, 1.5)], wing, dim=dim + (0.2 if i % 2 else 0))
        for i in range(7):
            a = math.radians(lean + 9 + i * 12)
            n = (12.5 - abs(i - 2) * 0.7) * span
            m.rod([(rx, ry, z + 1.6 - i * 0.1, 2), (rx + math.cos(a) * n, ry + math.sin(a) * n, z + 1.4 - i * 0.1, 1.7)], cover, dim=dim + (0.12 if i % 2 else 0))

    spread((5, 2), -6, 52, 0.28)
    for i in range(5):
        k = i - 2
        m.rod([(-7, -1, -1 - abs(k) * 0.3, 1.8), (-7 - 13 * long + abs(k) * 1.2 * long, -3.4 + k * 1.9 * wide, -1 - abs(k) * 0.3, 1.5)], tail[i % len(tail)], dim=0.1 * (i % 2))
    for x in (-1, 1.6):
        m.rod([(x, -4, 0, 1.2), (x - 2.4, -8, 0, 0.8), (x - 0.4, -9.6, 0, 0.7)], legs)
    m.rod([(-7, -0.6, 0, 2.6 * bulk), (-1, 0, 0, 4.3 * bulk), (4.4, 1, 0, 4.4 * bulk), (9, 3, 0, 3 * bulk)], body)
    m.rod([(8, 3, 0.6, 3 * bulk), (11.6, 4.4, 0.8, 3.4)], head)
    if crest:
        for i in range(3):
            m.rod([(10.6 - i, 6.6, 0, 1.2), (6 - i * 2.4, 11.4 - i * 2.4, 0, 0.5)], crest)
    m.rod([(14, 4.4, 1.2, 1.7), (15.6, 3.8, 1.2, 1.3), (16.4, 3.8 - 1.9 * hook, 1.2, 0.6)], beak)
    m.rod([(12.8, 5.2, 5, 1.1)], BLACK)
    m.rod([(13, 5.3, 7, 0.65)], [ramp(eye)[0]] * 3)
    spread((1, 2), 4, 96, 0)
    return m.finish(seed, shadow=shadow)


def macaw():
    return bird((36, 40), 0.84, SCARLET, BLUE, YELLOW, [SCARLET, BLUE, SCARLET, BLUE, SCARLET], beak=HORN, hook=1.3, long=1.35, wide=0.55, legs=HORN, eye="#ffffff", span=0.9, seed=21)


def raven():
    return bird((35, 38), 0.92, RAVEN, RAVEN, RAVEN, [RAVEN], beak=HORN, hook=0.4, legs=HORN, eye="#d02818", span=0.96, long=0.9, seed=23)


def eagle():
    return bird((35, 40), 1.02, EAGLE, EAGLE, EAGLE, [WHITE], head=WHITE, hook=1.2, span=1.06, long=0.76, wide=1.15, bulk=1.05, seed=25)


def fire():
    return bird((35, 40), 1.02, FIRE, FIRE, FLAME, [FLAME, FIRE], head=FLAME, hook=1.2, span=1.06, long=1.1, wide=1.3, bulk=1.05, eye="#800000", crest=FLAME, seed=27)


# In the order of the sheet.
PETS = [cat, puma, tiger, bear, storm, monkey, macaw, raven, eagle, fire]
