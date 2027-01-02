"""Sweep a painted cross section along a chain of rigid links.

The stations are material distances. Enter the direction at each station,
one initial side and optional bank angles, all in world coordinates. Side
is carried by parallel transport, so arching past the vertical or reversing
curvature need not flip a brush stroke to the opposite side.
"""

from __future__ import annotations


def _unit(a):
    import numpy as np

    span = np.max(np.abs(a), axis=-1, keepdims=True)
    if np.any(span == 0.0) or not np.isfinite(span).all():
        raise ValueError("Use finite, nonzero directions")
    b = a / span
    return b / np.linalg.norm(b, axis=-1, keepdims=True)


def _carry(side, normal):
    import numpy as np

    # Reflect across the bisecting plane. On the tangent plane of the
    # unit sphere this is the shortest rotation carrying a into b.
    return side - 2.0 * np.sum(normal * side, axis=-1, keepdims=True) * normal


class Chain:
    """An oriented sweep with fixed link lengths and editable axial twist.

    Bank angles (radians) turn the side toward tangent cross side. The
    supplied turns are absolute, unwrapped offsets from a no-twist frame.
    Halfway between stations, position travels along the straight link,
    directions use normalized linear interpolation, and bank changes
    linearly. Place extra stations on tight bends.
    """

    def __init__(self, stations, directions, *, side=(0.0, 1.0, 0.0), origin=(0.0, 0.0, 0.0), bank=0.0):
        import numpy as np

        s = np.array(stations, dtype=float)
        t = np.asarray(directions, dtype=float)
        ref = np.asarray(side, dtype=float)
        o = np.asarray(origin, dtype=float)
        b = np.broadcast_to(np.asarray(bank, dtype=float), s.shape).copy()
        if (
            s.ndim != 1
            or len(s) < 2
            or t.shape != (len(s), 3)
            or ref.shape != (3,)
            or o.shape != (3,)
            or not all(np.isfinite(v).all() for v in (s, t, ref, o, b))
            or (s[1:] <= s[:-1]).any()
        ):
            raise ValueError(
                "Use increasing stations, finite directions, bank and three-dimensional origin and side"
            )
        t = _unit(t)
        mid = _unit(t[1:] + t[:-1])
        ref = _unit(ref)
        # Work in arbitrary local gauges, adding the frame changes in
        # one prefix sum. Only the starting gauge depends on the artist.
        base = np.eye(3)[np.argmin(abs(t), axis=-1)]
        base[0] = ref
        cross = np.cross(t, base)
        if np.linalg.norm(cross[0]) < 1.0e-10:
            raise ValueError("Start with a side transverse to the first tangent")
        up = _unit(cross)
        right = np.cross(up, t)
        parallel = _carry(right[:-1], mid)
        shift = np.arctan2(np.sum(parallel * up[1:], axis=-1), np.sum(parallel * right[1:], axis=-1))
        unroll = np.concatenate(([0.0], np.cumsum(shift)))[:, None]
        self.reference = right * np.cos(unroll) + up * np.sin(unroll)
        self.stations = s
        self.tangent = t
        self.bank = b
        with np.errstate(over="ignore", invalid="ignore"):
            v = mid * np.diff(s)[:, None]
            self.center = np.vstack((np.zeros((1, 3)), np.cumsum(v, axis=0))) + o
        if not np.isfinite(self.center).all():
            raise ValueError("The chain is too large for this coordinate system")

    def frame(self, distance):
        """Return point, tangent, side and up. Accept a scalar or an array."""
        import numpy as np

        v = np.asarray(distance, dtype=float)
        s = self.stations
        if np.any(~np.isfinite(v) | (v < s[0]) | (v > s[-1])):
            raise ValueError("Sample inside the range of the chain")
        i = np.minimum(len(s) - 2, np.searchsorted(s, v, side="right") - 1)
        w = ((v - s[i]) / (s[i + 1] - s[i]))[..., None]

        def blend(values):
            return (1.0 - w) * values[i] + w * values[i + 1]

        point = blend(self.center)
        tangent = _unit(blend(self.tangent))
        side = _carry(self.reference[i], _unit(self.tangent[i] + tangent))
        theta = blend(self.bank[:, None])
        right = side * np.cos(theta) + np.cross(tangent, side) * np.sin(theta)
        return point, tangent, right, np.cross(tangent, right)

    def at(self, distance, side=0.0, up=0.0):
        """Translate two brush offsets through a banked frame, broadcasting all arguments."""
        import numpy as np

        p, _, a, b = self.frame(distance)
        h = np.asarray(side, dtype=float)
        k = np.asarray(up, dtype=float)
        if not np.isfinite(h).all() or not np.isfinite(k).all():
            raise ValueError("Use finite brush offsets")
        return p + a * h[..., None] + b * k[..., None]
