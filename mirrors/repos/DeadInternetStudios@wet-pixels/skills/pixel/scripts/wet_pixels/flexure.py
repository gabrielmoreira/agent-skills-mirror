"""Seekable elastic props for hand-keyed motion, with no stretch along the cane.

Work in floating-point drawing units. The artist supplies the hand angle, the
sweep from inertia and a point for the end of the line. A one-coordinate bend
brings the tip within reach. Its remaining error is exposed to the caller.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, dist, exp, hypot, isfinite, pi, sin

Point = tuple[float, float]


def _links(segments):
    if type(segments) is not int or not 2 <= segments <= 256:
        raise ValueError("Use 2 to 256 links")


def lag(angle, t: float, frequency: float, decay: float, *, window=0.56, samples=48) -> float:
    """Angular displacement of an underdamped tip after a moving hand.

    Integrate the impulse response of a linear second-order lag over recent
    samples. The input must be an unwrapped angle. Difference from the present
    before integration so stationary hands always give zero deflection.
    """
    if not all(map(isfinite, (t, frequency, decay, window))) or min(frequency, decay, window) <= 0:
        raise ValueError("Give finite positive frequency, decay and history length")
    if type(samples) is not int or not 2 <= samples <= 4096:
        raise ValueError("Use 2 to 4096 samples")
    omega = frequency * 2 * pi
    h = window / samples
    now = angle(t)
    integral = 0.0
    for i in range(samples):
        age = (i + 0.5) * h
        integral += (angle(t - age) - now) * exp(-age * decay) * sin(omega * age)
    return integral * (omega * omega + decay * decay) * h / omega


def thread(a: Point, b: Point, length: float, *, down: Point = (0.0, 1.0), segments=24):
    """Hang a line, satisfying length on the polygon that will be drawn.

    The parabolic family is parameterized by the load direction. When both
    anchors lie on the plumb line, a slight crosswind keeps the fold visible.
    Pull a short line straight and use the distance to check the deficit.
    """
    _links(segments)
    if not all(map(isfinite, (*a, *b, *down, length))) or not 0 <= length <= 1e6 or not hypot(*down):
        raise ValueError("Use finite anchors, a nonzero load and a positive or zero length")
    x, y = a
    dx, dy = b[0] - x, b[1] - y
    fx, fy = down
    norm = hypot(fx, fy)
    fx, fy = fx / norm, fy / norm
    chord = hypot(dx, dy)
    if abs(dx * fy - dy * fx) < 0.001 * chord:
        fx, fy = fx - 0.053 * fy, fy + 0.053 * fx

    def knots(depth):
        points = [a]
        for i in range(1, segments):
            u = i / segments
            v = depth * 4 * u * (1 - u)
            points.append((x + u * dx + fx * v, y + u * dy + fy * v))
        points.append(b)
        return tuple(points)

    if length <= chord:
        return knots(0.0)
    lo = 0.0
    hi = length
    for i in range(34):
        mid = (lo + hi) * 0.5
        row = knots(mid)
        current = sum(dist(s, t) for s, t in zip(row, row[1:]))
        if current < length:
            lo = mid
        else:
            hi = mid
    return knots((lo + hi) * 0.5)


@dataclass(frozen=True)
class Bent:
    points: tuple[Point, ...]
    bend: float
    miss: float

    @property
    def tip(self):
        return self.points[-1]


def cane(
    origin: Point,
    angle: float,
    length: float,
    *,
    sweep=0.0,
    segments=18,
    anchor: Point | None = None,
    reach=0.0,
    limit=pi * 0.62,
) -> Bent:
    """Solve using the first bending mode of a tapered, jointed pole.

    Each segment advances a fixed distance. The first is fixed to the grip.
    Sweep is an artist's angular offset at the free tip. Bend is the smallest
    additional angular displacement towards the anchor on the near branch.
    If no exact pose exists, return the nearest tip on that branch and its miss.
    """
    _links(segments)
    if (
        not all(map(isfinite, (*origin, length, angle, sweep, reach, limit)))
        or length <= 0
        or reach < 0
        or not 0 <= limit <= pi
    ):
        raise ValueError("Check finite geometry, length and angular limit")
    if anchor is not None and not all(map(isfinite, anchor)):
        raise ValueError("Expected finite contact")
    ds = length / segments
    joints = []
    for j in range(segments):
        u = j / (segments - 1)
        joints.append((angle + sweep * u * u * (2.0 - u), u * (0.68 + 1.12 * u - 0.8 * u * u)))

    def form(bend):
        x, y = origin
        points = [origin]
        tx = ty = 0.0
        for theta, weight in joints:
            a = theta + bend * weight
            dx = cos(a) * ds
            dy = sin(a) * ds
            x += dx
            y += dy
            tx -= weight * dy
            ty += weight * dx
            points.append((x, y))
        if anchor is None:
            return tuple(points), 0.0, 0.0
        dx = x - anchor[0]
        dy = y - anchor[1]
        return tuple(points), hypot(dx, dy) - reach, tx * dx + ty * dy

    points, error, gradient = form(0.0)
    if error <= 0.0 or not limit or abs(gradient) < 1.0e-12:
        return Bent(points, 0.0, max(error, 0.0))
    sign = -1.0 if gradient > 0 else 1.0
    lo = 0.0
    hi = limit
    # Bisect to the first reachable angle, or the nearest stationary point.
    for i in range(34):
        mid = 0.5 * (lo + hi)
        _, gap, slope = form(sign * mid)
        if gap > 0.0 and sign * slope < 0.0:
            lo = mid
        else:
            hi = mid
    bend = sign * hi
    points, error, _ = form(bend)
    return Bent(points, bend, max(0.0, error))
