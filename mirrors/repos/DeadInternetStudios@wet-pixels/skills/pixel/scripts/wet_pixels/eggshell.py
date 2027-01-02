"""Attach marks to a turning ellipsoid in an orthographic painting.

A shell is a reusable curved support for a brush stroke or a landmark. It
can be sampled from the material side, or by casting rays from the pixel
lattice. Angles are radians. The axes are right, down and toward the eye.
Positive yaw looks right, pitch looks down, roll leans to screen right.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, sin


@dataclass(frozen=True)
class Surface:
    hit: object
    point: object
    normal: object
    longitude: object
    latitude: object
    unit: object


class Shell:
    """Triaxial shell. Radius and centre remain fixed in material space."""

    def __init__(self, radii, *, center=(0.0, 0.0, 0.0), yaw=0.0, pitch=0.0, roll=0.0):
        import numpy as np

        def triple(v):
            a = np.array(v, dtype=float)
            if a.shape != (3,) or not np.isfinite(a).all():
                raise ValueError("Provide three finite coordinates")
            return a

        self.radii = triple(radii)
        if np.any(self.radii <= 0):
            raise ValueError("Radii must be positive")
        self.center = triple(center)
        ax, ay, az = triple((pitch, yaw, roll))
        x = [[1, 0, 0], [0, cos(ax), sin(ax)], [0, -sin(ax), cos(ax)]]
        y = [[cos(ay), 0, sin(ay)], [0, 1, 0], [-sin(ay), 0, cos(ay)]]
        z = [[cos(az), -sin(az), 0], [sin(az), cos(az), 0], [0, 0, 1]]
        self.axes = np.asarray(z) @ x @ y
        self.direct = self.axes * self.radii
        self.inverse = self.axes / self.radii

    def _chart(self, p, n, hit, unit):
        import numpy as np

        x, y, z = np.moveaxis(unit, -1, 0)
        return Surface(hit, p, n, np.arctan2(x, z), np.arctan2(y, np.hypot(x, z)), unit)

    def at(self, longitude, latitude, rise=0.0):
        """Project material points. Rise along the outward normal, hit on front faces."""
        import numpy as np

        lon, lat, up = np.broadcast_arrays(
            *(np.asarray(k, dtype=float) for k in (longitude, latitude, rise))
        )
        if not all(np.isfinite(k).all() for k in (lon, lat, up)):
            raise ValueError("Finite coordinates required")
        unit = np.stack((np.sin(lon) * np.cos(lat), np.sin(lat), np.cos(lon) * np.cos(lat)), axis=-1)
        normal = unit @ self.inverse.T
        normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
        point = self.center + unit @ self.direct.T + up[..., None] * normal
        return self._chart(point, normal, normal[..., 2] >= -1.0e-14, unit)

    def trace(self, x, y):
        """Nearest surface on the given screen rays. Test hit before using a sample."""
        import numpy as np

        x, y = np.broadcast_arrays(np.asarray(x, dtype=float), np.asarray(y, dtype=float))
        if not (np.all(np.isfinite(x)) and np.all(np.isfinite(y))):
            raise ValueError("Finite coordinates required")
        xy = np.stack((x - self.center[0], y - self.center[1]), axis=-1)
        p = xy @ self.inverse[:2]
        v = self.inverse[2]
        vv = np.dot(v, v)
        near = -(p @ v) / vv
        base = p + near[..., None] * v
        h = 1.0 - np.sum(base * base, axis=-1)
        dist = np.sqrt(np.maximum(0.0, h) / vv)
        unit = base + dist[..., None] * v
        normal = unit @ self.inverse.T
        normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
        point = np.stack((x, y, near + dist + self.center[2]), axis=-1)
        return self._chart(point, normal, h >= -1.0e-13, unit)
