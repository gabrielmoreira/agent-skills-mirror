"""Keep the points of a painted silhouette attached after a lattice turn.

A lattice turn rearranges sites, preserving every RGBA value. A narrow point
may be carried just far enough to separate it from its base. Restore severed
neighbourhoods by moving a small fragment as a unit into *available* sites,
passing the displaced clear sites back along the same paths. This leaves a
permutation which also works on registered material and lighting passes.
"""

from __future__ import annotations
from dataclasses import dataclass

from PIL import Image

from .lattice import Plan


def _around(p):
    x, y = p
    for v in (y - 1, y, y + 1):
        for u in (x - 1, x, x + 1):
            if (u, v) != p:
                yield u, v


def _parts(painted):
    remaining = set(painted)
    pieces = []
    while remaining:
        first = remaining.pop()
        run = [first]
        for point in run:
            for n in _around(point):
                if n in remaining:
                    remaining.remove(n)
                    run.append(n)
        pieces.append(frozenset(run))
    pieces.sort(key=lambda group: (len(group), min(group)))
    return pieces


@dataclass(frozen=True)
class Stitch:
    """A permutation of source positions to apply before an existing turn."""

    size: tuple[int, int]
    edits: tuple[tuple[int, int], ...]

    def __post_init__(self):
        w, h = self.size
        pairs = tuple((a, b) for a, b in self.edits)
        if not (type(w) is int and type(h) is int and w > 0 and h > 0):
            raise ValueError("Use positive integer dimensions")
        src = {a for a, _ in pairs}
        if (
            len(src) != len(pairs)
            or src != {b for _, b in pairs}
            or any(type(i) is not int or not 0 <= i < w * h for pair in pairs for i in pair)
        ):
            raise ValueError("Use a permutation of in-bounds indices")
        object.__setattr__(self, "size", (w, h))
        object.__setattr__(self, "edits", pairs)

    def apply(self, plan: Plan) -> Plan:
        if plan.size != self.size:
            raise ValueError("The stitch and the turn need matching grids")
        if not self.edits:
            return plan
        sites = list(plan.sites)
        for i, j in self.edits:
            sites[i] = plan.sites[j]
        return Plan(plan.size, tuple(sites))


def stitch(plan: Plan, mask: Image.Image, *, protected=(), limit=6, radius=1) -> Stitch:
    """Reconnect small fragments of the same original eight-connected shape.

    Use an L alpha mask or an RGBA drawing. Zero alpha denotes a clear site.
    Locked source rectangles are half-open. All coordinates in the output
    plan were already occupied by some site, possibly a transparent one.
    """
    if not isinstance(plan, Plan) or mask.size != plan.size or mask.mode not in ("L", "RGBA"):
        raise ValueError("Use a matching L or RGBA mask and a lattice plan")
    if type(limit) is not int or type(radius) is not int or not 1 <= limit <= 128 or not 1 <= radius <= 4:
        raise ValueError("Use 1..128 pixels and a radius from 1 to 4")
    w, h = plan.size
    owner = {p: i for i, p in enumerate(plan.sites)}
    if len(plan.sites) != w * h or len(owner) != w * h:
        raise ValueError("The plan must be a one-to-one lattice")
    locked = set()
    for box in protected:
        x0, y0, x1, y1 = box
        if not all(type(v) is int for v in box) or not (0 <= x0 < x1 <= w and 0 <= y0 < y1 <= h):
            raise ValueError("Pin a rectangle inside the source grid")
        locked.update(x + w * y for y in range(y0, y1) for x in range(x0, x1))
    alpha = mask.getchannel("A") if mask.mode == "RGBA" else mask
    painted = {plan.sites[i] for i, v in enumerate(alpha.tobytes()) if v}
    if not painted:
        return Stitch(plan.size, ())
    parts = _parts(painted)
    if len(parts) < 2 or len(parts[0]) > limit:
        return Stitch(plan.size, ())

    def native(p):
        i = owner[p]
        return i % w, i // w

    islands = _parts(native(p) for p in painted)
    origin = {p: i for i, group in enumerate(islands) for p in group}
    at = {p: origin[native(p)] for p in painted}
    edited = {}
    # Resolve the smaller end of each break first. Don't use the same site
    # twice. Intentional detached highlights retain their own membership.
    for fragment in parts:
        if len(fragment) > limit:
            break
        if any(owner[p] in locked or owner[p] in edited for p in fragment):
            continue
        if any(n in at and n not in fragment for p in fragment for n in _around(p)):
            continue
        labels = {at[p] for p in fragment}
        if len(labels) != 1:
            continue
        label = next(iter(labels))
        if len(fragment) >= len(islands[label]):
            continue
        links = []
        for point in fragment:
            for x, y in _around(native(point)):
                if 0 <= x < w and 0 <= y < h and origin.get((x, y)) == label:
                    dest = plan.sites[x + w * y]
                    if dest not in fragment:
                        links.append((point, dest))
        if not links:
            continue
        options = []
        for dy in range(-radius, radius + 1):
            for dx in range(-radius, radius + 1):
                if not dx and not dy:
                    continue
                moved = {(x + dx, y + dy) for x, y in fragment}
                if any(
                    p not in owner
                    or owner[p] in locked
                    or owner[p] in edited
                    or (p in at and p not in fragment)
                    for p in moved
                ):
                    continue
                neighbours = {n for p in moved for n in _around(p) if n in at and n not in fragment}
                if not neighbours or any(at[n] != label for n in neighbours):
                    continue
                d = [max(abs(x + dx - u), abs(y + dy - v)) for (x, y), (u, v) in links if (u, v) in at]
                if not d or min(d) > 1:
                    continue
                options.append((dx * dx + dy * dy, -d.count(1), sum(d), -len(neighbours), dy, dx))
        if not options:
            continue
        *_, dy, dx = min(options)
        for x, y in fragment:
            edited[owner[x, y]] = owner[x + dx, y + dy]
            at.pop((x, y))
        for x, y in fragment:
            q = x + dx, y + dy
            at[q] = label
            if q in fragment:
                continue
            while (x - dx, y - dy) in fragment:
                x, y = x - dx, y - dy
            edited[owner[q]] = owner[x, y]
    if set(edited) != set(edited.values()):
        raise ValueError("An incomplete permutation would lose a painted site")
    return Stitch(plan.size, tuple(sorted(edited.items())))
