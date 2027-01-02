"""Spend a limited set of cels on forces the wind can actually exert.

Every exposure is the exact rest drive or a point on one of two signed
sweeps of a torus. This keeps the phase relation of *each* sine/cosine pair
and the strength shared by all five coefficients. No restriction to a plane
and no interpolation of paint. NumPy is only needed when authoring.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Rose:
    """Five forcing coefficients and six affine score coefficients per pose."""

    drives: object
    scores: object

    def record(self):
        """Value for a landscape wind actor's windrose field, rest first."""
        return self.scores.tolist()

    def nearest(self, drive):
        """Index of the first best cel for one or more five-column drives."""
        import numpy as np

        d = np.asarray(drive, dtype=float)
        if d.shape[-1:] != (5,) or not np.isfinite(d).all():
            raise ValueError("Supply finite wind vectors with five columns")
        return np.argmax(d @ self.scores[:, 1:].T + self.scores[:, 0], axis=-1)


def rose(
    response, *, spacing=0.24, relative=0.06, gust=0.08, limit=1.22, angles=2048, levels=7, budget=511
):
    """Cover sampled forcings in the displacement metric, outwards in pairs.

    Supply a matrix J of landmark displacements in pixels, with one column
    each for mean, sin(a), cos(a), sin(b), cos(b). Scale the rows so that
    ||J d|| is the desired error measure. For RMS error per tip, stack X
    and Y rows for each tip and divide by sqrt(tip count).

    Stop at budget or once all quadrature points are within
      spacing + relative * ||J d|| + gust * abs(strength) / limit
    in the linearized metric. The tolerance does not bound unsampled wind
    or rotations after the linear solve. Every drive may still be painted
    using full finite rotation and the original branch lengths.
    """
    import numpy as np

    j = np.asarray(response, dtype=float)
    if j.ndim != 2 or j.shape[1] != 5 or not len(j) or not np.isfinite(j).all():
        raise ValueError("Supply finite displacements with five columns")
    if (
        not all(isfinite(x) for x in (spacing, relative, gust, limit))
        or spacing <= 0
        or relative < 0
        or gust < 0
        or limit <= 0
    ):
        raise ValueError("Invalid wind or error bounds")
    if (
        not all(type(n) is int and n > 0 for n in (angles, levels, budget))
        or budget > 4096
        or angles * levels > 1048576
    ):
        raise ValueError("Use positive sample counts, up to 2**20 samples and 4096 poses")

    # A spiral avoids spending all the samples on the same intersections
    # of two short angular grids. The origin is a protected exposure.
    t = np.arange(angles, dtype=float) * 2 * np.pi
    a = t / angles
    b = t * 0.6180339887498949
    circle = np.stack((np.ones_like(a), np.sin(a), np.cos(a), np.sin(b), np.cos(b)), 1)
    strength = np.arange(1, levels + 1) * (limit / levels)
    d = (circle[None, :, :] * strength[:, None, None]).reshape(-1, 5)
    # A thin triangular factor leaves at most five coordinates per
    # sample, while keeping distances to close neighbours well scaled.
    basis = np.linalg.qr(j, mode="r")
    points = d @ basis.T

    def norm2(x):
        return np.einsum("ij,ij->i", x, x)

    length2 = norm2(points)
    tolerance = spacing + relative * np.sqrt(length2) + gust * (d[:, 0] / limit)
    if not np.isfinite(length2).all() or not np.isfinite(tolerance).all():
        raise ValueError("Displacement outside numeric range")

    # In squared distance to an exposure p, the query norm is common to
    # all poses. Keep only the remaining affine part in the bank.
    error2 = length2.copy()
    drives = [np.zeros(5)]
    scores = [np.zeros(6)]
    for _ in range((budget - 1) // 2):
        with np.errstate(over="ignore"):
            uncovered = np.sqrt(error2) / tolerance
        k = np.argmax(uncovered)
        if uncovered[k] <= 1.0:
            break
        p = d[k]
        slope = 2.0 * (basis.T @ points[k])
        intercept = -length2[k]
        if intercept >= 0.0 or not np.isfinite(slope).all():
            raise ValueError("Degenerate displacement metric")
        # Direct differences keep a chosen sample's distance exactly zero.
        error2 = np.minimum(error2, np.minimum(norm2(points - points[k]), norm2(points + points[k])))
        drives.extend([p, -p])
        scores.extend([np.r_[intercept, slope], np.r_[intercept, -slope]])
    return Rose(np.asarray(drives), np.asarray(scores))
