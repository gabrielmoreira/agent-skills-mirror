"""A single ink threshold map that survives an entire Hinge swing.

Edges are local in the *turned* picture. Each edge carries the set of angles
where it is present, and the distance between its ends in the lamp's grid.
A pixel can depend on a different earlier mark in different poses. Requiring
one edge to survive every angle would rule out good drawings.
"""

from __future__ import annotations

from array import array
from heapq import heappop, heappush

from .hinge import Hinge
from .strokes import _place


def _links(hinge, dark, lit, diagonal):
    w, _ = hinge.original
    stride = hinge.size[0] + 1
    pad = hinge.margin * (1 + stride)
    coords = [(pad + i // w * stride + i % w, i) for i, v in enumerate(lit) if v]
    contacts = {i: {} for _, i in coords}
    steps = (1, stride, stride - 1, stride + 1) if diagonal else (1, stride)
    angles = (0, *sorted(a for a in hinge.turns if a))
    for k, angle in enumerate(angles):
        tilt = hinge.turns[angle]
        mask = 1 << k
        cell = {_place(tilt, stride, n): i for n, i in coords}
        for origin, i in cell.items():
            for d in steps:
                j = cell.get(origin + d)
                if j is not None:
                    if not dark[j]:
                        contacts[i][j] = contacts[i].get(j, 0) | mask
                    if not dark[i]:
                        contacts[j][i] = contacts[j].get(i, 0) | mask

    def distance(i, j):
        if dark[i]:
            return 0
        dx, dy = abs(i % w - j % w), abs(i // w - j // w)
        return max(dx, dy) if diagonal else dx + dy

    return {i: [(j, poses, distance(i, j)) for j, poses in edges.items()] for i, edges in contacts.items()}


def _spread(links, full, fixed, starts, lower, slope, limit):
    """Generalised shortest path with one prerequisite per pose.

    Each event offers support from an already settled pixel. When a cell has
    support for all poses we know its earliest possible time. Every other
    offer would come at the same time or later. Store only the prerequisites
    that add coverage, so ordinary interior pixels usually need just one.
    """
    seen = {}
    choices = {}
    pending = []
    order = {}
    for i in fixed:
        heappush(pending, (0, i, -full.bit_count(), 0, i, full))
    for i in starts:
        heappush(pending, (lower[i], i, -full.bit_count() - 1, 0, i, full))
    while pending:
        t, i, _, length, parent, mask = heappop(pending)
        need = mask & ~seen.get(i, 0)
        if not need:
            continue
        choices.setdefault(i, []).append((parent, need, length))
        seen[i] = seen.get(i, 0) | mask
        if seen[i] != full:
            continue
        if limit is not None and t > limit[i]:
            return None
        order[i] = t
        for j, cover, steps in links[i]:
            if cover & ~seen.get(j, 0):
                heappush(
                    pending, (max(lower[j], t + steps * slope), j, -cover.bit_count(), steps, i, cover)
                )
    return order, choices


def compile_turn(plan, hinge, dark, seeds, guide, diagonal, slope):
    """Compile the alternate paths. Keep the rest-pose path in the blue channel."""
    if not isinstance(hinge, Hinge) or hinge.original != plan.size:
        raise ValueError("Use a hinge registered to the two paintings")
    w = plan.size[0]
    links = _links(hinge, dark, plan._bright, diagonal)
    fixed = {i for i in links if dark[i]}
    starts = {x + y * w for x, y in (*seeds, *plan.automatic)}
    active = set(links) - fixed
    full = (1 << len(hinge.turns)) - 1
    initial = {i: 0 if i in fixed else 1 for i in links}
    reach, _ = _spread(links, full, fixed, starts, initial, 1, None)
    if len(reach) != len(links):
        lost = active.difference(reach)
        i = min(lost)
        raise ValueError(
            f"{len(lost)} pixels lack support through the turn, first at {(i % w, i // w)}. "
            "Check the ink with strokes.survey(), add a bridge or choose an intentional seed."
        )
    length = max(reach.values(), default=0) - 1
    plan.max_slope = 254 // length if length > 0 else 255
    if slope is None:
        plan.slope = min(16, plan.max_slope)
    if plan.slope > plan.max_slope:
        raise ValueError(f"Use slope ≤ {plan.max_slope} or add seeds along the turning stroke")
    slope = plan.slope

    # Interval feasibility is monotone. Find the smallest possible worst
    # error with one opening order for all poses, even when slope is zero.
    low = -1
    best = None
    # Include 255 as an actual trial, so even the widest fit has witnesses.
    high = 256
    while low + 1 < high:
        error = (low + high) // 2
        lower = {i: max(1, guide[i] - error) for i in active}
        upper = {i: min(255, guide[i] + error) for i in active}
        upper.update(dict.fromkeys(fixed, 0))
        result = _spread(links, full, fixed, starts, lower, slope, upper)
        if result is None:
            low = error
        else:
            high, best = error, result

    if best is None:
        raise ValueError("No common ink order within the available brightness range")

    # The earliest feasible solution can reveal a whole face too early.
    # Propagate deadlines backwards, then fit each pixel to the guide within
    # the slack left by all supported neighbours.
    times, support = best
    cap = {i: min(255, guide[i] + high) for i in active}
    want = {i: guide[i] for i in active}
    for i in reversed(times):
        for j, _, distance in support[i]:
            if j != i and j in active:
                cap[j] = min(cap[j], cap[i] - distance * slope)
                want[j] = min(want[j], want[i] - distance * slope)
    out = bytearray(len(dark))
    parents = plan._parent
    plan._order = array("i", (i for i in times if i in active))
    depths = {}
    for i in plan._order:
        minimum = times[i]
        for j, poses, distance in support[i]:
            if j != i:
                minimum = max(minimum, out[j] + distance * slope)
            if poses & 1:
                parents[i] = i if j in fixed else j
        out[i] = max(minimum, min(cap[i], (guide[i] + want[i]) // 2))
        depths[i] = 0 if parents[i] == i else depths[parents[i]] + 1
    plan.depth = max(depths.values(), default=0)
    plan.error = high
    plan._threshold = bytes(out)
    plan.poses = len(hinge.turns)
    plan._support = {
        i: tuple((j, d) for j, _, d in support[i] if j != i and j in active) for i in plan._order
    }
