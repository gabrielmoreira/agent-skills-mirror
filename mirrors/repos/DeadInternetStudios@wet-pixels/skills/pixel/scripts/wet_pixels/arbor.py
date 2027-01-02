"""Place fork junctions between a root and a set of painted buds.

The price of an edge is length times flow ** exponent. Flow sums at each
junction. Delivery through shared branches costs less than many straight
shoots. Choose a branching order, then minimize for that topology using
vector shrinkage. A balanced tension field gives an independent lower
bound, including when a fork closes down to a point.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from numbers import Integral


@dataclass(frozen=True)
class Crown:
    """Node 0 is fixed. Each parent precedes its children.

    tips indexes the supplied buds in their original order. At node i>0,
    flow[i] belongs to the branch from parent[i]. The upper and lower
    prices are for this branching order only.
    """

    points: object
    parent: object
    flow: object
    tips: object
    price: float
    lower: float
    steps: int


def _topology(buds, mass):
    """Ward clustering of the endpoints, with deterministic tie breaking."""
    import numpy as np

    n = len(mass)
    p = buds.copy()
    w = mass.copy()
    nodes = list(range(n))
    pairs = []
    for _ in range(n - 1):
        gap = p[None, :, :] - p[:, None, :]
        d = np.einsum("ijk,ijk->ij", gap, gap)
        d *= w[:, None] * w[None, :] / (w[:, None] + w[None, :])
        d[np.tril_indices(len(w))] = np.inf
        i, j = map(int, np.unravel_index(d.argmin(), d.shape))
        pairs.append((nodes[i], nodes[j]))
        p[i] = (w[i] * p[i] + w[j] * p[j]) / (w[i] + w[j])
        w[i] += w[j]
        nodes[i] = n + len(pairs) - 1
        nodes.pop(j)
        p = np.delete(p, j, 0)
        w = np.delete(w, j)

    # Reverse internal order, then append leaves in original order.
    def address(i):
        return n + i if i < n else 2 * n - 1 - i

    parent = np.zeros(2 * n, dtype=np.intp)
    parent[0] = -1
    for i, (left, right) in enumerate(pairs):
        parent[address(left)] = address(n + i)
        parent[address(right)] = address(n + i)
    return parent


def sprout(origin, buds, weights=None, *, exponent=0.64, tolerance=0.0002, limit=1200):
    """A fixed root, one or more endpoints and optional positive demands.

    Input coordinates are 2D or 3D in common distance units. The relative
    price gap is a target, not a guarantee if the iteration limit binds.
    """
    import numpy as np

    o = np.asarray(origin, dtype=float)
    b = np.asarray(buds, dtype=float)
    if o.ndim != 1 or o.size not in (2, 3) or b.ndim != 2 or b.shape[1] != o.size or not len(b):
        raise ValueError("Supply matching 2D or 3D root and buds")
    if not np.isfinite(b).all() or not np.isfinite(o).all():
        raise ValueError("Use finite positions")
    n = len(b)
    mass = np.ones(n) if weights is None else np.asarray(weights, dtype=float)
    if mass.shape != (n,) or not np.isfinite(mass).all() or np.any(mass <= 0):
        raise ValueError("Give each bud one positive finite mass")
    if not 0.0 <= exponent <= 1.0 or not isfinite(tolerance) or tolerance <= 0:
        raise ValueError("Use an exponent in [0,1] and positive tolerance")
    if not isinstance(limit, Integral) or isinstance(limit, bool) or limit < 1:
        raise ValueError("Need a positive integer step limit")
    parent = _topology(b, mass)
    tips = np.arange(n, 2 * n)
    flow = np.zeros(2 * n)
    flow[tips] = mass
    for i in reversed(range(1, 2 * n)):
        flow[parent[i]] += flow[i]
    costs = flow[1:] ** exponent
    # Subtract the root before differences so a translated planting gives
    # the same primal and dual arithmetic.
    points = np.zeros((2 * n, o.size))
    points[tips] = b - o
    link = np.arange(1, 2 * n)
    fixed = points[link] - points[parent[1:]]
    if n == 1 or not np.any(fixed):
        price = float(np.linalg.norm(fixed) * costs[0])
        points += o
        points[tips] = b
        return Crown(points, parent, flow, tips, price, price, 0)
    # Incidence restricted to free junctions. Its normal matrix is a
    # grounded graph Laplacian, positive definite for this rooted tree.
    matrix = np.eye(2 * n)[link] - np.eye(2 * n)[parent[1:]]
    free = matrix[:, 1:n]
    back = np.linalg.solve(free.T @ free, free.T)
    z = fixed.copy()
    u = np.zeros_like(fixed)
    rho = float(np.mean(costs) / np.max(np.linalg.norm(fixed, axis=1)) * 3.0)
    best = 0.0
    for step in range(1, limit + 1):
        points[1:n] = back @ (z - u - fixed)
        edge = points[link] - points[parent[1:]]
        proposed = edge + u
        norm = np.linalg.norm(proposed, axis=1)
        keep = np.maximum(0.0, 1.0 - costs / (rho * np.maximum(norm, 1e-300)))
        previous = z
        z = proposed * keep[:, None]
        u = proposed - z
        if step % 8 == 0 or step == limit:
            price = float(costs @ np.linalg.norm(edge, axis=1))
            tension = rho * (u - free @ (back @ u))
            bound = np.max(np.linalg.norm(tension, axis=1) / costs)
            # Projection balances every free junction. Rescaling enforces
            # all dual balls and preserves that balance.
            dual = float(np.sum(tension * fixed) / max(1.0, bound))
            best = max(best, dual)
            if price - best <= tolerance * price:
                break
            if step % 32 == 0:
                a = np.linalg.norm(edge - z)
                d = np.linalg.norm(free.T @ (z - previous))
                scale = 2.0 if a > 6 * d else (0.5 if d > 6 * a else 1.0)
                rho *= scale
                u /= scale
    points += o
    points[tips] = b
    return Crown(points, parent, flow, tips, price, best, step)
