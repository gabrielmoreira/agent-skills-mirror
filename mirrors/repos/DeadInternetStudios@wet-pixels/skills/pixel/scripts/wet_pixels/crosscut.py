"""Cross sections of a pressure painting perpendicular to the ground.

View axes are (right, down, toward us), in equal physical units. Ground and
altitude are *projected* distances. A point painted at y has y = ground -
altitude. The sections are useful to light the back of a drawing and to cast
through openings without keeping a voxel model in the renderer.
"""

from __future__ import annotations

from math import isfinite, sqrt

from .marrow import Bark, _span


def _pitch(pitch):
    p = float(pitch)
    if not 0.0 < p < 1.0:
        raise ValueError("Pitch is the ground foreshortening, strictly between 0 and 1")
    return p, sqrt(1.0 - p * p)


def resolve(y, depth, *, pitch=0.411):
    """Return projected ground, altitude for parallel elevation and depth samples."""
    import numpy as np

    p, v = _pitch(pitch)
    ground = p * (p * np.asarray(y, dtype=float) + v * np.asarray(depth, dtype=float))
    return ground, ground - y


def _axis(values):
    import numpy as np

    a = np.asarray(values, dtype=float)
    if a.ndim != 1 or not a.size or not np.isfinite(a).all() or np.any(np.diff(a) <= 0.0):
        raise ValueError("Sample each axis at strictly increasing, finite coordinates")
    return a


def slices(bark: Bark, x, altitude, ground, *, pitch=0.411, thickness=0.0):
    """Return a boolean solid indexed [ground, altitude, x].

    The axes may be nonuniform and may extend past the original drawing.
    A nonzero thickness covers the closed slab centred on each ground line,
    retaining thin branches between planes. The other axes sample centres.
    """
    import numpy as np

    if not isinstance(bark, Bark):
        raise ValueError("Supply the pressure drawing, including its underlying paths")
    p, v = _pitch(pitch)
    width = float(thickness)
    if not isfinite(width) or width < 0.0:
        raise ValueError("Supply a finite nonnegative projected slab thickness")
    X = _axis(x)
    H = _axis(altitude) / v
    G = _axis(ground)
    # A linearly tapered span is the convex hull of its endpoint balls.
    # After the change of basis each ray therefore crosses at most one
    # closed interval per span. Trace both ends before taking the union:
    # merging the outer silhouettes first would seal real interior gaps.
    count = np.zeros((G.size + 1, H.size, X.size), np.int32)
    reverse = np.array([1.0, 1.0, -1.0, 1.0])
    for row in bark.lines:
        path = row.copy()
        path[:, 1] = p * row[:, 2] - v * row[:, 1]
        path[:, 2] = v * row[:, 2] + p * row[:, 1]
        for a, b in zip(path, path[1:]):
            lo = np.minimum(a[:2] - a[3], b[:2] - b[3])
            hi = np.maximum(a[:2] + a[3], b[:2] + b[3])
            i0, i1 = X.searchsorted(lo[0]), X.searchsorted(hi[0], side="right")
            j0, j1 = H.searchsorted(lo[1]), H.searchsorted(hi[1], side="right")
            if i0 == i1 or j0 == j1:
                continue
            u, w = np.meshgrid(X[i0:i1], H[j0:j1])
            upper = _span(a, b, u, w)[0]
            below = _span(a * reverse, b * reverse, u, w)[0]
            j, i = np.nonzero(np.isfinite(upper) & np.isfinite(below))
            start = G.searchsorted(-p * below[j, i] - width * 0.5)
            stop = G.searchsorted(p * upper[j, i] + width * 0.5, side="right")
            valid = stop > start
            # Every (j,i) is unique within this span. The increments do
            # not depend on the number, spacing or width of ground slabs.
            at = (j0 + j[valid], i0 + i[valid])
            count[(start[valid], *at)] += 1
            count[(stop[valid], *at)] -= 1
    np.cumsum(count, axis=0, out=count)
    return count[:-1] > 0


def overhead(bark: Bark, size, *, origin=(0, 0), pitch=0.411):
    """Trace the same pressure strokes from above.

    Columns point right, rows run along the ground towards the viewer.
    Depth in this view is altitude in the original physical units.
    """
    import numpy as np

    if not isinstance(bark, Bark):
        raise ValueError("Supply the original pressure drawing")
    p, v = _pitch(pitch)
    out = Bark(size, origin=origin)
    for row in bark.lines:
        x, y, d, r = row.T
        out.trace(np.column_stack((x, p * y + v * d, p * d - v * y, r)))
    return out


def coating(view: Bark, plan: Bark, thickness, *, pitch=0.411):
    """Project a coating of vertical square columns into the original view.

    Return the visible front depth and the flat index of the supplying
    pixel in plan. Misses and occluded cells are marked -inf and -1.
    Height in plan, and thickness above it, use physical units. The sample
    centres in plan are one unit apart, without foreshortening.
    """
    import numpy as np

    if not isinstance(view, Bark) or not isinstance(plan, Bark):
        raise ValueError("Supply the original and overhead pressure drawings")
    t = np.asarray(thickness, dtype=float)
    if t.shape != plan.depth.shape or not np.isfinite(t).all() or np.any(t < 0):
        raise ValueError("Supply nonnegative depths matching the overhead grid")
    p, v = _pitch(pitch)
    # The projected interval of the box is exact. On each scanline the
    # last hit is limited either by the near face or the top of the box.
    row, col = np.nonzero(plan.mask & (t > 0))
    x = col + plan.origin[0] - view.origin[0]
    q = row + plan.origin[1]
    lo = plan.depth[row, col]
    hi = lo + t[row, col]
    w, h = view.size
    start = np.clip(np.ceil(p * (q - 0.5) - v * hi - view.origin[1]), 0, h).astype(int)
    stop = np.clip(np.floor(p * (q + 0.5) - v * lo - view.origin[1]) + 1, 0, h).astype(int)
    n = np.where((x >= 0) & (x < w), stop - start, 0)
    times = np.cumsum(n)
    index = np.repeat(np.arange(n.size), n)
    y = (start + n - times)[index] + np.arange(index.size)
    at = (y, x[index])
    b = y + view.origin[1]
    z = np.minimum((q[index] + 0.5 - p * b) / v, (hi[index] + v * b) / p)
    front = np.full_like(view.depth, -np.inf)
    np.maximum.at(front, at, z)
    front[front <= view.depth] = -np.inf
    ids = row * plan.size[0] + col
    src = np.full(front.shape, plan.depth.size, dtype=np.intp)
    np.minimum.at(src, at, np.where(front[at] == z, ids[index], plan.depth.size))
    src[src == plan.depth.size] = -1
    return front, src
