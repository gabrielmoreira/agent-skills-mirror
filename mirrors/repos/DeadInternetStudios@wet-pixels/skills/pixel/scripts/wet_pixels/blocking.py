"""Choose intact, artist-drawn views along an integer path. No scaling.

A root peg has to land exactly. Each other peg has a hard miss radius.
Among feasible sequences minimise squared miss × screen time, plus a
penalty for each change of drawing. Include the seam of a looping clip.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Sequence

from .brush import integer
from .drawing import Drawing
from .files import anchor
from .placement import place, Placement


def _solve(costs, change, loop):
    """Shortest path over the allowed drawings at each exposure.

    A change costs the same from any different cel. We only need the
    best path and the cost of staying. Start a loop on its narrowest
    row, so one forced key reduces the cyclic problem to one pass.
    """
    offset = min(range(len(costs)), key=lambda t: len(costs[t])) if loop else 0
    rows = costs[offset:] + costs[:offset]
    first = sorted(rows[0]) if loop else [None]
    if len(first) * sum(map(len, rows)) > 8_000_000:
        raise ValueError("Lock a key pose or reduce the number of views per exposure")
    solution = None
    for start in first:
        scores = {k: (v, 0) for k, v in rows[0].items() if start is None or k == start}
        history = []
        for row in rows[1:]:
            lead = min(scores, key=lambda k: (*scores[k], k))
            # If lead equals k there is no point paying to switch from a worse path.
            back = {}
            after = {}
            for k, error in row.items():
                prev = lead
                best, switches = scores[lead]
                if k != lead:
                    best += change
                    switches += 1
                    if k in scores and scores[k] <= (best, switches):
                        prev = k
                        best, switches = scores[k]
                back[k] = prev
                after[k] = best + error, switches
            history.append(back)
            scores = after
        total, switches, last = min(
            (v + change * int(loop and k != start), n + int(loop and k != start), k)
            for k, (v, n) in scores.items()
        )
        path = [last]
        for back in reversed(history):
            path.append(back[path[-1]])
        path.reverse()
        candidate = total, switches, path[-offset:] + path[:-offset]
        if solution is None or candidate < solution:
            solution = candidate
    return solution[2]


def block(
    views: Drawing,
    motion: Drawing,
    *,
    pin: str,
    limits: Mapping[str, int],
    change: int = 100,
    allowed: Sequence[Sequence[int]] | None = None,
) -> list[Placement]:
    """Place full-size cels of views at the landmarks of a separate drawing.

    Use a different pin per instance, or supply a motion drawing with
    matching names. limits maps every secondary socket to an allowed
    distance in native pixels. With change=100 a 1px miss for 100ms costs
    one change of drawing. Pass allowed per frame to force a key, a view
    angle or a deliberate smear. A missing view raises before any paint.
    """
    integer(change, 0, 10**12, label="change penalty")
    if not isinstance(pin, str) or not pin or not isinstance(limits, Mapping) or pin in limits:
        raise ValueError("Name a root pin and separate secondary pins")
    for name, radius in limits.items():
        if not isinstance(name, str) or not name:
            raise ValueError("Name each secondary pin")
        integer(radius, 0, label=f"limit for {name}")
    if allowed is not None and len(allowed) != motion.count:
        raise ValueError("Give one list of allowed views per exposure")
    if allowed is None and views.count * motion.count > 1_000_000:
        raise ValueError("Narrow the candidate views for this motion")
    rows = []
    for i, frame in enumerate(motion.frames):
        at = anchor(motion, i, pin)
        targets = {name: anchor(motion, i, name) for name in limits}
        indices = range(views.count) if allowed is None else sorted({views.index(k) for k in allowed[i]})
        if not indices:
            raise ValueError(f"No views allowed on cel {i}")
        row = {}
        near = None
        for k in indices:
            sprite = place(views, k, pin=pin, at=at)
            error = 0
            misses = []
            for name, (x, y) in targets.items():
                u, v = sprite.point(name)
                dist = (u - x) ** 2 + (v - y) ** 2
                error += dist
                if dist > limits[name] ** 2:
                    misses.append(f"{name} ({u - x:+d}, {v - y:+d}) px")
            if misses:
                near = min(near, (error, k, misses)) if near else (error, k, misses)
            else:
                row[k] = error * frame.ms
        if not row:
            _, view, why = near
            raise ValueError(
                f"Missing view on cel {i} of {motion.clip}. Closest {views.clip} cel {view} misses "
                + ", ".join(why)
            )
        rows.append(row)
    sequence = _solve(rows, change, motion.loop)
    return [place(views, k, at=anchor(motion, i, pin), pin=pin) for i, k in enumerate(sequence)]
