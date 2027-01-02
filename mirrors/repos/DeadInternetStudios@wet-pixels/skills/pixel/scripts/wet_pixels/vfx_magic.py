"""Field effects. Sprite Fusion MIT notices are bundled with the add-on."""

from math import atan2, cos, exp, hypot, pi, sin, tau

from .vfx_elements import bolt
from .vfx_ink import clamp, ease, mix, polar, smooth, tint


def _orb(f, x, y, radius, k, spin):
    b, d, p = f.back, f.front, f.p
    if radius < 0.2 or k < 0.001:
        return
    b.glow(x, y, 3.5 * radius, p[2], 0.88 * k)
    for i, size in enumerate((1.05, 0.96, 0.82, 0.68, 0.47)):
        d.disc(x, y - radius * 0.034 * i, radius * size, radius * size, p[i], k)
    for i in range(4):
        a = i * pi / 2 + spin
        d.arc(x, y, radius * 1.39, radius * 0.86, a, a + 1.24, p[3 + i % 2], k, tilt=-0.36)
        dx, dy = polar(a, radius * 1.27)
        d.star(x + dx, y + dy, radius * 0.33, p[4], k)
    d.star(x, y, radius * 1.6, p[4], k, turn=0.28, aspect=0.94)


def energy(f):
    b, d, p, u, v, n = f.back, f.front, f.p, f.u, f.variant, f.n
    k = 1 - smooth(0.73, 1, u)
    x, y = f.to
    if v in ("charge", "orb"):
        r = 16 * (ease(u * 1.48) if v == "charge" else 0.85 + 0.08 * cos(u * tau * 4)) * k
        if v == "orb":
            y = sin(u * tau) * 4
            for i in range(4):
                dx, dy = polar(tau * (i / 4 + u), 23 + n(i) * 13)
                bolt(f, (0, y), (dx, y + dy), i * 156 + int(u * 10), k * 0.85, branch=False, width=0.6)
        else:
            y = 0
            for i in range(40):
                t = (u * 2 + n(i)) % 1
                angle = tau * n(i, 1) + t * t * 0.81
                rx, ry = polar(angle, r + (1 - t) ** 2 * 39)
                d.line(rx, ry, rx * 1.16, ry * 1.16, p[2 + i % 3], sin(t * pi) * k)
            d.arc(0, 0, 38 * (1 - u), 38 * (1 - u), 0.3 + u * 5, 5.2 + u * 5, p[3], k * 0.67)
        _orb(f, 0, y, r, k, u * tau)
        f.illuminate(0, y, 80, r * 0.22)
    elif v == "beam":
        q = ease((u - 0.17) * 8.0)
        radius = (8 + 0.67 * sin(u * tau * 9)) * k
        _orb(f, 0, 0, 11 * ease(u * 5.0) * k, k, u * tau)
        if q > 0 and k > 0:
            length = max(1.0, hypot(x, y))
            nx, ny = -y / length, x / length
            for j in range(16):
                a = (j / 15) * q
                b.glow(x * a, y * a, 23, p[1], 0.64 * k)
            for i, width in enumerate((2.25, 1.65, 1.1, 0.61)):
                d.line(0, 0, x * q, y * q, p[i + 1], (0.55 + 0.15 * i) * k, max(1.0, width * radius))
            for i in range(12):
                t = (n(i, 2) + u * 2.0) % 1
                h = (1 if i % 2 else -1) * (radius + n(i, 1) * 7)
                tail = max(0.0, t - 0.17) * q
                a = t * q
                d.taper(
                    x * a + nx * h,
                    y * a + ny * h,
                    x * tail + nx * h,
                    y * tail + ny * h,
                    0.74,
                    p[2 + i % 3],
                    k * sin(t * pi),
                )
            for j in range(3):
                t = (j / 3 + u * 3) % 1
                dx, dy = x * t * q, y * t * q
                d.arc(dx, dy, 3, 13, -0.83, pi + 0.55, p[3], sin(t * pi) * k, tilt=atan2(y, x))
            d.star(x * q, y * q, 22 * k, p[4], k)
            f.sparks(x, y, 28, u - 0.27, 35, fall=28)
        f.illuminate(x * q * 0.56, y * q * 0.56, max(63.0, hypot(x, y) * 0.78), k * (1 + 3.1 * q))
    else:
        t = clamp((u - 0.17) / 0.54)
        tx, ty = x * t, y * t
        if 0 < t < 1:
            tail = max(0.0, t - 0.36)
            d.taper(tx, ty, x * tail, y * tail, 5.4, p[1], k)
            d.taper(tx, ty, x * tail, y * tail, 2.3, p[3], k)
        _orb(f, tx, ty, (5 + 2 * cos(t * tau)) * k, k, u * 8)
        f.sparks(x, y, 22, u - 0.69, 26, speed=3.0, fall=12)
        f.illuminate(tx, ty, 49, 2.4 * k)


def shield(f):
    """Project a honeycomb onto a hemisphere. Each broken plate keeps its own momentum."""
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    radius = 30.0
    k = ease(u * 5.2) * (1 - smooth(0.72, 0.96, u))
    b.glow(0, -17, 44, p[2], k * 0.52)
    # A slow pulse travels from each hit across the geodesic cells.
    hits = ((0.32, 24.0, -28.0), (0.56, -17.0, -38.0), (0.71, 18.0, -17.0))
    b.disc(0, -15, radius * k, radius * k, p[1], 0.18 * k)
    for row in range(-4, 3):
        for column in range(-5, 6):
            i = (row + 5) * 11 + column
            x, y = column * 7.8 + (row % 2) * 3.9, row * 6.75
            r = hypot(x, y)
            if r > 32 or y > 16:
                continue

            # Map the flat lattice to the facing half of the dome.
            def project(xp, yp):
                a = hypot(xp, yp) / 35
                scale = sin(min(1.0, a) * pi * 0.5) / max(0.001, a) * radius / 35
                return xp * scale, min(0.0, yp * scale - 15)

            cx, cy = project(x, y)
            appear = ease((u - 0.105 * (-cy / 45) - n(i) * 0.047) * 11)
            shatter = clamp((u - 0.715 - 0.12 * n(i, 1)) / 0.17)
            if appear <= 0.01 or shatter >= 1:
                continue
            ring = 0.0
            for when, hx, hy in hits:
                age = u - when
                if 0 < age < 0.24:
                    ring += exp(-(((hypot(cx - hx, cy - hy) - age * 267) / 9) ** 2)) * (1 - age / 0.24)
            alpha = appear * (1 - shatter)
            pts = []
            for j in range(6):
                dx, dy = polar((j + 0.5) * pi / 3, 4.47)
                px, py = project(x + dx, y + dy)
                a = shatter * (n(i, 3) - 0.5) * 7
                vx, vy = px - cx, py - cy
                sx = cx * (1 + 0.62 * shatter) + (vx * cos(a) - vy * sin(a)) * appear
                sy = (
                    cy
                    + (vx * sin(a) + vy * cos(a)) * appear
                    - shatter * (18 * n(i, 2) + 4)
                    + 35 * shatter**2
                )
                pts.append((sx, sy))
            edge = (r / 32) ** 3
            d.poly(pts, p[3] if ring > 0.24 else p[2], alpha * (0.036 + 0.22 * edge + 0.54 * ring))
            d.path([*pts, pts[0]], p[4] if ring > 0.24 else p[3], alpha * (0.18 + 0.58 * edge + ring))
            if shatter:
                d.line(*pts[0], *pts[1], p[4], 1 - shatter)
    if k > 0:
        d.arc(0, -15, radius, radius, pi - 0.51, tau + 0.51, p[3], k, 1.7)
        d.arc(0, -15, radius - 2, radius - 2, pi + 0.2, pi * 1.37, p[4], k)
        d.arc(0, 0, 26, 5, 0, pi, p[3], k)
        b.arc(0, 0, 26, 5, pi, tau, p[3], k)
    heat = 0.0
    for when, x, y in hits:
        t = (u - when) * 5
        if 0 < t < 1:
            heat = max(heat, 1 - t)
            d.star(x, y, 12 * (1 - t), p[4], 1 - t)
            b.glow(x, y, 24, p[3], 1 - t)
            f.sparks(x, y, 11, t, 24, fall=13)
    f.illuminate(0, -19, 58, k * (1.15 + 1.6 * heat))


def black_hole(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    k = ease(u * 6) * (1 - smooth(0.76, 0.93, u))
    radius = 16 * k * (1 + 0.035 * sin(12 * pi * u))
    # Matter falls in on spirals with increasing angular speed. The rear
    # image of the disk folds over the photon ring and the nearer one crosses it.
    if radius > 0.1:
        b.glow(0, 0, 66 * k, p[1], 0.91 * k)
        b.disc(0, 0, radius * 1.69, radius * 1.5, (10, 5, 27), 0.62 * k)
        for i in range(98):
            t = (u * (1 + i % 3) + n(i)) % 1
            r = radius + 4 + (1 - t) ** 1.43 * (18 + 43 * n(i, 1))
            a = tau * (n(i, 2) + 0.38 * t + 0.9 * t**4)
            x, y = polar(a, r)
            alpha = k * (0.4 + 0.59 * sin(t * pi))
            b.line(x, y * 0.7, x - y * 0.083, (y + x * 0.083) * 0.7, p[i % 4], alpha, 1 + n(i, 3))
        for i in range(12):
            r = radius * (1.07 + i * 0.062)
            color = tint(p[4], p[1], i / 12)
            b.arc(0, 0, r * 1.14, r, pi - 0.18, tau + 0.26, color, k * (1 - i / 15), tilt=-0.24)
            b.arc(0, 0, r * 1.13, r * 0.83, 0.31, pi - 0.23, color, k * (1 - i / 13) * 0.53, tilt=-0.24)
        d.disc(0, 0, radius + 1, radius + 1, p[4], k)
        d.disc(0, 0, radius, radius, (6, 3, 17), k)
        # Disk arcs are sorted so the bright approaching limb survives.
        for band in range(19, -1, -1):
            r = radius * (1.14 + band * 0.115)
            color = tint(p[4], p[1], (band / 20) ** 0.7)
            for j in range(3):
                a = ((u * (1 + 5 / (1 + band)) + n(band, j + 4)) * tau) % tau
                stop = a + 0.78 + n(band, j + 8) * 1.5
                for segment in range(2):
                    start = max(segment * pi, a)
                    end = min((segment + 1) * pi, stop)
                    layer = b if segment else d
                    if end > start:
                        layer.arc(
                            0,
                            0,
                            r,
                            r * 0.18,
                            start,
                            end,
                            color,
                            k * (1 - band * 0.027),
                            width=1.5,
                            tilt=-0.28,
                        )
                if stop > tau:
                    d.arc(0, 0, r, r * 0.18, 0, stop - tau, color, k, tilt=-0.28)
        d.arc(0, 0, radius, radius, pi * 1.23, pi * 1.85, p[3], k)
    if u > 0.81:
        t = (u - 0.81) / 0.19
        flash = sin(pi * t) ** 2
        d.star(0, 0, 24 * flash, p[4], flash, -0.28, aspect=3.1)
        f.sparks(0, 0, 38, t - 0.17, 57, fall=5.0, speed=1.28)
    f.illuminate(0, 0, 88, k * 2.7)


def holy_light(f):
    b, d, p, u, n = f.back, f.front, f.p, f.u, f.n
    smite = f.variant == "smite"
    k = smooth(0.015, 0.14, u) * (1 - smooth(0.25 if smite else 0.68, 0.59 if smite else 0.96, u))
    height = min(-35.0, f.top - 6)
    y = mix(height, 0, ease(u * 5))
    width = k * (8 if smite else 17)
    if width > 0.1:
        b.glow(0, height * 0.43, width * 3.2, p[2], k * 0.96, abs(height) * 0.88)
        for j in range(4):
            w = width * (1.44 - j * 0.35)
            b.poly(
                [(-w * 1.22, height), (w * 1.22, height), (w, y), (-w, y)], p[j + 1], (0.35 + j * 0.21) * k
            )
        b.glow(0, y, 45, p[3], k)
        for i in range(19):
            x = (n(i) - 0.5) * width * 3.1
            t = (u * 3 + n(i, 1)) % 1
            b.line(x, height * t, x, height * t - 13 - n(i, 3) * 27, p[4], k * 0.67)
        d.star(0, y, 20 * k, p[4], k, aspect=1.72)
        for i in range(3):
            r = (17 + 6 * i) * k
            alt = -41 - 6 * i + sin(u * tau * 2 + i) * 1.5
            d.arc(0, alt, r, r * 0.17, 0, pi, p[3 + i % 2], k * 0.92)
            b.arc(0, alt, r, r * 0.17, pi, tau, p[4], k)
    for i in range(46):
        t = (u - 0.09 - n(i, 2) * 0.34) / 0.51
        if not 0 < t < 1:
            continue
        x = (n(i) - 0.5) * 69 + sin(u * 14 + i) * 3
        y = -t * (14 + n(i, 1) * 74)
        a = sin(pi * t)
        if i % 4 == 0:
            d.star(x, y, 4.2 * a, p[4], a)
        else:
            d.line(x, y, x, y + 2, p[3], a)
    f.ring(0, 0, 62, (u - 0.12) * 2, aspect=0.18)
    f.ring(0, 0, 45, (u - 0.22) * 1.59, aspect=0.17)
    f.illuminate(0, -23, 112, k * 4.4)


RENDER = {"energy": energy, "shield": shield, "black-hole": black_hole, "holy-light": holy_light}
