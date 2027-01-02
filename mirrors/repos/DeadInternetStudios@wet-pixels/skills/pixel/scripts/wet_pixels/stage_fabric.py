"""Compile a visible fabric mask without changing the source drawing or adding a texture."""

from __future__ import annotations

from PIL import Image, ImageChops

from .brush import integer, rgba


def _selection(config, key):
    if key not in config:
        return None
    names = config[key]
    if not isinstance(names, list) or not names or not all(isinstance(s, str) and s for s in names):
        raise ValueError(f"fabric.{key} needs a nonempty list of names")
    if len(set(names)) != len(names):
        raise ValueError(f"Duplicate fabric.{key} entry")
    return set(names)


class Fabric:
    def __init__(self, value, doc):
        config = {} if value is True else value
        if not isinstance(config, dict):
            raise ValueError("fabric needs true, false or a settings object")
        extra = config.keys() - {"colors", "layers", "mask", "soak_ms", "dry_ms", "strength"}
        if extra:
            raise ValueError(f"Unknown fabric setting: {', '.join(sorted(extra))}")
        self.layers = _selection(config, "layers")
        self.paint = [layer for layer in doc.layers if layer.role == "paint"]
        if self.layers:
            missing = self.layers - {layer.name for layer in self.paint}
            if missing:
                raise ValueError(f"Unknown fabric paint layer: {', '.join(sorted(missing))}")
        colors = _selection(config, "colors")
        self.colors = None
        if colors:
            if any(not c.startswith("#") or len(c) != 7 for c in colors):
                raise ValueError("fabric.colors uses #RRGGBB from the original paint")
            self.colors = {rgba(c)[:3] for c in colors}
            if len(self.colors) != len(colors):
                raise ValueError("Duplicate color in fabric.colors")
        self.mask = config.get("mask")
        if "mask" in config:
            path = self.mask
            if isinstance(path, dict):
                if ("member" in path and not isinstance(path["member"], str)) or set(path) - {
                    "source",
                    "member",
                }:
                    raise ValueError("Use source and member for fabric.mask")
                path = path.get("source")
            if not isinstance(path, str) or not path:
                raise ValueError("fabric.mask needs a local image")
        strength = config.get("strength", 1.0)
        if type(strength) not in (int, float) or not 0 <= strength <= 1:
            raise ValueError("fabric.strength must be between 0 and 1")
        self.settings = {
            "strength": float(strength),
            "soak_ms": integer(config.get("soak_ms", 1600), 1, 600000, label="fabric.soak_ms"),
            "dry_ms": integer(config.get("dry_ms", 3800), 1, 600000, label="fabric.dry_ms"),
        }

    def select(self, index, cel, maps):
        # Resolve the frontmost painted layer before any palette swap. An
        # opaque hand covering a scarf must never inherit the scarf's response.
        mask = cel.getchannel("A").point(_BINARY)
        if self.layers:
            front = Image.new("L", cel.size)
            for layer in self.paint:
                alpha = layer.images[index].getchannel("A").point(_BINARY)
                front.paste(255 if layer.name in self.layers else 0, (0, 0, *cel.size), alpha)
            mask = ImageChops.darker(mask, front)
        if maps is not None:
            image = maps[index]
            selected = ImageChops.darker(image.convert("L"), image.getchannel("A")).point(_BINARY)
            mask = ImageChops.darker(mask, selected)
        if self.colors and (box := mask.getbbox()):
            pixels, marks = cel.load(), mask.load()
            for y in range(box[1], box[3]):
                for x in range(box[0], box[2]):
                    if marks[x, y] and pixels[x, y][:3] not in self.colors:
                        marks[x, y] = 0
        return mask


_BINARY = [0] * 128 + [255] * 128


def pack(normal, mask):
    """The stage reconstructs normal Z from RG. Reserve B for two 4-bit dye weights."""
    codes = Image.new("L", mask.size)
    if box := mask.getbbox():
        n, m, out = normal.load(), mask.load(), codes.load()
        # A crest receives drops ahead of a sheltered fold. Height and the
        # artist's tangent normal keep continuous fabric from drying in unison.
        for y in range(box[1], box[3]):
            height = (box[3] - y - 0.5) / (box[3] - box[1])
            for x in range(box[0], box[2]):
                if not m[x, y]:
                    continue
                crest = y == 0 or not m[x, y - 1]
                nx, ny, _ = n[x, y]
                rise = (ny - 128) / 127
                exposure = min(1.0, max(0.0, 0.62 * height + 0.3 * crest + 0.36 * rise))
                edge = 0.15 * abs(nx - 128) / 127 + 0.32 * crest + 0.82 * max(0.0, rise)
                out[x, y] = 16 * (1 + round(14 * exposure)) + round(15 * min(1.0, 0.07 + edge))
    r, g, _ = normal.split()
    return Image.merge("RGB", (r, g, codes))


def patch_loss(box, area, paint, glow, codes):
    """Linear energy absorbed by the fast and slow portions of this light patch."""
    loss = [0.0] * 12
    a, e, code = paint.load(), glow.load(), codes.load()
    for y in range(box[1], box[3]):
        for x in range(box[0], box[2]):
            if not code[x, y]:
                continue
            fast = ((code[x, y] >> 4) - 1) / 14
            for start, pixel in ((0, a[x, y]), (6, e[x, y])):
                for channel in range(3):
                    value = pixel[channel] ** 2
                    loss[start + channel] += value * fast
                    loss[start + 3 + channel] += value * (1.0 - fast)
    return [round(v / (area * 255**2), 7) for v in loss]
