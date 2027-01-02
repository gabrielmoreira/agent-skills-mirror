"""Depth-integrated potential flow through a painted channel.

All four boundaries and dry cells are insulating. A positive well feeds
the water, a negative one draws it off. Solve the steady, linear pressure
problem, then expose signed volume flux per face as well as mean velocity
per cell. This is a slowly varying current, independent of surface waves.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Stream:
    head: object
    east: object
    south: object
    velocity: object
    iterations: int
    residual: float

    def divergence(self):
        """Net volume flowing out of each cell per second."""
        return self.east[:, 1:] - self.east[:, :-1] + self.south[1:, :] - self.south[:-1, :]


def _components(n, a, b):
    # Hook higher roots to lower roots on each wet face, with path
    # compression. Test conservation on each pool, not just the drawing.
    import numpy as np

    p = np.arange(n)
    while True:
        u, v = p[a], p[b]
        if np.array_equal(u, v):
            return p
        i, j = np.maximum(u, v), np.minimum(u, v)
        np.minimum.at(p, i, j)
        while not np.array_equal(p, p[p]):
            p = p[p]


class _Grid:
    """Symmetric V cycle. Restrict by sum of volumes, prolong by injection."""

    def __init__(self, x, y, island, a, b, g):
        import numpy as np

        self.n = len(x)
        self.a = a
        self.b = b
        self.g = g
        self.next = None
        self.bottom = None
        diag = np.bincount(a, g, minlength=self.n) + np.bincount(b, g, minlength=self.n)
        self.scale = np.divide(0.72, diag, out=np.zeros(self.n), where=diag > 0.0)
        if self.n <= 48:
            matrix = np.diag(diag.astype(float))
            matrix[a, b] = -g
            matrix[b, a] = -g
            # One zero pressure datum per island. Leaving this gauge
            # unconstrained makes disconnected canals needlessly fragile.
            matrix[island, island] += np.where(diag[island] > 0.0, diag[island], 1.0)
            self.bottom = np.linalg.inv(matrix)
            return
        if not len(g):
            return
        # Coarse faces receive the sum of all fine conductances crossing
        # the same cell boundary. Never group unrelated basins together.
        zx, zy = x // 2, y // 2
        w = int(zx.max() + 1)
        area = w * int(zy.max() + 1)
        keys = island * area + zy * w + zx
        _, first, k = np.unique(keys, return_index=True, return_inverse=True)
        if len(first) == self.n:
            if x.max() == 0 and y.max() == 0:
                return
        self.owner = k
        local = np.minimum(k[a], k[b])
        far = np.maximum(k[a], k[b])
        active = local != far
        n = len(first)
        faces, mapto = np.unique(local[active] * n + far[active], return_inverse=True)
        load = np.bincount(mapto, g[active]).astype(float)
        # Renumber the pressure pins after aggregation.
        self.next = _Grid(zx[first], zy[first], k[island[first]], faces // n, faces % n, load)

    def apply(self, x):
        import numpy as np

        q = self.g * (x[self.a] - x[self.b])
        return np.bincount(self.a, q, minlength=self.n) - np.bincount(self.b, q, minlength=self.n)

    def precondition(self, r):
        import numpy as np

        if self.bottom is not None:
            return self.bottom @ r
        x = self.scale * r
        if self.next is None:
            return x
        y = np.bincount(self.owner, r - self.apply(x), minlength=self.next.n)
        x += self.next.precondition(y)[self.owner]
        return x + self.scale * (r - self.apply(x))


def current(depth, source, *, pitch=1.0, tolerance=1.0e-7, limit=500):
    """Solve steady flow. Inputs are matching arrays in row,column order.

    Depth is nonnegative, pitch is the projected distance of one horizontal
    pixel along the receding ground axis. The spacing in physical units is
    (1, 1/pitch). Give absolute signed volume per time at *each* wet cell.
    Every connected pool must balance. Positive depth on opposite corners
    of a square alone does not connect them. Zero is the dry-cell velocity.
    Velocity has X and Y in physical units, so multiply Y by pitch to paint.

    Residual is the L2 norm of the net volume error divided by the L2 norm
    of the inputs. A failure to reach the tolerance raises RuntimeError.
    """
    import numpy as np

    h = np.asarray(depth, dtype=float)
    q = np.asarray(source, dtype=float)
    if (
        h.ndim != 2
        or not h.size
        or h.shape != q.shape
        or np.any(h < 0.0)
        or not np.isfinite(h).all()
        or not np.isfinite(q).all()
    ):
        raise ValueError("Supply finite matching arrays with nonnegative depth")
    if (
        not isfinite(pitch)
        or not 0.0 < pitch <= 1.0
        or not isfinite(tolerance)
        or not 0.0 < tolerance < 1.0
        or type(limit) is not int
        or limit <= 0
    ):
        raise ValueError(
            "Use a pitch in (0,1], a relative tolerance in (0,1) and a positive iteration limit"
        )
    wet = h > 0.0
    if np.any(q[~wet] != 0.0):
        raise ValueError("Sources must lie inside the wet channel")
    rows, cols = h.shape
    head = np.zeros_like(h)
    east = np.zeros((rows, cols + 1))
    south = np.zeros((rows + 1, cols))
    velocity = np.zeros(h.shape + (2,))
    if not q.any():
        return Stream(head, east, south, velocity, 0, 0.0)
    y, x = np.nonzero(wet)
    i = np.full(h.shape, -1, dtype=np.intp)
    i[wet] = np.arange(len(x))
    ex, ey = wet[:, :-1] & wet[:, 1:], wet[:-1, :] & wet[1:, :]
    a = np.r_[i[:, :-1][ex], i[:-1, :][ey]]
    b = np.r_[i[:, 1:][ex], i[1:, :][ey]]
    count = int(ex.sum())
    z = h[wet]
    # Keep the linear solve independent of the chosen volume and depth
    # units. The smaller of two depths controls the harmonic face.
    depth_unit = z.max()
    d = z / depth_unit
    lo = np.minimum(d[a], d[b])
    hi = np.maximum(d[a], d[b])
    face = 2.0 * lo / (1.0 + lo / hi)
    conduct = face.copy()
    conduct[:count] /= pitch
    conduct[count:] *= pitch
    island = _components(len(z), a, b)
    volume = np.max(np.abs(q))
    rhs = q[wet] / volume
    budget = np.bincount(island, abs(rhs))
    drift = np.bincount(island, rhs)
    if np.any(abs(drift) > budget * 1.0e-12):
        raise ValueError("Balance the input and output on each connected wet area")

    grid = _Grid(x, y, island, a, b, conduct)
    r = rhs.copy()
    scale = np.linalg.norm(rhs)
    value = np.zeros_like(rhs)
    pre = grid.precondition(r)
    p = pre.copy()
    rho = r @ pre
    for step in range(1, limit + 1):
        ap = grid.apply(p)
        curvature = p @ ap
        if curvature <= 0.0 or not isfinite(curvature):
            raise RuntimeError("Ill-conditioned channel")
        alpha = rho / curvature
        value += alpha * p
        r -= alpha * ap
        if np.linalg.norm(r) <= tolerance * scale:
            r = rhs - grid.apply(value)
            if np.linalg.norm(r) <= tolerance * scale:
                break
        pre = grid.precondition(r)
        next_rho = r @ pre
        p = pre + (next_rho / rho) * p
        rho = next_rho
    else:
        raise RuntimeError("Channel solve did not reach the requested tolerance")
    value -= value[island]
    head[wet] = value * (volume / depth_unit)
    flux = conduct * (value[a] - value[b])
    east[:, 1:-1][ex] = flux[:count]
    south[1:-1, :][ey] = flux[count:]
    velocity[wet, 0] = (0.5 * pitch * (east[:, :-1] + east[:, 1:]))[wet] / d
    velocity[wet, 1] = (0.5 * (south[:-1, :] + south[1:, :]))[wet] / d
    velocity *= volume / depth_unit
    east *= volume
    south *= volume
    return Stream(head, east, south, velocity, step, float(np.linalg.norm(r) / scale))


def _pairs(values):
    import numpy as np

    try:
        table = np.asarray(values)
    except (ValueError, TypeError, OverflowError) as error:
        raise ValueError("Expected a sequence of real pairs") from error
    if (
        not table.size
        or table.shape[-1:] != (2,)
        or table.dtype.kind not in "fiu"
        or not np.isfinite(table).all()
    ):
        raise ValueError("Expected a nonempty array of finite real pairs")
    return table


def velocity_bytes(velocity):
    """Two signed currents per pixel, with high precision near stagnation.

    The zero-current value of either axis is 128. Never emit zero, so a
    PNG alpha channel carrying the second axis cannot discard the first.
    Speed is in ground pixels per second before vertical foreshortening.
    """
    import numpy as np

    table = np.clip(_pairs(velocity), -147.0, 147.0).astype(np.float64)
    code = np.minimum(np.rint(10.5 * np.sqrt(np.abs(table))), 127)
    return (128 + np.sign(table) * code).astype(np.uint8)


def velocity_from_bytes(code):
    """Read a current encoded by velocity_bytes in ground coordinates."""
    import numpy as np

    pair = _pairs(code)
    if np.any((pair < 1) | (pair > 255)) or not np.equal(pair, np.floor(pair)).all():
        raise ValueError("Velocity channels must be integers between 1 and 255")
    s = pair.astype(np.float64) - 128.0
    return s * np.abs(s) / (10.5 * 10.5)
