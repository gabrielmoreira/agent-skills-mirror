"""Draw rigid tools from a grip, a shaft direction and a blade direction.

Use the same frame to seat a hand and to paint an edge. Coordinates are
distances in drawing pixels along/across the tool. A drawing can fold over
the shaft, turn end-on, or use distinct projected scales. Nothing is rounded
until a brush stroke or an explicit socket request.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from math import cos, sin, isfinite, pi, hypot

from .brush import Brush


def _pair(p):
    x, y = p
    if not all(type(a) in (float, int) and isfinite(a) for a in (x, y)):
        raise ValueError("Use finite coordinates for the tool frame")
    return float(x), float(y)


@dataclass(frozen=True)
class Stock:
    grip: tuple[float, float]
    along: tuple[float, float]
    across: tuple[float, float]
    _stop: tuple[float, float, float] | None = field(default=None, init=False, repr=False)

    def __post_init__(self):
        for key in ("grip", "along", "across"):
            object.__setattr__(self, key, _pair(getattr(self, key)))

    @classmethod
    def turn(cls, grip, radians, *, length=1, span=1):
        """A clockwise turn on the page, with optional signed foreshortening."""
        radians, length = _pair((radians, length))
        span, _ = _pair((span, 0))
        c, s = cos(radians), sin(radians)
        return cls(grip, (c * length, s * length), (-s * span, c * span))

    @classmethod
    def between(cls, grip, socket, reach, *, span=1):
        """Register a head exactly over a second peg at the specified reach."""
        x, y = _pair(grip)
        u, v = _pair(socket)
        reach, span = _pair((reach, span))
        r = hypot(u - x, v - y)
        if reach <= 0 or not r:
            raise ValueError("Set distinct pegs and a positive reach")
        guide = cls((x, y), ((u - x) / reach, (v - y) / reach), ((y - v) * span / r, (u - x) * span / r))
        # A divide and multiply can move a half-pixel tie across the boundary.
        object.__setattr__(guide, "_stop", (reach, u, v))
        return guide

    def local(self, x, y):
        x, y = _pair((x, y))
        if self._stop is not None and x == self._stop[0] and y == 0:
            return self._stop[1:]
        return (
            self.grip[0] + self.along[0] * x + self.across[0] * y,
            self.grip[1] + self.along[1] * x + self.across[1] * y,
        )

    def xy(self, x, y):
        """An integer pixel address for painting and frame sockets."""
        u, v = self.local(x, y)
        return round(u), round(v)

    def child(self, x, y, *, radians=0, length=1, span=1):
        """Turn about a second grip on the same material plane."""
        part = Stock.turn((0, 0), radians, length=length, span=span)

        def rotate(u, v):
            return self.along[0] * u + self.across[0] * v, self.along[1] * u + self.across[1] * v

        return Stock(self.local(x, y), rotate(*part.along), rotate(*part.across))

    def ink(self, brush):
        return Mounted(brush, self)


@dataclass(frozen=True)
class Mounted:
    brush: Brush
    frame: Stock

    def __post_init__(self):
        if not isinstance(self.brush, Brush) or not isinstance(self.frame, Stock):
            raise TypeError("Mount a cel brush on a tool frame")

    def child(self, x, y, **turn):
        return self.frame.child(x, y, **turn).ink(self.brush)

    def xy(self, x, y):
        return self.frame.xy(x, y)

    def dot(self, color, *points):
        self.brush.dot(color, *(self.xy(*p) for p in points))

    def line(self, color, *points, width=1):
        self.brush.line(color, *(self.xy(*p) for p in points), width=width)

    def poly(self, color, *points):
        self.brush.poly(color, *(self.xy(*p) for p in points))

    def rect(self, color, x0, y0, x1, y1):
        self.poly(color, (x0, y0), (x1, y0), (x1, y1), (x0, y1))

    def oval(self, color, x, y, rx, ry, *, steps=24):
        """A tilted oval with centre and two non-negative radii."""
        x, y = _pair((x, y))
        rx, ry = _pair((rx, ry))
        if min(rx, ry) < 0 or type(steps) is not int or not 4 <= steps <= 4096:
            raise ValueError("Use non-negative radii and 4 to 4096 samples")
        self.poly(
            color,
            *((x + rx * cos(i * 2 * pi / steps), y + ry * sin(i * 2 * pi / steps)) for i in range(steps)),
        )
