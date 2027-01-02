"""Snow on a relief, measured in the plane of the ground.

Keep a coating in the bark and move surplus along the exposed surface.
Finite edges exchange equal and opposite quantities. A missing sample
is an opening, where powder can fall away to the ground.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, sqrt


@dataclass(frozen=True)
class Pack:
    """Final thickness and powder lost over each ledge, per source cell."""

    depth: object
    spill: object
    steps: int
    peak: float


def settle(base, snow, *, repose=0.72, cling=0.0, steps=96, drain=True):
    """Relax vertical snow depths towards a limiting surface slope.

    Use a 2D grid of finite heights or -infinity at openings, unit sample
    pitch. Supply nonnegative fall depths and immobile coating capacities
    as scalars or matching maps. Fall over openings misses the relief.
    With drain=false the perimeter and openings are insulating. A finite
    drop inside the drawing can still carry snow to a lower shelf.

    Repose is rise over run. Peak is the largest thickness exported by
    any column on the last simultaneous step, including losses at edges.
    A finite step budget need not reach a steady state.
    """
    import numpy as np

    z = np.asarray(base, dtype=float)
    if z.ndim != 2 or not z.size or not (np.isfinite(z) | np.isneginf(z)).all():
        raise ValueError("Expected a height field with -inf for gaps")
    if type(steps) is not int or steps < 0 or type(drain) is not bool:
        raise ValueError("Supply a nonnegative step count and a boolean drain flag")
    if not isfinite(repose) or repose < 0:
        raise ValueError("Nonnegative finite rise over run required")
    solid = np.isfinite(z)

    def plate(x):
        a = np.asarray(x, dtype=float)
        if a.shape not in ((), z.shape) or not np.isfinite(a).all() or np.any(a < 0):
            raise ValueError("Use finite nonnegative depths matching the relief")
        return np.broadcast_to(a, z.shape)[solid]

    h = plate(snow)
    hold = plate(cling)
    n = h.size
    k = np.full(z.shape, -1, dtype=np.intp)
    k[solid] = np.arange(n)
    ext = np.pad(k, 1, constant_values=-1)
    y, x = np.nonzero(solid)
    i = np.arange(n)
    a = []
    b = []
    limits = []
    rate = []
    drain_rate = np.zeros(n)
    # Symmetric nine-point stencil, with a quarter of the axial weight
    # on the diagonals. The outgoing weights add up to less than one.
    for u, v in ((0, 1), (1, 0), (1, 1), (1, -1)):
        diagonal = bool(u and v)
        weight = 0.041 if diagonal else 0.164
        to = ext[1 + y + v, 1 + x + u]
        inside = to >= 0
        a.append(i[inside])
        b.append(to[inside])
        limits.append(np.full(inside.sum(), repose * (sqrt(2.0) if diagonal else 1.0)))
        rate.append(np.full(inside.sum(), weight))
        if drain:
            drain_rate[~inside] += weight
            drain_rate[ext[1 + y - v, 1 + x - u] < 0] += weight
    a, b, limits, rate = (np.concatenate(parts) for parts in (a, b, limits, rate))
    z0 = z[solid]
    spill = np.zeros(n)
    count = 0
    peak = 0.0
    for count in range(1, steps + 1):
        mobile = np.maximum(0.0, h - hold)
        level = z0 + h
        delta = level[a] - level[b]
        flux = rate * (
            np.minimum(mobile[a], np.maximum(delta - limits, 0.0))
            - np.minimum(mobile[b], np.maximum(-delta - limits, 0.0))
        )
        dropped = mobile * drain_rate
        spill += dropped
        h = h - dropped - np.bincount(a, flux, minlength=n) + np.bincount(b, flux, minlength=n)
        exports = dropped + np.bincount(a, np.maximum(flux, 0.0), minlength=n)
        exports += np.bincount(b, np.maximum(-flux, 0.0), minlength=n)
        peak = float(exports.max(initial=0.0))
        if peak < 1.0e-9:
            break
    end = np.zeros_like(z)
    lost = np.zeros_like(z)
    end[solid] = h
    lost[solid] = spill
    return Pack(end, lost, count, peak)
