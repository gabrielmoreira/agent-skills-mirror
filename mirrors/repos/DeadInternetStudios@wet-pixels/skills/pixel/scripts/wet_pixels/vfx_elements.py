"""Heat, arcs, crystal growth and gas. Sprite Fusion MIT notices are bundled with the add-on."""

from math import cos, hypot, pi, sin, tau

from .vfx_ink import ease, mix, polar, smooth


def fire(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    cycle = u * tau
    flicker = 0.84 + 0.12 * sin(cycle * 5) + 0.05 * sin(cycle * 9)
    b.glow(0, -13, 43, p[2], 0.84 * flicker)
    b.glow(0, 0, 29, p[3], 0.94, 6)
    for i in range(13):
        t = (u + n(i, 1)) % 1
        x = (n(i, 2) - 0.5) * 22 + f.wind * 30 * t + 5 * sin(i + cycle * 2)
        b.disc(x, -19 - 38 * t, 3 + 7 * t, 3 + 6 * t, (117, 84, 105), sin(pi * t) ** 2 * 0.23)
    # A flame is a stack of curved, tapered ribbons. Thinner hot ribbons
    # occupy the roots. Advection carries detached tips and coals away.
    for band, depth in enumerate((1.0, 0.81, 0.59, 0.34)):
        for i in range(12):
            root = (i - 5.5) * 2.22
            t = cycle * (3 + i % 3) + i * 2.7 + n(i) * 1.3
            length = (14 + 17 * (1 - abs(root) / 14)) * (1 + 0.26 * sin(t) + 0.14 * sin(2 * t))
            width = (2.9 + 1.65 * n(i, 7)) * (1 - band * 0.145)
            left, right = [], []
            for j in range(13):
                v = j / 12
                height = length * depth * v
                center = root + f.wind * height * 0.52
                center += (0.65 + v * 1.6) * sin(t - height * 0.23) + 0.71 * sin(height * 0.46 - t)
                r = width * (1 - v**1.42) * (0.91 + 0.24 * cos(height * 0.41 - t))
                left.append((center - r, -height))
                right.append((center + r, -height))
            plane = b if i % 3 == 0 else d
            plane.poly(left + right[::-1], p[band + 1], 0.96)
    for i in range(25):
        t = (u * (1 + i % 2) + n(i, 8)) % 1
        x = (n(i, 9) - 0.5) * 29 + sin(cycle * 3 + i * 8) * 3 + f.wind * t * 24
        y = -8 - t * (23 + 33 * n(i, 10))
        d.line(x, y, x - f.wind, y + 1.6 * (1 - t), p[3 + i % 2], sin(t * pi) ** 0.66)
    f.illuminate(0, -16, 65, 2.82 * flicker)


def bolt(f, start, end, seed, amount, *, branch=True, width=1.0):
    """Split a channel recursively. Branches keep their roots through a return stroke."""
    if amount <= 0:
        return
    n, p, b, d = f.n, f.p, f.back, f.front
    dx, dy = end[0] - start[0], end[1] - start[1]
    length = max(1.0, hypot(dx, dy))
    ux, uy = -dy / length, dx / length
    pts = [start, end]
    for depth in range(5 if length > 38 else 3):
        path = []
        for j, (a, c) in enumerate(zip(pts, pts[1:])):
            offset = (n(seed + j + depth * 47, 21) - 0.5) * length * 0.31 * (0.56**depth)
            path.append(a)
            path.append(((a[0] + c[0]) * 0.5 + ux * offset, (a[1] + c[1]) * 0.5 + uy * offset))
        pts = [*path, pts[-1]]
    if branch:
        for i in range(5):
            pos = pts[round((0.13 + i * 0.156) * (len(pts) - 1))]
            side = (1 if i % 2 else -1) * (0.08 + 0.17 * n(seed + i, 23)) * length
            dest = (pos[0] + dx * 0.16 + ux * side, pos[1] + dy * 0.16 + uy * side)
            bolt(f, pos, dest, seed + 721 + i * 83, amount * 0.73, branch=False, width=0.48)
    b.path(pts, p[1], 0.41 * amount, 8 * width)
    b.path(pts, p[2], 0.67 * amount, 4.5 * width)
    d.path(pts, p[3], 0.95 * amount, 2.3 * width)
    d.path(pts, p[4], amount, max(0.6, width))


def lightning(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    if f.variant == "impact":
        k = 1 - smooth(0.16, 0.79, u)
        for i in range(8):
            dx, dy = polar(tau * (i + n(i) * 0.27) / 8, ease(u * 5) * (13 + 29 * n(i, 1)))
            bolt(f, (0, 0), (dx, dy), i * 37 + int(u * 10), k, branch=False)
        b.glow(0, 0, 44, p[2], k)
        d.star(0, 0, 22 * k, p[4], k)
        f.ring(0, 0, 37, u)
        f.sparks(0, 0, 26, u, 39)
    elif f.variant == "crackle":
        k = smooth(0, 0.1, u) * (1 - smooth(0.78, 1, u))
        for i in range(6):
            a = tau * (i / 6 + u * 0.85)
            x, y = polar(a, 16 + 5 * n(i))
            tx, ty = polar(a + 0.81, 19)
            bolt(f, (x, y - 18), (tx, ty - 18), int(u * 16) * 58 + i * 19, k, branch=False, width=0.63)
        b.glow(0, -17, 35, p[2], k * 0.6)
    elif f.variant == "arc":
        k = smooth(0, 0.06, u) * (1 - smooth(0.72, 1, u))
        for i in range(2):
            bolt(
                f,
                (0, 0),
                f.to,
                i * 171 + int(u * 12) * 13,
                k * (1 - 0.46 * i),
                branch=i == 0,
                width=1.2 - 0.6 * i,
            )
        for center in ((0, 0), f.to):
            b.glow(*center, 24, p[2], k)
            d.star(*center, 8, p[4], k)
        f.sparks(*f.to, 21, u - 0.045, 30)
    else:
        strike = max(0.0, u - 0.17)
        k = (0.84 + 0.15 * cos(strike * 31)) * (1 - smooth(0.4, 0.75, u))
        y = max(-640, min(-24, f.top - 2))
        end = mix(y, 0, smooth(0, 0.17, u))
        for i in range(12):
            x = (i - 5.5) * 8
            b.glow(x, y + 5, 23, p[1 + i % 2], k * 0.48, 14)
        bolt(f, (12, y), (0, end), int(strike * 6) * 14, k, width=1.65)
        if strike:
            b.glow(0, -3, 55, p[2], k)
            d.star(0, -3, 24 * k, p[4], k, aspect=1.6)
            f.ring(0, 0, 48, strike * 1.45)
            f.sparks(0, 0, 38, strike, 48, arc=pi, direction=-pi / 2, fall=38, speed=1.14)
        else:
            d.star(0, end, 6, p[4])
    f.illuminate(0, -15, 97, 3.75 * k)


def _crystal(f, d, x, y, reach, angle, r, k, flick):
    if reach < 0.45 or k <= 0.01:
        return
    p = f.p
    a, b = sin(angle), -cos(angle)

    def coords(u, v):
        return x + a * u * reach - b * v * r, y + b * u * reach + a * v * r

    tip, mid = coords(1, 0), coords(0.61, 0.15)
    left, right, base = coords(0.58, -1), coords(0.7, 0.8), coords(-0.08, 0.04)
    d.poly([coords(0, -0.75), left, tip, right, coords(0, 0.75)], p[0], k)
    d.poly([coords(0.02, -0.68), left, mid, base], p[1], k)
    d.poly([base, mid, right, coords(0.03, 0.62)], p[2], k)
    d.poly([tip, left, mid], p[3], k)
    d.poly([tip, mid, right], p[4], k)
    d.line(*coords(0.13, -0.37), *coords(0.68, 0.55), p[3], 0.67 * k)
    d.path([left, tip, right], p[4], k)
    if flick > 0.53:
        d.star(*tip, 5 * flick, p[4], k)


def ice(f):
    b, d, p, u, n, v = f.back, f.front, f.p, f.u, f.n, f.variant
    k = 1 - smooth(0.68, 1, u)
    if v == "nova":
        radius = ease((u - 0.1) * 2.6)
        f.ring(0, 0, 72, max(0.01, (u - 0.07) * 1.85), aspect=0.27)
        for i in range(24):
            ang = tau * i / 24
            x, y = polar(ang, (32 + 22 * n(i)) * radius)
            h = (9 + n(i, 1) * 18) * smooth(0.09, 0.31, u) * k
            _crystal(f, b if y < 0 else d, x, y * 0.24, h, cos(ang) * 0.69, h * 0.19, k, n(i, 3))
        b.glow(0, -16, 46, p[2], k)
        d.star(0, -16, (1 - radius) * 22, p[4])
        f.sparks(0, -13, 32, u - 0.12, 57, fall=25)
    elif v == "shatter":
        k = 1 - smooth(0.12, 0.29, u)
        d.poly([(-16, 0), (-19, -38), (13, -43), (19, -33), (17, 0)], p[1], k)
        d.poly([(-15, -1), (-17, -36), (11, -41), (7, -5)], p[2], k * 0.92)
        d.path([(-17, -36), (-5, -24), (-9, -16), (1, -12), (0, 0)], p[4], k)
        d.path([(-7, -22), (10, -30), (16, -39)], p[3], k)
        d.line(-15, -28, 1, -39, p[4], k, 2)
        f.ring(0, 0, 51, (u - 0.18) * 1.45)
    else:
        spikes = v == "spikes"
        for i in range(7 if spikes else 10):
            t = u - i * 0.048 if spikes else u - n(i) * 0.19
            x = i * 13 if spikes else (n(i, 1) - 0.5) * 34
            h = (20 + 28 * n(i, 2)) * ease(t * 7.7) * (1 - smooth(0.71, 1, u))
            if t <= 0:
                continue
            angle = 0.16 + n(i, 6) * 0.18 if spikes else x * 0.041
            if v == "freeze":
                h *= 0.8
                angle *= 0.38
            col = b if i % 2 == 0 or v == "freeze" else d
            b.glow(x, -4, 17, p[2], k * 0.62, 9)
            _crystal(f, col, x, 0, h, angle, h * 0.21, k, 0.5 + 0.5 * sin(u * 19 + i))
            d.line(x - 9, 0, x + 8, 0, p[3], k * 0.72, 2)
            f.sparks(x, 0, 7, t, 14, direction=-pi / 2, arc=2.4, speed=3.0, fall=16)
    if v in ("shatter", "freeze", "crystals"):
        start = 0.18 if v == "shatter" else 0.69
        t = (u - start) / (1 - start)
        if t > 0:
            for i in range(36):
                dx, dy = polar(-pi * n(i), (19 + n(i, 4) * 42))
                x = dx * ease(t)
                y = min(0, -15 + dy * ease(t) + 86 * t * t)
                _crystal(
                    f,
                    d,
                    x,
                    y,
                    3 + 7 * n(i, 5),
                    i + t * (13 + n(i, 9) * 8),
                    1.9,
                    1 - smooth(0.51, 1, t),
                    n(i, 6),
                )
    f.illuminate(27 if v == "spikes" else 0, -10, 68, 1.8 * (1 - u) ** 0.75)


def poison(f):
    b, d, p, u, n, v = f.back, f.front, f.p, f.u, f.n, f.variant
    k = 1 - smooth(0.67, 1, u)
    if v == "cloud" and u < 0.16:
        t = u / 0.16
        x, y = -41 * (1 - t), -12 * (1 - t) - 29 * sin(t * pi)
        b.glow(x, y, 12, p[2])
        d.disc(x, y, 4, 4, p[0])
        d.disc(x, y, 3, 3, p[2])
        d.dot(x - 1, y - 1, p[4])
        d.line(x + 2, y - 2, x + 5, y - 5, p[3], 1, 2)
        return
    start = 0.16 if v == "cloud" else 0
    age = u - start
    size = 39 if v == "puddle" else 17 if v == "aura" else 32
    r = size * ease(age * 5.7)
    b.glow(0, -5, r + 22, p[2], k * 0.51, 26)
    d.disc(0, 0, r, r * 0.15, p[0], k * 0.95)
    d.disc(0, -1, r * 0.97, r * 0.125, p[1], k)
    d.arc(0, -1, r * 0.96, r * 0.125, 0.1, pi, p[3], k)
    for i in range(25):
        t = (age * (1 + i % 2) + n(i)) % 1
        x = (n(i, 2) - 0.5) * r * 1.81 + f.wind * t * 18 + sin(i + u * 7) * 3
        y = -t * (12 + 26 * n(i, 3)) - (9 if v == "aura" else 0)
        if v != "puddle":
            s = (7 + n(i, 4) * 10) * sin(t * pi) ** 0.6 * ease(age * 8)
            if v == "aura":
                s *= 0.49
            cloud = b if i % 4 or v == "aura" else d
            cloud.disc(x, y, s, s * 0.78, p[1], 0.77 * k)
            cloud.disc(x - 1, y - 2, s * 0.84, s * 0.64, p[2], 0.57 * k)
            cloud.arc(x - 1, y - 2, s * 0.8, s * 0.64, pi * 1.12, pi * 1.69, p[3], 0.68 * k)
        else:
            y *= 0.39
        j = i % 4
        alpha = k * sin(t * pi)
        d.disc(x, y, 1 + j * 0.53, 1 + j * 0.6, p[0], alpha * 0.75)
        d.disc(x, y, 1 + j * 0.53, 1 + j * 0.6, p[3], alpha, outline=True)
        d.dot(x - 1, y - 1, p[4], alpha)
    if v == "cloud":
        f.sparks(0, 0, 25, age, 36, direction=-pi / 2, arc=pi, speed=2.4)
    f.illuminate(0, -9, 53, k * 1.55)


RENDER = {"fire": fire, "lightning": lightning, "ice": ice, "poison": poison}
