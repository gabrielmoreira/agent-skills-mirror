"""Deterministic, seekable pixel effects for drawings, native RGBA and stage plans.

The catalogue and signature effects are adapted from Sprite Fusion's MIT VFX
library by Hugo Duprez. See addons/wet_pixels/SPRITE_FUSION_LICENSE.txt.
"""

from __future__ import annotations

from math import sin, tau
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

from . import files, preview
from .brush import integer
from .drawing import Drawing, _budget
from .vfx_catalog import PRESETS, canvas, catalog, cue
from .vfx_compose import compose
from .vfx_ink import Frame, clamp, smooth

__all__ = ["catalog", "compose", "drawing", "frame", "layers", "write"]

SIZE = (192, 128)


def _time(ms):
    return integer(ms, 0, 2**40, label="vfx time")


def _renderer(kind):
    family = PRESETS[kind].category
    if family == "Combat":
        from .vfx_combat import RENDER
    elif family == "Elements":
        from .vfx_elements import RENDER
    elif family == "Magic":
        from .vfx_magic import RENDER
    elif family == "Feedback":
        from .vfx_feedback import RENDER
    else:
        from .vfx_environment import RENDER
    return RENDER[kind]


def _timing(c):
    count, duration = c["count"], c["duration_ms"]
    # The inverse of floor(elapsed * count / duration), without accumulated drift.
    edges = [(i * duration + count - 1) // count for i in range(count + 1)]
    return edges[:-1], [b - a for a, b in zip(edges, edges[1:])]


def _index(c, ms):
    elapsed = ms - c["start_ms"]
    if elapsed < 0 or not c["autoplay"] or (not c["loop"] and elapsed >= c["duration_ms"]):
        return None
    return elapsed % c["duration_ms"] * c["count"] // c["duration_ms"]


def _position(c):
    x, y = c["at"]
    dx, dy = c["offset"]
    return x + (-dx if c["flip"] else dx), y - c["lift"] + dy


def _sample(c, size, index, pivot, floor, *, flip=False, column=None):
    # A shutter samples the middle of its exposure, including the first short flash.
    phase = (index + 0.5) / c["count"] if index is not None else 0.0
    local = (size[0] - pivot[0], pivot[1]) if flip else pivot
    result = Frame(c, size, phase, local, floor)
    if column is not None:
        result.top = -column / result.scale
    if index is not None and c["intensity"] > 0:
        _renderer(c["kind"])(result)
        result.finish(flip)
    return result


def _mask_ink(im, mask, rgb, a, offset=(0, 0)):
    if a <= 0:
        return
    patch = Image.new("RGBA", mask.size, rgb)
    patch.putalpha(mask.point(lambda k: k * clamp(a)))
    im.alpha_composite(patch, offset)


def _flames(layer, mask, box):
    # Raise each occupied column by a different distance. Keep fingers of hot
    # ink in contact with the moving outline, even around a hole in the pose.
    phase = tau * layer.u
    x0, top, x1, bottom = box
    height = min(15.0, 10.0 * layer.scale)
    local = mask.crop((x0, max(0, top - 20), x1, bottom))
    for band, reach in ((1, 1.0), (2, 0.75), (3, 0.42)):
        raised = Image.new("L", local.size)
        for x in range(local.width):
            pulse = 0.69 + 0.28 * sin(phase * 3 + x * 1.58) + 0.30 * sin(phase * 2 + x * 0.69)
            dy = max(1, round(height * reach * pulse))
            raised.paste(local.crop((x, 0, x + 1, local.height)), (x, -dy))
        fringe = ImageChops.subtract(raised, local)
        _mask_ink(
            layer.front.image,
            fringe,
            layer.p[band],
            (0.52 + 0.11 * band) * layer.cue["intensity"],
            (x0, max(0, top - 20)),
        )


def _silhouette(layer, actor, flipped):
    """Use actual alpha, including holes, instead of an assumed character rectangle."""
    if actor.size != layer.size or actor.mode not in ("RGBA", "L"):
        raise ValueError("Supply the registered actor as a matching RGBA image or L mask")
    mask = actor.getchannel("A") if actor.mode == "RGBA" else actor
    box = mask.getbbox()
    if not box:
        return
    p, t = layer.p, layer.u
    k = (1 - smooth(0.63, 1, t)) * layer.cue["intensity"]
    if layer.kind == "movement":
        for i in range(4, 0, -1):
            dx = round((1 if flipped else -1) * (i * 9 + 12 * t) * layer.scale)
            _mask_ink(layer.back.image, mask, p[4 - i], k * (0.6 - 0.11 * i), (dx, 0))
    elif layer.kind in ("power-up", "heal", "fire") or layer.variant in ("aura", "freeze", "crackle"):
        if layer.kind == "fire":
            k = layer.cue["intensity"]
            _flames(layer, mask, box)
        edge = ImageChops.subtract(mask.filter(ImageFilter.MaxFilter(3)), mask)
        _mask_ink(layer.front.image, edge, p[3], k * 0.88)
        top, bottom = box[1], box[3]
        center = bottom - (t * 2 % 1) * (bottom - top)
        scan = Image.new("L", (1, mask.height))
        scan.putdata([round(255 * clamp(1 - abs(y - center) / 5)) for y in range(mask.height)])
        area = ImageChops.multiply(scan.resize(mask.size, Image.Resampling.NEAREST), mask)
        _mask_ink(layer.front.image, area, p[4], k * 0.68)
        if layer.variant == "freeze":
            _mask_ink(layer.front.image, mask, p[2], k * 0.66)


def layers(effect, ms, *, size=SIZE, actor=None):
    """Return a frame with back.image, front.image and an optional native light.

    Pass an independently positioned actor mask for wakes and status effects.
    Non-looping effects go transparent at the end of their duration.
    """
    size = canvas(size)
    c = cue(effect, size)
    index = _index(c, _time(ms))
    result = _sample(c, size, index, _position(c), c["at"][1], flip=c["flip"])
    if actor is not None and index is not None:
        _silhouette(result, actor, c["flip"])
    return result


def frame(effect, ms, *, size=SIZE, actor=None):
    """Return a native RGBA image. A supplied actor contributes its mask, never its paint."""
    return layers(effect, ms, size=size, actor=actor).image()


def drawing(effect, *, size=SIZE):
    """Create editable near and far layers on a shared grid with exact millisecond holds."""
    size = canvas(size)
    c = cue(effect, size)
    _budget(*size, c["count"], 2)
    pivot = _position(c)
    doc = Drawing(*size, count=c["count"], clip=c["kind"], pivot=pivot, loop=c["loop"])
    doc.layers[0].name = "back"
    doc.add_layer("front")
    _, holds = _timing(c)
    for i, hold in enumerate(holds):
        result = _sample(c, size, i, pivot, c["at"][1], flip=c["flip"])
        doc.layers[0].images[i] = result.back.image
        doc.layers[1].images[i] = result.front.image
        doc.frames[i].ms = hold
        if result.light:
            doc.frames[i].sockets["glow"] = result.light[:2]
    return doc


def _write_composite(effect, source, path, ext, padding, socket, at_ms):
    c = {"kind": effect} if isinstance(effect, str) else dict(effect)
    if socket is not None:
        c["socket"] = socket
    if not isinstance(source, Drawing):
        source = files.open_art(source)
    doc = compose(source, [c], padding=padding)
    count, duration = doc.count, doc.duration
    if ext == ".png":
        ms = duration // 5 if at_ms is None else at_ms
        preview.movie(path, [doc.flatten(doc.at(ms))], [1], size=doc.size)
        count, duration = 1, None
    elif ext:
        duration = preview.movie(
            path,
            (doc.flatten(i) for i in range(count)),
            [f.ms for f in doc.frames],
            size=doc.size,
            loop=doc.loop,
            matte="#151728" if ext == ".gif" else None,
        )
    else:
        files.save(doc, path)
    return {
        "file": str(path),
        "kind": c["kind"],
        "size": list(doc.size),
        "frames": count,
        "duration_ms": duration,
    }


def write(effect, output, *, size=None, at_ms=None, on=None, padding=0, socket=None):
    """Write a new layered drawing, still PNG, APNG, WebP or matted GIF."""
    path = Path(output)
    ext = path.suffix.lower()
    if at_ms is not None:
        if ext != ".png":
            raise ValueError("Use --at-ms only with a PNG still")
        at_ms = _time(at_ms)
    if ext not in ("", ".png", ".apng", ".webp", ".gif"):
        raise ValueError("Choose a drawing directory, PNG, APNG, GIF or WebP")
    files.require_new(path)
    if on is not None:
        if size is not None:
            raise ValueError("An existing drawing determines its size. Use padding to expand the canvas.")
        return _write_composite(effect, on, path, ext, padding, socket, at_ms)
    if socket is not None or padding:
        raise ValueError("Supply the source drawing with --on for a socket or padding")
    size = canvas(SIZE if size is None else size)
    c = cue(effect, size)
    count, duration = c["count"], c["duration_ms"]
    if ext == ".png":
        at = duration // 5 if at_ms is None else at_ms
        preview.movie(path, [frame(effect, at, size=size)], [1], size=size)
        count, duration = 1, None
    elif ext:
        if size[0] * size[1] * count > 384_000_000:
            raise ValueError("Choose a smaller animation or reduce fps")
        _, holds = _timing(c)
        frames = (
            _sample(c, size, i, _position(c), c["at"][1], flip=c["flip"]).image() for i in range(count)
        )
        duration = preview.movie(
            path, frames, holds, size=size, loop=c["loop"], matte="#151728" if ext == ".gif" else None
        )
    else:
        files.save(drawing(effect, size=size), path)
    return {
        "file": str(path),
        "kind": c["kind"],
        "size": list(size),
        "frames": count,
        "duration_ms": duration,
    }
