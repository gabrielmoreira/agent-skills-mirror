"""Native-grid drawing tools shared by the effects, sheet writer and stage compiler."""

from __future__ import annotations

from functools import lru_cache
from math import cos, hypot, pi, sin, sqrt, tau

from PIL import Image, ImageDraw


def clamp(t):
    return min(1.0, max(0.0, t))


def smooth(a, b, t):
    u = clamp((t - a) / (b - a))
    return u * u * (3 - 2 * u)


def ease(t):
    return 1 - (1 - clamp(t)) ** 3


def mix(a, b, t):
    return a + (b - a) * t


def tint(a, b, t):
    return tuple(round(mix(x, y, t)) for x, y in zip(a, b))


def rgba(color, alpha):
    return (*color, round(255 * clamp(alpha)))


def polar(a, r):
    return cos(a) * r, sin(a) * r


def noise(seed, i, channel=0):
    """Integer hash of particle identity. Sampling later cannot change earlier frames."""
    value = (seed + 0x9E3779B9 * (i + 1) + 0x85EBCA77 * channel) & 0xFFFFFFFF
    value = ((value ^ (value >> 16)) * 0x7FEB352D) & 0xFFFFFFFF
    value = ((value ^ (value >> 15)) * 0x846CA68B) & 0xFFFFFFFF
    return (value ^ (value >> 16)) / 4294967296


@lru_cache(maxsize=160)
def _falloff(rx, ry):
    # A finite set of light bands, snapped to native texels. No filtering the paint.
    im = Image.new("L", (2 * rx + 1, 2 * ry + 1))
    d = ImageDraw.Draw(im)
    for i in range(18, 0, -1):
        a = i / 18
        x, y = round(rx * a), round(ry * a)
        d.ellipse((rx - x, ry - y, rx + x, ry + y), round(255 * (1.03 - a) ** 2))
    return im


class Plane:
    """Straight-alpha strokes on a local integer grid, transformed about a pivot."""

    def __init__(self, size, origin, scale, angle):
        self.image = Image.new("RGBA", size)
        self.draw = ImageDraw.Draw(self.image)
        self.x, self.y = origin
        self.scale = scale
        self.c, self.s = cos(angle) * scale, sin(angle) * scale

    def xy(self, x, y):
        return self.x + round(x * self.c - y * self.s), self.y + round(x * self.s + y * self.c)

    def dot(self, x, y, col, a=1.0, r=0):
        if a <= 0.001:
            return
        if r * self.scale >= 0.65:
            self.disc(x, y, r, r, col, a)
        else:
            self.draw.point(self.xy(x, y), rgba(col, a))

    def line(self, x, y, x1, y1, col, a=1.0, width=1.0):
        if a > 0.001:
            self.draw.line(
                [self.xy(x, y), self.xy(x1, y1)], rgba(col, a), width=max(1, round(width * self.scale))
            )

    def path(self, pts, col, a=1.0, width=1.0):
        if len(pts) >= 2 and a > 0.001:
            points = [self.xy(*p) for p in pts]
            weight = max(1, round(width * self.scale))
            color = rgba(col, a)
            self.draw.line(points, color, width=weight)
            # Pillow's curved joins round differently across coordinate zero.
            # Integer caps keep a clipped bolt identical to its atlas copy.
            if weight > 4:
                r = weight // 2
                for x, y in points[1:-1]:
                    self.draw.ellipse((x - r, y - r, x + r, y + r), color)

    def poly(self, pts, col, a=1.0):
        if len(pts) >= 3 and a > 0.001:
            self.draw.polygon([self.xy(*p) for p in pts], rgba(col, a))

    def disc(self, x, y, rx, ry, col, a=1.0, *, outline=False):
        if a <= 0.001 or rx < 0 or ry < 0:
            return
        u, v = self.xy(x, y)
        dx, dy = round(rx * self.scale), round(ry * self.scale)
        color = rgba(col, a)
        if dx == 0 or dy == 0:
            self.draw.line([u - dx, v - dy, u + dx, v + dy], color)
        elif outline:
            self.draw.ellipse((u - dx, v - dy, u + dx, v + dy), outline=color)
        else:
            self.draw.ellipse((u - dx, v - dy, u + dx, v + dy), fill=color)

    def glow(self, x, y, radius, col, a=0.5, ry=None):
        if a <= 0.003 or radius < 0.5:
            return
        rx = min(320, max(1, round(radius * self.scale)))
        ry = rx if ry is None else min(320, max(1, round(ry * self.scale)))
        u, v = self.xy(x, y)
        if u + rx < 0 or u - rx >= self.image.width or v + ry < 0 or v - ry >= self.image.height:
            return
        patch = Image.new("RGBA", (2 * rx + 1, 2 * ry + 1), col)
        patch.putalpha(_falloff(rx, ry).point(lambda k: k * min(1.0, a)))
        self.image.alpha_composite(patch, (u - rx, v - ry))

    def taper(self, x, y, x1, y1, radius, col, a=1.0):
        dx, dy = x1 - x, y1 - y
        k = radius / max(0.01, hypot(dx, dy))
        self.poly([(x - dy * k, y + dx * k), (x + dy * k, y - dx * k), (x1, y1)], col, a)

    def arc(self, x, y, rx, ry, start, stop, col, a=1.0, width=1.0, tilt=0.0):
        if a < 0.001 or rx <= 0 or ry <= 0:
            return
        steps = min(208, max(4, round(abs(stop - start) * max(rx, ry) * self.scale * 0.58)))
        c, s = cos(tilt), sin(tilt)
        points = []
        for i in range(steps + 1):
            t = mix(start, stop, i / steps)
            dx, dy = cos(t) * rx, sin(t) * ry
            points.append((x + dx * c - dy * s, y + dy * c + dx * s))
        self.path(points, col, a, width)

    def star(self, x, y, r, col, a=1.0, turn=0.0, aspect=0.75):
        if r < 0.65 or a < 0.002:
            return
        for i in range(4):
            u, v = polar(turn + i * pi / 2, r * (aspect if i % 2 == 0 else 1))
            self.taper(x, y, x + u, y + v, max(0.5, r * 0.13), col, a)


class Frame:
    """Two depth planes and one optional local emitter, all at the same instant."""

    def __init__(self, cue, size, phase, pivot, floor):
        self.cue, self.size, self.u = cue, size, phase
        self.kind, self.variant = cue["kind"], cue["variant"]
        self.p = tuple(tuple(rgb) for rgb in cue["palette"])
        self.seed, self.scale, self.wind = cue["seed"], cue["scale"], cue["wind"]
        self.x, self.y = pivot
        self.top = -self.y / self.scale
        # A low offset can put an emitter below the contact row. Fragments
        # should land there instead of jumping back up to their parent's feet.
        self.ground = max(0, floor - self.y) / self.scale
        self.to = tuple(v / self.scale for v in cue["to"])
        self.back = Plane(size, pivot, self.scale, cue["angle"] * pi / 180)
        self.front = Plane(size, pivot, self.scale, cue["angle"] * pi / 180)
        self.light = None

    def n(self, i, channel=0):
        return noise(self.seed, i, channel)

    def illuminate(self, x, y, radius, power, color=None):
        power *= self.cue["light"] * self.cue["intensity"]
        if power <= 0.001:
            return
        u, v = self.front.xy(x, y)
        self.light = (u, v, round(radius * self.scale, 2), round(min(48.0, power), 4), color or self.p[2])

    def finish(self, flip=False):
        gain = self.cue["intensity"]
        for plane in (self.back, self.front):
            im = plane.image
            if gain != 1:
                im.putalpha(im.getchannel("A").point(lambda k: min(255, k * gain)))
            if flip:
                # A pivot is a boundary between pixels, like a registered stage socket.
                im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                plane.image = im
        if flip:
            self.x = self.size[0] - self.x
            if self.light:
                self.light = (self.size[0] - self.light[0], *self.light[1:])

    def image(self):
        canvas = Image.new("RGBA", self.size)
        canvas.alpha_composite(self.back.image)
        canvas.alpha_composite(self.front.image)
        return canvas

    def sparks(self, x, y, count, u, reach, *, arc=tau, direction=0.0, fall=18.0, col=None, speed=1.0):
        """Streaks shorten as hot grains lose velocity. All travel is in native pixels."""
        p = col or self.p
        for i in range(count):
            t = (u * speed - self.n(i, 61) * 0.14) / (0.4 + self.n(i, 62) * 0.65)
            if t < 0 or t > 1:
                continue
            angle = direction + arc * (self.n(i, 65) - 0.5)
            dx, dy = polar(angle, reach * (0.32 + 0.75 * self.n(i, 63)))
            d = t * (2 - t)
            tail = max(0.0, t - 0.13 * (1 - t))
            start = tail * (2 - tail)
            bright = i % 3 == 0
            c = p[4 if t < 0.26 else 3 if t < 0.58 or bright else 2]
            alpha = 1 - smooth(0.45, 1, t)
            self.front.line(
                x + dx * start,
                y + dy * start + fall * tail**2,
                x + dx * d,
                y + dy * d + fall * t * t,
                c,
                alpha,
            )
            if bright and t < 0.58:
                self.front.dot(x + dx * d, y + dy * d + fall * t * t, p[4], alpha, 0.65 * (1 - t))

    def ring(self, x, y, radius, u, *, aspect=0.25, k=1.0, col=None):
        if not 0 <= u < 1:
            return
        r = radius * sqrt(u)
        a = (1 - u) ** 0.65 * k
        p = col or self.p
        for side, d in enumerate((self.front, self.back)):
            for arc in range(5):
                angle = pi * (side + arc / 5)
                stop = angle + (0.43 + self.n(arc, 17) * 0.19) * (1 - 0.5 * u)
                d.arc(x, y, r, r * aspect, angle, stop, p[3], a, 2 - u)
                d.arc(x, y, r, r * aspect, angle, angle + (stop - angle) * 0.62, p[4], a)
