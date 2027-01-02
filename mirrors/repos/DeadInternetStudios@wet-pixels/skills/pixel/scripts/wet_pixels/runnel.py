"""Run a drop along the seam of a moving painting, then let it fly.

Knots have fixed identities, even when the seam stretches. The material
address interpolates adjacent knot numbers. Reapply it to the held pose
with sample.on(knots), keeping a single-pixel glint on the actual drawing.

Supply the continuous motion in world pixels, positive Y down, at a fine
time step. Friction and the accelerating support govern relative speed.
At an internal corner we redirect the flow along the next segment without
removing speed. At either end the bead inherits the moving tip velocity.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import floor, isfinite, sqrt
from numbers import Real
from bisect import bisect_right


def _real(x):
    if not isinstance(x, Real) or isinstance(x, bool) or not isfinite(x):
        raise ValueError("Expected a finite scalar")
    return float(x)


def _xy(p):
    x, y = p
    return _real(x), _real(y)


def _mark(knots, address):
    k = min(len(knots) - 2, floor(address))
    u = address - k
    a, b = knots[k : k + 2]
    return a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])


@dataclass(frozen=True)
class Bead:
    point: tuple[float, float]
    address: float
    attached: bool
    count: int

    def on(self, knots):
        """Map to possibly quantized or coincident marks on the held pose."""
        if not self.attached:
            return self.point
        path = tuple(map(_xy, knots))
        if len(path) != self.count:
            raise ValueError("Keep the original knot count")
        return _mark(path, self.address)


class Runnel:
    """Integrate a slender film with linear damping and a dry friction limit.

    The seam is piecewise linear at each knot. Between time samples use
    short steps that resolve the acceleration and projected knot spacing.
    A negative starting speed sends the bead toward the first knot.
    """

    def __init__(
        self, seconds, seams, *, gravity=(0.0, 384.0), start=0.0, speed=0.0, drag=5.0, pinning=0.0
    ):
        import numpy as np

        t = np.array(tuple(map(_real, seconds)))
        p = np.array([tuple(map(_xy, row)) for row in seams], float)
        if len(t) < 3 or len(t) > 100000 or (np.diff(t) <= 0).any():
            raise ValueError("Supply 3 to 100000 increasing times")
        if p.ndim != 3 or p.shape[0] != len(t) or p.shape[1] < 2:
            raise ValueError("Supply the same two or more knots at every time")
        e = np.diff(p, axis=1)
        length = np.linalg.norm(e, axis=2)
        if (length < 1e-6).any() or not np.isfinite(length).all():
            raise ValueError("Use distinct consecutive knots")
        v = np.gradient(p, t, axis=0, edge_order=2)
        a = np.gradient(v, t, axis=0, edge_order=2)
        rate = np.diff(v, axis=1)
        gravity = _xy(gravity)
        q, w, c, r = map(_real, (start, speed, drag, pinning))
        last = p.shape[1] - 1
        if not 0 <= q <= last or c < 0 or r < 0:
            raise ValueError("Check seam address, damping and friction")
        self.gravity = gravity
        self.seconds = tuple(map(float, t))
        self._seams = p
        self._speeds = v
        self._q = [q]
        self._knots = []
        self._trace = []
        self.release = None
        self.velocity = None
        self._lip = None
        # d/dt (P_t + w T) dotted with unit tangent T adds w L_t/L
        # to relative acceleration on an edge of current length L.
        for j in range(len(t) - 1):
            h = float(t[j + 1] - t[j])
            now = float(t[j])
            for _ in range(2 * last + 6):
                if h <= 0:
                    break
                k = min(last - 1, max(0, floor(q) - int(q % 1 == 0 and w < 0)))
                if not w and q == k and k > 0:
                    drive = gravity - a[j, k]
                    right = float(drive @ e[j, k] / length[j, k])
                    left = float(-drive @ e[j, k - 1] / length[j, k - 1])
                    if max(left, right) <= r:
                        # Both tendencies point into the joint.
                        self._knots.append(now)
                        self._trace.append((q, 0.0, 0.0))
                        h = 0.0
                        break
                    if left > right:
                        k -= 1
                tangent = e[j, k] / length[j, k]
                local = a[j, k] + (q - k) * (a[j, k + 1] - a[j, k])
                force = float((gravity - local) @ tangent)
                loss = float(c + rate[j, k] @ tangent / length[j, k])
                if abs(loss * h) > 0.45:
                    raise ValueError("Sample the moving seam more often")
                # Implicit midpoint for drag, limited dry friction at rest.
                impulse = w * (1 - 0.5 * loss * h) + h * force
                stop = r * h
                end = (max(0.0, impulse - stop) + min(0.0, impulse + stop)) / (1 + 0.5 * loss * h)
                change = (end - w) / h
                # Split before reversing, so a return inside the step cannot
                # conceal an earlier crossing. Keep each span for exact seeks.
                dt = -w / change if w * end < 0 else h
                travel = dt * (w + 0.5 * change * dt)
                span = float(length[j, k])
                self._knots.append(now)
                self._trace.append((q, w / span, change / span))
                dest = q + travel / span
                boundary = (
                    k if dest <= k and travel < 0 else k + 1 if dest >= k + 1 and travel > 0 else None
                )
                if boundary is None:
                    q = dest
                    w = 0.0 if dt < h else end
                    now += dt
                    h -= dt
                    continue
                ds = (boundary - q) * span
                # First time crossing this end in the direction of travel.
                root = sqrt(max(0.0, w * w + 2 * change * ds))
                arrival = root if travel > 0 else -root
                elapsed = 2 * ds / (w + arrival) if ds and w + arrival else 0.0
                elapsed = min(dt, max(0.0, elapsed))
                h -= elapsed
                now += elapsed
                q = float(boundary)
                w = arrival
                if boundary in (0, last):
                    self.release = now
                    path, motion = self._geometry(j, now)
                    axis = path[k + 1] - path[k]
                    if np.linalg.norm(axis) < 1e-6:
                        raise ValueError("Collapsed seam at release")
                    self._lip = tuple(map(float, path[boundary]))
                    self.velocity = tuple(map(float, motion[boundary] + w * axis / np.linalg.norm(axis)))
                    h = 0.0
                    break
            if h > 0:
                raise ValueError("Unresolved turn at a seam corner")
            self._q.append(q)
            if self.release is not None:
                break

    def _geometry(self, j, t):
        """Hermite interpolation keeps support position and speed continuous."""
        dt = self.seconds[j + 1] - self.seconds[j]
        f = (t - self.seconds[j]) / dt
        p = self._seams[j]
        v = self._speeds[j]
        u = self._speeds[j + 1]
        delta = self._seams[j + 1] - p
        a = 3 * delta - dt * (2 * v + u)
        b = dt * (v + u) - 2 * delta
        return p + f * (dt * v + f * (a + f * b)), v + (f / dt) * (2 * a + 3 * f * b)

    def at(self, time):
        t = _real(time)
        knots = self._seams.shape[1]
        if t < self.seconds[0]:
            raise ValueError("Time precedes the seam")
        if self.release is not None and t >= self.release:
            dt = t - self.release
            point = tuple(
                x + dt * (v + 0.5 * dt * g) for x, v, g in zip(self._lip, self.velocity, self.gravity)
            )
            return Bead(point, self._q[-1], False, knots)
        if t > self.seconds[-1]:
            raise ValueError("Give more samples of the support")
        j = min(len(self._q) - 2, bisect_right(self.seconds, t) - 1)
        k = bisect_right(self._knots, t) - 1
        q0, w, change = self._trace[k]
        age = t - self._knots[k]
        q = min(knots - 1, max(0.0, q0 + age * (w + 0.5 * age * change)))
        path, _ = self._geometry(j, t)
        return Bead(tuple(map(float, _mark(path, q))), q, True, knots)

    def landing(self, y):
        """Time of the first downward crossing of a horizontal line in flight."""
        y = _real(y)
        if self.release is None:
            return None
        h = y - self._lip[1]
        v = self.velocity[1]
        g = self.gravity[1]
        if g == 0:
            return self.release + h / v if h >= 0 and v > 0 else None
        d = v * v + 2 * g * h
        # A tangent at the apex has no downward crossing.
        if d <= 0:
            return None
        dt = 2 * h / (sqrt(d) + v) if v > 0 else (sqrt(d) - v) / g
        return self.release + dt if dt >= 0 else None
