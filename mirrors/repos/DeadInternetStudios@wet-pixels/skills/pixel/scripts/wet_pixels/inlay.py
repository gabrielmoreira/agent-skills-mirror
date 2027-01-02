"""Hand-painted replacements for recurring motifs in an exposure sheet.

Capture patterns on the source pixels, then stamp their higher-resolution
counterparts onto the copy. A match never reads neighbours in another cel,
including at the borders of packed sprite sheets. Rules run in drawing order
and every match sees the unchanged source.
"""

from __future__ import annotations

from dataclasses import dataclass
from PIL import Image, ImageOps

from .brush import rgba


def colour(k):
    if isinstance(k, str) and len(k) in (6, 8) and k[0] != "#":
        k = "#" + k
    r, g, b, a = rgba(k)
    return 0 if not a else r + 256 * g + 65536 * b + 16777216 * a


@dataclass(frozen=True)
class Inlay:
    match: tuple
    image: Image.Image
    offset: tuple[int, int]

    @classmethod
    def make(cls, source, legend, marks, palette, *, offset=(0, 0)):
        """Dot ignores a source position. On the stamp dot leaves paint visible.

        A source legend entry can be one colour or a list of alternatives.
        A zero-alpha destination mark keeps the underlying paint.
        """
        if not source or not marks:
            raise ValueError("Both source and stamp must have rows")
        if not all(row and len(row) == len(source[0]) for row in source):
            raise ValueError("Match rows must have the same positive width")
        if not all(row and len(row) == len(marks[0]) for row in marks):
            raise ValueError("Stamp rows must have the same positive width")
        if (
            not isinstance(offset, (tuple, list))
            or len(offset) != 2
            or not all(type(v) is int for v in offset)
        ):
            raise ValueError("Use integer pixel offsets")

        def options(c):
            if c == ".":
                return None
            value = legend[c]
            if isinstance(value, (list, set, frozenset)):
                if not value:
                    raise ValueError("Empty match set")
                return tuple(sorted({colour(k) for k in value}))
            return (colour(value),)

        match = tuple(tuple(options(c) for c in row) for row in source)
        if not any(k for row in match for k in row):
            raise ValueError("Supply at least one match colour")
        data = b"".join(
            (colour(palette[c]) if c != "." else 0).to_bytes(4, "little") for row in marks for c in row
        )
        image = Image.frombytes("RGBA", (len(marks[0]), len(marks)), data)
        return cls(match, image, tuple(offset))

    def reflect(self, scale=2):
        """Reflect both the match and its offset about the matched rectangle."""
        if type(scale) is not int or scale < 1:
            raise ValueError("Use a positive integer scale")
        offset = (len(self.match[0]) * scale - self.offset[0] - self.image.width, self.offset[1])
        return Inlay(tuple(row[::-1] for row in self.match), ImageOps.mirror(self.image), offset)


def apply(source, painted, stamps, *, cell=None, report=None):
    """Make a new sheet. Record (stamp index, source x, source y) if requested."""
    import numpy as np

    w, h = source.size
    if cell is not None and (not isinstance(cell, (tuple, list)) or len(cell) != 2):
        raise ValueError("Expected a pair for cell dimensions")
    cw, ch = cell if cell is not None else source.size
    if not all(type(n) is int and n > 0 for n in (cw, ch, w, h)) or w % cw or h % ch:
        raise ValueError("Cell dimensions must divide the source")
    scale = painted.width // w
    if scale < 1 or (w * scale, h * scale) != painted.size:
        raise ValueError("Expected the same integer enlargement on both axes")
    if painted.mode != "RGBA":
        raise ValueError("Expected RGBA for the painted sheet")
    data = np.asarray(source.convert("RGBA")).view("<u4").reshape(h, w)
    data = np.where(data >> 24, data, 0)
    present, counts = np.unique(data, return_counts=True)
    counts = dict(zip(map(int, present), map(int, counts)))
    out = painted.copy()
    for i, stamp in enumerate(stamps):
        pattern = stamp.match
        rw, rh = len(pattern[0]), len(pattern)
        if rw > cw or rh > ch:
            continue
        tests = [
            (sum(counts.get(c, 0) for c in choices), x, y, choices)
            for y, row in enumerate(pattern)
            for x, choices in enumerate(row)
            if choices
        ]
        tests.sort()
        count, x, y, options = tests[0]
        if count == 0:
            continue
        yy, xx = np.nonzero(_any(data, options))
        xx -= x
        yy -= y
        good = (xx >= 0) & (yy >= 0) & (xx % cw <= cw - rw) & (yy % ch <= ch - rh)
        xx, yy = xx[good], yy[good]
        for _, x, y, options in tests[1:]:
            good = _any(data[yy + y, xx + x], options)
            xx, yy = xx[good], yy[good]
            if not len(xx):
                break
        mask = stamp.image.getchannel("A").point([0] + [255] * 255)
        for x, y in zip(map(int, xx), map(int, yy)):
            x0, y0 = x * scale + stamp.offset[0], y * scale + stamp.offset[1]
            x1, y1 = x0 + stamp.image.width, y0 + stamp.image.height
            a = max(x0, x // cw * cw * scale)
            b = max(y0, y // ch * ch * scale)
            u = min(x1, (x // cw + 1) * cw * scale)
            v = min(y1, (y // ch + 1) * ch * scale)
            if a >= u or b >= v:
                continue
            box = (a - x0, b - y0, u - x0, v - y0)
            out.paste(stamp.image.crop(box), (a, b), mask.crop(box))
            if report is not None:
                report.append((i, x, y))
    return out


def _any(data, options):
    matches = data == options[0]
    for colour in options[1:]:
        matches |= data == colour
    return matches
