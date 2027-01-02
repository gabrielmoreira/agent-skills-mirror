"""Pass an object between painted poses without a jump in speed.

Coordinates are (across, ground, lift). All three axes use projected pixels.
A Lob fits two artist-selected instants under constant force and linear drag.
A Grip replaces only a small interval of an existing hand trajectory. The
wrist meets the flying object with its precise position, velocity and
acceleration, then follows through to its original animation.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import exp, expm1, isfinite
from typing import Callable

Point = tuple[float, float]
Stage = tuple[float, float, float]


def _finite(*a):
    try:
        ok = all(not isinstance(v, bool) and isinstance(v, (int, float)) and isfinite(v) for v in a)
    except OverflowError as e:
        raise ValueError("Coordinate exceeds floating point range") from e
    if not ok:
        raise ValueError("Use finite coordinates and times")


def _point(values, n):
    try:
        row = tuple(values)
    except TypeError as e:
        raise ValueError("Use a coordinate sequence") from e
    if len(row) != n:
        raise ValueError(f"Expected {n} coordinates")
    _finite(*row)
    return tuple(map(float, row))


def _project(xyz: Stage) -> Point:
    return xyz[0], xyz[1] - xyz[2]


@dataclass(frozen=True)
class Moment:
    spot: Stage
    speed: Stage
    change: Stage

    def __post_init__(self):
        for name in ("spot", "speed", "change"):
            row = _point(getattr(self, name), 3)
            _finite(*_project(row))
            object.__setattr__(self, name, row)

    @property
    def screen(self) -> Point:
        return _project(self.spot)

    def snapped(self) -> tuple[tuple[int, int], int]:
        """Snap the drawing once. Subtracting lift must recover that pixel."""
        x, y, h = self.spot
        return (round(x), round(y)), round(y) - round(y - h)


def _coefficients(t: float, drag: float):
    # Integrated exponential drag and its integral. The latter loses all
    # gravity when evaluated as a difference for a nearly ballistic flight.
    u = t * drag
    if abs(u) < 0.001:
        a = 1.0 - u * (0.5 - u * (1.0 / 6 - u * (1.0 / 24 - u * (1.0 / 120 - u / 720))))
        b = 0.5 - u * (1.0 / 6 - u * (1.0 / 24 - u * (1.0 / 120 - u * (1.0 / 720 - u / 5040))))
        return t * a, t * t * b
    phi = -expm1(-u) / drag
    return phi, (t - phi) / drag


class Lob:
    """Boundary-value trajectory with gravity and a steady cross current.

    The current is a constant acceleration in the two ground directions.
    Drag, in inverse seconds, acts on all three velocity components. The
    unrounded coordinates and times can also be used for manual exposure.
    """

    def __init__(
        self,
        start: float,
        end: float,
        source: Stage,
        target: Stage,
        *,
        gravity: float,
        drag: float = 0.0,
        current: Point = (0.0, 0.0),
    ):
        _finite(start, end, gravity, drag)
        start, end, gravity, drag = map(float, (start, end, gravity, drag))
        if start >= end or drag < 0 or gravity < 0:
            raise ValueError("Use increasing time and nonnegative drag and gravity")
        self.start, self.end = start, end
        self.source, self.target = _point(source, 3), _point(target, 3)
        self.force = (*_point(current, 2), -gravity)
        self.drag = drag
        span = end - start
        _finite(span, span * drag)
        a, b = _coefficients(span, drag)
        _finite(a, b)
        if a <= 0:
            raise ValueError("Interval too short to fit")
        self.departure = tuple((z - x - b * f) / a for x, z, f in zip(self.source, self.target, self.force))
        _finite(*self.departure)
        self.at(start)
        self.at(end)

    def at(self, time: float) -> Moment:
        _finite(time)
        if time < self.start or time > self.end:
            raise ValueError("Time outside the flight")
        t = time - self.start
        a, b = _coefficients(t, self.drag)
        e = exp(-self.drag * t)
        p = tuple(x + a * u + b * f for x, u, f in zip(self.source, self.departure, self.force))
        v = tuple(e * u + a * f for u, f in zip(self.departure, self.force))
        dv = tuple(f - self.drag * u for f, u in zip(self.force, v))
        _finite(*p, *v, *dv)
        if time == self.start:
            p = self.source
        if time == self.end:
            p = self.target
        return Moment(p, v, dv)

    def grip(
        self,
        track: Callable[[float], Point],
        *,
        arrival: bool,
        lead: float,
        follow: float,
        offset: Point = (0.0, 0.0),
        step: float = 1.0 / 1200.0,
    ) -> Grip:
        """Fit a projected wrist. Offset points from object centre to wrist.

        Track must cover the outer keys and their neighbouring samples.
        Keep lead and follow short for a hard catch, longer for a soft one.
        """
        if type(arrival) is not bool:
            raise ValueError("Choose departure or arrival")
        t = self.end if arrival else self.start
        m = self.at(t)
        return Grip(track, t, m, lead, follow, offset, step)

    def grasp(
        self,
        track: Callable[[float], Stage],
        *,
        arrival: bool,
        lead: float,
        follow: float,
        offset: Stage = (0.0, 0.0, 0.0),
        step: float = 1.0 / 1200.0,
    ) -> Grip:
        """Fit a spatial contact before projection. Offset is in the stage frame."""
        if type(arrival) is not bool:
            raise ValueError("Choose departure or arrival")
        t = self.end if arrival else self.start
        return Grip(track, t, self.at(t), lead, follow, offset, step, spatial=True)


def _derivatives(track, t, d, axes):
    a, b, c = (_point(track(u), axes) for u in (t - d, t, t + d))
    return (
        b,
        tuple(0.5 * (z - x) / d for x, z in zip(a, c)),
        tuple(((x - y) + (z - y)) / d / d for x, y, z in zip(a, b, c)),
    )


def _quintic(a, b, t, h):
    # Interpolate state on both ends. Reversing in the second half
    # keeps the short time fraction precise up to the handoff.
    if t > 0.5:
        t, h, a, b = 1.0 - t, -h, b, a
    s = 1.0 - t

    def axis(p, v, d, q, u, e):
        return (
            p
            + (q - p) * t**3 * (1.0 + 3.0 * s + 6.0 * s * s)
            + h * t * s * (v * s * s * (1.0 + 3.0 * t) - u * t * t * (1.0 + 3.0 * s))
            + 0.5 * h * h * t * t * s * s * (s * d + t * e)
        )

    return tuple(axis(*aa, *bb) for aa, bb in zip(zip(*a), zip(*b)))


class Grip:
    """A two-sided minimum-jerk patch at one prop contact."""

    def __init__(self, track, time, moment, lead, follow, offset, step, *, spatial=False):
        _finite(time, lead, follow, step)
        if min(lead, follow, step) <= 0:
            raise ValueError("Positive contact intervals required")
        self.track = track
        self.time = time
        self.left, self.right = time - lead, time + follow
        _finite(self.left, self.right, self.left - step, self.right + step)
        if (
            not self.left < time < self.right
            or self.left - step == self.left
            or self.right + step == self.right
        ):
            raise ValueError("Contact interval below clock resolution")
        self.axes = 3 if spatial else 2
        off = _point(offset, self.axes)

        def select(coords):
            return coords if spatial else _project(coords)

        self.contact = (
            tuple(x + u for x, u in zip(select(moment.spot), off)),
            select(moment.speed),
            select(moment.change),
        )
        self.begin = _derivatives(track, self.left, step, self.axes)
        self.finish = _derivatives(track, self.right, step, self.axes)
        for key in (*self.begin, *self.contact, *self.finish):
            _point(key, self.axes)

    def at(self, time: float) -> Point | Stage:
        _finite(time)
        if time <= self.left or time >= self.right:
            return _point(self.track(time), self.axes)
        if time == self.time:
            return self.contact[0]
        if time < self.time:
            a, b, left, right = self.begin, self.contact, self.left, self.time
        else:
            a, b, left, right = self.contact, self.finish, self.time, self.right
        return _point(_quintic(a, b, (time - left) / (right - left), right - left), self.axes)
