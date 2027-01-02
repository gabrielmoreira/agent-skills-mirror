"""Response of a branching rod to wind distributed through its crown.

An edge has a bending spring and can twist about its own axis. Linearize the
kinematics about the planted rest shape for the frequency solve, including
the off-diagonal coupling from mass on every downstream node. Use exact
finite rotations when drawing the resulting poses.
"""

from __future__ import annotations

from dataclasses import dataclass

from .resonance import Table, dimensions


def _cross(a):
    import numpy as np

    x, y, z = a
    return np.array([[0.0, -z, y], [z, 0.0, -x], [-y, x, 0.0]])


def _rot(v):
    import numpy as np

    # Rodrigues' formula with the analytic zero-angle limits.
    a = np.linalg.norm(v, axis=-1)
    first = np.sinc(a / np.pi)
    second = 0.5 * np.sinc(0.5 * a / np.pi) ** 2
    m = np.stack([_cross(r) for r in v])
    return np.eye(3) + first[:, None, None] * m + second[:, None, None] * (m @ m)


@dataclass(frozen=True)
class Sway:
    """Relative rotation basis and first-order nodal displacements."""

    points: object
    parent: object
    basis: object
    travel: object

    def pose(self, turns):
        """One relative xyz rotation vector per edge, from node 1 onward."""
        import numpy as np

        d = np.asarray(turns, dtype=float)
        if d.shape != self.basis.shape[:2] or not np.isfinite(d).all():
            raise ValueError("Supply one finite rotation vector per branch")
        change = _rot(d)
        out = self.points.copy()
        frames = np.empty((len(out), 3, 3))
        frames[0] = np.eye(3)
        for i in range(1, len(out)):
            j = self.parent[i]
            frames[i] = frames[j] @ change[i - 1]
            out[i] = out[j] + frames[i] @ (self.points[i] - self.points[j])
        return out, frames

    def reduce(self, columns=11, rows=3, *, limit=1.0):
        """Keep two modes chosen for error in the x,y painting."""
        weights, axes = dimensions(self.travel[1:, :2].reshape(-1, 5), columns, rows, limit)
        return Table(columns, rows, weights, (self.basis.reshape(-1, 5) @ axes.T,))

    def paint(self, table, u, v):
        (turns,) = table.angles(u, v)
        return self.pose(turns.reshape(-1, 3))


def respond(
    points, parent, mass, stiffness, force, *, twist=0.65, loss=(0.44, 0.095), frequencies=(1.59, 3.5298)
):
    """Forced response in the coordinate system of the original painting.

    The root is fixed, parent[0]=-1, all other parents precede their child.
    Supply N positions and masses, N-1 bending stiffnesses, and applied
    forces of shape (N,3,5) in mean/sine/cosine order for two frequencies.
    The two nonnegative loss terms multiply inertia and stiffness.
    """
    import numpy as np

    p = np.asarray(points, dtype=float)
    a = np.asarray(parent)
    w = np.asarray(mass, dtype=float)
    k = np.asarray(stiffness, dtype=float)
    f = np.asarray(force, dtype=float)
    if p.ndim != 2 or len(p) < 2 or p.shape[1] != 3 or not np.isfinite(p).all():
        raise ValueError("Supply finite xyz points")
    n = len(p)
    if (
        a.shape != (n,)
        or not np.issubdtype(a.dtype, np.integer)
        or a[0] != -1
        or np.any(a[1:] < 0)
        or np.any(a[1:] >= np.arange(1, n))
    ):
        raise ValueError("Supply one root followed by a parent before each child")
    if w.shape != (n,) or not np.isfinite(w).all() or np.any(w < 0.0):
        raise ValueError("Give each node nonnegative finite mass")
    if k.shape != (n - 1,) or not np.isfinite(k).all() or np.any(k <= 0.0):
        raise ValueError("Supply positive finite stiffnesses")
    if f.shape != (n, 3, 5) or not np.isfinite(f).all():
        raise ValueError("Apply xyz wave forces to each node")
    if (
        np.shape(loss) != (2,)
        or not np.isfinite(loss).all()
        or min(loss) < 0.0
        or max(loss) == 0.0
        or not np.isfinite(twist)
        or twist <= 0.0
    ):
        raise ValueError("Supply nonzero damping and positive twist stiffness")
    if np.shape(frequencies) != (2,) or not np.isfinite(frequencies).all() or min(frequencies) <= 0:
        raise ValueError("Use two positive angular frequencies")
    # Column j is an infinitesimal rotation about the start of branch j.
    # The Jacobian of a descendant is the cross product with its lever.
    m = 3 * (n - 1)
    J = np.zeros((m, m))
    K = np.zeros((m, m))
    for i in range(1, n):
        row = slice(3 * (i - 1), 3 * i)
        axis = p[i] - p[a[i]]
        length = np.linalg.norm(axis)
        if length > 0.0:
            axis = axis / length
        K[row, row] = k[i - 1] * (np.eye(3) + (twist - 1.0) * np.outer(axis, axis))
        j = i
        while j > 0:
            J[row, 3 * (j - 1) : 3 * j] = _cross(p[a[j]] - p[i])
            j = a[j]
    inertia = J.T @ (np.repeat(w[1:], 3)[:, None] * J)
    damping = loss[0] * inertia + loss[1] * K
    applied = J.T @ f[1:].reshape(m, 5)
    basis = np.empty((m, 5))
    basis[:, 0] = np.linalg.solve(K, applied[:, 0])
    for h, frequency in enumerate(frequencies):
        full = K - frequency**2 * inertia + 1j * frequency * damping
        drive = applied[:, 1 + 2 * h] + 1j * applied[:, 2 + 2 * h]
        wave = np.linalg.solve(full, drive)
        basis[:, 1 + 2 * h] = wave.real
        basis[:, 2 + 2 * h] = wave.imag
    travel = np.zeros_like(f)
    travel[1:] = (J @ basis).reshape(-1, 3, 5)
    return Sway(p.copy(), a.copy(), basis.reshape(n - 1, 3, 5), travel)
