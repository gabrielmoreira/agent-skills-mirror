"""Gather light from every emitting pixel on a held drawing.

Each pixel radiates toward the receiver plane a few drawing pixels below.
Keep three angular moments instead of first blurring a light mask. That
lets a one-pixel silhouette catch the facing part of a moving source.
Nothing resizes or blurs the actual paint. A painter chooses the ramp
and how many light levels to keep after calling field.on(mask).
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, pi
from numbers import Real, Integral
from functools import lru_cache


def _positive(value, allow_zero=False):
    if (
        not isinstance(value, Real)
        or isinstance(value, bool)
        or not isfinite(value)
        or value < 0
        or (not value and not allow_zero)
    ):
        raise ValueError("Check finite height or edge weight")
    return float(value)


def _plane(data):
    import numpy as np

    field = np.asarray(data)
    if (
        field.ndim != 2
        or field.dtype.kind not in "buif"
        or min(field.shape) < 1
        or max(field.shape) > 4096
        or not np.isfinite(field).all()
        or np.min(field) < 0
    ):
        raise ValueError("Supply a finite nonnegative 2D plane")
    return field.astype(float, copy=False)


@lru_cache(maxsize=6)
def _filter(width, height, z, radius):
    import numpy as np

    y, x = np.ogrid[-radius : radius + 1, -radius : radius + 1]
    d = x * x + y * y
    # Hemispherical point emitters. Taper both value and slope to zero.
    w = np.maximum(0.0, 1 - d / (radius * radius)) ** 2 / (2 * pi * (d + z * z) ** 1.5)
    kernel = np.zeros((3, height, width))
    # The kernel is indexed by receiver minus source. The incident
    # direction is its negative on screen. Positive Z faces the light.
    kernel[:, y % height, x % width] = np.stack((-x * w, -y * w, z * w))
    return np.fft.rfft2(kernel, axes=(-2, -1))


@dataclass(frozen=True)
class Field:
    east: object
    south: object
    face: object

    def on(self, mask, *, slope=2.5):
        """Scalar directional exposure on an unlit silhouette.

        mask is a 2D coverage plane in [0,1]. An isolated point faces
        forward. At an edge, opposite visible neighbors determine the
        normal. Interior pixels face forward. Empty pixels return zero.
        The approximation is a clamped first angular moment. It does not
        cast shadows between separate objects.
        """
        import numpy as np

        a = _plane(mask)
        if a.shape != self.face.shape or np.max(a) > 1:
            raise ValueError("Use matching coverage in zero to one")
        s = _positive(slope, allow_zero=True)
        b = np.pad(a, 1)
        x = s * (b[1:-1, :-2] - b[1:-1, 2:])
        y = s * (b[:-2, 1:-1] - b[2:, 1:-1])
        cos = (self.face + x * self.east + y * self.south) / np.sqrt(1 + x * x + y * y)
        return np.maximum(cos, 0.0) * a


def gather(source, *, height=3.0, radius=24):
    """Sum scalar light from a painted emission plane by linear convolution.

    Provide intensity per pixel, in arbitrary nonnegative units. Light
    height is measured in drawing pixels and must be at least 1/16.
    Radius gives the cutoff in the receiving plane. No edge wrapping.
    """
    import numpy as np

    if isinstance(radius, bool) or not isinstance(radius, Integral) or not 1 <= radius <= 512:
        raise ValueError("Use a radius of 1 to 512 pixels")
    radius = int(radius)
    z = _positive(height)
    if not 0.0625 <= z <= 4096:
        raise ValueError("Use height from 1/16 to 4096 pixels")
    a = _plane(source)
    h, w = a.shape
    rows, cols = h + 2 * radius, w + 2 * radius
    if rows * cols > 1048576:
        raise ValueError("Use a smaller patch with a border of radius pixels")
    plan = _filter(cols, rows, z, radius)
    light = np.fft.rfft2(a, s=(rows, cols), axes=(-2, -1))
    planes = np.fft.irfft2(plan * light, s=(rows, cols), axes=(-2, -1))[:, :h, :w].copy()
    # Suppress only numerical residue. Do not quantize dim real sources.
    e = np.max(a) * np.finfo(float).eps * 32 / (z * z)
    planes[np.abs(planes) < e] = 0
    np.maximum(planes[2], 0.0, out=planes[2])
    if not np.isfinite(planes).all():
        raise ValueError("Reduce source intensity")
    return Field(*planes)
