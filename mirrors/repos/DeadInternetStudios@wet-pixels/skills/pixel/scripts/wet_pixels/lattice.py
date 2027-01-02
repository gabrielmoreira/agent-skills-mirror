"""Rigid little paintings with protected islands such as eyes and clasps.

Every input pixel, including clear pixels, owns one distinct lattice site.
Pin a rectangle to keep its internal steps exactly as drawn, then solve the
remaining local assignment by minimum squared distance. Reuse the plan across
paint, response channels and sockets. Coordinates refer to pixel centres.
"""

from __future__ import annotations

from dataclasses import dataclass
from heapq import heappop, heappush
from math import cos, isfinite, sin, ceil, floor

from PIL import Image

Point = tuple[int, int]


def _pair(p):
    return len(p) == 2 and all(type(i) is int for i in p)


def _assign(edges):
    """Sparse shortest augmenting paths. Prices keep residual distances positive."""
    price = {}
    owner = {}
    occupied = {}
    for start in range(len(edges)):
        heap = []
        prev = {}
        visited = {}
        used = {}
        i = start
        offset = 0
        while True:
            for site, weight in edges[i].items():
                if site in visited:
                    continue
                d = offset + weight + price.get(site, 0)
                if site not in used or d < used[site]:
                    used[site] = d
                    prev[site] = i
                    heappush(heap, (d, site))
            while heap:
                cost, site = heappop(heap)
                if site not in visited:
                    break
            else:
                raise ValueError("Pins crowd out nearby pixels")
            if site not in owner:
                break
            visited[site] = cost
            i = owner[site]
            offset = cost - price.get(site, 0) - edges[i][site]
        for j, dist in visited.items():
            price[j] = price.get(j, 0) + cost - dist
        while True:
            i = prev[site]
            owner[site] = i
            old = occupied.get(i)
            occupied[i] = site
            if old is None:
                break
            site = old
    return tuple(occupied[j] for j in range(len(edges)))


@dataclass(frozen=True)
class Plan:
    size: Point
    sites: tuple[Point, ...]

    def at(self, point: Point) -> Point:
        """Get a turned socket relative to the output pivot."""
        w, h = self.size
        if not _pair(point) or not (0 <= point[0] < w and 0 <= point[1] < h):
            raise ValueError("Socket outside patch")
        return self.sites[point[0] + point[1] * w]

    def render(self, paint: Image.Image) -> tuple[Image.Image, Point]:
        """Return the turned patch and the position of its top left, relative to the pivot."""
        if paint.mode != "RGBA" or paint.size != self.size:
            raise ValueError("Give an RGBA patch matching the plan")
        xs, ys = zip(*self.sites)
        x0, y0 = min(xs), min(ys)
        output = Image.new("RGBA", (max(xs) - x0 + 1, max(ys) - y0 + 1))
        pixels = output.load()
        source = paint.load()
        w, h = self.size
        for i, (x, y) in enumerate(self.sites):
            pixels[x - x0, y - y0] = source[i % w, i // w]
        return output, (x0, y0)


def turn(
    size: Point,
    pivot: Point,
    angle: float,
    *,
    pins=(),
    previous: Plan | None = None,
    memory: float = 0.11,
    cover_inset: int | None = None,
) -> Plan:
    """Rotate a small rigid patch clockwise in radians.

    Pins are non-overlapping half-open rectangles (left, top, right, bottom).
    Each follows its centre as a single untranslated-internally tile. Keep a
    clear margin of two pixels around artwork to absorb boundary adjustments.
    Set cover_inset to a margin in source pixels to force coverage of the
    rotated interior by distinct sites. This prevents a clear pinhole in
    solid paint without adding or removing pigment, including across layers.
    The operation fails if the pins and local window cannot cover that area.
    An optional preceding plan favours sites that held the same source mark.
    """
    if not _pair(size) or min(size) < 1 or max(size) > 128 or size[0] * size[1] > 4096:
        raise ValueError("Use a patch of at most 4096 pixels and at most 128 per side")
    w, h = size
    if not _pair(pivot) or not 0 <= pivot[0] < w or not 0 <= pivot[1] < h:
        raise ValueError("Pivot must be inside the drawing")
    if not (isfinite(angle) and 0 <= memory <= 1):
        raise ValueError("Check turn angle or memory")
    if previous is not None and (not isinstance(previous, Plan) or previous.size != size):
        raise ValueError("Incompatible preceding turn")
    c, s = cos(angle), sin(angle)

    def rotate(x, y):
        dx, dy = x - pivot[0], y - pivot[1]
        return c * dx - s * dy, s * dx + c * dy

    fixed = {}
    taken = set()
    for box in pins:
        if len(box) != 4 or any(type(i) is not int for i in box):
            raise ValueError("Use integer pin rectangles")
        x0, y0, x1, y1 = box
        if not (0 <= x0 < x1 <= w and 0 <= y0 < y1 <= h):
            raise ValueError("Pin outside painting")
        cx, cy = (x0 + x1 - 1) * 0.5, (y0 + y1 - 1) * 0.5
        a, b = rotate(cx, cy)
        u, v = round(a - cx), round(b - cy)
        for y in range(y0, y1):
            for x in range(x0, x1):
                i = x + y * w
                dest = x + u, y + v
                if i in fixed or dest in taken:
                    raise ValueError("Overlapping pins")
                fixed[i] = dest
                taken.add(dest)

    required = set()
    if cover_inset is not None:
        m = cover_inset
        if type(m) is not int or not 1 <= m or m * 2 >= min(w, h):
            raise ValueError("Choose a positive integer inset leaving a nonempty interior")
        corners = [rotate(x, y) for x in (m, w - 1 - m) for y in (m, h - 1 - m)]
        xs, ys = zip(*corners)
        for v in range(floor(min(ys)), ceil(max(ys)) + 1):
            for u in range(floor(min(xs)), ceil(max(xs)) + 1):
                a = pivot[0] + u * c + v * s
                b = pivot[1] - u * s + v * c
                if m - 1e-10 <= a <= w - 1 - m + 1e-10 and m - 1e-10 <= b <= h - 1 - m + 1e-10:
                    required.add((u, v))
    # Lexicographic objective. Missing one mandatory site must cost more
    # than all finite improvements to the assignment combined. Each local
    # displacement is at most 2.5 per axis with at most one unit of memory.
    outside = 16 * 16384 * w * h
    edges = []
    for i in range(w * h):
        if i in fixed:
            edges.append({fixed[i]: 0})
            continue
        tx, ty = rotate(i % w, i // w)
        x, y = round(tx), round(ty)
        costs = {}
        radius = 2 if taken else 1
        for b in range(y - radius, y + radius + 1):
            for a in range(x - radius, x + radius + 1):
                if (a, b) in taken:
                    continue
                penalty = (a - tx) ** 2 + (b - ty) ** 2
                if previous is not None and previous.sites[i] != (a, b):
                    penalty += memory
                costs[a, b] = round(penalty * 16384)
                if required and (a, b) not in required:
                    costs[a, b] += outside
        edges.append(costs)
    if required:
        # Seed the interior first. This keeps the augmenting paths for
        # the unconstrained boundary entirely local in most drawings.
        order = sorted(range(w * h), key=lambda i: min(edges[i].values(), default=outside))
        sites = _assign([edges[i] for i in order])
        restored = [(0, 0)] * (w * h)
        for i, p in zip(order, sites):
            restored[i] = p
        assignment = tuple(restored)
    else:
        assignment = _assign(edges)
    if required and not required.issubset(assignment):
        raise ValueError("The pins leave a hole in the required interior")
    return Plan(size, assignment)
