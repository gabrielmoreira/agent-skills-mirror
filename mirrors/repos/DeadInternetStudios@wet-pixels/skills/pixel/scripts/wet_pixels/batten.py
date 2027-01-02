"""Inextensible ribbons of cloth sewn between two moving supports.

Each warp thread is a planar chain of equal stitches. Its artist controls
are a wind direction and a short bending profile. Find the amplitude that
fits the chord, then rotate the entire tangent fan to hit the second pin.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Cloth:
    points: object
    tangents: object
    amplitude: object


def stretch(a, b, length, normal, *, profile=(1.0,), segments=14):
    """Solve a batch of pinned strips, returning (..., segments+1, 3).

    Profile coefficients multiply cosines of the material coordinate along
    each strip. A scalar bend, an S-crease and a three-fold wrinkle use the
    first three harmonics. Length is the total unstrained thread length.
    Broadcast leading dimensions to lay a panel in one call. No integration
    history is needed. A thread pulled past its limits is an authoring error.
    """
    import numpy as np

    if type(segments) is not int or not 2 <= segments <= 256:
        raise ValueError("Use 2 to 256 cloth segments")
    start, end, wind, shape = [np.asarray(q, dtype=np.float64) for q in (a, b, normal, profile)]
    rest = np.asarray(length, dtype=np.float64)
    if any(v.ndim < 1 or v.shape[-1] != 3 for v in (start, end, wind)):
        raise ValueError("Start, end, and direction need xyz components")
    if shape.ndim < 1 or not 1 <= shape.shape[-1] < segments:
        raise ValueError("Choose fewer profile harmonics than segments")
    if not all(np.isfinite(v).all() for v in (start, end, wind, shape, rest)) or np.any(rest <= 0.0):
        raise ValueError("Supply finite cloth measurements and positive lengths")
    dims = np.broadcast_shapes(
        start.shape[:-1], end.shape[:-1], wind.shape[:-1], rest.shape, shape.shape[:-1]
    )
    if np.prod(dims, dtype=object) * segments > 2**22:
        raise ValueError("Subdivide the fabric")
    axis = end - start
    dist = np.linalg.norm(axis, axis=-1)
    if np.any(dist <= 1.0e-12) or np.any(dist > rest * (1.0 + 1.0e-12)):
        raise ValueError("Distinct support points must be in reach")
    u = axis / dist[..., None]
    aside = wind - u * np.sum(wind * u, axis=-1, keepdims=True)
    projection = np.linalg.norm(aside, axis=-1, keepdims=True)
    if np.any(projection <= 1.0e-12):
        raise ValueError("Wind must have a component across the thread")
    v = aside / projection
    knots = (np.arange(segments) + 0.5) * np.pi / segments
    series = np.cos(np.arange(1, shape.shape[-1] + 1)[:, None] * knots[None, :])
    curve = np.einsum("...k,kn->...n", shape, series)
    small = curve.min(axis=-1, keepdims=True)
    span = curve.max(axis=-1, keepdims=True) - small
    if np.any(span < 1.0e-12):
        raise ValueError("Use at least one bending component")
    turn = (curve - small) / span - 0.5

    # Squared chord length is the mean over pairs of cos(alpha_i-alpha_j).
    # All angle differences stay within pi, so there is exactly one root.
    target = np.broadcast_to(np.minimum(1.0, dist / rest), dims)
    low = np.zeros(dims)
    high = np.full(dims, np.pi)

    def chord(a):
        angle = a[..., None] * turn
        return np.hypot(np.mean(np.cos(angle), axis=-1), np.mean(np.sin(angle), axis=-1))

    if np.any(chord(high) > target + 1.0e-12):
        raise ValueError("Too much ease for this bend profile")
    for _ in range(38):
        mid = (low + high) * 0.5
        keep = chord(mid) > target
        low = np.where(keep, mid, low)
        high = np.where(keep, high, mid)
    amount = np.where(target >= 1.0 - 1.0e-14, 0.0, (low + high) * 0.5)
    raw = amount[..., None] * turn
    mean = np.arctan2(np.sum(np.sin(raw), axis=-1), np.sum(np.cos(raw), axis=-1))
    angle = raw - mean[..., None]
    direction = u[..., None, :] * np.cos(angle)[..., None] + v[..., None, :] * np.sin(angle)[..., None]
    start = np.broadcast_to(start, dims + (3,))
    walk = start[..., None, :] + np.cumsum(direction * (rest[..., None, None] / segments), axis=-2)
    result = np.concatenate((start[..., None, :], walk), axis=-2)
    result[..., -1, :] = end
    return Cloth(result, direction, amount)
