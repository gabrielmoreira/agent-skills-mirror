"""Round, tapered pressure strokes for strokes only a few pixels wide.

Every knot is (x, y, radius) in pixel-centre coordinates. Segments join
discs of linearly varying radius, with round joins and ends. Paint one
continuous rim, without a dark seam at an elbow or a twig joint.
"""

from __future__ import annotations
from dataclasses import dataclass
from math import ceil, floor, hypot, isfinite, sqrt
from numbers import Real


@dataclass(frozen=True)
class Mark:
    pixel: tuple[int, int]
    depth: float
    distance: float
    side: float


def _real(value):
    return isinstance(value, Real) and not isinstance(value, bool) and isfinite(value)


class Nib:
    """A small reusable footprint. An inset thins the entire stroke equally.

    Each mark records its distance inside the winning disc, arclength of
    that disc centre, and signed perpendicular distance to the centreline.
    Ties at a joint go to its earlier segment. Coordinates are absolute.
    """

    def __init__(self, *knots):
        if not knots or any(
            not isinstance(p, (tuple, list)) or len(p) != 3 or not all(_real(v) for v in p) or p[2] < 0
            for p in knots
        ):
            raise ValueError("Give finite (x, y, nonnegative radius) knots")
        found = {}
        traveled = 0.0
        cost = 0
        for (x, y, r), (u, v, s) in zip(knots, knots[1:] or knots):
            dx, dy, dr = u - x, v - y, s - r
            length = hypot(dx, dy)
            root = sqrt(max(0, (length - dr) * (length + dr)))
            left, right = ceil(min(x - r, u - s)), floor(max(x + r, u + s))
            top, bottom = ceil(min(y - r, v - s)), floor(max(y + r, v + s))
            cost += (right - left + 1) * (bottom - top + 1)
            if cost > 4_194_304:
                raise ValueError("Split large strokes into smaller patches")
            for j in range(top, bottom + 1):
                for i in range(left, right + 1):
                    a, b = i - x, j - y
                    side = (dx * b - dy * a) / length if length else 0.0
                    # Minimise |p - centre(t)| - radius(t). When a disc
                    # contains the other, the larger end covers the sweep.
                    if root:
                        t = ((a * dx + b * dy) / length + dr * abs(side) / root) / length
                        t = min(1.0, max(0.0, t))
                    else:
                        t = float(s > r)
                    depth = r + dr * t - hypot(a - dx * t, b - dy * t)
                    if depth < -1e-10:
                        continue
                    key = (i, j)
                    if key not in found or found[key].depth < depth - 1e-10:
                        found[key] = Mark(key, max(0.0, depth), traveled + t * length, side)
            traveled += length
        self.length = traveled
        self.marks = tuple(found.values())

    def points(self, inset=0):
        """Return the included pixel centres. Boundary samples count as ink."""
        if not _real(inset) or inset < 0:
            raise ValueError("Use a nonnegative, finite inset")
        return tuple(v.pixel for v in self.marks if v.depth + 1e-10 >= inset)

    def ink(self, brush, color, *, inset=0):
        points = self.points(inset)
        if points:
            brush.dot(color, *points)
