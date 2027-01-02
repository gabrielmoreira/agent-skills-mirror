"""Orient a deforming drawing through a torque-free part of its flight.

Author the bend, spread and recoil in body space. Provide a quadrature of
that shape in each pose, using the same weighted material points throughout.
The artist directs a single orientation, at any exposure. Solve outward on
both sides of that pose for an exact, constant discrete angular momentum.
The centre of mass can then be moved independently, e.g. along a Lob.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import hypot, sin
from typing import Any


def _rotation(v):
    import numpy as np

    # Rodrigues' formula in world coordinates with the half-angle form
    # of 1-cos(a) to preserve precision on very small time steps.
    x, y, z = v
    angle = hypot(x, y, z)
    if angle == 0.0:
        return np.eye(3)
    cross = np.array(((0.0, -z, y), (z, 0.0, -x), (-y, x, 0.0))) / angle
    return np.eye(3) + sin(angle) * cross + 2.0 * sin(0.5 * angle) ** 2 * (cross @ cross)


def _step(moment, covariance):
    import numpy as np

    # C = sum m b a^T for the local next pose b and the current world
    # pose a. Among zero-momentum solutions choose the least motion.
    left, singular, right = np.linalg.svd(covariance)
    if singular[0] <= 0.0 or singular[1] <= singular[0] * 2.0e-12:
        raise ValueError("Mass samples must constrain all three axes")
    if np.linalg.det(left @ right) < 0.0:
        right[-1] *= -1.0
    turn = right.T @ left.T
    scale = singular[0]
    goal = moment / scale
    if not np.isfinite(goal).all() or np.max(np.abs(goal)) > 3.0:
        raise ValueError("Use closer exposures for the requested momentum")
    for _ in range(18):
        d = turn @ (covariance / scale)
        # For a left rotation of b about delta, the variation of
        # a cross b is (a dot b) delta - b (a dot delta).
        skew = d - d.T
        current = skew[[2, 0, 1], [1, 2, 0]]
        residual = goal - current
        jacobian = np.eye(3) * np.trace(d) - d
        if np.linalg.eigvalsh(jacobian + jacobian.T)[0] <= 4.0e-12:
            break
        if np.max(np.abs(residual)) <= 1.0e-13:
            return turn
        correction = np.linalg.solve(jacobian, residual)
        turn = _rotation(correction) @ turn
    raise ValueError("Use closer exposures or smaller turns between mass samples")


@dataclass(frozen=True)
class Flight:
    """Per-pose local centres and rotations from local to world coordinates."""

    center: Any
    rotation: Any

    def carry(self, i, points, origin=(0.0, 0.0, 0.0)):
        """Place one or more local points relative to a new world centre of mass."""
        import numpy as np

        p = np.asarray(points, float)
        c = np.asarray(origin, float)
        if p.shape[-1:] != (3,) or c.shape != (3,) or not (np.isfinite(p).all() and np.isfinite(c).all()):
            raise ValueError("Use finite three-dimensional points")
        return (p - self.center[i]) @ self.rotation[i].T + c


def inertia(points, mass=None):
    """Inertia about the centre of one pose, per unit total mass."""
    import numpy as np

    xyz = np.asarray(points, float)
    if xyz.ndim != 2 or xyz.shape[1] != 3 or not np.isfinite(xyz).all():
        raise ValueError("Use a list of finite three-dimensional points")
    weight = _weight(len(xyz), mass)
    r = xyz - weight @ xyz
    c = r.T @ (weight[:, None] * r)
    return np.eye(3) * np.trace(c) - c


def _weight(n, mass):
    import numpy as np

    w = np.ones(n) if mass is None else np.asarray(mass, float)
    if n < 3 or w.shape != (n,) or not np.isfinite(w).all() or np.any(w < 0.0) or np.count_nonzero(w) < 3:
        raise ValueError("Give at least three samples positive weight, without negative mass")
    q = w / w.max()
    return q / q.sum()


def flight(times, points, *, mass=None, anchor=0, orientation=None, momentum=(0.0, 0.0, 0.0)):
    """Find a free rotation for each pose, with a specific world angular momentum.

    times runs strictly forward in seconds. points is (poses, samples, 3).
    The optional rotation matrix maps the local axes at anchor into the
    world. Momentum is expressed per unit total mass, in length²/second.
    With a and b the centred, rotated positions of a material point in
    two successive poses, sum(weight * cross(a,b)) / sum(weight) equals
    momentum times their elapsed time. There is no assumed playback rate.
    Sample quickly enough to keep successive turns on the near branch.
    """
    import numpy as np

    t = np.asarray(times, float)
    p = np.asarray(points, float)
    m = np.asarray(momentum, float)
    frame = np.eye(3) if orientation is None else np.asarray(orientation, float)
    if t.ndim != 1 or t.size < 2 or not np.isfinite(t).all() or np.any(np.diff(t) <= 0.0):
        raise ValueError("Provide two or more increasing finite exposure times")
    if p.ndim != 3 or p.shape[0] != t.size or p.shape[-1] != 3 or not np.isfinite(p).all():
        raise ValueError("Use the same finite three-dimensional samples in each pose")
    if type(anchor) is not int or not 0 <= anchor < len(t):
        raise ValueError("Pick an anchor inside the flight")
    if m.shape != (3,) or not np.isfinite(m).all():
        raise ValueError("Supply finite angular momentum in world coordinates")
    if (
        frame.shape != (3, 3)
        or not np.isfinite(frame).all()
        or np.linalg.det(frame) < 0.0
        or not np.allclose(frame.T @ frame, np.eye(3), atol=2.0e-11, rtol=0.0)
    ):
        raise ValueError("Use a proper orthonormal rotation at the anchor")
    weight = _weight(p.shape[1], mass)
    center = weight @ p
    r = p - center[:, None, :]
    cov = (r[1:] * weight[None, :, None]).swapaxes(-2, -1) @ r[:-1]
    if not np.isfinite(cov).all():
        raise ValueError("Check extent of mass samples")
    rot = np.empty((t.size, 3, 3))
    rot[anchor] = frame
    for direction in (1, -1):
        for i in range(anchor + direction, len(t) if direction > 0 else -1, direction):
            k = i - direction
            step = (t[i] - t[k]) * m
            c = cov[k] if direction == 1 else cov[i].T
            rot[i] = _step(step, c @ rot[k].T)
    return Flight(center, rot)
