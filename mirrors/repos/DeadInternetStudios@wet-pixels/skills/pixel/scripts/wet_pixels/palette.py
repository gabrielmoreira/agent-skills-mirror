"""One column per paint, one row per lighting or costume key.

The first row contains the exact source RGB. Keep transparency in the
cels. A material that needs a distinct response gets its own strip.
"""

from __future__ import annotations

import math
from copy import deepcopy
from pathlib import Path

from PIL import Image

from .brush import hex_color, integer, rgba
from .drawing import read_png
from .vault import read_json

MAX_COLORS = 4096
MAX_KEYS = 64


def _rgb(c):
    r, g, b, a = rgba(c)
    if a != 255:
        raise ValueError("Swatches in a palette strip must be opaque RGB")
    return r, g, b


class Palette:
    def __init__(self, colors):
        """Map each source colour to an equally long list of alternative RGBs."""
        if not isinstance(colors, dict) or not 1 <= len(colors) <= MAX_COLORS:
            raise ValueError("Provide 1 to 4096 distinct colours for a palette")
        self.columns = {}
        self.last = 0
        for key, row in colors.items():
            color = _rgb(key)
            if color in self.columns:
                raise ValueError(f"Duplicate source colour {key}")
            if not isinstance(row, (list, tuple)) or not 1 <= len(row) < MAX_KEYS:
                raise ValueError("Each source colour needs 1 to 63 alternatives")
            if self.last and self.last != len(row):
                raise ValueError("All colours must have the same number of alternatives")
            self.last = len(row)
            self.columns[color] = [color, *(_rgb(value) for value in row)]

    @classmethod
    def load(cls, path):
        path = Path(path)
        if path.suffix.lower() == ".json":
            return cls(read_json(path))
        im = read_png(path)
        if not 2 <= im.height <= MAX_KEYS or im.width > MAX_COLORS:
            raise ValueError("A palette strip needs 2 to 64 rows and up to 4096 columns")
        colors = {}
        for x in range(im.width):
            key = _rgb(im.getpixel((x, 0)))
            if key in colors:
                raise ValueError(f"Duplicate source colour in column {x}")
            colors[key] = [im.getpixel((x, y)) for y in range(1, im.height)]
        return cls(colors)

    @classmethod
    def from_drawing(cls, doc, alternatives=1):
        """Seed the strip with actual painted colours, including unnamed touch-ups."""
        integer(alternatives, 1, MAX_KEYS - 1, label="alternative keys")
        colors = {}
        for layer in doc.layers:
            if layer.role != "paint":
                continue
            for im in layer.images:
                found = im.getcolors(MAX_COLORS + 1)
                if found is None:
                    # Different alpha values may share one RGB column.
                    for c in _pixels(im):
                        if c[3]:
                            colors[c[:3]] = None
                            if len(colors) > MAX_COLORS:
                                break
                else:
                    colors.update((c[:3], None) for _, c in found if c[3])
                if len(colors) > MAX_COLORS:
                    raise ValueError("Over 4096 source colours. Split the drawing by material.")
        ordered = dict.fromkeys(rgba(v)[:3] for v in doc.palette.values() if rgba(v)[:3] in colors)
        ordered.update(dict.fromkeys(sorted(colors)))
        return cls({c: [c] * alternatives for c in ordered})

    def strip(self, *, sorted_keys=False):
        """For the Godot shader, sort columns by the first row for exact lookup."""
        keys = sorted(self.columns) if sorted_keys else list(self.columns)
        im = Image.new("RGB", (len(keys), 1 + self.last))
        im.putdata([self.columns[c][i] for i in range(1 + self.last) for c in keys])
        return im

    def _step(self, phase):
        if type(phase) not in (int, float) or not 0 <= phase <= self.last:
            raise ValueError(f"Choose a palette key or fraction in 0..{self.last}")
        return math.floor(phase * 256 + 0.5)

    def mapping(self, phase):
        step = self._step(phase)
        i = min(step // 256, self.last - 1)
        w = step - i * 256
        return {
            k: tuple((a * (256 - w) + b * w + 128) // 256 for a, b in zip(row[i], row[i + 1]))
            for k, row in self.columns.items()
        }

    def apply(self, image, phase):
        """Replace only exact RGBs in visible pixels. Preserve coverage."""
        if image.mode != "RGBA":
            raise ValueError("Use an RGBA image with a palette")
        table = self.mapping(phase)
        if not phase:
            return image.copy()
        out = Image.new("RGBA", image.size)
        mapped = {(*rgb, 255): (*value, 255) for rgb, value in table.items()}
        mapped[0, 0, 0, 0] = (0, 0, 0, 0)
        for y in range(0, image.height, 64):
            block = image.crop((0, y, image.width, min(y + 64, image.height)))
            data = []
            for c in _pixels(block):
                if c in mapped:
                    data.append(mapped[c])
                elif c[3] and c[:3] in table:
                    data.append((*table[c[:3]], c[3]))
                else:
                    data.append(c)
            block.putdata(data)
            out.paste(block, (0, y))
        return out

    def reveal(self, image, delay, front, *, start=0, end=1, width=16):
        """Pass through the palette keys in the order painted in an L mask.

        A pixel starts at its grey value and arrives 'width' ticks later.
        Run front from 0 to 255 + width. Use width=1 for a hard edge.
        """
        if image.mode != "RGBA" or delay.mode != "L" or image.size != delay.size:
            raise ValueError("Provide RGBA paint and a matching L delay map")
        width = integer(width, 1, 255, label="width")
        front = integer(front, 0, 255 + width, label="front")
        a, b = self._step(start), self._step(end)
        if front == 0 or a == b:
            return self.apply(image, start)
        if front == 255 + width:
            return self.apply(image, end)
        steps = []
        for d in range(256):
            u = min(width, max(0, front - d))
            steps.append((a * (width - u) + b * u + width // 2) // width)
        # Sparse memoization keeps the work proportional to the combinations
        # of paint and local time actually in view, even on a large palette.
        out = Image.new("RGBA", image.size)
        for y in range(0, image.height, 64):
            box = (0, y, image.width, min(y + 64, image.height))
            block = image.crop(box)
            seen = {}
            rows = [seen.setdefault(q, {}) for q in steps]
            data = []
            for c, d in zip(_pixels(block), delay.crop(box).tobytes()):
                colors = rows[d]
                if c in colors:
                    value = colors[c]
                elif c[3] and (keys := self.columns.get(c[:3])):
                    q = steps[d]
                    i = min(q // 256, self.last - 1)
                    w = q - i * 256
                    rgb = tuple((m * (256 - w) + n * w + 128) // 256 for m, n in zip(keys[i], keys[i + 1]))
                    value = colors[c] = (*rgb, c[3])
                else:
                    value = c
                data.append(value)
            block.putdata(data)
            out.paste(block, (0, y))
        return out

    def branch(self, doc, phase):
        """Keep socket positions, auxiliary maps and timing byte for byte."""
        out = deepcopy(doc)
        changes = self.mapping(phase)
        for k, v in out.palette.items():
            r, g, b, a = rgba(v)
            if a and (r, g, b) in changes:
                out.palette[k] = hex_color((*changes[r, g, b], a))
        for layer in out.layers:
            if layer.role == "paint":
                layer.images = [self.apply(im, phase) for im in layer.images]
        return out


def _pixels(im):
    if hasattr(im, "get_flattened_data"):
        if im.height > 64:
            return (
                pixel
                for y in range(0, im.height, 64)
                for pixel in im.crop((0, y, im.width, min(im.height, y + 64))).get_flattened_data()
            )
        return im.get_flattened_data()
    return im.getdata()
