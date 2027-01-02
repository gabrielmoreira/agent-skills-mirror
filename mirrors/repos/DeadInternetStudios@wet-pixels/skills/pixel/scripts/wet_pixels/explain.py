"""Resolve a screen pixel using the stage's own pose, address and material data."""

from __future__ import annotations

import json
from math import sqrt
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from . import stage, stage_motion, stage_parts, stage_preview
from .brush import hex_color, integer
from .cel_pages import Pages
from .stage_paint import MATERIALS, _slope, cutout, number
from .vault import read_json


def _cell(scene, face, placement, x, y, ms):
    left, depth, lift, flip = placement
    width, height = face["span"]
    u, v = x - left, y - (depth - lift - height)
    if not (0 <= u < width and 0 <= v < height):
        return None
    cw, ch = face["cell"]
    u, v = u // face["scale"] % cw, v // face["scale"] % ch
    if "drape" in face:
        u -= stage_motion.drape_rows(scene, face, ms)[v]
        if not 0 <= u < cw:
            return None
    return (cw - 1 - u if flip else u), v


def _normal(code, flip, flat):
    x = (code[0] - 128) / 127 * (-1 if flip else 1)
    y = (code[1] - 128) / 127
    z = sqrt(max(0.03, 1 - x * x - y * y))
    length = sqrt(x * x + y * y + z * z)
    return [round(n / length, 6) for n in ((x, z, -y) if flat else (x, y, z))]


def _rank_edge(scene, rank, point, ms, atlas, ident, hit):
    """Reconstruct the same 3 by 3 silhouette the shader sees on a joined page."""
    mask = Image.new("L", (3, 3))
    if hit is not None and "neighbors" in hit:
        mask.putdata([255 if int(hit["neighbors"]) & (1 << i) else 0 for i in range(9)])
    else:
        positions = dict(zip(rank["members"], rank["origins"], strict=True))
        for i, (face, _, place, pose) in enumerate(stage_preview.poses(scene, ms, with_index=True)):
            if i not in positions:
                continue
            x, y = positions[i]
            x += (place[0] - face["left"]) // face["scale"]
            left, top = x - point[0] + 1, y - point[1] + 1
            w, h = face["cell"]
            if left >= 3 or top >= 3 or left + w <= 0 or top + h <= 0:
                continue
            k = face["score"]["pose"][pose]
            alpha = stage_preview.addresses(scene, face, k, atlas, ident, ms).getchannel("A")
            if place[-1]:
                alpha = alpha.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            mask.paste(255, (left, top, left + w, top + h), alpha)
    return _slope(mask, mask, 0, False).getpixel((1, 1))


def _pick(scene, project, x, y, ms, *, hit=None):
    """Use the same order as the unlit preview, including its half-row depth for horizontal faces."""
    hits = []
    for i, (face, frame, placement, pose) in enumerate(stage_preview.poses(scene, ms, with_index=True)):
        flat = face["kind"] in ("floor", "top")
        if hit is not None:
            if hit["face"] == i and hit["actor"] == face["name"]:
                pose = int(hit["pose"])
                frame = stage_motion.logical_frames(face)[pose]
                hits.append((0, i, face, frame, pose, tuple(hit["cell"]), flat, hit["flipped"]))
                break
            continue
        cell = _cell(scene, face, placement, x, y, ms)
        if cell is None:
            continue
        depth = y + 0.5 + placement[2] if flat else placement[1]
        hits.append((depth, i, face, frame, pose, cell, flat, placement[-1]))
    with (
        Image.open(project / "paint.png") as atlas,
        Image.open(project / "slope.png") as slope,
        Image.open(project / "response.png") as response,
    ):
        for _, i, face, frame, pose, cell, flat, flip in sorted(hits, reverse=True):
            info = {
                "screen": [x, y],
                "ms": ms,
                "face": i,
                "actor": face["name"],
                "kind": face["kind"],
                "cell": list(cell),
                "pose": pose,
                "flipped": flip,
                "fixes": [],
                "covers": [],
            }
            normal_flip = flip
            if "score" in face:
                data = face["score"]
                k = data["pose"][pose]
                with Image.open(project / "ident.png") as ident:
                    page = stage_preview.addresses(scene, face, k, atlas, ident, ms)
                    rank = next((r for r in scene.get("faces", ()) if i in r.get("members", ())), None)
                    if rank and (hit is None or "neighbors" in hit):
                        top = rank["depth"] - rank["lift"] - rank["span"][1]
                        point = (x - rank["left"]) // rank["scale"], (y - top) // rank["scale"]
                        code = _rank_edge(scene, rank, point, ms, atlas, ident, hit)
                        normal_flip = False
                    else:
                        code = _slope(page, cutout(page), 0, False).getpixel(cell)
                r, g, b, a = page.getpixel(cell)
                if not a:
                    continue
                address = r | ((b & 15) << 8), g | ((b >> 4) << 8)
                info.update(arrangement=k, uses=data["pose"].count(k))
                stamp = face.get("drip", {}).get("stamp")
                if stamp and address[0] == stamp["uv"][0] and 0 <= address[1] - stamp["uv"][1] < 2:
                    info.update(part="@drop", source=[0, address[1] - stamp["uv"][1]])
                else:
                    _stack(info, data, atlas, k, cell)
            else:
                address = tuple(n + offset for n, offset in zip(cell, frame["uv"]))
                if atlas.getpixel(address)[3] < 128:
                    continue
                code = slope.getpixel(address)
                info.update(source=list(cell))
            color = atlas.getpixel(address)
            tone_at = address
            if "day" in face:
                day = stage_preview.texture(face, face["day"], atlas)
                night = stage_preview.texture(face, frame, atlas)
                blend = stage_preview._daylight(scene, ms)
                color = Image.blend(night, day, blend).getpixel(cell)
                if blend == 1:
                    tone_at = tuple(n + v for n, v in zip(cell, face["day"]["uv"]))
                elif blend > 0:
                    tone_at = None
            if "tone" in scene and tone_at is not None:
                with Image.open(project / "tone.png") as table:
                    row, position, limits, _ = table.getpixel(tone_at)
                if row:
                    info["tone"] = {
                        "row": row - 1,
                        "position": position,
                        "lift": limits & 15,
                        "drop": limits >> 4,
                    }
            channels = response.getpixel(address)[:3]
            material = next(
                (name for name, value in MATERIALS.items() if value == channels), list(channels)
            )
            info.update(
                address=list(address),
                paint=hex_color(color),
                ink=hex_color(color),
                normal=_normal(code, normal_flip, flat),
                material=material,
                response=list(channels),
            )
            if "wind" in face:
                bank = face["wind"]
                row, phase = divmod(pose, bank["phases"])
                center = bank["groups"] // 2 if bank.get("signed") else 0
                info.update(row=row, phase=phase, level=row - center, levels=bank["groups"] - center - 1)
            if "sockets" in frame:
                info["sockets"] = frame["sockets"]
            return info
    return {"screen": [x, y], "ms": ms, "actor": None}


def _stack(info, data, atlas, k, cell):
    x, y = cell
    active = stage_parts.active_parts(data, k)
    offsets = {p["name"]: xy for p, xy in zip(active, stage_parts.offsets(data, k), strict=True)}
    layers = []
    for part, (left, top), erase in stage_parts.blits(data, k):
        u, v = x - left, y - top
        if not (0 <= u < part["ident"][2] and 0 <= v < part["ident"][3]):
            continue
        color = atlas.getpixel((part["uv"][0] + u, part["uv"][1] + v))
        if not color[3]:
            continue
        if erase:
            layers.clear()
            continue
        dx, dy = offsets[part["name"]]
        hit = {"part": part["name"], "source": [x - dx, y - dy], "offset": [dx, dy]}
        if "parts_of" in data:
            index = data["parts_of"][k][active.index(part)]
            uses = sum(index in row for row in data["parts_of"])
            hit.update(source=[x, y], uses=uses, crop=part["crop"], local=[u, v])
        if "fix" in part:
            hit["stamp"] = part["fix"]
        layers.append(hit)
    info.update(layers.pop())
    info["covers"] = list(reversed(layers))


def _origin(info, plan, base, face):
    """Resolve the editable PNG, accounting for deduplicated cels in a saved drawing."""
    if info.get("part") == "@drop":
        return
    name = face["name"]
    actor = next(
        (a for i, a in enumerate(plan.get("actors", ())) if a.get("name", f"actor-{i + 1}") == name), {}
    )
    if "clips" in actor:
        clip = next(
            name
            for name, span in face["clips"].items()
            if span["first"] <= info["pose"] < span["first"] + span["count"]
        )
        config = actor["clips"][clip]
        actor = {**actor, **(config if isinstance(config, dict) else {"source": config})}
    if "source" not in actor:
        return
    path = Path(actor["source"])
    info["file"] = path.as_posix()
    if (base / path).is_dir():
        record = read_json(base / path / "drawing.json")
        layers = record["layers"]
        sheets = Pages.read(record) if record.get("schema") == 2 else None
        if face.get("score", {}).get("flattened"):
            info.pop("part", None)
        pose = 0 if "motion" in actor else info["pose"]
        if "clips" in face:
            pose -= face["clips"][clip]["first"]
        if "drape" in face:
            info["source"][0] -= face["drape"]["reach"] + 1
        if "clips" in face:
            for j in (0, 1):
                info["source"][j] -= face["pivot"][j] - record["pivot"][j]
        if "motion" in actor and "score" not in face:
            from . import wind

            tracks = wind.read_motion(base / actor["motion"])["tracks"]
            force = info["level"] / info["levels"]
        for layer in reversed(layers):
            if layer["role"] != "paint" or ("part" in info and layer["name"] != info["part"]):
                continue
            point = info["source"]
            if "motion" in actor and "score" not in face and layer["name"] in tracks:
                dx, dy = tracks[layer["name"]][info["phase"]]
                point = [point[0] - round(dx * force), point[1] - round(dy * abs(force))]
            slot = layer["cels"][pose]
            filename = f"{slot:04d}.png"
            local = point
            cw, ch = record["size"]
            if sheets is not None:
                filename, u, v = sheets.address(slot)
                point = [u + local[0], v + local[1]]
            file = path / "layers" / layer["name"] / filename
            with Image.open(base / file) as image:
                color = (
                    image.convert("RGBA").getpixel(tuple(point))
                    if (0 <= local[0] < cw and 0 <= local[1] < ch)
                    else None
                )
            if (not color or not color[3]) and "part" not in info:
                continue
            if sheets is not None:
                info["in_cel"] = local
            info.update(
                file=file.as_posix(),
                part=layer["name"],
                source=point,
                ink=hex_color(color) if color and color[3] else None,
            )
            break
    if "fixes" in actor and "score" in face:
        _corrections(info, face["score"], base / actor["fixes"], path.name)


def _corrections(info, data, path, source):
    from . import ledger

    k = info["arrangement"]
    active = stage_parts.active_parts(data, k)
    offsets = {p["name"]: xy for p, xy in zip(active, stage_parts.offsets(data, k), strict=True)}
    selected = {data["stamps"][j]["fix"] for j in data.get("stamps_of", {}).get(str(k), [])}
    record = ledger.load(path)
    if record["source"] != source:
        return
    for entry in ledger.active(record):
        if entry.get("crop") and not any(
            p["name"] == entry["part"] and p.get("crop") == entry["crop"] for p in active
        ):
            continue
        if entry["part"] not in offsets:
            continue
        if entry["scope"] != "ink" and entry["id"] not in selected:
            continue
        sx, sy = entry["at"]
        if entry["scope"] in ("ink", "overlap"):
            dx, dy = offsets[entry["part"]]
            sx, sy = sx + dx, sy + dy
        dx, dy = sx - info["cell"][0], sy - info["cell"][1]
        if not (dx or dy):
            info["fixes"].append(entry["id"])
        elif max(abs(dx), abs(dy)) <= 6:
            info.setdefault("nearby", []).append({"id": entry["id"], "delta": [dx, dy]})


_SCENE = """[gd_scene load_steps=3 format=3]

[ext_resource type="Script" path="res://probe.gd" id="1"]
[ext_resource type="PackedScene" path="res://stage.tscn" id="2"]

[node name="Probe" type="Node3D"]
script = ExtResource("1")
[node name="Stage" parent="." instance=ExtResource("2")]
interactive = false
"""

_PROBE = """extends Node3D
const VIEWS = @VIEWS@

func wet_pixels_seek(index: int) -> void:
    $Stage.defer_updates = true
    $Stage.view = VIEWS[index][0]
    $Stage.probe_lamp = VIEWS[index][1]
    if @HOUR@ >= 0.: $Stage.set_hour(@HOUR@)
    $Stage.wet_pixels_seek(@MS@)
"""


def _energy(rgb):
    # The transfer and diagnostic views use sqrt(x/(1+x)). A white sample is saturated.
    return [round(c * c / (255 * 255 - c * c), 5) if c < 255 else None for c in rgb]


def _lighting(info, project, scene, hour, executable):
    from . import godot
    from .install import install

    # Legacy plans include a frozen viewer. Diagnostics always run against this package's shader.
    install(project)
    shots = project.parent / "shots"
    views = [(name, 0) for name in ("lit", "sky", "sun", "secondary", "step")]
    if "tone" in info:
        views.extend([("key", 0), ("energy", 0)])
    for j in range(len(scene["lights"])):
        views.extend([("lamp", j), ("blocker", j)])
    code = _PROBE.replace("@VIEWS@", json.dumps(views)).replace("@MS@", str(info["ms"]))
    code = code.replace("@HOUR@", str(float(hour) if hour is not None else -1.0))
    (project / "probe.tscn").write_text(_SCENE, encoding="utf-8")
    (project / "probe.gd").write_text(code, encoding="utf-8")
    capture = godot.capture(
        project,
        shots,
        scene="probe.tscn",
        times=list(range(len(views))),
        executable=executable,
        import_first=True,
    )
    colors = {}
    for key, shot in zip(views, capture["shots"], strict=True):
        with Image.open(shots / shot["file"]) as image:
            colors[key] = image.getpixel(tuple(info["screen"]))[:3]
    lamps = {}
    faces = scene["surfaces"]
    planes = (
        [faces[r["source"]] if "source" in r else r for r in scene["faces"]] if "faces" in scene else faces
    )
    for i, lamp in enumerate(scene["lights"]):
        obstacle = colors["blocker", i][0]
        if obstacle and not 2 <= obstacle < len(planes):
            raise ValueError(f"Unknown face index {obstacle} in blocker probe")
        lamps[lamp["name"]] = {
            "energy": _energy(colors["lamp", i]),
            "blocker": planes[obstacle]["name"] if obstacle else None,
        }
    info["light"] = {key: _energy(colors[key, 0]) for key in ("sky", "sun", "secondary")}
    info["light"]["lamps"] = lamps
    if "tone" in info:
        red, _, blue = colors["step", 0]
        info["step"] = round((red - blue) / 17)
        info["light"].update({key: _energy(colors[key, 0]) for key in ("key", "energy")})
    info["final"] = "#" + bytes(colors["lit", 0]).hex()
    info["engine"] = capture["engine"]


def trace(plan, x, y, *, ms=0, hour=None, light=True, executable=None, weather=None, test="normal"):
    """Trace one native-resolution screen pixel, without modifying the plan or its inputs."""
    path = Path(plan)
    spec = read_json(path)
    if weather is not None or test != "normal":
        from .values import condition

        spec = condition(spec, weather, test)
    integer(ms, 0, 2147483647, label="time (ms)")
    if hour is not None:
        number(hour, 0, 24, "hour")
    with TemporaryDirectory(prefix="wet-pixels-why-") as directory:
        project = Path(directory) / "stage"
        stage.build(spec, project, root=path.parent, godot=light)
        scene = read_json(project / "stage.json")
        integer(x, 0, scene["size"][0] - 1, label="screen x")
        integer(y, 0, scene["size"][1] - 1, label="screen y")
        if hour is not None:
            scene["hour"] = hour
            for key in scene["keys"]:
                key["hour"] = hour
        info = _pick(scene, project, x, y, ms)
        if info["actor"] is not None:
            _origin(info, spec, path.parent, scene["surfaces"][info["face"]])
        if light:
            _lighting(info, project, scene, hour, executable)
        return info


def describe(info):
    if info["actor"] is None:
        return "Empty screen pixel"
    name = info["actor"]
    if "part" in info:
        name += " / " + info["part"]
    lines = [f"{name} {tuple(info['source'])}   {info.get('file', '')}   ink {info['ink'] or 'empty'}"]
    pose = f"pose {info['pose']}"
    if "phase" in info:
        pose += f"   wind {info['level']:+d} of {info['levels']}   phase {info['phase']}"
    if "offset" in info:
        pose += f"   offset {tuple(info['offset'])}   arrangement used by {info['uses']} pose(s)"
    lines.append(pose)
    lines.append("fixes   " + (", ".join(info["fixes"]) or "none here"))
    for item in info.get("nearby", []):
        lines.append(f"{item['id']} nearby at delta {tuple(item['delta'])}")
    if info["covers"]:
        lines.append("covers   " + ", ".join(f"{p['part']} {tuple(p['source'])}" for p in info["covers"]))
    lines.append(f"normal {tuple(info['normal'])}   material {info['material']}   paint {info['paint']}")
    if ramp := info.get("tone"):
        row = f"ramp row {ramp['row']}   position {ramp['position']}"
        if "step" in info:
            row += f"   step {info['step']:+d} to {ramp['position'] + info['step']}"
        lines.append(row)
    if "light" in info:
        terms = info["light"]
        lines.append(f"sky {terms['sky']}   sun {terms['sun']}   bounce {terms['secondary']}")
        for name, lamp in terms["lamps"].items():
            shadow = "blocked by " + lamp["blocker"] if lamp["blocker"] else "clear"
            lines.append(f"{name} {lamp['energy']}   {shadow}")
        lines.append(f"final {info['final']}")
    return "\n  ".join(lines)
