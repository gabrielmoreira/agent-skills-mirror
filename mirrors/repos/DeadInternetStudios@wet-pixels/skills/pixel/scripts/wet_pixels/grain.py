"""Direct a family of ink lines around knots without crossing neighboring fibers.

Coordinates are local to the board. The field is the amount of wood displaced
by one growth. At each station the available space above and below the knot
is compressed monotonically. A hand-drawn curve or Patch can place the result.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, exp, hypot, isfinite, pi, sin, sqrt


@dataclass(frozen=True)
class Knot:
    x: float
    y: float
    radius: float
    depth: float
    falloff: float = 2.2
    lean: float = 0.0

    def __post_init__(self):
        if not all(isfinite(x) for x in (self.x, self.y, self.radius, self.depth, self.falloff, self.lean)):
            raise ValueError("Finite knot dimensions required")
        if min(self.radius, self.depth, self.falloff) <= 0:
            raise ValueError("Positive radius, depth and falloff required")

    def ring(self, scale=1.0, steps=20):
        if not isfinite(scale) or scale < 0 or type(steps) is not int or steps < 3:
            raise ValueError("Use a nonnegative scale and three or more ring segments")
        points = []
        for i in range(steps):
            t = 2 * pi * i / steps
            u = self.radius * cos(t) * scale
            points.append((self.x + u, self.y + u * self.lean + self.depth * sin(t) * scale))
        return points + [points[0]]

    def displace(self, x, y):
        return self._trace(x, y)[0]

    def _trace(self, x, y):
        dx = x - self.x
        center = self.y + dx * self.lean
        gap = y - center
        h = dx / self.radius
        # A rounded nose and a longer tail where the grain rejoins the board.
        distance = max(0.0, abs(h) - 1.0) / self.falloff
        direct = self.depth * sqrt(max(0.0, 1.0 - h * h))
        tail = 0.48 * self.depth * max(0.0, exp(-1.9 * distance * distance) - exp(-7.6))
        reach = max(direct, tail)
        if reach == 0:
            return y, 0
        side = 1 if gap >= 0 else -1
        return center + side * hypot(gap, reach), side


@dataclass(frozen=True)
class Grain:
    knots: tuple[Knot, ...] = ()
    swell: float = 0.0
    wave: float = 57.0
    offset: float = 0.0

    def __post_init__(self):
        if self.wave <= 0 or not all(isfinite(x) for x in (self.wave, self.swell, self.offset)):
            raise ValueError("Finite grain and positive wavelength required")
        if any(not isinstance(k, Knot) for k in self.knots):
            raise TypeError("Use Knot instances")

    def __call__(self, x, y):
        return self._trace(x, y)[0]

    def _trace(self, x, y):
        y = y + self.swell * sin((x + self.offset) * (2 * pi / self.wave))
        sides = []
        for knot in self.knots:
            y, side = knot._trace(x, y)
            sides.append(side)
        return (x, y), sides

    def runs(self, first, last, y, *, step=1.0, margin=None):
        """Split where consecutive samples cross an active knot.

        Choose a step shorter than the smallest knot. Use one unit for pixel strokes."""
        if not all(isfinite(a) for a in (first, last, y, step)) or step <= 0 or first > last:
            raise ValueError("Need increasing limits and a positive step")
        from math import ceil

        count = ceil((last - first) / step)
        chain = []
        previous = []
        for k in range(count + 1):
            (u, v), sides = self._trace(first + (last - first) * k / max(1, count), y)
            if chain and any(a * b < 0 for a, b in zip(sides, previous)):
                yield chain
                chain = []
            previous = sides
            if margin is None or margin[0] <= v <= margin[1]:
                chain.append((u, v))
            elif chain:
                yield chain
                chain = []
        if chain:
            yield chain
