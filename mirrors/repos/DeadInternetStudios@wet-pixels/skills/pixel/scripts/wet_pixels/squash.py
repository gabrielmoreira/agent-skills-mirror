"""Area-preserving squash for marks painted on a soft prop or animal.

The rest drawing uses local x and y, with its feet on y=0 and the top at
y=-height. Stretch is the ratio of the two heights. Taper moves some of the
compression to the foot. The reciprocal expansion is exact for every slice.
The rig works before integer snapping and before camera foreshortening.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import ceil, cos, isfinite, sin, tau
from sys import float_info

from .brush import Brush
from .stock import Stock


def _number(x):
    if type(x) not in (int, float) or abs(x) > float_info.max or not isfinite(x):
        raise ValueError("Use finite drawing coordinates")
    return float(x)


@dataclass(frozen=True)
class Squash:
    frame: Stock
    height: float
    stretch: float = 1.0
    taper: float = 0.0
    lean: float = 0.0

    def __post_init__(self):
        if not isinstance(self.frame, Stock):
            raise ValueError("Supply the baseline of the pose")
        for value in (self.height, self.stretch, self.taper, self.lean):
            _number(value)
        if self.height <= 0 or self.stretch - abs(self.taper) < 0.125 or self.stretch + abs(self.taper) > 8:
            raise ValueError("Keep the height positive and local stretches within 1/8 to 8")

    def deform(self, x, y):
        """Map rest ink into the pose, without the outer camera frame.

        The ends continue at constant stretch. Each row moves sideways as a
        whole. The triangular Jacobian has diagonal entries 1/k and k.
        """
        x, y = _number(x), _number(y)
        f = min(1.0, max(0.0, -y / self.height))
        k = self.stretch + self.taper * (2 * f - 1)
        lateral = self.lean * f * f * (3 - 2 * f)
        level = -self.height * f * (self.stretch + self.taper * (f - 1))
        return x / k + lateral, level + (y + self.height * f) * k

    def local(self, x, y):
        return self.frame.local(*self.deform(x, y))

    def xy(self, x, y):
        return self.frame.xy(*self.deform(x, y))

    def ink(self, brush):
        return Contour(brush, self)


@dataclass(frozen=True)
class Contour:
    brush: Brush
    shape: Squash

    def __post_init__(self):
        if not isinstance(self.brush, Brush) or not isinstance(self.shape, Squash):
            raise ValueError("Paint the contour using a brush and a squash rig")

    def xy(self, x, y):
        return self.shape.xy(x, y)

    def trace(self, points, *, closed=False):
        """Densify the painted edge on its own material, then snap it once."""
        source = tuple((_number(x), _number(y)) for x, y in points)
        if len(source) < 2:
            raise ValueError("A path needs at least two points")
        result = [self.xy(*source[0])]
        last = source[0]
        for x, y in source[1:] + (source[:1] if closed else ()):
            dx, dy = x - last[0], y - last[1]
            n = max(1, ceil(abs(dy) - 1e-10)) if self.shape.taper or self.shape.lean else 1
            if n > 8192:
                raise ValueError("Use shorter edges")
            for j in range(1, n + 1):
                p = self.xy(x, y) if j == n else self.xy(last[0] + dx * j / n, last[1] + dy * j / n)
                if p != result[-1]:
                    result.append(p)
            last = (x, y)
        return tuple(result)

    def line(self, color, *points, width=1):
        p = self.trace(points)
        self.brush.line(color, *(p if len(p) > 1 else p * 2), width=width)

    def dot(self, color, *points):
        self.brush.dot(color, *(self.xy(*p) for p in points))

    def poly(self, color, *points):
        if len(points) < 3:
            raise ValueError("A polygon needs at least three points")
        p = self.trace(points, closed=True)
        if len(p) < 3:
            self.brush.dot(color, *p)
        else:
            self.brush.poly(color, *p)

    def rect(self, color, x0, y0, x1, y1):
        self.poly(color, (x0, y0), (x1, y0), (x1, y1), (x0, y1))

    def oval(self, color, x, y, rx, ry, *, steps=24):
        x, y = _number(x), _number(y)
        if type(steps) is not int or not 4 <= steps <= 1024 or min(_number(rx), _number(ry)) < 0:
            raise ValueError("Use nonnegative radii and 4 to 1024 steps")
        self.poly(
            color, *((x + rx * cos(tau * i / steps), y + ry * sin(tau * i / steps)) for i in range(steps))
        )
