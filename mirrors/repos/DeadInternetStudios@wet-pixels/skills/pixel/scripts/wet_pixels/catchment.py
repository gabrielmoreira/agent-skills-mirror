"""Route rain over a sampled roof or hillside, through artist-chosen mouths.

The grid carries physical XYZ points with Z up. Missing edge neighbors are
walls. First flood uphill from the exits to determine pond levels. On that
wetted surface, steep slopes take a larger share of the discharge. Water on
level ground follows geodesic distance to a spill. A sampled bead therefore
uses the same directions and speeds as the accumulated sheet.

This is a steady routing model. Pond depth describes retained water at the
onset of overflow. It does not simulate transient filling or inertia.
"""

from __future__ import annotations

from dataclasses import dataclass
from heapq import heappop, heappush
from math import isfinite


@dataclass(frozen=True)
class Path:
    cells: object
    seconds: object
    points: object


@dataclass(frozen=True)
class Basin:
    source: object
    level: object
    discharge: object
    elevation: object
    routes: object
    shares: object
    duration: object
    points: object
    mouths: tuple

    def trace(self, start, choose):
        """One parcel, from row/column to a mouth. choose() returns in [0,1)."""
        import numpy as np

        i, j = start
        if not (
            isinstance(i, (int, np.integer))
            and isinstance(j, (int, np.integer))
            and 0 <= i < self.source.shape[0]
            and 0 <= j < self.source.shape[1]
        ):
            raise ValueError("Invalid rain cell")
        address = int(i * self.source.shape[1] + j)
        order = [address]
        times = [0.0]
        while self.routes[address, 0] >= 0:
            cutoff = float(choose())
            if not 0.0 <= cutoff < 1.0:
                raise ValueError("Select a fork with a value in [0,1)")
            cumulative = 0.0
            for k, share in enumerate(self.shares[address]):
                if share <= 0.0:
                    continue
                last = k
                cumulative += float(share)
                if cumulative > cutoff:
                    break
            times.append(times[-1] + float(self.duration[address, last]))
            address = self.routes[address, last]
            order.append(int(address))
        idx = np.unravel_index(order, self.level.shape)
        top = self.points[idx].copy()
        top[:, 2] = self.level[idx]
        return Path(np.column_stack(idx), np.array(times), top)


def _rainfall(points):
    import numpy as np

    # Integrate over each horizontal quad, depositing one quarter of its
    # projected area at each corner including the open sides of the grid.
    a = points[1:, 1:, :2] - points[:-1, :-1, :2]
    b = points[1:, :-1, :2] - points[:-1, 1:, :2]
    cross = a[:, :, 0] * b[:, :, 1] - a[:, :, 1] * b[:, :, 0]
    if np.any(cross * cross[0, 0] <= 0.0):
        raise ValueError("Folded or collapsed rain footprint")
    result = np.zeros(points.shape[:2])
    volume = np.abs(cross) * 0.125
    for i in [0, 1]:
        for j in [0, 1]:
            result[i : i + volume.shape[0], j : j + volume.shape[1]] += volume
    return result


def collect(points, mouths, *, supply=None, power=1.55, speed=94.0, drag=0.045):
    """Build a downhill network over an H by W by 3 height field.

    Mouths are distinct (row, column) pairs. The default source is unit
    rainfall per horizontal area. Supply may instead give volume per cell.
    Speed scales travel in physical units per second, drag is a positive
    background grade for ponds. Power weights the downhill split by grade.
    """
    import numpy as np

    xyz = np.array(points, dtype=np.float64)
    if xyz.ndim != 3 or xyz.shape[2] != 3 or min(xyz.shape[:2]) < 2 or not np.isfinite(xyz).all():
        raise ValueError("Expected finite XYZ positions at least two cells wide and high")
    if not all(isfinite(q) and q > 0.0 for q in (speed, drag, power)):
        raise ValueError("Expected positive speed, drag and slope power")
    h, w = xyz.shape[:2]
    n = h * w
    if n > 1048576:
        raise ValueError("Use a smaller drainage chart")
    intake = _rainfall(xyz)
    if supply is not None:
        intake = np.array(supply, dtype=float)
        if intake.shape != (h, w) or not np.isfinite(intake).all() or np.any(intake < 0.0):
            raise ValueError("Provide nonnegative finite supply per cell")
    seeds = []
    for i, j in mouths:
        if type(i) is not int or type(j) is not int or not (0 <= i < h and 0 <= j < w):
            raise ValueError("Outlets must be valid row and column pairs")
        seeds.append(i * w + j)
    if not seeds or len(set(seeds)) != len(seeds):
        raise ValueError("Provide at least one mouth and no repeated mouths")

    # Eight neighbors, with an explicit one-cell rim so rows never wrap.
    idx = np.arange(n, dtype=np.int32).reshape(h, w)
    pad = np.pad(idx, 1, constant_values=-1)
    nbr = np.stack(
        [pad[i : i + h, j : j + w] for i in range(3) for j in range(3) if (i, j) != (1, 1)], axis=2
    ).reshape(n, 8)
    xy = xyz[:, :, :2].reshape(n, 2)
    offsets = xy[nbr] - xy[:, None, :]
    run = np.hypot(offsets[:, :, 0], offsets[:, :, 1])
    run[nbr < 0] = 1.0
    if np.any(run <= 0):
        raise ValueError("Adjacent cells need distinct horizontal locations")
    z = xyz[:, :, 2].ravel()
    head = np.full(n, np.inf)
    distance = np.full(n, np.inf)
    queue = []
    for k in seeds:
        head[k] = z[k]
        distance[k] = 0.0
        heappush(queue, (float(z[k]), 0.0, k))
    # Lexicographic flood. For a higher dry cell, restart distance at zero.
    # Equal heads must strictly decrease the second coordinate to move.
    while queue:
        top, at, k = heappop(queue)
        if (top, at) != (head[k], distance[k]):
            continue
        for direction, p in enumerate(nbr[k]):
            if p < 0 or head[p] < top:
                continue
            rise = z[p]
            candidate = (rise, 0.0) if rise > top else (top, at + run[k, direction])
            if candidate < (head[p], distance[p]):
                head[p], distance[p] = candidate
                heappush(queue, (*candidate, int(p)))

    drop = head[:, None] - head[nbr]
    slope = np.maximum(0.0, drop) / run
    slope[nbr < 0] = 0.0
    # Flat routes are needed only when there is no immediate descent.
    flat = np.maximum(0.0, distance[:, None] - distance[nbr]) / run
    flat[(drop != 0.0) | (nbr < 0)] = 0.0
    raw = np.where(slope.max(axis=1, keepdims=True) > 0.0, slope, flat)
    raw[seeds] = 0.0
    scale = raw.max(axis=1, keepdims=True)
    if np.count_nonzero(scale == 0) != len(seeds):
        raise ValueError("A pond has no reachable spill")
    # Normalize before exponentiation to retain the steepest outlet.
    frac = (raw / np.where(scale > 0.0, scale, 1.0)) ** power
    total = frac.sum(axis=1, keepdims=True)
    share = frac / np.where(total > 0.0, total, 1.0)
    # Sort positive branches first, so traversing the result is allocation-free.
    direction = np.argsort(-share, axis=1, kind="stable")
    share = np.take_along_axis(share, direction, axis=1)
    nxt = np.take_along_axis(nbr, direction, axis=1)
    nxt[share == 0.0] = -1
    mass = intake.ravel().copy()
    for k in np.lexsort((distance, head))[::-1]:
        for p, q in zip(nxt[k], share[k]):
            if p < 0:
                break
            mass[p] += mass[k] * q

    rate = speed * np.sqrt(slope + drag)
    interval = np.take_along_axis(np.hypot(run, drop) / rate, direction, axis=1)
    interval[nxt < 0] = 0.0
    return Basin(
        intake,
        head.reshape(h, w),
        mass.reshape(h, w),
        xyz[:, :, 2],
        nxt,
        share,
        interval,
        xyz,
        tuple(divmod(k, w) for k in seeds),
    )
