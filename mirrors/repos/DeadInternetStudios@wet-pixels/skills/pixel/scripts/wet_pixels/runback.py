"""Water retained on a moving triangulated sheet between dips.

A thin-film approximation in the accelerating material frame. Flow travels
down the edges with cubic mobility. A local limiter ensures the sum of all
outgoing fluxes fits the donor's available water. At the boundary, tangent
flow can run right off the sheet. Normal acceleration can strip both faces.
The state stores *volume*, even when the mesh area is changing.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from numbers import Real


@dataclass(frozen=True)
class Drainage:
    """One row per sample. Bath exchange is signed, release is nonnegative.

    The state at i is after the exchange and release in row i. The first
    row records the initial dip and nothing else. Velocity is the sheet's
    world velocity, for the ballistic continuation of a released parcel.
    """

    volume: object
    area: object
    exchange: object
    release: object
    velocity: object

    @property
    def thickness(self):
        return self.volume / self.area


def _positive(v):
    return isinstance(v, Real) and not isinstance(v, bool) and isfinite(v) and v > 0.0


def _length(u):
    import numpy as np

    return np.sqrt(np.sum(u * u, axis=-1))


def _topology(faces, count):
    import numpy as np

    pairs = np.column_stack((faces.ravel(), np.roll(faces, -1, axis=1).ravel()))
    ordered = np.sort(pairs, axis=1)
    edges, first, where, uses = np.unique(
        ordered, axis=0, return_index=True, return_inverse=True, return_counts=True
    )
    orientation = np.where(pairs[:, 0] < pairs[:, 1], 1.0, -1.0)
    if np.any(uses > 2) or np.any(np.abs(np.bincount(where.ravel(), weights=orientation)) > 1.0):
        raise ValueError("Use a two-sided sheet with consistent triangle winding")
    if len(np.unique(edges)) != count or np.any(edges[:, 0] == edges[:, 1]):
        raise ValueError("Include each sample point in a nondegenerate face")
    boundary = uses == 1
    return edges.T, where.ravel(), pairs[first[boundary]].T, first[boundary] // 3


def drain(
    seconds,
    points,
    triangles,
    *,
    initial=0.0,
    bath=0.0,
    dip=0.19,
    gravity=(0.0, 0.0, -579.0),
    viscosity=0.63,
    adhesion=236.0,
    release_rate=22.0,
):
    """Advance a water coating in world pixels and seconds.

    Supply (time, vertex, xyz) samples and a fixed indexed triangle mesh.
    Initial water volume can be a scalar or one value per vertex. A bath
    resets thickness at and below its z coordinate to dip on each sample.
    It can move with time or be None for a sheet outside the bath. Adhesion
    is the pressure per unit density needed to strip a film. Release rate
    bounds how quickly excess pressure can detach liquid. Motion and its
    first two derivatives should be resolved by the sample clock.
    """
    import numpy as np

    t = np.asarray(seconds, dtype=float)
    p = np.asarray(points, dtype=float)
    f = np.asarray(triangles)
    g = np.asarray(gravity, dtype=float)
    if (
        t.ndim != 1
        or len(t) < 3
        or not np.isfinite(t).all()
        or np.any(t[1:] <= t[:-1])
        or p.ndim != 3
        or p.shape[0] != len(t)
        or p.shape[2] != 3
        or not np.isfinite(p).all()
        or g.shape != (3,)
        or not np.isfinite(g).all()
        or f.ndim != 2
        or f.shape[1] != 3
        or not len(f)
        or f.dtype.kind not in "ui"
        or f.min() < 0
        or f.max() >= p.shape[1]
        or not all(_positive(v) for v in (dip, viscosity, adhesion, release_rate))
    ):
        raise ValueError(
            "Use increasing time, finite material coordinates, valid faces and positive controls"
        )
    count = p.shape[1]
    f = f.astype(np.int64, copy=False)
    (a, b), links, (i, j), rim = _topology(f, count)
    active = np.broadcast_to(np.asarray(initial, dtype=float), (count,)).copy()
    if not np.isfinite(active).all() or np.any(active < 0):
        raise ValueError("Use finite nonnegative initial volumes")
    if bath is None:
        immersed = np.zeros(p.shape[:2], dtype=bool)
    else:
        water = np.broadcast_to(np.asarray(bath, dtype=float), t.shape)
        if not np.isfinite(water).all():
            raise ValueError("The water level must be finite")
        immersed = p[:, :, 2] <= water[:, None]
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        try:
            velocity = np.gradient(p, t, axis=0, edge_order=2)
            inertia = g - np.gradient(velocity, t, axis=0, edge_order=2)
            volume = np.empty(p.shape[:2], dtype=float)
            area = np.empty_like(volume)
            release = np.zeros_like(volume)
            exchange = np.zeros_like(volume)
            for k, xyz in enumerate(p):
                # Lump a third of each triangle onto each of its nodes.
                n = np.cross(xyz[f[:, 1]] - xyz[f[:, 0]], xyz[f[:, 2]] - xyz[f[:, 0]])
                size = 0.5 * _length(n)
                if np.any(size <= 0.0):
                    raise ValueError("Collapsed triangles carry no film")
                area[k] = np.bincount(f.ravel(), weights=np.repeat(size / 3.0, 3), minlength=count)
                if k:
                    dt = t[k] - t[k - 1]
                    h = active / area[k]
                    force = inertia[k]
                    d = xyz[b] - xyz[a]
                    span = _length(d)
                    # Integrate the directed body force along each edge.
                    work = np.sum(0.5 * (force[a] + force[b]) * d, axis=1)
                    left = work >= 0.0
                    donor = np.where(left, a, b)
                    dest = np.where(left, b, a)
                    dual = np.bincount(links, weights=np.repeat(size / 3.0, 3), minlength=len(a))
                    transport = dt * h**3 / (3.0 * viscosity)
                    flux = transport[donor] * abs(work) * dual / (span * span)
                    # At an exposed edge integrate positive outward flux
                    # over the two half segments. Winding flips both signs.
                    edge = xyz[j] - xyz[i]
                    outward = np.cross(edge, n[rim] / (2.0 * size[rim, None]))
                    off = np.zeros(count)
                    for q in (i, j):
                        drive = np.maximum(0.0, np.sum(force[q] * outward, axis=1))
                        off += np.bincount(q, weights=0.5 * transport[q] * drive, minlength=count)
                    # Normal loading acts on either side. Use pressure on
                    # each triangle before averaging across sharp creases.
                    acc = force[f]
                    pressure = np.abs(np.sum(n[:, None, :] * acc, axis=2))
                    normal = np.bincount(f.ravel(), weights=pressure.ravel() / 6.0, minlength=count)
                    excess = np.maximum(0.0, h * normal / area[k] - adhesion)
                    peel = 1.0 - np.exp(-release_rate * dt * excess / adhesion)
                    off += active * peel
                    off[immersed[k]] = 0.0
                    outgoing = off + np.bincount(donor, weights=flux, minlength=count)
                    scale = np.ones(count)
                    limited = outgoing > active
                    scale[limited] = active[limited] / outgoing[limited]
                    release[k] = off * scale
                    incoming = np.bincount(dest, weights=flux * scale[donor], minlength=count)
                    active = active - np.minimum(active, outgoing) + incoming
                wet = immersed[k]
                target = area[k, wet] * dip
                exchange[k, wet] = target - active[wet]
                active[wet] = target
                volume[k] = active
        except FloatingPointError as exc:
            raise ValueError("Film geometry or forces exceed the coordinate range") from exc
    return Drainage(volume, area, exchange, release, velocity)
