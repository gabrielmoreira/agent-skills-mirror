"""A single local plan for a pixel-locked orthographic stage and its portable textures."""

from __future__ import annotations

import json
from pathlib import Path

from . import files, stage_interaction, stage_motion, stage_parts
from .brush import integer, point
from .install import install
from .stage_paint import Atlas, PAINT_KEYS, number, opaque
from .stage_transfer import sample
from .vault import read_json, slug, write_json

CHANNELS = {
    "hour": (0, 24, 20.0),
    "rain": (0, 1, 0),
    "snow": (0, 1, 0),
    "wind": (-1, 1, 0.12),
    "wet": (0, 1, 0.83),
    "cover": (0, 1, 0),
    "mist": (0, 1, 0.10),
}
MAX_SURFACES = 32
MAX_ACTORS = 512
MAX_LAMPS = 8
PROBE_VIEWS = ("sky", "sun", "lamp", "secondary", "step", "blocker", "key", "energy")


def compiled_files(folder: Path) -> tuple[str, ...]:
    """Files shipped with a stage. Leave link and missing-file checks to the copying boundary."""
    required = ("stage.tscn", "paint.png", "slope.png", "response.png")
    optional = ("ident.png", "tone.png", "ramps.png", "vfx.png")
    return required + tuple(n for n in optional if (folder / n).is_symlink() or (folder / n).exists())


def _check(obj, allowed, label):
    if not isinstance(obj, dict):
        raise ValueError(f"{label} needs an object")
    if extra := obj.keys() - allowed:
        raise ValueError(f"Unknown {label} setting: {', '.join(sorted(extra))}")


def _bool(obj, k, default):
    value = obj.get(k, default)
    if type(value) is not bool:
        raise ValueError(f"{k} must be true or false")
    return value


def _list(obj, k, default=()):
    items = obj.get(k, default)
    if not isinstance(items, (tuple, list)) or not all(isinstance(item, dict) for item in items):
        raise ValueError(f"{k} needs a list of objects")
    return items


def _climate(spec):
    cycle = integer(spec.get("cycle_ms", 0), 0, 86400000, label="cycle_ms")

    def channels(obj, defaults):
        return {
            k: number(obj.get(k, defaults.get(k, default)), lo, hi, k)
            for k, (lo, hi, default) in CHANNELS.items()
        }

    climate = channels(spec, {})
    keys = []
    for item in _list(spec, "keys"):
        _check(item, {"ms", *CHANNELS}, "climate key")
        t = integer(item.get("ms"), 0, cycle - 1, label="key time in cycle_ms")
        if (not keys and t != 0) or (keys and keys[-1]["ms"] >= t):
            raise ValueError("Climate keys must start at zero and increase within cycle_ms")
        keys.append({"ms": t, **channels(item, climate)})
    if bool(keys) != bool(cycle) or len(keys) == 1:
        raise ValueError("Give cycle_ms and at least two climate keys together")
    return {**climate, "keys": keys, "cycle_ms": cycle}


def _lights(spec, w, h, foot, faces=()):
    defaults = []
    for sign, color in ((-1, "#358fff"), (1, "#ff833c")):
        defaults.append(
            {
                "color": color,
                "at": [w // 2 + sign * w // 4, foot + sign * 5],
                "height": round(h * 0.33),
                "range": round(w * 0.59),
                "power": 2.55,
            }
        )
    result = []
    for i, light in enumerate(_list(spec, "lights", defaults)):
        _check(
            light,
            {
                "name",
                "at",
                "height",
                "power",
                "color",
                "range",
                "orbit",
                "period_ms",
                "phase",
                "glow",
                "attach",
                "draggable",
            },
            "light",
        )
        orbit = light.get("orbit", [0, 0, 0])
        if not isinstance(orbit, (list, tuple)) or len(orbit) != 3:
            raise ValueError("orbit needs [horizontal, depth, height] in pixels")
        item = {
            "name": slug(light.get("name", f"light-{i + 1}")),
            "color": list(opaque(light.get("color", "#ffeac0"))),
            "range": number(light.get("range", w * 0.52), 1, 16384, "light range"),
            "power": number(light.get("power", 2.4), 0, 48, "lamp power"),
            "glow": number(light.get("glow", 1), 0, 5, "lamp glow"),
        }
        if not _bool(light, "draggable", "attach" not in light):
            item["draggable"] = False
        if "attach" in light:
            item["attach"] = stage_motion.lamp_mount(light, faces)
        else:
            item.update(
                at=list(point(light.get("at", [w // 2, foot]))),
                height=number(light.get("height", h * 0.4), 0, 8192, "lamp height"),
                orbit=[number(a, -8192, 8192, "orbit amplitude") for a in orbit],
                period_ms=integer(light.get("period_ms", 8000), 1, 86400000, label="period_ms"),
                phase=number(light.get("phase", 0), 0, 1, "phase"),
            )
        result.append(item)
    if len(result) > MAX_LAMPS or len({o["name"] for o in result}) != len(result):
        raise ValueError(f"Use up to {MAX_LAMPS} uniquely named lights")
    return result


def _paint_entry(value, name):
    if isinstance(value, str):
        value = {"source": value}
    _check(value, PAINT_KEYS, name)
    return {**value, "name": name}


def _actions(base, source, atlas):
    from . import stage_clips
    from .stage_paint import alignment

    clips = source["clips"]
    if not isinstance(clips, dict) or not clips:
        raise ValueError("Give each actor clip a name and a source")
    initial = slug(source.get("initial", next(iter(clips))))
    if initial not in clips:
        raise ValueError(f"No initial clip named {initial}")
    start = len(atlas.items)
    inherited = {k: v for k, v in source.items() if k in PAINT_KEYS or k == "fabric"}
    default_loop = _bool(source, "loop", False) if "loop" in source else None
    entries = []
    frames = []
    ranges = {}
    for label, config in clips.items():
        slug(label)
        _check(config, PAINT_KEYS | {"loop"}, "clip")
        entries.append({**inherited, **config, "name": source["name"] + "/" + label})
    actions, score = stage_clips.add(base, source, entries, atlas)
    for (label, config), data in zip(clips.items(), actions, strict=True):
        holds = data["frames"]
        repeats = _bool(config, "loop", data["loop"] if default_loop is None else default_loop)
        ranges[label] = {
            "first": len(frames),
            "count": len(holds),
            "ms": sum(f["ms"] for f in holds),
            "loop": repeats,
        }
        frames.extend(holds)
    cell, pivot = alignment(actions) if score else atlas.align(start, actions)
    return {
        "initial": initial,
        "clips": ranges,
        "frames": frames,
        "cell": cell,
        "pivot": pivot,
        "loop": ranges[initial]["loop"],
        **({"score": score} if score else {}),
        **({"fabric": actions[0]["fabric"]} if "fabric" in actions[0] else {}),
    }


def _surfaces(spec, base, atlas, w, h, rim, foot):
    faces = []
    ranked = _bool(spec, "ranks", False)
    if len(_list(spec, "actors")) > MAX_ACTORS:
        raise ValueError(f"Use up to {MAX_ACTORS} actors in one stage")

    def face(source, kind, left, depth, lift, span, *, scale=1, flip=False, casts=True, offset=0):
        name = source["name"]
        start = len(atlas.items)
        phases = None
        if "drip" in source:
            source.setdefault("compose", "require")
        if source.get("compose", "auto") not in ("auto", "require", "never"):
            raise ValueError("Choose auto, require or never for compose")
        still = (
            ranked
            and kind == "actor"
            and source.get("rank", True)
            and not source.keys() & {"attach", "drape", "drift", "footsteps", "wind", "clips"}
            and source.get("fabric", False) is False
            and source.get("compose") != "never"
        )
        if "clips" in source:
            if "motion" in source:
                raise ValueError("Use motion with one cel, separate from hand-drawn clips")
            data = _actions(base, source, atlas)
        else:
            if "initial" in source:
                raise ValueError("Use initial with a dictionary of actor clips")
            if "motion" in source:
                data, phases = stage_motion.add_motion(base, source, atlas)
            elif kind == "actor" and ("compose" in source or "fixes" in source):
                from . import stage_clips

                actions, score = stage_clips.add(base, source, [source], atlas)
                data = actions[0]
                if score:
                    data["score"] = score
            elif still:
                from . import stage_ranks

                data = stage_ranks.still(base, source, atlas)
            else:
                data = atlas.add(
                    base, source, tile=kind != "actor", default="cloth" if kind == "actor" else "stone"
                )
        if kind == "actor":
            if "drape" in source:
                data["drape"] = stage_motion.drape(source, data)
                # Keep a transparent guard column even at the full deflection.
                data["cell"], data["pivot"] = atlas.align(start, [data], margin=data["drape"]["reach"] + 1)
            span = [c * scale for c in data["cell"]]
            px, py = data["pivot"]
            left -= scale * (data["cell"][0] - px if flip else px)
            lift += scale * py - span[1]
        elif not all(1 <= n <= 8192 for n in span):
            raise ValueError(f"Invalid surface dimensions for {name}")
        faces.append(
            {
                "name": name,
                "kind": kind,
                "left": left,
                "depth": depth,
                "lift": lift,
                "span": span,
                "scale": scale,
                "flip": flip,
                "casts": casts,
                "offset_ms": offset,
                **data,
            }
        )
        return phases

    backdrop = spec.get("backdrop", {"color": "#293244", "material": "matte"})
    distant = isinstance(backdrop, dict) and _bool(backdrop, "distant", False)
    if isinstance(backdrop, dict) and "distant" in backdrop:
        backdrop = {k: v for k, v in backdrop.items() if k != "distant"}
    wall = _paint_entry(backdrop, "backdrop")
    ground = _paint_entry(spec.get("ground", {"color": "#606574"}), "ground")
    # 'depth' is the screen y of the floor contact. An upright rises to depth - lift.
    face(wall, "wall", 0, rim, 0, [w, rim], casts=False)
    if distant:
        faces[0]["distant"] = True
    if "day_backdrop" in spec:
        day = _paint_entry(spec["day_backdrop"], "day-backdrop")
        layer = atlas.add(base, day, tile=True, default="stone")
        if layer["cell"] != faces[0]["cell"]:
            raise ValueError("Day and night backdrops need the same registered dimensions")
        faces[0]["day"] = layer["frames"][0]
    face(ground, "floor", 0, h, 0, [w, h - rim], casts=False)
    for i, obj in enumerate(_list(spec, "platforms")):
        _check(obj, {"name", "at", "size", "top", "front", "lift"}, "platform")
        x, z = point(obj["at"])
        name = slug(obj.get("name", f"ledge-{i + 1}"))
        if not isinstance(obj.get("size"), list) or len(obj["size"]) != 3:
            raise ValueError("Platform size requires [width, rise, depth]")
        width, rise, extent = [integer(v, 1, 4096, label="platform size") for v in obj["size"]]
        base_y = integer(obj.get("lift", 0), 0, 4096, label="platform lift")
        top = _paint_entry(obj.get("top", {"color": "#76797f"}), slug(name + "-top"))
        front = _paint_entry(obj.get("front", {"color": "#494957"}), slug(name + "-front"))
        face(front, "front", x - width // 2, z, base_y, [width, rise])
        face(top, "top", x - width // 2, z, base_y + rise, [width, extent])
    for i, obj in enumerate(_list(spec, "actors")):
        _check(
            obj,
            PAINT_KEYS
            | {
                "name",
                "at",
                "lift",
                "flip",
                "scale",
                "casts",
                "offset_ms",
                "loop",
                "clips",
                "initial",
                "fabric",
                "drape",
                "wind",
                "motion",
                "compose",
                "rank",
                "fixes",
                "attach",
                "snow_catch",
                "footsteps",
                "drift",
                "drip",
            },
            "actor",
        )
        name = slug(obj.get("name", f"actor-{i + 1}"))
        eligible = _bool(obj, "rank", True)
        x, z = point(obj.get("at", [w // 2, foot]))
        if z <= rim:
            raise ValueError(f"Place {name} in front of the backdrop at y > {rim}")
        phases = face(
            {**obj, "name": name},
            "actor",
            x,
            z,
            integer(obj.get("lift", 0)),
            None,
            scale=integer(obj.get("scale", 1), 1, 8, label="integer scale"),
            flip=_bool(obj, "flip", False),
            casts=_bool(obj, "casts", True),
            offset=integer(obj.get("offset_ms", 0), 0, 86400000, label="offset_ms"),
        )
        if "clips" not in obj:
            faces[-1]["loop"] = _bool(obj, "loop", faces[-1]["loop"])
        if "wind" in obj or (phases and not obj.keys() & {"drape", "drift"}):
            faces[-1]["wind"] = stage_motion.wind_bank(obj.get("wind", {}), faces[-1], motion_phases=phases)
            faces[-1]["loop"] = True
        if "attach" in obj:
            faces[-1]["attach"] = stage_motion.attach(obj, faces)
        if ranked and not eligible:
            faces[-1]["rank"] = False
    if any("drip" in a for a in spec.get("actors", ())):
        from . import stage_field

        stage_field.timers(spec, faces, atlas)
    if (not ranked and len(faces) > MAX_SURFACES) or len({f["name"] for f in faces}) != len(faces):
        raise ValueError(
            f"Use up to {MAX_SURFACES} unique surfaces, including wall, floor and both platform faces"
        )
    return faces


def _environment(spec):
    """Linear illumination multipliers are independent of clock time and local lamps."""
    obj = spec["environment"]
    _check(
        obj,
        {"sun_energy", "sky_energy", "sky_occlusion", "occlusion_radius", "bounces", "shelter"},
        "environment",
    )
    sky = obj.get("sky_energy", [1, 1, 1])
    if not isinstance(sky, (tuple, list)) or len(sky) != 3:
        raise ValueError("sky_energy needs three linear RGB multipliers")
    if obj.get("shelter", "wind") not in ("wind", "fixed"):
        raise ValueError("Choose wind or fixed for environment.shelter")
    return {
        "sun_energy": number(obj.get("sun_energy", 1), 0, 4, "sun_energy"),
        "sky_energy": [number(v, 0, 4, "sky_energy") for v in sky],
        "sky_occlusion": number(obj.get("sky_occlusion", 0), 0, 1, "sky_occlusion"),
        "occlusion_radius": number(obj.get("occlusion_radius", 48), 1, 8192, "occlusion_radius"),
        "bounces": integer(obj.get("bounces", 1), 1, 2, label="bounces"),
        **({"shelter": obj["shelter"]} if "shelter" in obj else {}),
    }


def prepare(spec, base, atlas):
    _check(
        spec,
        {
            "size",
            "horizon",
            "actors",
            "ranks",
            "state",
            "tone",
            "gusts",
            "drops_move_water",
            "rank_snap",
            "spare_surfaces",
            "compose_budget_ms",
            "ground",
            "backdrop",
            "day_backdrop",
            "platforms",
            "lights",
            "bounce",
            "environment",
            "vfx",
            "interaction",
            "shadows",
            "reflections",
            "view",
            "cycle_ms",
            "keys",
            "interactive",
            *CHANNELS,
        },
        "stage",
    )
    _bool(spec, "state", False)  # Selects the standalone viewer without changing recipe bytes.
    w, h = point(spec.get("size", [240, 144]))
    if not (16 <= w <= 4096 and 16 <= h <= 2160):
        raise ValueError("Choose a native viewport between 16 × 16 and 4096 × 2160")
    rim = integer(spec.get("horizon", round(h * 0.61)), 1, h - 1, label="horizon")
    foot = rim + max(1, round((h - rim) * 0.38))
    view = spec.get("view", "lit")
    if view not in (
        "lit",
        "paint",
        "normals",
        "shadow",
        "bounce",
        "reflection",
        "weather",
        "depth",
        *PROBE_VIEWS,
    ):
        raise ValueError("Unknown stage view")
    settings = {}
    if "tone" in spec:
        from . import tone

        settings = tone.configure(spec["tone"], base, atlas)
    scene = {
        "schema": 1,
        **settings,
        "size": [w, h],
        "horizon": rim,
        "view": view,
        "interactive": _bool(spec, "interactive", True),
        "shadows": _bool(spec, "shadows", True),
        "reflections": _bool(spec, "reflections", True),
        "bounce": number(spec.get("bounce", 1), 0, 4, "bounce"),
        **({"environment": _environment(spec)} if "environment" in spec else {}),
        **_climate(spec),
        "surfaces": _surfaces(spec, base, atlas, w, h, rim, foot),
    }
    actors = spec.get("actors", ())
    names = [obj.get("name", f"actor-{i + 1}") for i, obj in enumerate(actors)]
    required = {
        name for name, obj in zip(names, actors) if obj.get("compose") == "require" or "drip" in obj
    }
    ranked = spec.get("ranks", False)
    pages, baked = (None, []) if ranked else stage_parts.page_budget(scene["surfaces"], required)
    if baked:
        retry = [{**obj, "compose": "never"} if name in baked else obj for name, obj in zip(names, actors)]
        atlas.clear()
        scene["surfaces"] = _surfaces({**spec, "actors": retry}, base, atlas, w, h, rim, foot)
        atlas.reasons.update(dict.fromkeys(baked, "pose page budget exceeded"))
        pages = stage_parts.pages(scene["surfaces"])
    if pages:
        scene["pages"] = pages
    scene["lights"] = _lights(spec, w, h, foot, scene["surfaces"])
    if "vfx" in spec:
        from . import stage_vfx

        stage_vfx.configure(spec["vfx"], scene, base=base)
    stage_interaction.configure(spec, scene, atlas)
    if ranked:
        from . import stage_ranks

        stage_ranks.configure(spec, scene, atlas, MAX_SURFACES)
    elif spec.keys() & {"rank_snap", "spare_surfaces", "compose_budget_ms"}:
        raise ValueError("Enable ranks to use rank_snap, spare_surfaces or compose_budget_ms")
    stage_motion.bake_weather(scene, atlas)
    move_water = _bool(spec, "drops_move_water", False)
    if move_water and not scene.get("interaction", {}).get("water"):
        raise ValueError("drops_move_water needs an interaction patch with water enabled")
    if "gusts" in spec or any(
        "drip" in f or f.get("wind", {}).keys() & {"bend", "stagger"} for f in scene["surfaces"]
    ):
        from . import stage_field

        stage_field.configure(spec, scene, atlas)
    return scene


def _viewer(dest, scene, *, legacy=False, live=False):
    w, h = scene["size"]
    zoom = max(1, min(6, 1152 // w, 720 // h))
    # This standalone viewer has no physics. Keep process steps faithful to the recording clock.
    # An add-on installed into an existing game never changes the game's clock.
    (dest / "project.godot").write_text(
        f"""config_version=5
[application]
config/name="Wet Pixels"
config/features=PackedStringArray("4.8", "GL Compatibility")
run/main_scene="res://{"addons/wet_pixels/live.tscn" if live else "stage.tscn"}"

[display]
window/size/viewport_width={w}
window/size/viewport_height={h}
window/size/window_width_override={w * zoom}
window/size/window_height_override={h * zoom}
window/stretch/mode="viewport"
window/stretch/aspect="keep"
window/stretch/scale_mode="integer"

[physics]
common/physics_jitter_fix=0.0

[rendering]
renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
textures/canvas_textures/default_texture_filter=0
textures/default_filters/use_nearest_mipmap_filter=false
anti_aliasing/quality/msaa_3d=0
anti_aliasing/quality/screen_space_aa=0
environment/defaults/default_clear_color=Color(0.02,0.02,0.03,1)
""",
        encoding="utf-8",
    )
    install(dest, legacy=legacy)


def _project(dest, scene, *, legacy=False):
    _viewer(dest, scene, legacy=legacy)
    # Only validated numeric values and identifiers are embedded. Never inject pack filenames.
    maps = ["paint", "slope", "response"]
    if "pages" in scene:
        maps.append("ident")
    if "tone" in scene:
        maps.extend(("tone", "ramps"))
    if "vfx_bank" in scene:
        maps.append("vfx")
    lines = [
        f"[gd_scene load_steps={len(maps) + 2} format=3]",
        "",
        '[ext_resource type="Script" path="res://addons/wet_pixels/stage.gd" id="1"]',
    ]
    for i, stem in enumerate(maps, 2):
        lines.append(f'[ext_resource type="Texture2D" path="{stem}.png" id="{i}"]')
    lines += [
        "",
        '[node name="Stage" type="Node3D"]',
        'script = ExtResource("1")',
        *(f'{stem} = ExtResource("{i}")' for i, stem in enumerate(maps, 2)),
    ]
    for k in (
        "hour",
        "rain",
        "snow",
        "wet",
        "cover",
        "wind",
        "mist",
        "bounce",
        "reflections",
        "shadows",
        "interactive",
        "view",
    ):
        lines.append(f"{k} = " + json.dumps(scene[k]))
    recipe = {k: scene[k] for k in ("size", "horizon", "keys", "cycle_ms", "lights", "surfaces")}
    for key in (
        "environment",
        "interaction",
        "pages",
        "faces",
        "spares",
        "tone",
        "field",
        "vfx",
        "vfx_bank",
    ):
        if key in scene:
            recipe[key] = scene[key]
    lines.append("recipe = " + json.dumps(recipe, ensure_ascii=True, separators=(",", ":")))
    (dest / "stage.tscn").write_text("\n".join(lines) + "\n", encoding="utf-8")


def _storage(face, atlas):
    if "score" in face:
        data = face["score"]
        width, height = face["cell"]
        shared = {}
        if "parts_of" in data:
            uses = sum(map(len, data["parts_of"]))
            shared = {"part_uses": uses, "reused": uses - len(data["parts"])}
        return {
            "mode": "composed",
            **shared,
            "parts": len(data["parts"]),
            "arrangements": len(face["frames"]),
            "poses": len(data["pose"]),
            "texels": sum(p["ident"][2] * p["ident"][3] for p in data["parts"]),
            "baked_texels": width * height * len(data["pose"]),
        }
    reason = atlas.reasons.get(face["name"])
    if "fabric" in face and not reason:
        reason = "fabric dye depends on the finished silhouette"
    return {"mode": "baked", **({"reason": reason} if reason else {})}


def build(plan, output, *, root=None, godot=True, allow_stale=False, layout=None):
    """Compile a local JSON file or a plain dictionary. Never launch Godot here."""
    if isinstance(plan, dict):
        spec = plan
        base = Path(root or ".")
    else:
        path = Path(plan)
        spec, base = read_json(path), path.parent
    atlas = Atlas(allow_stale=allow_stale)
    scene = prepare(spec, base, atlas)
    cost = stage_interaction.estimate(scene, atlas.warnings)
    sample(atlas, scene)
    with files.publish(output) as dest:
        scene["atlas"] = list(atlas.write(dest, layout=layout))
        if "vfx" in scene:
            from . import stage_vfx

            stage_vfx.bake(scene, dest)
        write_json(dest / "stage.json", scene)
        write_json(dest / "sources.json", {"sources": atlas.receipts})
        if godot:
            # Preserve the entire standalone folder for old plans, including the installed viewer.
            legacy = (
                not spec.get("state")
                and "faces" not in scene
                and "tone" not in scene
                and "field" not in scene
                and "vfx" not in scene
                and scene["view"] not in PROBE_VIEWS
                and not any(
                    actor.keys() & {"motion", "compose", "fixes"} for actor in spec.get("actors", ())
                )
            )
            _project(dest, scene, legacy=legacy)
    return {
        "folder": str(output),
        "size": scene["size"],
        "atlas": scene["atlas"],
        **(
            {
                "vfx": {
                    "cues": len(scene["vfx"]),
                    "clips": len(scene["vfx_bank"]["clips"]),
                    "atlas": scene["vfx_bank"]["size"],
                }
            }
            if "vfx" in scene
            else {}
        ),
        **({"interaction": cost} if cost else {}),
        **({"warnings": atlas.warnings} if atlas.warnings else {}),
        **({"ranks": atlas.rank_report} if "faces" in scene else {}),
        **({"skipped": atlas.skipped} if allow_stale else {}),
        "actors": [
            {
                "name": s["name"],
                "frames": len(stage_motion.logical_frames(s)),
                **_storage(s, atlas),
                **({"fixes": atlas.corrections[s["name"]]} if s["name"] in atlas.corrections else {}),
                "duration_ms": s["wind"]["period_ms"] if "wind" in s else sum(f["ms"] for f in s["frames"]),
                **({"wind": s["wind"]} if "wind" in s else {}),
                **({"clips": s["clips"], "initial": s["initial"]} if "clips" in s else {}),
            }
            for s in scene["surfaces"]
            if s["kind"] == "actor"
        ],
        "project": "project.godot" if godot else None,
    }


def create(source, output, *, godot=True, allow_stale=False, **options):
    source = Path(source)
    given = {k: v for k, v in options.items() if v is not None}
    if source.is_file() and source.suffix.lower() == ".json":
        view = given.pop("view", None)
        if given:
            raise ValueError("Set the scene options in the JSON plan")
        if view is not None:
            data = read_json(source)
            if not isinstance(data, dict):
                raise ValueError("A stage plan must be a JSON object")
            return build(
                {**data, "view": view}, output, root=source.parent, godot=godot, allow_stale=allow_stale
            )
        return build(source, output, godot=godot, allow_stale=allow_stale)
    settings = {k: given.pop(k) for k in ("size", "hour", "view") if k in given}
    if "timing" in given and "member" not in given:
        given["timing"] = str(given["timing"])
    actor = {"name": "actor", "source": str(source), **given}
    return build({**settings, "actors": [actor]}, output, godot=godot)
