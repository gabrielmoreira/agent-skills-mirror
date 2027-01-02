"""Prepare editable Aseprite files, registered PNG sheets and scene-independent timing."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from io import BytesIO
from math import ceil

from PIL import Image

from .ase_data import Aseprite, Frame, Layer, Tag
from .ase_save import encode_aseprite
from .drawing import Drawing, PIXEL_BUDGET


@dataclass(frozen=True)
class Proof:
    png: bytes
    aseprite: bytes
    index: dict


def _fit(count, w, h, columns):
    if columns is not None and (type(columns) is not int or not 1 <= columns <= count):
        raise ValueError("Choose a column count between one and the frame count")
    choices = range(1, min(8192 // w, count) + 1) if columns is None else [columns]
    valid = [
        n
        for n in choices
        if max(n * w, ceil(count / n) * h) <= 8192 and n * w * ceil(count / n) * h <= 16 * 1024 * 1024
    ]
    if not valid:
        raise ValueError("Split the drawings into smaller volumes")
    n = min(valid, key=lambda c: (max(c * w, ceil(count / c) * h), c * ceil(count / c)))
    return n, ceil(count / n)


def proof(drawings, *, columns=None) -> Proof:
    """Bind registered clips in drawing order, one Aseprite tag per clip.

    Inputs share a canvas, pivot and set of named layers. Paint layers are
    visible, all others remain editable but hidden. Frame events, contacts and
    sockets live in the returned JSON-ready index. No files are written.
    """
    volumes = [drawings] if isinstance(drawings, Drawing) else list(drawings)
    if not volumes or any(not isinstance(d, Drawing) for d in volumes):
        raise ValueError("Supply at least one Wet Pixels drawing")
    first = volumes[0]
    for d in volumes:
        d.validate()
        if d.size != first.size or d.pivot != first.pivot:
            raise ValueError("Register each clip on the same canvas and pivot")
        if [(p.name, p.role) for p in d.layers] != [(p.name, p.role) for p in first.layers]:
            raise ValueError("Keep the layer order, names and roles across clips")
    if len(set(d.clip for d in volumes)) != len(volumes):
        raise ValueError("Give each clip its own name")
    w, h = first.size
    count = sum(d.count for d in volumes)
    if count > 65535 or any(f.ms > 65535 for d in volumes for f in d.frames):
        raise ValueError("Aseprite frame count and holds cannot exceed 65535")
    cols, rows = _fit(count, w, h, columns)
    extent = cols * w, rows * h
    if extent[0] * extent[1] * len(first.layers) > PIXEL_BUDGET:
        raise ValueError("Split the layers into smaller volumes")
    layers = tuple(
        Layer(i, p.name, "image", 0, None, 255, 0, 3 if p.role == "paint" else 2, None)
        for i, p in enumerate(first.layers)
    )
    plates = {i: Image.new("RGBA", extent) for i in range(len(layers))}
    flat = Image.new("RGBA", extent)
    frames = []
    tags = []
    clips = []
    for d in volumes:
        start = len(frames)
        end = start + d.count - 1
        tags.append(Tag(d.clip, start, end, "forward", 0 if d.loop else 1))
        offsets = []
        for j, (at, f) in enumerate(d.timeline()):
            x, y = len(frames) % cols * w, len(frames) // cols * h
            offsets.append(dict(rect=[x, y, w, h], at_ms=at, **asdict(f)))
            for layer in layers:
                plates[layer.index].paste(d.layers[layer.index].images[j], (x, y))
            flat.paste(d.flatten(j), (x, y))
            frames.append(Frame(f.ms, (), None))
        clips.append(
            dict(
                clip=d.clip, first=start, count=d.count, loop=d.loop, duration_ms=d.duration, frames=offsets
            )
        )
    with BytesIO() as data:
        flat.save(data, format="PNG")
        png = data.getvalue()
    doc = Aseprite(w, h, 32, 0, 1, tuple(frames), layers, tuple(tags), ())
    encoded = encode_aseprite(doc, plates, columns=cols, scale=1, grid=(0, 0, w, h))
    index = dict(
        format="wet_pixels.press.v1",
        size=list(first.size),
        pivot=list(first.pivot),
        columns=cols,
        rows=rows,
        layers=[dict(name=p.name, role=p.role) for p in first.layers],
        clips=clips,
    )
    return Proof(png, encoded, index)
