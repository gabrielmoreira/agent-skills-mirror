"""Find the shape of an inextensible brush stroke under persistent loads.

Angles are unwrapped, clockwise from the upward page direction. Neighbouring
links preserve their painted turn with a torsion spring. The first spring is
anchored to the page. A tip weight, a gust and a string pulling a branch can
all be applied at once, at different stations along the same stroke.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Shape:
    path: object
    angles: object
    torque: object
    potential: object
    residual: object


def _step(diagonal, off, gradient):
    """LDL transpose solve, returning a success flag for each stroke."""
    import numpy as np

    d = diagonal.copy()
    b = -gradient.copy()
    valid = np.ones(len(d), dtype=bool)
    threshold = 1.0e-14 * np.max(abs(diagonal), axis=1)
    for i in range(d.shape[1]):
        if i:
            m = off[:, i - 1] / d[:, i - 1]
            d[:, i] -= m * off[:, i - 1]
            b[:, i] -= m * b[:, i - 1]
        valid &= d[:, i] > threshold
        # Failed rows will be retried with nonnegative load curvature.
        d[~valid, i] = 1.0
        b[~valid, i] = 0.0
    b[:, -1] /= d[:, -1]
    for i in range(d.shape[1] - 2, -1, -1):
        b[:, i] = (b[:, i] - off[:, i] * b[:, i + 1]) / d[:, i]
    return b, valid


def _turn(a):
    d = a.copy()
    d[:, 1:] -= a[:, :-1]
    return d


def bend(lengths, angles, stiffness, loads, *, start=None, tolerance=1.0e-10, iterations=64) -> Shape:
    """Find a nearby stationary shape with a line-searched Newton method.

    lengths, angles and positive stiffness broadcast to (..., link). Each
    force in loads (..., link, 2) acts on the distal end of its link, in
    x-right, y-down page coordinates. For a terminal weight only, enter
    zero forces on all earlier links. Angles are in radians. Optionally
    start from a previous set of angles to follow a particular equilibrium.
    A perfectly centred compression can balance on an unstable straight
    stroke. Give it a slight initial lean to select a side.

    Return the path including the fixed origin, the solved angles and
    spring torques, the bending energy minus the work of the loads, and
    the maximum torque imbalance per stroke. Stop at tolerance relative
    to the largest stiffness or link load moment. Raise RuntimeError if
    equilibrium was not reached. Requires NumPy.
    """
    import numpy as np

    if type(iterations) is not int or iterations < 1:
        raise ValueError("Choose a positive integer iteration limit")
    if not isfinite(tolerance) or tolerance <= 0.0:
        raise ValueError("Tolerance must be finite and positive")
    f = np.asarray(loads, dtype=float)
    if f.shape[-1:] != (2,):
        raise ValueError("Give each load two components")
    args = (lengths, angles, stiffness, f[..., 0], f[..., 1], angles if start is None else start)
    data = np.broadcast_arrays(*(np.asarray(x, dtype=float) for x in args))
    shape = data[0].shape
    if not shape or not data[0].size or not all(np.isfinite(x).all() for x in data):
        raise ValueError("Use finite samples on at least one link")
    n = shape[-1]
    length, rest, spring, fx, fy, a = (x.reshape(-1, n) for x in data)
    if np.any(length <= 0.0) or np.any(spring <= 0.0):
        raise ValueError("Lengths and stiffnesses must be positive")

    # Rotating a link carries every subsequent point by the same amount.
    def carried(q):
        return length * np.cumsum(q[:, ::-1], axis=1)[:, ::-1]

    x, y = carried(fx), carried(fy)
    scale = np.maximum(spring.max(axis=1), np.hypot(x, y).max(axis=1))
    if not np.isfinite(scale).all():
        raise ValueError("Load moments must be finite")
    base = spring.copy()
    base[:, :-1] += spring[:, 1:]
    off = -spring[:, 1:]
    a = a.copy()
    for iteration in range(iterations + 1):
        u, v = np.sin(a), np.cos(a)
        delta = _turn(a - rest)
        torque = spring * delta
        gradient = torque - x * v - y * u
        gradient[:, :-1] -= torque[:, 1:]
        error = abs(gradient).max(axis=1)
        active = np.flatnonzero(error > tolerance * scale)
        if not len(active):
            break
        if iteration == iterations:
            raise RuntimeError(f"No equilibrium for {len(active)} stroke(s)")
        ii = active
        curvature = x[ii] * u[ii] - y[ii] * v[ii]
        step, valid = _step(base[ii] + curvature, off[ii], gradient[ii])
        if not valid.all():
            jj = ii[~valid]
            stable, ok = _step(base[jj] + np.maximum(0.0, curvature[~valid]), off[jj], gradient[jj])
            if not ok.all():
                raise RuntimeError("Ill-conditioned spring stiffness")
            step[~valid] = stable
        step *= (0.72 / np.maximum(0.72, abs(step).max(axis=1)))[:, None]

        # Work difference via half angles retains precision near equilibrium.
        for _ in range(32):
            mid = a[ii] + 0.5 * step
            strain = _turn(step)
            elastic = (torque[ii] + 0.5 * spring[ii] * strain) * strain
            external = 2.0 * np.sin(0.5 * step) * (x[ii] * np.cos(mid) + y[ii] * np.sin(mid))
            change = (elastic - external).sum(axis=1)
            enough = change <= 0.0001 * (gradient[ii] * step).sum(axis=1)
            a[ii[enough]] += step[enough]
            if enough.all():
                break
            ii = ii[~enough]
            step = 0.5 * step[~enough]
        else:
            raise RuntimeError("Unable to reduce energy")

    travel = length[..., None] * np.stack((u, -v), axis=-1)
    path = np.zeros((len(a), n + 1, 2))
    path[:, 1:] = np.cumsum(travel, axis=1)
    potential = (0.5 * delta * torque - x * u + y * v).sum(axis=1)
    batch = shape[:-1]
    return Shape(
        path.reshape(*batch, n + 1, 2),
        a.reshape(shape),
        torque.reshape(shape),
        potential.reshape(batch),
        error.reshape(batch),
    )


def response(load, *, period, frequency, damping):
    """Return displacement and velocity of the first bending mode over a loop.

    Each time sample is the static target, e.g. a signed horizontal force
    used to pick a pose from a row of bent stems. Supply frequency in Hz,
    a damping ratio (one is critical), and the loop period in seconds.
    Time is the final axis. Other axes label independent clumps or props.
    Solves the periodically driven linear oscillator on the trigonometric
    interpolant of the samples, so a response can ring through frame zero.
    """
    import numpy as np

    y = np.asarray(load, dtype=float)
    if y.ndim < 1 or y.shape[-1] < 2 or y.size == 0 or not np.isfinite(y).all():
        raise ValueError("Use finite signals with at least two samples")
    f = np.broadcast_to(np.asarray(frequency, dtype=float), y.shape[:-1])
    z = np.broadcast_to(np.asarray(damping, dtype=float), y.shape[:-1])
    if (
        not isfinite(period)
        or period <= 0.0
        or any(not np.isfinite(a).all() or a.min() <= 0.0 for a in (f, z))
    ):
        raise ValueError("Positive finite period, frequency and damping are required")
    n = y.shape[-1]
    with np.errstate(over="ignore", invalid="ignore", divide="ignore"):
        hz = np.arange(n // 2 + 1) / period
        ratio = hz / f[..., None]
        divisor = (1.0 - ratio**2) + 2.0j * z[..., None] * ratio
        spectrum = np.fft.rfft(y) / divisor
        position = np.fft.irfft(spectrum, n=n)
        velocity = np.fft.irfft((2.0j * np.pi * hz) * spectrum, n=n)
    if not np.isfinite(position).all() or not np.isfinite(velocity).all():
        raise ValueError("Check the range of the load and mode parameters")
    return position, velocity
