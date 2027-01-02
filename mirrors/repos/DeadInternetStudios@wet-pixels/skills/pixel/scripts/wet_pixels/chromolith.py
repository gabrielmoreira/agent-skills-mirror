"""Print a small opaque pixel design from isolated transparent artwork.

The source is never edited. Integrate pigment over the visible part of each
cell, then cut discrete shapes, rather than filtering the matte through the
ink. The edition can use the same material for a screen sprite or a plate.
"""

from __future__ import annotations

import math

from PIL import Image, ImageFilter

INK = (24, 25, 50)
RIM = (61, 43, 69)
GLINT = (255, 246, 191)


def _size(pic, span):
    if min(pic.size) <= 0:
        raise ValueError("Supply a canvas with positive width and height")
    if type(span) is not int or not 4 <= span <= 1024:
        raise ValueError("Choose an integer long edge of 4 to 1024 pixels")
    return tuple(max(1, round(d * span / max(pic.size))) for d in pic.size)


def _budget(n):
    if type(n) is not int or not 2 <= n <= 256:
        raise ValueError("Choose 2 to 256 pigments")


def _roll(array, dx, dy):
    import numpy as np

    out = np.roll(array, (dy, dx), axis=(0, 1))
    if dx > 0:
        out[:, :dx] = 0
    elif dx < 0:
        out[:, dx:] = 0
    if dy:
        if dy > 0:
            out[:dy] = 0
        else:
            out[dy:] = 0
    return out


def _separate(rgb, paper):
    import numpy as np

    # In the bright paper copy keep a warm highlight and a cool ink shadow.
    # In a cutout hold a wider span between the lip and the underside.
    rgb = rgb.astype("float32")
    y = (rgb[:, :, 0] * 0.28 + rgb[:, :, 1] * 0.58 + rgb[:, :, 2] * 0.14)[:, :, None]
    shade = np.clip((117.0 - y) / 113.0, 0.0, 1.0)
    mid = 1.0 - np.square(y / 128.0 - 1.0)
    ink = rgb + (rgb - y) * (0.35 + mid * 0.31)
    ink += (y - 134.0) * (0.15 if paper else 0.24)
    ink += shade * np.array([3, 3, 33], dtype="float32")
    ink += (1.0 - shade) * np.array([6, 3, -4], dtype="float32")
    return np.clip(ink, (18, 19, 38), (255, 250, 229)).astype("uint8")


def _pigments(rgb, active, n):
    """Populate the palette from visible ink alone. No colour-key background."""
    import numpy as np

    samples = rgb[active]
    # Give a rare stripe some of the weight of the dominant ground colour.
    # Otherwise a thin blue fin disappears into the red flank beside it.
    bins = samples.astype("uint16") >> 5
    codes = bins[:, 0] * 64 + bins[:, 1] * 8 + bins[:, 2]
    counts = np.bincount(codes)[codes]
    weight = np.clip(np.rint(np.sqrt(len(samples) * 0.16 / counts)), 1, 9).astype("intp")
    pool = np.concatenate((samples, np.repeat(samples, weight, axis=0)))
    palette = Image.fromarray(pool.reshape((-1, 1, 3))).quantize(
        colors=n, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE
    )
    out = np.zeros_like(rgb)
    out[active] = np.asarray(palette.convert("RGB")).reshape((-1, 3))[: len(samples)]
    return out


def _accents(cel, sample, live):
    """Protect narrow ribbons of contrasting paint and the dark edge of a scale."""
    import numpy as np

    w, h = sample.size
    # Limit temporary storage for a large canvas.
    factor = 4 if max(w, h) <= 144 else 2
    probes = cel.resize((w * factor, h * factor), Image.Resampling.NEAREST)
    grid = np.asarray(probes).reshape(h, factor, w, factor, 4)
    chips = grid.transpose(0, 2, 1, 3, 4).reshape(h, w, -1, 4)
    good = chips[:, :, :, 3] >= 100
    paint = chips[:, :, :, :3].astype("float32")
    average = np.asarray(sample)[:, :, :3].astype("float32")
    # A squared opponent distance separates an actual coloured line from
    # highlights and background shades of the same pigment.
    delta = paint - average[:, :, None, :]
    chroma = np.ptp(delta, axis=3)
    sat = np.ptp(paint, axis=3)
    difference = np.where(good, chroma + sat * 0.35, 0)
    pick = np.argmax(difference, axis=2)
    ys, xs = np.ogrid[:h, :w]
    accent = paint[ys, xs, pick]
    distinct = chroma[ys, xs, pick]
    touches = (good & (chroma > 58) & (sat > 46)).sum(axis=2)
    chosen = (distinct >= 73) & (sat[ys, xs, pick] >= 49) & live & (touches >= max(1, factor - 2))
    peak = np.where(good, delta.mean(axis=3), 0).min(axis=2)
    rgb = average + np.minimum(peak + 9, 0)[:, :, None] * 0.41
    outside = ~live
    border = (
        outside
        | np.pad(outside, 1, constant_values=True)[1:-1, :-2]
        | np.pad(outside, 1, constant_values=True)[1:-1, 2:]
    )
    border |= (
        np.pad(outside, 1, constant_values=True)[:-2, 1:-1]
        | np.pad(outside, 1, constant_values=True)[2:, 1:-1]
    )
    near = border | _roll(border, 0, 1) | _roll(border, 0, -1)
    # Reserve strong accents for the contour. A scale on a broad flank
    # should borrow the surrounding hue and contribute a small change of tone.
    strength = np.where(border, 0.86, np.where(near, 0.47, 0.09))[:, :, None]
    rgb[chosen] += ((accent - rgb) * strength)[chosen]
    chosen &= border
    return np.clip(rgb, 0, 255), chosen


def _eye(out, active, eye):
    if eye is None:
        return
    x, y, radius = eye
    h, w = active.shape
    x = min(w - 1, int(x * w))
    y = min(h - 1, int(y * h))
    r = min(3, max(1, round(radius * w + 0.06)))
    if not active[y, x]:
        return
    for j in range(max(y - r, 0), min(h, y + r + 1)):
        for i in range(max(x - r, 0), min(w, x + r + 1)):
            if not active[j, i]:
                continue
            if (i - x) ** 2 + (j - y) ** 2 <= r * r + int(r > 1):
                out[j, i] = INK
            elif r == 1 and j > y and w >= 38:
                out[j, i] = GLINT
    if w >= 28:
        dx = 0 if r == 1 else 1
        if y and x + dx < w and active[y - 1, x + dx]:
            out[y - 1, x + dx] = GLINT
        if y + r + 1 < h and active[y + r + 1, x]:
            out[y + r + 1, x] = GLINT


def sprite(source: Image.Image, span=64, *, pigments=14, eye=None) -> Image.Image:
    """Return a native RGBA cel, preserving the complete registered canvas.

    The longest edge is span pixels including any supplied padding. Pigments
    cover the painted fill. Two inks and a glint are reserved in addition.
    If provided, eye is (x/width, y/height, pupil_radius/width).
    """
    import numpy as np

    _budget(pigments)
    size = _size(source, span)
    if eye is not None:
        try:
            eye = tuple(eye)
            valid = len(eye) == 3 and all(math.isfinite(x) and 0 <= x <= 1 for x in eye)
        except (TypeError, OverflowError):
            valid = False
        if not valid:
            raise ValueError("Use a relative eye centre and radius")
    cel = source.convert("RGBA")
    resample = Image.Resampling.LANCZOS
    # RGBa pre-multiplies before reduction. Alpha zero must never pollute a ray.
    sample = cel.convert("RGBa").resize(size, resample).convert("RGBA")
    alpha = np.asarray(sample.getchannel("A"))
    live = alpha >= 115
    if not live.any():
        return Image.new("RGBA", size)
    neighbours = [_roll(live, x, y) for x, y in ((-1, 0), (1, 0), (0, 1), (0, -1))]
    total = sum(v.astype("uint8") for v in neighbours)
    live |= (total >= 3) & (alpha >= 56)
    # A thin spike with a strong root earns a final pixel, isolated dust does not.
    live |= (alpha >= 92) & (total == 1)
    paint, accented = _accents(cel, sample, live)
    etched = _separate(paint, False)
    out = _pigments(etched, live, pigments)
    exposed = live & (total < 4)
    lit = exposed & ~neighbours[2] & neighbours[3] & (total >= 2)
    out[exposed & ~accented] = INK
    out[lit & ~accented] = RIM
    _eye(out, live, eye)
    return Image.fromarray(np.dstack((out, live.astype("uint8") * 255)))


def page(source: Image.Image, span=160, *, pigments=28) -> Image.Image:
    """Print the entire page on an opaque surface, including its captions."""
    import numpy as np

    _budget(pigments)
    size = _size(source, span)
    pic = source.convert("RGB").resize(size, Image.Resampling.LANCZOS)
    pic = pic.filter(ImageFilter.UnsharpMask(radius=1, percent=105, threshold=9))
    return (
        Image.fromarray(_separate(np.asarray(pic), True))
        .quantize(colors=pigments, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE)
        .convert("RGB")
    )
