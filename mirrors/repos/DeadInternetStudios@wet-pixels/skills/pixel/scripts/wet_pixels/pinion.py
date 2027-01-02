"""Lay out a pair of articulated wings on a pitched pixel drawing.

The original pose stays in space until all three joints, primary feather tips
and the tail root have been projected. Lengths are in drawing units. Angles
are radians. Upstroke is negative, the nearer shoulder is on the +z side.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, sin, isfinite

Point3 = tuple[float, float, float]


@dataclass(frozen=True)
class View:
    yaw: float = 0.0
    look_down: float = 0.0
    pitch: float = 0.0
    roll: float = 0.0

    def __call__(self, point: Point3):
        x, y, z = point
        c, s = cos(self.roll), sin(self.roll)
        y, z = y * c + z * s, z * c - y * s
        c, s = cos(self.pitch), sin(self.pitch)
        x, y = x * c + y * s, y * c - x * s
        c, s = cos(self.yaw), sin(self.yaw)
        x, z = x * c - z * s, z * c + x * s
        c, s = cos(self.look_down), sin(self.look_down)
        return x, y * c + z * s, z * c - y * s

    def plane(self, point: Point3):
        x, y, _ = self(point)
        return x, y


def link(point: Point3, side: int, length: float, lift: float, sweep: float) -> Point3:
    """Positive sweep pulls the leading edge back. Length stays constant."""
    x, y, z = point
    run = length * cos(sweep)
    return x - length * sin(sweep), y + run * sin(lift), z + side * run * cos(lift)


@dataclass(frozen=True)
class Wing:
    root: Point3
    elbow: Point3
    wrist: Point3
    tip: Point3
    primaries: tuple[Point3, ...]


@dataclass(frozen=True)
class Pinion:
    upper: float
    lower: float
    hand: float
    feathers: int = 7

    def __post_init__(self):
        if not all(isfinite(d) and d > 0.0 for d in (self.upper, self.lower, self.hand)):
            raise ValueError("Provide positive wing lengths")
        if type(self.feathers) is not int or not 2 <= self.feathers <= 64:
            raise ValueError("Provide between two and 64 primaries")

    def extend(self, shoulder, side, lift, sweep, *, fan=1.1, curl=0.0) -> Wing:
        """Return the leading edge and fan from the outermost to innermost tip."""
        a, b, c = lift
        d, e, f = sweep
        if side not in (-1, 1) or not all(isfinite(v) for v in (*shoulder, *lift, *sweep, fan, curl)):
            raise ValueError("Expected finite limb channels and a side of -1 or +1")
        elbow = link(shoulder, side, self.upper, a, d)
        wrist = link(elbow, side, self.lower, b, e)
        outer = link(wrist, side, self.hand, c, f)
        feathers = []
        for i in range(self.feathers):
            u = i / (self.feathers - 1)
            length = self.hand * (1.0 + 0.11 * u - 0.52 * u * u)
            feather = link(wrist, side, length, c + curl * u, f + fan * u)
            feathers.append(feather)
        return Wing(shoulder, elbow, wrist, outer, tuple(feathers))
