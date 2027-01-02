"""Radial sheets of water with ballistic crests for a shallow camera.

Each rib starts at the same impact. A few coherent bends lift fingers of water
from the rim. The top goes into free flight as the membrane drains back to the
pool. Both sides of the sheet, the detached drops and the secondary impacts
are sampled in the same local time, including when seeking in reverse.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, isfinite, sin, tau
from random import Random

Point = tuple[float, float]


@dataclass(frozen=True)
class Rib:
    direction: Point
    speed: float
    lift: float
    fracture: float
    radius: float


@dataclass(frozen=True)
class Crest:
    base: Point
    top: Point
    previous: Point
    strength: float
    front: bool


@dataclass(frozen=True)
class Impact:
    point: Point
    time: float
    speed: float


class Crown:
    """The camera compresses the second horizontal axis by pitch.

    Speed, lift and gravity are measured in drawing pixels and seconds.
    Drift is a pair of horizontal velocities before foreshortening.
    """

    def __init__(
        self, point, radius, speed, lift, gravity, *, pitch=0.29, rays=32, seed=0, drift=(0.0, 0.0)
    ):
        if not (
            len(point) == len(drift) == 2
            and all(map(isfinite, (*point, radius, speed, lift, gravity, pitch, *drift)))
            and radius >= 0
            and min(speed, lift, gravity) > 0
            and 0 <= pitch <= 1
        ):
            raise ValueError("Check impact, speeds, drift and camera pitch")
        if type(rays) is not int or not 4 <= rays <= 512 or type(seed) is not int:
            raise ValueError("Supply 4 to 512 rays and an integer seed")
        self.gravity = gravity
        self.point = tuple(point)
        self.drift = drift[0], drift[1] * pitch
        rng = Random(seed)
        a, b, c = (rng.random() * tau for _ in range(3))
        ribs = []
        for j in range(rays):
            t = (j + rng.uniform(-0.17, 0.17)) * tau / rays
            pattern = 0.26 * cos(4 * t + a) + 0.21 * cos(7 * t + b) + 0.13 * sin(11 * t + c)
            rise = lift * (0.88 + pattern + rng.uniform(-0.08, 0.08))
            out = speed * (1.07 - 0.38 * pattern + rng.uniform(-0.18, 0.18))
            break_time = min(rise * 1.72, lift * rng.uniform(0.48, 0.97)) / gravity
            ribs.append(
                Rib((cos(t), sin(t) * pitch), out, rise, break_time, radius * rng.uniform(0.73, 1.22))
            )
        self.ribs = tuple(ribs)
        self.impacts = tuple(self._impact(r) for r in ribs)

    def _foot(self, rib, t):
        x, y = self.point
        dx, dy = rib.direction
        r = rib.radius + t * rib.speed
        return x + r * dx + t * self.drift[0], y + r * dy + t * self.drift[1]

    def _point(self, rib, t):
        x, y = self._foot(rib, t)
        return x, y - (rib.lift - 0.5 * self.gravity * t) * t

    def _impact(self, rib):
        end = 2 * rib.lift / self.gravity
        return Impact(self._foot(rib, end), end, rib.lift)

    def sample(self, time: float, *, shutter=0.014) -> tuple[Crest | None, ...]:
        """Keep angular indices stable, returning None for spent ribs."""
        if not isfinite(time) or not isfinite(shutter) or shutter < 0:
            raise ValueError("Give finite local time and nonnegative shutter")
        out = []
        for rib, impact in zip(self.ribs, self.impacts):
            if time < 0 or time >= impact.time:
                out.append(None)
                continue
            # The root spreads more slowly than the crest. When adhesion
            # fails, the separated rim continues along its original parabola.
            f = min(time / rib.fracture, 1.0)
            strength = 1.0 - f * f * (3.0 - 2.0 * f)
            out.append(
                Crest(
                    self._foot(rib, time * 0.34),
                    self._point(rib, time),
                    self._point(rib, max(0.0, time - shutter)),
                    strength,
                    rib.direction[1] >= 0,
                )
            )
        return tuple(out)
