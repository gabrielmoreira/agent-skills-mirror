"""Stroke guides for drawing ribbons, locks and narrow strips of cloth.

A guide is specified by one angle in radians per pixel of material length.
Zero points down the page. Positive angles bend the strip to the left.
Brush coordinates refer to the unbent strip. The guide rotates each drawn
cross-section in its own local frame and rounds only at the destination.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, isfinite, sin

from .brush import point
from .peg import Peg


@dataclass(frozen=True)
class Comb:
    peg: Peg
    pin: tuple[int, int]
    offsets: tuple[tuple[float, float, float, float], ...]

    @classmethod
    def bend(cls, peg, pin, angles):
        if not isinstance(peg, Peg):
            raise TypeError("Attach the guide to a peg")
        pin = point(pin)
        x, y = pin
        rows = [(float(x), float(y), 1.0, 0.0)]
        for a in angles:
            if len(rows) > 32767 or not isfinite(a):
                raise ValueError("Supply at most 32767 finite guide angles")
            c = cos(a)
            s = sin(a)
            x -= s
            y += c
            rows.append((x, y, c, s))
        return cls(peg, pin, tuple(rows))

    def local(self, x, y):
        """Map one material point into the peg's coordinate system.

        Before the pin the brush stays rigid. The strip continues in its
        last direction beyond the last guide sample.
        """
        x, y = point((x, y))
        u, v = self.pin
        if y <= v:
            return x, y
        k = min(y - v, len(self.offsets) - 1)
        px, py, c, s = self.offsets[k]
        cross = x - u
        excess = y - v - k
        return px + c * cross - s * excess, py + s * cross + c * excess

    def _snap(self, p):
        x, y = self.local(*p)
        return round(x), round(y)

    def xy(self, x, y):
        return self.peg.xy(*self._snap((x, y)))

    def dot(self, color, *points):
        self.peg.dot(color, *(self._snap(p) for p in points))

    def line(self, color, *points, width=1):
        self.peg.line(color, *(self._snap(p) for p in points), width=width)

    def poly(self, color, *points):
        self.peg.poly(color, *(self._snap(p) for p in points))
