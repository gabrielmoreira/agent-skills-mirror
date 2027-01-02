"""Light in the coordinates of the lamp.

Each pixel gets three small elliptical regions of lamp positions. The first
illuminates the paint, the second is a narrower reflection, and the third
cuts a shadow. The artist sets the response and supplies the actual colours.
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image

from .palette import Palette
from .drawing import read_png
from .brush import point
from .files import require_new

LEVELS = 25
OFF = (0, 0, 0, 255)


def plane(size):
    """Start a response plane with every pixel switched off."""
    width, height = point(size)
    if not (1 <= width <= 8192 and 1 <= height <= 8192):
        raise ValueError("A field needs native dimensions between 1 and 8192")
    return Image.new("RGBA", (width, height), OFF)


def _values(image):
    if hasattr(image, "get_flattened_data"):
        return image.get_flattened_data()
    return image.getdata()


def region(center, radius):
    """Encode an elliptical footprint in a 256 × 256 box of lamp positions."""
    x, y = center
    rx, ry = (radius, radius) if type(radius) is int else radius
    if not all(type(v) is int and 0 <= v < 256 for v in (x, y, rx, ry)) or not rx * ry:
        raise ValueError("Use centres in 0..255 and integer radii in 1..255")
    return x, y, rx, ry


def _amount(data, x, y, sx, sy):
    cx, cy, rx, ry = data
    dx = abs(cx * sx - x)
    dy = abs(cy * sy - y)
    if dx >= rx or dy >= ry:
        return 0
    u, v = 64 * dx // rx, 64 * dy // ry
    return max(0, 256 - (u * u + v * v) // 16)


def _level(soft, spot, cut, strength):
    # Both implementations round only after combining the three responses.
    energy = max(0, 16 * soft + 12 * spot - 20 * cut)
    return min(LEVELS - 1, (strength * energy + 32768) // 65536)


def stack(wash, glint, shade):
    """Three native resolution RGBA planes. These are data, never alpha blend them."""
    w, h = wash.size
    out = Image.new("RGBA", (w, 3 * h), OFF)
    for i, image in enumerate((wash, glint, shade)):
        if image.mode != "RGBA" or image.size != (w, h):
            raise ValueError("Use three RGBA maps of identical size")
        out.paste(image, (0, i * h))
    return out


def pack(field):
    """Make a Godot-safe RGB texture. Put the three Y radii on a fourth page.

    Godot can replace the RGB in nearly transparent texels at import. Every
    byte here is information. This layout survives the default importer.
    """
    if field.mode != "RGBA" or field.height % 3:
        raise ValueError("Expected three stacked RGBA response planes")
    w, h = field.width, field.height // 3
    if 4 * h > 8192:
        raise ValueError("The four-page texture exceeds 8192 pixels. Split it or use more columns.")
    out = Image.new("RGB", (w, 4 * h))
    out.paste(field.convert("RGB"), (0, 0))
    radii = [field.crop((0, i * h, w, (i + 1) * h)).getchannel("A") for i in range(3)]
    out.paste(Image.merge("RGB", radii), (0, 3 * h))
    return out


def unpack(texture):
    """Return all four original bytes for each wash, glint and shade."""
    if texture.mode not in ("RGB", "RGBA") or texture.height % 4:
        raise ValueError("Expected four stacked RGB data planes")
    w, h = texture.width, texture.height // 4
    radii = texture.crop((0, 3 * h, w, 4 * h)).convert("RGB")
    out = Image.new("RGBA", (w, 3 * h))
    for i, channel in enumerate(radii.split()):
        part = texture.crop((0, i * h, w, (i + 1) * h)).convert("RGB")
        part.putalpha(channel)
        out.paste(part, (0, h * i))
    return out


class Catchlight:
    """Reference renderer. Share one field across registered cels or draw another."""

    def __init__(self, field, colors, *, spacing=(1, 1)):
        if field.mode != "RGBA" or field.height % 3 or colors.last != LEVELS:
            raise ValueError("Expected three stacked RGBA maps and a strip of original + 25 lighting keys")
        w, h = self.size = field.width, field.height // 3
        if len(spacing) != 2 or not all(type(v) is int and 1 <= v <= 32 for v in spacing):
            raise ValueError("Use two integer lamp cell sizes between 1 and 32")
        self.spacing = tuple(spacing)
        self.field = field.copy()
        self.colors = colors
        self._keys = {(*c, 255): [(*v, 255) for v in values[1:]] for c, values in colors.columns.items()}
        # Most flat planes of ink have only one or two distinct responses.
        planes = [_values(field.crop((0, i * h, w, (i + 1) * h))) for i in range(3)]
        patterns = {}
        self._lookup = [patterns.setdefault(p, len(patterns)) for p in zip(*planes)]
        regions = {}
        self._triples = [tuple(regions.setdefault(q, len(regions)) for q in p) for p in patterns]
        self._regions = tuple(regions)

    @classmethod
    def load(cls, field, strip, *, spacing=(1, 1), packed=False):
        data = read_png(Path(field))
        return cls(unpack(data) if packed else data, Palette.load(strip), spacing=spacing)

    def write(self, folder, name, *, packed=False):
        """Write the field and sorted keys. Use packed=True for the Godot shader."""
        from .vault import slug

        stem = Path(folder) / slug(name)
        field = require_new(stem.with_suffix(".field.png"))
        strip = require_new(stem.with_suffix(".keys.png"))
        data = pack(self.field) if packed else self.field
        with field.open("xb") as f:
            data.save(f, "PNG")
        with strip.open("xb") as f:
            self.colors.strip(sorted_keys=True).save(f, "PNG")

    def levels(self, lamp, strength=256):
        x, y = lamp
        if not (type(x) is int and type(y) is int and type(strength) is int and 0 <= strength <= 512):
            raise ValueError("Choose a whole pixel for the lamp and strength in 0..512")
        sx, sy = self.spacing
        power = [_amount(data, x, y, sx, sy) for data in self._regions]
        return [_level(power[d], power[g], power[h], strength) for d, g, h in self._triples]

    def paint(self, image, lamp, strength=256):
        if image.mode != "RGBA" or image.size != self.size:
            raise ValueError(f"Paint must be RGBA at {self.size}")
        levels = self.levels(lamp, strength)
        keys = self._keys
        data = []
        for c, group in zip(_values(image), self._lookup):
            if c in keys:
                data.append(keys[c][levels[group]])
            elif 0 < c[3] < 255 and (key := (*c[:3], 255)) in keys:
                data.append((*keys[key][levels[group]][:3], c[3]))
            else:
                data.append(c)
        out = Image.new("RGBA", self.size)
        out.putdata(data)
        return out


def sweep(plane, path, radius, *, width=1, cross=(0, 0), origin=(0, 0), spacing=(1, 1)):
    """Paint a moving strike of light by pairing two paths.

    At each knot give (pixel_x, pixel_y, lamp_x, lamp_y). The closest spot
    on the first path chooses the matching position on the lamp path.
    Cross moves that lamp target by (dx, dy) per pixel across the stroke.
    The two paths can turn separately, reverse, linger, or double back.
    """
    from math import floor, ceil

    if plane.mode != "RGBA" or len(path) < 2 or width <= 0:
        raise ValueError("Need an RGBA field, two or more knots and a positive width")
    if len(spacing) != 2 or not all(type(v) is int and 1 <= v <= 32 for v in spacing):
        raise ValueError("Use two integer lamp cell sizes between 1 and 32")
    point(origin)
    region((0, 0), radius)
    if any(len(knot) != 4 for knot in path):
        raise ValueError("A knot has four coordinates on the art and lamp paths")
    w, h = plane.size
    pen = plane.load()
    best = {}
    strokes = {}
    margin = width / 2
    for (x0, y0, a, b), (x1, y1, c, d) in zip(path, path[1:]):
        u, v = x1 - x0, y1 - y0
        length2 = u * u + v * v
        if not length2:
            raise ValueError("Separate successive knots on the artwork")
        height = length2**0.5
        for y in range(max(0, ceil(min(y0, y1) - margin)), min(h, floor(max(y0, y1) + margin) + 1)):
            for x in range(max(0, ceil(min(x0, x1) - margin)), min(w, floor(max(x0, x1) + margin) + 1)):
                dx, dy = x - x0, y - y0
                t = max(0, min(1, (dx * u + dy * v) / length2))
                r2 = (dx - t * u) ** 2 + (dy - t * v) ** 2
                if r2 > margin * margin or r2 >= best.get((x, y), float("inf")):
                    continue
                across = (u * dy - v * dx) / height
                lamp = (
                    floor((a + t * (c - a) + across * cross[0] - origin[0]) / spacing[0] + 0.5),
                    floor((b + t * (d - b) + across * cross[1] - origin[1]) / spacing[1] + 0.5),
                )
                strokes[x, y] = region(lamp, radius)
                best[x, y] = r2
    for xy, data in strokes.items():
        pen[xy] = data


def atlas(clip, fields):
    """Match one independently painted light field to each cel of an exported clip.

    Pass a single entry from export(...)["clips"]. Pack all washes, then all
    glints, then all shadows so the same shader works for a static sprite or
    an arbitrary row-major sprite sheet.
    """
    w, h = clip["size"]
    columns = clip["columns"]
    rows = clip["rows"]
    width, height = columns * w, rows * h
    if not (0 < width <= 8192 and 0 < 3 * height <= 8192 and 3 * width * height <= 96 * 1024 * 1024):
        raise ValueError("This response atlas is too large. Change the column count or split the clip.")
    out = Image.new("RGBA", (width, 3 * height), OFF)
    source = iter(fields)
    for i, frame in enumerate(clip["frames"]):
        field = next(source, None)
        if not isinstance(field, Image.Image) or field.mode != "RGBA" or field.size != (w, 3 * h):
            raise ValueError(f"Expected a {w} × {3 * h} RGBA field for cel {i}")
        x, y = frame["rect"][:2]
        for j in range(3):
            out.paste(field.crop((0, h * j, w, h * (j + 1))), (x, y + height * j))
    if any(True for _ in source):
        raise ValueError("More response fields than paint cels")
    return out
