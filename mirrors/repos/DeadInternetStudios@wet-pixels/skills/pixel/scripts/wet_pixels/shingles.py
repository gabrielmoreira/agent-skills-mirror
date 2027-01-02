"""Continuous relief on staggered, overlapping courses of scales or shingles.

Input coordinates are in course and tile pitches. Each arc is part of an
ellipse that spans more than half a tile. The pitches can be non-uniform in
the painting, as long as the input coordinates stay on the material.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, sqrt
from typing import Any


@dataclass(frozen=True)
class Scales:
    """Visible portions, with negative and positive lane offsets across each tile."""

    course: Any
    lane: Any
    across: Any
    lip: Any
    heel: Any
    end_slope: Any
    start_slope: Any

    @property
    def fraction(self):
        """Fraction of visible length from under the previous edge to the lip."""
        return self.heel / (self.lip + self.heel)

    def bevel(self, *, rise=0.15, crown=0.083):
        """Slope derivatives of the lifted lip and rounded face in the two pitches.

        The elevation is rise*q + crown*(4q(1-q) - 4y²) where q is fraction
        and y is across. These are one-sided derivatives at joins. Convert
        them into slope per pixel using the physical widths in the drawing.
        """
        if not (isfinite(rise) and isfinite(crown)):
            raise ValueError("Check scale height")
        q = self.fraction
        along = (rise + 4.0 * crown * (1.0 - 2.0 * q)) / (self.lip + self.heel)
        cross = -along * ((1.0 - q) * self.start_slope + q * self.end_slope) - 8.0 * crown * self.across
        return along, cross


def scales(u, v, *, reach=1.48, radius=0.646):
    """Sample a single visible scale at every point, including across long seams.

    Increasing u runs toward the free edges. Lanes run across the fabric.
    Each lane j of course i is centred on v=j+(i mod 2)/2. Its outer edge
    is at u=i+reach*sqrt(1-(across/radius)^2). Earlier courses cover later
    ones. A pitch-wide flank needs only two candidate arcs, independent of
    overlap length. Exact ties at a lip belong to the earlier course.
    """
    import numpy as np

    if not (isfinite(reach) and isfinite(radius) and reach > 0.0 and radius > 0.5):
        raise ValueError("Use a positive reach and a radius larger than half a lane")
    sag = reach * (0.25 / radius / radius) / (1.0 + sqrt(1.0 - (0.5 / radius) ** 2))
    if sag >= 1.0:
        raise ValueError("Adjacent rows must leave a visible strip of each scale")
    x, y = np.broadcast_arrays(np.asarray(u, dtype=float), np.asarray(v, dtype=float))
    if (
        not np.isfinite(x).all()
        or not np.isfinite(y).all()
        or np.any(abs(x) > 2.0**40)
        or np.any(abs(y) > 2.0**40)
        or reach > 2.0**40
    ):
        raise ValueError("Expected finite, resolvable material pitches")

    def arcs(parity):
        offset = parity * 0.5
        lane = np.floor(y - offset + 0.5).astype(np.int64)
        at = y - lane - offset
        taper = np.sqrt(1.0 - (at / radius) ** 2)
        length = reach * taper
        slope = -reach * at / (radius * radius * taper)
        # Find the first lip that reaches the sample in this parity.
        row = parity + 2 * np.ceil((x - length - parity) * 0.5).astype(np.int64)
        # Recheck the two absolute lips. Subtracting length can erase a
        # one-ulp separation or reverse the result at an exact tie.
        row = np.where(row - 2 + length >= x, row - 2, row)
        row = np.where(row + length < x, row + 2, row)
        return row, lane, at, length, slope

    a, b = arcs(0), arcs(1)
    first = a[0] < b[0]
    row, lane, at, length, slope = [np.where(first, i, j) for i, j in zip(a, b, strict=True)]
    prev = np.where(first, b[3], a[3])
    start = np.where(first, b[4], a[4])
    dx = x - row
    lip = np.where(x == row + length, 0.0, np.maximum(0.0, length - dx))
    heel = np.maximum(0.0, dx + 1.0 - prev)
    return Scales(row, lane, at, lip, heel, slope, start)
