"""Recover visible surface coordinates on an integer drawing grid.

The mesh carries measurements. An artist assigns pigment *after* visibility,
so two material addresses never get averaged at a turn or silhouette.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Sample:
    face: object
    weight: object
    depth: object
    barycentric: object

    def attribute(self, values, triangles, *, empty=0.0):
        """Interpolate scalar or vector measurements at visible surface points."""
        import numpy as np

        faces = np.asarray(triangles)
        data = np.asarray(values, dtype=np.float64)
        if (
            data.ndim not in (1, 2)
            or faces.ndim != 2
            or faces.shape[1] != 3
            or faces.dtype.kind not in "ui"
        ):
            raise ValueError("Provide vertex attributes and indexed triangles")
        good = self.face >= 0
        if not np.any(good) or faces.size == 0:
            if good.any():
                raise ValueError("Missing triangles")
            return np.full(self.face.shape + data.shape[1:], empty, dtype=float)
        if self.face.max() >= len(faces) or faces.min() < 0 or faces.max() >= len(data):
            raise ValueError("A face references an unknown vertex")
        out = np.full(self.face.shape + data.shape[1:], empty, dtype=float)
        v = data[faces[self.face[good]]]
        w = self.barycentric[good]
        out[good] = (w * v).sum(axis=1) if data.ndim == 1 else (w[:, :, None] * v).sum(axis=1)
        return out


def grid(rows, columns, *, start=0):
    """Two triangles per quad. Alternate the diagonal along the strip."""
    import numpy as np

    if not all(type(v) is int for v in (rows, columns, start)) or min(rows, columns) < 2 or start < 0:
        raise ValueError("Use a rectangular grid with at least two rows and columns")
    if rows * columns > 2097152:
        raise ValueError("Subdivide this mesh")
    y, x = np.mgrid[: rows - 1, : columns - 1]
    a = y * columns + x + start
    b = a + 1
    c = a + columns
    d = c + 1
    f = np.stack([a, b, d, a, d, c], axis=-1)
    g = np.stack([a, b, c, b, d, c], axis=-1)
    return np.where(((x + y) % 2 == 0)[..., None], f, g).reshape(-1, 3)


def sample(size, positions, triangles, *, probes=True):
    """Double-sided orthographic visibility. Positive z points at the artist.

    Pixel centres are integers. The centre probe carries weight 2. Four
    optional cardinal witnesses add 1 each. Keep a single continuous surface
    point per pixel, preferring the centre when covered, then the nearest
    witness. Exact depth ties favor the later face. Uncovered sites have
    face -1, weight 0, depth -inf and zero barycentrics.
    """
    import numpy as np

    w, h = size
    if not all(type(v) is int and v > 0 for v in (w, h)) or w * h > 4194304:
        raise ValueError("Use a positive integer canvas with at most 2^22 pixels")
    p = np.asarray(positions, dtype=np.float64)
    tri = np.asarray(triangles)
    if p.ndim != 2 or p.shape[1] != 3 or not np.isfinite(p).all():
        raise ValueError("Provide finite xyz triples")
    if (
        tri.ndim != 2
        or tri.shape[1] != 3
        or tri.dtype.kind not in "ui"
        or (len(tri) and (tri.min() < 0 or tri.max() >= len(p)))
    ):
        raise ValueError("Expected triangle indices into the vertices")
    if p.size and np.max(np.abs(p)) > 1.0e9:
        raise ValueError("Move the mesh closer to the canvas")
    offsets = [(0.0, 0.0)]
    if probes:
        offsets.extend([(0.34, 0.0), (-0.34, 0.0), (0.0, 0.34), (0.0, -0.34)])
    number = w * h
    nprobe = len(offsets)
    z = np.full((nprobe, number), -np.inf)
    ids = np.full((nprobe, number), -1, dtype=np.int32)
    weights = np.zeros((nprobe, number, 3))
    # Bound temporary storage even for many overlapping layers.
    patch = p[tri]
    lo = np.maximum([0, 0], np.ceil(patch[:, :, :2].min(axis=1) - 0.34).astype(np.int64))
    hi = np.minimum([w - 1, h - 1], np.floor(patch[:, :, :2].max(axis=1) + 0.34).astype(np.int64))
    extent = np.maximum(0, hi + 1 - lo)
    area = extent[:, 0] * extent[:, 1]
    dense = np.flatnonzero(area)
    if len(dense):
        prefix = area[dense].cumsum()
        begin = 0
        while begin < len(dense):
            base = prefix[begin - 1] if begin else 0
            end = max(begin + 1, int(np.searchsorted(prefix, base + 262144, side="right")))
            faces = dense[begin:end]
            n = area[faces]
            owner = np.repeat(faces, n)
            slot = np.arange(len(owner)) - np.repeat(n.cumsum() - n, n)
            x = lo[owner, 0] + slot % extent[owner, 0]
            y = lo[owner, 1] + slot // extent[owner, 0]
            at = y * w + x
            a, b, c = np.swapaxes(patch[owner], 0, 1)
            u = b - a
            v = c - a
            denominator = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
            valid = np.abs(denominator) > 1.0e-10
            inv = 1.0 / np.where(valid, denominator, 1.0)
            for k, (dx, dy) in enumerate(offsets):
                left = x + dx - a[:, 0]
                top = y + dy - a[:, 1]
                s = (left * v[:, 1] - top * v[:, 0]) * inv
                t = (top * u[:, 0] - left * u[:, 1]) * inv
                good = valid & (s >= -1.0e-8) & (t >= -1.0e-8) & (s + t <= 1.0 + 1.0e-8)
                here = at[good]
                distance = a[good, 2] + u[good, 2] * s[good] + v[good, 2] * t[good]
                np.maximum.at(z[k], here, distance)
                new = good & (a[:, 2] + u[:, 2] * s + v[:, 2] * t >= z[k, at])
                np.maximum.at(ids[k], at[new], owner[new])
                best = new & (ids[k, at] == owner)
                weights[k, at[best]] = np.stack([1.0 - s[best] - t[best], s[best], t[best]], axis=1)
            begin = end
    seen = ids >= 0
    cover = seen.sum(axis=0).astype(np.uint8) + seen[0]
    k = np.where(seen[0], 0, z.argmax(axis=0))
    j = np.arange(number)
    return Sample(
        ids[k, j].reshape(h, w), cover.reshape(h, w), z[k, j].reshape(h, w), weights[k, j].reshape(h, w, 3)
    )
