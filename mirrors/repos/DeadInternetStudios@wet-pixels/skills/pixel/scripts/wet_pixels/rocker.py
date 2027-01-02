"""Bounded torsional spring with impacts and dry friction.

A sample is a *constant torque over a span*, with an optional angular
impulse at its start. Between dry stops the damped solution is analytic.
Find the next possible reversal before searching for a wall collision,
so even a tap shorter than a drawing exposure can tip a loose object.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import atan2, atanh, cos, exp, expm1, floor, hypot, inf, isfinite, pi, sin, sqrt, ulp
from numbers import Real


def _finite(x):
    return isinstance(x, Real) and not isinstance(x, bool) and isfinite(x)


@dataclass(frozen=True)
class Rock:
    period: float
    turns: tuple[float, ...]
    speed: tuple[float, ...]
    reactions: tuple[float, ...]
    error: float
    loops: int = 1

    def angle(self, time):
        if not _finite(time):
            raise ValueError("Provide a finite time")
        u = (time % self.period) / self.period * len(self.turns)
        j = floor(u)
        a = self.turns[j % len(self.turns)]
        b = self.turns[(j + 1) % len(self.turns)]
        return a + (b - a) * (u - j)


class _Flow:
    def __init__(self, decay, spring):
        self.decay = decay
        self.spring = spring
        self.disc = spring - decay * decay
        self.rate = sqrt(abs(self.disc))
        self.low = -spring / (decay + self.rate)
        self.high = -(decay + self.rate)

    def peak(self, u, v):
        # v(t)=exp(-a*t)*(v*C(t)-(a*v+w^2*u)*S(t))
        a = self.decay * v + self.spring * u
        b = self.rate
        if self.disc > 0.0:
            x = atan2(v * b, a)
            if x <= 0.0:
                x += pi
            return x / b
        if a == 0.0:
            return inf
        if self.disc < 0.0:
            q = v * b / a
            return atanh(q) / b if 0.0 < q < 1.0 else inf
        return v / a if v / a > 0.0 else inf

    def at(self, u, v, t):
        b = self.rate
        if self.disc > 0.0:
            f = exp(-self.decay * t)
            c = f * cos(b * t)
            s = f * sin(b * t) / b
        elif self.disc < 0.0:
            f = exp(self.low * t)
            c = 0.5 * (f + exp(self.high * t))
            s = -0.5 * f * expm1(-2.0 * b * t) / b
        else:
            c = exp(-self.decay * t)
            s = c * t
        return c * u + s * (v + self.decay * u), c * v - s * (self.decay * v + self.spring * u)


def _span(flow, start, velocity, aim, grab, lo, hi, duration, bounce):
    x, v = start, velocity
    reaction = 0.0
    left = duration
    for _ in range(256):
        if (x == hi and v > 0.0) or (x == lo and v < 0.0):
            reaction -= (1.0 + bounce) * v
            v = -bounce * v
            # A sequence of rebounds under continuous outward torque can
            # have infinitely many impacts in finite time. Once even an
            # undamped rebound cannot travel a representable distance,
            # capture the contact instead of cycling on round-off.
            outward = aim - hi if x == hi else lo - aim
            if outward > 0.0:
                clearance = 32.0 * ulp(max(abs(x), abs(aim)))
                if abs(v) <= sqrt(2.0 * clearance * flow.spring * (outward + grab)):
                    reaction -= v
                    return x, 0.0, reaction
        if left <= 0.0:
            return x, v, reaction
        if v == 0.0:
            if abs(aim - x) <= grab or (x == hi and aim > hi) or (x == lo and aim < lo):
                return x, 0.0, reaction
            forward = aim > x
        else:
            forward = v > 0.0
        center = aim - grab if forward else aim + grab
        u = x - center
        peak = flow.peak(u, v)
        t = min(left, peak)
        y, w = flow.at(u, v, t)
        at = hi if forward else lo
        crossed = center + y >= hi if forward else center + y <= lo
        if crossed:
            lower, upper = 0.0, t
            for _ in range(49):
                mid = 0.5 * (lower + upper)
                guess, _ = flow.at(u, v, mid)
                if center + guess < hi if forward else center + guess > lo:
                    lower = mid
                else:
                    upper = mid
            t = upper
            _, v = flow.at(u, v, t)
            x = at
        else:
            x = min(hi, max(lo, center + y))
            v = w if left < peak else 0.0
        left -= t
    raise ValueError("Too many contacts within one sample, use smaller spans")


def rock(
    torque,
    period,
    *,
    inertia=1.0,
    stiffness=100.0,
    damping=4.0,
    neutral=0.0,
    limits=(-1.0, 1.0),
    friction=0.0,
    restitution=0.0,
    kicks=None,
    max_cycles=40,
    max_multiple=1,
    tolerance=1.0e-7,
):
    """Solve a repeating history of torques with a pair of angle stops.

    Torque, inertia, stiffness, viscous damping and Coulomb friction must
    use consistent units. Limits and neutral are radians. Each entry of
    kicks is a signed angular impulse. A positive angle turns clockwise
    in drawing coordinates. Speeds are recorded before kicks and reactions
    are signed impulses delivered by the stops during that span.

    Set max_multiple above one to keep a subharmonic response. For
    instance a loose lid can hit its stop on alternate beats. In that case
    the returned period and all three tables span two full drive cycles.
    """
    if (
        not all(
            map(_finite, (period, inertia, stiffness, damping, neutral, friction, restitution, tolerance))
        )
        or min(inertia, stiffness, damping, period, tolerance) <= 0.0
        or friction < 0.0
        or not 0.0 <= restitution < 1.0
    ):
        raise ValueError("Check time, inertia, spring and friction settings")
    if type(max_cycles) is not int or not 1 <= max_cycles <= 1000:
        raise ValueError("Cycle limit must lie in 1..1000")
    if type(max_multiple) is not int or not 1 <= max_multiple <= min(8, max_cycles):
        raise ValueError("Allow 1..8 beats, within the cycle limit")
    try:
        lo, hi = limits
        drive = tuple(torque)
        impulses = (0.0,) * len(drive) if kicks is None else tuple(kicks)
    except (TypeError, ValueError) as e:
        raise ValueError("Check the two stops, loads and kick samples") from e
    if not _finite(lo) or not _finite(hi) or not lo < neutral < hi:
        raise ValueError("Neutral must lie strictly inside two finite stops")
    if (
        not 2 <= len(drive) <= 1000000
        or len(drive) != len(impulses)
        or not all(map(_finite, drive))
        or not all(map(_finite, impulses))
    ):
        raise ValueError("Provide at least two finite torque samples and matching impulses")
    dt = period / len(drive)
    damping_ratio = 0.5 * damping / inertia
    spring = stiffness / inertia
    grab = friction / stiffness
    if (
        not all(map(isfinite, (dt, damping_ratio * damping_ratio, spring, grab)))
        or min(dt, spring, damping_ratio) <= 0.0
    ):
        raise ValueError("Unsupported mechanical range")
    flow = _Flow(damping_ratio, spring)
    load = [(neutral + float(u) / stiffness, float(w) / inertia) for u, w in zip(drive, impulses)]
    if not all(isfinite(a) and isfinite(b) for a, b in load):
        raise ValueError("Excessive load")
    x, v = neutral, 0.0
    recent = []
    for cycle in range(max_cycles):
        initial = x, v
        turns = []
        speed = []
        reactions = []
        for aim, dv in load:
            turns.append(x)
            speed.append(v)
            x, v, r = _span(flow, x, v + dv, aim, grab, lo, hi, dt, restitution)
            reactions.append(r * inertia)
            if not all(map(isfinite, (x, v, reactions[-1]))) or not lo <= x <= hi:
                raise ValueError("Unstable motion")
        recent.append((initial, turns, speed, reactions))
        if len(recent) > max_multiple:
            recent.pop(0)
        for m in range(1, len(recent) + 1):
            start = recent[-m][0]
            error = hypot(x - start[0], (v - start[1]) / sqrt(spring))
            if error <= tolerance:
                # Remain on the same downbeat if the solver converges
                # one round earlier at a finer sampling rate.
                order = recent[-m:]
                k = (-cycle - 1) % m
                beats = order[k:] + order[:k]

                def join(j):
                    return tuple(p for part in beats for p in part[j])

                return Rock(float(period) * m, join(1), join(2), join(3), error, m)
    raise ValueError("Rocking motion failed to close, check damping and loop length")
