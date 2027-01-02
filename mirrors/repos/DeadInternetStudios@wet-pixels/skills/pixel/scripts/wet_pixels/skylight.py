"""Cosine-weighted sky exposure of a relief, measured along each horizon.

Depth increases toward the eye, empty pixels have depth -inf. The angular
integral is analytic along each meridian so a sloping plane gets white sky
light regardless of how steep it is. This is a local, single-view estimate.
"""

from __future__ import annotations

from math import cos, sin, tau
from numbers import Integral, Real


def _positive(value):
    from math import isfinite

    return isinstance(value, Real) and not isinstance(value, bool) and isfinite(value) and value > 0.0


def _shape(depth):
    import numpy as np

    field = np.asarray(depth, dtype=float)
    if field.ndim != 2 or not field.size or np.isnan(field).any() or np.isposinf(field).any():
        raise ValueError("Supply a finite depth map, using -inf for gaps")
    return field


def _ranges(radius):
    # Stay on adjacent pixels close to the origin and spend progressively
    # fewer samples on far silhouettes. Always include the outer limit.
    import numpy as np

    if not _positive(radius):
        raise ValueError("Choose a positive finite sampling radius")
    taps = []
    d = 1.0
    while d < float(radius):
        taps.append(d)
        d += max(1.0, 0.165 * d)
    return np.array([*taps, float(radius)])


def _ray(field, y, x, u, v, taps, bias, tangent=None):
    import numpy as np

    h, w = field.shape
    origin = field[y, x] + bias
    view = np.full(len(y), -np.inf)
    prev = (0, 0)
    for t in taps:
        dx = round(t * u)
        dy = round(t * v)
        if (dx, dy) == prev:
            continue
        prev = (dx, dy)
        a, b = x + dx, y + dy
        hit = (a >= 0) & (a < w) & (b >= 0) & (b < h)
        if not hit.any():
            break
        dist = (dx * dx + dy * dy) ** 0.5
        slope = (field[b[hit], a[hit]] - origin[hit]) / dist
        if tangent is not None:
            # Parallel-transport the slope from the actual pixel back to
            # this meridian in the tangent plane of the receiving pixel.
            # Otherwise a plane can shadow itself near a steep silhouette.
            tx, ty = tangent
            slope += tx[hit] * (dx / dist - u) + ty[hit] * (dy / dist - v)
        view[hit] = np.maximum(view[hit], slope)
    return view


def _weight(k, h, s):
    import numpy as np

    level = np.arctan(s)
    return k * (0.25 * np.pi - 0.5 * level - 0.25 * np.sin(2.0 * level)) + 0.5 * h * np.cos(level) ** 2


def sky(depth, normals, *, radius=32.0, directions=18, bias=0.4):
    """Fraction of visible diffuse sky. Background is zero.

    Normals face towards the camera or sideways. A small depth bias
    suppresses self-shadowing on integer stair steps. Each discrete ray
    uses its actual offset in the tangent of the elevation.
    """
    import numpy as np

    field = _shape(depth)
    if (
        isinstance(directions, bool)
        or not isinstance(directions, Integral)
        or not 4 <= directions <= 2048
        or not _positive(bias)
        and bias != 0.0
    ):
        raise ValueError("Supply 4 to 2048 meridians and a nonnegative bias")
    n = np.asarray(normals, dtype=float)
    if n.shape != (*field.shape, 3):
        raise ValueError("Supply xyz normals matching the depth map")
    taps = _ranges(radius)
    y, x = np.where(np.isfinite(field))
    surface = n[y, x]
    span = np.max(abs(surface), axis=1)
    if np.any(span == 0.0) or not np.isfinite(surface).all() or np.any(surface[:, 2] < -1.0e-10):
        raise ValueError("Supply finite nonzero front normals at every occupied pixel")
    nx, ny, nz = (surface / span[:, None]).T
    nz = np.maximum(0.0, nz)
    total = np.zeros(len(y))
    full = total.copy()
    tangent = (
        np.divide(nx, nz, out=np.zeros_like(nx), where=nz > 1.0e-10),
        np.divide(ny, nz, out=np.zeros_like(ny), where=nz > 1.0e-10),
    )
    for i in range(directions):
        u, v = cos(i * tau / directions), sin(i * tau / directions)
        k = u * nx + v * ny
        edge = -k / np.maximum(nz, 1.0e-20)
        line = _ray(field, y, x, u, v, taps, bias, tangent)
        total += _weight(k, nz, np.maximum(edge, line))
        full += _weight(k, nz, edge)
    out = np.zeros(field.shape)
    out[y, x] = np.clip(total / full, 0.0, 1.0)
    return out


def cast(depth, direction, *, radius=54.0, bias=0.4):
    """True for pixels that see the specified key light over the depth map."""
    import numpy as np

    field = _shape(depth)
    a = np.asarray(direction, dtype=float)
    if a.shape != (3,) or not np.isfinite(a).all() or not np.any(a) or not _positive(bias) and bias != 0.0:
        raise ValueError("Give a finite light direction and a nonnegative bias")
    taps = _ranges(radius)
    y, x = np.where(np.isfinite(field))
    result = np.zeros(field.shape, dtype=bool)
    a = a / np.max(abs(a))
    d = np.hypot(*a[:2])
    if not d:
        result[y, x] = a[2] > 0.0
    else:
        views = _ray(field, y, x, a[0] / d, a[1] / d, taps, bias)
        result[y, x] = views <= a[2] / d
    return result
