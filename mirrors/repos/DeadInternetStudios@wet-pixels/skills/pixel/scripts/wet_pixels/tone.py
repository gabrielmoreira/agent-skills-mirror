"""Indexed ramp lighting. Keep squared display ink and light energy in the same space."""

from __future__ import annotations

from math import floor, log2

from PIL import Image

from .brush import integer
from .stage_paint import number, opaque
from .vault import read_json


def luma(value):
    r, g, b = value
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def pigment(ink):
    return tuple((v / 255) ** 2 for v in opaque(ink))


def spacing(inks):
    # The mean of adjacent log intervals telescopes to the endpoints. Black has no log.
    first, last = (max(1e-6, luma(pigment(ink))) for ink in (inks[0], inks[-1]))
    return (len(inks) - 1) / log2(last / first)


def limits(size, position, lift, drop):
    return min(lift, size - 1 - position, 1 if position == 0 else 15), min(drop, position)


def shade(inks, position, energy, key, *, lift=2, drop=2, tint=0.35, gain_steps=3):
    """Reference calculation before specular light, emission, weather and the display curve."""
    yk, ye = max(luma(key), 1e-4), max(luma(energy), 1e-4)
    stops = log2(ye / yk)
    g = spacing(inks)
    up, down = limits(len(inks), position, lift, drop)
    step = max(-down, min(up, floor(g * stops + 0.5)))
    t = 1 - 2 ** -max(0, stops)
    light = tuple((1 - t) * k / yk + t * (1 + tint * (e / ye - 1)) for k, e in zip(key, energy))
    p = pigment(inks[position])
    base = max(luma([v * k for v, k in zip(p, key)]), 1e-6)
    direct = tuple(v * e for v, e in zip(p, energy))
    raw_gain = log2(max(luma(direct), 1e-6) / base)
    gain = floor(raw_gain * gain_steps + 0.5) / gain_steps if gain_steps else raw_gain
    target = [c * e for c, e in zip(pigment(inks[position + step]), light)]
    factor = base * 2**gain / max(1e-6, luma(target))
    out = direct if tuple(energy) == tuple(key) else tuple(c * factor for c in target)
    return {
        "stops": stops,
        "g": g,
        "step": step,
        "raw_gain": raw_gain,
        "gain": gain,
        "t": t,
        "light": light,
        "out": out,
    }


def _check(obj, allowed, label):
    if not isinstance(obj, dict) or obj.keys() - allowed:
        raise ValueError(f"Expected {label} with fields {', '.join(sorted(allowed))}")


def _brightness(ink):
    # Compare exact integer numerators so a rounding error cannot split a true tie.
    r, g, b = opaque(ink)
    return 2126 * r * r + 7152 * g * g + 722 * b * b


def _inks(ramp):
    inks = ramp.get("inks")
    if not isinstance(inks, list) or not 2 <= len(inks) <= 15:
        raise ValueError(f"Give ramp {ramp['name']} 2 to 15 inks in rising order")
    for ink in inks:
        if not isinstance(ink, str) or len(ink) != 7:
            raise ValueError(f"Expected #RRGGBB in ramp {ramp['name']}")
        opaque(ink)
    for left, right in zip(inks, inks[1:]):
        if _brightness(left) >= _brightness(right):
            raise ValueError(f"Ramp {ramp['name']} must rise in luminance from {left} to {right}")
    return inks


class Table:
    """Keep the per-layer choice alongside its atlas rectangle, including padded action cels."""

    def __init__(self, data):
        _check(data, {"schema", "ramps", "layers"}, "a ramp file")
        if type(data.get("schema")) is not int or data["schema"] != 1:
            raise ValueError("Expected ramp schema 1")
        ramps = data.get("ramps")
        if not isinstance(ramps, list) or not 1 <= len(ramps) <= 255:
            raise ValueError("Give 1 to 255 ramps")
        self.table = Image.new("RGBA", (16, len(ramps)), (0, 0, 0, 255))
        rows = {}
        for i, ramp in enumerate(ramps):
            _check(ramp, {"name", "inks", "lift", "drop"}, "a ramp")
            name = ramp.get("name")
            if not isinstance(name, str) or not name.strip() or name in rows:
                raise ValueError("Give each ramp a unique name")
            lift = integer(ramp.get("lift", 2), 0, 15, label="lift")
            drop = integer(ramp.get("drop", 2), 0, 15, label="drop")
            inks = _inks(ramp)
            g = round(spacing(inks) * 256)
            if not 1 <= g <= 65535:
                raise ValueError(f"Choose a wider luminance range for ramp {name}")
            self.table.putpixel((15, i), (g >> 8, g & 255, len(inks), 255))
            rows[name] = {}
            for j, ink in enumerate(inks):
                rgb = opaque(ink)
                self.table.putpixel((j, i), (*rgb, 255))
                up, down = limits(len(inks), j, lift, drop)
                rows[name][rgb] = (i + 1, j, up | (down << 4), 255)

        def order(names):
            result = {}
            for name in names:
                if not isinstance(name, str) or name not in rows:
                    raise ValueError(f"Unknown ramp {name!r} in layer assignment")
                for color, code in rows[name].items():
                    result.setdefault(color, code)
            return result

        self.default = order(rows)
        self.layers = {}
        layers = data.get("layers", {})
        if not isinstance(layers, dict):
            raise ValueError("Map each layer to a list of ramp names")
        for layer, names in layers.items():
            if not layer or not isinstance(names, list):
                raise ValueError("Give each named layer an ordered list of ramps")
            self.layers[layer] = order(names)
        self.clear()

    def clear(self):
        self.tiles = []
        self.unused = set(self.default)

    def add(self, cel, *, name=None, layers=None, index=0, origin=(0, 0)):
        """Use the final, swapped ink and the paint layer that owns it."""
        tile = Image.new("RGBA", cel.size, (0, 0, 0, 255))
        current = self.layers.get(name, self.default)
        choices = []
        if layers and self.layers:
            if len(layers) == 1:
                current = self.layers.get(layers[0].name, self.default)
            else:
                choices = [
                    (layer.images[index].load(), self.layers.get(layer.name, self.default))
                    for layer in reversed(layers)
                ]
        pixels, codes = cel.load(), tile.load()
        for y in range(cel.height):
            for x in range(cel.width):
                color = pixels[x, y]
                if color[3] < 128:
                    continue
                rgb = color[:3]
                if rgb not in self.default:
                    continue
                self.unused.discard(rgb)
                lookup = current
                for source, mapping in choices:
                    if source[x + origin[0], y + origin[1]][3]:
                        lookup = mapping
                        break
                if rgb in lookup:
                    codes[x, y] = lookup[rgb]
        self.tiles.append(tile)

    def align(self, index, cell, delta):
        tile = Image.new("RGBA", tuple(cell), (0, 0, 0, 255))
        tile.paste(self.tiles[index], delta)
        self.tiles[index] = tile

    def write(self, root, size, items, warnings):
        sheet = Image.new("RGBA", size, (0, 0, 0, 255))
        for tile, (record, *_) in zip(self.tiles, items, strict=True):
            sheet.paste(tile, tuple(record["uv"]))
        sheet.save(root / "tone.png")
        self.table.save(root / "ramps.png")
        if self.unused:
            colors = ", ".join("#" + bytes(c).hex() for c in sorted(self.unused))
            warnings.append(f"Unused ramp inks in this stage: {colors}")


def configure(options, base, atlas):
    _check(options, {"ramps", "tint", "gain_steps"}, "tone settings")
    path = options.get("ramps")
    if not isinstance(path, str) or not path:
        raise ValueError("Give tone.ramps a local JSON file")
    tint = number(options.get("tint", 0.35), 0, 1, "tone.tint")
    steps = integer(options.get("gain_steps", 3), 0, 255, label="tone.gain_steps")
    try:
        table = Table(read_json(base / path))
    except FileNotFoundError:
        atlas.warnings.append(f"Missing ramp file {path}. Using ordinary lighting.")
        return {}
    atlas.tone = table
    return {"tone": {"tint": tint, "gain_steps": steps, "count": table.table.height}}
