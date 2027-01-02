"""Contact-first walk charts for drawings with moving roots.

A chart is a timed line of centre positions in projected world coordinates.
A side's sole only changes position during its own swing. Use its world point
minus the snapped root for inking. Foot rotation is clockwise, in radians.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, isfinite, pi, sin
from bisect import bisect_right

Point = tuple[float, float]


@dataclass(frozen=True)
class Sole:
    """Centre of the sole, heel-to-toe angle, and flat contact state."""

    point: Point
    angle: float = 0.0
    down: bool = True

    def rock(self, pivot: float, angle: float) -> Sole:
        """Roll about a local point along the sole, e.g. +4 for a toe.

        The pivot is measured from the centre along the heel-to-toe axis.
        A tilted shoe can only have a point contact, not a flat one.
        """
        if not isfinite(angle) or not isfinite(pivot):
            raise ValueError("Check sole pivot and angle")
        x, y = self.point
        a = self.angle
        return Sole(
            (x + pivot * (cos(a) - cos(angle)), y + pivot * (sin(a) - sin(angle))),
            angle,
            self.down and angle == 0.0,
        )

    def ankle(self, height):
        x, y = self.point
        return x + height * sin(self.angle), y - height * cos(self.angle)


@dataclass(frozen=True)
class Step:
    root: Point
    feet: tuple[Sole, Sole]
    step: int
    progress: float
    rise: float
    opposition: float


def _slope(d, e):
    return 0.0 if d * e <= 0.0 else 2 * d * e / (d + e)


def _blend(a, b, u):
    return a + (b - a) * u


def _ease(u):
    v = max(0.0, min(u, 1.0))
    return v * v * (3.0 - 2.0 * v)


class Walk:
    """Plant alternating feet with acceleration and a rolling toe-off.

    Provide increasing (seconds, x, y) marks, including the first and last
    double support. Local +x points forward. The leading foot lands 'stride'
    ahead of the root at each mark. Use twice that spacing on the last beat
    to finish at the initial stance. 'tracks' are the y offsets of the two
    lanes. The first foot to swing starts behind the pelvis. Nonuniform
    timing, steps up a slope, in-place turns and pauses are all deterministic.
    """

    def __init__(self, marks, *, stride=4.0, tracks=(1.0, -1.0), first=0, lift=4.0, roll=0.58, push=0.68):
        rows = [tuple(row) for row in marks]
        if len(rows) < 2 or any(len(row) != 3 or not all(isfinite(x) for x in row) for row in rows):
            raise ValueError("Supply at least two finite walk marks with time and position")
        if any(a[0] >= b[0] for a, b in zip(rows, rows[1:])):
            raise ValueError("Walk times must increase")
        if (
            len(tracks) != 2
            or type(first) is not int
            or first not in (0, 1)
            or not all(isfinite(x) for x in (*tracks, stride, lift, roll, push))
            or min(stride, lift, roll) < 0
            or not 0 <= push <= 1
        ):
            raise ValueError("Check foot lanes, lead, stride, lift, roll and toe-off")
        self.rows = rows
        self.times = [r[0] for r in rows]
        self.first = first
        self.lift = lift
        self.roll = roll
        self.push = push
        _, x, y = rows[0]
        self.plants = [
            tuple(
                Sole((x + (-stride if i == first else stride), y + offset))
                for i, offset in enumerate(tracks)
            )
        ]
        slopes = [(0.0, 0.0)]
        for j, (a, b) in enumerate(zip(rows, rows[1:])):
            velocities = tuple((v - u) / (b[0] - a[0]) for u, v in zip(a[1:], b[1:]))
            slopes.append(velocities)
            foot = (first + j) % 2
            feet = list(self.plants[-1])
            feet[foot] = Sole((b[1] + stride, b[2] + tracks[foot]))
            self.plants.append(tuple(feet))
        self.velocities = [
            tuple(_slope(d, e) for d, e in zip(a, b)) for a, b in zip(slopes, slopes[1:] + [(0.0, 0.0)])
        ]

    def at(self, time: float) -> Step:
        if not isfinite(time):
            raise ValueError("Expected a finite time")
        if time <= self.times[0] or time >= self.times[-1]:
            j = 0 if time <= self.times[0] else len(self.times) - 1
            return Step(self.rows[j][1:], self.plants[j], j, 0.0, 0.0, 0.0)
        j = bisect_right(self.times, time) - 1
        a, b = self.rows[j : j + 2]
        dt = b[0] - a[0]
        u = (time - a[0]) / dt
        v = 1 - u
        root = tuple(
            v * v * (1 + 2 * u) * x + u * u * (1 + 2 * v) * y + u * v * dt * (v * p - u * q)
            for x, y, p, q in zip(a[1:], b[1:], self.velocities[j], self.velocities[j + 1])
        )
        feet = list(self.plants[j])
        swing = (self.first + j) % 2
        # The old contact stays flat briefly after weight transfer. After
        # heel-strike the new one settles before the next change of support.
        phase = (u - 0.073) / 0.89
        if phase >= 1:
            feet[swing] = self.plants[j + 1][swing]
        elif phase > 0:
            x, y = feet[swing].point
            tx, ty = self.plants[j + 1][swing].point
            arc = sin(pi * phase)
            over = _ease(phase - 0.11 * self.push * arc)
            height = self.lift * arc**1.25 * (1.0 + 0.22 * cos(pi * phase))
            angle = self.roll * arc * (0.26 + sin(2 * pi * phase))
            sole = (
                _blend(x, tx, over) - self.push * height * max(0.0, cos(pi * phase)),
                _blend(y, ty, over) - height,
            )
            feet[swing] = Sole(sole, angle, False)
        amplitude = _ease((j + u) * 1.6) * _ease((len(self.rows) - 1 - j - u) * 1.6)
        return Step(
            root, tuple(feet), j, u, sin(pi * u) ** 2, (1 if swing == 0 else -1) * cos(pi * u) * amplitude
        )
