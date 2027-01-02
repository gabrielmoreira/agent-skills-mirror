"""Two registered paintings, a Wick texture and a drop-in Godot Sprite2D."""

from __future__ import annotations

from pathlib import Path
import shutil

from PIL import Image, ImageChops

from .brush import rgba, integer, point
from .drawing import Drawing, read_png
from .files import publish
from .vault import write_json
from .wick import Wick


def light_field(size, slope, source=None, *, power=255, ambient=0, aim=None, spread=15):
    """Integer lamp shared with wick.gdshader. With aim, project a right-facing beam.

    Aim and spread are rise and half-width per 256 pixels of run. Each distance
    changes by at most its divisor in one 8-neighbour step. Max, absolute value
    and clamping preserve this bound, so the byte slope holds after division.
    """
    w, h = point(size)
    if not 1 <= min(w, h) <= max(w, h) <= 1024:
        raise ValueError("Use a native drawing up to 1024 × 1024")
    slope = integer(slope, 0, 255, label="slope")
    power = integer(power, 0, 255, label="power")
    ambient = integer(ambient, 0, 255, label="ambient")
    if source is None:
        if aim is not None:
            raise ValueError("Supply the beam's origin")
        return Image.new("L", (w, h), max(power, ambient))
    ox, oy = point(source)
    if max(abs(ox), abs(oy)) > 2048:
        raise ValueError("Place the source within ±2048 pixels")
    if aim is None:
        field = bytes(
            max(ambient, power - ((max(x, y) * 2 + min(x, y)) * slope) // 3)
            for v in range(h)
            for y in (abs(v - oy),)
            for u in range(w)
            for x in (abs(u - ox),)
        )
    else:
        aim = integer(aim, -512, 512, label="aim")
        spread = integer(spread, 0, 128, label="spread")
        denom = 256 + abs(aim) + spread
        field = bytes(
            max(ambient, power - (max(0, -x * denom, abs(y - aim * x) - spread * x) * slope) // denom)
            for y in range(-256 * oy, 256 * (h - oy), 256)
            for x in range(-ox, w - ox)
        )
    return Image.frombytes("L", (w, h), field)


def _grey(image, size):
    if image.size != size or image.mode != "RGBA" or image.getchannel("A").getextrema() != (255, 255):
        raise ValueError("Use an opaque greyscale guide matching the drawing")
    r, g, b, _ = image.split()
    if r != g or r != b:
        raise ValueError("Use a greyscale guide")
    return r


def read_guide(path):
    im = read_png(Path(path))
    return _grey(im, im.size)


class WickPair:
    """Switch between two painted colour choices per native pixel.

    All changes are allowed to grow together. Select an unchanged anchor colour
    to start light from outlines. Without anchors each contiguous patch needs
    a seed, explicit or automatic. Pixels of zero alpha have no visible colour.
    """

    def __init__(self, dark, lit, *, anchor=None, **options):
        for im in (dark, lit):
            if (
                not isinstance(im, Image.Image)
                or im.mode != "RGBA"
                or im.size != dark.size
                or not 1 <= min(im.size) <= max(im.size) <= 1024
            ):
                raise ValueError("Use two registered RGBA paintings up to 1024 × 1024")
        a = dark.getchannel("A")
        if a != lit.getchannel("A") or any(a.histogram()[1:255]):
            raise ValueError("Both paintings need the same silhouette, with alpha 0 or 255")
        self.size = dark.size
        self.dark = dark.copy()
        self.lit = lit.copy()
        marked = Image.new("L", dark.size)
        if anchor is not None:
            key = rgba(anchor)
            if key[3] != 255:
                raise ValueError("The fixed anchor colour must be opaque")
            fixed = Image.new("RGBA", dark.size, key)
            marked = _different(dark, fixed).point([255] + [0] * 255)
        changes = ImageChops.darker(_different(dark, lit), a)
        stable = ImageChops.subtract(marked, changes)
        self.plan = Wick(stable, ImageChops.lighter(stable, changes), **options)

    @classmethod
    def from_drawing(cls, drawing: Drawing, **options):
        if drawing.count != 2:
            raise ValueError("Wick uses two cels. Put the dark painting first and the lit painting second.")
        if drawing.has("wick") and drawing.layer("wick").role == "guide" and "guide" not in options:
            options["guide"] = _grey(drawing.cel("wick", 0).image, drawing.size)
        if drawing.has("wick_seeds") and drawing.layer("wick_seeds").role == "mask":
            marks = drawing.cel("wick_seeds").image.getchannel("A")
            if any(marks.histogram()[1:255]):
                raise ValueError("Mark each starting pixel with an opaque dot on a clear wick_seeds layer")
            seeds = list(options.get("seeds", ()))
            seeds.extend((i % marks.width, i // marks.width) for i, a in enumerate(marks.tobytes()) if a)
            options["seeds"] = seeds
        return cls(drawing.flatten(0), drawing.flatten(1), **options)

    def paint(self, light, *, guard=False):
        return Image.composite(self.lit, self.dark, self.plan.mask(light, guard=guard))

    def lamp(self, source=None, **controls):
        return self.paint(light_field(self.size, self.plan.slope, source, **controls))

    def write(self, folder, *, godot=True):
        """Portable static textures. The Godot scene needs no autoload or plug-in."""
        w, h = self.size
        info = {
            "schema": 1,
            "size": [w, h],
            "changes": self.plan.changes,
            "depth": self.plan.depth,
            "poses": self.plan.poses,
            "slope": self.plan.slope,
            "max_slope": self.plan.max_slope,
            "error": self.plan.error,
            "automatic": list(self.plan.automatic),
            "paint": ["dark.png", "lit.png"],
            "texture": "steps.png",
        }
        with publish(folder) as out:
            self.dark.save(out / "dark.png")
            self.lit.save(out / "lit.png")
            self.plan.texture().save(out / "steps.png")
            sheet = Image.new("RGBA", (w * 5, h))
            for n, power in enumerate((0, 64, 128, 192, 255)):
                sheet.paste(self.paint(power), (w * n, 0))
            sheet.save(out / "proof.png")
            write_json(out / "wick.json", info, expected=None)
            if godot:
                shader = Path(__file__).parent / "addons/wet_pixels/wick.gdshader"
                shutil.copyfile(shader, out / "wick.gdshader")
                (out / "wick.tscn").write_text(_scene(w, h, self.plan.slope), encoding="utf-8")
        return info


def _different(first, second):
    r, g, b, a = ImageChops.difference(first, second).split()
    change = ImageChops.lighter(ImageChops.lighter(r, g), ImageChops.lighter(b, a))
    return change.point([0] + [255] * 255)


def _scene(w, h, slope):
    return f"""[gd_scene load_steps=6 format=3]

[ext_resource type="Shader" path="wick.gdshader" id="1_wick"]
[ext_resource type="Texture2D" path="dark.png" id="2_paint"]
[ext_resource type="Texture2D" path="lit.png" id="3_lit"]
[ext_resource type="Texture2D" path="steps.png" id="4_plan"]

[sub_resource type="ShaderMaterial" id="ShaderMaterial_wick"]
resource_local_to_scene = true
shader = ExtResource("1_wick")
shader_parameter/lit = ExtResource("3_lit")
shader_parameter/steps = ExtResource("4_plan")
shader_parameter/source = Vector2i({w // 2}, {h // 2})
shader_parameter/slope = {slope}

[node name="Wick" type="Sprite2D"]
material = SubResource("ShaderMaterial_wick")
texture = ExtResource("2_paint")
texture_filter = 1
centered = false
"""
