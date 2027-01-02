"""Cut a relief directly on a cel's native pixel grid.

A brush returns the same five pigments as wet_pixels.carve. The form comes
from a pair of opposed fans of integer rays. A small ridge has to continue
into the neighbouring plane to earn a highlight. Singles, strokes and
highlight terminals are handled separately from the interiors of masses.
"""

from __future__ import annotations

from .carve import Cut, Surface


def _exposure(ink, coverage, value, contour, fixed, surface, margin, light):
    import numpy as np

    _, h, w = ink.shape
    x, y = light
    opaque = coverage[ink] >= 224
    line = contour[ink]
    mass = np.where(opaque, value[ink], -192).astype(np.int16)
    padded = np.pad(mass, ((0, 0), (3, 3), (3, 3)), constant_values=-192)

    def ray(i, j):
        u = 3 + i * x
        v = 3 + j * y
        return padded[:, v : v + h, u : u + w]

    north, west, south, east = ray(0, 1), ray(1, 0), ray(0, -1), ray(-1, 0)
    nw, ne, sw, se = ray(1, 1), ray(-1, 1), ray(1, -1), ray(-1, -1)
    # A tongue of colour may travel along two axes. Give the longer
    # axis a say in which face receives the next pigment.
    limit = mass - 25
    n, s, w0, e = (p < limit for p in (north, south, west, east))
    roof = n & ((~s) | (se >= limit))
    floor = s & ((~n) | (nw >= limit))
    shoulder = w0 & ((~e) | (se >= limit))
    flank = e & ((~w0) | (nw >= limit))
    bright = (nw < limit) & ((ray(1, 2) < limit) | (ray(2, 1) < limit))
    dark = (se < limit) & ((ray(-1, -2) < limit) | (ray(-2, -1) < limit))
    lit = (bright | roof) & ~floor
    dim = (dark | floor) & ~roof

    # Two equal runs on opposite sides make a stripe, not two tiny
    # bevels. The centre of a stripe keeps the painter's middle stop.
    def delta(a, b):
        return a.astype(np.int8) - b.astype(np.int8)

    vote = 4 * delta(roof, floor) + 3 * delta(shoulder, flank) + 2 * delta(lit, dim)
    vote += delta((ne < limit) & (sw >= limit) & n, (sw < limit) & (ne >= limit) & s)
    vote += delta((ray(1, 2) < limit) & (se >= limit), (ray(-1, -2) < limit) & (nw >= limit))
    mat = surface[ink]
    soft = (mat == Surface.SKIN) | (mat == Surface.HIDE) | (mat == Surface.WEAVE)
    leaf = mat == Surface.LEAF
    hard = (mat == Surface.METAL) | (mat == Surface.ENAMEL)
    streak = roof & (west < limit) & (east >= limit) & (ray(-2, 0) >= limit)
    vote += 2 * (hard & streak).astype(np.int8)
    vote += 2 * delta(leaf & roof & bright, leaf & floor & dark)
    vote -= 2 * (soft & roof & ~bright).astype(np.int8)
    vote -= 2 * ((mat == Surface.WOOD) & (north < limit - 31) & (ray(0, 2) >= limit) & ~w0).astype(np.int8)
    ridge = (mass > north + 20) & (mass > west + 23) & ((mass <= south + 10) | (mass <= east + 10))
    weight = np.full(ink.shape, 2, dtype=np.int8)
    weight[vote <= -4] = 1
    weight[(vote <= -9) & (mass > 83)] = 0
    weight[vote >= 4] = 3
    weight[(vote >= 8) & (ridge | leaf | hard) & ~soft] = 4
    # Keep narrow pupils, nostrils, whiskers and interior seams dark.
    weight[line] = 2
    canopy = (north < 0) & (south >= 0) & ((east >= 0) | (west >= 0))
    left = (west < 0) & (east >= 0) & (north >= 0) & (south >= 0)
    weight[line & (canopy | left)] = 3
    weight[line & (south < 0) & (north >= 0) & (west >= 0)] = 1
    pin = fixed[ink] | ~opaque | (mat == Surface.FLAT)
    if margin:
        pin[:, :margin] = True
        pin[:, -margin:] = True
        pin[:, :, :margin] = True
        pin[:, :, -margin:] = True
    weight[pin] = 2
    return weight


def facets(image, brush, *, cell=None, margin=0, light=(-1, -1)):
    """Paint one-to-one without moving the alpha silhouette or mixing colours.

    A callable brush receives an RGB tuple and returns a Cut. Fixed,
    translucent (alpha < 224) and FLAT marks use its paint pigment.
    Cells partition the sheet exactly. Margin pins that many pixels on
    each cell edge to the paint pigment. The light is a diagonal pair
    of signed units, given in image coordinates.
    """
    import numpy as np
    from PIL import Image

    if not isinstance(image, Image.Image) or min(image.size) < 1:
        raise ValueError("Provide a nonempty image")
    if type(margin) is not int or margin < 0:
        raise ValueError("Use a nonnegative integer for the protected margin")
    if cell is None:
        cell = image.size
    if (
        not isinstance(cell, (tuple, list))
        or len(cell) != 2
        or any(type(c) is not int or c <= 0 or n % c for c, n in zip(cell, image.size))
    ):
        raise ValueError("Positive cell dimensions must divide the image exactly")
    if (
        not isinstance(light, (tuple, list))
        or len(light) != 2
        or any(type(c) is not int or abs(c) != 1 for c in light)
    ):
        raise ValueError("Light is a pair of signed unit coordinates")
    w, h = cell
    rows, cols = image.height // h, image.width // w
    raw = np.asarray(image.convert("RGBA")).view("<u4").reshape(image.height, image.width)
    values, inverse = np.unique(raw, return_inverse=True)
    shape = (rows, h, cols, w)
    cells = inverse.reshape(shape).transpose(0, 2, 1, 3).reshape(-1, h, w)
    n = len(values)
    tones = np.zeros((n, 5, 4), dtype=np.uint8)
    surface = np.zeros(n, dtype=np.int16)
    level = np.zeros(n, dtype=np.int16)
    line = np.zeros(n, bool)
    fixed = np.ones(n, bool)
    mapped = {}
    for i, packed in enumerate(values):
        alpha = int(packed) >> 24
        if not alpha:
            continue
        color = tuple((int(packed) >> s) & 255 for s in (0, 8, 16))
        if color not in mapped:
            mapped[color] = brush(color)
        cut = mapped[color]
        if not isinstance(cut, Cut):
            raise TypeError("The brush must return a Cut for every visible RGB")
        tones[i, :, :3] = cut.deep, cut.shade, cut.paint, cut.light, cut.flare
        tones[i, :, 3] = alpha
        surface[i], line[i], fixed[i] = cut.material, cut.contour, cut.fixed
        level[i] = (2 * int(cut.paint[0]) + 5 * int(cut.paint[1]) + int(cut.paint[2])) // 8
    output = np.empty((*cells.shape, 4), dtype=np.uint8)
    chunk = max(1, 240000 // (w * h))
    for j in range(0, len(output), chunk):
        ink = cells[j : j + chunk]
        weight = _exposure(ink, tones[:, 2, 3], level, line, fixed, surface, margin, light)
        output[j : j + chunk] = tones[ink, weight]
    return Image.fromarray(
        output.reshape(rows, cols, h, w, 4).transpose(0, 2, 1, 3, 4).reshape(image.height, image.width, 4)
    )
