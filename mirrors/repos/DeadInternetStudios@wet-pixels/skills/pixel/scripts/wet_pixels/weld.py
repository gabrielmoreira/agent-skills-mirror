"""Keep a solid turned cutout in one piece, at constant ink count.

A hole is a four-connected island of unpainted paper. Painted components
use eight neighbours. A short chain of neighbouring moves carries each
vacancy out to a removable point on the edge. Transparent addresses travel
the other way. Protected marks never move, and all pigment, control and
socket planes can still be transferred with a single lattice.Plan.
"""

from __future__ import annotations

from heapq import heappop, heappush
from math import cos, sin, isfinite
from PIL import Image

from .lattice import Plan, turn

FACES = ((-1, 0), (0, -1), (1, 0), (0, 1))
ALL = FACES + ((-1, -1), (1, -1), (1, 1), (-1, 1))


def _around(p, offsets=ALL):
    x, y = p
    for u, v in offsets:
        yield x + u, y + v


def _groups(pixels, steps=ALL):
    left = pixels.copy()
    records = {}
    while left:
        u = min(left)
        stack = [u]
        left.remove(u)
        while stack:
            p = stack.pop()
            records[p] = u
            for n in _around(p, steps):
                if n in left:
                    left.remove(n)
                    stack.append(n)
    return records


def _holes(pixels):
    xs, ys = zip(*pixels)
    x0, x1 = min(xs) - 1, max(xs) + 2
    y0, y1 = min(ys) - 1, max(ys) + 2
    air = {(x, y) for y in range(y0, y1) for x in range(x0, x1)} - pixels
    edge = [(x0, y0)]
    air.remove(edge[0])
    while edge:
        for q in _around(edge.pop(), FACES):
            if q in air:
                air.remove(q)
                edge.append(q)
    return air


def _around_lock(labels, lock):
    """Meet two expanding components around a pinned rectangle of paper."""
    from collections import deque

    owner = labels.copy()
    via = {p: None for p in owner}
    stack = deque(sorted(owner))
    xs, ys = zip(*(set(labels) | set(lock)))
    west, east = min(xs) - 1, max(xs) + 1
    north, south = min(ys) - 1, max(ys) + 1
    while stack:
        p = stack.popleft()
        for q in _around(p, FACES):
            if not (west <= q[0] <= east and north <= q[1] <= south):
                continue
            if q in owner:
                if owner[p] == owner[q]:
                    continue
                path = set()
                for r in (p, q):
                    while via[r] is not None:
                        path.add(r)
                        r = via[r]
                return path
            if q not in lock:
                via[q] = p
                owner[q] = owner[p]
                stack.append(q)
    raise ValueError("A protected area separates the ink")


def _joins(pixels, lock, steps=ALL):
    """Pick the fewest short connections across one-pixel cracks."""
    added = set()
    while True:
        labels = _groups(pixels, steps)
        if len(set(labels.values())) <= 1:
            return added
        seam = {}
        for p, region in labels.items():
            for n in _around(p, steps):
                if n not in pixels and n not in lock:
                    seam.setdefault(n, set()).add(region)

        def order(q):
            near = sum(i in pixels for i in _around(q, FACES))
            return -len(seam[q]), -near, q

        best = min((q for q in seam if len(seam[q]) > 1), key=order, default=None)
        if best is None:
            if steps == FACES:
                patch = _around_lock(labels, lock)
                added.update(patch)
                pixels.update(patch)
                continue
            raise ValueError("A gap spans more than one free site")
        pixels.add(best)
        added.add(best)


def _trim(p, pixels, steps=ALL):
    # A missing side opens directly to the outside after the holes have
    # been filled. One connected ring prevents any split of the ink.
    if all(q in pixels for q in _around(p, FACES)):
        return False
    neighbours = pixels.intersection(_around(p))
    if len(neighbours.intersection(_around(p, steps))) < 2:
        return False
    if len(set(_groups(neighbours, steps).values())) == 1:
        return True
    # In a broad diagonal stair two parts of the local ring can join
    # outside the 3 x 3 box. Allow that donor under the stricter rule.
    return steps == FACES and len(set(_groups(pixels - {p}, steps).values())) == 1


def _carry(ink, owner, sites, ideal, protected, required, start, steps=ALL):
    """Shortest chain, from a clear destination to the outside edge."""
    path = {start: None}
    costs = {start: 0.0}
    heap = [(0.0, start)]
    tip = None
    while heap:
        cost, p = heappop(heap)
        if costs[p] < cost:
            continue
        if p != start and p not in required:
            if _trim(p, ink, steps):
                end = p
                break
            if tip is None and len(ink.intersection(_around(p, steps))) == 1:
                tip = p
        for n in _around(p):
            if n not in ink or n not in owner or n in protected or n in required:
                continue
            u, v = ideal[owner[n]]
            error = (p[0] - u) ** 2 + (p[1] - v) ** 2
            step = cost + 1.0 + error
            if step < costs.get(n, float("inf")):
                path[n] = p
                costs[n] = step
                heappush(heap, (step, n))
    else:
        # Keep the tips of lines, whiskers and locks of hair whenever
        # there is a second kind of donor. A thread may have only tips.
        if tip is None:
            return False
        end = tip
    # A transparent pixel displaced by the plug can take its seat.
    p = end
    carrying = owner.pop(end)
    while path[p] is not None:
        dest = path[p]
        sites[carrying] = dest
        carrying, owner[dest] = owner.get(dest), carrying
        p = dest
    if carrying is not None:
        owner[end] = carrying
        sites[carrying] = end
    ink.remove(end)
    return True


def solid(
    ink: Image.Image,
    pivot: tuple[int, int],
    angle: float,
    *,
    pins=(),
    previous: Plan | None = None,
    memory: float = 0.11,
    edge: bool = False,
) -> Plan:
    """Rotate a single hole-free painted island with optional protected rectangles.

    The source is RGBA or an L coverage guide, and nonzero alpha counts as
    ink. Use lattice.turn for art with intentional holes or loose islands.
    Specify edge=True to keep every painted pixel connected to the rest
    through shared sides. The default allows corners to touch. A blocked
    repair raises ValueError rather than moving any protected site.
    """
    if ink.mode not in ("RGBA", "L"):
        raise ValueError("Use an RGBA drawing or L mask")
    if not isfinite(angle):
        raise ValueError("Use a finite angle")
    pins = tuple(tuple(r) for r in pins)
    plan = turn(ink.size, pivot, angle, pins=pins, previous=previous, memory=memory)
    w = ink.width
    mask = ink if ink.mode == "L" else ink.getchannel("A")
    filled = {i for i, v in enumerate(mask.tobytes()) if v}
    old = {(i % w, i // w) for i in filled}
    if not old or len(set(_groups(old).values())) != 1 or _holes(old):
        raise ValueError("Use a single solid ink island")
    sites = list(plan.sites)
    protected = {sites[x + w * y] for left, t, r, b in pins for x in range(left, r) for y in range(t, b)}
    coverage = {sites[i] for i in filled}
    steps = FACES if edge else ALL
    required = _joins(coverage, protected, steps)
    holes = _holes(coverage)
    if holes & protected:
        raise ValueError("A protected clear site blocks this repair")
    required.update(holes)
    if not required:
        return plan
    coverage.update(required)
    owner = {p: i for i, p in enumerate(sites)}
    c, s = cos(angle), sin(angle)
    ideal = {}
    for i in filled:
        u, v = i % w - pivot[0], i // w - pivot[1]
        ideal[i] = u * c - v * s, u * s + v * c
    while required:
        count = len(required)
        for start in sorted(required):
            # A previous carry can retire the entire spur that a future
            # plug was meant to join. Release the still-clear site first.
            if edge and (
                len(coverage.intersection(_around(start, FACES))) == 1 or _trim(start, coverage, FACES)
            ):
                coverage.remove(start)
                required.remove(start)
            elif _carry(coverage, owner, sites, ideal, protected, required, start, steps):
                required.remove(start)
        if len(required) == count:
            raise ValueError("No free edge can supply this repair")
    return Plan(plan.size, tuple(sites))
