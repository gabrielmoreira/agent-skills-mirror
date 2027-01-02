"""Ballistic water sheets with two-sided tension, rupture and thread breakup.

This is a material mesh, not a reconstruction from each rendered frame.
An address keeps its share of water through a sheet, a filament and a drop.
Lengths are in drawing pixels. The water plane is z = 0, with z up.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import ceil, isfinite, pi


@dataclass(frozen=True)
class Exposure:
    time: float
    points: object
    velocity: object
    airborne: object
    triangles: object
    threads: object
    volume: object
    landing: object

    def parcels(self):
        """Subdivide water over current triangles and threads for a surface guide.

        A third of each parcel stays on its material point. Its remainder
        moves towards adjacent face centres and thread midpoints, preserving
        total airborne volume. Isolated droplets keep all of their volume.
        """
        import numpy as np

        faces, lines = self.triangles, self.threads
        mass = self.volume
        degree = np.bincount(np.concatenate([faces.ravel(), lines.ravel()]), minlength=len(mass))
        weights = [mass[self.airborne] * np.where(degree[self.airborne] > 0, 1.0 / 3.0, 1.0)]
        sites = [self.points[self.airborne]]
        each = np.divide((2.0 / 3.0) * mass, np.maximum(degree, 1))
        for index in (faces, lines):
            if len(index):
                x = self.points[index]
                m = each[index]
                middle = x.mean(axis=1, keepdims=True)
                # Mirror the displacement per material wedge about its
                # centroid so the unweighted samples do not favour a corner.
                sites.append((0.5 * x + 0.5 * middle).reshape(-1, 3))
                sites.append(middle[:, 0])
                weights.extend((0.5 * m.ravel(), 0.5 * m.sum(axis=1)))
        return np.concatenate(sites), np.concatenate(weights)


def _rows(values, size, width):
    import numpy as np

    field = np.array(values, dtype=float, copy=True)
    if field.shape != (size, width) or not np.isfinite(field).all():
        raise ValueError(f"Expected {size} rows of {width} finite coordinates")
    return field


class Sheet:
    """Prescribe one ejection time, position, velocity and volume per vertex.

    A live triangle loses cohesion if volume / area falls below the average
    rupture thickness at its three vertices. Tension is surface tension per
    unit density, in px^3/s^2. The two sides of a film contribute equally.
    Edges uncovered by tearing carry cylindrical threads until their length
    exceeds aspect times their radius. They cannot heal. Both types of
    capillary force are internal. Viscosity damps only edge extension.

    Use a fine maximum step for small droplets and high tension. Submerged
    points settle on the pool with impact speed saved. There is no self
    collision, contact with solids or feedback to the surrounding pool.
    """

    def __init__(
        self,
        triangles,
        birth,
        points,
        velocity,
        volume,
        *,
        gravity=384.0,
        tension=16.0,
        rupture=0.07,
        aspect=36.0,
        viscosity=2.0,
        drag=0.12,
        step=1.0 / 480.0,
    ):
        import numpy as np

        time = np.array(birth, dtype=float, copy=True)
        if time.ndim != 1 or not len(time) or not np.isfinite(time).all():
            raise ValueError("Give each marker a finite launch time")
        n = len(time)
        self._birth = time
        self._t = float(time.min())
        self._x = _rows(points, n, 3)
        if (self._x[:, 2] < 0).any():
            raise ValueError("Start the sheet at or above the water")
        self._v = _rows(velocity, n, 3)
        mass = np.broadcast_to(np.asarray(volume, float), (n,)).copy()
        thin = np.broadcast_to(np.asarray(rupture, float), (n,)).copy()
        if not (
            np.isfinite(mass).all() and (mass > 0).all() and np.isfinite(thin).all() and (thin >= 0).all()
        ):
            raise ValueError("Choose positive volumes and nonnegative rupture thicknesses")
        self._m = mass
        if not (
            all(isfinite(w) and w >= 0 for w in (gravity, tension, viscosity, drag, aspect))
            and isfinite(step)
            and step > 0.0
        ):
            raise ValueError("Check the maximum time step and physical controls")
        f = np.asarray(triangles)
        if f.ndim != 2 or f.shape[1] != 3 or f.dtype.kind not in "iu" or (f < 0).any() or (f >= n).any():
            raise ValueError("Index the corners of each triangle")
        f = f.astype(np.intp, copy=True)
        if (f == np.roll(f, 1, axis=1)).any():
            raise ValueError("A triangle needs three different corners")
        self._f = f
        pairs = np.stack((f, np.roll(f, 1, axis=1)), axis=2).reshape(-1, 2)
        edges, address = np.unique(np.sort(pairs, axis=1), axis=0, return_inverse=True)
        self._e = edges
        self._match = address.reshape(-1, 3)
        self._mult = np.bincount(self._match.ravel(), minlength=len(edges))
        if (self._mult > 2).any():
            raise ValueError("More than two faces share an edge")
        self._alive = np.ones(len(f), bool)
        self._tied = np.ones(len(edges), bool)
        self._landing = np.full(n, np.inf)
        self._area_mass = (mass / np.maximum(np.bincount(f.ravel(), minlength=n), 1))[f].sum(axis=1)
        self._edge_mass = (mass / np.maximum(np.bincount(edges.ravel(), minlength=n), 1))[edges].sum(axis=1)
        self._thin = thin[f].mean(axis=1)
        self._g = gravity
        self._tension = tension
        self._aspect = aspect
        self._viscosity = viscosity
        self._drag = drag
        self._step = step
        self._update()

    def _update(self):
        import numpy as np

        self._in_air = (self._birth <= self._t) & (self._landing > self._t)
        eligible = self._in_air[self._f].all(axis=1)
        ids = np.flatnonzero(self._alive & eligible)
        a, b, c = self._x[self._f[ids]].transpose(1, 0, 2)
        normals = np.cross(b - a, c - a)
        sizes = np.sqrt((normals * normals).sum(axis=1))
        snaps = sizes * self._thin[ids] > 2.0 * self._area_mass[ids]
        self._alive[ids[snaps]] = False
        self._faces = ids[~snaps]
        self._normals = (normals / np.maximum(1.0e-12, sizes[:, None]))[~snaps]
        # An edge is exposed as a thread when all its neighbouring
        # triangles have torn. Do not invent a filament at an unlaunched rim.
        hold = np.bincount(self._match[self._alive].ravel(), minlength=len(self._e))
        lines = np.flatnonzero(self._tied & self._in_air[self._e].all(axis=1) & (hold == 0))
        left, right = self._e[lines].T
        length = np.linalg.norm(self._x[right] - self._x[left], axis=1)
        snaps = pi * length**3 > self._aspect**2 * self._edge_mass[lines]
        self._tied[lines[snaps]] = False
        self._lines = lines[~snaps]

    def _force(self):
        import numpy as np

        f = self._f[self._faces]
        a, b, c = self._x[f].transpose(1, 0, 2)
        # Negative gradient of 2 sigma area. Sum of forces and torques is
        # zero for each triangle. A free edge therefore pulls inwards.
        norm = self._normals
        force = np.zeros_like(self._x)
        for corner, side in enumerate((c - b, a - c, b - a)):
            np.add.at(force, f[:, corner], self._tension * np.cross(side, norm))
        used = np.bincount(self._match[self._faces].ravel(), minlength=len(self._e)) > 0
        used[self._lines] = True
        left, right = self._e[used].T
        axis = self._x[right] - self._x[left]
        delta = self._v[right] - self._v[left]
        length = np.linalg.norm(axis, axis=1)
        axis /= np.maximum(length, 1.0e-12)[:, None]
        # For a cylindrical ligament with fixed volume V, the surface
        # energy is 2 sigma sqrt(pi V L). Its derivative is the tension.
        radial = np.zeros(len(self._e))
        radial[self._lines] = pi
        mass = self._edge_mass[used]
        strength = self._tension * np.sqrt(radial[used] * mass / np.maximum(length, 0.05))
        strength += self._viscosity * mass * (axis * delta).sum(axis=1)
        pull = axis * strength[:, None]
        np.add.at(force, left, pull)
        np.add.at(force, right, -pull)
        return force

    def _move(self, end):
        import numpy as np

        dt = np.maximum(0.0, end - np.maximum(self._birth, self._t))
        dt[np.isfinite(self._landing)] = 0.0
        acc = self._force() / self._m[:, None] - self._drag * self._v
        acc[:, 2] -= self._g
        height = self._x[:, 2]
        speed = self._v[:, 2]
        fall = height + dt * (speed + 0.5 * dt * acc[:, 2])
        hits = (dt > 0.0) & (fall <= 0.0)
        # Land at the descending root, including a contact at launch for
        # a downward pointing vertex. Avoid subtracting nearly equal roots.
        if hits.any():
            u = speed[hits]
            h = height[hits]
            g = acc[hits, 2]
            s = np.sqrt(np.maximum(0.0, u * u - 2.0 * g * h))
            time = np.zeros_like(u)
            up = u > 0.0
            time[up] = -(s[up] + u[up]) / g[up]
            down = ~up & (h > 0.0)
            time[down] = 2.0 * h[down] / (s[down] - u[down])
            self._landing[hits] = end - dt[hits] + time
            dt[hits] = time
        self._x += dt[:, None] * (self._v + 0.5 * dt[:, None] * acc)
        self._v += dt[:, None] * acc
        self._x[hits, 2] = 0.0
        if not np.isfinite(self._x).all() or not np.isfinite(self._v).all():
            raise ArithmeticError("Unstable film, decrease the time step")
        self._t = end
        self._update()

    def expose(self, time):
        """Advance to an absolute time and return a detached material snapshot."""
        time = float(time)
        if not isfinite(time) or time < self._t:
            raise ValueError("Supply finite exposures in order, starting at the first launch")
        start = self._t
        steps = ceil((time - start) / self._step)
        for i in range(1, steps + 1):
            self._move(start + (time - start) * (i / steps) if i < steps else time)
        return Exposure(
            time,
            self._x.copy(),
            self._v.copy(),
            self._in_air.copy(),
            self._f[self._faces],
            self._e[self._lines],
            self._m.copy(),
            self._landing.copy(),
        )
