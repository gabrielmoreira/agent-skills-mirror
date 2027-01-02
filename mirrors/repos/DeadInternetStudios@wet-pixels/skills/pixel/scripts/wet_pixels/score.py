"""Cut sheets of hand-timed moves for a shared stage.

One row is an exposure, irrespective of how often the drawing is reused.
World pivots, air, reflection and light are resolved from that same row.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite

Point = tuple[float, float]


@dataclass(frozen=True)
class Cue:
    """An untrimmed cel, its ground contact and its sockets on the drawing."""

    frame: int
    foot: Point
    lift: float = 0.0
    mirror: bool = False
    lamp: Point | None = None


def cut(holds, cues, *, origin=(0, 0), frames):
    """Compile stage rows, using exclusive ends in integer milliseconds.

    Foot positions are absolute. An optional lamp is relative to the foot
    before lift and already in its final mirrored orientation. All marks
    snap once here, including the origin of the drawing.
    """
    if type(frames) is not int or frames <= 0:
        raise ValueError("Check number of drawings")

    def point(p):
        x, y = p
        if not isfinite(x) or not isfinite(y):
            raise ValueError("Check point")
        return round(x), round(y)

    x, y = point(origin)
    time = 0
    score = []
    for hold, cue in zip(holds, cues, strict=True):
        if type(hold) is not int or hold <= 0:
            raise ValueError("Positive integer milliseconds required")
        if type(cue.frame) is not int or not 0 <= cue.frame < frames:
            raise ValueError("Drawing not on sheet")
        if not isfinite(cue.lift) or cue.lift < 0 or type(cue.mirror) is not bool:
            raise ValueError("Check altitude and orientation")
        time += hold
        u, v = point(cue.foot)
        row = [time, cue.frame, u - x, v - y, round(cue.lift), cue.mirror]
        if cue.lamp is not None:
            row.extend(point(cue.lamp))
        if score and score[-1][1:] == row[1:]:
            score[-1][0] = time
        else:
            score.append(row)
    if not score:
        raise ValueError("Provide at least one exposure")
    return score
