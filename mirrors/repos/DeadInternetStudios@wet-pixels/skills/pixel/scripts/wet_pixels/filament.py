"""Grow a time-stamped filament from a polyline of anchors.

A long, tapering spine is reinforced by thinner side shoots. Point positions
live in pen space. The start of each shoot is its distance from the root as
measured along the path, including any detour.
The brush can use the samples for a root, a vein or an electrical discharge.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import atan2, cos, dist, isfinite, sin
from random import Random


@dataclass(frozen=True)
class Tendril:
    depth: int
    start: float
    length: float
    path: tuple[tuple[float, float], ...]


def course(anchors, *, seed=1, grain=2.3, disorder=0.186, shoots=8, depth=2):
    """Produce linked paths. Depth zero always interpolates the given anchors."""
    path = tuple((float(x), float(y)) for x, y in anchors)
    if len(path) < 2 or not all(isfinite(x) and isfinite(y) for x, y in path):
        raise ValueError("Supply at least two finite pen positions")
    if not isfinite(grain) or grain < 0.125 or not 0 <= disorder <= 0.4:
        raise ValueError("Invalid sampling interval or spread")
    if not (type(depth) is int and 0 <= depth <= 3 and type(shoots) is int and 0 <= shoots <= 24):
        raise ValueError("Invalid junction budget")
    rng = Random(seed)
    budget = 100000

    def segment(a, b, level=0):
        nonlocal budget
        if dist(a, b) <= grain or level == 16:
            budget -= 1
            if budget < 0:
                raise ValueError("Filament exceeded the sampling limit")
            yield a
            return
        dx, dy = b[0] - a[0], b[1] - a[1]
        f = rng.uniform(0.38, 0.62)
        d = rng.uniform(-disorder, disorder)
        middle = a[0] + f * dx - d * dy, a[1] + f * dy + d * dx
        yield from segment(a, middle, level + 1)
        yield from segment(middle, b, level + 1)

    def visit(points, start, rank, branches):
        line = []
        for a, b in zip(points, points[1:]):
            if a != b:
                line.extend(segment(a, b))
        if not line:
            raise ValueError("The filament must have a length")
        line.append(points[-1])
        lengths = [0.0]
        for a, b in zip(line, line[1:]):
            lengths.append(lengths[-1] + dist(a, b))
        length = lengths[-1]
        yield Tendril(rank, start, length, tuple(line))
        if rank == depth or length < 7 * grain:
            return
        count = len(line) - 1
        for j in range(branches):
            index = min(count - 1, int((j + rng.random()) / branches * count * 0.9))
            base = line[index]
            aim = line[min(count, index + 7)]
            angle = atan2(aim[1] - base[1], aim[0] - base[0])
            angle += rng.choice((-1, 1)) * rng.uniform(0.42, 1.21)
            reach = (0.36 if rank > 0 else 0.24) * (length - lengths[index] * 0.57)
            reach *= rng.uniform(0.26, 1.07)
            if reach < grain * 2:
                continue
            tip = base[0] + cos(angle) * reach, base[1] + sin(angle) * reach
            yield from visit((base, tip), start + lengths[index], rank + 1, branches // 3)

    return tuple(visit(path, 0.0, 0, shoots))
