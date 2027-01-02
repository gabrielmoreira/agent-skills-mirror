"""Continuous blade for petals, sails and unjointed wings in a pinion.View.

Coordinates use the same convention as pinion: +x forward, +y down,
+z toward the viewer. Lift is negative going up. The spine is an arc of
constant curvature, parameterized by distance. Its chord rulings are
orthogonal to the spine even while swept, curled and twisting.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, sin, isfinite
from .pinion import Point3


@dataclass(frozen=True)
class Blade:
    root: Point3
    side: int
    span: float
    lift: float
    sweep: float = 0.0
    curl: float = 0.0
    twist: float = 0.0
    incidence: float = 0.0

    def __post_init__(self):
        if type(self.side) is not int or self.side not in (-1, 1):
            raise ValueError("Use side -1 or +1")
        if (
            len(self.root) != 3
            or self.span <= 0.0
            or not all(
                isfinite(x)
                for x in (
                    *self.root,
                    self.span,
                    self.lift,
                    self.sweep,
                    self.curl,
                    self.twist,
                    self.incidence,
                )
            )
        ):
            raise ValueError("Finite blade, XYZ root and positive span required")

    def __call__(self, forward: float, distance: float) -> Point3:
        if not isfinite(forward) or not isfinite(distance):
            raise ValueError("Finite drawing coordinates required")
        unit = distance / self.span
        delta = self.curl * unit
        half = delta * 0.5
        length = distance * (sin(half) / half if half != 0.0 else 1.0)
        angle = self.lift + half
        r = length * cos(angle)
        y = length * sin(angle)
        a = self.incidence + self.twist * unit
        # Rotate a chord about the tangent at its own station.
        tilt = self.lift + delta
        rise = forward * sin(a)
        r -= rise * sin(tilt)
        y += rise * cos(tilt)
        lead = forward * cos(a)
        c, s = cos(self.sweep), sin(self.sweep)
        u, v, w = self.root
        return u + c * lead - s * r, v + y, w + self.side * (s * lead + c * r)
