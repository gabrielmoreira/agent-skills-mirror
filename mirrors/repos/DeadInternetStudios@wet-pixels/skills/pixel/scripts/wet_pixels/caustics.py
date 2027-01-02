"""Compile cyclic maps of refracted light at two receiving planes."""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, tau
from typing import Iterable


@dataclass(frozen=True)
class Swell:
    """One Fourier mode. x,y and laps close exactly on the tile and loop."""

    x: int
    y: int
    laps: int
    height: float
    phase: float = 0.0

    def __post_init__(self):
        if not all(type(v) is int for v in (self.x, self.y, self.laps)):
            raise ValueError("Counts must be integers for a seamless wave")
        if not (self.x or self.y) or not all(isfinite(a) for a in (self.height, self.phase)):
            raise ValueError("Use finite waves with a spatial direction")


def _flux(x, y, w, h, rays):
    """Splat the four parts of each bundle, including across both seams."""
    import numpy as np

    x = x - 0.5
    y = y - 0.5
    u, v = np.floor(x), np.floor(y)
    fx, fy = x - u, y - v
    # Fold unbounded hits into the tile before conversion to a pixel index.
    x0 = np.remainder(u, w).astype(np.int64)
    y0 = np.remainder(v, h).astype(np.int64)
    result = np.zeros(w * h)
    for dx, s in ((0, 1.0 - fx), (1, fx)):
        for dy, t in ((0, 1.0 - fy), (1, fy)):
            indices = (y0 + dy) % h * w + (x0 + dx) % w
            result += np.bincount(indices.ravel(), weights=(s * t).ravel(), minlength=w * h)
    return result.reshape(h, w) / (rays * rays)


def lens(size, waves: Iterable[Swell], progress, planes, *, rays=3, index=1.333, aspect=1.0):
    """Refract vertical rays at the moving interface into the lower medium.

    Closed periodic domain. progress turns, (width,height) pixels. Each pixel
    spans one unit in x and aspect units in y. Planes are positive depths from
    the mean waterline. Each receives one unit per pixel on average. Also return
    the two slopes of the transmitted ray averaged per surface pixel, in physical
    units per unit depth. No screen-space edge fade, smoothing or normalization.
    """
    import numpy as np

    w, h = size
    if not all(type(v) is int and v > 0 for v in (w, h, rays)):
        raise ValueError("Use positive integer dimensions and rays per axis")
    if w * h * rays * rays > 4194304:
        raise ValueError("Use at most 2^22 rays per lens")
    waves = tuple(waves)
    planes = tuple(planes)
    if not all(isfinite(v) for v in (progress, index, aspect, *planes)) or index < 1 or aspect <= 0:
        raise ValueError("Check clock, refractive index and pixel aspect")
    if not planes or min(planes) <= sum(abs(v.height) for v in waves):
        raise ValueError("The receiving floor must be below the troughs")
    x = (np.arange(w * rays)[None, :] + 0.5) / rays
    y = (np.arange(h * rays)[:, None] + 0.5) / rays
    surface = np.zeros((h * rays, w * rays))
    gx = np.zeros_like(surface)
    gy = np.zeros_like(surface)
    for v in waves:
        angle = tau * (v.x / w * x + v.y / h * y - v.laps * (progress % 1.0)) + v.phase
        surface += v.height * np.cos(angle)
        dq = -tau * v.height * np.sin(angle)
        gx += dq * (v.x / w)
        gy += dq * (v.y / (h * aspect))
    eta = 1.0 / index
    cosine = 1.0 / np.sqrt(1.0 + gx * gx + gy * gy)
    normal = cosine * (np.sqrt(1.0 - eta * eta * (1.0 - cosine * cosine)) - eta * cosine)
    scale = normal / (eta + normal)
    sx = gx * scale
    sy = gy * scale
    light = []
    for depth in planes:
        path = surface + depth
        light.append(_flux(x + sx * path, y + sy * path / aspect, w, h, rays))

    def mean(a):
        return a.reshape(h, rays, w, rays).mean(axis=(1, 3))

    return light, (mean(sx), mean(sy))


def tile(size, waves, progress, planes, **options):
    """Raw RGBA sheet sample. R and G are light scaled by 64 at two depths.

    B and A hold signed slopes with scale 256 and bias 128. Saturate excess
    energy only after all ray contributions have been summed.
    """
    import numpy as np
    from PIL import Image

    if len(planes) != 2:
        raise ValueError("Choose two water depths")
    (lo, hi), (x, y) = lens(size, waves, progress, planes, **options)
    packed = np.stack((lo * 64, hi * 64, 128 + x * 256, 128 + y * 256), axis=-1)
    return Image.fromarray(np.rint(packed).clip(0, 255).astype(np.uint8))
