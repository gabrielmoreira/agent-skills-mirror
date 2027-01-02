"""Print a repeatable, palette-bound pixel block in a Brush or local Peg frame.

Two plates carry paint and coverage independently. A half-transparent mark
replaces the old ink exactly. A cut-out preserves every underlying channel.
Rotation uses the pixel centres of the full ragged block's bounding rectangle.
"""

from functools import lru_cache
from collections.abc import Mapping
from PIL import Image
from .brush import Brush, point
from .peg import Peg


@lru_cache(maxsize=1024)
def _alphabet(rows):
    return tuple(sorted(set("".join(rows)).difference(". ")))


def _plates(lines, paints, turns, mirror):
    size = max(map(len, lines)), len(lines)
    table = dict(zip(_symbols(lines), paints, strict=True))
    pixels = bytearray(size[0] * size[1] * 4)
    cover = bytearray(size[0] * size[1])
    swatches = {key: bytes(rgba) for key, rgba in table.items()}
    for j, line in enumerate(lines):
        for i, k in enumerate(line):
            if k in swatches:
                at = j * size[0] + i
                pixels[4 * at : 4 * at + 4] = swatches[k]
                cover[at] = 255

    def transform(mode, data):
        pic = Image.frombytes(mode, size, bytes(data))
        if mirror:
            pic = pic.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if turns:
            pic = pic.transpose(
                (None, Image.Transpose.ROTATE_270, Image.Transpose.ROTATE_180, Image.Transpose.ROTATE_90)[
                    turns
                ]
            )
        return pic

    return transform("RGBA", pixels), transform("L", cover)


_short_run = lru_cache(maxsize=640)(_plates)


def _symbols(rows):
    if len(rows) * max(map(len, rows)) <= 4096:
        return _alphabet(rows)
    return _alphabet.__wrapped__(rows)


def imprint(target, x, y, pattern, *, key=None, clip=False):
    """Apply rows of ink at (x,y) in the target's local coordinates.

    A dot or space leaves the cel alone, tilde cuts all four channels
    to zero. A key maps any other symbol to a colour or named swatch.
    By default the entire bounding rectangle must fit. Use clip=True
    for partially visible motifs such as trailing feathers or tile seams.
    Only small blocks are retained. The cache uses resolved colours so a
    changed palette takes effect immediately on the same pattern.
    """
    if isinstance(target, Brush):
        target = Peg(target, (0, 0))
    if not isinstance(target, Peg) or not isinstance(target.brush, Brush):
        raise TypeError("Print on a Brush or a Peg attached to a Brush")
    if type(clip) is not bool:
        raise ValueError("Choose whether to clip the block")
    if isinstance(pattern, str):
        pattern = pattern.strip("\n").splitlines()
    if (
        not isinstance(pattern, (list, tuple))
        or not pattern
        or not all(isinstance(row, str) for row in pattern)
    ):
        raise ValueError("Provide nonempty pixel rows")
    lines = tuple(pattern)
    w, h = max(map(len, lines)), len(lines)
    if not w or w * h > 4_194_304:
        raise ValueError("Use a nonempty block of at most 4,194,304 cells")
    x, y = point((x, y))
    brush = target.brush
    left, top, right, bottom = target._box(x, y, x + w - 1, y + h - 1)
    if not clip and (left < 0 or top < 0 or right >= brush.image.width or bottom >= brush.image.height):
        raise ValueError("The block would clip. Check its width, height or origin")
    if key is not None and not isinstance(key, Mapping):
        raise ValueError("Give a mapping from symbols to swatches")
    glyphs = {} if key is None else key
    paints = tuple(brush.color(None if k == "~" else glyphs.get(k, k)) for k in _symbols(lines))
    if left >= brush.image.width or top >= brush.image.height or right < 0 or bottom < 0:
        return
    plates = _short_run if w * h <= 4096 else _plates
    pic, mask = plates(lines, paints, target.turns % 4, bool(target.mirror))
    brush.image.paste(pic, (left, top), mask)
