"""A tapered, curved bristle passing between air and water.

The artist supplies the root and a rest shape in space at each exposure.
Rod directions live on unit spheres, so the first direction stays clamped
and none of the links stretch as the free end adjusts to the current.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from typing import Any


def _unit(a):
    import numpy as np

    span = np.max(abs(a), axis=-1, keepdims=True)
    if np.any(span == 0.0) or not np.isfinite(span).all():
        raise ValueError("Check bristle direction")
    v = a / span
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def _bends(guide):
    import numpy as np

    # Shortest rotations of the guide. Keep each rest bend in the local
    # plane where the artist placed it.
    u, v = guide[:, :-1], guide[:, 1:]
    dot = np.sum(u * v, axis=-1)
    if np.any(dot < -0.9999999):
        raise ValueError("Add samples at a reversal of the guide")
    n = _unit(u + v)
    identity = np.eye(3)

    def reflect(x):
        return identity - 2.0 * x[..., None] * x[..., None, :]

    return reflect(n) @ reflect(u)


def _minimize(hessian, force, initial):
    import numpy as np

    n = len(initial)
    u = initial.copy()
    # With one free link the Hessian is isotropic. The optimum is the
    # force direction even when the previous pose points exactly away.
    if n == 1:
        return _unit(force.reshape(1, 3)) if np.any(force) else u
    basis = np.zeros((n, 3, n, 2))
    index = np.arange(n)
    eye = np.eye(3)
    scale = np.max(np.diag(hessian))
    for _ in range(24):
        # Work only in a local tangent plane. A spatial turn, including
        # a passage through a pole, has no privileged coordinate axis.
        t = _unit(np.cross(u, eye[np.argmin(abs(u), axis=1)]))
        basis[index, :, index, 0] = t
        basis[index, :, index, 1] = np.cross(u, t)
        projection = basis.reshape(n * 3, n * 2)
        gradient = hessian @ u.ravel() - force
        slope = projection.T @ gradient
        magnitude = np.linalg.norm(slope)
        turn = projection.T @ hessian @ projection
        radial = np.sum(u * gradient.reshape(n, 3), axis=1)
        turn.flat[:: 2 * n + 1] -= np.repeat(radial, 2)
        if magnitude < 2.0e-10 * scale:
            # At a perfectly axial compression the slope can vanish on
            # the wrong side of a sphere. Escape along a negative mode.
            values, vectors = np.linalg.eigh(turn)
            if values[0] >= -2.0e-10 * scale:
                break
            mode = vectors[:, 0]
            slope = mode * (0.025 * scale if mode @ slope >= 0.0 else -0.025 * scale)
        # When a sharp change in flow compresses the tip, the exact
        # second variation can be indefinite. Shift only that local solve.
        try:
            np.linalg.cholesky(turn)
        except np.linalg.LinAlgError:
            turn.flat[:: 2 * n + 1] += max(0.0, -np.linalg.eigvalsh(turn)[0]) + scale * 0.001
        direction = (projection @ np.linalg.solve(turn, -slope)).reshape(n, 3)
        limit = np.linalg.norm(direction, axis=1).max()
        if limit > 1.0:
            direction /= limit
        for _try in range(24):
            moved = _unit(u + direction)
            delta = (moved - u).ravel()
            work = delta @ gradient
            if work < 0.0 and 0.5 * (delta @ hessian @ delta) <= -0.999 * work:
                u = moved
                break
            direction *= 0.5
        else:
            break
    return u


@dataclass(frozen=True)
class Rod:
    points: Any
    velocity: Any
    direction: Any


def trail(
    times,
    roots,
    guide,
    lengths,
    stiffness,
    *,
    mass=1.0,
    loss=0.011,
    drag=0.0,
    fluid=(0.0, 0.0, 0.0),
    acceleration=(0.0, 0.0, 0.0),
    velocity=None,
):
    """Integrate one flexible brush, with a clamped root and first link.

    times is in seconds, roots is (frames,3) and guide broadcasts to
    (frames,links,3). Supply lengths per link. The other physical arrays
    refer to the free joints, omitting the fixed end of the first link.
    Mass and stiffness broadcast to (links-1,), drag to (frames, links-1),
    fluid velocity and acceleration to (frames,links-1,3). Drag is a rate.
    Loss is the time constant of bending resistance. Use world coordinates
    throughout. The first pose rests on the guide, carrying the supplied
    initial velocity or the velocity of the root.
    """
    import numpy as np

    t = np.asarray(times, float)
    span = np.asarray(lengths, float)
    if t.ndim != 1 or t.size < 2 or not np.isfinite(t).all() or np.any(np.diff(t) <= 0.0):
        raise ValueError("Provide two or more increasing finite exposure times")
    if span.ndim != 1 or not 2 <= len(span) <= 129 or not np.isfinite(span).all() or np.any(span <= 0.0):
        raise ValueError("Use 2 to 129 positive finite link lengths")
    rows = len(t)
    n = len(span) - 1

    def field(x, shape):
        q = np.broadcast_to(np.asarray(x, float), shape)
        if not np.isfinite(q).all():
            raise ValueError("Use finite brush parameters")
        return q

    root = np.asarray(roots, float)
    if root.shape != (rows, 3) or not np.isfinite(root).all():
        raise ValueError("Supply each finite three-dimensional root position")
    equilibrium = _unit(field(guide, (rows, n + 1, 3)))
    turns = _bends(equilibrium)
    chain = field(mass, (n,))
    spring = field(stiffness, (n,))
    flow = field(fluid, (rows, n, 3))
    air = field(drag, (rows, n))
    drive = field(acceleration, (rows, n, 3))
    if (
        np.any(chain <= 0.0)
        or np.any(spring < 0.0)
        or not isfinite(loss)
        or loss < 0.0
        or np.any(air < 0.0)
    ):
        raise ValueError("Use positive masses and non-negative stiffness, loss and drag")
    pos = np.empty((rows, n + 2, 3))
    vel = np.empty_like(pos)
    u = np.empty_like(equilibrium)
    u[0] = equilibrium[0]
    u[:, 0] = equilibrium[:, 0]
    pos[:, 0] = root
    pos[:, 1] = root + span[0] * u[:, 0]
    pos[0, 2:] = pos[0, 1] + np.cumsum(span[1:, None] * u[0, 1:], axis=0)
    vel[0] = (root[1] - root[0]) / (t[1] - t[0]) if velocity is None else field(velocity, (n + 2, 3))
    response = np.kron(np.tril(np.ones((n, n))) * span[None, 1:], np.eye(3))
    bending = np.eye(3 * n)
    lower = bending.reshape(n, 3, n, 3)
    indices = np.arange(n - 1)
    for k in range(1, rows):
        dt = t[k] - t[k - 1]
        lower[indices + 1, :, indices, :] = -turns[k, 1:]
        gain = 1.0 + dt * air[k, :, None]
        # Backward Euler with linear drag. Translation of the root cancels
        # before the solve to keep the residual in local drawing units.
        target = (
            gain * (pos[k - 1, 2:] - pos[k, 1])
            + dt * vel[k - 1, 2:]
            + dt * dt * (drive[k] + air[k, :, None] * flow[k])
        )
        weight = chain[:, None]
        inertia = response.T @ (np.repeat((gain * weight).ravel(), 3)[:, None] * response)
        gradient = response.T @ (weight * target).ravel()
        memory = u[k - 1, 1:] - (turns[k - 1] @ u[k - 1, :-1, :, None])[..., 0]
        aim = memory * (loss / (dt + loss))
        aim[0] += turns[k, 0] @ u[k, 0]
        rigidity = np.repeat(dt * (dt + loss) * spring, 3)
        matrix = inertia + bending.T @ (rigidity[:, None] * bending)
        force = gradient + bending.T @ (rigidity * aim.ravel())
        u[k, 1:] = _minimize(matrix, force, u[k - 1, 1:])
        pos[k, 2:] = pos[k, 1] + np.cumsum(span[1:, None] * u[k, 1:], axis=0)
        vel[k] = (pos[k] - pos[k - 1]) / dt
    return Rod(pos, vel, u)
