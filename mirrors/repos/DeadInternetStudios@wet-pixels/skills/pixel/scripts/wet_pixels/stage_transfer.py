"""Quadrature patches for the indirect pass. Direct shadows always use full-resolution cels."""

from __future__ import annotations

from base64 import b64decode

from PIL import Image, ImageChops, ImageStat

from . import stage_parts
from .stage_fabric import patch_loss
from .stage_paint import MAX_AREA, cutout


def _repeat(im, size):
    """Double the covered rectangle each pass, even for one-pixel tiles."""
    if im.size == size:
        return im
    if im.size == (1, 1):
        return Image.new(im.mode, size, im.getpixel((0, 0)))
    w, h = size
    out = Image.new(im.mode, size)
    out.paste(im, (0, 0))
    x, y = min(im.width, w), min(im.height, h)
    while x < w:
        out.paste(out.crop((0, 0, min(x, w - x), y)), (x, 0))
        x *= 2
    while y < h:
        out.paste(out.crop((0, 0, w, min(y, h - y))), (0, y))
        y *= 2
    return out


def _regions(image, bins):
    box = image.getbbox()
    if box is None:
        return
    x, y, r, b = box
    cols, rows = bins
    for i in range(cols):
        for j in range(rows):
            bounds = (
                x + (r - x) * i // cols,
                y + (b - y) * j // rows,
                x + (r - x) * (i + 1) // cols,
                y + (b - y) * (j + 1) // rows,
            )
            inner = image.crop(bounds).getbbox()
            if inner:
                yield tuple(value + bounds[k % 2] for k, value in enumerate(inner))


def _patches(cel, field, face, *, fabric=None):
    size = tuple(face["span"])
    sprite = face["kind"] == "actor"
    if not sprite:
        if size[0] * size[1] > MAX_AREA:
            raise ValueError("A single textured surface cannot exceed 16 megapixels")
        cel = _repeat(cel, size)
        field = _repeat(field, size)
    mask = cutout(cel)
    bins = {"floor": (8, 3), "wall": (6, 3)}.get(face["kind"], (2, 2))
    if "members" in face:
        bins = face["columns"], 2
    # Square each channel before mixing pigment. Emissive pixels contribute in proportion
    # to their actual area, even for a single lit cell on a dark sign.
    rgb = cel.convert("RGB")
    emit = field.getchannel("G").point(lambda x: (x * 255) ** 0.5)
    glow = ImageChops.multiply(rgb, Image.merge("RGB", (emit, emit, emit)))
    scale = face["scale"]
    samples = []
    for box in _regions(mask, bins):
        block = mask.crop(box)
        avg = ImageStat.Stat(rgb.crop(box), block)
        lit = ImageStat.Stat(glow.crop(box), block)
        x = (box[0] + box[2]) * 0.5 * scale
        y = (box[1] + box[3]) * 0.5 * scale
        area = avg.count[0] * scale**2
        if face["flip"]:
            x = size[0] - x
        if fabric is not None:
            codes, losses = fabric
            losses.append(patch_loss(box, avg.count[0], rgb, glow, codes))
        samples.append([x, y, area, *(round((c / 255) ** 2, 5) for c in avg.rms + lit.rms)])
    return samples


def _arrangement(face, images, index, *, raw=None):
    """Composite one registered cell. The visible address owns its material."""
    cel = Image.new("RGBA", face["cell"])
    field = Image.new("RGB", face["cell"])
    for part, at, erase in stage_parts.blits(face["score"], index, raw=raw):
        paint, response, _ = images[id(part)]
        mask = paint.getchannel("A")
        box = (*at, at[0] + paint.width, at[1] + paint.height)
        cel.paste((0, 0, 0, 0) if erase else paint, box, mask)
        field.paste((0, 0, 0) if erase else response, box, mask)
    return cel, field


def _arrangements(face, images):
    raw = b64decode(face["score"]["offsets"], validate=True)
    for i, frame in enumerate(face["frames"]):
        cel, field = _arrangement(face, images, i, raw=raw)
        frame["patches"] = _patches(cel, field, face)


def _rank(rank, faces, images):
    """Rest-pose reflectance stays fixed as the rank moves. Individual banks remain available for spares."""
    cel = Image.new("RGBA", rank["cell"])
    field = Image.new("RGB", rank["cell"])
    for i, at in zip(rank["members"], rank["origins"], strict=True):
        face = faces[i]
        score = face["score"]
        rest = score["pose"][score["levels"] * score["phases"]]
        paint, response = _arrangement(face, images, rest)
        if face["flip"]:
            paint = paint.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            response = response.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        mask = paint.getchannel("A")
        cel.paste(paint, tuple(at), mask)
        field.paste(response, tuple(at), mask)
    rank["frames"][0]["patches"] = _patches(cel, field, rank)


def sample(atlas, scene):
    # The frame dictionaries are also the atlas rectangle records.
    images = {id(frame): (cel, field, normal) for frame, cel, normal, field in atlas.items}
    for face in scene["surfaces"]:
        if "score" in face:
            _arrangements(face, images)
            continue
        for frame in face["frames"]:
            cel, field, normal = images[id(frame)]
            fabric = None
            if "fabric" in face:
                frame["fabric_loss"] = []
                fabric = normal.getchannel("B"), frame["fabric_loss"]
            frame["patches"] = _patches(cel, field, face, fabric=fabric)
        if "day" in face:
            day = face["day"]
            original = face["frames"][0]
            if (
                images[id(day)][0].getchannel("A").tobytes()
                != images[id(original)][0].getchannel("A").tobytes()
            ):
                raise ValueError("The two backdrops must use the same alpha mask")
            day["patches"] = _patches(*images[id(day)][:2], face)
    for rank in scene.get("faces", ()):
        if "members" in rank:
            _rank(rank, scene["surfaces"], images)
