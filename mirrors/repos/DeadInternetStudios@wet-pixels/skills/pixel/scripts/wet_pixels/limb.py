"""Two-link posing and distance-stable contacts on the drawing table.

Float poses keep trajectories continuous. Callers snap once, when applying ink.
The reach error is explicit so a wrist cannot silently leave the handle.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import hypot, isfinite, sqrt
from bisect import bisect_right

Point = tuple[float, float]


@dataclass(frozen=True)
class Bend:
    root: Point
    joint: Point
    tip: Point
    miss: float

    def rolled(self, cosine: float) -> Bend:
        """Roll the elbow out of the picture plane about the root to tip axis.

        Use a cosine of 1 for the original pose, 0 to see the elbow edge on,
        or -1 to turn the same bend to its opposite side. The detour in
        depth does not affect the contact or the reach error.
        """
        if not -1 <= cosine <= 1:
            raise ValueError("Expected a finite cosine from -1 to 1")
        x, y = self.root
        dx, dy = self.tip[0] - x, self.tip[1] - y
        u, v = self.joint[0] - x, self.joint[1] - y
        sq = dx * dx + dy * dy
        along = (dx * u + dy * v) / sq if sq > 0 else 0
        center = (x + dx * along * (1 - cosine) + u * cosine, y + dy * along * (1 - cosine) + v * cosine)
        return Bend(self.root, center, self.tip, self.miss)


def joint(root: Point, tip: Point, upper: float, lower: float, sign=1) -> Bend:
    """Reach a prescribed point. Positive sign bows clockwise in y-down drawings."""
    x, y = root
    tx, ty = tip
    if not all(isfinite(v) for v in (x, y, tx, ty, upper, lower)) or min(upper, lower) <= 0:
        raise ValueError("Finite points and positive segment lengths required")
    if sign not in (-1, 1):
        raise ValueError("Use -1 or +1 for the side of the bend")
    dx, dy = tx - x, ty - y
    length = hypot(dx, dy)
    distance = max(abs(upper - lower), min(length, upper + lower))
    if length == 0:
        dx, dy = 1.0, 0.0
    else:
        dx, dy = dx / length, dy / length
    along = (distance * distance + upper * upper - lower * lower) / (2 * distance) if distance else 0
    across = sign * sqrt(max(0, upper * upper - along * along))
    center = (x + dx * along - dy * across, y + dy * along + dx * across)
    end = (x + dx * distance, y + dy * distance)
    return Bend((x, y), center, end, abs(distance - length))


def exposures(bands):
    """Sample consecutive time spans at different drawing rates, without drift.

    Each row is a start time, end time and desired frames per second. Return
    the pose times in seconds and positive integer exposure durations in ms.
    Both sides of a junction round to the same millisecond. Negative times
    may be used for anticipation.
    """
    starts = []
    end = None
    for a, b, hz in bands:
        if not all(map(isfinite, (a, b, hz))) or not a < b or not 0 < hz <= 1000:
            raise ValueError("Check exposure bounds and rate")
        if end is not None and abs(a - end) > 1e-8:
            raise ValueError("Exposure spans must meet")
        n = max(1, round((b - a) * hz))
        if n > 100000 - len(starts) or n > round(1000 * b) - round(1000 * a):
            raise ValueError("Cannot fit the requested exposures")
        starts.extend(round(1000 * (a + (b - a) * i / n)) for i in range(n))
        end = b
    if end is None:
        raise ValueError("Supply at least one exposure span")
    durations = [j - i for i, j in zip(starts, starts[1:] + [round(end * 1000)])]
    if min(durations) <= 0:
        raise ValueError("Zero-length exposure")
    return [t * 0.001 for t in starts], durations


class Cycle:
    """Periodic cubic interpolation of unevenly spaced key poses.

    Each row starts with its time. Place keys half a step apart to compress a
    recoil; adding a held key just outside a contact flattens its tangent.
    """

    def __init__(self, keys, period=1.0, tension=0.0):
        self.rows = [tuple(row) for row in keys]
        if len(self.rows) < 2 or not isfinite(period) or period <= 0 or not 0 <= tension <= 1:
            raise ValueError("Use two or more poses, positive period and 0..1 tension")
        width = len(self.rows[0])
        if width < 2 or any(len(row) != width or not all(isfinite(x) for x in row) for row in self.rows):
            raise ValueError("Provide the same set of finite pose channels at every key")
        self.period = period
        self.times = [r[0] for r in self.rows]
        if (
            self.times[0] < 0
            or self.times[-1] >= period
            or any(a >= b for a, b in zip(self.times, self.times[1:]))
        ):
            raise ValueError("Keys must increase within the half-open cycle")
        self.derivatives = []
        for i, k in enumerate(self.rows):
            prev = self.rows[i - 1]
            nxt = self.rows[(i + 1) % len(self.rows)]
            dt = nxt[0] - prev[0] + (period if i in (0, len(self.rows) - 1) else 0)
            self.derivatives.append(tuple((1 - tension) * (y - x) / dt for x, y in zip(prev[1:], nxt[1:])))

    def at(self, time: float):
        """Return the sampled pose without the time column."""
        if not isfinite(time):
            raise ValueError("Provide finite time")
        t = time % self.period
        n = len(self.rows)
        i = (bisect_right(self.times, t) - 1) % n
        j = (i + 1) % n
        a, b = self.rows[i], self.rows[j]
        span = b[0] - a[0] + (self.period if j == 0 else 0)
        f = ((t - a[0]) % self.period) / span
        g = 1 - f
        return tuple(
            (1 + 2 * f) * g * g * x + f * f * (1 + 2 * g) * y + span * f * g * (g * v - f * w)
            for x, y, v, w in zip(a[1:], b[1:], self.derivatives[i], self.derivatives[j])
        )


def streamer(anchor, time, length, *, segments=14, flow=(-32.0, 9.0), flutter=None, response=0.16):
    """Pose a light strip from the recent world-space path of its tie.

    Sample the locus of material advected from the moving pin in a constant
    current. An optional flutter(age, birth) applies extra displacement. Sample
    evenly in *arc length* with exact link projection, so gusts cannot stretch
    the silk. Can be sought backwards without a warm-up. Time is in seconds.
    """
    if (
        type(segments) is not int
        or not 1 <= segments <= 256
        or not (0 < length < 1e5 and 0 < response <= 1)
    ):
        raise ValueError("Check positive length, response and number of links")
    fx, fy = flow
    p = anchor(time)
    if not all(map(isfinite, (*p, fx, fy, time))):
        raise ValueError("Provide finite positions and flow")
    result = [tuple(p)]
    span = length / segments
    step = span / max(18.0, hypot(fx, fy)) * 0.22
    age = 0.0
    before = p
    limit = segments * 60
    while len(result) <= segments and limit > 0:
        limit -= 1
        age += step
        birth = time - age
        x, y = anchor(birth)
        x += fx * age
        y += fy * age * min(1.0, age / (2.0 * response))
        if flutter:
            u, v = flutter(age, birth)
            x += u
            y += v
        here = (x, y)
        while len(result) <= segments:
            u, v = result[-1]
            if hypot(x - u, y - v) < span:
                break
            # Intersect the sampled path with the next link's radius.
            dx, dy = x - before[0], y - before[1]
            a, b = before[0] - u, before[1] - v
            den = dx * dx + dy * dy
            if den < 1e-14:
                break
            projection = -(a * dx + b * dy) / den
            s = projection + sqrt(max(0, projection * projection + (span * span - a * a - b * b) / den))
            s = min(1.0, max(0.0, s))
            before = (before[0] + s * dx, before[1] + s * dy)
            result.append(before)
        before = here
    while len(result) <= segments:
        # Completely still air and a fixed tie fall straight under gravity.
        u, v = result[-1]
        result.append((u, v + span))
    return result


@dataclass(frozen=True)
class Surface:
    """Horizontal ledge in painting coordinates. The uppermost crossing wins."""

    left: float
    right: float
    y: float
    name: str
    rebound: float = 0.0
    friction: float = 0.4


@dataclass(frozen=True)
class Flight:
    """One ballistic segment ending on a surface. Times are relative to emission."""

    start: float
    end: float
    origin: Point
    velocity: Point
    gravity: float
    landing: Surface

    def position(self, elapsed: float) -> Point:
        t = min(self.end, max(self.start, elapsed)) - self.start
        x, y = self.origin
        u, v = self.velocity
        return x + u * t, y + (v + 0.5 * self.gravity * t) * t

    @property
    def contact(self) -> Point:
        return self.position(self.end)[0], self.landing.y


def scatter(origin, velocity, gravity, surfaces, *, bounces=3, rest=8.0):
    """Trace falling shards, thrown seeds and droplets against finite ledges.

    Test each downward crossing analytically, including those outside the first
    platform. Return the impacts for use as animation events. Include a lower
    catcher for anything that may leave the working area.
    """
    boards = tuple(surfaces)
    x, y = origin
    u, v = velocity
    if (
        not all(map(isfinite, (x, y, u, v, gravity, rest)))
        or gravity <= 0
        or rest < 0
        or type(bounces) is not int
        or not 0 <= bounces <= 32
    ):
        raise ValueError("Check throw, gravity and bounce limit")
    for board in boards:
        if (
            not isinstance(board, Surface)
            or not all(map(isfinite, (board.left, board.right, board.y)))
            or board.left > board.right
            or not 0 <= board.rebound <= 1
            or not 0 <= board.friction <= 1
        ):
            raise ValueError("Invalid landing surface")
    time = 0.0
    segments = []
    for _ in range(bounces + 1):
        next_time = float("inf")
        below = None
        for board in boards:
            d = v * v + 2 * gravity * (board.y - y)
            if d < 0:
                continue
            t = (sqrt(d) - v) / gravity
            if 0 <= t < next_time and board.left <= x + t * u <= board.right:
                next_time = t
                below = board
        if below is None:
            raise ValueError("No catching surface under this throw")
        flight = Flight(time, time + next_time, (x, y), (u, v), gravity, below)
        segments.append(flight)
        x, y = flight.contact
        time = flight.end
        v = -(v + gravity * next_time) * below.rebound
        if -v <= rest:
            break
        u *= 1 - below.friction
    return tuple(segments)
