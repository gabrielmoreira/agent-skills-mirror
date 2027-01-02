"""Shallow water on a closed painting of an irregular bed.

A zero in the depth guide is a solid wall. Positive values measure the
depth under the still surface. Deposited water carries horizontal momentum.
A kernel can turn some normal impact speed into radial outflow without
imparting a spurious net push, even where an impact overlaps a bank.
"""

from __future__ import annotations

from math import isfinite


class Pool:
    """Cell centres start at (0,0), x to the right, y down the page.

    Lengths are in drawing units, time is in seconds. Depth, drag and
    exchange use (row,column) order. Friction slows horizontal motion.
    Optional exchange relaxes depth toward the bed guide at the stated
    rate, as for a permeable bed in contact with an external water table.
    With zero exchange the perimeter and all interior walls are sealed.
    """

    def __init__(self, depth, *, spacing=1.0, gravity=480.0, friction=0.0, exchange=0.0):
        import numpy as np

        d = np.array(depth, dtype=float, copy=True)
        if d.ndim != 2 or 0 in d.shape or not np.isfinite(d).all() or d.min() < 0.0 or d.max() <= 0.0:
            raise ValueError("Provide a nonnegative depth grid with some water")
        if not (isfinite(gravity) and gravity > 0.0 and isfinite(spacing) and spacing > 0.0):
            raise ValueError("Positive spacing and gravity required")
        self.spacing = float(spacing)
        self.gravity = float(gravity)

        def field(a):
            p = np.broadcast_to(np.asarray(a, dtype=float), d.shape).copy()
            if not np.isfinite(p).all() or p.min() < 0.0:
                raise ValueError("Use finite, nonnegative rates")
            p.setflags(write=False)
            return p

        self.friction = field(friction)
        self.exchange = field(exchange)
        self._d = np.pad(d, 1)
        self._d.setflags(write=False)
        self._h = d.copy()
        self._q = np.zeros((2, *d.shape), dtype=float)
        self._walls = []
        for axis in (1, 0):
            left_depth, r = self._pair(self._d, axis)
            level = np.minimum(left_depth, r)
            self._walls.append(
                (
                    level,
                    (left_depth > 0.0) & (r > 0.0),
                    (left_depth > 0.0) & (r == 0.0),
                    (left_depth == 0.0) & (r > 0.0),
                )
            )

    @staticmethod
    def _pair(a, axis):
        if axis == 1:
            return a[1:-1, :-1], a[1:-1, 1:]
        return a[:-1, 1:-1], a[1:, 1:-1]

    @property
    def rest(self):
        return self._d[1:-1, 1:-1]

    @property
    def depth(self):
        return self._h.copy()

    @property
    def surface(self):
        return self._h - self.rest

    @property
    def velocity(self):
        import numpy as np

        v = np.divide(self._q, self._h, out=np.zeros_like(self._q), where=self._h > 0.0)
        return v.transpose(1, 2, 0)

    @property
    def volume(self):
        return float(self._h.sum()) * self.spacing**2

    def pour(self, xy, volume, velocity=(0.0, 0.0), *, spread=0.0):
        """Add parcels at positions (count,2) with horizontal velocities.

        Volume and radial speed spread broadcast to (count,), velocity
        to (count,2). Quadratic B-splines are restricted to the wet side
        of walls, then renormalised for every parcel. The return value
        is a boolean mask of parcels with a receiving cell. Misses stay
        with the caller. The horizontal momentum sum of the kernel equals
        volume times the supplied velocity for each accepted parcel.
        """
        import numpy as np

        x = np.asarray(xy, dtype=float)
        if x.ndim != 2 or x.shape[1] != 2:
            raise ValueError("Expected pairs of impact coordinates")
        n = len(x)
        water = np.broadcast_to(np.asarray(volume, dtype=float), (n,))
        speed = np.broadcast_to(np.asarray(spread, dtype=float), (n,))
        v = np.broadcast_to(np.asarray(velocity, dtype=float), (n, 2))
        if (
            any(not np.isfinite(t).all() for t in (x, water, speed, v))
            or np.any(water < 0.0)
            or np.any(speed < 0.0)
        ):
            raise ValueError("Check impact positions, velocities, volumes and spreading speeds")
        h, w = self._h.shape
        with np.errstate(over="ignore"):
            u = np.clip(x / self.spacing, -3.0, (w + 2.0, h + 2.0))
        base = np.floor(u + 0.5).astype(np.intp)
        ox = np.array([-1, 0, 1, -1, 0, 1, -1, 0, 1])
        oy = np.array([-1, -1, -1, 0, 0, 0, 1, 1, 1])
        i = base[:, 0, None] + ox
        j = base[:, 1, None] + oy
        a = i - u[:, 0, None]
        b = j - u[:, 1, None]

        def tent(d):
            r = abs(d)
            return np.where(r < 0.5, 0.75 - r * r, 0.5 * np.maximum(0.0, 1.5 - r) ** 2)

        weight = tent(a) * tent(b)
        inside = (0 <= i) & (i < w) & (0 <= j) & (j < h)
        addr = np.clip(j * w + i, 0, w * h - 1)
        weight *= inside & (self.rest.ravel()[addr] > 0.0)
        summed = weight.sum(axis=1)
        used = summed > 0.0
        weight /= np.where(used, summed, 1.0)[:, None]
        inc = weight * water[:, None] / self.spacing**2

        def splat(q):
            return np.bincount(addr.ravel(), weights=q.ravel(), minlength=w * h).reshape((h, w))

        new_h = self._h + splat(inc)
        new_q = self._q.copy()
        # Subtract the weighted centroid, then scale down whenever the
        # footprint is wider than one cell. This bounds radial energy.
        a = a - (weight * a).sum(axis=1, keepdims=True)
        b = b - (weight * b).sum(axis=1, keepdims=True)
        scale = np.sqrt(np.maximum(1.0, (weight * (a * a + b * b)).sum(axis=1)))
        for k, r in enumerate((a, b)):
            # Apply the footprint before the impact speed. A missed hit
            # has zero influence, even if its unweighted speed is extreme.
            new_q[k] += splat(inc * v[:, k, None] + (inc * r) * (speed / scale)[:, None])
        if not np.isfinite(new_h).all() or not np.isfinite(new_q).all():
            raise ValueError("Impact outside the supported numeric range")
        self._h = new_h
        self._q = new_q
        return used

    def _rate(self):
        import numpy as np

        h = np.pad(self._h, 1)
        g = self.gravity
        eta = h - self._d
        wave = np.sqrt(g * h)
        v = np.pad(self.velocity.transpose(2, 0, 1), ((0, 0), (1, 1), (1, 1)))
        change = np.zeros_like(h)
        drift = np.zeros_like(v)
        cfl = 0.0
        for k, (level, shared, lwall, rwall) in enumerate(self._walls):

            def pair(a):
                return self._pair(a, 1 - k)

            h0, h1 = pair(h)
            u0, u1 = pair(v[k])
            t0, t1 = pair(v[1 - k])
            c0, c1 = pair(wave)
            # Hydrostatic reconstruction over the higher of two beds.
            # Remove the equilibrium pressure on each side before taking
            # the divergence. At equal surface height it cancels exactly.
            zl, zr = pair(eta)
            left_depth = np.maximum(0.0, zl + level)
            r = np.maximum(0.0, zr + level)
            speed = np.maximum(abs(u0) + c0, abs(u1) + c1)
            cfl += float(speed.max())
            fl = 0.5 * left_depth * (u0 + speed) * shared
            fr = 0.5 * r * (u1 - speed) * shared
            flux = fl + fr
            normal = fl * u0 + fr * u1
            shear = fl * t0 + fr * t1
            pressure = 0.25 * g * (r - left_depth) * (r + left_depth) * shared
            # Reflect the normal velocity in a wall ghost cell. No mass
            # or tangential momentum crosses a wall.
            left = normal + pressure + lwall * h0 * u0 * (u0 + speed)
            right = normal - pressure + rwall * h1 * u1 * (u1 - speed)
            al, ar = pair(change)
            al -= flux
            ar += flux
            a, b = pair(drift[k])
            a -= left
            b += right
            a, b = pair(drift[1 - k])
            a -= shear
            b += shear
        return cfl, change[1:-1, 1:-1], drift[:, 1:-1, 1:-1]

    def advance(self, seconds):
        """Advance with an adaptive Courant limit. Return volume lost to the bed."""
        import numpy as np

        if not isfinite(seconds) or seconds < 0.0:
            raise ValueError("Use a nonnegative finite duration")
        left = float(seconds)
        lost = 0.0
        count = 0
        while left > 0.0:
            speed, dh, dq = self._rate()
            if speed <= 0.0 or not isfinite(speed):
                raise ValueError("Invalid signal speed")
            dt = min(left, 0.78 * self.spacing / speed)
            if dt <= 0.0 or left - dt == left or count >= 100000:
                raise ValueError("Step too long or field too fast")
            h = self._h + dh * (dt / self.spacing)
            if h.min() < -1.0e-10 or not np.isfinite(h).all():
                raise ValueError("Unstable surface")
            np.maximum(h, 0.0, out=h)
            # Removal carries local momentum. Inflow from the bed is at rest.
            drained = (h - self.rest) * (-np.expm1(-self.exchange * dt))
            lost += float(drained.sum()) * self.spacing**2
            q = (self._q + dq * (dt / self.spacing)) * np.exp(-self.friction * dt)
            factor = np.divide(h - np.maximum(0.0, drained), h, out=np.zeros_like(h), where=h > 0.0)
            q *= factor
            if not np.isfinite(q).all():
                raise ValueError("Unstable discharge")
            self._h = h - drained
            self._q = q
            count += 1
            left -= dt
        return lost
