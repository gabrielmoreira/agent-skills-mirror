"""Compile a spatially lit two-ink drawing to one threshold per changing pixel.

An ordinary intensity threshold can strand dots as the light moves. Here each
changing pixel has a path to permanent ink or a starting pixel, with enough
threshold difference along each step to absorb the local gradient of the light.
The paths apply to this drawing's native grid, before occlusion. Pass an
optional hinge to require support in all its poses.
"""

from __future__ import annotations

from array import array
from dataclasses import dataclass

from PIL import Image, ImageChops

from .brush import point, integer


@dataclass(frozen=True)
class Check:
    """Measurements on the forest. A steep field can still pass a particular frame."""

    rise: int
    breaks: int
    first: tuple[int, int] | None


def _plane(image, size, label, *, binary=False):
    if not isinstance(image, Image.Image) or image.size != size:
        raise ValueError(f"{label} must be a {size} image")
    if image.mode == "1" and binary:
        image = image.convert("L")
    if image.mode != "L":
        raise ValueError(f"{label} must be an L image")
    if binary and any(image.histogram()[1:255]):
        raise ValueError(f"{label} must contain only 0 and 255")
    return image


def _graph(size, lo, hi, seeds, diagonal, desired):
    """Shortest paths give the largest feasible rise for the chosen roots."""
    w, h = size
    steps = ((0, -1), (-1, 0), (1, 0), (0, 1))
    if diagonal:
        steps += ((-1, -1), (1, -1), (-1, 1), (1, 1))

    def adjacent(i):
        y, x = divmod(i, w)
        for u, v in steps:
            if 0 <= x + u < w and 0 <= y + v < h:
                yield i + v * w + u

    parent = array("i", [-1]) * (w * h)
    for xy in seeds:
        x, y = point(xy)
        i = y * w + x
        if not (0 <= x < w and 0 <= y < h and hi[i] and not lo[i]):
            raise ValueError(f"Put seed {(x, y)} on changing ink")
        parent[i] = i
    order = array("i")
    for i, active in enumerate(hi):
        if active and not lo[i] and (parent[i] == i or any(lo[p] for p in adjacent(i))):
            parent[i] = i
            order.append(i)

    depth = array("i", [0]) * (w * h)

    def visit(cursor):
        while cursor < len(order):
            i = order[cursor]
            for j in adjacent(i):
                if parent[j] == -1 and hi[j] and not lo[j]:
                    order.append(j)
                    parent[j] = i
                    depth[j] = depth[i] + 1
                elif (
                    diagonal
                    and parent[j] >= 0
                    and depth[j] == depth[i] + 1
                    and (i % w == j % w or i // w == j // w)
                    and (parent[j] % w != j % w and parent[j] // w != j // w)
                ):
                    # When both paths are equally short, grow along an edge
                    # in preference to a single corner touching the stroke.
                    parent[j] = i
            cursor += 1

    visit(0)
    # A detached stroke needs one spark. Pick the earliest value in the
    # artist's guide, breaking ties towards the centre of mass, then scan order.
    automatic = []
    for i, active in enumerate(hi):
        if not active or lo[i] or parent[i] != -1:
            continue
        component = [i]
        parent[i] = -2
        for j in component:
            for n in adjacent(j):
                if parent[n] == -1 and hi[n] and not lo[n]:
                    parent[n] = -2
                    component.append(n)
        count = len(component)
        sx = sum(j % w for j in component)
        sy = sum(j // w for j in component)
        for j in component:
            parent[j] = -1

        def rank(j):
            y, x = divmod(j, w)
            dist = (count * x - sx) ** 2 + (count * y - sy) ** 2
            return desired[j] if desired else 0, dist, j

        root = min(component, key=rank)
        automatic.append((root % w, root // w))
        order.append(root)
        parent[root] = root
        visit(len(order) - 1)
    return parent, depth, order, tuple(automatic), adjacent


def _reroute(parent, order, adjacent, guide, slope, error):
    """Minimise worst guide error over *all* forests with the same roots.

    At budget b, every pixel has a legal opening interval [guide-b, guide+b]
    clipped to [1,255]. Visit pixels in order of earliest legal opening. The
    first settled neighbour gives the earliest possible time to enter a pixel,
    since max(earliest, time+slope) is nondecreasing. If that is too late, no
    route can fit. Eight byte-range searches suffice. The paint pass is O(1)
    per pixel regardless of stroke length.
    """
    roots = array("i", (i for i in order if parent[i] == i))

    def solve(b):
        links = array("i", [-1]) * len(parent)
        queue = [[] for _ in range(256)]
        for i in roots:
            start = max(1, guide[i] - b)
            if start > guide[i] + b:
                return None
            links[i] = i
            queue[start].append(i)
        result = array("i")
        for t, bucket in enumerate(queue):
            for i in bucket:
                result.append(i)
                for j in adjacent(i):
                    if parent[j] == -1 or links[j] != -1:
                        continue
                    start = max(guide[j] - b, t + slope)
                    if start > min(255, guide[j] + b):
                        return None
                    links[j] = i
                    queue[start].append(j)
        return links, result

    best = None
    low = 0
    while low < error:
        budget = (low + error) // 2
        plan = solve(budget)
        if plan is None:
            low = budget + 1
        else:
            best = plan
            error = budget
    return best


def _fit(size, parent, order, depth, slope, guide):
    """Minimise worst absolute guide error on this particular forest.

    If an ancestor wants A and a descendant wants B at distance d, any fit
    misses one by at least ceil((A - B + d*slope)/2). The reverse pass finds
    the tightest such pair for each ancestor. Split their shortfall, clipping
    to leave room for every branch. Propagating the result forward can only
    raise a descendant by that same bound or the unavoidable endpoint error.
    """
    n = size[0] * size[1]
    height = array("i", [0]) * n
    for i in reversed(order):
        p = parent[i]
        if i != p:
            height[p] = max(height[p], height[i] + 1)
    want = bytearray(n)
    ceiling = array("i", [255]) * n
    for i in reversed(order):
        if guide is None:
            # One ramp per stroke, with mid-grey for a solitary pixel.
            want[i] = (255 * (2 * depth[i] + 1) + 1) // (2 * (depth[i] + height[i] + 1))
        else:
            want[i] = guide[i]
        ceiling[i] = min(ceiling[i], want[i])
        p = parent[i]
        if i != p:
            ceiling[p] = min(ceiling[p], ceiling[i] - slope)
    error = 0
    values = bytearray(n)
    for i in order:
        p = parent[i]
        low = 1 if i == p else values[p] + slope
        high = 255 - height[i] * slope
        values[i] = max(low, min(high, (want[i] + ceiling[i]) // 2))
        error = max(error, abs(want[i] - values[i]))
    return bytes(values), error


class Wick:
    """Ink masks in L or 1 mode. Black is empty. White is ink.

    dark must be a subset of bright. Each white pixel present only in bright
    is eligible to light up. An optional L guide says when (1 early, 255 late).
    The slope is the maximum increase in the light's byte value per path edge,
    including diagonals by default. A lower value allows a closer guide fit.
    """

    def __init__(self, dark, bright, *, seeds=(), guide=None, slope=None, diagonal=True, hinge=None):
        if not isinstance(dark, Image.Image) or not 1 <= min(dark.size) <= max(dark.size) <= 1024:
            raise ValueError("Use masks up to 1024 × 1024")
        if type(diagonal) is not bool:
            raise ValueError("diagonal must be a boolean")
        self.size = dark.size
        self.poses = 1
        self._support = None
        seeds = tuple(seeds)
        a = _plane(dark, self.size, "dark", binary=True)
        b = _plane(bright, self.size, "bright", binary=True)
        if ImageChops.subtract(a, b).getbbox():
            raise ValueError("Every dark ink pixel must be present in bright")
        desired = None if guide is None else _plane(guide, self.size, "guide").tobytes()
        self._bright = b.tobytes()
        self._parent, depths, self._order, self.automatic, adjacent = _graph(
            self.size, a.tobytes(), self._bright, seeds, diagonal, desired
        )
        self.changes = len(self._order)
        self.depth = max(depths)
        self.max_slope = 254 // self.depth if self.depth else 255
        requested = slope
        if slope is None:
            slope = min(16, self.max_slope)
        self.slope = integer(slope, 0, 255, label="slope")
        if slope > self.max_slope:
            raise ValueError(f"Use slope ≤ {self.max_slope} or add seeds along long strokes")
        self._threshold, self.error = _fit(self.size, self._parent, self._order, depths, slope, desired)

        if desired is not None and self.error:
            plan = _reroute(self._parent, self._order, adjacent, desired, slope, self.error)
            if plan is not None:
                self._parent, self._order = plan
                for i in self._order:
                    p = self._parent[i]
                    depths[i] = 0 if i == p else depths[p] + 1
                self.depth = max(depths)
                self._threshold, self.error = _fit(self.size, *plan, depths, slope, desired)

        if hinge is not None:
            from .weave import compile_turn

            compile_turn(self, hinge, a.tobytes(), seeds, desired or self._threshold, diagonal, requested)

    def path(self, xy):
        """Trace the rest-pose path to its root, inclusive. Fixed pixels have no path."""
        x, y = point(xy)
        w, h = self.size
        if not 0 <= x < w or not 0 <= y < h:
            raise ValueError("Point outside the drawing")
        i = y * w + x
        out = []
        while self._parent[i] != -1:
            out.append((i % w, i // w))
            if self._parent[i] == i:
                break
            i = self._parent[i]
        return tuple(out)

    def texture(self):
        """RGB data. R is threshold, G is the bright mask. B indexes the parent
        at rest in the surrounding 3 × 3 square, row-major from zero. 4 means stop.
        Sample with nearest filtering and no colour conversion.
        """
        w, h = self.size
        links = bytearray([4]) * (w * h)
        for i in self._order:
            p = self._parent[i]
            links[i] += (p % w - i % w) + 3 * (p // w - i // w)
        planes = [Image.frombytes("L", self.size, a) for a in (self._threshold, self._bright, bytes(links))]
        return Image.merge("RGB", planes)

    def _field(self, light):
        if isinstance(light, int):
            return Image.new("L", self.size, integer(light, 0, 255, label="light"))
        return _plane(light, self.size, "light")

    def mask(self, light, *, guard=False):
        """Render a byte or L light field. Use guard for arbitrary hard-edged shadows."""
        field = self._field(light)
        threshold = Image.frombytes("L", self.size, self._threshold)
        eligible = Image.frombytes("L", self.size, self._bright)
        selected = ImageChops.subtract(threshold, field).point([255] + [0] * 255)
        out = ImageChops.darker(eligible, selected)
        if guard:
            pixels = bytearray(out.tobytes())
            for i in self._order:
                if self._support is None:
                    pixels[i] &= pixels[self._parent[i]]
                else:
                    for p, _ in self._support[i]:
                        pixels[i] &= pixels[p]
            out = Image.frombytes("L", self.size, bytes(pixels))
        return out

    def check(self, light):
        """Audit a native light field without guard. Count lit children with dark parents."""
        energy = self._field(light).tobytes()
        t = self._threshold
        rise = breaks = 0
        first = None
        w = self.size[0]
        for i in self._order:
            path = ((self._parent[i], 1),) if self._support is None else self._support[i]
            broken = False
            for p, distance in path:
                rise = max(rise, (energy[i] - energy[p] + distance - 1) // distance)
                broken |= energy[i] >= t[i] and energy[p] < t[p]
            if broken:
                breaks += 1
                if first is None:
                    first = i % w, i // w
        return Check(rise, breaks, first)
