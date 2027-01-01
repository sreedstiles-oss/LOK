"""Draws the summoner and the hunter, a man and a woman each. They are the game's own.

They are laid on the sheet by draw_summons.py.

They stand beside figures some thirty years old, so they keep to how those were
made: a lean body some six heads tall, lying from the upper left to the lower
right, hard pixels, a short ramp of colours for each stuff, and a dotted shadow
that starts at the feet. Every shape is given upright, `u` across (0 is the
middle) and `v` down from the crown, in pixels, and leaned over when drawn.
"""

import math

import numpy as np
from PIL import Image, ImageDraw

SIZE, FINE = 60, 8
CROWN, LEAN = (14.5, 17.5), math.radians(45)
A = (math.cos(LEAN), math.sin(LEAN))  # down the body
R = (math.sin(LEAN), -math.cos(LEAN))  # to its right, as we see it


def ramp(*colours):
    return [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in colours]


# Dark to light.
TEAL = ramp("#000c0c", "#082824", "#0c443c", "#146458", "#309484", "#80d4c0")
GREEN = ramp("#040c04", "#102810", "#1c4414", "#306824", "#58943c", "#9ccc6c")
LEATHER = ramp("#180800", "#3c1c08", "#643410", "#905420", "#bc7c38", "#e0ac60")
DARK = ramp("#080404", "#1c1410", "#342820", "#504034", "#74604c", "#a08c70")
WOOD = ramp("#201004", "#4c2c10", "#7c5020", "#a87838", "#d8ac64", "#f4d898")
BONE = ramp("#403428", "#786850", "#a89878", "#d4c8a4", "#f0e8cc", "#ffffff")
GOLD = ramp("#402800", "#805800", "#b88810", "#e0b430", "#f8dc70", "#ffffc0")
PALE = ramp("#401808", "#803c1c", "#bc7048", "#e09c70", "#f8c89c", "#ffe8cc")
TAN = ramp("#281004", "#5c2c14", "#8c4c28", "#b87448", "#dc9c6c", "#f4c494")
RED = ramp("#280800", "#5c1800", "#983000", "#cc5414", "#f08438", "#ffb870")
RUSSET = ramp("#140400", "#34140a", "#5c2814", "#884020", "#b46438", "#dc9868")
FROST = ramp("#080c18", "#1c283c", "#384c68", "#607c98", "#98b4c8", "#dcecf4")
DUST = ramp("#181004", "#3c2c10", "#685020", "#947838", "#c0a460", "#e8d49c")
GREY = ramp("#242424", "#505050", "#808080", "#acacac", "#d4d4d4", "#ffffff")
BROWN = ramp("#0c0400", "#201008", "#3c2010", "#5c3820", "#805434", "#a87c50")
GEM = ramp("#084038", "#108070", "#20c0a0", "#70f0d0", "#c0fff0", "#ffffff")
FLETCH = ramp("#400000", "#800808", "#b81414", "#e83020", "#ff7050", "#ffc0a0")
STRING = ramp("#a0a090", "#a0a090", "#c0c0b0", "#c0c0b0", "#e0e0d0", "#e0e0d0")


class Figure:
    def __init__(self):
        n = SIZE * FINE
        y, x = np.mgrid[0:n, 0:n]
        x, y = (x + 0.5) / FINE - CROWN[0], (y + 0.5) / FINE - CROWN[1]
        self.v, self.u = x * A[0] + y * A[1], x * R[0] + y * R[1]
        self.part = np.zeros((n, n), int)  # 0 is nothing
        self.light = np.zeros((n, n))
        self.ramps = [None]
        self.thin = set()  # parts too fine to cast a shadow

    def put(self, inside, colours, light):
        self.ramps.append(colours)
        self.part[inside] = len(self.ramps) - 1
        self.light[inside] = np.broadcast_to(light, inside.shape)[inside]

    # A shape by its outline. Lit from the right, round across its width, with
    # `folds`: (u, v from the top, u, v at the bottom, width, how much lighter or darker).
    def shape(self, pts, colours, base=0.45, round_=0.4, folds=()):
        im = Image.new("1", self.part.shape)
        ImageDraw.Draw(im).polygon([self.at(u, v) for u, v in pts], fill=1)
        inside = np.array(im)
        if not inside.any():
            return
        # How far across, from -1 to 1, at each height.
        rows = np.round(self.v * 2).astype(int)
        lo, hi = {}, {}
        for r in np.unique(rows[inside]):
            us = self.u[inside & (rows == r)]
            lo[r], hi[r] = us.min(), us.max()
        across = np.zeros(self.part.shape)
        for r in lo:
            m = inside & (rows == r)
            across[m] = (self.u[m] - lo[r]) / max(hi[r] - lo[r], 0.5) * 2 - 1
        light = base + round_ * (0.75 * across - 0.65 * across ** 2 * (across > 0.45))
        for u1, v1, u2, v2, w, k in folds:
            t = np.clip((self.v - v1) / (v2 - v1), 0, 1)
            near = np.abs(self.u - (u1 + (u2 - u1) * t)) / w
            light = light + k * np.clip(1 - near, 0, 1) * ((self.v > v1 - 0.5) & (self.v < v2 + 0.5))
        self.put(inside, colours, light)

    def line(self, pts, colours, width, base=0.5, round_=0.5, thin=False):
        for (u1, v1), (u2, v2) in zip(pts, pts[1:]):
            du, dv = u2 - u1, v2 - v1
            length = math.hypot(du, dv) or 1e-6
            t = np.clip(((self.u - u1) * du + (self.v - v1) * dv) / length ** 2, 0, 1)
            pu, pv = self.u - u1 - t * du, self.v - v1 - t * dv
            far = np.hypot(pu, pv)
            self.put(far < width / 2, colours, base + round_ * (pu * 0.8 - pv * 0.6) / (width / 2))
            if thin:
                self.thin.add(len(self.ramps) - 1)

    def ball(self, u, v, ru, rv, colours, base=0.55, round_=0.5):
        a, b = (self.u - u) / ru, (self.v - v) / rv
        self.put(a * a + b * b < 1, colours, base + round_ * (a * 0.8 - b * 0.5))

    def at(self, u, v):
        return ((CROWN[0] + v * A[0] + u * R[0]) * FINE, (CROWN[1] + v * A[1] + u * R[1]) * FINE)

    def finish(self):
        out = np.zeros((SIZE, SIZE, 4), np.uint8)
        body = np.zeros((SIZE, SIZE), bool)
        shade = np.zeros((SIZE, SIZE), int)
        which = np.zeros((SIZE, SIZE), int)
        for y in range(SIZE):
            for x in range(SIZE):
                box = (slice(y * FINE, y * FINE + FINE), slice(x * FINE, x * FINE + FINE))
                votes = np.bincount(self.part[box].ravel(), minlength=len(self.ramps))
                if votes[0] > FINE * FINE * 0.55:
                    continue
                votes[0] = 0
                p = int(votes.argmax())
                k = self.light[box][self.part[box] == p].mean()
                # One pixel in two a little lighter, as cloth was made to look then.
                k = (k - 0.45) * 1.3 + 0.43
                shade[y, x] = int(np.clip((k + ((x + y) % 2 - 0.5) * 0.09) * 6, 0, 5))
                which[y, x], body[y, x] = p, True
        for y, x in zip(*np.nonzero(body)):
            # The underside is nearly black.
            low = y + 1 < SIZE and not body[y + 1, x]
            left = x > 0 and not body[y, x - 1]
            k = max(0, shade[y, x] - (2 if low else 1 if left else 0))
            out[y, x] = (*self.ramps[which[y, x]][k], 255)
        # The shadow lies on the ground, from the feet to the left.
        foot = 59
        solid = body & ~np.isin(which, list(self.thin))
        for y in range(SIZE):
            for x in range(SIZE):
                if body[y, x] or (x + y) % 2:
                    continue
                up = (foot - y) / 0.47
                sx, sy = round(x + up * 0.12), round(foot - up)
                if 0 <= sy < SIZE and 0 <= sx < SIZE and solid[sy, sx]:
                    out[y, x] = (0, 0, 0, 255)
        return Image.fromarray(out)


def head(f, skin, hair, woman):
    f.shape([(-1.8, 7), (2, 7), (2.6, 12), (-2.4, 12)], skin, 0.3)
    f.ball(0, 5.2, 3.7, 5, skin, 0.52, 0.4)
    # Brow and eyes in shade, a lit nose.
    f.shape([(-3, 4), (3, 4), (3, 5.4), (-3, 5.4)], skin, 0.16, 0.1)
    f.shape([(-0.2, 4.2), (0.9, 4.2), (1.1, 7), (-0.3, 7)], skin, 0.8, 0)
    if woman:
        f.shape([(-1.2, 8), (1.4, 8), (1.2, 8.9), (-1, 8.9)], FLETCH, 0.35, 0)
    else:
        f.shape([(-3.5, 6.6), (-1.4, 7.4), (1.6, 7.4), (3.5, 6.6), (2.6, 11), (0.4, 13.5), (-2, 11)], hair, 0.42, 0.5)


def hood(f, cloth):
    f.shape([(-4.8, 9), (-5, 3), (-3, -0.6), (0.4, -2), (3.4, -0.4), (5, 3), (4.8, 9), (3.2, 9.6), (3.4, 4), (1.8, 1.8), (-1.8, 1.8), (-3.2, 4), (-3, 9.6)], cloth, 0.5, 0.6)


def summoner(woman):
    f = Figure()
    skin, hair = (PALE, RED) if woman else (TAN, BROWN)
    # The staff, a forked branch of horn around a green stone.
    f.line([(11.5, 3), (10.2, 48)], WOOD, 2, thin=True)
    f.line([(11.5, 3), (8.6, 0), (9, -4)], BONE, 1.5, thin=True)
    f.line([(11.5, 3), (14.2, 0), (13.6, -4)], BONE, 1.5, thin=True)
    f.ball(11.4, -0.6, 1.9, 2.2, GEM, 0.55, 0.6)
    f.thin.add(len(f.ramps) - 1)
    w = 0.86 if woman else 1
    # Feet, then the robe.
    f.shape([(-4, 50), (-0.6, 50), (-0.8, 54), (-4.4, 54)], DARK, 0.4)
    f.shape([(1.6, 50), (5, 50), (5.6, 53.6), (2, 53.6)], DARK, 0.4)
    f.shape([(-4 * w, 10), (4 * w, 10), (7.4 * w, 13), (7 * w, 22), (5.4 * w, 27), (7.4, 38), (8.8, 47.6), (5.4, 50.8), (1.6, 52.6), (-2.6, 52), (-7.4, 49.6), (-6.8, 38), (-5 * w, 27), (-6.6 * w, 22), (-7.4 * w, 13)], TEAL, 0.38, 0.34, [
        (-3, 27, -5, 52, 1.2, -0.4), (-1.6, 28, -2.6, 52, 1.1, 0.4), (0, 27, 0.6, 52, 1.2, -0.45),
        (2, 28, 3, 52, 1.2, 0.42), (3.4, 27, 5.4, 52, 1.1, -0.4), (4.4, 29, 7.2, 52, 1, 0.3),
        (-3, 14, -1, 25, 1.1, 0.25), (3, 14, 1, 25, 1.2, -0.3)])
    f.line([(-7, 49.2), (-2.6, 51.4), (1.6, 52), (5.2, 50.2), (8.4, 47.4)], GOLD, 1.1, 0.3)
    # A sash with a loose end.
    f.shape([(-5.2 * w, 25), (5.4 * w, 24.4), (5.6 * w, 27), (-5.2 * w, 27.6)], GOLD, 0.42, 0.5)
    f.shape([(-2.4, 27), (-0.4, 27), (-0.8, 37), (-2.8, 36)], GOLD, 0.36, 0.4)
    # The left arm across the body, the right one out to the staff. Wide sleeves.
    f.shape([(-7.4 * w, 13), (-4.4 * w, 12), (-4.6, 20), (-0.6, 21), (-1, 25), (-7, 25.4), (-9, 21)], TEAL, 0.4, 0.45, [(-6.4, 14, -7, 24, 1, 0.3), (-3.6, 19, -3, 25, 1, -0.35)])
    f.ball(0.8, 22.6, 1.8, 1.5, skin, 0.7)
    f.shape([(4.4 * w, 12), (7.4 * w, 13), (10.6, 18), (11, 24), (7.6, 27), (6.6, 21)], TEAL, 0.5, 0.5, [(6, 14, 8.4, 25, 0.9, -0.4)])
    f.ball(11.2, 19.6, 1.8, 1.8, skin, 0.7)
    if woman:
        f.shape([(-4.4, 3), (-3, -0.2), (0.4, -1.2), (3.4, 0), (4.6, 3), (4.8, 10), (5.6, 17), (2.6, 18), (2.4, 10), (-2.6, 10), (-3.4, 15), (-5.6, 14)], RED, 0.42, 0.55)
        head(f, skin, hair, True)
        f.shape([(-4.1, 5.4), (-3.8, 1.4), (-1.8, -0.8), (0.6, -1.4), (3, -0.4), (4.3, 2.2), (4.3, 6.4), (3, 3.6), (0.4, 2), (-2.6, 3.4)], RED, 0.55, 0.6)
    else:
        f.shape([(-5.6, 9), (5.4, 9), (6.6, 14), (0.4, 17), (-6.4, 14)], TEAL, 0.48, 0.5, [(0, 9, 0.4, 17, 1.6, -0.4)])
        head(f, skin, hair, False)
        hood(f, TEAL)
    return f.finish()


# The heroes wear green. Their trainers are older, and dress for where they live.
def hunter(woman, cloth=GREEN, hair=None):
    f = Figure()
    skin = PALE if woman else TAN
    hair = hair or (RED if woman else BROWN)
    w = 0.86 if woman else 1
    # A short cloak behind, then the quiver over the left shoulder.
    f.shape([(-6 * w, 11), (6 * w, 11), (8, 24), (7.4, 34), (2, 32), (-3, 34), (-7.6, 31), (-7.8, 22)], cloth, 0.2, 0.4, [(-6, 14, -6.4, 33, 0.9, 0.25), (6, 14, 6.6, 33, 0.9, 0.3)])
    for u, v in ((-9.4, 2.4), (-7.6, 1.2), (-6, 2.2)):
        f.line([(u + 0.6, v + 3), (-5.4, 13)], BONE, 0.9)
        f.line([(u, v), (u + 0.7, v + 3)], FLETCH, 1.5, 0.55)
    f.shape([(-9, 7.6), (-5.4, 6.4), (-3, 17), (-6, 18)], LEATHER, 0.4, 0.5)
    # Long legs a little apart, in dark hose and soft boots.
    for side, knee, foot in ((-1, -3.4, -4.6), (1, 3.2, 4.6)):
        hip = 2.3 * side
        f.shape([(hip - 2.3, 27), (hip + 2.3, 27), (knee + 1.9, 38), (foot + 1.6, 50), (foot - 1.5, 50), (knee - 1.9, 38)], DARK, 0.42, 0.5, [(hip, 29, foot, 49, 0.9, 0.2)])
        f.shape([(knee - 2, 40), (knee + 2.2, 39.6), (foot + 1.7, 50), (foot + 2.4 * (side > 0) + 1.2, 53.6), (foot - 1.8 - (side < 0), 54), (foot - 1.6, 49)], LEATHER, 0.42, 0.5, [(knee, 40, foot, 52, 0.8, 0.25)])
    # Green tunic to the thigh, a leather jerkin, belt and strap.
    f.shape([(-4.6 * w, 24), (4.6 * w, 24), (6, 33), (2.4, 32), (0, 33.4), (-3, 32), (-5.8, 33.4)], cloth, 0.45, 0.4, [(-2, 25, -3, 33, 0.9, -0.35), (0.6, 25, 0.8, 33, 0.8, 0.35), (2.4, 25, 3.6, 33, 0.9, -0.35)])
    f.shape([(-3 * w, 10.6), (3 * w, 10.6), (6 * w, 12.6), (4.8 * w, 20), (4.6 * w, 26), (-4.6 * w, 26), (-4.8 * w, 20), (-6 * w, 12.6)], LEATHER, 0.42, 0.45, [(0, 12, 0, 25, 0.8, -0.35), (2.4, 13, 2, 24, 1, 0.25)])
    f.line([(-4.6, 12.4), (4, 23.6)], DARK, 1.3, 0.25)
    f.line([(-4.6 * w, 24.8), (4.6 * w, 24.6)], DARK, 1.6, 0.25)
    f.ball(0.2, 24.7, 1.1, 1, GOLD, 0.75)
    # The left hand at the belt; the right arm holds the bow out.
    f.shape([(-6.2 * w, 12), (-3.8 * w, 12), (-5.4, 19), (-2.4, 22), (-3.4, 24.4), (-8, 20.4)], cloth, 0.45, 0.5, [(-5, 13, -6.6, 20, 0.8, 0.25)])
    f.ball(-2, 23.6, 1.7, 1.5, skin, 0.7)
    f.shape([(3.8 * w, 12), (6.2 * w, 12.2), (9, 17), (12, 18.4), (11.4, 20.8), (7, 19.8)], cloth, 0.52, 0.45, [(5, 13, 8, 19, 0.8, 0.25)])
    f.shape([(9, 17), (12.4, 18.2), (11.8, 21), (8.4, 20.2)], LEATHER, 0.5, 0.4)
    # The bow, taller than half the hunter.
    f.line([(10, 0.6), (9.4, 38.4)], STRING, 0.75, 0.5, 0, thin=True)
    f.line([(10, 0.6), (12.4, 5), (14, 12), (13.8, 19.6), (13.7, 27), (12, 34), (9.4, 38.4)], WOOD, 1.7, 0.5, thin=True)
    f.ball(13.6, 19.6, 1.8, 1.8, skin, 0.7)
    f.shape([(-5.2, 9), (5.2, 9), (6, 12.4), (0.4, 15), (-6, 12.4)], cloth, 0.5, 0.5, [(0, 9, 0.4, 15, 1.4, -0.35)])
    if woman:
        f.shape([(-3.6, 6), (-2, 6), (-1.8, 13), (-3.4, 17), (-4.6, 13)], hair, 0.45, 0.5)
        f.shape([(2, 6), (3.8, 6), (4.6, 13), (3.6, 17.4), (1.8, 13)], hair, 0.55, 0.5)
    head(f, skin, hair, woman)
    hood(f, cloth)
    return f.finish()
