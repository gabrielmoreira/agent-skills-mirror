"""Directional carving of ink shapes on a doubled exposure sheet.

All transfers use discrete positions in a five-stop brush. The shape pass
can keep contours dark on one side and open them on a lit side. The plane
pass reads neighbours in each cel's own frame. Tile boundaries can instead
have a protected margin. Original partial coverage and locked marks survive.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import IntEnum
from functools import lru_cache

from .refine import RGB, Ramp, refine


class Surface(IntEnum):
    FLAT = 0
    ENAMEL = 1
    HIDE = 2
    WEAVE = 3
    WOOD = 4
    LEAF = 5
    STONE = 6
    SKIN = 7
    WATER = 8
    METAL = 9


@dataclass(frozen=True)
class Cut:
    deep: RGB
    shade: RGB
    paint: RGB
    light: RGB
    flare: RGB
    material: Surface = Surface.ENAMEL
    contour: bool = False
    fixed: bool = False


def carve(image, brush, *, cell=None, margin=0, diagonals=True, thin=True):
    """Render a cel or a packed sheet with colour-specific treatment.

    A brush maps each source RGB to one Cut. The cell dimensions refer to
    the original sheet, and the margin is measured in new drawing pixels.
    """
    import numpy as np
    from PIL import Image

    if type(margin) is not int or margin < 0:
        raise ValueError("The protected margin must be a nonnegative integer")
    rule = lru_cache(maxsize=16384)(brush)

    def geometry(rgb):
        entry = rule(rgb)
        return Ramp(rgb, rgb, rgb, contour=entry.contour, fixed=entry.fixed)

    base = refine(image, geometry, cell=cell, thin=thin, diagonals=diagonals, detail=False)
    cw, ch = cell or image.size
    w, h = cw * 2, ch * 2
    stride = base.width // w
    raw = np.asarray(base).view("<u4").reshape(base.height, base.width)
    values, inverse = np.unique(raw, return_inverse=True)
    shape = (base.height // h, h, stride, w)
    indices = inverse.reshape(shape).transpose(0, 2, 1, 3).reshape(-1, h, w)
    n = len(values)
    tones = np.zeros((n, 5, 4), dtype=np.uint8)
    kind = np.zeros(n, dtype=np.int16)
    value = np.zeros(n, dtype=np.int16)
    line = np.zeros(n, bool)
    fixed = np.ones(n, bool)
    for i, pixel in enumerate(values):
        alpha = int(pixel >> 24)
        if alpha == 0:
            continue
        r = rule(tuple((int(pixel) >> shift) & 255 for shift in (0, 8, 16)))
        tones[i, :, :3] = r.deep, r.shade, r.paint, r.light, r.flare
        tones[i, :, 3] = alpha
        kind[i] = r.material
        line[i] = r.contour
        fixed[i] = r.fixed or alpha < 224 or r.material == Surface.FLAT
        value[i] = (2 * r.paint[0] + 5 * r.paint[1] + r.paint[2]) // 8
    out = np.empty((*indices.shape, 4), np.uint8)
    # Bound temporary stencil storage independently of the frame count.
    chunk = max(1, 384000 // (w * h))
    for j in range(0, len(out), chunk):
        a = indices[j : j + chunk]
        if fixed[a].all():
            out[j : j + chunk] = tones[a, 2]
            continue
        k = _light(a, tones[:, 2, 3], value, line, fixed, kind, margin)
        out[j : j + chunk] = tones[a, k]
    return Image.fromarray(
        out.reshape(-1, stride, h, w, 4).transpose(0, 2, 1, 3, 4).reshape(base.height, base.width, 4)
    )


def _light(a, coverage, value, line, fixed, kind, margin):
    import numpy as np

    _, h, w = a.shape
    paper = coverage[a] >= 224
    tone = value[a]
    contour = line[a]
    surface = kind[a]
    protected = fixed[a]
    if margin:
        protected[:, :margin] = True
        protected[:, -margin:] = True
        protected[:, :, :margin] = True
        protected[:, :, -margin:] = True
    intensity = np.zeros(a.shape, np.int16)

    # Read a local fan of rays. Treat a contour as a lip on the next form.
    # A dark interruption close to the south edge shades the lower plane.
    padded = np.pad(np.where(paper, tone, -144), ((0, 0), (6, 6), (6, 6)), constant_values=-144)

    def ray(y, x):
        return padded[:, 6 + y : 6 + y + h, 6 + x : 6 + x + w]

    north, south, west, east = ray(-1, 0), ray(1, 0), ray(0, -1), ray(0, 1)
    up = tone - north
    left = tone - west
    down = tone - south
    right = tone - east
    top = up > 23
    side = left > 30
    bottom = down > 18
    end = right > 27
    inside = ~protected & ~contour
    ridge = (north >= 0) & (up > 54)
    # A two-scale bias towards the sky above the local surface. Keep
    # isolated high-value points and avoid bevels on both edges of a wire.
    broad = (ray(-3, -1) < tone - 26) & (ray(-2, -2) < tone - 18)
    lower = (ray(3, 1) < tone - 18) & (ray(2, 2) < tone - 23)
    shoulder = (ray(-1, -1) < tone - 21) & (ray(1, 1) >= tone - 10)
    cast = (ray(1, 1) < tone - 19) & (ray(-1, -1) >= tone - 19)
    intensity += np.where(broad & ~lower, 2, 0).astype(np.int16)
    intensity -= np.where(lower & ~broad, 3, 0).astype(np.int16)
    intensity += 5 * top.astype(np.int16) + 3 * side.astype(np.int16)
    intensity -= 5 * bottom.astype(np.int16) + 3 * end.astype(np.int16)
    intensity += shoulder.astype(np.int16) - cast.astype(np.int16)
    intensity += (ridge & side).astype(np.int16)
    under = (ray(-3, -1) < tone - 54) & (ray(-1, 0) < tone - 45) & (ray(-5, -1) >= 0)
    # Keep eyes, dark outlines and their terminals as discrete marks. A
    # narrow side rim can belong to the shaded colour of the outline itself.
    exterior = (north < 0) | (west < 0)
    reverse = (south < 0) | (east < 0)
    intensity[contour] = -3
    intensity[contour & exterior & ~reverse] = 4
    intensity[contour & (north < 0) & (west < 0) & (south >= 0) & (east >= 0)] = 6
    intensity[contour & reverse & ~exterior] = -7

    # Extend a highlight along the grain only where the neighbouring
    # plane actually supports it. Repeated frames have identical marks.
    wood = inside & (surface == Surface.WOOD)
    stone = inside & (surface == Surface.STONE)
    leaf = inside & (surface == Surface.LEAF)
    soft = inside & ((surface == Surface.HIDE) | (surface == Surface.SKIN))
    needle = inside & ((surface == Surface.METAL) | (surface == Surface.ENAMEL))
    seam = (up > 34) & (down < 21)
    intensity[wood & under] -= 3
    intensity[wood & seam & (left > 21)] += 4
    intensity[stone & broad & ~lower & seam] += 2
    intensity[leaf & (ray(-2, -1) < tone - 18) & (north < tone - 8)] += 2
    intensity[leaf & lower & (south < tone - 21)] -= 2
    intensity[needle & top & (side | shoulder)] += 3
    intensity[soft & top & ~broad] -= 2
    intensity[soft & end & ~lower] += 2
    intensity[(surface == Surface.WEAVE) & inside & cast & lower] -= 2
    intensity[inside & (surface == Surface.WATER) & (up > 23) & (left < 12)] += 2
    k = np.full(a.shape, 2, dtype=np.int8)
    k[intensity <= -3] = 1
    k[intensity <= -7] = 0
    k[intensity >= 4] = 3
    k[intensity >= 9] = 4
    k[protected] = 2
    return k
