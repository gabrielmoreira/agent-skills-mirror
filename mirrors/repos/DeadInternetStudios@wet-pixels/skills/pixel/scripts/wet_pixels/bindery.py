"""Choose a one-pixel contour on either side of each change of coverage.

Treat a shared face between two pixels as bound if either endpoint has
ink. At every such face one endpoint belongs to the figure, one to air.
The minimum-cost stroke is a weighted bipartite vertex cover. A tiny
dark detail can already be part of the contour; an expensive eye or a
one-pixel rose stem can force ink to its other side.
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass


@dataclass(frozen=True)
class Border:
    inner: object
    outer: object
    cost: int

    @property
    def ink(self):
        return self.inner | self.outer


def _cover(edges, cost):
    # Source capacities are the inside costs, sink capacities the outside
    # costs. Unbounded arcs go from every inside endpoint to its neighbours.
    # Only the small perimeter participates, even on a large cel.
    links = {}
    undo = {}
    budget = {}
    for i, j in edges:
        links.setdefault(i, []).append(j)
        undo.setdefault(j, {})
        budget.setdefault(i, int(cost[i]))
        budget.setdefault(j, int(cost[j]))
        sent = min(budget[i], budget[j])
        if sent:
            undo[j][i] = sent
            budget[i] -= sent
            budget[j] -= sent
    while True:
        # Only positive reverse flows can lead back inside the shape.
        came = {i: None for i in links if budget[i]}
        queue = deque(came)
        end = None
        while queue and end is None:
            v = queue.popleft()
            if v in links:
                for j in links[v]:
                    if j in came:
                        continue
                    came[j] = v
                    if budget[j]:
                        end = j
                        break
                    queue.append(j)
            else:
                for i, count in undo[v].items():
                    if count and i not in came:
                        came[i] = v
                        queue.append(i)
        if end is None:
            return [i for i in links if i not in came] + [j for j in undo if j in came]
        path = []
        j = end
        amount = budget[j]
        while True:
            i = came[j]
            prev = came[i]
            path.append((i, j, prev))
            if prev is None:
                break
            amount = min(amount, undo[prev][i])
            j = prev
        amount = min(amount, budget[i])
        budget[i] -= amount
        budget[end] -= amount
        for inside, outside, prev in path:
            flow = undo[outside]
            flow[inside] = flow.get(inside, 0) + amount
            if prev is not None:
                undo[prev][inside] -= amount


def bind(shape, *, inside=4, outside=5) -> Border:
    """Bind the four-neighbour contour for a Boolean 2D silhouette.

    Costs are nonnegative integers at most 2**31 - 1, scalar or broadcast
    to the canvas. A zero cost lets an existing outline count; assign a high
    cost to preserve a light mark. Canvas edges are open to air, so an
    occupied boundary pixel must carry ink there. Add padding to give the
    stroke space. Returns two disjoint masks in the supplied pixel grid and
    their total cost. No input arrays are edited. Ties prefer inner marks.
    """
    import numpy as np

    m = np.asarray(shape)
    if m.ndim != 2 or m.dtype.kind != "b" or not m.size:
        raise ValueError("Supply a nonempty two-dimensional Boolean silhouette")

    def weights(x):
        a = np.asarray(x)
        if a.dtype.kind not in "iu" or np.any(a < 0) or np.any(a > 2147483647):
            raise ValueError("Use nonnegative integer costs up to 2147483647")
        return np.broadcast_to(a, m.shape)

    cost = np.where(m, weights(inside), weights(outside)).ravel()
    chosen = m.copy()
    chosen[1:-1, 1:-1] = False
    edges = []
    for a, b, stride in ((m[:, :-1], m[:, 1:], 1), (m[:-1], m[1:], m.shape[1])):
        y, x = np.nonzero(a != b)
        q = y * m.shape[1] + x
        src = a[y, x]
        i = q + np.where(src, 0, stride)
        j = q + np.where(src, stride, 0)
        use = ~chosen.ravel()[i]
        edges.extend(zip(i[use].tolist(), j[use].tolist()))
    chosen.ravel()[_cover(edges, cost)] = True
    return Border(chosen & m, chosen & ~m, int(cost[chosen.ravel()].sum(dtype=np.int64)))
