"""Short, readable status changes. Sprite Fusion MIT notices are bundled with the add-on."""

from base64 import b64decode
from math import cos, sin, tau, pi

from PIL import Image

from .vfx_ink import clamp, ease, mix, polar, smooth


def _glyph(d, x, y, s, p, a, drop):
    if drop:
        d.poly(
            [
                (x, y - 1.6 * s),
                (x + s, y + 0.1 * s),
                (x + 0.6 * s, y + s),
                (x - 0.6 * s, y + s),
                (x - s, y + 0.1 * s),
            ],
            p[1],
            a,
        )
        d.disc(x, y, s * 0.78, s * 0.88, p[2], a)
        d.line(x, y - s, x - s * 0.42, y + 0.15 * s, p[4], a)
        d.dot(x + s * 0.5, y + s * 0.5, p[3], a)
    else:
        for i, width in ((0, s + 1.4), (2, s), (4, max(1.0, s * 0.52))):
            d.line(x - s, y, x + s, y, p[i], a, width)
            d.line(x, y - s, x, y + s, p[i], a, width)


def heal(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    mana = f.variant == "mana"
    k = (1 - smooth(0.61, 1, u)) * ease(u * 8)
    b.glow(0, -13, 35, p[2], k * 0.75, 43)
    b.glow(0, 0, 27, p[3], k, 6)
    d.arc(0, 0, 20 * k, 3 * k, 0, pi, p[3], k)
    b.arc(0, 0, 20 * k, 3 * k, pi, tau, p[3], k)
    for i in range(19):
        t = (u - i * 0.031) / (0.32 + 0.1 * n(i, 2))
        if not 0 < t < 1:
            continue
        a = sin(t * pi) ** 0.65
        angle = tau * n(i) + t * 1.72
        x = cos(angle) * (13 + n(i, 1) * 9)
        y = -4 - t * (27 + 21 * n(i, 4)) - 4 * n(i, 3)
        layer = d if sin(angle) >= 0 else b
        b.glow(x, y, 10, p[2], a * 0.45)
        _glyph(layer, x, y, max(1.0, (2 + 1.9 * n(i, 6)) * a), p, a, mana)
    for i in range(24):
        t = (u * 2 + n(i, 3)) % 1
        x = (n(i, 5) - 0.5) * 39
        d.line(x, -28 * t, x, -28 * t + 1, p[3 + i % 2], k * sin(t * pi))
    f.illuminate(0, -14, 58, 1.94 * k)


def power_up(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    k = smooth(0, 0.18, u) * (1 - smooth(0.67, 1, u))
    b.glow(0, -21, 43, p[2], k * 0.76)
    b.glow(0, 0, 28, p[3], k, 7)
    f.ring(0, 0, 40, u * 2.7, aspect=0.18)
    for i in range(17):
        t = (u * 2 + n(i, 1)) % 1
        x = (n(i, 2) - 0.5) * 38
        y = -t * (29 + n(i, 3) * 27)
        b.taper(x, y + 10, x, y - 12, 1.2 + 2 * n(i, 4), p[2 + i % 2], sin(t * pi) * k * 0.72)
        d.dot(x, y, p[4], sin(t * pi) * k)
    for j in range(3):
        t = (u * 1.84 + j / 3) % 1
        r = (12 + 7 * sin(t * pi)) * k
        alt = -t * 43
        a = sin(pi * t) ** 0.54 * k
        for i in range(6):
            angle = tau * (i / 6 + u * 1.5)
            layer = b if sin(angle) < 0 else d
            layer.arc(0, alt, r, r * 0.28, angle, angle + 0.82, p[2 + j % 2], a, 1.6, -0.2)
            layer.dot(r * cos(angle), alt + r * (sin(angle) * 0.28 - 0.2 * cos(angle)), p[4], a)
    for i in range(3):
        t = (u - 0.13 - i * 0.063) / 0.44
        if not 0 < t < 1:
            continue
        a = sin(t * pi)
        y = -37 - 18 * ease(t)
        d.path([(-6, y + 4), (0, y), (6, y + 4)], p[3], a, 3.0)
        d.path([(-5, y + 3), (0, y), (5, y + 3)], p[4], a)
    f.illuminate(0, -18, 74, k * 2.34)


def _jewel(d, x, y, p, variant, t, k):
    width = (0.17 + 0.83 * abs(cos(t * tau * 2))) * k
    if variant == "orb":
        d.disc(x, y, 7 * k, 7 * k, p[0])
        d.disc(x, y, 6 * k, 6 * k, p[2])
        d.disc(x - 1, y - 1, 4 * k, 4 * k, p[3])
        d.arc(x, y, 5 * k, 5 * k, 2.1, 3.8, p[4])
        d.star(x - 2, y - 2, 4 * k, p[4])
    elif variant == "coin":
        for dx, rad, j in ((-1, 8, 0), (0, 7, 3), (0, 5, 1), (0, 4, 2)):
            d.disc(x + dx, y, width * rad * 0.72, k * rad, p[j])
        d.line(x, y - 3 * k, x, y + 3 * k, p[4])
        d.arc(x, y, width * 5, k * 7, 3.64, 5.3, p[4])
    else:
        left, right = (x - 7 * width, y - 2 * k), (x + 7 * width, y - 2 * k)
        top, bottom = (x, y - 10 * k), (x, y + 8 * k)
        center = (x + width * 2, y - k)
        d.poly([top, right, bottom, left], p[1])
        d.poly([top, right, center], p[4])
        d.poly([left, center, top], p[3])
        d.poly([left, center, bottom], p[2])
        d.path([left, top, right], p[4])
        d.path([left, bottom, right], p[3])
        d.line(*center, *bottom, p[3])


def pickup(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    dx, dy = f.to

    # The pickup ends on the socket. Start at its relative offset and
    # accelerate away from the little hop into the wearer's hand.
    def pos(t):
        j = smooth(0.3, 0.71, t) ** 1.62
        return mix(dx, 0.0, j), mix(dy - 3 * sin(t * tau * 2), 0.0, j) - 16 * sin(pi * j)

    x, y = pos(u)
    k = ease(u * 10) * (1 - smooth(0.61, 0.74, u))
    b.glow(x, y, 22, p[2], k * 0.86)
    for i in range(13):
        t = u - i * 0.012
        if t < 0 or t > 0.72:
            continue
        tx, ty = pos(t)
        b.dot(tx, ty, p[2 + i % 2], (1 - i / 13) * 0.75, (1 - i / 13) * 3)
    if k > 0.04:
        if "sprite" in f.cue:
            w, h, encoded = f.cue["sprite"]
            item = Image.frombytes("RGBA", (w, h), b64decode(encoded, validate=True))
            size = max(1, round(w * k * f.scale)), max(1, round(h * k * f.scale))
            cx, cy = d.xy(x, y)
            d.image.alpha_composite(
                item.resize(size, Image.Resampling.NEAREST), (cx - size[0] // 2, cy - size[1] // 2)
            )
        else:
            _jewel(d, x, y, p, f.variant, u, k)
        d.star(x + 4, y - 5, k * (2 + 3 * sin(pi * u * 5) ** 2), p[4])
    for i in range(24):
        t = (u - n(i, 1) * 0.52) / 0.38
        if not 0 <= t < 1:
            continue
        rx, ry = polar(tau * n(i, 3) + t, 9 + 12 * n(i, 2))
        tx, ty = pos(min(0.71, u))
        a = 1 - ease(t)
        sx, sy = tx + (rx + dx - tx) * a, ty + (ry + dy - ty) * a
        d.star(sx, sy, 3 * sin(pi * t), p[3 + i % 2])
    if u > 0.61:
        a = clamp((u - 0.61) / 0.39)
        flash = sin(pi * a) ** 0.65
        b.glow(0, 0, 31, p[2], flash)
        d.star(0, 0, 15 * flash, p[4], flash)
        f.sparks(0, 0, 15, a, 24, fall=9)
    f.illuminate(x, y, 34, 1.87 * (1 - smooth(0.69, 1, u)))


def sparkle(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    k = ease(u * 8) * (1 - smooth(0.55, 1, u))
    for i in range(15):
        if i:
            t = (u - (i - 1) * 0.053) / (0.19 + 0.11 * n(i))
            if not 0 < t < 1:
                continue
            x, y = polar(n(i, 2) * tau, 9 + 21 * n(i, 1))
            r = (2 + 5 * n(i, 3)) * sin(pi * t) ** 0.62
            angle = (n(i, 5) - 0.5) * t
        else:
            x, y, r, angle = 0, 0, k * (13 + 5 * sin(pi * u * 4) ** 4), 0.48 * u
        b.glow(x, y, r * 2.2, p[2], min(0.68, r * 0.14))
        d.star(x, y, r, p[2], turn=angle)
        d.star(x, y, r * 0.79, p[4], turn=angle)
        d.star(x, y, r * 0.41, p[3], turn=angle + pi / 4)
        d.disc(x, y, r * 0.13, r * 0.13, p[4], min(1.0, r))
    f.illuminate(0, 0, 37, k * 1.24)


RENDER = {"heal": heal, "power-up": power_up, "pickup": pickup, "sparkle": sparkle}
