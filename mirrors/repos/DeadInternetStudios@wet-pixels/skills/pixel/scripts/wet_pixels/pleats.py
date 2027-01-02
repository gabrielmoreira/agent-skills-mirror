"""Shade a strip drawn between two matching polylines.

Each row of the artist's guide goes (x, y, relief), in canvas pixels. The
positive third axis points toward the viewer. Keep the two lines registered
and hinge the intervening cloth or stone along the chosen diagonals. The
brush returns a coverage mask, relief and plane normals. These can be exposed
in different palettes without changing the boundary by even a single pixel.

Uses the optional NumPy dependency shared with the refinement brushes.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Pleats:
    covered: object
    height: object
    normals: object

    def exposure(self, vector):
        """Clamped cosine, including zero on the reverse side."""
        import numpy as np

        direction = np.asarray(vector, dtype=np.float64)
        if direction.shape != (3,) or not np.isfinite(direction).all():
            raise ValueError("Light direction must have three finite coordinates")
        scale = np.max(np.abs(direction))
        if not scale:
            raise ValueError("Light direction must have nonzero length")
        direction = direction / scale
        light = (direction / np.linalg.norm(direction)).astype(np.float32)
        return np.clip(np.sum(self.normals * light, axis=2), 0.0, 1.0)


def pleat(size, first, second, *, reverse=()):
    """Rasterize on integer centers, joining the start of one edge to the
    end of the other. Give seam indices in reverse to flip selected diagonals.
    A crease may overlap another. Highest relief wins, with earlier faces
    retaining equal-height edges. Zero-area triangles deposit no pixels.
    """
    import numpy as np

    w, h = size
    if type(w) is not int or type(h) is not int or min(w, h) <= 0:
        raise ValueError("Positive integer canvas dimensions required")
    top = np.asarray(tuple(first), dtype=np.float64)
    base = np.asarray(tuple(second), dtype=np.float64)
    if (
        top.ndim != 2
        or top.shape[1] != 3
        or len(top) < 2
        or top.shape != base.shape
        or not np.isfinite(top).all()
        or not np.isfinite(base).all()
    ):
        raise ValueError("Use a matched pair of guides with at least two finite XYZ points each")
    turn = tuple(reverse)
    if any(type(i) is not int or not 0 <= i < len(top) - 1 for i in turn):
        raise ValueError("Invalid seam index")
    turn = set(turn)
    relief = np.full((h, w), -np.inf, dtype=np.float64)
    normals = np.zeros((h, w, 3), dtype=np.float32)

    def face(a, b, c):
        lo = np.minimum.reduce([a, b, c])
        hi = np.maximum.reduce([a, b, c])
        left = max(0, int(np.ceil(lo[0])))
        top = max(0, int(np.ceil(lo[1])))
        right = min(w, int(np.floor(hi[0])) + 1)
        bottom = min(h, int(np.floor(hi[1])) + 1)
        if left >= right or top >= bottom:
            return
        d = b - a
        e = c - a
        z = d[0] * e[1] - d[1] * e[0]
        if z == 0.0:
            return
        nx = (d[1] * e[2] - d[2] * e[1]) / z
        ny = (d[2] * e[0] - d[0] * e[2]) / z
        y, x = np.ogrid[top:bottom, left:right]
        u = ((x - a[0]) * e[1] - (y - a[1]) * e[0]) / z
        v = (-(x - a[0]) * d[1] + (y - a[1]) * d[0]) / z
        depth = a[2] + u * d[2] + v * e[2]
        current = relief[top:bottom, left:right]
        eps = 2.0e-10
        inside = (u >= -eps) & (v >= -eps) & ((u + v) <= 1.0 + eps) & (depth > current + eps)
        current[inside] = depth[inside]
        normals[top:bottom, left:right][inside] = np.array([nx, ny, 1.0]) / np.hypot(np.hypot(nx, ny), 1.0)

    for i in range(len(top) - 1):
        a, b, c, d = top[i], top[i + 1], base[i + 1], base[i]
        if i in turn:
            face(a, b, d)
            face(d, b, c)
        else:
            face(a, b, c)
            face(a, c, d)
    mask = np.isfinite(relief)
    relief[~mask] = 0.0
    return Pleats(mask, relief, normals)
