"""Continuous foot trajectories for cyclic walks, bounds and gallops.

The painter chooses a stride length in world pixels, not a velocity in cels.
Every step transfers between two fixed world contacts. At both lift and
touchdown the foot's world velocity is zero. The clock accepts negative
times so the start of a loop can carry contacts from the preceding cycle.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import floor, isfinite, ulp


def _scalar(v):
    if type(v) not in (int, float) or not -1e12 <= v <= 1e12 or not isfinite(v):
        raise ValueError("Supply finite stride values within ±1e12")
    return float(v)


@dataclass(frozen=True)
class Foot:
    offset: float
    lift: float
    phase: float
    planted: bool
    elapsed: float
    step: int

    def project(self, origin, direction):
        """Project the stride axis on the page, with lift pointing up."""
        x, y = origin
        dx, dy = direction
        return _scalar(x) + _scalar(dx) * self.offset, _scalar(y) + _scalar(dy) * self.offset - self.lift


@dataclass(frozen=True)
class Stride:
    length: float
    duty: float
    height: float
    phase: float = 0.0
    peak: float = 0.0

    def __post_init__(self):
        for p in (self.length, self.duty, self.height, self.phase, self.peak):
            _scalar(p)
        if not (0 < self.duty < 1 and self.height >= 0 and 0 <= self.phase < 1 and abs(self.peak) < 1):
            raise ValueError(
                "Use phase 0..1, duty strictly between 0 and 1, nonnegative height and |peak| < 1"
            )

    def _time(self, t):
        t = _scalar(t)
        dt = t - self.phase
        k = floor(dt)
        f = dt - k
        eps = min(4 * ulp(max(1.0, abs(t))), 0.1 * min(self.duty, 1 - self.duty))
        if f <= eps:
            return k, 0.0
        if f >= 1 - eps:
            return k + 1, 0.0
        if abs(f - self.duty) <= eps:
            f = self.duty
        return k, f

    def at(self, time):
        """Sample local positions relative to a steadily moving body.

        Elapsed runs from zero to one in each of stance and swing. Positive
        peak advances the point of highest clearance without moving the toe
        horizontally. Reverse travel with a negative length.
        """
        k, f = self._time(time)
        r = self.duty * 0.5 - f
        if f < self.duty:
            return Foot(r * self.length, 0.0, f, True, f / self.duty, k)
        u = (f - self.duty) / (1 - self.duty)
        r += u * u * (3 - 2 * u)
        p = u * (1 + self.peak * (1 - u))
        return Foot(r * self.length, (4 * p * (1 - p)) ** 2 * self.height, f, False, u, k)

    def strikes(self, start, stop):
        """Return touchdown times in the half-open shutter [start, stop)."""
        start, stop = _scalar(start), _scalar(stop)
        if stop < start or stop - start > 4096:
            raise ValueError("Step forward by at most 4096 cycles")
        # Compare absolute times so a shutter one ulp beyond a contact
        # does not report it twice. Only pose sampling snaps to the beat.
        events = (self.phase + k for k in range(floor(start) - 1, floor(stop) + 1))
        return tuple(t for t in events if start <= t < stop)


def _xy(point):
    if not isinstance(point, (list, tuple)) or len(point) != 2:
        raise ValueError("Provide two coordinates")
    return _scalar(point[0]), _scalar(point[1])


def _snap(value, error=0.0):
    # Half-up commutes with whole-pixel translation. A fractional time
    # recovered from an adjacent cycle may be several ulps below a tie.
    low = floor(value)
    # A distant clock must not promote a representable subpixel
    # position to the next whole pixel. Budget less than a micro-pixel.
    tolerance = min(1e-7, error + 4 * ulp(max(1.0, abs(value))))
    return low + int(value - low >= 0.5 - tolerance)


@dataclass(frozen=True)
class Plant:
    """One cel and its registration in the world."""

    root: tuple[int, int]
    local: tuple[int, int]
    foot: Foot

    @property
    def world(self):
        return self.root[0] + self.local[0], self.root[1] + self.local[1]


@dataclass(frozen=True)
class GridStride:
    """Project a repeatable step onto a moving, integer-spaced cel.

    Advance is the *signed* screen displacement over a whole cycle. Height
    is in vertical screen pixels. Every limb shares the advance and clock.
    Draw at sample.local, then place the cel at sample.root. Sampling a
    whole period later repeats the exact marks on the translated cel.
    """

    advance: tuple[int, int]
    duty: float
    height: float
    phase: float = 0.0
    peak: float = 0.0

    def __post_init__(self):
        _xy(self.advance)
        if any(type(x) is not int or abs(x) > 1_000_000 for x in self.advance):
            raise ValueError("Use an integer advance of at most a million pixels on each axis")
        object.__setattr__(self, "advance", tuple(self.advance))
        self.rule()

    def rule(self):
        return Stride(1.0, self.duty, self.height, self.phase, self.peak)

    def root(self, t):
        t = _scalar(t)
        k = floor(t)

        def axis(v):
            if not v:
                return 0
            x = v * (t - k)
            base = floor(x)
            # Round the candidate crossing time exactly once. Subtracting
            # two large timestamps before this comparison loses decimal ties.
            crossing = (2 * (v * k + base) + 1) / (2 * v)
            if t == crossing and abs(x - base - 0.5) < 1e-7:
                return v * k + base + 1
            return v * k + base + int(x - base >= 0.5)

        return tuple(axis(v) for v in self.advance)

    def at(self, t, anchor, *, swing=(0.0, 0.0)):
        """An extra swing displacement is allowed only in free flight.

        Quantize the resting address once in the touchdown cycle, before
        applying integer world offsets. This never subtracts large floats
        and never lets a changing body position round the toe a second time.
        """
        foot = self.rule().at(t)
        dx, dy = _xy(swing)
        x, y = _xy(anchor)
        root = self.root(t)
        offset = self.phase + self.duty * 0.5
        ex = ey = 0.0
        if not foot.planted:
            u = foot.elapsed
            offset += u * u * (3 - 2 * u)
            x += dx
            y += dy - foot.lift
            # The derivative of smoothstep is bounded by 1.5. The
            # warped height profile has derivative below 8 times height.
            dt = 4 * ulp(max(1.0, abs(t))) / (1 - self.duty)
            ex = dt * 1.5 * abs(self.advance[0])
            ey = dt * (1.5 * abs(self.advance[1]) + 8 * self.height)
        ux, uy = self.advance
        local = (
            _snap(x + ux * offset, ex) + ux * foot.step - root[0],
            _snap(y + uy * offset, ey) + uy * foot.step - root[1],
        )
        return Plant(root, local, foot)
