"""Staggered world-space footfalls for many-legged painted creatures.

The route is the path of a body, before bounce. Each foot is locked to the
point midway through its stance. Lead-in and run-out half beats let a short
scuttle finish with all the feet in the same stance in which it started.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import floor, hypot, isfinite, pi, sin, ulp


@dataclass(frozen=True)
class Leg:
    x: float
    y: float
    phase: float
    clearance: float = 2.0

    def __post_init__(self):
        if not all(map(isfinite, (self.x, self.y, self.phase, self.clearance))) or self.clearance < 0:
            raise ValueError("Give each foot a finite offset, phase and nonnegative clearance")


@dataclass(frozen=True)
class Touch:
    x: float
    y: float
    lift: float
    planted: bool


def step(route, progress, legs, *, cycles, duty=0.59):
    """Return (body_xy, contacts) at progress 0..1 on a route with fixed heading.

    Foot locations are on the ground plane. Height is separate so it can be
    projected in any view or used to cue dust, footprints or ripples. The
    route is callable at any normalized location in 0..1, with no history.
    """
    if not isfinite(progress) or not 0 <= progress <= 1:
        raise ValueError("Choose a progress fraction from zero to one")
    if not isfinite(cycles) or not 0 < cycles < 1.0e6 or not 0 < duty < 1:
        raise ValueError("Use positive cycles and a stance fraction strictly between zero and one")
    feet = tuple(legs)
    if not feet or not all(isinstance(v, Leg) for v in feet):
        raise ValueError("Give one or more legs")
    t = progress * (cycles + 2.0) - 1.0

    def at(m):
        x, y = route(min(1.0, max(0.0, m / cycles)))
        if not isfinite(x) or not isfinite(y):
            raise ValueError("The route must return finite xy points")
        return float(x), float(y)

    # Calculated lift-off and landing beats can be a few ulps to either
    # side of a stance boundary after converting seconds to strides.
    epsilon = 4 * ulp(max(1.0, abs(t) + 1.0))
    pos = at(t)
    out = []
    for foot in feet:
        phase = foot.phase % 1.0
        i = floor(t - phase + duty * 0.5 + epsilon)
        center = i + phase
        a, b = at(center)
        u = (t - center - duty * 0.5) / (1.0 - duty)
        z = 0.0
        planted = True
        if t - center - duty * 0.5 > epsilon:
            x, y = at(center + 1.0)
            distance = hypot(x - a, y - b)
            if distance > 0.0:
                u = min(u, 1.0)
                k = u * u * (3.0 - 2.0 * u)
                a = a * (1.0 - k) + x * k
                b = b * (1.0 - k) + y * k
                z = min(distance * 0.66, foot.clearance) * sin(pi * u) ** 1.35
                planted = u == 1.0
        out.append(Touch(a + foot.x, b + foot.y, z, planted))
    return pos, tuple(out)
