"""Cut interlocking cells on a warped ground plane.

For carving a rim the important neighbour is the nearest *edge*, which
need not be the site with the second lowest power. The field below measures
the distance to all separating planes within a finite tool radius.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Slabs:
    owner: object
    neighbour: object
    margin: object
    normal: object


def cut(x, y, sites, *, weights=None, radius=4.0):
    """Sample a planar power diagram at arbitrary material coordinates.

    Sites are distinct XY pairs, weights are signed offsets in squared
    distance units. The smallest squared distance minus weight wins, with
    ties going to the first site. Return the winning site, the neighbour
    across the closest edge, distance capped at radius, and unit normal
    pointing out of the winning cell. At and beyond radius, neighbour is
    -1 and normal zero. Inputs x and y broadcast to the output shape.
    """
    import numpy as np

    p = np.asarray(sites, dtype=float)
    if p.ndim != 2 or p.shape[1] != 2 or not p.size or not np.isfinite(p).all():
        raise ValueError("Supply finite XY sites")
    if len(np.unique(p, axis=0)) != len(p):
        raise ValueError("Use distinct sites")
    if not isfinite(radius) or radius <= 0.0:
        raise ValueError("Use a positive finite tool radius")
    w = np.zeros(len(p)) if weights is None else np.asarray(weights, dtype=float)
    if w.shape != (len(p),) or not np.isfinite(w).all():
        raise ValueError("Use one finite offset per site")
    a, b = np.broadcast_arrays(np.asarray(x, dtype=float), np.asarray(y, dtype=float))
    points = np.column_stack((a.ravel(), b.ravel()))
    if not np.isfinite(points).all():
        raise ValueError("Supply finite sample points")
    winner = np.empty(len(points), dtype=np.intp)
    near = np.full(len(points), -1, dtype=np.intp)
    margin = np.full(len(points), float(radius))
    normal = np.zeros_like(points)
    result = Slabs(
        winner.reshape(a.shape),
        near.reshape(a.shape),
        margin.reshape(a.shape),
        normal.reshape(a.shape + (2,)),
    )
    if not points.size:
        return result

    # Group samples by material tile. A site cannot own any point in
    # the expanded tile if it loses to one competitor on every corner:
    # differences of power are affine. Outside that box even the nearest
    # point on an edge is beyond the requested radius.
    pitch = max(16.0, radius * 3.0)
    u, v = np.floor(points.T / pitch)
    order = np.lexsort((u, v))
    changes = (np.diff(u[order]) != 0) | (np.diff(v[order]) != 0)
    borders = np.r_[0, np.flatnonzero(changes) + 1, len(points)]
    for start, stop in zip(borders, borders[1:]):
        ids = order[start:stop]
        center = points[ids]
        lo = center.min(axis=0)
        hi = center.max(axis=0)
        mid = (lo + hi) * 0.5
        span = (hi - lo) * 0.5 + radius
        metric = (mid[0] - p[:, 0]) ** 2 + (mid[1] - p[:, 1]) ** 2 - w
        ref = metric.argmin()
        deviation = 2.0 * (np.abs(p[:, 0] - p[ref, 0]) * span[0] + np.abs(p[:, 1] - p[ref, 1]) * span[1])
        tol = 1.0e-12 * (1.0 + abs(metric[ref]) + np.abs(metric))
        pool = np.flatnonzero(metric - metric[ref] <= deviation + tol)
        if len(pool) == 1:
            winner[ids] = pool[0]
            continue
        q = p[pool]
        # Bound the temporary matrix even when a whole screen is
        # mapped into a single material tile.
        stride = max(1, 262144 // len(pool))
        for base in range(0, len(ids), stride):
            index = ids[base : base + stride]
            t = points[index]
            cost = (t[:, 0, None] - q[:, 0]) ** 2 + (t[:, 1, None] - q[:, 1]) ** 2 - w[pool]
            k = cost.argmin(axis=1)
            line = np.arange(len(t))
            winner[index] = pool[k]
            den = np.hypot(q[:, 0] - q[k, 0, None], q[:, 1] - q[k, 1, None])
            cost -= cost[line, k, None]
            cost[line, k] = np.inf
            den[line, k] = 1.0
            cost /= 2.0 * den
            rival = cost.argmin(axis=1)
            gap = cost[line, rival]
            active = gap < radius
            i = index[active]
            j = rival[active]
            margin[i] = gap[active]
            near[i] = pool[j]
            normal[i] = (q[j] - q[k[active]]) / den[line[active], j, None]
    return result
