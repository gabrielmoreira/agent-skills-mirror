"""Depth-separated, looping weather. Sprite Fusion MIT notices are bundled with the add-on."""

from math import cos, pi, sin, tau

from .vfx_ink import mix, polar, smooth, tint


def _span(f):
    return -f.x / f.scale, f.size[0] / f.scale, f.size[1] / f.scale


def _count(f, nominal):
    # Bound a field independently of its pixel size. A larger area gets
    # more motes without allowing a tiny scale to allocate millions.
    return max(3, min(1600, round(nominal * f.size[0] * f.size[1] / (192 * 128 * f.scale))))


def rain(f):
    left, width, h = _span(f)
    p, n, u = f.p, f.n, f.u
    for i in range(_count(f, 130)):
        z = n(i, 1)
        close = z > 0.54
        d = f.front if close else f.back
        t = (u * (3 + i % 3) + n(i)) % 1
        floor = (n(i, 2) - 0.35) * h * 0.26
        x = n(i, 3) * width
        # The splash, ring and airborne drop share one landing site.
        if t < 0.76:
            y = mix(f.top - 9, floor, t / 0.76)
            shear = 0.14 + f.wind * 0.54
            rx = left + (x - (floor - y) * shear) % width
            length = 2.8 + 6 * z
            d.line(rx, y, rx - shear * length, y - length, p[2], 0.14 + 0.4 * z)
            d.dot(rx, y, p[3], 0.44 + 0.44 * z)
        elif i % 3:
            q = (t - 0.76) / 0.24
            sx = left + x
            a = (1 - q) * (0.47 + 0.53 * z)
            r = q * 5.2
            d.disc(sx, floor, r, r * 0.32, p[3], a * 0.7, outline=True)
            if q < 0.71:
                for s in (-1, 1):
                    d.dot(sx + s * r, floor - sin(q * pi * 1.41) * (1 + 2 * z), p[4], a)
    for i in range(7):
        x = left + width * (n(i, 8) + 0.06 * sin(tau * u + i)) % width
        f.back.glow(x, -3 + sin(tau * u + i), 32, p[2], 0.18, 8)


def snow(f):
    left, width, height = _span(f)
    p, n, u = f.p, f.n, f.u
    for i in range(_count(f, 116)):
        z = n(i, 1)
        d = f.front if z > 0.61 else f.back
        t = (u * (1 + i % 2) + n(i)) % 1
        breeze = tau * t + n(i, 2) * tau
        x = (
            left
            + (width * n(i, 3) + t * height * f.wind * 0.7 + sin(breeze * 2) * 4 + sin(breeze) * 6) % width
        )
        floor = (n(i, 5) - 0.28) * height * 0.2
        y = mix(f.top - 4, floor, smooth(-0.25, 1.0, min(1.0, t / 0.85) * 1.25 - 0.25))
        a = (0.5 + z * 0.5) * (1 - smooth(0.86, 1, t))
        if z > 0.9:
            d.star(x, y, 2.0, p[4], a, turn=breeze * 0.5)
            d.dot(x, y, p[4], a)
        elif z > 0.72:
            d.line(x, y, x + 1, y + 1, p[3], a)
        else:
            d.dot(x, y, p[2 + i % 3], a)
    # Persistent flecks and wind-sculpted banks behind the contact line.
    for i in range(min(512, max(4, round(width / 5)))):
        x = left + width * n(i, 6)
        r = 3 + 7 * n(i, 8)
        y = 2 + sin(x * 0.14) * 1.4
        f.back.disc(x, y, r, r * 0.23, p[1], 0.45)
        f.back.arc(x, y, r, r * 0.26, pi, tau, p[3], 0.72)


def fog(f):
    left, width, _ = _span(f)
    p, n, u = f.p, f.n, f.u
    # Individual contour banks pass one another at independent depths.
    for layer in range(5):
        d = f.front if layer >= 3 else f.back
        pitch = 55 - 4 * layer
        count = max(4, min(96, round(width / (pitch * 0.89))))
        drift = (1 if f.wind >= 0 else -1) * (1 + layer // 3)
        for i in range(count):
            j = layer * 127 + i
            t = (i / count + drift * u + 0.13 * n(j)) % 1
            r = pitch * (1 + n(j, 2) * 0.79)
            y = -24 + layer * 7 + 6 * n(j, 3) + 4 * sin(u * tau + j)
            color = tint(p[1], p[3], 0.17 + 0.34 * n(j, 1))
            for x in (left + width * t, left + width * (t - 1), left + width * (t + 1)):
                if x < left - r or x > left + width + r:
                    continue
                d.glow(x, y, r, color, 0.30 if layer < 3 else 0.22, r * (0.19 + 0.13 * n(j, 4)))
        for i in range(count * 2):
            j = layer * 37 + i
            x = left + ((n(j, 4) + u * drift) % 1) * width
            y = -22 + layer * 7 + 7 * cos(u * tau + j)
            d.glow(x + 3, y, 15, p[3], 0.14 * abs(sin(tau * u + i)), 1.5)


def embers(f):
    left, width, h = _span(f)
    p, n, u = f.p, f.n, f.u
    for i in range(_count(f, 83)):
        z = n(i, 1)
        t = (u * (1 + i % 2) + n(i)) % 1
        phase = tau * (t + n(i, 2))
        d = f.back if z < 0.7 else f.front
        a = sin(t * pi) ** 0.54 * (0.7 + 0.3 * sin(phase * 4) ** 2)
        x = left + (n(i, 3) * width + 11 * sin(phase) + 5 * sin(phase * 3) + f.wind * t * h * 0.67) % width
        y = h * 0.18 - t * h * 1.03 + 4 * sin(phase)
        if i % 7 == 0:
            d.line(x, y, x + cos(phase) * 2, y + sin(phase) * 2, (117, 92, 109), a)
        else:
            color = p[3 if t < 0.58 else 2]
            if z > 0.71:
                d.glow(x, y, 6, p[2], a * 0.73)
                d.line(x, y, x - sin(phase), y + 2.0, color, a)
            d.dot(x, y, p[4] if z > 0.86 else color, a)
    for i in range(6):
        x = left + width * (i + 0.5) / 6
        f.back.glow(x, 6, 43, p[1], 0.33 + 0.11 * cos(i + u * tau * 2), 24)


def fireflies(f):
    left, width, h = _span(f)
    p, n, u = f.p, f.n, f.u
    # Neighbouring groups answer one another, with independent wing beats.
    for i in range(_count(f, 31)):
        z = n(i, 2)
        t = u * tau
        phase = t * (1 + i % 2) + n(i, 3) * tau
        x = left + (width * n(i) + cos(phase) * 11 + 4 * cos(t * 3 + i) + f.wind * 12 * sin(t)) % width
        y = -(6 + n(i, 1) * h * 0.55) + sin(phase * 2) * 4 + cos(t + i * 4) * 6
        d = f.front if z > 0.57 else f.back
        k = (0.5 + 0.5 * cos(t * (1 + i % 3) + n(i, 6) * 2.1 + i % 5)) ** 3
        glow = 0.12 + 0.86 * k
        d.glow(x, y, 5 + z * 9, p[2], glow * 0.76)
        if z > 0.74 and k > 0.3:
            d.line(x - 1, y + sin(t * 12), x + 1, y + sin(t * 12), p[3], k)
        d.dot(x, y, p[4] if k > 0.5 else p[3], 0.46 + 0.54 * k, z * 0.74)
    for i in range(min(520, round(width * 0.44))):
        x = left + width * n(i, 17)
        h = 2 + 7 * n(i, 18)
        lean = h * (f.wind * 0.61 + 0.29 * sin(x * 0.05 + u * tau))
        f.back.line(x, 2, x + lean, 2 - h, p[0], 0.7)
        f.back.dot(x + lean, 2 - h, p[1], 0.62)


def leaves(f):
    left, width, h = _span(f)
    p, n, u = f.p, f.n, f.u
    for i in range(_count(f, 29)):
        t = (u + n(i)) % 1
        z = n(i, 3)
        d = f.front if z > 0.62 else f.back
        arc = min(1.0, t / 0.81)
        phase = tau * (arc * (2 + i % 2) + n(i, 1))
        x = left + (width * n(i, 2) + sin(phase) * 16 + f.wind * arc * h * 0.61) % width
        y = mix(f.top - 7, (z - 0.5) * 18, arc) + sin(2 * phase) * 3 * (1 - arc)
        angle = cos(phase) * 1.2 * (1 - smooth(0.65, 0.82, t))
        length = (1.7 + z * 2.7) * (0.6 + 0.4 * abs(cos(phase * 2)))
        dx, dy = polar(angle, length)
        r = (0.2 + 0.37 * z) * sin(phase * 2 + 0.17) if t < 0.79 else 0.36
        a = 1 - smooth(0.86, 1, t)
        d.poly(
            [(x - dx, y - dy), (x + dy * r, y - dx * r), (x + dx, y + dy), (x - dy * r, y + dx * r)],
            p[1 + i % 3],
            a,
        )
        d.line(x - dx * 0.79, y - dy * 0.79, x + 0.24 * dx, y + 0.24 * dy, p[3 + i % 2], a)
        d.dot(x - dx, y - dy, p[0], a)
    for i in range(min(512, round(width * 0.21))):
        x, y = left + width * n(i, 6), (n(i, 7) - 0.38) * 12
        f.back.line(x, y, x + n(i, 9) * 3, y - n(i, 8), p[1 + i % 3], 0.87)


def bubbles(f):
    left, width, height = _span(f)
    p, n, u = f.p, f.n, f.u
    surface = f.top + 6
    for i in range(7):
        x = left + width * (i + 0.5) / 7
        f.back.glow(x, surface, 32, p[2], 0.43 + 0.18 * sin(u * tau + i), 20)
        f.back.taper(
            x,
            surface,
            x - height * 0.31,
            height * 0.14,
            6 + 7 * sin(i) ** 2,
            p[2],
            0.082 + 0.033 * sin(tau * u + i),
        )
    for i in range(_count(f, 45)):
        z = n(i, 3)
        t = (u * (1 + i % 2) + n(i, 1)) % 1
        arc = min(1.0, t / 0.91)
        phase = tau * (arc * 3 + n(i, 4))
        d = f.front if z > 0.52 else f.back
        x = left + width * (0.16 + (i % 3) * 0.338) + 7 * sin(phase) + (0.25 + arc) * 19 * (n(i) - 0.5)
        y = mix(height * 0.16, surface, arc)
        r = (0.8 + z**3 * 3.64) * (0.79 + 0.42 * arc) * (1 + 0.091 * sin(phase * 2))
        if t > 0.91:
            d.disc(x, surface, r + 67 * (t - 0.91), 1.4, p[3], (1 - t) * 8, outline=True)
            continue
        d.disc(x, y, r, r, p[0], 0.24)
        d.disc(x, y, r, r, p[2], 0.8, outline=True)
        d.arc(x, y, r, r, 3.48, 4.86, p[4], 0.92)
        d.dot(x + r * 0.51, y + r * 0.53, p[3], 0.81)
    for i in range(min(2048, round(width / 3) + 1)):
        x = left + i * 3
        y = surface + sin(x * 0.22 + u * tau * 2) + 0.43 * cos(x * 0.61 + u * tau)
        f.front.line(x, y, x + 3, y, p[3 + i % 2], 0.65 + 0.21 * sin(x * 0.7 + u * tau))


RENDER = {
    "rain": rain,
    "snow": snow,
    "fog": fog,
    "embers": embers,
    "fireflies": fireflies,
    "falling-leaves": leaves,
    "bubbles": bubbles,
}
