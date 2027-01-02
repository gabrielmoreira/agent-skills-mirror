"""Periodic response of a hinged load to a moving pivot, in drawing units.

Drive the support by the artist's wrist path. Integrate angular momentum
instead of pivot acceleration. This avoids differencing the wrist twice
and stays stable when a planted actor pauses, changes direction, etc.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import atan2, cos, exp, floor, hypot, isfinite, pi, sin


@dataclass(frozen=True)
class Swing:
    period: float
    length: float
    turns: tuple[float, ...]
    error: float

    def angle(self, time):
        """Angle from down towards screen right, in radians."""
        if not isfinite(time):
            raise ValueError("Check sample time")
        n = len(self.turns)
        x = (time % self.period) / self.period * n
        i = floor(x)
        u = x - i
        return self.turns[i % n] * (1.0 - u) + self.turns[(i + 1) % n] * u

    def bob(self, pin, time):
        a = self.angle(time)
        return pin[0] + self.length * sin(a), pin[1] + self.length * cos(a)


def hang(
    pin,
    period,
    length,
    *,
    gravity=330.0,
    damping=2.8,
    wind=None,
    rate=180.0,
    blur=0.025,
    tolerance=1e-6,
    max_cycles=32,
):
    """Solve a driven rod with rotary friction, gravity and optional wind.

    'pin(t)' returns x,y in a common world space. 'wind(t)' is acceleration
    to the right. All times are seconds. Positive y is down. Both callbacks
    must repeat on 'period'. Blur smooths the *driver* only, over a short
    Gaussian window. At exposure the actual hinge goes on the painted hand.
    Unstable motion, continuous rotations and unresolved seams are refused.
    """
    if (
        not all(map(isfinite, (period, length, gravity, damping, rate, blur, tolerance)))
        or min(period, length, gravity, damping, rate, tolerance) <= 0
        or blur < 0
    ):
        raise ValueError("Check duration, length, gravity, damping, sampling and tolerance")
    count = round(rate * period)
    if not 8 <= count <= 200000 or type(max_cycles) is not int or not 1 <= max_cycles <= 1000:
        raise ValueError("Check sample count and cycle limit")
    dt = period / count
    if dt * max(damping, (gravity / length) ** 0.5) > 0.38 or blur / dt > min(128, count / 2):
        raise ValueError("Adjust sample rate or smoothing width")
    path = [tuple(pin(i * dt)) for i in range(count)]
    forces = [wind(i * dt) if wind else 0.0 for i in range(count)]
    if not all(len(q) == 2 and all(map(isfinite, q)) for q in path) or not all(map(isfinite, forces)):
        raise ValueError("Provide finite pivot positions and wind accelerations")
    if blur > 0:
        radius = max(1, round(blur / dt * 3))
        kernel = [(j, exp(-0.5 * (dt * j / blur) ** 2)) for j in range(-radius, radius + 1)]
        total = sum(v for _, v in kernel)

        def smooth(i):
            x = y = 0.0
            for k, w in kernel:
                u, v = path[(i + k) % count]
                x += u * w
                y += v * w
            return x / total, y / total

        path = [smooth(i) for i in range(count)]
    drive = []
    for i, (x, y) in enumerate(path):
        j = (i + 1) % count
        u, v = path[j]
        drive.append(
            ((u - x) / (dt * length), (v - y) / (dt * length), 0.5 * (forces[i] + forces[j]) / length)
        )
    down = gravity / length

    # 'm' is the tangential component of total bob velocity / length.
    # Absolute tangential velocity is continuous at a hinge-velocity jump.
    # The tangent rotates with the relative velocity, hence the radial term.
    def rhs(a, m):
        c, s = cos(a), sin(a)
        w = m - u * c + v * s
        return w, force * c - down * s - w * (damping + u * s + v * c)

    h = dt * 0.5
    a, m = atan2(forces[0], gravity), 0.0
    for _ in range(max_cycles):
        a0, m0 = a, m
        turns = []
        for u, v, force in drive:
            turns.append(a)
            k1, p1 = rhs(a, m)
            k2, p2 = rhs(a + h * k1, m + h * p1)
            k3, p3 = rhs(a + h * k2, m + h * p2)
            k4, p4 = rhs(a + dt * k3, m + dt * p3)
            a += dt * (k1 + 2.0 * (k2 + k3) + k4) / 6.0
            m += dt * (p1 + 2.0 * (p2 + p3) + p4) / 6.0
            if not isfinite(m) or not isfinite(a) or abs(a) > 8 * pi:
                raise ValueError("Unstable hinge")
        error = hypot(a - a0, (m - m0) / down**0.5)
        if error <= tolerance:
            return Swing(period, length, tuple(turns), error)
    raise ValueError("Hinge did not reach a periodic solution")
