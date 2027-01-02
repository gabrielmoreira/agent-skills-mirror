"""Grow a coil from successive expanded copies of an aperture.

Measurements use the aperture itself as the last section. At pitch zero
the outside of the previous turn and inside of the next touch at every
azimuth. The same guide is useful for nacre, volutes and a fern unfurling.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, log, tanh, tau


@dataclass(frozen=True)
class Coil:
    """Self-similar tube in local xyz.

    Radius is the distance from the growth axis to the centre of the mouth.
    Expansion is a ratio per complete turn. Breadth stretches the section
    parallel to the axis. Pitch is axial advance in units of radial growth.
    """

    radius: float
    expansion: float = 2.85
    breadth: float = 1.0
    pitch: float = 0.0

    def __post_init__(self):
        if not all(
            isinstance(v, (float, int)) and not isinstance(v, bool) and isfinite(v)
            for v in (self.radius, self.expansion, self.breadth, self.pitch)
        ):
            raise ValueError("Use finite dimensions")
        if self.radius <= 0.0 or self.expansion <= 1.0 or self.breadth <= 0.0:
            raise ValueError("Use positive radii and an expansion greater than one")

    @property
    def width(self):
        """Half-width of the mouth for adjacent turns to meet."""
        return self.radius * tanh(0.5 * log(self.expansion))

    def at(self, age, around, *, scale=1.0, camber=0.0):
        """Sample local xyz. Both angles are radians and may be NumPy arrays.

        Age is zero at the mouth, positive towards earlier turns. Around
        starts on the outer ridge and increases towards positive z. Scale
        expands or pinches the wall about its moving centre. Camber displaces
        the surface along its winding tangent in local mouth radii.
        """
        import numpy as np

        a, p, k, h = np.broadcast_arrays(
            *[np.asarray(v, dtype=float) for v in (age, around, scale, camber)]
        )
        if not all(np.isfinite(v).all() for v in (a, p, k, h)) or np.any(a < 0.0) or np.any(k < 0.0):
            raise ValueError("Use finite angles and nonnegative ages and scales")
        growth = np.exp(-a * (log(self.expansion) / tau))
        width = self.width * growth
        radius = growth * self.radius
        edge = radius + width * k * np.cos(p)
        slip = width * h
        x = np.cos(a) * edge + np.sin(a) * slip
        y = -np.sin(a) * edge + np.cos(a) * slip
        z = self.pitch * (radius - self.radius) + width * self.breadth * k * np.sin(p)
        points = np.stack((x, y, z), axis=-1)
        if not np.all(np.isfinite(points)):
            raise ValueError("Surface outside working precision")
        return points


def normals(surface, *, closed=True):
    """Outward unit normals on an age by angle grid.

    A closed grid includes both 0 and 2π columns. Average derivatives over
    the duplicated seam. At a pinched singularity the returned normal is zero.
    """
    import numpy as np

    v = np.asarray(surface, dtype=float)
    if (
        v.ndim != 3
        or v.shape[-1] != 3
        or v.shape[0] < 2
        or v.shape[1] < (4 if closed else 2)
        or not np.isfinite(v).all()
    ):
        raise ValueError("Use a rectangular grid of finite xyz points")
    if closed and not np.allclose(v[:, 0], v[:, -1], rtol=1.0e-10, atol=1.0e-9):
        raise ValueError("The closing column must repeat the opening column")
    if np.max(np.abs(v)) > 1.0e300:
        v = v * 0.25
    across = np.gradient(v, axis=1)
    if closed:
        across[:, 0] = across[:, -1] = 0.5 * (v[:, 1] - v[:, -2])
    along = np.gradient(v, axis=0)

    # Normalize tangents before multiplying. The orientation should not
    # depend on whether the artist measured in tiny or enormous units.
    def unit_span(tangent):
        scale = np.max(np.abs(tangent), axis=-1, keepdims=True)
        return np.divide(tangent, scale, out=np.zeros_like(tangent), where=scale > 0.0)

    n = np.cross(unit_span(across), unit_span(along))
    length = np.hypot.reduce(n, axis=-1, keepdims=True)
    return np.divide(n, length, out=np.zeros_like(n), where=length > 0.0)
