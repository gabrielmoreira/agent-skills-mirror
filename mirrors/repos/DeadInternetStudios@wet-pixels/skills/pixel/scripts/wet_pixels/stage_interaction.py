"""Compile a bounded patch of ground and the actors that can disturb it."""

from base64 import b64encode

from .brush import integer
from .stage_paint import cutout, number
from .vault import slug

MAX_CELLS = 32768


def estimate(scene, warnings):
    """Report the full-grid cost model separately from the portable recipe."""
    if "interaction" not in scene:
        return None
    _, _, width, height = scene["interaction"]["area"]
    cells = width * height
    ms = round(cells * 0.00064, 5)
    if cells > 8192:
        warnings.append(
            f"Interaction covers {cells} cells. Estimated {ms:.2f} ms per fully awake tick "
            "at 0.64 microseconds per cell. Measure on the target device."
        )
    return {"cells": cells, "fully_awake_ms_estimate": ms}


def _bounds(face):
    w, h = face["span"]
    return face["left"], face["depth"] - h, w, h


def _area(spec, face):
    x, z, w, h = _bounds(face)
    area = spec.get("area", [x, z, w, h])
    if not isinstance(area, (tuple, list)) or len(area) != 4 or any(type(i) is not int for i in area):
        raise ValueError("interaction.area needs [left, back, width, length] in stage pixels")
    left, back, width, length = area
    if not (x <= left < left + width <= x + w and z <= back < back + length <= z + h):
        raise ValueError("Keep the interaction area inside its horizontal surface")
    if width * length > MAX_CELLS:
        raise ValueError(f"Limit interaction.area to {MAX_CELLS} pixels")
    return list(area)


def _bed(faces, atlas, face, area, water):
    # Precompute exactly the same nearest-neighbor tile addresses and alpha cut
    # as the shader. No texture readback or per-frame ray tests on the CPU.
    images = {id(frame): (cel, field) for frame, cel, _, field in atlas.items}
    cel, field = images[id(face["frames"][0])]
    paint, response = cel.load(), field.load()
    x0, z0, _, _ = _bounds(face)
    roofs = []
    for top in faces:
        if top["kind"] == "top" and top["lift"] > face["lift"]:
            tile = images[id(top["frames"][0])][0]
            x, z, w, h = _bounds(top)
            roofs.append((x, z, x + w, z + h, tile.width, tile.height, tile.load()))

    left, back, width, length = area
    cells = bytearray()
    for z in range(back, back + length):
        for x in range(left, left + width):
            uv = (x - x0) % cel.width, (z - z0) % cel.height
            if paint[uv][3] < 128:
                cells.extend((0, 0))
            elif any(
                a <= x < u and b <= z < v and ink[(x - a) % w, (z - b) % h][3] >= 128
                for a, b, u, v, w, h, ink in roofs
            ):
                cells.extend((1, 0))
            else:
                cells.extend((3, response[uv][2] if water else 0))
    return cells


def _drift(value, actor, patch, bed):
    if not isinstance(value, dict) or value.keys() - {"rest_frame", "fall_speed", "wind_gain"}:
        raise ValueError("drift accepts rest_frame, fall_speed and wind_gain")
    if actor.keys() & {"clips", "wind", "attach", "footsteps"}:
        raise ValueError("Use a separate loose actor for drift, without clips, wind, attach or footsteps")
    px, py = actor["pivot"]
    x = actor["left"] + (actor["cell"][0] - px if actor["flip"] else px) * actor["scale"]
    z = actor["depth"]
    lift = actor["lift"] + actor["span"][1] - py * actor["scale"]
    left, back, width, length = patch["area"]
    if not (left <= x < left + width and back <= z < back + length and lift >= patch["lift"]):
        raise ValueError(f"Place the pivot of {actor['name']} on or above its interaction area")
    if not bed[2 * ((z - back) * width + x - left)]:
        raise ValueError(f"Place {actor['name']} over a solid part of the interaction area")
    return {
        "rest_frame": integer(value.get("rest_frame", 0), 0, len(actor["frames"]) - 1, label="rest_frame"),
        "fall_speed": number(value.get("fall_speed", 20), 1, 200, "fall_speed"),
        "wind_gain": number(value.get("wind_gain", 1), 0, 4, "wind_gain"),
    }


def _footsteps(actor, names):
    if not isinstance(names, list) or not names:
        raise ValueError("footsteps needs a list of named foot contacts")
    marks = {name for frame in actor["frames"] for name in frame.get("contacts", {})}
    for name in names:
        if slug(name) not in marks:
            raise ValueError(f"Unknown foot contact {name} on {actor['name']}")
    if len(set(names)) != len(names):
        raise ValueError("Give each foot contact once in footsteps")
    return list(names)


def configure(spec, scene, atlas):
    faces = scene["surfaces"]
    actors = [face for face in faces if face["kind"] == "actor"]
    settings = list(zip(actors, spec.get("actors", ()), strict=True))
    for actor, item in settings:
        if "snow_catch" in item:
            actor["snow_catch"] = number(item["snow_catch"], 0, 1, "snow_catch")
    if "interaction" not in spec:
        if any(item.keys() & {"footsteps", "drift"} for _, item in settings):
            raise ValueError("Enable interaction on a horizontal surface to use footsteps or drift")
        return

    obj = spec["interaction"]
    if not isinstance(obj, dict) or obj.keys() - {"surface", "area", "water", "snow"}:
        raise ValueError("interaction accepts surface, area, water and snow")
    surface = slug(obj.get("surface", "ground"))
    face = next((f for f in faces if f["name"] == surface), None)
    if not face or face["kind"] not in ("top", "floor"):
        raise ValueError("Use ground or a named platform top for the interaction surface")
    area = _area(obj, face)
    water, snow = obj.get("water", True), obj.get("snow", True)
    if type(water) is not bool or type(snow) is not bool or not (water or snow):
        raise ValueError("Set water or snow to true for an interactive surface")
    env = scene.setdefault("environment", {})
    if env.setdefault("shelter", "fixed") != "fixed":
        raise ValueError("Use fixed shelter for an interactive surface")
    bed = _bed(faces, atlas, face, area, water)
    paint = {id(frame): cel for frame, cel, _, _ in atlas.items}
    patch = {
        "surface": surface,
        "area": area,
        "lift": face["lift"],
        "water": water,
        "snow": snow,
        "bed": b64encode(bed).decode("ascii"),
    }
    for actor, item in settings:
        if "footsteps" in item:
            actor["footsteps"] = _footsteps(actor, item["footsteps"])
        if "drift" in item:
            actor["drift"] = _drift(item["drift"], actor, patch, bed)
            frame = actor["frames"][actor["drift"]["rest_frame"]]
            if not cutout(paint[id(frame)]).getbbox():
                raise ValueError(f"Choose a visible drift.rest_frame for {actor['name']}")
    scene["interaction"] = patch
