"""Tools for protecting a chosen ink through an integer rotation.

Components use eight-neighbour connections. The identities assigned at rest
survive the turn. Counting visible islands alone would miss a split that
happened at the same time as a join.
"""

from __future__ import annotations

from dataclasses import dataclass
from heapq import heapify, heappop, heappush

from PIL import Image


def _steps(w):
    return (1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1)


def _fill(points, w):
    """Integer positions with a clear border. Fill within each original label."""
    groups = {}
    neighbors = _steps(w)
    for start, label in points.items():
        if start in groups:
            continue
        queue = [start]
        groups[start] = start
        for p in queue:
            for d in neighbors:
                q = p + d
                if q not in groups and points.get(q) == label:
                    queue.append(q)
                    groups[q] = start
    return groups


def labels(mask, size, margin):
    """Return original ink identities, including the hinge's clear border."""
    if (
        not isinstance(mask, Image.Image)
        or mask.size != size
        or mask.mode != "L"
        or any(mask.histogram()[1:255])
    ):
        raise ValueError(f"Protect an L mask at {size} with only 0 and 255")
    if type(margin) is not int or margin < 1:
        raise ValueError("Leave a clear border of at least one pixel")
    w, h = (n + 2 * margin for n in size)
    points = {
        i % mask.width + margin + w * (i // mask.width + margin): 1
        for i, c in enumerate(mask.tobytes())
        if c
    }
    out = Image.new("I", (w, h))
    pixels = out.load()
    for i, tag in _fill(points, w).items():
        pixels[i % w, i // w] = tag + 1
    return out


def seam_costs(groups, direction):
    """Price a one-pixel shear step at every boundary of two rows.

    If the lower row shifts right, an unsupported downward diagonal can split.
    Two distinct strokes two columns apart can also touch. Reverse upper and
    lower when the shear goes the other way. Binary rows let us find all such
    sites in parallel. Only possible joins need a label lookup.
    """
    w, h = groups.size
    stride = (w + 7) // 8
    raw = groups.convert("L").point([0] + [255] * 255, mode="1").tobytes()
    bits = [int.from_bytes(raw[i : i + stride], "big") for i in range(0, len(raw), stride)]
    price = []
    pixels = groups.load()
    for y in range(h - 1):
        above, below = (y, y + 1) if direction > 0 else (y + 1, y)
        top, bottom = bits[above], bits[below]
        cuts = (top & ~bottom & ((bottom & ~top) << 1)).bit_count()
        # If either middle pixel belongs to ink, the two runs are already
        # connected here. Keep the label check for other crossing strokes.
        contacts = bottom & (top << 2) & ~((top | bottom) << 1)
        joins = 0
        while contacts:
            x = stride * 8 - contacts.bit_length()
            contacts ^= 1 << (contacts.bit_length() - 1)
            if pixels[x + 2, above] != pixels[x, below]:
                joins += 1
        price.append(8 * cuts + 40 * joins)
    return price


@dataclass(frozen=True)
class Drift:
    degrees: float
    splits: int
    detached: int
    joins: int
    first_split: tuple[int, int] | None
    first_join: tuple[tuple[int, int], tuple[int, int]] | None


@dataclass(frozen=True)
class Survey:
    components: int
    frames: tuple[Drift, ...]
    suggestions: tuple[tuple[int, int], ...]

    @property
    def intact(self):
        return all(not f.splits and not f.joins for f in self.frames)


def _place(turn, w, p):
    y, x = divmod(p, w)
    x += turn.first[y]
    y += turn.columns[x]
    x += turn.last[y]
    return x + w * y


def _study(degrees, inv, points, groups, w, xy):
    sizes = {}
    overlaps = {}
    for i, tag in points.items():
        counts = sizes.setdefault(tag, {})
        counts[groups[i]] = counts.get(groups[i], 0) + 1
        for d in (1, w, w + 1, w - 1):
            other = points.get(i + d)
            if other is not None and tag != other:
                pair = tuple(sorted((tag, other)))
                overlaps.setdefault(pair, (xy(inv[i]), xy(inv[i + d])))
    splits = detached = 0
    first = None
    for counts in sizes.values():
        if len(counts) > 1:
            splits += len(counts) - 1
            main = max(counts, key=counts.get)
            detached += sum(counts.values()) - counts[main]
            if first is None:
                first = xy(inv[next(i for i in counts if i != main)])
    return Drift(degrees, splits, detached, len(overlaps), first, next(iter(overlaps.values()), None))


def _choose(links, owner, turns, w, steps, original):
    """Greedy coverage of missing connections, keeping the proposed dots separate."""
    parent = {v: v for rows in links.values() for row in rows for v in row}

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def rank(p):
        gain = sum(len({find(v) for v in row}) - 1 for row in links[p])
        return -gain, -sum(p + d in original for d in steps), -(p % w), -(p // w), p

    # A bridge only unifies fragments. Gains can decrease, never increase.
    # This lets us keep optimistic priorities and refresh the front lazily.
    queue = [rank(p) for p in links]
    heapify(queue)
    selected = []
    while queue:
        item = heappop(queue)
        p = item[-1]
        if p not in links:
            continue
        actual = rank(p)
        if actual[0] == 0:
            continue
        if actual != item:
            heappush(queue, actual)
            continue
        for row in links.pop(p):
            first = find(row[0])
            for i in row[1:]:
                parent[find(i)] = first
        selected.append(p)
        # Invert the three unit-step shears. Two neighbours can start at
        # most (1+1, 1) -> (2, 1+2) -> (2+3, 3) source cells apart.
        for dy in range(-3, 4):
            for q in range(p + dy * w - 5, p + dy * w + 6):
                if (
                    q in links
                    and owner[q] != owner[p]
                    and any(_place(t, w, p) - _place(t, w, q) in steps for t in turns)
                ):
                    del links[q]
    return selected


def survey(hinge, mask, *, suggest=False):
    """Check all turns of mask. Report positions in the original unpadded cel.

    With suggest=True, also propose a set of source pixels that can bridge
    separated strokes. Each candidate must touch the same original component
    at every angle. This is a conservative suggestion for hand review. Keep
    the existing hinge map, paint the chosen dots and survey the result again.
    """
    pad = hinge.margin
    im = labels(mask, hinge.original, pad)
    # Even the outermost column can hold ink after a turn. A spare
    # column in the flattened index prevents wraparound neighbours.
    w, h = im.width + 1, im.height
    px = im.load()

    def xy(i):
        return (i % w - pad, i // w - pad)

    original = {
        x + w * y: px[x, y] for y in range(pad, h - pad) for x in range(pad, im.width - pad) if px[x, y]
    }
    steps = _steps(w)
    pool = set()
    owner = original.copy()
    if suggest:
        for i in original:
            for d in steps:
                p = i + d
                if p not in original and pad <= p % w < im.width - pad and pad <= p // w < h - pad:
                    pool.add(p)
    links = {}
    frames = []
    for j, (degrees, tilt) in enumerate(sorted(hinge.turns.items())):
        inv = {_place(tilt, w, p): p for p in original}
        moved = {pos: original[p] for pos, p in inv.items()}
        groups = _fill(moved, w)
        frames.append(_study(degrees, inv, moved, groups, w, xy))
        for p in tuple(pool):
            q = _place(tilt, w, p)
            roots = {groups[q + d] for d in steps if q + d in groups}
            near = {moved[r] for r in roots}
            if len(near) != 1 or owner.setdefault(p, next(iter(near))) not in near:
                pool.remove(p)
                links.pop(p, None)
            elif len(roots) > 1:
                links.setdefault(p, []).append(tuple(r + j * w * h for r in roots))
    selected = _choose(links, owner, hinge.turns.values(), w, steps, original)
    return Survey(len(set(original.values())), tuple(frames), tuple(xy(i) for i in selected))
