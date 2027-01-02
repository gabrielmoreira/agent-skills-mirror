"""Continuous measurements around a bend, for inlays, shingles and stonework.

Provide an open polyline measured in pixels. Positive offsets lie above a
horizontal stroke going left to right. Corners use mitered joins. Take a flat
painting to the canvas with at(), or measure all covered pixel centers with
map(). Neither operation interpolates the artist's ink.

Requires NumPy only when constructing a course.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Field:
    covered: object
    along: object
    across: object
    tangent: object
    length: float

    def bays(self, count):
        """Return the block number and fraction across each equal-length bay.

        End grain on the last block gets fraction one. Read only on covered pixels.
        """
        import numpy as np

        if type(count) is not int or count < 1:
            raise ValueError("A positive whole number of bays is required")
        p = self.along * (count / self.length)
        # Stabilize exact joint addresses on either side of a grid-aligned seam.
        snapped = np.rint(p)
        p = np.where(abs(p - snapped) < 1e-10, snapped, p)
        idx = np.clip(np.floor(p), 0, count - 1).astype(np.int64)
        return idx, np.clip(p - idx, 0.0, 1.0)


class Course:
    """One or more connected spans with a continuous normal at their joints."""

    def __init__(self, path):
        import numpy as np

        points = np.asarray(tuple(path), dtype=np.float64)
        if points.ndim != 2 or points.shape[1] != 2 or len(points) < 2 or not np.isfinite(points).all():
            raise ValueError("Provide two or more finite points in the plane")
        edges = np.diff(points, axis=0)
        lengths = np.hypot(*edges.T)
        if np.any(lengths <= 0):
            raise ValueError("Consecutive points must have distinct positions")
        unit = edges / lengths[:, None]
        perpendicular = np.column_stack((unit[:, 1], -unit[:, 0]))
        k = 1.0 + np.sum(unit[1:] * unit[:-1], axis=1)
        if np.any(k < 1e-9):
            raise ValueError("A reversing tangent cannot carry a miter")
        joint = (perpendicular[1:] + perpendicular[:-1]) / k[:, None]
        miters = np.vstack((perpendicular[0], joint, perpendicular[-1]))
        self._points = points
        self._lengths = lengths
        self._unit = unit
        self._normals = perpendicular
        self._miter = miters
        self._run = np.r_[0.0, np.cumsum(lengths)]
        self._shift0 = np.sum(unit * miters[:-1], axis=1)
        self._shift1 = np.sum(unit * miters[1:], axis=1)
        self.length = float(self._run[-1])

    def at(self, along, across=0.0):
        """Map physical distance and signed offset onto paired canvas coordinates.

        Scalars give one (x, y) vector. Arrays are broadcast and the final axis is XY.
        """
        import numpy as np

        s, v = np.broadcast_arrays(np.asarray(along, dtype=float), np.asarray(across, dtype=float))
        if (
            not np.isfinite(s).all()
            or not np.isfinite(v).all()
            or np.any((s < -1e-9) | (s > self.length + 1e-9))
        ):
            raise ValueError("Use finite offsets and distances within the course")
        s = np.clip(s, 0.0, self.length)
        i = np.minimum(np.searchsorted(self._run, s, "right") - 1, len(self._unit) - 1)
        t = ((s - self._run[i]) / self._lengths[i])[..., None]
        return (1 - t) * (self._points[i] + v[..., None] * self._miter[i]) + t * (
            self._points[i + 1] + v[..., None] * self._miter[i + 1]
        )

    def map(self, size, lower, upper, *, origin=(0, 0)):
        """Pull both coordinates back to a raster with inclusive band boundaries.

        Coordinates of pixel (0,0) are given by origin. At a shared miter the first
        edge owns the tangent. Remote overlaps prefer the smaller absolute offset.
        A collapsed or inverted band must be narrowed at the drawing board.
        """
        import numpy as np

        w, h = size
        if type(w) is not int or type(h) is not int or min(w, h) < 1:
            raise ValueError("Use a positive integer canvas size")
        lo, hi = float(lower), float(upper)
        zero = np.asarray(origin, dtype=float)
        if zero.shape != (2,) or not np.isfinite(zero).all() or not np.isfinite([lo, hi]).all() or lo >= hi:
            raise ValueError("Use a finite origin and two increasing finite offsets")
        diff = self._shift1 - self._shift0
        if np.any(self._lengths + np.minimum(lo * diff, hi * diff) <= 1e-10):
            raise ValueError("The band folds over a corner; use a narrower offset or soften the bend")
        a = self._points - zero
        bottom = a + lo * self._miter
        top = a + hi * self._miter
        # The four corners bound a ruled bilinear patch. Its inverse needs one
        # division because cross-sections have the same normal component.
        bounds = np.stack((bottom[:-1], bottom[1:], top[:-1], top[1:]))
        eps = 1e-9
        left = np.clip(np.ceil(bounds.min(0) - eps), 0, (w, h)).astype(int)
        right = np.clip(np.floor(bounds.max(0) + eps) + 1, 0, (w, h)).astype(int)
        covered = np.zeros((h, w), bool)
        along = np.zeros((h, w))
        across = np.zeros((h, w))
        tangent = np.zeros((h, w, 2))
        for i, ((x, y), (r, b)) in enumerate(zip(left, right)):
            if x >= r or y >= b:
                continue
            j, k = np.ogrid[y:b, x:r]
            k, j = k - a[i, 0], j - a[i, 1]
            tx, ty = self._unit[i]
            offset = k * ty - j * tx
            span = self._lengths[i] + offset * diff[i]
            u = k * tx + j * ty - offset * self._shift0[i]
            window = np.s_[y:b, x:r]
            mask = covered[window]
            v = across[window]
            accept = (
                (offset >= lo - eps)
                & (offset <= hi + eps)
                & (u >= -eps)
                & (u <= span + eps)
                & (span > 0)
                & (~mask | (np.abs(offset) < np.abs(v) - eps))
            )
            if not np.any(accept):
                continue
            v[accept] = np.clip(offset[accept], lo, hi)
            along[window][accept] = self._run[i] + self._lengths[i] * np.clip(
                u[accept] / span[accept], 0.0, 1.0
            )
            tangent[window][accept] = self._unit[i]
            mask[accept] = True
        return Field(covered, along, across, tangent, self.length)
