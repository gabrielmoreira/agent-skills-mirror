"""Pressure strokes made from a swept ball in three dimensions.

Each stroke keeps the generating segment and exact material fraction under
every painted pixel. The map stays useful after fitting separate strokes
together, for engraving and for placing smaller branches on the live skin.
"""

from __future__ import annotations

from numbers import Integral


def _span(a, b, x, y):
    # Project parallel to z, walking through the maximal sphere at each
    # hit. Include both spherical caps. A radius difference exceeding the
    # distance between centres puts the whole span inside the larger cap.
    import numpy as np

    ox, oy, oz, r = a
    dx, dy, dz, dr = b - a
    u, v = x - ox, y - oy
    c = r * r - u * u - v * v
    e = b[3] ** 2 - (u - dx) ** 2 - (v - dy) ** 2
    z = np.where(c >= 0.0, np.sqrt(np.maximum(c, 0.0)), -np.inf)
    end = np.where(e >= 0.0, dz + np.sqrt(np.maximum(e, 0.0)), -np.inf)
    step = (end > z).astype(float)
    z = np.maximum(z, end)
    # Interior contact is tangent in stroke time. Substitute that time
    # into the sphere equation to obtain a quadratic in ray depth. The
    # exterior root has negative derivative of coverage along the ray.
    scale = dx * dx + dy * dy + dz * dz - dr * dr
    if scale > 0.0:
        side = dx * dx + dy * dy - dr * dr
        s = dx * u + dy * v + dr * r
        h = dz * s
        k = c * scale + s * s
        discriminant = scale * (s * s + side * c)
        q = np.sqrt(np.maximum(0.0, discriminant))
        # Rationalise the subtractive branch. This also covers a linear
        # ray equation when the projected tip circles are tangent within.
        entry = np.full_like(z, -np.inf)
        if side != 0.0:
            np.divide(h + q, side, out=entry, where=h >= 0.0)
        np.divide(k, q - h, out=entry, where=h < 0.0)
        f = (s + np.where(np.isfinite(entry), entry, 0.0) * dz) / scale
        # On this root entry - f*dz = q/scale >= 0. Testing that
        # identity a second time in floating point can lose a tangency.
        ok = (discriminant >= 0.0) & np.isfinite(entry)
        use = ok & (f > 0.0) & (f < 1.0) & (entry > z)
        step[use] = f[use]
        z[use] = entry[use]
    return z + oz, step


class Bark:
    """Front depth and material coordinates of pressure strokes.

    Points are (x, y, z, radius) in pixels with increasing z towards us.
    Integer screen coordinates denote pixel centres. Missing pixels carry
    depth -inf and stroke -1. Tangencies count as hits. Exact ties leave
    the first stroke visible. Supply a positive radius at each end.
    """

    def __init__(self, size, *, origin=(0, 0)):
        import numpy as np

        if (
            len(size) != 2
            or not all(isinstance(v, Integral) and not isinstance(v, bool) and v > 0 for v in size)
            or len(origin) != 2
            or not all(isinstance(v, Integral) and not isinstance(v, bool) for v in origin)
        ):
            raise ValueError("Supply two positive canvas dimensions and an integer origin")
        self.origin = tuple(map(int, origin))
        self.size = tuple(map(int, size))
        shape = self.size[::-1]
        self.depth = np.full(shape, -np.inf)
        self.stroke = np.full(shape, -1, np.int32)
        self.normal = np.zeros(shape + (3,))
        self.segment = np.zeros(shape, np.int32)
        self.fraction = np.zeros(shape)
        self.station = np.zeros(shape)
        self.radius = np.zeros(shape)
        self.lines = []

    @property
    def mask(self):
        return self.stroke >= 0

    def trace(self, points):
        """Add a polyline. Return its stroke index, even outside the canvas."""
        import numpy as np

        path = np.array(points, dtype=float)
        if (
            path.ndim != 2
            or path.shape[1] != 4
            or len(path) < 2
            or not np.isfinite(path).all()
            or np.any(path[:, 3] <= 0.0)
        ):
            raise ValueError("Give each of two or more finite xyz marks a positive radius")
        number = len(self.lines)
        path.setflags(write=False)
        self.lines.append(path)
        along = 0.0
        ox, oy = self.origin
        w, h = self.size
        for j, (a, b) in enumerate(zip(path, path[1:])):
            delta = b - a
            current = along
            length = float(np.linalg.norm(delta[:3]))
            along += length
            x0, y0 = np.maximum(np.ceil(np.minimum(a[:2] - a[3], b[:2] - b[3])), [ox, oy])
            x1, y1 = np.minimum(np.floor(np.maximum(a[:2] + a[3], b[:2] + b[3])), [ox + w - 1, oy + h - 1])
            if x1 < x0 or y1 < y0:
                continue
            x0, x1, y0, y1 = map(int, (x0, x1 + 1, y0, y1 + 1))
            window = np.s_[y0 - oy : y1 - oy, x0 - ox : x1 - ox]
            y, x = np.ogrid[y0:y1, x0:x1]
            z, t = _span(a, b, x, y)
            p, q = np.where(z > self.depth[window])
            if not len(p):
                continue
            u, v = q + x0, p + y0
            i = (v - oy, u - ox)
            f = t[p, q]
            front = z[p, q]
            cx, cy, cz, r = (a + delta * f[:, None]).T
            self.depth[i] = front
            self.stroke[i] = number
            self.normal[i] = np.column_stack([u - cx, v - cy, front - cz]) / r[:, None]
            self.segment[i] = j
            self.fraction[i] = f
            self.station[i] = current + length * f
            self.radius[i] = r
        return number

    def wrap(self, number, *, side=(0.0, 0.0, 1.0)):
        """Return distance, angle and tangent for the visible part of a path.

        The angle is measured from an initial side carried along the line
        by parallel transport. Coordinates index self.stroke == number in
        row-major order. Include the longitudinal component of each cap
        normal in the first coordinate, including on the rounded ends.
        """
        import numpy as np
        from .vertebra import Chain

        if not isinstance(number, Integral) or not 0 <= number < len(self.lines):
            raise ValueError("Select an existing path")
        nodes = self.lines[number][:, :3]
        delta = np.diff(nodes, axis=0)
        s = np.r_[0.0, np.cumsum(np.linalg.norm(delta, axis=1))]
        if np.any(np.diff(s) <= 0.0):
            raise ValueError("Use distinct consecutive centres to carry a ribbon")
        t = np.gradient(nodes, s, axis=0)
        frame = Chain(s, t, side=side)
        pix = self.stroke == number
        raw = self.station[pix]
        _, tangent, right, up = frame.frame(np.clip(raw, s[0], s[-1]))
        normal = self.normal[pix]

        def component(axis):
            return np.sum(normal * axis, axis=1)

        theta = np.arctan2(component(up), component(right))
        k = raw + component(tangent) * self.radius[pix]
        return k, theta, tangent
