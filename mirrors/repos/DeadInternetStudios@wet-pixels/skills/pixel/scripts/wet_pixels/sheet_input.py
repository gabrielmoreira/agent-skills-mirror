"""Keep a pack's PNG pixels. Pull registration and holds from an optional companion file."""

from __future__ import annotations

import json
import struct
from io import BytesIO
from pathlib import Path

from PIL import Image

from . import files
from .brush import integer, point
from .drawing import Drawing, _budget, read_png


def _ase(data):
    """Read container and frame headers only. Never decode native cels or run extensions."""
    if len(data) < 128:
        raise ValueError("Incomplete Aseprite header")
    size, magic, count, w, h = struct.unpack_from("<IHHHH", data)
    if size != len(data) or magic != 0xA5E0:
        raise ValueError("Expected an Aseprite document")
    _budget(w, h, count, 1)
    # Older files leave the frame duration at 0 and keep the timing in the
    # deprecated header speed field (offset 18) instead.
    speed = struct.unpack_from("<H", data, 18)[0]
    pos = 128
    holds = []
    for _ in range(count):
        if pos + 16 > len(data):
            raise ValueError("Incomplete Aseprite frame header")
        length, sig, _, ms = struct.unpack_from("<IHHH", data, pos)
        if length < 16 or pos + length > len(data) or sig != 0xF1FA:
            raise ValueError("Incomplete Aseprite frame")
        holds.append(integer(ms or speed, 1, 600000, label="Aseprite frame duration"))
        pos += length
    return (w, h), holds


def _rect(obj, bound, label):
    if not isinstance(obj, dict):
        raise ValueError(f"Bad {label}")
    x, y = point([obj.get("x"), obj.get("y")])
    w, h = point([obj.get("w"), obj.get("h")])
    if min(x, y) < 0 or min(w, h) < 1 or x + w > bound[0] or y + h > bound[1]:
        raise ValueError(f"{label} outside {bound}")
    return x, y, x + w, y + h


def _json_atlas(data, image, clip, pivot):
    """Untrim Aseprite JSON arrays or ordered hashes onto their original canvases."""
    info = json.loads(data)
    blocks = info.get("frames") if isinstance(info, dict) else None
    if isinstance(blocks, dict):
        blocks = list(blocks.values())
    if not isinstance(blocks, list) or not blocks or not all(isinstance(b, dict) for b in blocks):
        raise ValueError("Expected Aseprite JSON frames")
    if len(blocks) > 4096:
        raise ValueError("Split the animation into shorter clips")
    doc = None
    for i, block in enumerate(blocks):
        if block.get("rotated"):
            raise ValueError("Export without rotated frames")
        box = _rect(block.get("frame"), image.size, "atlas frame")
        dims = box[2] - box[0], box[3] - box[1]
        source = block.get("sourceSize", {"w": dims[0], "h": dims[1]})
        if not isinstance(source, dict):
            raise ValueError("Bad original canvas dimensions")
        size = point([source.get("w"), source.get("h")])
        if doc is None:
            doc = Drawing(*size, count=len(blocks), pivot=pivot, clip=clip)
        if size != doc.size:
            raise ValueError("All frames of an action need the same untrimmed canvas")
        dest = block.get("spriteSourceSize")
        if dest is None and (dims != size or block.get("trimmed")):
            raise ValueError("Trimmed frames need spriteSourceSize offsets")
        if dest is None:
            dest = {"x": 0, "y": 0, "w": dims[0], "h": dims[1]}
        left, top, right, bottom = _rect(dest, size, "untrimmed frame")
        if (right - left, bottom - top) != dims:
            raise ValueError("A trimmed frame cannot be stretched")
        doc.layers[0].images[i].paste(image.crop(box), (left, top))
        doc.frames[i].ms = integer(block.get("duration"), 1, 600000, label="frame duration")
    return doc


def _companion(source, member, timing):
    if member is not None:
        from .pack_index import read_sidecar

        return read_sidecar(source, str(timing))
    path = Path(timing)
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 128 * 1024 * 1024:
        raise ValueError(f"Choose a local timing file up to 128 MiB: {path}")
    return path.read_bytes()


def packed_image(source, member):
    if member is None:
        return read_png(Path(source))
    from .pack_index import read_png as select

    with Image.open(BytesIO(select(Path(source), member))) as im:
        if im.format != "PNG" or getattr(im, "n_frames", 1) != 1:
            raise ValueError("Choose one static PNG or a PNG sheet")
        _budget(*im.size, 1, 1)
        return im.convert("RGBA")


def load(source, *, member=None, timing=None, cell=None, count=None, pivot=None, ms=None, clip="idle"):
    """Read from a single file, a zip member, an asset library or an editable drawing."""
    source = Path(source)
    if timing is not None and (ms is not None or count is not None or cell is not None):
        raise ValueError("Use the timing file by itself. It supplies cell size, frame count and holds.")
    if timing is None and member is None and not isinstance(ms, list):
        return files.open_art(
            source, cell=cell, pivot=pivot, ms=100 if ms is None else ms, count=count, clip=clip
        )
    image = packed_image(source, member)
    if timing is not None:
        data = _companion(source, member, timing)
        ext = Path(timing).suffix.lower()
        if ext == ".json":
            return _json_atlas(data, image, clip, pivot)
        if ext not in (".ase", ".aseprite"):
            raise ValueError("Use an Aseprite timing file or an exported JSON atlas")
        cell, ms = _ase(data)
    holds = ms if isinstance(ms, list) else None
    w, h = point(cell or image.size)
    if min(w, h) < 1 or image.width % w or image.height % h:
        raise ValueError(f"Sheet {image.size} does not divide into {w} × {h} cels")
    cols = image.width // w
    maximum = cols * (image.height // h)
    n = integer(maximum if count is None else count, 1, maximum, label="cel count")
    if holds is not None and len(holds) != n:
        raise ValueError(f"Found {len(holds)} holds for {n} cells. Check the sheet layout.")
    doc = Drawing(w, h, count=n, pivot=pivot, clip=clip, ms=100 if holds is not None or ms is None else ms)
    for i, frame in enumerate(doc.frames):
        x, y = i % cols * w, i // cols * h
        doc.layers[0].images[i].paste(image.crop((x, y, x + w, y + h)))
        if holds is not None:
            frame.ms = integer(holds[i], 1, 600000, label="hold (ms)")
    return doc
