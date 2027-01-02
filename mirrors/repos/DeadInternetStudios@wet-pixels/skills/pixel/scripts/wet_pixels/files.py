"""Explicit project paths. Never import or execute a game's scripts on open."""

from __future__ import annotations

import os
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from .drawing import Drawing, read_png
from .brush import Brush, point


def require_new(path):
    path = Path(path)
    if path.is_symlink() or path.exists():
        raise FileExistsError(f"Choose a fresh output, {path} already exists")
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


@contextmanager
def publish(folder):
    """Build privately, then publish to a new directory."""
    folder = require_new(folder)
    with TemporaryDirectory(prefix=".wet-pixels-", dir=folder.parent) as tmp:
        stage = Path(tmp) / "drawing"
        stage.mkdir()
        yield stage
        require_new(folder)
        os.rename(stage, folder)


def save(doc, folder):
    with publish(folder) as output:
        doc.save(output)


def open_art(source, *, cell=None, pivot=None, ms=100, clip="idle", count=None):
    """Open a layered drawing directory, a static PNG or OpenRaster stack, or slice a PNG atlas."""
    path = Path(source)
    if path.is_dir():
        if cell or count is not None:
            raise ValueError("Only slice a PNG")
        return Drawing.load(path)
    if path.suffix.lower() == ".ora":
        if cell or count is not None:
            raise ValueError("Only slice a PNG")
        from .exchange import open_stack

        return open_stack(path, pivot=pivot, clip=clip, ms=ms)
    im = read_png(path)
    w, h = point(cell or im.size)
    if min(w, h) < 1 or im.width % w or im.height % h:
        raise ValueError(f"{im.width} × {im.height} does not divide into {w} × {h} cels")
    cols = im.width // w
    maximum = cols * (im.height // h)
    if count is None:
        count = maximum
    if type(count) is not int or not 1 <= count <= maximum:
        raise ValueError(f"Pick 1 to {maximum} cells")
    doc = Drawing(w, h, count=count, pivot=pivot, clip=clip, ms=ms)
    for i, frame in enumerate(doc.layers[0].images):
        x, y = (i % cols) * w, (i // cols) * h
        frame.paste(im.crop((x, y, x + w, y + h)))
    return doc


def anchor(doc, frame, pin):
    """Native coordinates for a named landmark, the pivot or the top-left corner."""
    cue = doc.frames[doc.index(frame)]
    if pin is None:
        return (0, 0)
    if pin == "@pivot":
        return doc.pivot
    if not isinstance(pin, str) or not pin:
        raise ValueError("Choose a socket, contact:name or @pivot")
    p = (
        cue.contacts.get(pin[8:])
        if pin.startswith("contact:")
        else cue.sockets.get(pin, cue.contacts.get(pin))
    )
    if p is None:
        raise ValueError(f"No {pin!r} on cel {frame}")
    return tuple(p)


def _region(doc, frame, region, pin):
    if pin is None:
        return region
    if not region:
        raise ValueError("Supply --region X Y W H as offsets from the pin")
    x, y, w, h = region
    u, v = anchor(doc, frame, pin)
    return x + u, y + v, w, h


def read_stack(doc, *, frame=0, region=None, pin=None):
    """Match the visible pixels to their paint layers without flattening any source."""
    from .stack import paint_stack

    box = _region(doc, frame, region, pin) or (0, 0, *doc.size)
    view = Brush(doc.flatten(frame), doc.palette).grid(*box)
    view.pop("before")
    planes = [(layer.name, layer.images[frame]) for layer in doc.layers if layer.role == "paint"]
    return {"frame": frame, "visible": view, "stack": paint_stack(planes, box)}


def read_grid(doc, *, layer=None, frame=0, region=None, pin=None):
    if layer is None:
        if doc.has("ink"):
            layer = "ink"
        elif len(doc.layers) == 1:
            layer = doc.layers[0].name
        else:
            raise ValueError("Choose --layer from " + ", ".join(item.name for item in doc.layers))
    patch = doc.cel(layer, frame).grid(*(_region(doc, frame, region, pin) or ()))
    return {"layer": layer, "frame": frame, **patch}


def apply_grids(doc, patches):
    """Produce a private branch. If a patch fails the original stays intact."""
    from copy import deepcopy

    out = deepcopy(doc)
    if isinstance(patches, dict):
        patches = [patches]
    if not isinstance(patches, list) or not patches:
        raise ValueError("Need a patch or list of patches")
    for p in patches:
        if not isinstance(p, dict):
            raise ValueError("Malformed patch")
        if "stack" in p or "visible" in p:
            raise ValueError("A stack is read-only. Read the paint with --layer to edit it.")
        out.cel(p["layer"], p["frame"]).patch(p)
    return out
