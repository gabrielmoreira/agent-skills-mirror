"""Compile reusable, trimmed near/far effect cels outside the material atlas."""

from __future__ import annotations

import math

from PIL import Image

from . import stage_field, vfx
from .vault import canonical
from .vfx_catalog import PRESETS

# Scene paint and the pose pages keep their own budgets. One optional
# nearest-filtered RGBA bank avoids consuming a lighting plane per emitter.
MAX_EDGE = 8192
MAX_AREA = MAX_EDGE**2
WIND = {
    "rain": 0.50,
    "snow": 0.30,
    "fog": 0.18,
    "fire": 0.48,
    "embers": 0.55,
    "falling-leaves": 0.48,
    "fireflies": 0.10,
    "poison": 0.20,
}


def configure(items, scene, *, base="."):
    from .vfx_catalog import plan

    cues = plan(items, scene, base=base)
    for c, source in zip(cues, items):
        if not isinstance(source, dict) or "wind" not in source:
            c["drift"] = WIND.get(c["kind"], 0.0)
    if cues:
        scene["vfx"] = cues


def _column(c):
    """A fixed sky effect knows its launch height, independent of atlas padding."""
    if "at" in c and (c["kind"] == "holy-light" or c["variant"] == "strike"):
        return vfx._position(c)[1]
    return None


def _space(c, size):
    """Keep local emitters uncropped when a host crosses the edge of the stage."""
    w, h = size
    if PRESETS[c["kind"]].category == "Environment":
        x, y = vfx._position(c) if "at" in c else (w // 2, round(h * 0.78))
        # The whole weather field is flipped at playback, around the
        # registered anchor. Use its pre-flip position in the atlas.
        return (w, h), (w - x if c["flip"] else x, y), c["at"][1] if "at" in c else y
    s = c["scale"]
    reach = math.ceil(100 * s) + 3
    left = right = height = bottom = reach
    dx = dy = 0
    if c["kind"] == "holy-light" or c["variant"] == "strike":
        # Keep the full width even at the edge. A game can pin this same
        # spell to another point on its next play.
        distance = _column(c)
        dy = -h if distance is None else -max(0, distance)
    elif c["variant"] in {"beam", "bolt", "arc"} or c["kind"] == "pickup":
        dx, dy = c["to"]
    if dx or dy:
        angle = math.radians(c["angle"])
        x = math.ceil(dx * math.cos(angle) - dy * math.sin(angle))
        y = math.ceil(dy * math.cos(angle) + dx * math.sin(angle))
        left += max(0, -x)
        right += max(0, x)
        height += max(0, -y)
        bottom += max(0, y)
    ground = min(max(0, c.get("lift", PRESETS[c["kind"]].lift * s) - c["offset"][1]), h)
    return (left + right, height + max(bottom, int(ground) + 4)), (left, height), height + ground


def _pack(tiles, area):
    # Decreasing heights make small shelves. Reuse empty pixels on earlier
    # shelves without changing which frame the drawing belongs to.
    tiles.sort(key=lambda t: (-t[1].height, -t[1].width))
    width = max(1, max((t[1].width for t in tiles), default=0))
    # Keep common stages within the 4K texture tier when the cels fit.
    edge = 4096 if area <= 4096**2 and width <= 4096 else MAX_EDGE
    width = min(edge, max(width, math.ceil(math.sqrt(area) * 1.12)))
    while True:
        shelves = []
        height = 0
        for rect, tile in tiles:
            w, h = tile.size
            for shelf in reversed(shelves):
                if shelf[0] + w <= width:
                    break
            else:
                shelf = [0, height]
                height += h
                shelves.append(shelf)
            rect[:2] = shelf
            shelf[0] += w
        if height <= edge or (width >= edge and height <= MAX_EDGE):
            break
        if width == MAX_EDGE:
            raise ValueError("VFX atlas is full. Reduce the number, scale or fps of the effects.")
        width = min(edge if width < edge else MAX_EDGE, width * 2)
    sheet = Image.new("RGBA", (width, max(1, height)))
    for rect, tile in tiles:
        sheet.paste(tile, tuple(rect[:2]))
    return sheet


def _rank_masks(scene, dest, tiles, area):
    """Preserve the mounted actor's own outline even if a neighbour overlaps it."""
    from .stage_parts import page

    mounts = {
        c["attach"]["actor"]
        for c in scene["vfx"]
        if "attach" in c
        and (
            c["kind"] in {"movement", "heal", "power-up", "fire"}
            or c["variant"] in {"aura", "crackle", "freeze"}
        )
    }
    members = {i for face in scene.get("faces", ()) for i in face.get("members", ())}
    faces = [f for i, f in enumerate(scene["surfaces"]) if i in members and f["name"] in mounts]
    masks = {}
    if faces:
        with Image.open(dest / "ident.png") as ident:
            for face in faces:
                w, h = face["cell"]
                poses = masks[face["name"]] = []
                for i in range(len(face["frames"])):
                    area += w * h
                    if area > MAX_AREA:
                        raise ValueError("VFX mount masks exceed the atlas budget")
                    ink = page(face, i, None, ident).getchannel("A")
                    tile = Image.new("RGBA", (w, h))
                    tile.putalpha(ink)
                    rect = [0, 0, w, h]
                    poses.append(rect)
                    tiles.append((rect, tile))
    return masks, area


def bake(scene, dest):
    """Share a bank entry between placements, retriggers and mirrored copies."""
    tiles, clips, keys = [], [], {}
    area = work = 0
    for c in scene["vfx"]:
        space, pivot, floor = _space(c, scene["size"])
        # Timing, placement and opacity-independent controls stay in the cue.
        key = canonical(
            [
                space,
                pivot,
                floor,
                _column(c),
                c.get("sprite"),
                {
                    k: c[k]
                    for k in (
                        "kind",
                        "variant",
                        "palette",
                        "scale",
                        "to",
                        "seed",
                        "count",
                        "angle",
                        "wind",
                        "intensity",
                        "light",
                    )
                },
            ]
        )
        if key in keys:
            c["clip"] = keys[key]
            continue
        work += space[0] * space[1] * c["count"]
        if work > 384_000_000 or max(space) > MAX_EDGE:
            raise ValueError("Reduce VFX canvas, scale, duration or fps to fit the stage bake")
        keys[key] = c["clip"] = len(clips)
        frames = []
        for i in range(c["count"]):
            result = vfx._sample(c, space, i, pivot, floor, column=_column(c))
            frame = {}
            for name in ("back", "front"):
                image = getattr(result, name).image
                box = image.getbbox()
                if not box:
                    continue
                x, y, right, bottom = box
                w, h = right - x, bottom - y
                area += w * h
                if area > MAX_AREA:
                    raise ValueError("VFX atlas is full. Reduce the number, scale or fps of the effects.")
                rect = [0, 0, w, h, x - pivot[0], y - pivot[1]]
                tiles.append((rect, image.crop(box)))
                frame[name] = rect
            if result.light:
                x, y, radius, power, rgb = result.light
                frame["lamp"] = [x - pivot[0], y - pivot[1], radius, power, *rgb]
            frames.append(frame)
        clips.append(frames)
    masks, area = _rank_masks(scene, dest, tiles, area)
    atlas = _pack(tiles, area)
    scene["vfx_bank"] = {"size": list(atlas.size), "clips": clips}
    if masks:
        scene["vfx_bank"]["masks"] = masks
    atlas.save(dest / "vfx.png")


def _pose(c, actors):
    flip = c["flip"]
    if ref := c.get("attach"):
        face, frame, (x, z, altitude, mirror), rows, _ = actors[ref["actor"]]
        point = frame["sockets"][ref["socket"]] if "socket" in ref else face["pivot"]
        px, py = point
        if mirror:
            px = face["cell"][0] - px
            if ref["follow_flip"]:
                flip = not flip
        if rows:
            px += rows[max(0, min(len(rows) - 1, py - 1))]
        x += px * face["scale"]
        y = z - altitude - face["span"][1] + py * face["scale"]
        z += ref["depth"]
    else:
        x, z = c["at"]
        y = z - c["lift"]
    dx, dy = c["offset"]
    return (x + (-dx if flip else dx), y + dy), z, flip


def _shear(im, factor, y):
    if not factor:
        return im
    # Shift whole scanlines. The feet stay put while a gust moves the tips.
    w, h = im.size
    out = Image.new("RGBA", (w, h))
    for j in range(h):
        out.paste(im.crop((0, j, w, j + 1)), (round((y - j) * factor), j))
    return out


def layers(scene, actors, ms):
    """Supply registered depth layers for the engine-free stage layout."""
    size = tuple(scene["size"])
    for c in scene["vfx"]:
        index = vfx._index(c, ms)
        if index is None:
            continue
        (x, y), z, flip = _pose(c, actors)
        space, pivot, floor = _space(c, size)
        result = vfx._sample(c, space, index, pivot, floor, column=_column(c))
        for plane in (result.back, result.front):
            im = plane.image
            if flip:
                im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            place = (x - (space[0] - pivot[0] if flip else pivot[0]), y - pivot[1])
            layer = Image.new("RGBA", size)
            layer.paste(im, place)
            drift = c.get("drift", 0.0)
            if drift:
                delta = stage_field.wind_at(scene, (x, z), ms) - c["wind"]
                layer = _shear(layer, delta * drift, y)
            plane.image = layer
        result.size = size
        if "attach" in c:
            vfx._silhouette(result, actors[c["attach"]["actor"]][-1], flip)
        for plane, depth in ((result.back, z - 0.25), (result.front, z + 0.25)):
            if box := plane.image.getbbox():
                tile = plane.image.crop(box)
                yield (box[0], depth, False, box[1], tile.convert("RGB"), tile.getchannel("A"))
