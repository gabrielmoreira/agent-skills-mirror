"""Unilateral length constraints for the threads of a net.

Keep material points in two or three dimensions. The artist supplies the
prediction at each exposure or physical substep. Pins stay exactly where they
were placed. A short thread can fold, a long one transmits a pull. Distinct
edges can carry the same pair of knots, for example a drawstring and twine.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from numbers import Real


@dataclass(frozen=True)
class Fit:
    points: object
    load: object
    overrun: object
    residual: float
    iterations: int


def _positive(v):
    return isinstance(v, Real) and not isinstance(v, bool) and isfinite(v) and v > 0.0


class Cordage:
    """Precompute the coupled response of weighted, freely hinged knots.

    Pass positive masses, zero-based endpoint pairs and the indices to fix.
    The penalty sets the splitting rate, not the physical string stiffness.
    Use small networks for drawing. Storage is quadratic in the knot count.
    """

    def __init__(self, masses, links, *, pins=(), penalty=3.0):
        import numpy as np

        mass = np.asarray(masses)
        edge = np.asarray(links)
        lock = np.asarray(pins)
        if (
            mass.ndim != 1
            or not 1 <= len(mass) <= 2048
            or mass.dtype.kind not in "iuf"
            or not np.isfinite(mass).all()
            or np.any(mass <= 0)
        ):
            raise ValueError("Provide 1 to 2048 positive finite masses")
        n = len(mass)
        if (
            edge.ndim != 2
            or edge.shape[1] != 2
            or not 1 <= len(edge) <= 16384
            or edge.dtype.kind not in "iu"
            or np.any(edge[:, 0] == edge[:, 1])
            or np.any(edge < 0)
            or np.any(edge >= n)
        ):
            raise ValueError("Each thread joins two different knots")
        if (
            lock.ndim != 1
            or (lock.size and lock.dtype.kind not in "iu")
            or np.any(lock < 0)
            or np.any(lock >= n)
            or len(lock) != len(np.unique(lock))
        ):
            raise ValueError("Pin each fixed knot once")
        if not _positive(penalty):
            raise ValueError("Use a finite positive penalty")
        mass = mass.astype(float)
        self._penalty = penalty
        self._a, self._b = edge.astype(np.intp).T
        self._count = n

        # The global step minimizes a mass-weighted displacement and a
        # quadratic penalty on the edge vectors. The pinned displacements
        # are zero. Factor the same graph just once, independently of span.
        free = np.ones(n, dtype=bool)
        free[lock.astype(np.intp)] = False
        with np.errstate(over="ignore", under="ignore"):
            ratio = mass / penalty
        if not np.all(np.isfinite(ratio)) or np.any(ratio < 1e-10):
            raise ValueError("Choose masses and penalty on comparable scales")
        kin = np.diag(ratio)
        a, b = self._a, self._b
        np.add.at(kin, (a, a), 1.0)
        np.add.at(kin, (b, b), 1.0)
        np.add.at(kin, (a, b), -1.0)
        np.add.at(kin, (b, a), -1.0)
        inv = np.zeros((n, n))
        if free.any():
            sub = np.ix_(free, free)
            try:
                inv[sub] = np.linalg.inv(kin[sub])
            except np.linalg.LinAlgError as error:
                raise ValueError("Rescale the mass and penalty before fitting") from error
        self._mobility = inv

    def fit(self, predicted, span, *, passes=32, tolerance=1e-5):
        """Find the nearest layout with lengths no greater than *span*.

        Span can be a scalar or one number per edge. Solve with alternating
        direction multipliers. Load is the norm of the constraint multiplier
        for each edge in units of mass times displacement. Divide by the
        squared time step for a force estimate. Inspect overrun and residual
        when the iteration budget runs out, especially with moving pins.
        """
        import numpy as np

        start = np.asarray(predicted)
        lengths = np.asarray(span)
        if (
            start.ndim != 2
            or start.shape[0] != self._count
            or start.shape[1] not in (2, 3)
            or start.dtype.kind not in "iuf"
            or not np.isfinite(start).all()
        ):
            raise ValueError("Give each knot a finite 2D or 3D prediction")
        a, b = self._a, self._b
        if (
            lengths.shape not in ((), a.shape)
            or lengths.dtype.kind not in "iuf"
            or not np.isfinite(lengths).all()
            or np.any(lengths < 0)
        ):
            raise ValueError("Supply finite nonnegative lengths")
        if type(passes) is not int or not 1 <= passes <= 10000 or not _positive(tolerance):
            raise ValueError("Check pass count and positive tolerance")
        lengths = lengths.astype(float)
        start = start.astype(float)
        with np.errstate(over="ignore"):
            reference = start[a] - start[b]
        if not np.isfinite(reference).all():
            raise ValueError("Recenter or rescale the predicted points")
        scale = np.max(np.abs(reference))
        if scale > 1e150 or (0.0 < scale < 1e-145):

            def norm(v):
                return np.hypot.reduce(v, axis=1)
        else:

            def norm(v):
                return np.sqrt(np.einsum("ij,ij->i", v, v))

        def clip(v):
            r = norm(v)
            scale = np.minimum(1.0, lengths / np.where(r > 0.0, r, 1.0))
            return scale[:, None] * v

        excess = norm(reference) - lengths
        if np.all(excess <= 0.0):
            return Fit(start, np.zeros(len(a)), np.zeros(len(a)), 0.0, 0)
        proxy = clip(reference)
        dual = np.zeros_like(reference)
        work = np.zeros_like(start)
        pos = start
        for i in range(1, passes + 1):
            delta = proxy - dual - reference
            work.fill(0.0)
            np.add.at(work, a, delta)
            np.add.at(work, b, -delta)
            pos = start + self._mobility @ work
            actual = pos[a] - pos[b]
            before = proxy
            proxy = clip(actual + dual)
            slip = actual - proxy
            dual += slip
            residual = max(norm(slip).max(), norm(before - proxy).max())
            if residual <= tolerance:
                break
        return Fit(
            pos, self._penalty * norm(dual), np.maximum(0.0, norm(actual) - lengths), float(residual), i
        )
