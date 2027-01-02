"""One atlas per action. Open the scene in Godot 4.8, or use the sheets and JSON."""

from __future__ import annotations

import json
import math
import shutil
from io import BytesIO
from pathlib import Path

from PIL import Image

from .brush import integer, point
from .drawing import Drawing, Exposure, PIXEL_BUDGET
from .files import publish
from .vault import slug, write_json


def _grid(doc, columns):
    if columns is None:
        # Prefer compact, near-square sheets, with a small penalty for wasted cells.
        choices = range(1, min(8192 // doc.width, doc.count) + 1)

        def cost(n):
            rows = math.ceil(doc.count / n)
            return max(n * doc.width, rows * doc.height), rows * n - doc.count

        columns = min(choices, key=cost)
    cols = min(doc.count, integer(columns, 1, 8192, label="columns"))
    rows = math.ceil(doc.count / cols)
    w, h = cols * doc.width, rows * doc.height
    if max(w, h) > 8192 or w * h > PIXEL_BUDGET:
        raise ValueError(f"{doc.clip} needs a {w} × {h} atlas. Change columns or split the action.")
    return cols, rows


def _atlas(doc, root, columns):
    cols, rows = _grid(doc, columns)
    w, h = doc.size
    frames = doc.info()["frames"]
    start_ms = 0
    for i, frame in enumerate(frames):
        frame["rect"] = [(i % cols) * w, (i // cols) * h, w, h]
        frame["at_ms"] = start_ms
        start_ms += frame["ms"]
    sheets = {}
    for role, suffix in (("paint", ""), ("normal", ".normal"), ("specular", ".specular")):
        if not any(layer.role == role for layer in doc.layers):
            continue
        page = Image.new("RGBA", (cols * w, rows * h))
        for i, frame in enumerate(frames):
            page.paste(doc.flatten(i, role), tuple(frame["rect"][:2]))
        name = f"{doc.clip}{suffix}.png"
        page.save(root / name)
        sheets[role] = name
    return dict(
        clip=doc.clip,
        size=list(doc.size),
        pivot=list(doc.pivot),
        loop=doc.loop,
        duration_ms=start_ms,
        frames=frames,
        sheets=sheets,
        columns=cols,
        rows=rows,
        source=doc.fingerprint(),
    )


def _bounds(drawings):
    # All clips share the node origin, including when a sweep needs a larger canvas.
    pivot = [max(doc.pivot[i] for doc in drawings) for i in range(2)]
    size = [pivot[i] + max(doc.size[i] - doc.pivot[i] for doc in drawings) for i in range(2)]
    return pivot, size


def export(drawings, folder, *, columns=None, godot=True, palette=None):
    """Export independent actions with a common registration, always to a new directory."""
    if isinstance(drawings, Drawing):
        drawings = [drawings]
    else:
        drawings = list(drawings)
    if not drawings:
        raise ValueError("Provide at least one drawing")
    for doc in drawings:
        doc.validate()
    if len({doc.clip for doc in drawings}) != len(drawings):
        raise ValueError("Each clip needs its own name")
    pivot, size = _bounds(drawings)
    with publish(folder) as root:
        clips = {doc.clip: _atlas(doc, root, columns) for doc in drawings}
        pack = dict(schema=1, pivot=pivot, size=size, initial=drawings[0].clip, clips=clips)
        if palette is not None:
            palette.strip(sorted_keys=True).save(root / "palette.keys.png")
            pack["palette"] = {"file": "palette.keys.png", "keys": 1 + palette.last}
            if godot:
                shader = Path(__file__).parent / "addons/wet_pixels/palette.gdshader"
                shutil.copyfile(shader, root / "palette.gdshader")
        write_json(root / "actor.json", pack, expected=None)
        if godot:
            _write_native(root, pack)
    return pack


def _write_native(root: Path, pack):
    for name, blob in _native_files(pack).items():
        (root / name).write_bytes(blob)


def press_files(index: dict, png: bytes) -> dict[str, bytes]:
    """Make a portable Godot actor from a Wet Pixels press register and PNG.

    All clips share the original atlas. Registration, events and any notes
    travel on the AnimatedSprite2D. Only the visible paint is in the PNG.
    Save the three returned files together in their own directory.
    """
    try:
        return _press_files(index, png)
    except (AttributeError, KeyError, TypeError, OSError, Image.DecompressionBombError) as err:
        raise ValueError("Invalid Wet Pixels press register or atlas") from err


def _press_files(index, png):
    if index["format"] != "wet_pixels.press.v1" or not index["clips"]:
        raise ValueError("Expected a populated Wet Pixels press register")
    w, h = point(index["size"])
    pivot = point(index["pivot"])
    cols = integer(index["columns"], 1, 8192)
    rows = integer(index["rows"], 1, 8192)
    extent = (w * cols, h * rows)
    if min(extent) < 1 or max(extent) > 8192 or math.prod(extent) > 16 * 1024 * 1024:
        raise ValueError("Invalid press atlas extent")
    with Image.open(BytesIO(png), formats=["PNG"]) as sheet:
        if sheet.size != extent or getattr(sheet, "n_frames", 1) != 1:
            raise ValueError("Static atlas dimensions must agree with the register")
        sheet.load()
    clips = {}
    offset = 0
    for data in index["clips"]:
        tag = slug(data["clip"])
        count = integer(data["count"], 1, 4096)
        if tag in clips or type(data["loop"]) is not bool:
            raise ValueError("Expected unique animation names and boolean loops")
        if integer(data["first"], 0, 65534) != offset or len(data["frames"]) != count:
            raise ValueError("Clips must cover successive atlas cells")
        clock = 0
        for frame in data["frames"]:
            rect = frame["rect"]
            expected = (offset % cols * w, offset // cols * h, w, h)
            if tuple(integer(v, 0, 8192) for v in rect) != expected or offset >= cols * rows:
                raise ValueError("Frame is off the press grid")
            if integer(frame["at_ms"], 0, 2**32) != clock:
                raise ValueError("Frame time differs from the cumulative holds")
            Exposure(**{k: frame[k] for k in ("ms", "sockets", "contacts", "events", "boxes")}).validate()
            clock += integer(frame["ms"], 1, 65535)
            offset += 1
        if integer(data["duration_ms"], 1, 2**32) != clock:
            raise ValueError("Wrong press clip duration")
        clips[tag] = dict(
            data, size=(w, h), pivot=pivot, sheets={"paint": "actor.png"}, columns=cols, rows=rows
        )
    if math.ceil(offset / cols) != rows or offset > 65535:
        raise ValueError("Press sheet and exposure counts differ")
    pack = dict(schema=1, pivot=pivot, size=(w, h), initial=next(iter(clips)), clips=clips)
    if "notes" in index:
        pack["notes"] = index["notes"]
    return {"actor.png": png, **_native_files(pack)}


def _native_files(pack):
    external, resources, actions = [], [], []
    textures = {}
    for ci, data in enumerate(pack["clips"].values()):
        maps = {}
        for role, name in data["sheets"].items():
            if name not in textures:
                ref = f"{len(external) + 1}_{role}"
                external.append(f'[ext_resource type="Texture2D" path="{name}" id="{ref}"]')
                textures[name] = f'ExtResource("{ref}")'
            maps[role] = textures[name]
        atlas = maps["paint"]
        if len(maps) > 1:
            props = [
                f'[sub_resource type="CanvasTexture" id="CanvasTexture_{ci}"]',
                f"diffuse_texture = {atlas}",
            ]
            for role in ("normal", "specular"):
                if role in maps:
                    props.append(f"{role}_texture = {maps[role]}")
            resources.append("\n".join(props))
            atlas = f'SubResource("CanvasTexture_{ci}")'

        pad = [p - a for p, a in zip(pack["pivot"], data["pivot"])]
        pad += [n - m for n, m in zip(pack["size"], data["size"])]
        dx, dy, dw, dh = pad
        frames = []
        unit = math.gcd(*(row["ms"] for row in data["frames"]))
        for i, row in enumerate(data["frames"]):
            x, y, w, h = row["rect"]
            ref = f"AtlasTexture_{ci}_{i}"
            props = [
                f'[sub_resource type="AtlasTexture" id="{ref}"]',
                f"atlas = {atlas}",
                f"region = Rect2({x}, {y}, {w}, {h})",
                "filter_clip = true",
            ]
            if dw or dh:
                props.append(f"margin = Rect2({dx}, {dy}, {dw}, {dh})")
            resources.append("\n".join(props))
            frames.append('{"duration": %d.0, "texture": SubResource("%s")}' % (row["ms"] // unit, ref))
        actions.append(
            '{\n"frames": ['
            + ",\n".join(frames)
            + '],\n"loop": '
            + json.dumps(data["loop"])
            + ',\n"name": &"'
            + data["clip"]
            + '",\n"speed": '
            + str(1000.0 / unit)
            + "\n}"
        )
    header = f'[gd_resource type="SpriteFrames" load_steps={1 + len(external) + len(resources)} format=3]'
    content = [
        header,
        "\n".join(external),
        *resources,
        "[resource]\nanimations = [" + ", ".join(actions) + "]",
    ]
    frames_data = ("\n\n".join(content) + "\n").encode("utf-8")
    px, py = pack["pivot"]
    # Include the registration table so it still works in an exported PCK without raw JSON.
    table = json.dumps(pack, separators=(",", ":"), ensure_ascii=True, allow_nan=False)
    material, binding = "", ""
    if "palette" in pack:
        material = """[ext_resource type="Shader" path="palette.gdshader" id="2_shader"]
[ext_resource type="Texture2D" path="palette.keys.png" id="3_keys"]

[sub_resource type="ShaderMaterial" id="ShaderMaterial_keys"]
resource_local_to_scene = true
shader = ExtResource("2_shader")
shader_parameter/keys = ExtResource("3_keys")
"""
        binding = 'material = SubResource("ShaderMaterial_keys")\n'
    scene = f'''[gd_scene load_steps={5 if material else 2} format=3]

[ext_resource type="SpriteFrames" path="actor.tres" id="1_frames"]
{material}
[node name="Actor" type="AnimatedSprite2D"]
{binding}texture_filter = 1
sprite_frames = ExtResource("1_frames")
animation = &"{pack["initial"]}"
autoplay = "{pack["initial"]}"
centered = false
offset = Vector2({-px}, {-py})
metadata/wet_pixels = {table}
'''
    return {"actor.tres": frames_data, "actor.tscn": scene.encode("utf-8")}
