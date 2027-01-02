"""Cut a paint mesh at the waterline and project through a flat interface.

Use world coordinates x (right), y (toward the eye on the ground), z (up).
The artist supplies the animated surface distortion after pigment selection.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, sqrt
from numbers import Real


def _finite(v):
    return isinstance(v, Real) and not isinstance(v, bool) and isfinite(v)


@dataclass(frozen=True)
class Glass:
    """Orthographic view. Tilt is the sine of the eye's angle above the water."""

    tilt: float
    index: float = 1.333

    def __post_init__(self):
        if not (_finite(self.tilt) and 0.0 < self.tilt <= 1.0):
            raise ValueError("View the surface from above")
        if not (_finite(self.index) and self.index >= 1.0):
            raise ValueError("Use a refractive index of at least one")

    @property
    def rise(self):
        return sqrt(1.0 - self.tilt**2)

    @property
    def ratio(self):
        # Snell's law, ratio of the two tangents. Use the incident sine
        # only through cos^2 so the zenith limit is still well-defined.
        if self.index == 1.0:
            return 1.0
        return (
            self.tilt
            / self.index
            / sqrt((1.0 - 1.0 / self.index) * (1.0 + 1.0 / self.index) + (self.tilt / self.index) ** 2)
        )

    def lift(self, z):
        """Screen rise of a point z units above the plane, negative below."""
        if not _finite(z):
            raise ValueError("Use a finite elevation")
        return self.rise * (z if z >= 0 else self.ratio * z)

    def project(self, points, *, height=0.0, origin=(0.0, 0.0)):
        """Return (..., x, y, depth), with the projected pivot at origin.

        Height is the elevation of the object pivot. Positive depth faces the
        artist, as in paintmesh.sample. The local z coordinate is its true
        height relative to the pivot and is left unchanged in the input.
        """
        import numpy as np

        a = np.asarray(points, dtype=np.float64)
        screen = np.asarray(origin, dtype=np.float64)
        if (
            a.ndim < 1
            or a.shape[-1] != 3
            or screen.shape != (2,)
            or not np.isfinite(a).all()
            or not np.isfinite(screen).all()
        ):
            raise ValueError("Use finite positions and a two-dimensional origin")
        if not _finite(height):
            raise ValueError("Use a finite height")
        x, y, z = np.moveaxis(a, -1, 0)
        # Integrate apparent distance from the pivot, with a kink at z=-height.
        if height >= 0.0:
            dry = np.maximum(z, -height)
            wet = z - dry
        else:
            wet = np.minimum(z, -height)
            dry = z - wet
        up = dry + wet * self.ratio
        return np.stack(
            (screen[0] + x, screen[1] + self.tilt * y - self.rise * up, self.rise * y + self.tilt * up),
            axis=-1,
        )


def wash(glass, segments, pixels):
    """Height of the nearest projected stroke at each painted pixel.

    Supply world endpoints (n, 2, 3) and any array of pixel centres (..., 2).
    Work on both sides of each bend at the interface, even when refraction
    makes a line double back in projection. Prefer the visible (frontmost)
    part at ties. A positive result is in air. Zero is the wet outline.

    This partitions existing strokes and their antialias or outline pixels
    without independently rasterising halves that might overlap or leave gaps.
    """
    import numpy as np

    lines = np.asarray(segments, dtype=np.float64)
    centres = np.asarray(pixels, dtype=np.float64)
    if lines.ndim != 3 or lines.shape[1:] != (2, 3) or not len(lines) or not np.isfinite(lines).all():
        raise ValueError("Supply finite pairs of xyz endpoints")
    if centres.ndim < 1 or centres.shape[-1] != 2 or not np.isfinite(centres).all():
        raise ValueError("Supply finite pairs of screen coordinates")
    a, b = lines[:, 0], lines[:, 1]
    z = lines[:, :, 2]
    cut = (z[:, 0] < 0.0) != (z[:, 1] < 0.0)
    if cut.any():
        w = z[cut, 0] / (z[cut, 0] - z[cut, 1])
        mid = (1.0 - w[:, None]) * a[cut] + w[:, None] * b[cut]
        mid[:, 2] = 0.0
        a = np.vstack((a[~cut], a[cut], mid))
        b = np.vstack((b[~cut], mid, b[cut]))
    left, right = glass.project(a), glass.project(b)
    d = right - left
    length2 = d[:, 0] ** 2 + d[:, 1] ** 2
    # For a collapsed segment select the nearer end of the sight line.
    end = d[:, 2] > 0.0
    out = np.empty(centres.shape[:-1], dtype=np.float64)
    height = out.reshape(-1)
    dots = centres.reshape(-1, 2)
    batch = max(1, 131072 // len(a))
    for j in range(0, len(dots), batch):
        xy = dots[j : j + batch]
        x = xy[:, 0, None] - left[:, 0]
        y = xy[:, 1, None] - left[:, 1]
        q = x * d[:, 0] + y * d[:, 1]
        t = np.divide(q, length2, where=length2 > 0.0, out=np.broadcast_to(end, q.shape).astype(float))
        t = np.clip(t, 0.0, 1.0)
        delta = (x - t * d[:, 0]) ** 2 + (y - t * d[:, 1]) ** 2
        close = delta <= np.min(delta, axis=1, keepdims=True) + 1e-14
        pick = np.argmax(np.where(close, left[:, 2] + d[:, 2] * t, -np.inf), axis=1)
        f = t[np.arange(len(xy)), pick]
        height[j : j + len(xy)] = (1.0 - f) * a[pick, 2] + f * b[pick, 2]
    return out


def split(vertices, triangles, *, height=0.0):
    """Split straddling triangles without averaging across the interface.

    Vertex columns are x, y, z, followed by any continuous paint coordinates.
    The original vertices stay first. Each shared edge receives exactly one
    new vertex at z=-height. Face order and winding survive the split.
    """
    import numpy as np

    v = np.asarray(vertices, dtype=np.float64)
    t = np.asarray(triangles)
    if v.ndim != 2 or v.shape[1] < 3 or not np.isfinite(v).all() or not _finite(height):
        raise ValueError("Use finite geometry and height")
    if (
        t.ndim != 2
        or t.shape[1] != 3
        or t.dtype.kind not in "ui"
        or (t.size and (t.min() < 0 or t.max() >= len(v)))
    ):
        raise ValueError("Use triangles indexing the supplied vertices")
    t = t.astype(np.int64, copy=False)
    z = v[:, 2] + height
    tri = z[t]
    cross = np.flatnonzero((tri.min(axis=1) < 0.0) & (tri.max(axis=1) > 0.0))
    if not len(cross):
        return v, t
    edges = {}
    points = []
    parts = []

    def meet(a, b):
        u, w = sorted((a, b))
        if (u, w) not in edges:
            k = z[u] / (z[u] - z[w])
            vec = (1.0 - k) * v[u] + k * v[w]
            vec[2] = -height
            edges[u, w] = len(v) + len(points)
            points.append(vec)
        return edges[u, w]

    start = 0
    for i in cross:
        parts.append(t[start:i])
        top = []
        bottom = []
        src = t[i].tolist()
        for a, b in zip(src, src[1:] + src[:1]):
            if z[a] >= 0.0:
                top.append(a)
            if z[a] <= 0.0:
                bottom.append(a)
            if z[a] < 0.0 < z[b] or z[b] < 0.0 < z[a]:
                j = meet(a, b)
                top.append(j)
                bottom.append(j)
        for q in (top, bottom):
            parts.append([[q[0], q[j], q[j + 1]] for j in range(1, len(q) - 1)])
        start = i + 1
    parts.append(t[start:])
    return np.vstack((v, points)), np.vstack(parts)


@dataclass(frozen=True)
class Crossing:
    """A material point touching the plane. Velocity is in world units/second."""

    index: int
    time: float
    point: tuple[float, float]
    velocity: tuple[float, float, float]
    rising: bool


def crossings(seconds, tracks):
    """Where the tracks pierce z=0. Dense samples, linear between knots.

    Input shape is (times, points, 3). A run along the plane fires once at
    first contact if it eventually crosses, never for a grazing touch.
    Positions hit the exact plane. Chord velocity is blended at the knots.
    """
    import numpy as np

    clock = np.asarray(seconds, dtype=np.float64)
    points = np.asarray(tracks, dtype=np.float64)
    if clock.ndim != 1 or len(clock) < 2 or not np.isfinite(clock).all() or np.any(np.diff(clock) <= 0):
        raise ValueError("Provide two or more strictly increasing sample times")
    if (
        points.ndim != 3
        or points.shape[2] != 3
        or len(points) != len(clock)
        or not np.isfinite(points).all()
    ):
        raise ValueError("Give each sample the same number of xyz points")
    deriv = np.gradient(points, clock, axis=0)
    z = points[..., 2]
    sign = np.sign(z)
    i, j = np.nonzero((sign[:-1] != 0) & (sign[:-1] != sign[1:]))
    hits = []
    for a, b in zip(i, j):
        stop = a + 1
        while stop < len(clock) and z[stop, b] == 0.0:
            stop += 1
        if stop == len(clock) or sign[stop, b] == sign[a, b]:
            continue
        k = z[a, b] / (z[a, b] - z[a + 1, b])
        loc = (1.0 - k) * points[a, b] + k * points[a + 1, b]
        v = (1.0 - k) * deriv[a, b] + k * deriv[a + 1, b]
        birth = clock[a] * (1.0 - k) + clock[a + 1] * k
        hits.append(
            Crossing(int(b), float(birth), tuple(loc[:2].tolist()), tuple(v.tolist()), bool(z[a, b] < 0))
        )
    return sorted(hits, key=lambda hit: (hit.time, hit.index))
