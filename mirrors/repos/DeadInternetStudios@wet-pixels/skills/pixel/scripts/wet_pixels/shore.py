"""Continuous brush coordinates along islands, shorelines and cutouts.

The input is a scalar field sampled at pixel centres. Nonnegative values
are inside. A contour is oriented so that (dy, -dx) points in, in physical
coordinates. Lengths and distances are measured before projecting the Y
axis by pitch. Points and foot positions are always in drawing pixels.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import ceil, floor, hypot, isfinite


@dataclass(frozen=True)
class Path:
    xy: object
    s: object
    closed: bool

    @property
    def length(self):
        return float(self.s[-1])

    def sample(self, station):
        """Return XY positions on the stroke. Closed contours wrap."""
        import numpy as np

        t = np.asarray(station, dtype=float)
        if not np.isfinite(t).all():
            raise ValueError("Supply finite distances")
        if self.closed:
            t = t % self.length
        elif (t < 0.0).any() or (t > self.length).any():
            raise ValueError("Outside an open contour")
        return np.stack([np.interp(t, self.s, p) for p in self.xy.T], axis=-1)


@dataclass(frozen=True)
class Margin:
    paths: tuple[Path, ...]
    owner: object
    distance: object
    normal: object
    foot: object
    station: object


def _traces(a, pitch):
    """Join crossings by source edge, including exact hits on grid vertices."""
    import numpy as np

    high = a >= 0.0
    along = high[:, 1:] != high[:, :-1]
    across = high[1:] != high[:-1]
    active = along[:-1] | along[1:] | across[:, :-1] | across[:, 1:]
    links = {}
    points = {}

    def split(v, w):
        # A ratio of absolute magnitudes survives subtraction overflow.
        x, y = abs(v), abs(w)
        return 1.0 / (1.0 + y / x) if x > y else (x / y) / (1.0 + x / y)

    for y, x in zip(*[u.tolist() for u in np.nonzero(active)]):
        edges = ((x, y, 0), (x + 1, y, 1), (x, y + 1, 0), (x, y, 1))
        v = [float(a[y, x]), float(a[y, x + 1]), float(a[y + 1, x + 1]), float(a[y + 1, x])]
        enter = []
        leave = []
        for i, k in enumerate(edges):
            first = v[i]
            last = v[(i + 1) % 4]
            if (first >= 0.0) == (last >= 0.0):
                continue
            if k not in points:
                u, t, d = k
                f = split(first, last) if i < 2 else split(last, first)
                points[k] = (u + (1 - d) * f, t + d * f)
            (enter if first < 0 else leave).append(i)
        if len(enter) == 1:
            links[edges[enter[0]]] = edges[leave[0]]
        else:
            # At a bilinear saddle the sign of the interior connection
            # follows the larger product of opposite magnitudes. Resolve
            # the exact tie into distinct nonnegative islands.
            terms = [z.as_integer_ratio() for z in v]
            (u, i0), (b, i1), (c, i2), (d, i3) = terms
            left = u * c * i1 * i3
            right = b * d * i0 * i2
            connected = (left > right) if v[0] >= 0 else (left < right)
            for i in enter:
                links[edges[i]] = edges[(i - 1 if connected else i + 1) % 4]

    # Start with open paths. The orientation determines which border
    # supplies the first point. Every remaining edge belongs to a loop.
    ends = set(links.values())
    seeds = [k for k in links if k not in ends] + list(links)
    for start in seeds:
        if start not in links:
            continue
        row = [points[start]]
        k = start
        while k in links:
            k = links.pop(k)
            if points[k] != row[-1]:
                row.append(points[k])
        if len(row) < 2:
            continue
        xy = np.array(row)
        delta = np.diff(xy, axis=0)
        s = np.r_[0.0, np.cumsum(np.hypot(delta[:, 0], delta[:, 1] / pitch))]
        if not np.isfinite(s[-1]) or not (np.diff(s) > 0.0).all():
            raise ValueError("Unrepresentable contour length")
        yield Path(xy, s, k == start)


def pull(values, *, radius=12.0, pitch=1.0):
    """Measure pixel centres in the material frame of their nearest shore.

    The return distance is signed and clipped, including on a flat field.
    Outside the open band owner is -1, station and vectors are zero. At an
    exact tie the earlier path and earlier segment take precedence.
    """
    import numpy as np

    a = np.asarray(values)
    if a.ndim != 2 or min(a.shape) < 2 or a.dtype.kind not in "fiu" or not np.isfinite(a).all():
        raise ValueError("Provide a finite real field at least two by two")
    for v in (radius, pitch):
        if np.asarray(v).ndim or np.asarray(v).dtype.kind not in "fiu" or not isfinite(v) or v <= 0:
            raise ValueError("Use finite positive pitch and radius")
    radius, pitch = float(radius), float(pitch)
    if not isfinite(radius * pitch):
        raise ValueError("Unrepresentable band")
    a = np.asarray(a, dtype=float)
    h, w = a.shape
    paths = tuple(_traces(a, pitch))
    owner = np.full((h, w), -1, dtype=np.intp)
    dist = np.full((h, w), radius)
    station = np.zeros_like(dist)
    normal = np.zeros((h, w, 2))
    foot = np.zeros_like(normal)
    col = np.arange(w)
    row = np.arange(h)
    for k, path in enumerate(paths):
        for (u, v), (x, y), s in zip(path.xy, path.xy[1:], path.s):
            dx = x - u
            dy = (y - v) / pitch
            length = hypot(dx, dy)
            tx = dx / length
            ty = dy / length
            c = slice(max(0, ceil(min(u, x) - radius)), min(w, 1 + floor(max(x, u) + radius)))
            r = slice(
                max(0, ceil(min(y, v) - radius * pitch)), min(h, 1 + floor(max(y, v) + radius * pitch))
            )
            a0 = col[c] - u
            b0 = (row[r, None] - v) / pitch
            t = np.clip(a0 * tx + b0 * ty, 0.0, length)
            d = np.hypot(a0 - t * tx, b0 - t * ty)
            update = d < dist[r, c]
            if not update.any():
                continue
            dist[r, c][update] = d[update]
            owner[r, c][update] = k
            position = t[update]
            normal[r, c][update] = (ty, -tx)
            station[r, c][update] = s + position
            foot[r, c, 0][update] = u + tx * position
            foot[r, c, 1][update] = v + ty * pitch * position
    dist[a < 0] *= -1.0
    return Margin(paths, owner, dist, normal, foot, station)
