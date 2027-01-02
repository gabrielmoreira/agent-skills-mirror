"""Bake liquid moving inside a carried, tipping vessel.

The simulation runs on the local axes of the moving drawing. Each parcel
carries mass, velocity and a local affine field. Across a step, transfer
momentum to a staggered grid, project onto divergence-free velocities, and
sample the new field back at the parcels. Separate material passing over
the lip so its labels, positions and momentum are available for the next
motion, for example a stream of droplets or a second vessel.

This is an offline animation tool. It uses a free surface at cell resolution,
voxel walls and inviscid pressure, not a model for measuring real flow.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Outflow:
    tag: object
    position: object
    velocity: object
    parcel_volume: float

    @property
    def volume(self):
        return len(self.tag) * self.parcel_volume


def _vector(v):
    import numpy as np

    a = np.asarray(v, dtype=float)
    if a.shape != (3,) or not np.isfinite(a).all():
        raise ValueError("Choose a finite three-vector")
    return a


def _pressure(diag, neighbor, b, contact, accuracy, limit):
    """Pressure without tension. A wall can push on a parcel but cannot pull it."""
    import numpy as np

    # For a wall, h is the unprojected speed *away* from that wall.
    # After pressure p, the allowed inward speed is max(0, h-p).
    # Starting with all cells, iterate the set of contacts separating
    # and the set of cells where incompressibility is binding.
    p = np.zeros(len(b))
    temp = np.zeros(len(p) + 1)
    free = np.ones(len(p), dtype=bool)

    def laplacian(x):
        temp[:-1] = x
        return diag * x - temp[neighbor].sum(axis=1)

    def imbalance(x):
        return b - laplacian(x) + np.maximum(contact - x[:, None], 0.0).sum(axis=1)

    scale = np.linalg.norm(imbalance(p))
    tol = max(1.0e-12, scale * accuracy)
    error = scale
    for _ in range(16):
        open_side = contact > p[:, None]
        aug = open_side.sum(axis=1)
        inv = free / np.maximum(1.0, diag + aug)
        r = imbalance(p)
        d = r * inv
        rz = np.dot(r, d)
        for _ in range(limit):
            if rz <= (tol * 0.25) ** 2:
                break
            q = laplacian(d) + aug * d
            den = np.dot(d, q)
            if den <= 0.0:
                raise RuntimeError("The pressure field has no open surface")
            step = rz / den
            p += d * step
            r -= step * q
            pre = inv * r
            updated = np.dot(r, pre)
            d = pre + (updated / rz) * d
            rz = updated
        np.maximum(p, 0.0, out=p)
        residual = imbalance(p)
        binding = (p > 0.0) | (residual > 0.0)
        error = float(np.max(abs(residual * binding)))
        if error <= tol:
            break
        if np.array_equal(free, binding) and np.array_equal(open_side, contact > p[:, None]):
            break
        free = binding
    return p, error


def _project(u, solid, occupied, stride, accuracy, limit):
    """Project face speeds with an open surface and unilateral contact."""
    import numpy as np

    positive = occupied[:, None] + stride
    negative = occupied[:, None] - stride
    near = np.concatenate((negative, positive), axis=1)
    walls = solid[near]
    diag = 6.0 - walls.sum(axis=1)
    dense = np.full(len(solid), len(occupied), dtype=np.intp)
    dense[occupied] = np.arange(len(occupied))
    neighbor = dense[near]
    ix = np.arange(3)
    inward = np.concatenate((u[ix, occupied[:, None]], -u[ix, positive]), axis=1)
    if not np.isfinite(inward).all():
        raise ValueError("Check step size and loading")
    b = (inward * ~walls).sum(axis=1)
    contact = np.maximum(0.0, inward * walls)
    p, error = _pressure(diag, neighbor, b, contact, accuracy, limit)
    # First scatter pressure to the two faces of each fluid cell. Then
    # enforce the wall constraints, including separating boundary faces.
    u[ix, occupied[:, None]] -= p[:, None]
    u[ix, positive] += p[:, None]
    low, high = u[ix, occupied[:, None]], u[ix, positive]
    u[ix, occupied[:, None]] = np.where(walls[:, :3], np.maximum(0.0, low), low)
    u[ix, positive] = np.where(walls[:, 3:], np.minimum(0.0, high), high)
    return error


class Vessel:
    """An open cup with z up and a lip at z = 0. Requires NumPy.

    The boolean cavity is indexed in x, y, z order, bottom first. True is
    open space. Each column must be open up to the lip or entirely solid.
    Place the origin at the centre of the top face of the array. Spacing
    is in drawing units. The optional fill is a second boolean array of
    cells initially full of liquid. By default the cup is full to its rim.

    samples is the number of parcels along each axis per filled voxel.
    headroom gives parcels room to crest above the lip, in cells. A parcel
    exits when it leaves the mouth horizontally or exceeds that height.
    """

    def __init__(
        self, cavity, spacing, *, fill=None, samples=2, headroom=8, accuracy=1.0e-5, iterations=110
    ):
        import numpy as np

        shape = np.asarray(cavity)
        if shape.ndim != 3 or shape.dtype != bool or not shape.any():
            raise ValueError("Supply a nonempty boolean 3D cavity")
        if np.any(shape[:, :, :-1] & ~shape[:, :, 1:]):
            raise ValueError("Every open cell needs a path straight up to the mouth")
        wet = shape if fill is None else np.asarray(fill)
        if wet.shape != shape.shape or wet.dtype != bool or np.any(wet & ~shape):
            raise ValueError("Fill only open cells")
        if not isfinite(spacing) or spacing <= 0.0:
            raise ValueError("Use positive finite cell spacing")
        if not isfinite(accuracy) or not 0.0 < accuracy < 1.0:
            raise ValueError("Use a relative pressure tolerance between zero and one")
        if any(type(n) is not int or n < 1 for n in (samples, headroom, iterations)):
            raise ValueError("Positive integer samples, headroom and iterations required")
        self.spacing = float(spacing)
        self._capacity = samples**3
        self.parcel_volume = (self.spacing / samples) ** 3
        self.accuracy = accuracy
        self.iterations = iterations
        self.residual = 0.0
        x, y, z = shape.shape
        self._lip = 3 + z
        self._ceiling = self._lip + headroom
        self._origin = np.array([3 + 0.5 * x, 3 + 0.5 * y, self._lip])
        solid = np.ones((x + 6, y + 6, self._ceiling + 3), dtype=bool)
        solid[3:-3, 3:-3, 3 : self._lip] = ~shape
        solid[:, :, self._lip :] = False
        self._mouth = ~solid[:, :, self._lip - 1]
        self._stride = np.array(solid.strides) // solid.itemsize
        self._solid = solid.ravel()
        self._bits = np.indices((2, 2, 2)).reshape(3, -1).T
        self._corners = self._bits @ self._stride
        fine = (np.indices((samples,) * 3).reshape(3, -1).T + 0.5) / samples
        self._points = (np.argwhere(wet)[:, None, :] + 3.0 + fine).reshape(-1, 3)
        self.tag = np.arange(len(self._points))
        self._v = np.zeros_like(self._points)
        self._c = np.zeros((len(self.tag), 3, 3))
        self._steps = 0

    @property
    def position(self):
        return (self._points - self._origin) * self.spacing

    @property
    def velocity(self):
        return self._v * self.spacing

    @property
    def volume(self):
        return len(self.tag) * self.parcel_volume

    def _stencil(self, axis):
        """Trilinear basis on one family of faces, in grid coordinates."""
        import numpy as np

        at = self._points - 0.5
        at[:, axis] += 0.5
        base = np.floor(at).astype(np.intp)
        cell = (base @ self._stride)[:, None] + self._corners
        frac = at - base
        pairs = tuple(
            np.where(self._bits[:, i] == 1, frac[:, i, None], 1.0 - frac[:, i, None]) for i in range(3)
        )
        return cell, frac, pairs, pairs[0] * pairs[1] * pairs[2]

    def _forces(self, dt, gravity, omega, alpha):
        import numpy as np

        # Implicit midpoint for Coriolis. Invert (I + dt [omega]x)
        # analytically so a fast spin alone cannot heat the liquid.
        r = self._points - self._origin
        a = gravity / self.spacing - np.cross(alpha, r) - np.cross(omega, np.cross(omega, r))
        w = omega * dt
        b = self._v - np.cross(w, self._v) + a * dt
        return (b - np.cross(w, b) + (b @ w)[:, None] * w) / (1.0 + w @ w)

    def _deposit(self, stencils, v):
        import numpy as np

        u = np.zeros((3, len(self._solid)))
        for axis, (cell, frac, _, weight) in enumerate(stencils):
            # The velocity of the parcel evaluated at each face centre.
            a = self._c[:, axis]
            base = v[:, axis] - np.einsum("ij,ij->i", a, frac)
            speed = base[:, None] + a @ self._bits.T
            mass = np.bincount(cell.ravel(), weights=weight.ravel(), minlength=u.shape[1])
            momentum = np.bincount(cell.ravel(), weights=(weight * speed).ravel(), minlength=u.shape[1])
            np.divide(momentum, mass, where=mass > 1.0e-12, out=u[axis])
        return u

    def _gather(self, stencils, u, occupied):
        import numpy as np

        # Pressure only updated faces touching a liquid cell. Excluding
        # all others is essential at the corners of a brimming vessel.
        active = np.zeros_like(u, dtype=bool)
        active[:, occupied] = True
        active[np.arange(3)[:, None], self._stride[:, None] + occupied] = True
        v = np.empty_like(self._v)
        c = np.empty_like(self._c)
        for axis, (cell, _, pairs, weight) in enumerate(stencils):
            inside = active[axis, cell]
            field = u[axis, cell] * inside
            mass = np.einsum("ij,ij->i", weight, inside)
            v[:, axis] = np.einsum("ij,ij->i", weight, field) / mass
            field = (field - v[:, axis, None]) * inside
            # Differentiating the linear kernel avoids division by a
            # vanishing second moment exactly on a lattice node.
            for j in range(3):
                slope = (2 * self._bits[:, j] - 1) * pairs[j - 1] * pairs[j - 2]
                c[:, axis, j] = np.einsum("ij,ij->i", slope, field) / mass
        return v, c

    def _advect(self, v, c, dt):
        import numpy as np

        displacement = dt * v
        if not np.isfinite(displacement).all() or np.max(abs(displacement)) >= 0.92:
            raise ValueError("A parcel would skip a cell. Use a smaller time step")
        # Axis sweeps stop a diagonal path from cutting through a voxel
        # corner. Reverse the order on alternate steps.
        p = self._points.copy()
        cells = np.floor(p).astype(np.intp)
        for j in (2, 0, 1) if self._steps % 2 == 0 else (1, 0, 2):
            q = p[:, j] + displacement[:, j]
            new = np.floor(q).astype(np.intp)
            prev = cells[:, j].copy()
            cells[:, j] = new
            stop = self._solid[cells @ self._stride]
            cells[stop, j] = prev[stop]
            p[:, j] = np.where(stop, np.clip(q, prev + 1.0e-5, prev + 0.99999), q)
            v[stop, j] = 0.0
            c[stop, j] = 0.0
        gone = (~self._mouth[cells[:, 0], cells[:, 1]]) | (cells[:, 2] >= self._ceiling)
        release = Outflow(
            self.tag[gone],
            (p[gone] - self._origin) * self.spacing,
            v[gone] * self.spacing,
            self.parcel_volume,
        )
        self._points, self.tag = p[~gone], self.tag[~gone]
        self._v, self._c = v[~gone], c[~gone]
        self._steps += 1
        return release

    def step(self, dt, acceleration, *, omega=(0.0, 0.0, 0.0), alpha=(0.0, 0.0, 0.0)):
        """Advance one short exposure and return the parcels released.

        Supply gravity minus the acceleration of the origin, the angular
        velocity (radians per second) and angular acceleration, expressed
        on the vessel axes at mid-step. Positions and velocities returned
        are local to the vessel at the end of the step. Include rotation
        when converting a release velocity back to drawing space.

        Choose dt so every parcel travels less than 0.92 cell on each
        axis in this step. If a parcel would go farther the operation
        raises ValueError without moving the liquid. Subdivide and retry.
        residual is the largest unresolved incompressibility constraint in inverse seconds.
        """
        import numpy as np

        if not isfinite(dt) or dt <= 0.0:
            raise ValueError("Use a positive finite time step")
        g, w, a = map(_vector, (acceleration, omega, alpha))
        if not len(self.tag):
            self.residual = 0.0
            return Outflow(self.tag.copy(), self.position, self.velocity, self.parcel_volume)
        stencils = [self._stencil(i) for i in range(3)]
        u = self._deposit(stencils, self._forces(dt, g, w, a))
        cells = np.floor(self._points).astype(np.intp) @ self._stride
        counts = np.bincount(cells, minlength=len(self._solid))
        occupied = np.flatnonzero(counts)
        err = _project(u, self._solid, occupied, self._stride, self.accuracy, self.iterations)
        v, c = self._gather(stencils, u, occupied)
        # A trace on a nearly empty cell has too few neighbours to
        # reconstruct shear. Keep its translation and fade the affine
        # part toward PIC to avoid amplifying an isolated spin.
        capacity = max(2.0, 0.6 * self._capacity)
        support = np.minimum(1.0, counts[cells] / capacity)
        c *= support[:, None, None]
        out = self._advect(v, c, dt)
        self.residual = err
        return out
