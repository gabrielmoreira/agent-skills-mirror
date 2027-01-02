"""Looping rain over horizontal ledges, measured in world pixels and seconds.

Precompute the first contact of each straight track. Sample the resulting
geometry at any exposure, even out of order. Round only after subtracting
the camera. Paint splashes and ripples at hit, using the ledge's material tag.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import floor, isfinite
from numbers import Real
from random import Random


def _scalar(v):
    if isinstance(v, bool) or not isinstance(v, Real) or not isfinite(v):
        raise ValueError("Expected finite coordinates and times")
    return float(v)


def _interval(pair):
    try:
        lo, hi = map(_scalar, pair)
    except (ValueError, TypeError) as err:
        raise ValueError("Expected two finite speeds") from err
    if lo > hi:
        raise ValueError("Reversed range")
    return lo, hi


@dataclass(frozen=True)
class Ledge:
    """Closed interval on a horizontal surface. Smaller y is higher."""

    left: float
    right: float
    y: float
    tag: object

    def __post_init__(self):
        _interval((self.left, self.right))
        _scalar(self.y)


@dataclass(frozen=True)
class Drop:
    index: int
    head: tuple[float, float]
    tail: tuple[float, float]
    hit: tuple[float, float]
    age: float
    tag: object


@dataclass(frozen=True)
class _Track:
    birth: float
    flight: float
    vx: float
    vy: float
    hit: tuple[float, float]
    tag: object

    def point(self, age):
        return self.hit[0] + age * self.vx, self.hit[1] + age * self.vy


class Shower:
    """A fixed number of emissions per period. Overlapping cycles are legal.

    left and right bound the **source** of the stream. Allow room for drift
    outside the painting. Earlier ledges win ties. The bottom catches all
    tracks that miss the supplied surfaces and gives them a tag of None.
    """

    def __init__(self, ledges, *, left, right, top, bottom, count, period, vx, vy, seed=0):
        self.period = _scalar(period)
        left, right, top, bottom = map(_scalar, (left, right, top, bottom))
        vx, vy = _interval(vx), _interval(vy)
        if left >= right or top >= bottom or self.period <= 0 or vy[0] <= 0:
            raise ValueError("Expected positive area, period and downward speed")
        if type(count) is not int or count < 1:
            raise ValueError("Expected a positive integer drop count")
        surfaces = sorted((s for s in ledges if top <= s.y <= bottom), key=lambda s: s.y)
        rng = Random(seed)
        tracks = []
        for _ in range(count):
            x = rng.uniform(left, right)
            dx, dy = rng.uniform(*vx), rng.uniform(*vy)
            y, tag = bottom, None
            for s in surfaces:
                if s.left <= x + (s.y - top) / dy * dx <= s.right:
                    y, tag = s.y, s.tag
                    break
            flight = (y - top) / dy
            hit = x + flight * dx, y
            tracks.append(_Track(rng.random() * self.period, flight, dx, dy, hit, tag))
        self.tracks = tuple(tracks)

    def at(self, seconds, *, trail=0.02, linger=0.25):
        """Return drops from birth through flight and the half-open splash interval.

        A negative age means the head is still descending. At contact the
        stroke collapses to a point. Use linger to span the longest ripple.
        """
        t = _scalar(seconds) % self.period
        trail, linger = _scalar(trail), _scalar(linger)
        if min(trail, linger) < 0:
            raise ValueError("Trail and linger cannot be negative")
        drops = []
        for i, track in enumerate(self.tracks):
            elapsed = (t - track.birth) % self.period
            last = floor((track.flight + linger - elapsed) / self.period)
            for cycle in range(last + 1):
                age = elapsed + cycle * self.period - track.flight
                if age >= linger:
                    break
                if age < 0:
                    head = track.point(age)
                    tail = track.point(max(-track.flight, age - trail))
                else:
                    head = tail = track.hit
                drops.append(Drop(i, head, tail, track.hit, age, track.tag))
        return tuple(drops)
