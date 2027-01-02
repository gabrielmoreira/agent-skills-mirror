"""Trim a timed stroke while preserving every sampled position.

A bend matters if it changes where a mark lands at a particular instant.
Distance to the nearest point of a chord can miss a stop or a reversal in
speed. Instead, test each chord at the original times. Coordinate-wise
error bands give intersecting intervals for the slopes from a fixed knot.
One forward shortest path on the resulting graph chooses the fewest knots.
"""

from __future__ import annotations


def thin(times, points, error=0.25, *, keep=()):
    """Indices for a shortest piecewise-linear fit through a subset of the input.

    Times increase strictly. Points have shape (n,d). Error is a nonnegative
    scalar or d-vector measured along each axis. Both endpoints and the
    indices in keep remain. The first possible predecessor wins ties.
    Working memory is linear. The worst-case time is quadratic.
    """
    import numpy as np
    from operator import index

    t = np.asarray(times, dtype=np.float64)
    p = np.asarray(points, dtype=np.float64)
    if t.ndim != 1 or t.size == 0 or not np.all(np.isfinite(t)) or not np.all(t[:-1] < t[1:]):
        raise ValueError("Provide a nonempty increasing time axis")
    if p.ndim != 2 or p.shape[0] != t.size or not p.shape[1] or not np.isfinite(p).all():
        raise ValueError("Provide one finite coordinate vector per time")
    eps = np.broadcast_to(np.asarray(error, dtype=np.float64), (p.shape[1],))
    if not np.all(np.isfinite(eps) & (eps >= 0)):
        raise ValueError("Provide nonnegative finite tolerances")
    n = len(t)
    stops = set()
    for raw in keep:
        try:
            if isinstance(raw, (bool, np.bool_)):
                raise TypeError
            i = index(raw)
        except TypeError as exc:
            raise ValueError("Pin integer knot indices") from exc
        if not 0 <= i < n:
            raise ValueError("Pinned knot outside the timed stroke")
        stops.add(i)
    stops.add(n - 1)
    cost = np.full(n, n + 1, dtype=np.intp)
    prev = np.full(n, -1, dtype=np.intp)
    cost[0] = 0
    start = 0
    for end in sorted(stops):
        for i in range(start, end):
            future = slice(i + 1, end + 1)
            dt = t[future, None] - t[i]
            offset = p[future] - p[i]
            slope = offset / dt
            lower = np.maximum.accumulate((offset - eps) / dt, axis=0)
            upper = np.minimum.accumulate((offset + eps) / dt, axis=0)
            fits = np.all((slope >= lower) & (slope <= upper), axis=1)
            update = fits & (cost[future] > cost[i] + 1)
            cost[future][update] = cost[i] + 1
            prev[future][update] = i
        start = end
    here = n - 1
    chosen = []
    while here >= 0:
        chosen.append(here)
        here = int(prev[here])
    return np.array(chosen[::-1], dtype=np.intp)
