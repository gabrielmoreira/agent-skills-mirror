"""Draw beads running down a moving curved support, then falling away.

The same three-number material address can be used on a continuous 3D
shell and on its hand-keyed pixel poses. Detachment is decided by the
normal force required to follow the support. No mesh or ray hits required.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Track:
    """Samples in time-major order. All vector fields have shape (T,N,3).

    Material holds the last attached address through the subsequent free
    flight. Release is the first detached sample per drop or T if still
    attached. Reaction is the signed normal acceleration, positive out of
    the substrate. It includes the value at release, zero afterwards.
    """

    points: object
    velocity: object
    material: object
    reaction: object
    release: object


def follow(
    seconds,
    centres,
    maps,
    sites,
    *,
    gravity=(0.0, 0.0, -384.0),
    drag=21.0,
    pinning=0.0,
    adhesion=None,
    slip=(0.0, 0.0, 0.0),
):
    """Run drops on a moving ellipsoid and continue detached drops ballistically.

    World point = centre + map @ unit, with one 3x3 map or one per time.
    Sites are rows of directions in material coordinates. Slip is the
    initial material velocity, projected tangent to the unit sphere.
    Gravity and all changes to the carrier are in world coordinates.

    Drag is a rate. Pinning opposes motion up to a tangential acceleration.
    Adhesion limits inward acceleration, or use None to keep all drops on
    the support. Supply a scalar or one value per bead for each control.
    Sample fast enough to resolve changes of pose and sliding speed.
    """
    import numpy as np

    t = np.asarray(seconds, dtype=float)
    c = np.asarray(centres, dtype=float)
    site = np.asarray(sites, dtype=float)
    g = np.asarray(gravity, dtype=float)
    if t.ndim != 1 or len(t) < 4 or (np.diff(t) <= 0).any() or c.shape != (len(t), 3):
        raise ValueError("Supply at least four increasing times and matching centres")
    if site.ndim != 2 or site.shape[1] != 3 or not len(site) or g.shape != (3,):
        raise ValueError("Give each bead a direction and the scene a gravity vector")
    n = len(site)
    b = np.broadcast_to(np.asarray(maps, float), (len(t), 3, 3))
    v = np.broadcast_to(np.asarray(slip, float), (n, 3)).copy()
    friction, pin, bond = [
        np.broadcast_to(np.asarray(x, float), (n,))
        for x in (drag, pinning, 0.0 if adhesion is None else adhesion)
    ]
    if not all(np.isfinite(a).all() for a in (c, b, t, site, g, v, friction, pin, bond)):
        raise ValueError("Use finite coordinates, times and controls")
    if any((w < 0.0).any() for w in (friction, pin, bond)):
        raise ValueError("Damping, pinning and adhesion cannot be negative")
    if np.any(np.linalg.cond(b) > 1.0e8):
        raise ValueError("A shell must have three resolved axes")
    inv = np.linalg.inv(b)
    length = np.linalg.norm(site, axis=1, keepdims=True)
    if np.any(length <= 0.0) or not np.isfinite(length).all():
        raise ValueError("Give a nonzero direction on each shell")
    q = site / length
    v -= q * np.sum(q * v, axis=1, keepdims=True)

    def derivative(field):
        return np.gradient(field, t, axis=0, edge_order=2)

    dc = derivative(c)
    db = derivative(b)
    ddc = derivative(dc)
    ddb = derivative(db)
    points = np.empty((len(t), n, 3))
    rates = np.empty_like(points)
    material = np.empty_like(points)
    forces = np.zeros((len(t), n))
    release = np.full(n, len(t), dtype=np.intp)
    for k, time in enumerate(t):
        material[k] = q
        points[k] = c[k] + q @ b[k].T
        rates[k] = dc[k] + q @ db[k].T + v @ b[k].T
        # Differentiate c + B q twice. Its prescribed acceleration
        # includes 2 B' q', even for a rolling support of constant size.
        relative = g - ddc[k] - q @ ddb[k].T - 2.0 * (v @ db[k].T)
        free = relative @ inv[k].T
        outward = q @ inv[k]
        direction = outward @ inv[k].T
        speed2 = np.sum(v * v, axis=1)
        # q.q'' = -|q'|^2. The world constraint force points along B^-T q.
        pressure = -(np.sum(free * q, axis=1) + speed2) / np.sum(q * direction, axis=1)
        live = release == len(t)
        forces[k, live] = pressure[live] * np.linalg.norm(outward[live], axis=1)
        if adhesion is not None:
            release[live & (forces[k] < -bond)] = k
        live = release == len(t)
        if k + 1 == len(t) or not live.any():
            material[k:] = q
            break
        dt = t[k + 1] - time
        # Retain only the tangential acceleration. Move on a great circle
        # in material space, transporting the new velocity along that arc.
        a = free + pressure[:, None] * direction + q * speed2[:, None]
        drive = np.linalg.norm(a @ b[k].T, axis=1)
        a *= np.maximum(0.0, 1.0 - pin / np.maximum(drive, 1.0e-14))[:, None]
        a[~live] = 0.0
        v[~live] = 0.0
        z = friction[:, None] * dt
        decay = np.exp(-z)
        part = np.divide(-np.expm1(-z), z, out=np.ones_like(z), where=z > 0.0)
        accel = np.divide(1.0 - part, z, out=np.full_like(z, 0.5), where=z > 1.0e-7)
        disp = dt * (part * v + dt * accel * a)
        v = decay * v + dt * part * a
        angle = np.linalg.norm(disp, axis=1, keepdims=True)
        if np.any(angle > 1.45):
            raise ValueError("Use a smaller time step to resolve the motion on the shell")
        tangent = disp / np.maximum(1.0e-15, angle)
        cosine = np.cos(angle)
        sine = np.sin(angle)
        v += np.sum(v * tangent, axis=1, keepdims=True) * ((cosine - 1.0) * tangent - sine * q)
        q = cosine * q + sine * tangent
        q /= np.linalg.norm(q, axis=1, keepdims=True)
        v -= q * np.sum(q * v, axis=1, keepdims=True)
    for j in np.flatnonzero(release < len(t)):
        first = release[j]
        age = (t[first + 1 :] - t[first])[:, None]
        points[first + 1 :, j] = points[first, j] + age * (rates[first, j] + 0.5 * age * g)
        rates[first + 1 :, j] = rates[first, j] + age * g
    return Track(points, rates, material, forces, release)
