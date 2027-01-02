"""Arc-length catenaries for a cord bearing any number of point loads.

Uniform cord mass per unit length is one. Each additional weight is
specified as an equivalent length of cord, and stays at its material
coordinate even when the supports or direction of gravity change.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import asinh, atanh, fsum, hypot, isfinite, sqrt

Point = tuple[float, float, float]


def _xyz(value) -> Point:
    a, b, c = map(float, value)
    if not all(map(isfinite, (a, b, c))):
        raise ValueError("Supply finite xyz coordinates")
    return a, b, c


def _span(h, a, b, distance):
    # The tangent has horizontal and downward components proportional to
    # (h, q), where q falls by one unit per unit of material. Integrate
    # against q, rationalizing the differences near the taut limit.
    ra, rb = hypot(h, a), hypot(h, b)
    ratio = distance / (ra + rb)
    u = 2 * atanh(ratio) if ratio < 0.9 else asinh(a / h) - asinh(b / h)
    return h * u, distance * ((a + b) / (ra + rb))


@dataclass(frozen=True)
class Cord:
    start: Point
    end: Point
    across: Point
    gravity: Point
    length: float
    loads: tuple[tuple[float, float], ...]
    horizontal: float
    down: float

    def _checked(self, fraction):
        t = float(fraction)
        if not 0 <= t <= 1:
            raise ValueError("Use a material coordinate from zero to one")
        return t

    def _resolve(self, x, y):
        return tuple(x * u + y * v for u, v in zip(self.across, self.gravity))

    def at(self, fraction) -> Point:
        """Position at a fraction of the full length, from the first end."""
        t = self._checked(fraction)
        if not t:
            return self.start
        if t == 1:
            return self.end
        x = y = last = 0.0
        q = self.down
        for position, mass in (*self.loads, (1.0, 0.0)):
            delta = self.length * (min(t, position) - last)
            dx, dy = _span(self.horizontal, q, q - delta, delta)
            x += dx
            y += dy
            if position >= t:
                break
            q -= delta + mass
            last = position
        return tuple(k + d for k, d in zip(self.start, self._resolve(x, y)))

    def force(self, fraction, *, after=True) -> Point:
        """Tension toward the far end, in cord weights per unit length.

        At a hanging weight the slope changes abruptly. Use after=False
        to obtain the tangent force on the side toward the first end.
        """
        t = self._checked(fraction)
        q = self.down - t * self.length - fsum(m for u, m in self.loads if u < t or (after and u == t))
        return self._resolve(self.horizontal, q)


def hang(a, b, length, *, loads=(), gravity=(0.0, 0.0, -1.0)) -> Cord:
    """Suspend a uniform inextensible cord, with (fraction, weight) pairs.

    Solve the two components of reaction tension using monotone brackets.
    Force along gravity decreases linearly in arc length, with a jump at
    every load. Horizontal tension is shared across the entire span.
    """
    start, end, down = map(_xyz, (a, b, gravity))
    length = float(length)
    delta = tuple(v - u for u, v in zip(start, end))
    size = hypot(*down)
    if not 0 < size < float("inf"):
        raise ValueError("Gravity needs a finite direction")
    if not isfinite(length) or not length > hypot(*delta) * (1.0 + 1.0e-12):
        raise ValueError("Supply a finite length with positive slack")
    g = tuple(x / size for x in down)
    v = fsum(x * k for x, k in zip(delta, g))
    span = tuple(x - k * v for x, k in zip(delta, g))
    w = hypot(*span)
    if w <= length * 1.0e-9:
        raise ValueError("The supports need separation across gravity")
    axis = tuple(x / w for x in span)
    merged = {}
    for u, m in loads:
        fraction, mass = float(u), float(m)
        if not 0 < fraction < 1 or not 0 <= mass < length * 1.0e6 or not isfinite(mass):
            raise ValueError("Keep finite nonnegative loads inside the span")
        if mass:
            merged.setdefault(fraction, []).append(mass)
    points = tuple((u, fsum(merged[u])) for u in sorted(merged))
    mass = 1.0 + fsum(m / length for _, m in points)
    if mass >= 1.0e6:
        raise ValueError("Total suspended weight out of range")
    sections = []
    last = 0.0
    load = 0.0
    for u, m in (*points, (1.0, 0.0)):
        sections.append((last + load, u + load, u - last))
        last = u
        load += m / length
    target = v / length
    slope = target / sqrt(1.0 - target * target)

    def reach(h):
        # q=h*slope would be a straight cable. At every section q lies
        # between p and p-total_weight. The vertical residual is monotone.
        lo = h * slope
        hi = lo + mass
        p = (lo + hi) * 0.5
        for _ in range(58):
            dy = d = 0.0
            for c, e, distance in sections:
                qa, qb = p - c, p - e
                sa, sb = hypot(h, qa), hypot(h, qb)
                dy += distance * ((qa + qb) / (sa + sb))
                d += qa / sa - qb / sb
            residual = dy - target
            if abs(residual) < 2.0e-15:
                break
            if residual < 0:
                lo = p
            else:
                hi = p
            trial = p - residual / d if d > 0 else lo
            p = trial if lo < trial < hi else (lo + hi) * 0.5
        x = fsum(_span(h, p - c, p - e, distance)[0] for c, e, distance in sections)
        return p, x

    # With vertical reach fixed, horizontal reach increases with tension
    # (the Schur complement of the positive force compliance matrix).
    target_x = w / length
    low, high = 0.0, mass
    for _ in range(64):
        if reach(high)[1] >= target_x:
            break
        high *= 2.0
    else:
        raise ValueError("Could not bracket the tension")
    for _ in range(84):
        h = (low + high) * 0.5
        p, x = reach(h)
        if abs(x - target_x) < 3.0e-16:
            break
        if x < target_x:
            low = h
        else:
            high = h
    along, vertical = h * length, p * length
    if not isfinite(along) or not isfinite(vertical) or along <= 0:
        raise ValueError("Tension is outside the working range")
    result = Cord(start, end, axis, g, length, points, along, vertical)
    if hypot(*(x - y for x, y in zip(end, result.at(1.0 - 1.0e-12)))) > length * 5.0e-9:
        raise ValueError("Requested length or weight exceeds numerical precision")
    return result
