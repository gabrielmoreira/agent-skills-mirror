"""Keep a moving painting, its guides and cue boundaries on one exposure sheet.

Work in the coordinates of the scene. The artist can submit a different window
on every exposure, or no drawing at all during a rest. Offscreen RGB is also
part of a mark in a Wet Pixels guide, so the trim test considers all four bytes.
"""

from __future__ import annotations

from dataclasses import dataclass

from PIL import Image

from .brush import integer, point
from .drawing import _budget

Point = tuple[int, int]


@dataclass(frozen=True)
class Cel:
    """The top left of each registered sheet is at the same position."""

    image: Image.Image
    at: Point = (0, 0)
    guides: tuple[Image.Image, ...] = ()


@dataclass(frozen=True)
class Roll:
    """Origin of the common canvas and one image per retained exposure."""

    at: Point
    paint: tuple[Image.Image, ...]
    guides: tuple[tuple[Image.Image, ...], ...]
    holds: tuple[int, ...]
    starts: tuple[int, ...]
    lookup: tuple[int, ...]

    def xy(self, x, y):
        """Canvas coordinate of a point in the incoming reference frame."""
        return x - self.at[0], y - self.at[1]


def _trim(cel):
    if cel is None:
        return None, None
    if not isinstance(cel, Cel) or not isinstance(cel.guides, (tuple, list)):
        raise ValueError("Provide a Cel or a rest")
    x, y = point(cel.at)
    layers = (cel.image, *cel.guides)
    if any(
        not isinstance(im, Image.Image) or im.mode != "RGBA" or im.size != cel.image.size for im in layers
    ):
        raise ValueError("Match each RGBA canvas to its guides")
    _budget(*cel.image.size, 1, len(layers))
    boxes = [box for im in layers if (box := im.getbbox(alpha_only=False))]
    if not boxes:
        return None, len(layers)
    a, b, u, v = zip(*boxes)
    left, t, r, h = min(a), min(b), max(u), max(v)
    payload = tuple(im.crop((left, t, r, h)).tobytes() for im in layers)
    return (x + left, y + t, r - left, h - t, payload), len(layers)


def gather(cels, holds, *, fences=(), border=1):
    """Trim the union, merging adjacent byte-identical marks at identical positions.

    Each entry in fences is an input index to start on its own cel, e.g. a
    contact on an otherwise held frame. Rest entries use None. The first
    non-None input sets the number of guides. A wholly empty roll retains
    one pixel at the incoming origin plus the requested border. A retained
    cel never exceeds the native maximum hold of 600 seconds.
    """
    border = integer(border, 0, 4095, label="border")
    fresh = {integer(i, 0, 2**31 - 1, label="exposure boundary") for i in fences}
    count = None
    data = []
    times = []
    starts = []
    lookup = []
    area = (1, 1)
    bounds = None
    for i, (cel, ms) in enumerate(zip(cels, holds, strict=True)):
        integer(ms, 1, 600000, label="hold (ms)")
        patch, n = _trim(cel)
        if n is not None:
            if count is not None and count != n:
                raise ValueError("Keep the number of guides fixed across exposures")
            count = n
        if data and i not in fresh and data[-1] == patch and times[-1] + ms <= 600000:
            times[-1] += ms
        else:
            if patch is not None:
                x, y, w, h, _ = patch
                if bounds is None:
                    bounds = x, y, x + w, y + h
                else:
                    left, t, r, b = bounds
                    bounds = min(left, x), min(t, y), max(r, x + w), max(b, y + h)
            left, t, r, b = bounds or (0, 0, 1, 1)
            area = (r - left + 2 * border, b - t + 2 * border)
            data.append(patch)
            starts.append(i)
            times.append(ms)
        # A first, transparent drawing can introduce guides on a held rest.
        _budget(*area, len(data), count or 1)
        lookup.append(len(data) - 1)
    if not data or any(i >= len(lookup) for i in fresh):
        raise ValueError("Provide exposures and boundaries inside the roll")
    left, top, *_ = bounds or (0, 0, 1, 1)
    at = left - border, top - border
    point((-at[0], -at[1]))

    def canvas(patch, j):
        im = Image.new("RGBA", area)
        if patch is not None:
            x, y, w, h, planes = patch
            im.paste(Image.frombytes("RGBA", (w, h), planes[j]), (x - at[0], y - at[1]))
        return im

    paint, *layers = (tuple(canvas(patch, j) for patch in data) for j in range(count or 1))
    return Roll(at, paint, tuple(layers), tuple(times), tuple(starts), tuple(lookup))
