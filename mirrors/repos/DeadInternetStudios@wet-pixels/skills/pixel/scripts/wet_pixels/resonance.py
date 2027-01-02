"""Pack several hanging chains into a pair of paintable motion axes.

Solve the small-angle steady-state response to a mean flow and two wind
harmonics. The reduction measures errors in pixel displacement, instead of
angles at a fast-moving tip. No image content enters the solve. Rasterize
poses with the corresponding fixed lengths and the full sine and cosine.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import hypot, isfinite


@dataclass(frozen=True)
class Response:
    """Absolute angles per segment against [1, sin a, cos a, sin b, cos b]."""

    lengths: object
    basis: object

    def trace(self, angles, origin=(0.0, 0.0)):
        """Return the anchor and all following eyes, with positive y down."""
        import numpy as np

        q = np.asarray(angles, dtype=float)
        start = np.asarray(origin, dtype=float)
        if (
            q.shape != self.lengths.shape
            or not np.isfinite(q).all()
            or start.shape != (2,)
            or not np.isfinite(start).all()
        ):
            raise ValueError("Provide one finite angle per span and an XY anchor")
        v = np.column_stack((np.sin(q), np.cos(q))) * self.lengths[:, None]
        return start + np.vstack((np.zeros(2), np.cumsum(v, axis=0)))


def suspended(
    lengths,
    masses,
    air,
    *,
    gravity=480.0,
    damping=0.22,
    stiffness=0.0,
    frequencies=(1.59, 1.59 * 2.22),
    wind=(0.32, 0.68, 0.37),
):
    """Linearized inextensible serial pendulum with a weight at each lower eye.

    Use pixels, seconds and any consistent mass unit. Set air to the horizontal
    acceleration at each mass per unit wind, stiffness to the restoring torque
    per radian of *relative* bend, including the first joint at the support.
    Damping is a fraction of critical damping in each normal mode. Each of the
    three may also be scalar. Frequencies are angular frequencies.
    """
    import numpy as np

    def vector(v, shape, scalar=False):
        a = np.asarray(v, dtype=float)
        if scalar and a.ndim == 0:
            a = np.full(shape, a)
        if a.shape != shape or not np.isfinite(a).all():
            raise ValueError(f"Expected {shape[0]} finite entries")
        return a

    span = np.array(lengths, dtype=float)
    if span.ndim != 1 or not 1 <= span.size <= 256 or not np.isfinite(span).all() or np.any(span <= 0):
        raise ValueError("Provide 1 to 256 finite positive lengths")
    n = span.size
    mass = vector(masses, span.shape)
    load = vector(air, span.shape, True)
    loss = vector(damping, span.shape, True)
    spring = vector(stiffness, span.shape, True)
    freq = vector(frequencies, (2,))
    amplitude = vector(wind, (3,))
    if (
        not isfinite(gravity)
        or gravity <= 0
        or np.any(mass <= 0)
        or np.any(loss <= 0)
        or np.any(freq <= 0)
        or np.any(spring < 0)
    ):
        raise ValueError("Gravity, mass, damping and frequencies must be positive, stiffness nonnegative")

    # J maps absolute rotations into horizontal displacements. Linearize the
    # gravity potential with the entire suspended mass below each joint.
    jac = np.tril(np.ones((n, n))) * span
    inertia = jac.T @ (mass[:, None] * jac)
    weight = np.cumsum(mass[::-1])[::-1] * span * gravity
    diff = np.eye(n) - np.eye(n, k=-1)
    restoring = np.diag(weight) + diff.T @ (spring[:, None] * diff)
    torque = jac.T @ (mass * load)

    # Work in mass-orthonormal modes. The imaginary quadrature carries the
    # phase lag, so seeking to any time gives the same aged pose.
    lower = np.linalg.cholesky(inertia)
    m = np.linalg.solve(lower, restoring)
    hermitian = np.linalg.solve(lower, m.T)
    lam, vectors = np.linalg.eigh((hermitian + hermitian.T) * 0.5)
    if np.min(lam) <= 0:
        raise ValueError("Ill-conditioned hanging chain")
    modes = np.linalg.solve(lower.T, vectors)
    drive = modes.T @ torque
    out = [(modes @ (drive / lam)) * amplitude[0]]
    for omega, peak in zip(freq, amplitude[1:]):
        z = peak * (modes @ (drive / (lam - omega**2 + 2j * loss * np.sqrt(lam) * omega)))
        out.extend((z.real, z.imag))
    return Response(span, np.column_stack(out))


@dataclass(frozen=True)
class Table:
    columns: int
    rows: int
    weights: object
    spans: tuple

    def coordinates(self):
        """Row-major physical settings from -1 to +1, zero for singletons."""
        for j in range(self.rows):
            v = 0.0 if self.rows == 1 else 2.0 * j / (self.rows - 1) - 1.0
            for i in range(self.columns):
                u = 0.0 if self.columns == 1 else 2.0 * i / (self.columns - 1) - 1.0
                yield u, v

    def angles(self, u, v):
        """Absolute rotations of every chain, as a tuple in input order."""
        if not isfinite(u) or not isfinite(v):
            raise ValueError("Expected two finite coordinates")
        return tuple(d[:, 0] * u + d[:, 1] * v for d in self.spans)

    def record(self):
        """Godot wind actor resonance field."""
        return [self.columns, self.rows, *self.weights.tolist()]


def reduce(*chains, columns=33, rows=7, limit=1.0):
    """Choose one or two pose directions for coupled decorations.

    The response of each eye counts equally. Centered odd dimensions retain
    a true still pose. A singleton axis discards the second direction.
    The limit is the largest absolute gust multiplier. The resulting box bounds
    all phases, including unrelated harmonics.
    """
    import numpy as np

    if not chains or not all(isinstance(item, Response) for item in chains):
        raise ValueError("At least one hanging response required")
    pixel = np.vstack([np.cumsum(c.lengths[:, None] * c.basis, axis=0) for c in chains])
    weights, axes = dimensions(pixel, columns, rows, limit)
    return Table(columns, rows, weights, tuple(c.basis @ axes.T for c in chains))


def dimensions(response, columns, rows, limit):
    """Two signed axes bounded for any phase of the five wind coordinates.

    Supply a matrix with one row per measured displacement and columns
    [mean, sin a, cos a, sin b, cos b]. Return the two projection rows for
    the runtime and their corresponding reconstruction rows for painting.
    """
    import numpy as np

    pixel = np.asarray(response, dtype=float)
    if pixel.ndim != 2 or pixel.shape[1] != 5 or len(pixel) == 0 or not np.isfinite(pixel).all():
        raise ValueError("Supply finite responses to the mean and two harmonics")
    if any(type(n) is not int or n < 1 or n % 2 == 0 for n in (columns, rows)):
        raise ValueError("Use odd positive exposure counts")

    if not isfinite(limit) or limit <= 0:
        raise ValueError("A positive finite wind limit is required")
    _, values, basis = np.linalg.svd(pixel, full_matrices=False)
    weights = np.zeros((2, 5))
    axes = np.zeros_like(weights)
    for i, slot in enumerate(j for j, dim in enumerate((columns, rows)) if dim > 1):
        if i >= len(values) or values[i] <= values[0] * 1.0e-11:
            continue
        v = basis[i]
        # Fix the arbitrary singular-vector sign by the largest coefficient.
        if v[np.argmax(abs(v))] < 0:
            v = -v
        bound = limit * (abs(v[0]) + hypot(*v[1:3]) + hypot(*v[3:5]))
        weights[slot] = v / bound
        axes[slot] = v * bound
    return weights, axes
