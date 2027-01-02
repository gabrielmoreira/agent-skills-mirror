"""Shape a moving group without welding it into a single silhouette.

The artist supplies a periodic world-space path per body. Resolve crowding
in three dimensions. Spread a contact's correction into adjacent beats so a
bird can start to avoid its neighbour before the crossing. Cycles may carry a
common translation, e.g. one lap around an island.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import floor, isfinite


@dataclass(frozen=True)
class Course:
    tracks: object
    period: float
    advance: tuple[float, float, float]
    closest: float

    def _index(self, frame):
        import numpy as np

        lap, j = divmod(frame, len(self.tracks))
        return self.tracks[j] + np.asarray(self.advance) * lap

    def at(self, time):
        """Positions and velocities in world units on a cyclic Hermite spline."""
        if not isfinite(time):
            raise ValueError("Check clock")
        hz = len(self.tracks) / self.period
        j = floor(time * hz)
        u = time * hz - j
        a, b, c, d = [self._index(j + k) for k in (-1, 0, 1, 2)]
        start = (c - a) * 0.5
        end = (d - b) * 0.5
        bend = 3.0 * (c - b) - 2.0 * start - end
        curl = 2.0 * (b - c) + start + end
        return b + u * (start + u * (bend + u * curl)), hz * (start + u * (2.0 * bend + 3.0 * u * curl))


def arrange(paths, period, spacing, *, advance=(0.0, 0.0, 0.0), shoulder=0.16, steps=14):
    """Project pairwise contacts while preserving each frame's barycentre.

    paths[beat,member,xyz] are unwrapped, excluding the repeated endpoint.
    Spacing is a centre-to-centre distance at the supplied beats. Shoulder
    controls the time in seconds allowed to bank out of another's path.
    Return the measured closest separation, also for an overcrowded layout.
    """
    import numpy as np

    track = np.array(paths, dtype=np.float64, copy=True)
    shift = tuple(advance)
    if (
        track.ndim != 3
        or track.shape[-1] != 3
        or not 4 <= track.shape[0] <= 32768
        or not 2 <= track.shape[1] <= 1024
    ):
        raise ValueError("Expect four or more beats and 2..1024 members with xyz positions")
    if (
        len(shift) != 3
        or not np.isfinite(track).all()
        or not all(isfinite(a) for a in (*shift, period, spacing, shoulder))
    ):
        raise ValueError("Check positions, period and spacing")
    if (
        min(period, spacing) <= 0
        or not 0 <= shoulder < period * 0.5
        or type(steps) is not int
        or not 1 <= steps <= 256
    ):
        raise ValueError("Check spacing, period, turn time and iterations")
    frames, members, _ = track.shape
    support = min(frames // 2 - 1, round(shoulder * frames / period))
    # Compact kernel, unit response at contact. Adjacent constraints are
    # solved in the same pass, then their responses averaged, not summed.
    weights = [(1.0 - (i / (support + 1.0)) ** 2) ** 3 for i in range(-support, support + 1)]

    def collisions():
        # Sort each beat along its longest axis. A pair k positions apart in
        # sorted order must span at least the intervening range.
        axis = int(np.argmax(np.mean(np.ptp(track, axis=1), axis=0)))
        along = track[:, :, axis]
        order = np.argsort(along, axis=1, kind="stable")
        x = np.take_along_axis(along, order, axis=1)
        best = float("inf")
        constraints = []
        for k in range(1, members):
            gap = x[:, k:] - x[:, :-k]
            ii, jj = np.nonzero(gap < max(best, spacing))
            if not len(ii):
                break
            left = order[ii, jj]
            right = order[ii, jj + k]
            d = track[ii, left] - track[ii, right]
            radius = np.sqrt(np.einsum("ij,ij->i", d, d))
            best = min(best, float(radius.min()))
            close = radius < spacing - 1e-6
            if close.any():
                constraints.append((ii[close], left[close], right[close], d[close], radius[close]))
        return best, constraints

    for _ in range(steps):
        closest, pairs = collisions()
        if not pairs:
            break
        move = np.zeros_like(track)
        touches = np.zeros((frames, members))
        for t, a, b, d, length in pairs:
            exact = length < 1e-10
            if exact.any():
                angle = (a[exact] * 17 + b[exact] * 31) * 2.39996323
                d[exact, 0] = np.cos(angle)
                d[exact, 1] = np.sin(angle)
                d[exact, 2] = 0.0
            direction = d / np.where(exact, 1.0, length)[:, None]
            change = direction * (0.513 * (spacing - length))[:, None]
            np.add.at(move, (t, a), change)
            np.add.at(move, (t, b), -change)
            np.add.at(touches, (t, a), 1.0)
            np.add.at(touches, (t, b), 1.0)
        total = np.zeros_like(track)
        mass = np.zeros((frames, members))
        for i, k in enumerate(weights):
            total += k * np.roll(move, i - support, axis=0)
            mass += k * np.roll(touches, i - support, axis=0)
        # Shift only the flock as a whole to conserve the supplied centre.
        turn = total / np.maximum(1.0, mass)[:, :, None]
        track += turn - np.mean(turn, axis=1, keepdims=True)
    else:
        closest, _ = collisions()
    track.flags.writeable = False
    return Course(track, float(period), shift, closest)
