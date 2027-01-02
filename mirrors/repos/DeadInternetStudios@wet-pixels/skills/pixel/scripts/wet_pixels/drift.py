"""Growing painted snow with a moving rim, in one texture beside the art.

A pin is where the first snow can land, with a deposition time in 1..255.
A geodesic wavefront grows from the pins inside the artist's silhouette.
Every covered pixel has a path to a covered pin, at every integer level.
A second operation brings the painted rim colours to this moving frontier.
It leaves the occupancy alone. No blending or new colours are required.
"""

from __future__ import annotations

from heapq import heappop, heappush
from pathlib import Path
import shutil

from PIL import Image, ImageChops

from .brush import integer, point
from .files import publish
from .vault import write_json

SHADER = Path(__file__).parent / "addons/wet_pixels/drift.gdshader"
COSTS = dict(rise=8, fall=12, left=10, right=10)

RIM = 5


def _spread(art, pins, costs):
    w, h = art.size
    alpha = art.getchannel("A")
    if any(alpha.histogram()[1:-1]):
        raise ValueError("Snow needs hard alpha edges")
    if not alpha.getbbox():
        raise ValueError("Paint a visible drift")
    if not isinstance(pins, dict):
        raise ValueError("Map each pin coordinate to its first arrival time")
    cover = alpha.tobytes()
    at = [None] * (w * h)
    q = []
    for xy, delay in pins.items():
        x, y = point(xy)
        if not (0 <= x < w and 0 <= y < h and cover[y * w + x]):
            raise ValueError(f"Pin {(x, y)} is outside the painted snow")
        at[y * w + x] = integer(delay, 1, 255, label="delay")
        heappush(q, (delay, y * w + x))
    # Positive costs may depend on direction. Saturate after solving so
    # tapering icicles can share the last tick without a hole in the trace.
    while q:
        d, i = heappop(q)
        if at[i] != d:
            continue
        y, x = divmod(i, w)
        for dx, dy, cost in costs:
            if not (0 <= x + dx < w and 0 <= y + dy < h):
                continue
            j = i + dx + dy * w
            if cover[j] and (at[j] is None or d + cost < at[j]):
                at[j] = d + cost
                heappush(q, (at[j], j))
    result = bytearray(len(cover))
    for i, t in enumerate(at):
        if t is None:
            if cover[i]:
                raise ValueError(f"Unpinned snow near {(i % w, i // w)}")
        else:
            result[i] = min(255, t)
    return bytes(result)


def compile_map(art, pins, *, rise=8, fall=12, left=10, right=10):
    """Return RGBA8 arrival time, full-run distances above/below, and mask."""
    if not isinstance(art, Image.Image) or art.mode != "RGBA":
        raise ValueError("Paint snow in RGBA")
    if not 1 <= min(art.size) <= max(art.size) <= 1024:
        raise ValueError("Use a native snow overlay up to 1024 × 1024")
    for value in (rise, fall, left, right):
        integer(value, 1, 255, label="growth cost")
    costs = [(0, -1, rise), (0, 1, fall), (-1, 0, left), (1, 0, right)]
    for dx, lateral in ((-1, left), (1, right)):
        for dy, vertical in ((-1, rise), (1, fall)):
            large, small = sorted((lateral, vertical), reverse=True)
            costs.append((dx, dy, large + (2 * small + 2) // 5))
    time = _spread(art, pins, costs)
    return _pack(art, time)


def _pack(art, time):
    w = art.width
    ab = bytearray(len(time))
    be = bytearray(len(time))
    for i in range(w, len(time)):
        if time[i - w] and time[i]:
            if ab[i - w] == 255:
                raise ValueError("Split snow taller than 256 connected vertical pixels")
            ab[i] = ab[i - w] + 1
        j = len(time) - 1 - i
        if time[j + w] and time[j]:
            if be[j + w] == 255:
                raise ValueError("Split snow taller than 256 connected vertical pixels")
            be[j] = be[j + w] + 1
    return Image.merge(
        "RGBA",
        (
            Image.frombytes("L", art.size, time),
            Image.frombytes("L", art.size, bytes(ab)),
            Image.frombytes("L", art.size, bytes(be)),
            art.getchannel("A"),
        ),
    )


def _sample(up, down, top, bottom):
    # Keep one point of light when two bands first meet. A fixed number of
    # rows are reserved for the rim, so the body of deep drifts stays put.
    if (up == top and down == bottom) or (up >= RIM and down >= RIM):
        return 0
    if up + down < 2 * RIM:
        height = top + bottom
        if up + down == 0:
            return height // 3 - top
        if up + down == 1:
            return (height // 4 if up == 0 else 3 * height // 4) - top
        return (height * up + (up + down) // 2) // (up + down) - top
    return up - top if up < down else bottom - down


class Drift:
    """Paint one finished coat over transparent ground. Each pin starts a wave."""

    @classmethod
    def from_drawing(cls, drawing, *, pins=(), costs=None):
        if drawing.count != 1:
            raise ValueError("Paint the full deposit on one cel")
        marks = {}
        if drawing.has("pins"):
            if drawing.layer("pins").role != "guide":
                raise ValueError("The pins layer must have the guide role")
            layer = drawing.cel("pins").image
            if any(layer.getchannel("A").histogram()[1:255]):
                raise ValueError("Mark pins with opaque dots on a transparent guide")
            if box := layer.getbbox():
                for y in range(box[1], box[3]):
                    for x in range(box[0], box[2]):
                        t, _, _, alpha = layer.getpixel((x, y))
                        if alpha:
                            marks[x, y] = t
        for pin in pins:
            if not isinstance(pin, (list, tuple)) or len(pin) != 3:
                raise ValueError("Each pin needs an x, y and delay")
            xy = point(pin[:2])
            if xy in marks:
                raise ValueError(f"Pin already present at {xy}")
            marks[xy] = pin[2]
        if costs is None:
            costs = {}
        if not isinstance(costs, dict) or not costs.keys() <= COSTS.keys():
            raise ValueError("Choose only rise, fall, left and right costs")
        art = drawing.flatten()
        drift = cls(art, compile_map(art, marks, **costs))
        drift.pivot = drawing.pivot
        drift.costs = COSTS | costs
        drift.pin_count = len(marks)
        return drift

    def __init__(self, art, timing):
        if art.size != timing.size or art.mode != "RGBA" or timing.mode != "RGBA":
            raise ValueError("Use an RGBA timing map matching the art")
        if ImageChops.difference(art.getchannel("A"), timing.getchannel("A")).getbbox():
            raise ValueError("Recompile the drift after changing its silhouette")
        if not 1 <= min(art.size) <= max(art.size) <= 1024:
            raise ValueError("Use a native snow overlay up to 1024 × 1024")
        self.art, self.timing = art.copy(), timing.copy()
        self.pin_count = self.costs = None
        self.pivot = (0, 0)
        red = timing.getchannel("R")
        self.time = red.tobytes()
        if (
            red.point([0] + [255] * 255) != art.getchannel("A")
            or not red.getbbox()
            or _pack(art, self.time) != timing
        ):
            raise ValueError("Invalid drift timing map. Recompile from pins.")
        self.up = timing.getchannel("G").tobytes()
        self.down = timing.getchannel("B").tobytes()
        self.pixels = art.tobytes()
        self.active = [i for i, t in enumerate(self.time) if t]
        self.first = min(self.time[i] for i in self.active)
        self.last = max(self.time)

    def render(self, level):
        integer(level, 0, 255, label="level")
        w, h = self.art.size
        if level < self.first:
            return Image.new("RGBA", self.art.size)
        if level >= self.last:
            return self.art.copy()
        t = self.time
        out = bytearray(len(self.pixels))
        for i in self.active:
            if t[i] > level:
                continue
            top, bottom = self.up[i], self.down[i]
            u = v = 0
            while u < min(2 * RIM, top) and t[i - (u + 1) * w] <= level:
                u += 1
            while v < min(2 * RIM, bottom) and t[i + (v + 1) * w] <= level:
                v += 1
            j = i + w * _sample(u, v, top, bottom)
            out[i * 4 : i * 4 + 4] = self.pixels[j * 4 : j * 4 + 4]
        return Image.frombytes("RGBA", self.art.size, bytes(out))

    def write(self, folder, *, godot=True, level=255):
        """Export a one-cel overlay, optional native Sprite2D and a timing proof."""
        integer(level, 0, 255, label="level")
        w, h = self.art.size
        levels = [0, 32, 64, 96, 128, 160, 192, 224, 255]
        info = dict(
            schema=1,
            size=[w, h],
            pivot=list(self.pivot),
            pixels=len(self.active),
            first=self.first,
            last=self.last,
            at_limit=self.time.count(255),
            pin_count=self.pin_count,
            costs=self.costs,
            level=level,
            proof=levels,
        )
        with publish(folder) as out:
            self.art.save(out / "coat.png")
            self.timing.save(out / "timing.png")
            self.render(level).save(out / "preview.png")
            sheet = Image.new("RGBA", (w * 3, h * 3))
            for k, t in enumerate(levels):
                sheet.paste(self.render(t), (w * (k % 3), h * (k // 3)))
            sheet.save(out / "proof.png")
            write_json(out / "drift.json", info, expected=None)
            if godot:
                shutil.copyfile(SHADER, out / "drift.gdshader")
                (out / "drift.tscn").write_text(_scene(level), encoding="utf-8")
        return info


def _scene(level):
    return f"""[gd_scene load_steps=5 format=3]

[ext_resource type="Shader" path="drift.gdshader" id="1_drift"]
[ext_resource type="Texture2D" path="coat.png" id="2_paint"]
[ext_resource type="Texture2D" path="timing.png" id="3_plan"]

[sub_resource type="ShaderMaterial" id="Material_ice"]
resource_local_to_scene = true
shader = ExtResource("1_drift")
shader_parameter/timing = ExtResource("3_plan")
shader_parameter/level = {level}

[node name="Drift" type="Sprite2D"]
centered = false
texture_filter = 1
texture = ExtResource("2_paint")
material = SubResource("Material_ice")
"""
