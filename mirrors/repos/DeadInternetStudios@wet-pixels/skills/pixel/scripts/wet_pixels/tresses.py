"""Cyclic dynamics of curved, inextensible locks in drawing space.

Use link directions as coordinates. Each implicit step minimises departure
from inertial prediction plus bending and viscous energy, with a clamped
root. Length is exact throughout the solve, even at sub-frame exposures.
Independent locks share time samples and advance in batches.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import exp, floor, isfinite, acos, tau, sin, cos


def _seat(angles, lengths, roots, ground):
    """Take up slack from the root, staying on the same local bend branch."""
    import numpy as np

    y = roots[:, 1]
    if np.any(y > ground):
        raise ValueError("A root lies below the ground")
    dy = lengths * np.cos(angles)
    hits = y[:, None] + dy.cumsum(axis=1) > ground[:, None] + 1.0e-10
    if not hits.any():
        return angles
    result = angles.copy()
    # Rest/origin data need not be feasible. This is also the retraction
    # for the small second-order residual of an upward-pointing segment.
    for i in np.flatnonzero(hits.any(axis=1)):
        clearance = ground[i] - y[i]
        for j, h in enumerate(dy[i]):
            if h > clearance:
                a = angles[i, j]
                phi = acos(min(1.0, max(0.0, clearance / lengths[i, j])))
                base = round(a / tau) * tau
                # A plumb segment can buckle either way. Resolve a true
                # tie by the orientation just above it, then toward +x.
                side = a - base
                if abs(side) < 1.0e-12:
                    side = sin(result[i, j - 1]) if j else 1.0
                result[i, j] = base + (phi if side >= 0 else -phi)
                clearance = 0.0
            else:
                clearance -= h
    return result


def _between(bundle, start, end, f, angles, roots, ground):
    """Continue contact along the same side of each angular obstacle.

    Picking the nearest admissible angle independently at each subframe
    can flip a tip from one side of vertical to the other. Each hinge has
    a forbidden arc around straight down while it is close to the floor.
    Keep the constrained branch until the arc closes, then release the
    remaining turn continuously into the opening.
    """
    import numpy as np

    if np.any(roots[:, 1] > ground):
        raise ValueError("A root lies below the ground")
    if f == 0.0:
        return _seat(angles, bundle.lengths, roots, ground)
    previous = bundle.angles[start]
    following = bundle.angles[end]

    def margins(key):
        down = np.cos(bundle.angles[key]) * bundle.lengths
        allowance = bundle.ground[key] - bundle.origins[key, :, 1]
        return allowance[:, None] - (np.cumsum(down, axis=1) - down) - bundle.lengths

    a, b = margins(start), margins(end)
    result = angles.copy()
    # Find the downward pole nearest to the middle of this short swing.
    pole = np.rint((previous + following) * (0.5 / tau)) * tau
    left = previous - pole
    right = following - pole
    for i, links in enumerate(bundle.lengths):
        room = ground[i] - roots[i, 1]
        for j, length in enumerate(links):
            lo, hi = a[i, j], b[i, j]
            x, y = left[i, j], right[i, j]
            base = pole[i, j]
            q = angles[i, j] - base
            if x * y < 0.0 and max(lo, hi) <= 1.0e-10:
                # The short path through vertical is blocked at both
                # exposures. The other arc is connected above the root.
                sign = 1.0 if x > 0.0 else -1.0
                y += tau * sign
                q = x + f * f * (3.0 - 2.0 * f) * (y - x)
            else:
                branch = x if lo <= hi else y
                sign = 1.0 if branch > 0.0 or (branch == 0.0 and x + y >= 0.0) else -1.0
            gap = max(lo, hi) if min(lo, hi) <= 0.0 else min(lo, hi)
            if room < length:
                bound = acos(max(0.0, room / length))
            else:
                release = min(1.0, (room - length) / max(gap, 1.0e-10))
                bound = -release * max(abs(x), abs(y), 0.1)
            q = sign * max(bound, min(tau - bound, sign * q))
            result[i, j] = base + q
            room = max(0.0, room - length * cos(q))
    return result


def _slide(matrix, direction, slope, clearance):
    """Project an angular step in the inertial metric onto y <= ground.

    The zero step is feasible. A primal active-set line search adds
    contacts one by one. Only compressive multipliers survive a solve.
    The Jacobian of each contact is a prefix of the same tangent row.
    """
    import numpy as np

    jac = np.tril(np.broadcast_to(slope, (len(slope), len(slope))))
    gap = np.maximum(0.0, clearance)
    w = np.linalg.solve(matrix, jac.T)
    schur = jac @ w
    defect = jac @ direction - gap
    point = np.zeros_like(direction)
    active = []
    for _ in range(4 * len(point) + 12):
        if active:
            block = schur[np.ix_(active, active)]
            try:
                reaction = np.linalg.solve(block, defect[active])
            except np.linalg.LinAlgError:
                reaction = np.linalg.lstsq(block, defect[active], rcond=1.0e-12)[0]
            target = direction - w[:, active] @ reaction
        else:
            target = direction
        left = gap - jac @ point
        move = jac @ (target - point)
        blocking = (move > 1.0e-11) & (move > left + 1.0e-10)
        blocking[active] = False
        if not blocking.any():
            if not active or reaction.min() >= -1.0e-10:
                return target
            point = target
            active.pop(int(np.argmin(reaction)))
            continue
        limits = np.full_like(move, np.inf)
        np.divide(left, move, out=limits, where=blocking)
        hit = int(np.argmin(limits))
        point = point + max(0.0, limits[hit]) * (target - point)
        active.append(hit)
    raise ValueError("Unresolved ground contact")


@dataclass(frozen=True)
class Bundle:
    period: float
    lengths: object
    origins: object
    angles: object
    cycles: int
    closure: float
    ground: object = None

    def at(self, time, *, roots=None):
        """Return (lock, point, xy) starting with each attachment.

        Optional exact roots replace the interpolated pivot, so the first
        paint mark sits on the drawn socket even between exposures.
        """
        import numpy as np

        if not isfinite(time):
            raise ValueError("Check exposure time")
        n = len(self.angles)
        phase = (time % self.period) / self.period * n
        i = floor(phase)
        f = phase - i

        def value(table):
            # Centred tangents at each key. The stored angles are unwrapped.
            a, b, c, d = (table[(i + j) % n] for j in (-1, 0, 1, 2))
            return b + f * (
                0.5 * (c - a) + f * ((a - 2.5 * b + 2 * c - 0.5 * d) + f * 0.5 * (d - a + 3 * (b - c)))
            )

        a = value(self.angles)
        r = value(self.origins) if roots is None else np.asarray(roots, dtype=float)
        if r.shape != self.origins.shape[1:] or not np.isfinite(r).all():
            raise ValueError("One finite root per lock")
        if self.ground is not None:
            # A cardinal cubic can overshoot even a flat plateau of two
            # consecutive samples. Bound the floor with monotone Hermite
            # tangents. Implicit anchors land with it, explicit ones are
            # exact requests and must already be on the feasible side.
            left, start, end, right = (self.ground[(i + j) % n] for j in (-1, 0, 1, 2))

            def tangent(u, v):
                same = ((u > 0) & (v > 0)) | ((u < 0) & (v < 0))
                return np.divide(2.0 * u * v, u + v, out=np.zeros_like(u), where=same)

            dl = tangent(start - left, end - start)
            dr = tangent(end - start, right - end)
            bed = (
                start + f * f * (3.0 - 2.0 * f) * (end - start) + f * (1.0 - f) * ((1.0 - f) * dl - f * dr)
            )
            bed = np.clip(bed, np.minimum(start, end), np.maximum(start, end))
            if roots is None:
                r[:, 1] = np.minimum(r[:, 1], bed)
            a = _between(self, i, (i + 1) % n, f, a, r, bed)
        delta = self.lengths[..., None] * np.stack((np.sin(a), np.cos(a)), axis=2)
        return np.concatenate([r[:, None, :], r[:, None, :] + delta.cumsum(axis=1)], axis=1)


def settle(
    origins,
    angles,
    lengths,
    *,
    period,
    stiffness,
    drive=0.0,
    mass=1.0,
    acceleration=(0.0, 480.0),
    friction=4.0,
    loss=0.019,
    iterations=3,
    max_cycles=16,
    tolerance=1.0e-5,
    ground=None,
) -> Bundle:
    """Solve evenly sampled periodic tracks. Requires NumPy.

    Origins are (sample,lock,xy), rest angles (lock,link) measured from
    down toward right in radians. Lengths, mass and stiffness broadcast
    to (lock,link). Each joint inclines relative to the preceding link,
    except the first which follows an additive drive (sample,lock).
    Acceleration broadcasts to (sample,lock,link,xy), in pixels/s squared.
    Friction damps absolute velocity in inverse seconds, loss is a duration
    damping changes of bend. Exposure times cover [0,period).

    Optional ground gives a maximum y for every point of each lock,
    including roots. Supply a constant or a field broadcastable to
    (sample,lock). Sliding is frictionless. Root and ground motion are
    interpolated together when sampling between exposures. Ground uses
    monotone cubic tangents. Interpolated roots follow the ground on
    contact. Caller-supplied roots must already clear the ground.

    The closure bound in pixels covers both preceding configurations used
    in the inertial prediction. Unsettled cycles are refused.
    """
    import numpy as np

    if (
        not all(isfinite(x) for x in (period, friction, loss, tolerance))
        or min(period, friction, tolerance) <= 0
        or loss < 0
    ):
        raise ValueError("Use finite positive period, damping and tolerance, and nonnegative loss")
    if (
        type(iterations) is not int
        or type(max_cycles) is not int
        or not (1 <= iterations <= 64 and 1 <= max_cycles <= 1000)
    ):
        raise ValueError("Check iteration limits")
    pos = np.array(origins, dtype=float, copy=True)
    rest = np.asarray(angles, dtype=float)
    if pos.ndim != 3 or pos.shape[2] != 2 or rest.ndim != 2 or rest.shape[0] != pos.shape[1]:
        raise ValueError("Check roots and rest angles")
    n, k = pos.shape[:2]
    m = rest.shape[1]
    if n < 4 or k < 1 or m < 1 or m > 256:
        raise ValueError("Use at least four samples, one lock and 1 to 256 links")
    dt = period / n
    if not 1.0e-9 < dt < 1.0e5:
        raise ValueError("Time step outside usable range")
    size = (k, m)
    length = np.broadcast_to(np.asarray(lengths, dtype=float), size).copy()
    scales = np.broadcast_to(np.asarray(stiffness, dtype=float), size)
    weights = np.broadcast_to(np.asarray(mass, dtype=float), size)
    wind = np.broadcast_to(np.asarray(acceleration, dtype=float), (n, k, m, 2))
    turns = np.broadcast_to(np.asarray(drive, dtype=float), (n, k))
    if any(not np.isfinite(z).all() for z in (rest, pos, length, scales, weights, wind, turns)) or any(
        np.min(z) <= 0 for z in (weights, scales, length)
    ):
        raise ValueError("Finite guides and positive length, mass and stiffness required")
    bed = None
    if ground is not None:
        bed = np.broadcast_to(np.asarray(ground, dtype=float), (n, k)).copy()
        if not np.isfinite(bed).all() or np.any(pos[:, :, 1] > bed):
            raise ValueError("Check ground and root heights")
        bed.setflags(write=False)
    # K is the tridiagonal Hessian of the angular springs. The mass
    # matrix in angular coordinates is a tangent Gram matrix weighted
    # by the mass of all nodes downstream of each pair.
    D = np.eye(m) - np.eye(m, k=-1)
    K = D.T @ (scales[:, :, None] * D)
    tail = weights[:, ::-1].cumsum(axis=1)[:, ::-1]
    index = np.maximum.outer(np.arange(m), np.arange(m))
    coupled = tail[:, index] * length[:, :, None] * length[:, None, :]
    friction_factor = exp(-friction * dt)

    def points(root, a):
        return root[:, None, :] + np.cumsum(
            length[:, :, None] * np.stack((np.sin(a), np.cos(a)), axis=2), axis=1
        )

    # Begin one exposure before zero. Never pad at a loop boundary.
    theta = rest + turns[-1, :, None]
    if bed is not None:
        theta = _seat(theta, length, pos[-1], bed[-1])
    previous = points(pos[-1], theta)
    older = previous.copy()
    samples = np.empty((n, k, m), dtype=float)
    for cycle in range(1, max_cycles + 1):
        first, second, angle = older, previous, theta
        for i in range(n):
            target = previous + friction_factor * (previous - older) + dt * dt * wind[i]
            desired = rest + turns[i, :, None]
            q = theta if bed is None else _seat(theta, length, pos[i], bed[i])
            for _ in range(iterations):
                sn, cs = np.sin(q), np.cos(q)
                actual = pos[i, :, None, :] + np.cumsum(
                    length[:, :, None] * np.stack((sn, cs), axis=2), axis=1
                )
                r = weights[:, :, None] * (actual - target)
                suffix = r[:, ::-1].cumsum(axis=1)[:, ::-1]
                grad = length * (suffix[:, :, 0] * cs - suffix[:, :, 1] * sn)
                bend = dt * (dt * (q - desired) + loss * (q - theta))
                grad += (K @ bend[..., None])[..., 0]
                gram = cs[:, :, None] * cs[:, None, :] + sn[:, :, None] * sn[:, None, :]
                tangent = coupled * gram + dt * (dt + loss) * K
                try:
                    step = np.linalg.solve(tangent, grad[..., None])[..., 0]
                except np.linalg.LinAlgError as e:
                    raise ValueError("Ill-conditioned rod") from e
                if bed is None:
                    q = q - np.clip(step, -0.75, 0.75)
                    continue
                move = -np.clip(step, -0.75, 0.75)
                gap = bed[i, :, None] - actual[:, :, 1]
                slope = -length * sn
                into = (move * slope).cumsum(axis=1) > gap + 1.0e-10
                for j in np.flatnonzero(into.any(axis=1)):
                    trial = _slide(tangent[j], move[j], slope[j], gap[j])
                    move[j] = trial * (0.75 / max(0.75, float(abs(trial).max())))
                q = _seat(q + move, length, pos[i], bed[i])
            samples[i] = q
            theta = q
            older, previous = previous, points(pos[i], q)
        error = float(
            max(
                np.max(np.abs(first - older)),
                np.max(np.abs(second - previous)),
                np.max(np.abs((angle - theta) * length)),
            )
        )
        if not isfinite(error) or not np.isfinite(samples).all():
            raise ValueError("Unstable motion")
        if error <= tolerance:
            for a in (samples, pos, length):
                a.setflags(write=False)
            return Bundle(period, length, pos, samples, cycle, error, bed)
    raise ValueError(f"Unsettled locks at the seam (last difference {error:.6g})")
