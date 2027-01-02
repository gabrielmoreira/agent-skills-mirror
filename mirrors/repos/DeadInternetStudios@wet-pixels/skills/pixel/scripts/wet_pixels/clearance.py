"""Find room between moving silhouettes without moving any pixels in their cels.

Sample support planes of the occupied pixels, including their square corners.
Positive separation on any tested axis certifies a gap. Negative results are
conservative for concave islands and for corners between the sampled angles.
The optional fit adjusts a few artist-supplied controls shared across poses.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Fit:
    controls: object
    gaps: object
    met: bool


class Clearance:
    def __init__(self, sides=48):
        import numpy as np

        if type(sides) is not int or sides < 4 or sides % 2 or sides > 4096:
            raise ValueError("Use an even number of directions between 4 and 4096")
        self.sides = sides
        theta = np.arange(sides // 2) * (np.pi * 2.0 / sides)
        directions = np.column_stack((np.cos(theta), np.sin(theta)))
        directions[np.abs(directions) < 1.0e-14] = 0.0
        self.axes = np.vstack((directions, -directions))

    def support(self, cloud, *, half=0.5):
        """Offsets of the outermost points along each direction.

        Input points are pixel centers in coordinates relative to the anchor.
        A union of several poses is allowed. Set half=0 for point samples.
        """
        import numpy as np

        pts = np.asarray(cloud, dtype=float)
        if (
            pts.ndim != 2
            or pts.shape[1] != 2
            or not len(pts)
            or not np.isfinite(pts).all()
            or not isfinite(half)
            or half < 0
        ):
            raise ValueError("Provide a nonempty XY cloud and nonnegative pixel half-size")
        block = max(1, 1500000 // self.sides)
        out = np.full(self.sides, -np.inf)
        for i in range(0, len(pts), block):
            out = np.maximum(out, np.max(pts[i : i + block] @ self.axes.T, axis=0))
        return out + half * np.sum(abs(self.axes), axis=1)

    def exclusion(self, first, second):
        """Spacing to reserve when the center delta points from first to second."""
        import numpy as np

        a, b = np.broadcast_arrays(np.asarray(first, dtype=float), np.asarray(second, dtype=float))
        if a.ndim < 1 or a.shape[-1] != self.sides or not np.isfinite(a).all() or not np.isfinite(b).all():
            raise ValueError("Provide support vectors with the same directions")
        return a + np.roll(b, self.sides // 2, axis=-1)

    def _planes(self, centers, exclusion):
        import numpy as np

        d = np.asarray(centers, dtype=float)
        e = np.asarray(exclusion, dtype=float)
        if (
            d.ndim != 2
            or d.shape[1] != 2
            or not len(d)
            or e.shape not in ((self.sides,), (len(d), self.sides))
            or not np.isfinite(d).all()
            or not np.isfinite(e).all()
        ):
            raise ValueError("Provide N center deltas and one or N exclusion vectors")
        return d, np.broadcast_to(e, (len(d), self.sides))

    def _separation(self, d, e):
        import numpy as np

        m = d @ self.axes.T - e
        k = m.argmax(axis=1)
        return m[np.arange(len(k)), k], self.axes[k]

    def distance(self, centers, exclusion):
        """Return signed lower bounds and an axis pointing out of each contact."""
        return self._separation(*self._planes(centers, exclusion))

    def fit(self, centers, exclusion, basis, *, gap=1.0, penalty=256.0, steps=48):
        """Smallest soft-constrained change to a sampled path.

        Centers are N relative positions. Basis[N,2,P] is the position change
        produced by each of P controls, already scaled by editability. Minimize
        squared control change plus penalty times squared gap shortfalls.
        Use an extra margin before snapping the resulting controls to a grid.
        Re-measure after snapping or changing angles. This local fit reports
        the actual margins, including any unresolved contacts.
        """
        import numpy as np

        d, e = self._planes(centers, exclusion)
        b = np.asarray(basis, dtype=float)
        spacing = np.broadcast_to(np.asarray(gap, dtype=float), (len(d),))
        if b.ndim != 3 or b.shape[:2] != d.shape or not 1 <= b.shape[2] <= 512 or not np.isfinite(b).all():
            raise ValueError("Provide a finite N by 2 by P basis with 1 to 512 controls")
        if (
            type(steps) is not int
            or not 1 <= steps <= 1024
            or not isfinite(penalty)
            or penalty <= 0
            or not np.isfinite(spacing).all()
        ):
            raise ValueError("Expected finite gaps, positive penalty and 1 to 1024 iterations")

        def measure(x):
            data = d + np.einsum("ijk,k->ij", b, x)
            distances, normals = self._separation(data, e)
            miss = np.maximum(spacing - distances, 0.0)
            return float(x @ x + penalty * (miss @ miss)), miss, distances, normals

        # On the current support planes the quadratic is exact until the first
        # active-set change. Line search on the true gap also allows switching
        # to a less restrictive separating direction between iterations.
        x = np.zeros(b.shape[2])
        eye = np.eye(len(x))
        current = measure(x)
        for _ in range(steps):
            score, miss, distances, normals = current
            ids = miss > 0.0
            a = np.einsum("ij,ijk->ik", normals[ids], b[ids])
            rhs = miss[ids]
            # Sliding a figure along a vertical rail cannot open its closest
            # horizontal contact. Look for an unlocked plane, choosing the
            # shortest reachable correction in the artist's controls.
            locked = np.linalg.norm(a, axis=1) < 1.0e-12
            if np.any(locked):
                src = np.flatnonzero(ids)
                for local in np.flatnonzero(locked):
                    i = src[local]
                    candidates = self.axes @ b[i]
                    sizes = np.linalg.norm(candidates, axis=1)
                    if np.max(sizes) < 1.0e-12:
                        continue
                    target = spacing[i] + e[i] - self.axes @ (d[i] + b[i] @ x)
                    cost = np.divide(
                        target, sizes, out=np.full_like(target, np.inf), where=sizes >= 1.0e-12
                    )
                    k = np.argmin(cost)
                    a[local] = candidates[k]
                    rhs[local] = target[k]
            dx = np.linalg.solve(eye + penalty * (a.T @ a), penalty * (a.T @ rhs) - x)
            if np.linalg.norm(dx) < 1.0e-8:
                break
            for _ in range(24):
                attempt = x + dx
                result = measure(attempt)
                if result[0] < score:
                    x = attempt
                    current = result
                    break
                dx *= 0.5
            else:
                break
        return Fit(x, current[2], bool(np.all(current[2] >= spacing - 1.0e-7)))
