"""Small integer-grid drawing operations shared by edits and project tools."""

from __future__ import annotations

import re
from collections import deque
from dataclasses import dataclass

from PIL import Image, ImageChops, ImageDraw

CLEAR = (0, 0, 0, 0)


def integer(n, low=-32768, high=32767, *, label="coordinate"):
    if type(n) is not int or not low <= n <= high:
        raise ValueError(f"{label} must be an integer in [{low}, {high}]")
    return n


def point(p):
    if not isinstance(p, (list, tuple)) or len(p) != 2:
        raise ValueError("Expected an [x, y] pair")
    return integer(p[0]), integer(p[1])


def rgba(value):
    if value is None:
        return CLEAR
    if isinstance(value, str) and re.fullmatch(r"#[a-fA-F0-9]{6}(?:[a-fA-F0-9]{2})?", value):
        value = list(bytes.fromhex(value[1:]))
    if isinstance(value, (tuple, list)) and len(value) in (3, 4):
        result = tuple(integer(n, 0, 255, label="colour channel") for n in value)
        return (*result, 255) if len(result) == 3 else result
    raise ValueError(f"Unknown colour {value!r}. Use a swatch, #RRGGBB, #RRGGBBAA, RGB(A), or null.")


def hex_color(c):
    return "#" + bytes(c[:3] if c[3] == 255 else c).hex()


def swatches(colors):
    if not isinstance(colors, dict):
        raise ValueError("The palette maps names to colours")
    if any(not isinstance(k, str) or not k.strip() or k in (".", "~") or k.startswith("#") for k in colors):
        raise ValueError("Use named swatches. Dot, space, ~ and # are reserved.")
    return {k: hex_color(rgba(v)) for k, v in colors.items()}


@dataclass
class Selection:
    """An independently editable patch and its coverage, including selected empty cells."""

    image: Image.Image
    mask: Image.Image
    x: int
    y: int

    @property
    def box(self):
        return (self.x, self.y, self.x + self.image.width, self.y + self.image.height)

    def flip(self, horizontal=True):
        op = Image.Transpose.FLIP_LEFT_RIGHT if horizontal else Image.Transpose.FLIP_TOP_BOTTOM
        return Selection(self.image.transpose(op), self.mask.transpose(op), self.x, self.y)


class Brush:
    """An edit view of a single RGBA cel. Shapes clip deliberately. Text stamps check bounds."""

    def __init__(self, image, palette):
        self.image = image
        self.palette = palette
        self._pen = ImageDraw.Draw(image)

    def color(self, value):
        if isinstance(value, str):
            value = self.palette.get(value, value)
        return rgba(value)

    def at(self, x, y):
        x, y = point((x, y))
        if not 0 <= x < self.image.width or not 0 <= y < self.image.height:
            raise ValueError(f"({x}, {y}) is outside this cel")
        return self.image.getpixel((x, y))

    def dot(self, color, *points):
        if not points:
            raise ValueError("A dot needs a point")
        self._pen.point([point(p) for p in points], self.color(color))

    def line(self, color, *points, width=1):
        if len(points) < 2:
            raise ValueError("A line needs two or more points")
        self._pen.line(
            [point(p) for p in points], self.color(color), integer(width, 1, 1024, label="line width")
        )

    def poly(self, color, *points):
        if len(points) < 3:
            raise ValueError("A polygon needs three or more points")
        self._pen.polygon([point(p) for p in points], self.color(color))

    def rect(self, color, x0, y0, x1, y1):
        self._pen.rectangle([point((x0, y0)), point((x1, y1))], self.color(color))

    def ellipse(self, color, x0, y0, x1, y1):
        self._pen.ellipse([point((x0, y0)), point((x1, y1))], self.color(color))

    def rows(self, x, y, pattern, *, key=None):
        """Dot and space leave the old cell alone. A tilde erases it."""
        lines = pattern.strip("\n").splitlines() if isinstance(pattern, str) else pattern
        if not isinstance(lines, (list, tuple)) or not lines or not all(isinstance(s, str) for s in lines):
            raise ValueError("Provide pixel rows as a string or list of strings")
        x, y = point((x, y))
        if (
            x < 0
            or y < 0
            or x + max(map(len, lines)) > self.image.width
            or y + len(lines) > self.image.height
        ):
            raise ValueError("The stamp would clip. Check its width, height or origin")
        table = {} if key is None else key
        glyphs = {
            c: self.color(None if c == "~" else table.get(c, c))
            for line in lines
            for c in line
            if c not in ". "
        }
        for j, s in enumerate(lines):
            for i, c in enumerate(s):
                if c in glyphs:
                    self.image.putpixel((x + i, y + j), glyphs[c])

    def select(self, x0, y0, x1, y1):
        """The selection includes the last cell, like rect and ellipse."""
        self.at(x0, y0)
        self.at(x1, y1)
        if x1 < x0 or y1 < y0:
            raise ValueError("Select from top left to bottom right")
        crop = self.image.crop((x0, y0, x1 + 1, y1 + 1))
        return Selection(crop, Image.new("L", crop.size, 255), x0, y0)

    def cluster(self, x, y, *, diagonal=False, opaque=False):
        """4-connected matching colour by default. Choose a silhouette or 8-neighbours."""
        hit = self.at(x, y)
        if opaque and not hit[3]:
            raise ValueError("Pick a painted starting pixel")
        w, h = self.image.size
        pixels = self.image.load()
        mask = Image.new("L", (w, h))
        used = mask.load()
        work = deque([(x, y)])
        used[x, y] = 255
        steps = [(-1, 0), (1, 0), (0, 1), (0, -1)]
        if diagonal:
            steps.extend([(-1, 1), (1, 1), (-1, -1), (1, -1)])
        while work:
            u, v = work.popleft()
            for a, b in steps:
                i, j = u + a, v + b
                if (
                    0 <= i < w
                    and 0 <= j < h
                    and not used[i, j]
                    and (pixels[i, j][3] if opaque else pixels[i, j] == hit)
                ):
                    used[i, j] = 255
                    work.append((i, j))
        box = mask.getbbox()
        region = mask.crop(box)
        image = Image.new("RGBA", region.size)
        image.paste(self.image.crop(box), (0, 0), region)
        return Selection(image, region, *box[:2])

    def clear(self, selection=None):
        if selection is None:
            self.image.paste(CLEAR, (0, 0, *self.image.size))
        else:
            self.image.paste(CLEAR, selection.box, selection.mask)

    def fill(self, color, x, y):
        p = self.cluster(x, y)
        self.image.paste(self.color(color), p.box, p.mask)

    def paste(self, selection, dx=0, dy=0, *, clip=False, over=False):
        x = selection.x + integer(dx)
        y = selection.y + integer(dy)
        if not clip and (
            x < 0
            or y < 0
            or x + selection.image.width > self.image.width
            or y + selection.image.height > self.image.height
        ):
            raise ValueError("That move would cut off the selection")
        if over:
            self.image.alpha_composite(selection.image, (x, y))
        else:
            self.image.paste(selection.image, (x, y), selection.mask)

    def move(self, x, y, dx, dy):
        piece = self.cluster(x, y)
        # Work on a copy so a rejected move cannot erase the original.
        tmp = Brush(self.image.copy(), self.palette)
        tmp.clear(piece)
        tmp.paste(piece, dx, dy)
        self.image.paste(tmp.image)

    def remap(self, mapping, selection=None):
        """Exchange colours simultaneously, optionally inside one selection."""
        colors = {self.color(src): self.color(dst) for src, dst in mapping.items()}
        original = self.image.copy()
        for src, dst in colors.items():
            diff = ImageChops.difference(original, Image.new("RGBA", original.size, src))
            a, b, c, d = diff.split()
            mask = ImageChops.lighter(ImageChops.lighter(a, b), ImageChops.lighter(c, d)).point(
                [255] + [0] * 255
            )
            if selection is not None:
                region = Image.new("L", original.size)
                region.paste(selection.mask, (selection.x, selection.y))
                mask = ImageChops.multiply(mask, region)
            self.image.paste(dst, (0, 0, *self.image.size), mask)

    def grid(self, x=0, y=0, width=None, height=None):
        """Read a rectangle as an editable patch. '~' erases and '.' means leave alone."""
        import hashlib
        import string

        width = self.image.width - x if width is None else integer(width, 1)
        height = self.image.height - y if height is None else integer(height, 1)
        crop = self.select(x, y, x + width - 1, y + height - 1).image
        preferred = {self.color(k): k for k in sorted(self.palette) if len(k) == 1}
        preferred[CLEAR] = "~"
        alphabet = string.ascii_uppercase + string.ascii_lowercase + string.digits + "!@$%&*+/?^=;:"
        reserved = set(preferred.values())
        available = (k for k in alphabet if k not in reserved)
        symbols = {}
        symbols_used = {}
        lines = []
        for j in range(height):
            row = []
            for i in range(width):
                c = crop.getpixel((i, j))
                if c not in symbols:
                    k = preferred.get(c)
                    if k is None:
                        k = next(available, None)
                    if k is None:
                        index = 0x3400 + len(symbols)
                        while chr(index) in reserved or chr(index) in symbols_used:
                            index += 1
                        if index > 0x9FFF:
                            raise ValueError("Too many colours. Read a smaller region.")
                        k = chr(index)
                    symbols[c] = k
                    if k != "~":
                        symbols_used[k] = hex_color(c)
                row.append(symbols[c])
            lines.append("".join(row))
        return {
            "at": [x, y],
            "size": [width, height],
            "before": hashlib.sha256(crop.tobytes()).hexdigest(),
            "key": symbols_used,
            "rows": lines,
        }

    def patch(self, change):
        """Apply replacement rows only if this region still has the pixels that were inspected."""
        import hashlib

        if not isinstance(change, dict):
            raise ValueError("Read a grid before applying a patch")
        x, y = point(change.get("at"))
        w, h = point(change.get("size"))
        rows = change.get("rows")
        if (
            not isinstance(rows, list)
            or len(rows) != h
            or not all(isinstance(s, str) and len(s) == w for s in rows)
        ):
            raise ValueError(f"Provide exactly {h} rows of {w} cells. Use '.' to keep a cell.")
        current = self.select(x, y, x + w - 1, y + h - 1).image
        if hashlib.sha256(current.tobytes()).hexdigest() != change.get("before"):
            raise ValueError("The region changed. Read the grid again before patching.")
        key = change.get("key")
        if not isinstance(key, dict) or any(len(k) != 1 or k in ".~ " for k in key):
            raise ValueError("Specify a single character per swatch in key")
        missing = set("".join(rows)) - set(key) - set(".~ ")
        if missing:
            raise ValueError(f"Define {sorted(missing)!r} in the patch key")
        self.rows(x, y, rows, key=key)
