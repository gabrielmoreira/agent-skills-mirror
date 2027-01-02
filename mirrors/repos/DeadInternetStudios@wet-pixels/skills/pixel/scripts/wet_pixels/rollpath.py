"""Choose elbow roll across a loop while keeping all end marks planted.

For the projected two-link pose the elbow can only move along a line
segment. Solve over that product of segments, with a least-squares pole
target and penalties on speed and acceleration. An implicit periodic
smoothing step in Fourier space alternates with Euclidean projection onto
the feasible poses. The last step always lands on the segment.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, floor
from numbers import Real
from typing import Iterable

from .limb import Bend, Point


@dataclass(frozen=True)
class Rolls:
    """One bounded roll cosine per sample, beginning at time zero."""

    cosines: tuple[float, ...]
    rate: float
    residual: float
    iterations: int

    def at(self, time: float) -> float:
        """Evaluate between samples, including the seam."""
        if not isfinite(time):
            raise ValueError("Check pose time")
        n = len(self.cosines)
        u = (time % (n / self.rate)) * self.rate
        i = floor(u)
        t = u - i
        a = self.cosines[i % n]
        b = self.cosines[(i + 1) % n]
        return min(1.0, max(-1.0, (1.0 - t) * a + t * b))


def _number(x):
    return isinstance(x, Real) and not isinstance(x, bool) and isfinite(x)


def ease(
    bends: Iterable[Bend],
    poles: Iterable[Point],
    *,
    rate: float,
    speed: float = 0.024,
    acceleration: float = 0.026,
    limit: float = 1.0,
    passes: int = 460,
    tolerance: float = 0.0001,
) -> Rolls:
    """Fit periodic evenly sampled poses. Requires NumPy.

    Give bends obtained with limb.joint, and desired elbow locations, in
    the same drawing space. Both smoothing widths are in seconds. Larger
    values suppress faster excursions. Bound the absolute cosine by limit.
    The returned residual is the greatest disagreement of either split
    variable in pixels. Reapply the roll to each exact exposure using
    original_bend.rolled(result.at(time)).
    """
    import numpy as np

    if not all(_number(v) for v in (rate, speed, acceleration, limit, tolerance)):
        raise ValueError("Use finite sampling and smoothing parameters")
    if min(rate, tolerance) <= 0 or min(speed, acceleration) < 0 or not 0.0 <= limit <= 1.0:
        raise ValueError("Check sampling rate, widths, tolerance and roll limit")
    if type(passes) is not int or passes < 1:
        raise ValueError("Use a positive pass count")
    items = list(bends)
    n = len(items)
    if n < 3 or any(not isinstance(q, Bend) for q in items):
        raise ValueError("Use three or more joint solutions")
    points = np.asarray([(q.root, q.joint, q.tip) for q in items], dtype=float)
    aim = np.asarray(list(poles), dtype=float)
    if (
        aim.shape != (n, 2)
        or points.shape != (n, 3, 2)
        or not np.isfinite(aim).all()
        or not np.isfinite(points).all()
    ):
        raise ValueError("Supply finite point pairs and one pole per pose")
    widths = rate * speed, rate * acceleration
    if not all(isfinite(x) and x < 1e50 for x in widths) or not isfinite(n / rate):
        raise ValueError("Sampling outside numeric range")
    if max(np.max(abs(points)), np.max(abs(aim))) > 1.0e90:
        raise ValueError("Drawing exceeds coordinate range")
    # Translate away any common offset before the FFT.
    origin = points[0, 0].copy()
    aim -= origin
    center = np.asarray([q.rolled(0.0).joint for q in items]) - origin
    half = points[:, 1] - origin - center
    length = np.hypot(*half.T)
    unit = np.divide(half, length[:, None], out=np.zeros_like(half), where=length[:, None] > 0.0)

    def project(x):
        d = ((x - center) * unit).sum(axis=1)
        cosine = np.divide(d, length, out=np.zeros_like(d), where=length > 0.0)
        np.clip(cosine, -limit, limit, out=cosine)
        return center + cosine[:, None] * half, cosine

    z, cosine = project(aim)
    if limit == 0 or widths == (0.0, 0.0):
        return Rolls(tuple(map(float, cosine)), rate, 0.0, 0)
    # Discrete first and second differences have symbols i*omega and
    # -omega^2 up to a phase. Translate the time widths to sample units.
    omega = 2.0 * np.sin(np.pi * np.fft.rfftfreq(n))
    weight = 1.0 + (widths[0] * omega) ** 2 + (widths[1] * omega) ** 4
    rho = float(np.sqrt(weight.max()))
    inverse = 1.0 / (rho + weight[:, None])
    v = np.zeros_like(z)
    residual = 0.0
    for i in range(1, passes + 1):
        rhs = aim + rho * (z - v)
        x = np.fft.irfft(np.fft.rfft(rhs, axis=0) * inverse, n=n, axis=0)
        old = z
        z, cosine = project(x + v)
        v += x - z
        residual = max(float(np.max(abs(x - z))), float(np.max(abs(z - old))))
        if residual <= tolerance:
            break
    return Rolls(tuple(map(float, cosine)), rate, residual, i)
