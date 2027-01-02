"""A portable blocking reference and short deterministic takes from the actual Godot project."""

from __future__ import annotations

import math
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from . import files, preview, stage_motion, stage_parts
from .brush import integer
from .stage_paint import cutout
from .stage_transfer import _repeat
from .vault import read_json

MOVIES = {".webp", ".gif", ".apng"}


def _frames(face, start=0):
    frames = stage_motion.logical_frames(face)
    if "wind" in face:
        return frames[start : start + face["wind"]["phases"]]
    if "clips" in face:
        span = face["clips"][face["initial"]]
        start = span["first"]
        return frames[start : start + span["count"]]
    return frames


def _cel_index(face, ms, start=0):
    frames = _frames(face, start)
    if "clips" in face:
        start = face["clips"][face["initial"]]["first"]
    t = ms + face["offset_ms"]
    if face["loop"]:
        t %= sum(f["ms"] for f in frames)
    for i, f in enumerate(frames):
        if t < f["ms"]:
            return start + i
        t -= f["ms"]
    return start + len(frames) - 1


def _cel(face, ms, start=0):
    return stage_motion.logical_frames(face)[_cel_index(face, ms, start)]


def _daylight(scene, ms):
    hour = scene["hour"]
    if scene["keys"]:
        t = ms % scene["cycle_ms"]
        a = b = scene["keys"][0]
        end = scene["cycle_ms"]
        for key in scene["keys"]:
            if key["ms"] > t:
                b = key
                end = b["ms"]
                break
            a = key
        step = b["hour"] - a["hour"]
        if abs(step) > 12:
            step -= math.copysign(24, step)
        hour = a["hour"] + step * (t - a["ms"]) / (end - a["ms"])
    phase = (math.sin((hour - 6) * math.pi / 12) + 0.19) / 0.52
    u = min(1.0, max(0.0, phase))
    return u * u * (3 - 2 * u)


def poses(scene, ms, *, actors_only=False, with_index=False):
    """Use one registration path for paint previews and per-pose palette masks."""
    placed = {}
    depths = {i: rank["depth"] for rank in scene.get("faces", ()) for i in rank.get("members", ())}
    for i, face in enumerate(scene["surfaces"]):
        if actors_only and face["kind"] != "actor":
            continue
        start, reverse = 0, False
        if "wind" in face:
            at = stage_motion.anchor(face["attach"], placed)[:2] if "attach" in face else None
            start, reverse = stage_motion.wind_pose(
                scene, face, ms, flipped=stage_motion.facing(face, placed), at=at
            )
        index = _cel_index(face, ms, start)
        frame = stage_motion.logical_frames(face)[index]
        if "drift" in face:
            height = face["lift"] + face["span"][1] - face["pivot"][1] * face["scale"]
            if height == scene["interaction"]["lift"]:
                index = face["drift"]["rest_frame"]
                frame = face["frames"][index]
        rows = stage_motion.drape_rows(scene, face, ms) if "drape" in face else ()
        place = stage_motion.placement(face, frame, placed, reverse, rows)
        if i in depths:
            # Mounts use the original socket. Only the shading plane moves.
            x, z, lift, flip = place
            place = x, depths[i], lift + depths[i] - z, flip
        item = face, frame, place
        yield (*item, index) if with_index else item


def addresses(scene, face, index, atlas, ident, ms):
    drops = ()
    if "drip" in face:
        from . import stage_field

        drops = stage_field.drops(scene, face, ms)
    return stage_parts.page(face, index, atlas, ident, drops=drops)


def texture(face, frame, atlas, ident=None, *, scene=None, ms=0):
    """Look up a baked rectangle or recover the ink under every composed texel."""
    if "score" in face:
        index = next(i for i, entry in enumerate(face["frames"]) if entry is frame)
        page = (
            addresses(scene, face, index, atlas, ident, ms)
            if scene
            else stage_parts.page(face, index, atlas, ident)
        )
        return stage_parts.decode(page, atlas)
    x, y = frame["uv"]
    w, h = face["cell"]
    return atlas.crop((x, y, x + w, y + h))


def layout(scene, atlas, ms=0, *, ident=None, ownership=False):
    """Unlit paint and authored VFX. Pixel ownership stays with the underlying drawings."""
    w, h = scene["size"]
    canvas = Image.new("I", (w, h), -1) if ownership else Image.new("RGBA", (w, h), (5, 5, 8, 255))
    faces = []
    effects = scene.get("vfx", ()) if not ownership else ()
    mounts = {c["attach"]["actor"] for c in effects if "attach" in c}
    actors = {}
    for face, pose, (x, depth, lift, flipped) in poses(scene, ms):
        flat = face["kind"] in ("floor", "top")
        cw, ch = face["cell"]

        paint = texture(face, pose, atlas, ident, scene=scene, ms=ms)
        if "day" in face:
            paint = Image.blend(paint, texture(face, face["day"], atlas), _daylight(scene, ms))
        span = tuple(face["span"])
        if face["kind"] == "actor":
            if flipped:
                paint = paint.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            if "drape" in face:
                bent = Image.new("RGBA", paint.size)
                for row, dx in enumerate(stage_motion.drape_rows(scene, face, ms)):
                    bent.paste(paint.crop((0, row, cw, row + 1)), (dx, row))
                paint = bent
            if span != paint.size:
                paint = paint.resize(span, Image.Resampling.NEAREST)
        else:
            paint = _repeat(paint, span)
        mask = cutout(paint)
        if face["name"] in mounts:
            rows = stage_motion.drape_rows(scene, face, ms) if "drape" in face else ()
            registered = Image.new("L", (w, h))
            registered.paste(mask, (x, depth - lift - span[1]))
            actors[face["name"]] = (face, pose, (x, depth, lift, flipped), rows, registered)
        image = len(faces) if ownership else paint.convert("RGB")
        faces.append((x, depth, lift, flat, depth - lift - span[1], image, mask))
    if effects:
        from . import stage_vfx

        for x, depth, flat, y, image, mask in stage_vfx.layers(scene, actors, ms):
            faces.append((x, depth, None, flat, y, image, mask))
    for row in range(h):
        layers = []
        for x, z, lift, flat, y, im, mask in faces:
            if y <= row < y + mask.height:
                depth = row + 0.5 + lift if flat else z
                if lift is None:
                    depth = max(depth, row + 0.51)
                layers.append((depth, x, row - y, im, mask))
        for _, x, v, im, mask in sorted(layers, key=lambda layer: layer[0]):
            rect = (0, v, mask.width, v + 1)
            if ownership:
                canvas.paste(im, (x, row, x + mask.width, row + 1), mask.crop(rect))
            else:
                canvas.paste(im.crop(rect), (x, row), mask.crop(rect))
    return canvas


def exposures(scene, start, duration, fps, gif=False):
    """Keep authored boundaries, subdividing long holds to animate lights and weather."""
    minimum = 20 if gif else 1
    stop = start + duration
    ranked = any("members" in plane for plane in scene.get("faces", ()))
    cadence = max(1, min(duration // minimum, (duration * fps + 500) // 1000))
    if ranked and cadence > 8192:
        raise ValueError("Render 8192 frames at most. Reduce duration or fps.")
    boundaries = {start, stop}
    for face in scene["surfaces"]:
        frames = _frames(face)
        if len(frames) == 1 and "bend" not in face.get("wind", {}):
            continue
        period = sum(f["ms"] for f in frames)
        t = -face["offset_ms"]
        if face["loop"]:
            t += (start - t) // period * period
        while t < stop:
            for i, f in enumerate(frames):
                t += f["ms"]
                if start < t < stop and (face["loop"] or i + 1 < len(frames)):
                    boundaries.add(t)
                    if ranked and len(boundaries) > cadence + 1:
                        # A staggered field can have a hold boundary every millisecond. Sample the
                        # same absolute clock as the game when those events exceed the output rate.
                        ticks = [start + round(i * duration / cadence) for i in range(cadence + 1)]
                        return ticks[:-1], [b - a for a, b in zip(ticks, ticks[1:])]
                    if len(boundaries) > 8193 * minimum:
                        raise ValueError("Too many exposures. Render a shorter take.")
            if not face["loop"]:
                break
    # Retain short one-shots even at a low preview rate. Sample at exact
    # integer boundaries so a fractional hold cannot drift by a frame.
    if "vfx" in scene:
        from .vfx_catalog import changes

        for cue in scene["vfx"]:
            for at in changes(cue, start, stop):
                boundaries.add(at)
                if len(boundaries) > 8193 * minimum:
                    raise ValueError("Too many exposures. Render a shorter take.")
    times = [start]
    for b in sorted(boundaries):
        delta = b - times[-1]
        if b < stop and (delta < minimum or stop - b < minimum):
            continue
        if delta:
            steps = max(1, min(delta // minimum, (delta * fps + 500) // 1000))
            t = times[-1]
            times.extend(t + round(delta * i / steps) for i in range(1, steps + 1))
        if len(times) > 8193:
            raise ValueError("Render 8192 frames at most. Reduce duration or fps.")
    return times[:-1], [b - a for a, b in zip(times, times[1:])]


def render(
    source, output, *, godot=True, at_ms=0, duration_ms=None, fps=30, zoom=1, executable=None, **options
):
    from .stage import create
    from .godot import capture

    path = files.require_new(output)
    ext = path.suffix.lower()
    integer(at_ms, 0, 2**40, label="at-ms")
    integer(zoom, 1, 32, label="zoom")
    integer(fps, 1, 120, label="fps")
    if duration_ms is not None and ext == ".png":
        raise ValueError("For a duration choose .gif, .webp or .apng")
    if duration_ms is None:
        duration_ms = 1 if ext == ".png" else 4000
    integer(duration_ms, 20 if ext == ".gif" else 1, 600000, label="duration-ms")
    if not godot and (executable or options.get("view") not in (None, "paint")):
        raise ValueError("Only the paint view is available with --no-godot")
    with TemporaryDirectory(prefix="pixel-stage-") as temp:
        project = Path(temp) / "stage"
        shots = Path(temp) / "shots"
        report = create(source, project, godot=godot, **options)
        scene = read_json(project / "stage.json")
        if ext == ".png":
            times, holds = [at_ms], [1]
        else:
            times, holds = exposures(scene, at_ms, duration_ms, fps, ext == ".gif")
        size = tuple(scene["size"])
        if size[0] * size[1] * zoom * zoom > 48000000 or size[0] * size[1] * len(times) > 384000000:
            raise ValueError("Render at a smaller resolution or use a shorter take")
        if godot:
            result = capture(
                project, shots, scene="stage.tscn", times=times, executable=executable, import_first=True
            )
            engine = result["engine"]

            def cels():
                for row in result["shots"]:
                    with Image.open(shots / row["file"]) as image:
                        yield image.convert("RGBA")
        else:
            engine = "unlit paint"

            def cels():
                with Image.open(project / "paint.png") as atlas:
                    for ms in times:
                        yield layout(scene, atlas, ms)

        if godot and ext == ".gif" and scene["view"] == "lit":
            from .stage_gif import write

            def read(i):
                with Image.open(shots / result["shots"][i]["file"]) as image:
                    return image.convert("RGB")

            with Image.open(project / "paint.png") as atlas:
                ms = write(path, scene, atlas, read, times, holds, zoom)
        else:
            ms = preview.movie(path, cels(), holds, size=size, scale=zoom)
    return {
        "file": str(path),
        "engine": engine,
        **({"warnings": report["warnings"]} if "warnings" in report else {}),
        **({"skipped": report["skipped"]} if "skipped" in report else {}),
        "frames": len(times),
        "duration_ms": ms if ext != ".png" else None,
    }
