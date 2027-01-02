"""Registered poses for a flexible pole and the line paid out from it.

Work in the drawing plane, in native pixels with y increasing downwards.
A hold supplies its own total *turn*, not an endpoint. This lets a grip
track an arm through a cast without scaling the pole as it bends.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, dist, isfinite, sin

Point = tuple[float, float]


def _point(xy) -> Point:
    x, y = xy
    if not isfinite(x) or not isfinite(y):
        raise ValueError("A socket needs two finite coordinates")
    return float(x), float(y)


def _count(n):
    if type(n) is not int or not 2 <= n <= 2048:
        raise ValueError("Use 2 to 2048 spans")


@dataclass(frozen=True)
class Pole:
    points: tuple[Point, ...]
    length: float

    @property
    def tip(self) -> Point:
        return self.points[-1]

    def at(self, station: float) -> Point:
        """A guide at a fixed material distance, measured from the grip."""
        if not 0 <= station <= self.length:
            raise ValueError("Guide lies beyond the pole")
        if station == self.length:
            return self.tip
        k = station / self.length * (len(self.points) - 1)
        j = min(int(k), len(self.points) - 2)
        (x, y), (a, b) = self.points[j : j + 2]
        return x + (a - x) * (k - j), y + (b - y) * (k - j)


def bend(grip: Point, length: float, angle: float, turn: float, *, taper=1.6, spans=32) -> Pole:
    """Return equal-length links with a clamped root and specified tip angle.

    Angles are clockwise radians from the horizontal. A taper greater
    than one concentrates the turn near the tip. Negative turns handle
    the recoil and the opposite facing without changing handedness.
    """
    _count(spans)
    if not all(map(isfinite, (length, angle, turn, taper))) or length <= 0 or taper <= 0:
        raise ValueError("Use a positive length and taper and finite angles")
    x, y = _point(grip)
    points = [(x, y)]
    step = length / spans
    for i in range(spans):
        phi = angle + turn * (i / (spans - 1)) ** taper
        x += step * cos(phi)
        y += step * sin(phi)
        points.append(_point((x, y)))
    return Pole(tuple(points), length)


def droop(start: Point, end: Point, paid: float, *, spans=32) -> tuple[Point, ...]:
    """Fit a gravity bow with the paid length on the sampled polyline.

    If the line is short, return a taut chord between the exact sockets.
    Vertical chords, coincident endpoints and reversals also work. This
    is an exposure drawing helper, not a time integrator.
    """
    _count(spans)
    if not isfinite(paid) or paid < 0:
        raise ValueError("Use a finite nonnegative length of line")
    x, y = _point(start)
    a, b = _point(end)
    if not isfinite(dist((x, y), (a, b)) + paid):
        raise ValueError("Reduce the coordinate scale")
    dx, dy = a - x, b - y
    stations = [(i / spans, 4 * (i / spans) * (1 - i / spans)) for i in range(1, spans)]

    def path(d):
        return ((x, y), *((x + dx * t, y + dy * t + w * d) for t, w in stations), (a, b))

    if paid <= dist((x, y), (a, b)):
        return path(0.0)
    lo, hi = 0.0, paid
    for _ in range(48):
        depth = (lo + hi) * 0.5
        row = path(depth)
        if sum(map(dist, row, row[1:])) < paid:
            lo = depth
        else:
            hi = depth
    return path((lo + hi) * 0.5)
