"""Measure a free surface on a drawing grid from projected parcels.

The artist chooses the ink. The measurements retain subpixel depth and
orientation for contact, refraction and occlusion by painted solids.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Surface:
    depth: object
    normal: object
    thickness: object
    peak: object

    @property
    def covered(self):
        import numpy as np

        return np.isfinite(self.depth)


def _smooth(v, axis):
    """Apply a unit-area tent. The working box includes an empty margin."""
    import numpy as np

    g = np.swapaxes(v, 0, axis)
    q = np.empty_like(g)
    q[0] = 0.0
    q[-1] = 0.0
    q[1:-1] = g[:-2] * 0.25 + g[2:] * 0.25 + g[1:-1] * 0.5
    return np.swapaxes(q, axis, 0)


def surface(size, points, volume, *, level=0.21, passes=1) -> Surface:
    """Reconstruct a front surface from a cloud of (x, y, depth) points.

    Supply coordinates in native pixel units. Depth increases toward the
    eye. Integer x and y address pixel centres. volume in cubic pixels is
    either a single positive value or a value per point. Spread it linearly
    onto a unit grid, then blur with passes unit-area binomial tents.
    level is the minimum volume fraction at a surface. Requires NumPy.

    depth is the foremost crossing, or -inf. normal points out of the fluid
    in the same three axes, zero off the surface. thickness is the complete
    column integral including sub-threshold mist and any hidden sheets.
    peak is the highest volume fraction along the ray. Values above 1 are
    retained. Only the returned arrays are cropped to the canvas.
    """
    import numpy as np

    w, h = size
    if not all(type(v) is int and v > 0 for v in (w, h)) or w * h > 4194304:
        raise ValueError("Choose a positive integer canvas with at most 2^22 pixels")
    if type(passes) is not int or not 1 <= passes <= 8 or not isfinite(level) or level <= 0.0:
        raise ValueError("Use 1 to 8 smoothing passes and a positive finite level")
    points = np.asarray(points, dtype=float)
    if points.ndim != 2 or points.shape[1] != 3 or not np.isfinite(points).all():
        raise ValueError("Give each parcel finite coordinates in three axes")
    volume = np.asarray(volume, dtype=float)
    if not np.isfinite(volume).all() or np.any(volume <= 0.0):
        raise ValueError("Positive finite parcel volumes required")
    amounts = np.broadcast_to(volume, (len(points),))
    reach = passes + 2
    visible = ((points[:, :2] >= -reach) & (points[:, :2] < (w + reach, h + reach))).all(axis=1)
    p = points[visible]
    amounts = amounts[visible]
    depth = np.full((h, w), -np.inf)
    normal = np.zeros((h, w, 3))
    thickness = np.zeros((h, w))
    peak = np.zeros_like(thickness)
    result = Surface(depth, normal, thickness, peak)
    if not len(p):
        return result

    # Allocate only the occupied bounding volume with a filter apron.
    if np.max(abs(p[:, 2])) > 1.0e9:
        raise ValueError("Bring the fluid nearer the drawing plane")
    low = np.floor(p.min(axis=0)).astype(np.intp) - reach
    high = np.floor(p.max(axis=0)).astype(np.intp) + reach + 2
    sx, sy, sz = map(int, high - low)
    if sx * sy * sz > 16777216:
        raise ValueError("Subdivide the cloud. The occupied box exceeds 2^24 voxels")
    pos = p - low
    base = np.floor(pos).astype(np.intp)
    frac = pos - base
    lattice = np.zeros((sy, sx, sz))
    stride = np.array([sz, sx * sz, 1])
    address = base @ stride
    with np.errstate(over="ignore"):
        for bit in np.indices((2, 2, 2)).reshape(3, -1).T:
            weight = amounts * np.where(bit, frac, 1.0 - frac).prod(axis=1)
            np.add.at(lattice.ravel(), address + bit @ stride, weight)
    if not np.isfinite(lattice).all():
        raise ValueError("Unrepresentable parcel concentration")
    for _ in range(passes):
        for axis in (2, 1, 0):
            lattice = _smooth(lattice, axis)
    lx, ly, lz = low
    dst = np.s_[max(0, ly) : min(h, high[1]), max(0, lx) : min(w, high[0])]
    src = np.s_[max(0, -ly) : min(sy, h - ly), max(0, -lx) : min(sx, w - lx)]
    patch = lattice[src]
    with np.errstate(over="ignore"):
        thickness[dst] = patch.sum(axis=-1)
    if not np.isfinite(thickness).all():
        raise ValueError("Unrepresentable column thickness")
    peak[dst] = patch.max(axis=-1)
    y, x = np.nonzero(peak >= level)
    if not len(x):
        return result
    u, v = x - lx, y - ly
    z = sz - 1 - np.argmax(lattice[v, u, ::-1] >= level, axis=-1)

    def density(dx, dy, dz):
        return lattice[v + dy, u + dx, z + dz]

    d0, d1 = density(0, 0, 0), density(0, 0, 1)
    k = (d0 - level) / (d0 - d1)
    depth[y, x] = lz + z + k

    def side(dx, dy):
        return (1.0 - k) * density(dx, dy, 0) + k * density(dx, dy, 1)

    gx = 0.5 * (side(-1, 0) - side(1, 0))
    gy = 0.5 * (side(0, -1) - side(0, 1))
    n = np.stack((gx, gy, d0 - d1), axis=1)
    normal[y, x] = n / np.hypot(np.hypot(gx, gy), d0 - d1)[:, None]
    return result
