"""Draw the separate shafts of the flight feathers on an articulated pinion.

Each shaft starts at the *current* wrist or forearm. Sweep from the current
direction into the preceding stroke, with a different lag down each rachis.
This lets the wrist reverse first without ever stretching the feather.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import atan2, cos, dist, isfinite, sin, hypot
from .pinion import Wing, Point3


@dataclass(frozen=True)
class Fan:
    outer: tuple[tuple[Point3, ...], ...]
    inner: tuple[tuple[Point3, ...], ...]


def _unit(a):
    s = hypot(*a)
    if s == 0.0 or not isfinite(s):
        raise ValueError("Provide a nonzero finite shaft")
    return tuple(x / s for x in a)


def _between(a, b, k):
    return tuple(x + (y - x) * k for x, y in zip(a, b, strict=True))


def _minus(a, b):
    return tuple(x - y for x, y in zip(a, b, strict=True))


def _spine(base, tip, past, lag, segments):
    radius = dist(base, tip) / segments
    forward = _unit(_minus(tip, base))
    old = _unit(past)
    c = sum(x * y for x, y in zip(forward, old))
    normal = tuple(x - c * y for x, y in zip(old, forward))
    s = hypot(*normal)
    if s < 1.0e-10:
        if c < 0.0:
            raise ValueError("Sample either side of a half turn")
        return tuple(_between(base, tip, j / segments) for j in range(segments + 1))
    v = _unit(normal)
    turn = atan2(s, c) * lag
    path = [tuple(base)]
    for j in range(segments):
        u = (j + 0.5) / segments
        theta = turn * u * u * (2.0 - u)
        a, b = cos(theta) * radius, sin(theta) * radius
        path.append(tuple(p + x * a + y * b for p, x, y in zip(path[-1], forward, v)))
    return tuple(path)


def comb(wing: Wing, previous: Wing, *, lag=0.74, secondaries=6, segments=7):
    """Sample consecutive wings with the same pair of articulated bones.

    The inner feathers interpolate the last primary toward the root of
    the arm. Every station is a world-space point. Use a short history:
    the unsigned angle between poses must be strictly less than pi.
    """
    if not isinstance(wing, Wing) or not isinstance(previous, Wing):
        raise ValueError("Provide two wings")
    if len(wing.primaries) != len(previous.primaries) or len(wing.primaries) < 2:
        raise ValueError("Use matching primary counts")
    if (
        type(segments) is not int
        or not 1 <= segments <= 128
        or type(secondaries) is not int
        or not 0 <= secondaries <= 64
        or not isfinite(lag)
        or not 0.0 <= lag <= 1.0
    ):
        raise ValueError("Check link count, secondaries and lag")
    for w in (wing, previous):
        if not all(
            len(p) == 3 and all(map(isfinite, p)) for p in (w.root, w.elbow, w.wrist, w.tip, *w.primaries)
        ):
            raise ValueError("Use finite 3D pinion stations")
    outer = []
    for j, (end, old) in enumerate(zip(wing.primaries, previous.primaries)):
        delay = lag * (1.0 - 0.42 * j / (len(wing.primaries) - 1))
        outer.append(_spine(wing.wrist, end, _minus(old, previous.wrist), delay, segments))
    inner = []

    def anchor(w, f):
        return _between(w.wrist, w.elbow, f)

    def shaft(w, f):
        last = _minus(w.primaries[-1], w.wrist)
        # Keep the trailing edge behind the elbow. In a folded wing the
        # inner primaries slide over these shorter and stiffer secondaries.
        return _unit(_between(_unit(last), (-1.0, 0.28, 0.0), f * 0.92))

    length = dist(wing.primaries[-1], wing.wrist)
    for i in range(secondaries):
        t = (i + 1) / secondaries
        a = anchor(wing, t)
        span = length * (1.0 - 0.26 * t * t)
        b = tuple(x + u * span for x, u in zip(a, shaft(wing, t)))
        inner.append(_spine(a, b, shaft(previous, t), lag * (0.58 - 0.24 * t), segments))
    return Fan(tuple(outer), tuple(inner))
