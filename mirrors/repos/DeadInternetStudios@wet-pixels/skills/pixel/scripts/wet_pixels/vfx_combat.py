"""Impulses, wakes and hot edges. See SPRITE_FUSION_LICENSE.txt in the add-on."""

from math import sin, sqrt, pi, tau

from .vfx_ink import clamp, ease, mix, polar, smooth, tint


def _dust(f, x, y, radius, u, alpha=1.0, *, hot=False):
    if not 0 <= u < 1:
        return
    k = (1 - smooth(0.46, 1, u)) * alpha
    r = (0.22 + 0.78 * ease(u * 2.2)) * radius
    p, d = f.p, f.back
    ash = (76, 63, 81) if hot else (113, 109, 123)
    d.disc(x, y, r, r * 0.8, tint(p[0], ash, 0.52), k * 0.84)
    d.disc(x - r * 0.16, y - r * 0.32, r * 0.84, r * 0.58, tint(p[1], ash, 0.76), k * 0.77)
    d.arc(x - r * 0.16, y - r * 0.32, r * 0.84, r * 0.58, 3.43, 4.93, tint(ash, p[3], 0.44), k * 0.69)


def _plume(f):
    b, p, n, u = f.back, f.p, f.n, f.u
    if u < 0.075:
        return
    # Rolling convection. New billows rise from the same waist, then curl
    # around a cooling cap. Their lower rims catch light from the core.
    warmth = 1 - smooth(0.19, 0.73, u)
    shadow = tint((45, 39, 62), p[0], warmth * 0.84)
    body = tint((75, 68, 91), p[1], warmth * 0.74)
    crest = tint((112, 98, 118), p[2], warmth * 0.87)
    for i in range(24):
        t = (u - 0.06 - (i % 6) * 0.048 - n(i, 13) * 0.045) / 0.65
        if not 0 < t < 1:
            continue
        curl = sin(t * pi * 0.82)
        side = 1 if (i // 6) % 2 else -1
        radius = (8 + 8 * n(i, 17)) * ease(t * 5) * (1 - smooth(0.59, 1.3, t))
        x = f.wind * 38 * t * t + side * (3 + 15 * n(i, 11)) * curl + 3 * sin(t * tau + i)
        y = -5 - (33 + 26 * n(i, 12)) * ease(0.91 * t)
        a = (1 - smooth(0.54, 1, t)) * 0.98
        b.disc(x, y, radius + 1, radius * 0.92 + 1, shadow, a)
        b.disc(x - 0.14 * radius, y - 0.19 * radius, radius * 0.86, radius * 0.77, body, a)
        b.arc(
            x - 0.14 * radius,
            y - 0.19 * radius,
            radius * 0.9,
            radius * 0.79,
            3.37,
            5.25,
            crest,
            a * 0.89,
            1.5,
        )
        b.arc(x, y, radius * 0.9, radius * 0.88, 0.37, 2.1, p[2], a * warmth, 1.6)
        b.disc(x + radius * 0.28, y + radius * 0.54, radius * 0.37, radius * 0.19, shadow, a * 0.84)
        if warmth > 0.04:
            b.dot(x - radius * 0.21, y + radius * 0.87, p[3], a * warmth, 1.2)
            b.dot(x + radius * 0.64, y + radius * 0.48, p[3], a * warmth)


def explosion(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    hot = 1 - smooth(0.06, 0.48, u)
    x, y = 0, -8
    b.disc(0, 0, 25 * ease(u * 10), 3, p[0], (1 - smooth(0.52, 1, u)) * 0.7)
    f.ring(0, 0, 65, u * 2.35)
    f.ring(0, 0, 47, (u - 0.045) * 2.6, k=0.74)
    for i in range(19):
        # The expanding pressure front raises dust before the column overtakes it.
        q = u - n(i, 0) * 0.05
        side = 1 if i % 2 else -1
        _dust(
            f,
            side * (13 + n(i, 1) * 34) * ease(q * 1.95),
            -q * (6 + n(i, 2) * 10),
            4 + n(i, 3) * 7,
            q * 1.16,
            0.86,
            hot=True,
        )
    _plume(f)
    for i in range(18):
        t = u - n(i, 18) * 0.12
        if not 0.13 < t < 0.76:
            continue
        x1 = (n(i, 19) - 0.5) * 34 * (1.0 - 0.44 * t)
        y1 = -4 - (6 + 31 * n(i, 20)) * ease(t * 2.7)
        a = (1 - smooth(0.30, 0.76, t)) ** 0.81
        size = 1 + n(i, 21) * 6
        b.taper(x1, y1 + size, x1 - 2 + f.wind * t * 15, y1 - size * 1.78, size * 0.61, p[2], a)
        b.dot(x1, y1, p[3], a, size * 0.44)
    if hot:
        b.glow(x, y - 7, 68, p[2], 0.84 * hot)
        for i in range(13):
            a = pi + pi * (i + n(i, 8)) / 13
            r = (25 + 30 * n(i, 9)) * ease(u * 5)
            if u < 0.22:
                b.taper(*polar(a, r * 0.17), *polar(a, r), 2.4 * (1 - u * 4), p[3], 0.96)
        # Compound lobes burn inward from the rim. The cores go white first.
        for band in range(4):
            for i in range(11):
                a = pi + pi * i / 10
                t = (u - 0.065 * n(i, 4)) / (0.36 + n(i, 6) * 0.16)
                if not 0 <= t < 1:
                    continue
                rx, ry = polar(a, (9 + n(i, 5) * 14) * ease(t * 4))
                r = (8 + n(i, 7) * 8) * (1 - t**1.5) * (1 - band * 0.269)
                r *= 0.26 + 0.74 * ease(t * 6)
                if r > 0.4:
                    d.disc(rx, ry * 1.25 - 4 - t * 18 + band * 1.1, r, r, p[1 + band], hot)
        r = (8 + 14 * ease(u * 6)) * hot
        d.disc(0, -10 - u * 20, r, r * 0.74, p[3], hot)
        d.disc(0, -9 - u * 18, r * 0.58, r * 0.48, p[4], hot)
        d.star(0, -10, 32 * (1 - smooth(0.015, 0.18, u)), p[4], aspect=1.6)
    for i in range(27):
        t = u * (1 + n(i, 22) * 0.75)
        vx = (n(i, 23) - 0.5) * 116
        # A low first bounce, then leave the chip where it cooled.
        hit = 0.41 + n(i, 24) * 0.46
        v = min(t, hit)
        ty = -max(0.0, v * (hit - v)) * 260
        if t > hit:
            j = min(t - hit, 0.19)
            ty = -j * (0.19 - j) * 245
            v += j * 0.45
        tx = vx * v
        if u < 0.08 + n(i, 26) * 0.095:
            continue
        size = 0.65 + n(i, 25) * 1.6
        a = 1 - smooth(0.68, 1, u)
        d.disc(tx, ty, size, size * 0.78, p[0], a)
        d.line(
            tx - size * 0.6,
            ty - size,
            tx + size * 0.5,
            ty - size * 0.7,
            p[3] if u < 0.4 else (134, 97, 89),
            a,
        )
    f.sparks(x, y, 56, u, 63, arc=3.12, direction=-pi / 2, fall=61, speed=1.14)
    f.illuminate(0, -14, 99, 5.2 * hot + (1 - u) ** 3)


def impact(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    glance = f.variant == "ricochet"
    k = 1 - smooth(0.06, 0.48, u)
    b.glow(0, 0, 32, p[2], 0.85 * k)
    for i in range(9):
        t = u - 0.1 * n(i, 0)
        _dust(
            f,
            (n(i, 1) - 0.5) * 22 * ease(t * 2) + f.wind * 9 * u,
            -12 * t - 3,
            3 + 5 * n(i, 3),
            t * 1.14,
            0.8,
        )
    if k:
        for i in range(12):
            angle = i * tau / 12 + n(i, 4) * 0.36
            r = (7 + n(i, 5) * 20) * (1 - u) * (0.5 if glance else 1)
            x, y = polar(angle, r)
            d.taper(x * 0.14, y * 0.14, x, y, 2.3 * k, p[2], k)
            d.taper(0, 0, x * 0.87, y * 0.87, 1.48 * k, p[4], k)
        d.disc(0, 0, 6 * k, 5 * k, p[4], k)
    for i in range(12):
        angle = -pi * n(i, 7)
        vx, vy = polar(angle, 9 + 29 * n(i, 8))
        t = u * (1.25 + 0.64 * n(i, 12))
        x, y = vx * t, min(f.ground, vy * t + 34 * t * t)
        r = 1 + n(i, 9)
        a = 1 - smooth(0.6, 1, u)
        d.poly([(x - r, y), (x, y - r), (x + r, y + r * 0.72)], p[0], a)
        d.line(x - r, y, x, y - r, p[2], a)
    if glance:
        t = clamp(u * 2)
        d.taper(73 * t, -36 * t, max(0.0, 73 * t - 39), min(0.0, -36 * t + 19), 1.75, p[4], 1 - t)
        f.sparks(0, 0, 28, u, 58, arc=0.86, direction=-0.55, fall=10)
    else:
        f.sparks(0, 0, 30, u, 31, fall=24)
    f.illuminate(0, 0, 55, k * 3)


def slash(f):
    d, p, u = f.front, f.p, f.u
    k = 1 - smooth(0.27, 0.91, u)
    for r, width, delay, strength in ((31, 4.3, 0.058, 0.74), (41, 10, 0.0, 1.0)):
        age = u - delay
        if age < 0 or k <= 0:
            continue
        head, tail = ease(0.05 + age * 3.9), smooth(0.27, 0.9, age)

        def edge(v, inset):
            angle = mix(-2.66, 1.05, mix(tail, head, v))
            thick = (sin(v * pi) ** 0.65) * width * inset * (0.48 + 0.52 * v)
            x, y = polar(angle, r - thick)
            return x * 0.956 + y * 0.19, y * 0.62 - x * 0.31

        for i, inset in enumerate((1.1, 0.84, 0.55, 0.28)):
            points = [edge(j / 48, 0) for j in range(49)]
            points += [edge(j / 48, inset) for j in range(48, -1, -1)]
            d.poly(points, p[i + 1], strength * k)
        tip = edge(1.0, 0)
        f.back.glow(*edge(0.72, 0.4), 35, p[2], 0.64 * k)
        d.star(*tip, 6 * k, p[4], k)
        d.path([edge(j / 24, -0.25) for j in range(3, 17)], p[3], 0.72 * k)
    for i in range(23):
        angle = -2.35 + f.n(i) * 3.29
        x, y = polar(angle, 39 + f.n(i, 1) * 8)
        t = u - (angle + 2.35) * 0.046
        if 0 < t < 0.7:
            dx, dy = polar(angle + pi / 2, 22 * t)
            f.front.line(
                x + dx,
                0.65 * y - x * 0.31 + dy,
                x + dx * 1.31,
                0.65 * y - x * 0.31 + dy * 1.31,
                p[4 - i % 3],
                1 - smooth(0.18, 0.7, t),
            )
    f.sparks(28, 12, 14, u - 0.22, 23, arc=1.8, direction=0.35)
    f.illuminate(17, -9, 59, 2.45 * k)


def muzzle(f):
    b, d, p, u = f.back, f.front, f.p, f.u
    k = 1 - smooth(0.045, 0.29, u)
    for i in range(10):
        t = (u - 0.09 * f.n(i)) * 1.08
        _dust(
            f,
            5 + ease(t * 2) * (8 + 16 * f.n(i, 1)) + f.wind * t * 15,
            -t * (6 + 17 * f.n(i, 2)),
            2.5 + f.n(i, 3) * 3.5,
            t,
            0.6,
        )
    if k:
        b.glow(12, 0, 42, p[2], k)
        for j in range(3):
            s = (1 - j * 0.19) * k
            d.poly(
                [
                    (x * s, y * s)
                    for x, y in (
                        (0, -2),
                        (7, -4),
                        (5, -12),
                        (13, -5),
                        (24, -8),
                        (20, -3),
                        (45, 0),
                        (19, 3),
                        (26, 7),
                        (14, 5),
                        (8, 11),
                        (8, 5),
                        (0, 2),
                    )
                ],
                p[2 + j],
                k,
            )
        d.line(0, 0, 53 * k, 0, p[4], k)
        d.star(7, 0, 9 * k, p[4], k, 0.35)
    # Casing crosses the weapon, tumbles, bounces and loses energy.
    c = u * 1.45
    x = -6 - 20 * c
    y = -2 - 61 * c + (63 + max(0, f.ground)) * c * c
    if y > f.ground:
        y = f.ground - 3 * abs(sin((c - 1.0) * pi * 2.7))
    dx, dy = polar(c * 19, 1.45)
    a = 1 - smooth(0.78, 1, u)
    d.line(x - dx, y - dy, x + dx, y + dy, p[1], a, 2.5)
    d.line(x - dx, y - dy - 1, x + dx, y + dy - 1, p[3], a)
    d.dot(x + dx, y + dy, p[4], a)
    f.sparks(4, 0, 22, u, 49, arc=1.56, fall=13, speed=1.2)
    f.illuminate(8, 0, 67, 5.5 * k + 0.48 * (1 - u) ** 4)


def blood(f):
    d, p, u, n = f.front, f.p, f.u, f.n
    fade = 1 - smooth(0.77, 1, u)
    for i in range(9):
        t = u * 4 - n(i) * 0.27
        if not 0 <= t < 1:
            continue
        dx, dy = polar(-0.94 + n(i, 1) * 1.28, 10 + 28 * n(i, 2))
        head, tail = ease(t * 1.3), ease(max(0.0, t - 0.28))
        d.taper(dx * head, dy * head + 7 * t * t, dx * tail, dy * tail, 1.55 * (1 - t), p[1 + i % 3], 1 - t)
    for i in range(66):
        angle = mix(-1.28, 0.5, n(i, 4))
        vx, vy = polar(angle, 12 + 66 * n(i, 3))
        if i % 5 == 0:
            vx *= -0.41
        t = u * 1.86 - n(i, 6) * 0.12
        if t < 0:
            continue
        ground = max(0.5, f.ground) + (n(i, 5) - 0.5) * 4
        contact = (-vy + sqrt(max(0.0, vy * vy + 440 * ground))) / 220
        if t < contact:
            x, y = vx * t, vy * t + 110 * t * t
            dt = 0.025 + 0.04 * n(i, 8)
            old = max(0.0, t - dt)
            d.line(vx * old, vy * old + 110 * old**2, x, y, p[1 + i % 3], 0.93)
            if i % 4 == 2:
                d.dot(x, y, p[2], 0.96, 1)
        else:
            x, y = vx * contact, ground
            age = t - contact
            d.disc(x, y, 0.4 + 1.9 * n(i, 9), 0.66, tint(p[2], p[0], smooth(0, 0.84, age)), fade)
            if age < 0.17:
                d.dot(x + 11 * age, y - 2 * sin(pi * age / 0.17), p[2], fade)


def movement(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    blink = f.variant == "blink"
    if blink:
        for x, t in ((-59, u * 1.53), (0, (u - 0.27) * 1.37)):
            if not 0 <= t < 1:
                continue
            k = 1 - smooth(0.22, 1, t)
            b.glow(x, -16, 29, p[2], k * 0.88)
            d.star(x, -16, 30 * k, p[4], k, aspect=0.27)
            f.ring(x, 0, 21, t)
            for i in range(62):
                tx = x + (n(i, 1) - 0.5) * 31 * t
                ty = -n(i, 2) * 33 - t * (3 + 11 * n(i, 3))
                d.dot(tx, ty, p[2 + i % 3], k, n(i, 4) * 1.17)
        f.illuminate(0 if u > 0.32 else -59, -14, 42, sin(pi * u) ** 2 * 2.0)
        return
    k = 1 - smooth(0.38, 1, u)
    length = 65 * (0.12 + 0.88 * ease(u * 2.7)) * k
    b.glow(-10, -14, 44, p[2], 0.64 * k, 19)
    for i in range(27):
        t = u * (0.8 + 0.4 * n(i, 2))
        x = -length * (0.21 + n(i, 3))
        y = -n(i, 1) * 30
        lead = mix(x, 6.0, smooth(0.04, 0.64, t))
        b.taper(lead, y, x, y + 1, 1.25 * (1 - t), p[1 + i % 4], k * (0.54 + n(i, 4) * 0.4))
    for i in range(9):
        _dust(f, -15 - length * n(i), -1 - 8 * n(i, 5) * u, 3 + n(i, 6) * 4, u, 0.75)
    d.arc(0, -14, 8, 18, -1.32, 1.21, p[3], k, 1.6, 0.35)
    f.sparks(0, 0, 19, u, 43, arc=0.56, direction=pi + 0.22, fall=6)
    f.illuminate(-12, -9, 52, k * 1.5)


RENDER = {
    "explosion": explosion,
    "impact": impact,
    "slash": slash,
    "muzzle-flash": muzzle,
    "blood": blood,
    "movement": movement,
}
