"""Reach moving grips with two rigid links in three dimensions.

At each exposure the elbow is free to orbit the shoulder-to-hand axis.
Search a closed path on these circles before refining the angles continuously.
The result honours exact endpoints, including through a turn where a fixed
pole direction would flip. Also useful for knees, folded wings and tools.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, tau


@dataclass(frozen=True)
class Path:
    joint: object
    clearance: object
    energy: float
    iterations: int


def _seed(samples, cost, weight):
    """Minimum first-order closed chain on the angular lattice.

    Relax the closure constraint to allow both ends *anywhere* in the
    same subset. Each Bellman search gives a lower bound. If endpoints
    differ, split the subset between them. The first closed path removed
    from the priority queue attains the best possible first-order score.
    """
    import heapq
    import numpy as np

    n, m = cost.shape
    if weight == 0.0:
        return cost.argmin(axis=1)
    edges = np.empty((n, m, m))
    for k in range(n):
        d = samples[k, :, None, :] - samples[k - 1, None, :, :]
        edges[k] = weight * np.einsum("ijk,ijk->ij", d, d)
    queue = []
    cols = np.arange(m)

    def push(lower, upper):
        track = np.empty((n, m), dtype=np.intp)
        run = np.full(m, np.inf)
        run[lower:upper] = cost[0, lower:upper]
        for j in range(1, n):
            x = edges[j] + run
            track[j] = x.argmin(axis=1)
            run = cost[j] + x[cols, track[j]]
        lap = edges[0, lower:upper] + run
        end, last = divmod(int(lap.argmin()), m)
        best = lap[end, last]
        history = np.empty(n, dtype=np.intp)
        history[-1] = last
        for j in range(n - 1, 0, -1):
            history[j - 1] = track[j, history[j]]
        heapq.heappush(queue, (best, lower, upper, end + lower, history))

    push(0, m)
    while queue:
        _, lower, upper, end, path = heapq.heappop(queue)
        if path[0] == end:
            return path
        split = (int(path[0]) + end + 1) // 2
        push(lower, split)
        push(split, upper)
    raise RuntimeError("Cannot close the joint trajectory")


def _pentadiagonal(diagonal, first, second, rhs):
    """Cyclic, symmetric positive definite with two neighbours each way.

    Use the last two variables as a border. One open pentadiagonal LDL
    sweep eliminates the interior, leaving a two-by-two Schur complement.
    first[i] couples i to i+1, second[i] couples i to i+2, modulo n.
    """
    import numpy as np

    n = len(rhs)
    end = n - 2
    d = diagonal[:end].copy()
    a = first[: end - 1].copy()
    b = second[: end - 2].copy()
    cols = np.zeros((end, 3))
    cols[:, 0] = rhs[:end]
    cols[0, 1] = second[-2]
    cols[-2, 1] = second[-4]
    cols[-1, 1] = first[-3]
    cols[0, 2] = first[-1]
    cols[1, 2] = second[-1]
    cols[-1, 2] = second[-3]
    link = cols[:, 1:].copy()
    for i in range(end - 1):
        m = a[i] / d[i]
        cols[i + 1] -= m * cols[i]
        d[i + 1] -= m * a[i]
        a[i] = m
        if i < end - 2:
            q = b[i] / d[i]
            cols[i + 2] -= q * cols[i]
            d[i + 2] -= q * b[i]
            a[i + 1] -= m * b[i]
            b[i] = q
    cols /= d[:, None]
    for i in range(end - 2, -1, -1):
        cols[i] -= a[i] * cols[i + 1]
        if i < end - 2:
            cols[i] -= b[i] * cols[i + 2]
    tail = np.array([[diagonal[-2], first[-2]], [first[-2], diagonal[-1]]])
    reduced = tail - link.T @ cols[:, 1:]
    y = np.linalg.solve(reduced, rhs[-2:] - link.T @ cols[:, 0])
    return np.concatenate([cols[:, 0] - cols[:, 1:] @ y, y])


def guard(bars, anchor, fraction, *, margin=0.0):
    """Apply a capsule exclusion to a point some way towards a fixed endpoint.

    To guide a sleeve at (1-u)*joint + u*hand, pass the rail, the hand
    coordinate, u and a margin for the radius of the sleeve. The returned
    bars act directly on the joint. Clearance in the original coordinates
    is (1-u) times the clearance reported by reach. This inverse dilation
    is exact, including at a cap and when the rail or hand is in motion.
    """
    import numpy as np

    if not isfinite(fraction) or not 0.0 <= fraction < 1.0 or not isfinite(margin) or margin < 0.0:
        raise ValueError("Provide a link fraction in [0,1) and a nonnegative margin")
    rows = np.asarray(bars, dtype=float)
    a = np.asarray(anchor, dtype=float)
    if a.ndim not in (1, 2) or a.shape[-1] != 3 or not np.isfinite(a).all():
        raise ValueError("Provide finite xyz anchors")
    if (
        rows.ndim not in (2, 3)
        or rows.shape[-1] != 7
        or not np.isfinite(rows).all()
        or np.any(rows[..., 6] < 0.0)
    ):
        raise ValueError("Give finite bar endpoints and nonnegative radii")
    q = a[..., None, :] * fraction
    d = 1.0 - fraction
    x = (rows[..., :3] - q) / d
    y = (rows[..., 3:6] - q) / d
    r = np.broadcast_to((rows[..., 6:] + margin) / d, x.shape[:-1] + (1,))
    return np.concatenate((x, y, r), axis=-1)


def reach(
    root,
    tip,
    upper,
    lower,
    pole,
    *,
    rate,
    speed=0.037,
    acceleration=0.019,
    obstacles=None,
    bars=None,
    avoidance=18.0,
    divisions=36,
    passes=30,
) -> Path:
    """Find a smooth joint path at evenly spaced samples of a closed motion.

    root, tip, pole are (sample, 3) or one constant xyz point. The pole is
    a desired joint *position*. Give positive link lengths and samples per
    second, and smoothing widths for speed and acceleration in seconds.
    Obstacles, if any, are soft exclusions for the moving joint. Enter one
    or more spheres (x, y, z, radius), optionally varying with time, shaped
    (sphere,4) or (sample,sphere,4). Bars are capsules in the same format
    with seven values (start xyz, end xyz, radius). A zero-length bar is
    a sphere. Signed clearances are returned in order, spheres before bars.
    These may be negative if the goals conflict.

    At least five samples, no doubled seam. Coincident or unreachable
    endpoints are rejected. The initial search balances guide, speed and
    avoidance. A local Gauss-Newton fit adds the acceleration penalty.
    Requires NumPy.
    """
    import numpy as np

    if not all(isfinite(x) and x > 0.0 for x in (rate, upper, lower)):
        raise ValueError("Positive finite lengths and sampling rate required")
    if not all(isfinite(x) and x >= 0.0 for x in (speed, acceleration, avoidance)):
        raise ValueError("Use finite nonnegative smoothing and avoidance")
    if type(divisions) is not int or not 4 <= divisions <= 128 or type(passes) is not int or passes < 0:
        raise ValueError("Use 4 to 128 divisions and a nonnegative pass count")
    inputs = [np.asarray(x, dtype=float) for x in (root, tip, pole)]
    if not all(x.ndim in (1, 2) and x.shape[-1] == 3 and np.isfinite(x).all() for x in inputs):
        raise ValueError("Supply finite xyz root, tip and pole points")
    a, b, p = np.broadcast_arrays(*inputs)
    n = len(a)
    if a.ndim != 2 or n < 5 or n * divisions**2 > 16777216:
        raise ValueError("Give at least five samples and at most 2^24 candidate transitions")
    if obstacles is None:
        spheres = np.empty((n, 0, 4))
    else:
        o = np.asarray(obstacles, dtype=float)
        if o.ndim not in (2, 3) or o.shape[-1] != 4 or not np.isfinite(o).all() or np.any(o[..., 3] < 0.0):
            raise ValueError("Give finite sphere centres and nonnegative radii")
        spheres = np.broadcast_to(o, (n, *o.shape[-2:]))
    if bars is None:
        bars = np.empty((n, 0, 7))
    else:
        o = np.asarray(bars, dtype=float)
        if o.ndim not in (2, 3) or o.shape[-1] != 7 or not np.isfinite(o).all() or np.any(o[..., 6] < 0.0):
            raise ValueError("Give finite bar endpoints and nonnegative radii")
        bars = np.broadcast_to(o, (n, *o.shape[-2:]))
    start_bar = spheres.shape[1]
    origins = np.concatenate((spheres[:, :, :3], bars[:, :, :3]), axis=1)
    sizes = np.concatenate((spheres[:, :, 3], bars[:, :, 6]), axis=1)
    spans = bars[:, :, 3:6] - bars[:, :, :3]
    square = np.sum(spans * spans, axis=-1)
    slopes = np.divide(
        spans, square[:, :, None], out=np.zeros_like(spans), where=(square > 0.0)[:, :, None]
    )

    def nearest(delta, segment, projector):
        # The derivative along the line drops out: in its interior the
        # residual is orthogonal to the line. At each cap it is radial.
        base = np.clip(np.sum(delta * projector, axis=-1, keepdims=True), 0.0, 1.0)
        return delta - base * segment

    with np.errstate(over="ignore", invalid="ignore"):
        d = b - a
        length = np.linalg.norm(d, axis=1)
    bad = (length == 0.0) | (length < abs(upper - lower)) | (length > upper + lower) | ~np.isfinite(length)
    if np.any(bad):
        raise ValueError(f"Unreachable or degenerate exposure {np.flatnonzero(bad)[0]}")
    axis = d / length[:, None]
    mid = 0.5 * (length + (upper - lower) * (upper + lower) / length)
    centre = a + axis * mid[:, None]
    radius = np.sqrt(np.maximum(0.0, (upper - mid) * (upper + mid)))
    axis0 = np.eye(3)[np.argmin(abs(axis), axis=1)]
    u = np.cross(axis, axis0)
    u /= np.linalg.norm(u, axis=1)[:, None]
    v = np.cross(axis, u)
    u *= radius[:, None]
    v *= radius[:, None]
    # Align one lattice sample with the guide when it is off the axis.
    ref = np.arctan2(np.sum((p - centre) * v, axis=1), np.sum((p - centre) * u, axis=1))
    angles = ref[:, None] + np.arange(divisions) * tau / divisions
    candidates = (
        centre[:, None, :]
        + u[:, None, :] * np.cos(angles[:, :, None])
        + v[:, None, :] * np.sin(angles[:, :, None])
    )
    unary = np.sum((candidates - p[:, None, :]) ** 2, axis=-1)
    for sphere in np.moveaxis(spheres, 1, 0):
        gap = np.linalg.norm(candidates - sphere[:, None, :3], axis=-1) - sphere[:, None, 3]
        unary += avoidance * np.minimum(0.0, gap) ** 2
    for j in range(bars.shape[1]):
        relative = candidates - bars[:, None, j, :3]
        offset = nearest(relative, spans[:, None, j], slopes[:, None, j])
        gap = np.linalg.norm(offset, axis=-1) - bars[:, None, j, 6]
        unary += avoidance * np.minimum(0.0, gap) ** 2
    w = (rate * speed) ** 2
    q = (rate * acceleration) ** 4
    if not np.isfinite(unary).all() or not isfinite(w + q):
        raise ValueError("Out of range for these drawing units")
    choices = _seed(candidates, unary, w)
    angle = angles[np.arange(n), choices]

    def measure(angle):
        c = np.cos(angle)[:, None]
        s = np.sin(angle)[:, None]
        joint = centre + u * c + v * s
        tangent = v * c - u * s
        offset = joint[:, None, :] - origins
        if bars.shape[1]:
            offset[:, start_bar:] = nearest(offset[:, start_bar:], spans, slopes)
        gap = np.linalg.norm(offset, axis=-1) - sizes
        change = joint - np.roll(joint, 1, axis=0)
        bend = change - np.roll(change, -1, axis=0)
        energy = np.sum((joint - p) ** 2) + w * np.sum(change**2) + q * np.sum(bend**2)
        energy += avoidance * np.sum(np.minimum(0.0, gap) ** 2)
        return joint, tangent, gap, float(energy), offset, bend

    def dot(left, right):
        return np.sum(left * right, axis=-1)

    state = measure(angle)
    count = 0
    for _ in range(passes):
        joint, tangent, gap, energy, offset, bend = state
        grad = (
            joint - p + w * bend + q * (2.0 * bend - np.roll(bend, -1, axis=0) - np.roll(bend, 1, axis=0))
        )
        diag = (1.0 + 2.0 * w + 6.0 * q) * dot(tangent, tangent)
        first = -(w + 4.0 * q) * dot(tangent, np.roll(tangent, -1, axis=0))
        second = q * dot(tangent, np.roll(tangent, -2, axis=0))
        if gap.size:
            length = np.linalg.norm(offset, axis=-1)
            normal = offset / np.maximum(length, 1.0e-12)[:, :, None]
            strength = avoidance * (gap < 0.0)
            grad += np.sum(normal * (strength * gap)[:, :, None], axis=1)
            diag += np.sum(strength * dot(normal, tangent[:, None, :]) ** 2, axis=1)
        # Keep the positive part of curvature from the circular constraint.
        # The damping term also fixes angles on collapsed circles.
        diag += np.maximum(0.0, -dot(joint - centre, grad)) + 0.00001 * upper**2
        step = _pentadiagonal(diag, first, second, -dot(tangent, grad))
        step *= min(1.0, 1.0 / max(1.0e-8, np.max(abs(step))))
        if np.max(abs(step) * radius) < 1.0e-7:
            break
        for _ in range(20):
            trial = measure(angle + step)
            if trial[3] < energy:
                break
            step *= 0.5
        else:
            break
        state = trial
        angle += step
        count += 1
    return Path(state[0], state[2], state[3], count)
