"""Check contact across two independently timed drawings.

Sweep actual hold boundaries. A one-millisecond separation counts even
when both clips happen to agree at every rendered proof frame.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterator

from .brush import integer, point
from .drawing import Drawing
from .files import anchor


@dataclass(frozen=True)
class Mark:
    drawing: Drawing
    pin: str
    at: tuple[int, int]
    layer: str | None = None

    def holds(self, start: int, stop: int, threshold: int) -> Iterator[tuple]:
        ox, oy = point(self.at)
        px, py = self.drawing.pivot
        if self.layer is not None:
            self.drawing.layer(self.layer)
        for i, (t, frame) in enumerate(self.drawing.timeline()):
            if t >= stop:
                break
            if t + frame.ms <= start:
                continue
            x, y = anchor(self.drawing, i, self.pin)
            painted = True
            if threshold:
                if 0 <= x < self.drawing.width and 0 <= y < self.drawing.height:
                    paint = (
                        self.drawing.cel(self.layer, i).image
                        if self.layer is not None
                        else self.drawing.flatten(i)
                    )
                    painted = paint.getpixel((x, y))[3] >= threshold
                else:
                    painted = False
            yield t + frame.ms, i, [x + ox - px, y + oy - py], painted


def meet(a: Mark, b: Mark, *, window=None, events=None, gap=(0, 0), threshold=1):
    """Report where B leaves A. Both pivots are in stage coordinates.

    Set threshold=0 for anchors intentionally in clear space. Explicit
    windows are half-open. Event windows require both named events on
    both actors at the same times. No looping, resampling or time warps.
    """
    integer(threshold, 0, 255, label="threshold")
    u, v = point(gap)
    if events is not None:
        if window is not None or len(events) != 2:
            raise ValueError("Choose either a time window or two common events")
        window = []
        for name in events:
            x, y = (mark.drawing.event_ms(name) for mark in (a, b))
            if x != y:
                raise ValueError(f"{name!r} occurs at {x} ms and {y} ms. Align the cues or set a window.")
            window.append(x)
    duration = min(a.drawing.duration, b.drawing.duration)
    if window is None:
        if a.drawing.duration != b.drawing.duration:
            raise ValueError("For unequal clip lengths, specify a window or two shared events")
        window = (0, duration)
    if not isinstance(window, (list, tuple)) or len(window) != 2:
        raise ValueError("A window needs start and stop times in milliseconds")
    t, end = window
    integer(t, 0, duration - 1, label="window start")
    integer(end, t + 1, duration, label="window end")
    result = {
        "ok": True,
        "window_ms": list(window),
        "checked_ms": end - t,
        "intervals": 0,
        "missed_ms": 0,
        "misses": [],
        "holds": [],
    }
    left, right = (mark.holds(t, end, threshold) for mark in (a, b))
    ax = bx = t
    while t < end:
        if t == ax:
            ax, i, p, paint_a = next(left)
        if t == bx:
            bx, j, q, paint_b = next(right)
        stop = min(ax, bx, end)
        drift = [q[0] - p[0] - u, q[1] - p[1] - v]
        result["intervals"] += 1
        if any(drift) or not paint_a or not paint_b:
            result["ok"] = False
            result["missed_ms"] += stop - t
            result["misses"].append(
                {
                    "ms": [t, stop],
                    "cels": [i, j],
                    "at": [p, q],
                    "drift": drift,
                    "paint": [paint_a, paint_b] if threshold else None,
                }
            )
        else:
            holds = result["holds"]
            if holds and holds[-1]["ms"][1] == t and holds[-1]["at"] == p:
                holds[-1]["ms"][1] = stop
            else:
                holds.append({"ms": [t, stop], "at": p})
        t = stop
    return result
