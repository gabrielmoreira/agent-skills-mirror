"""Displaced water from a moving solid. Integrate clipped faces, not a silhouette.

Vertical rays may meet any number of layers. The signed integral of (z - water)
over the projected wet faces counts each interval once. A closing cap would
lie exactly on the water plane and contributes zero, as do the cell side walls.
"""

from __future__ import annotations

from numbers import Integral, Real
from math import isfinite


def _scalar(v):
    return isinstance(v, Real) and not isinstance(v, bool) and isfinite(v)


def _trim(p, count, axis, side, limit):
    """Clip a batch of convex polygons. Keep a vertex on the plane once."""
    import numpy as np

    # Five half-spaces can each grow a triangle by at most one corner.
    col = np.arange(p.shape[1])
    row = np.arange(len(p))[:, None]
    prev = (col - 1) % np.maximum(1, count[:, None])
    v = (p[..., axis] - limit) * side
    before = v[row, prev]
    active = col < count[:, None]
    keep = (v >= 0.0) & active
    cross = (((before > 0.0) & (v < 0.0)) | ((before < 0.0) & (v > 0.0))) & active
    prefix = np.cumsum(keep.astype(np.int8) + cross, axis=1)
    result = np.zeros((len(p), p.shape[1] + 1, 3))
    i, j = np.nonzero(cross)
    u = p[i, prev[i, j]]
    f = before[i, j] / (before[i, j] - v[i, j])
    at = prefix[i, j] - 1 - keep[i, j].astype(int)
    result[i, at] = u + (p[i, j] - u) * f[:, None]
    # Snap the constrained component to eliminate slivers at shared edges.
    result[i, at, axis] = limit if np.ndim(limit) == 0 else limit[i, 0]
    i, j = np.nonzero(keep)
    result[i, prefix[i, j] - 1] = p[i, j]
    return result, prefix[:, -1]


def _bins(p, count, lo, width, height, out):
    import numpy as np

    # Expand only triangle boxes, in bounded working sets so a large face
    # spanning a small-pitch grid does not allocate a triangle per pixel.
    end = (width * height).cumsum()
    for start in range(0, int(end[-1]), 32768):
        slot = np.arange(start, min(start + 32768, end[-1]))
        tri = np.searchsorted(end, slot, side="right")
        cell = slot - np.r_[0, end[:-1]][tri]
        x = lo[tri, 0] + cell % width[tri]
        y = lo[tri, 1] + cell // width[tri]
        v = p[tri]
        n = count[tri]
        for axis, lower in enumerate((x, y)):
            v, n = _trim(v, n, axis, 1, lower[:, None])
            v, n = _trim(v, n, axis, -1, lower[:, None] + 1)
        # A fan from the first corner. The integral of an affine depth
        # on each triangle is its signed area times the mean vertex depth.
        a = v[:, :1]
        b = v[:, 1:-1] - a
        c = v[:, 2:] - a
        twice = b[..., 0] * c[..., 1] - b[..., 1] * c[..., 0]
        depth3 = (v[:, 2:, 2] + v[:, 1:-1, 2]) + a[..., 2]
        volume = np.where(np.arange(2, v.shape[1]) < n[:, None], twice * depth3, 0.0).sum(axis=1) / 6.0
        np.add.at(out, (y, x), volume)


def columns(points, triangles, size, *, origin=(0.0, 0.0), spacing=1.0, water=0.0):
    """Signed volume per square cell below a horizontal free surface.

    points is a finite N×3 table, triangles are integer triples oriented
    counterclockwise as seen from outside a closed solid. Reverse all faces
    to subtract a cavity. Cell (x,y) has lower edges at origin + spacing*(x,y).
    The image has shape (height,width), with size supplied as (width,height).
    """
    import numpy as np

    if (
        not isinstance(size, (tuple, list))
        or len(size) != 2
        or not all(isinstance(x, Integral) and not isinstance(x, bool) and 1 <= x <= 4096 for x in size)
    ):
        raise ValueError("Use a width and height in 1..4096")
    if not _scalar(spacing) or spacing <= 0.0 or not _scalar(water):
        raise ValueError("Use positive spacing and a finite water level")
    if (
        not isinstance(origin, (tuple, list, np.ndarray))
        or np.ndim(origin) != 1
        or len(origin) != 2
        or not all(_scalar(x) for x in origin)
    ):
        raise ValueError("Use a finite (x,y) origin")
    vertices = np.asarray(points)
    cells = np.asarray(triangles)
    if (
        vertices.ndim != 2
        or vertices.shape[1] != 3
        or vertices.dtype.kind not in "iuf"
        or not len(vertices)
        or not np.isfinite(vertices).all()
    ):
        raise ValueError("Expected finite 3D points")
    if (
        cells.ndim != 2
        or cells.shape[1] != 3
        or cells.dtype.kind not in "iu"
        or not len(cells)
        or np.any(cells < 0)
        or np.any(cells >= len(vertices))
    ):
        raise ValueError("Expected triples of valid vertex indices")
    out = np.zeros((int(size[1]), int(size[0])))
    vertex = vertices.astype(float)
    with np.errstate(over="ignore", invalid="ignore"):
        vertex[:, :2] = (vertex[:, :2] - origin) / spacing
        vertex[:, 2] -= water
    if not np.isfinite(vertex).all():
        raise ValueError("Transformed coordinates exceed floating-point range")
    for start in range(0, len(cells), 65536):
        f = vertex[cells[start : start + 65536]]
        f = f[np.min(f[..., 2], axis=1) < 0.0]
        if not len(f):
            continue
        v, n = _trim(f, np.full(len(f), 3), 2, -1, 0.0)
        valid = np.arange(v.shape[1]) < n[:, None]
        xy = np.where(valid[..., None], v[..., :2], v[:, :1, :2])
        lo = np.floor(np.clip(xy.min(axis=1), 0, size)).astype(int)
        hi = np.ceil(np.clip(xy.max(axis=1), 0, size)).astype(int)
        width, height = (hi - lo).T
        _bins(v, n, lo, width, height, out)
    with np.errstate(over="ignore", invalid="ignore"):
        out *= spacing
        out *= spacing
    if not np.isfinite(out).all():
        raise ValueError("Volume exceeds floating-point range")
    return out
