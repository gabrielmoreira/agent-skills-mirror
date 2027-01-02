"""Cut stone along a bed of grain. Operate on pigment addresses, never RGB."""

from __future__ import annotations

from dataclasses import dataclass
from math import hypot, isfinite
from random import Random


def split(guides, seed, *, roughness=0.13, pitch=2.8):
    """Return a fault path through all the artist's guide points, in order."""
    points = [(float(x), float(y)) for x, y in guides]
    if len(points) < 2 or not all(isfinite(x + y) for x, y in points):
        raise ValueError("A fault needs at least two finite guide points")
    if not isfinite(roughness) or not 0 <= roughness <= 0.35 or not isfinite(pitch) or pitch <= 0:
        raise ValueError("Use positive spacing and roughness in 0..0.35")
    rng = Random(seed)
    trace = [points[0]]

    def run(a, b, level):
        x, y = a
        dx = b[0] - x
        dy = b[1] - y
        if hypot(dx, dy) <= pitch or level == 0:
            trace.append(b)
            return
        t = rng.uniform(0.36, 0.64)
        turn = rng.uniform(-roughness, roughness)
        m = x + t * dx - turn * dy, y + t * dy + turn * dx
        run(a, m, level - 1)
        run(m, b, level - 1)

    for a, b in zip(points, points[1:]):
        run(a, b, 15)
    return trace


@dataclass(frozen=True)
class Tooth:
    """Size in pixels, slope dy/dx, fraction struck, shade contrast, cut lip."""

    size: tuple[float, float]
    slope: float
    rate: float
    strength: float
    edge: float = 0.15

    def __post_init__(self):
        w, h = self.size
        if (
            not all(isfinite(v) for v in (w, h, self.slope, self.rate, self.strength, self.edge))
            or min(w, h) < 0.5
            or not 0 <= self.rate <= 1
            or not 0 <= self.strength <= 32
            or not 0 <= self.edge <= 1
        ):
            raise ValueError("Check chisel size, slope, strike rate, shade steps and edge")


def facets(size, teeth, seed, *, origin=(0, 0)):
    """Layer directions of fractured grain. Return signed displacements in ramp steps.

    Integer world addresses seed unbounded cells. Match adjacent cuts by
    passing their common origin offsets and reusing a seed. No raster border
    is read and the result is independent of crop and visit order.
    """
    import numpy as np

    w, h = size
    x0, y0 = origin
    if not all(type(v) is int for v in (w, h, x0, y0, seed)) or min(w, h) <= 0:
        raise ValueError("Use a positive integer canvas with integer origin and seed")
    if w * h > 4194304:
        raise ValueError("Work on patches up to 2^22 pixels")
    y, x = np.ogrid[y0 : y0 + h, x0 : x0 + w]
    signal = np.zeros((h, w))

    def salts(u, v, k):
        # Wrap intentionally at each uint32 multiply.
        a = u.astype(np.uint32) * np.uint32(972663749) + v.astype(np.uint32) * np.uint32(78233)
        a = a + np.uint32(k & 0xFFFFFFFF)
        a ^= a >> 16
        a *= np.uint32(0x7FEB352D)
        a ^= a >> 15
        a *= np.uint32(0x846CA68B)
        a ^= a >> 16
        return a

    for j, tooth in enumerate(teeth):
        length, width = tooth.size
        cosine = 1.0 / hypot(1.0, tooth.slope)
        u = cosine * (x + tooth.slope * y) / length
        v = cosine * (y - tooth.slope * x) / width
        a = np.floor(u).astype(np.int64)
        b = np.floor(v).astype(np.int64)
        depth = np.full((h, w), np.inf)
        second = np.full_like(depth, np.inf)
        light = np.zeros_like(depth)
        active = np.zeros_like(depth)
        tilt = np.zeros_like(depth)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                cell = salts(a + dx, b + dy, seed + j * 374761393)
                du = u - (a + dx + 0.14 + 0.72 * (cell & 255) / 255.0)
                dv = v - (b + dy + 0.14 + 0.72 * ((cell >> 8) & 255) / 255.0)
                # Skewed bevels. A shallow facet terminates in a sharp step.
                r = du * du + dv * dv
                pick = r < depth
                second = np.where(pick, depth, np.minimum(r, second))
                depth = np.minimum(depth, r)
                active = np.where(pick, ((cell >> 16) & 255) < tooth.rate * 256.0, active)
                light = np.where(pick, ((cell >> 24) - 127.5) / 127.5, light)
                tilt = np.where(pick, du * 0.28 + dv, tilt)
        lip = np.where(second - depth < tooth.edge, -np.sign(tilt) * 0.56, 0.0)
        signal += (light + lip) * active * tooth.strength
    return signal


def cut(plate, stops, teeth, seed, *, origin=(0, 0), pressure=None):
    """Relight only listed addresses. Coverage and control bytes travel intact.

    Pressure is an optional L-mode image. Darker areas receive fewer cuts.
    The returned image is independent of the source and uses no new pigments.
    """
    import numpy as np
    from PIL import Image

    ids = [mark.address for mark in stops]
    if not ids or len(ids) != len(set(ids)) or not all(type(i) is int and 1 <= i <= 65535 for i in ids):
        raise ValueError("Use a ramp of distinct nonzero pigment addresses")
    if plate.mode != "RGBA":
        raise ValueError("Use an RGBA address plate")
    field = facets(plate.size, teeth, seed, origin=origin)
    if pressure is not None:
        if pressure.size != plate.size or pressure.mode != "L":
            raise ValueError("Use a grayscale pressure sheet the size of the drawing")
        field *= np.asarray(pressure) / 255.0
    raw = np.array(plate)
    slot = raw[:, :, 0].astype(np.uint16) + raw[:, :, 1].astype(np.uint16) * 256
    index = np.full(65536, -1, dtype=np.int32)
    index[ids] = np.arange(len(ids))
    tone = index[slot]
    mask = (tone >= 0) & (raw[:, :, 3] > 0)
    target = np.asarray(ids)[np.rint(tone[mask] + field[mask]).astype(int).clip(0, len(ids) - 1)]
    raw[:, :, 0][mask] = target % 256
    raw[:, :, 1][mask] = target // 256
    return Image.fromarray(raw)
