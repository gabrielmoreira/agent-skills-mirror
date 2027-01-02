"""Put editable effects around existing art without retiming its motion or marks."""

from __future__ import annotations

from bisect import bisect_right

from .brush import integer
from .drawing import Drawing, Exposure, _budget
from .vault import slug
from .vfx_catalog import canvas, changes, cue


def _mounts(source, effects, size, pad):
    if not isinstance(effects, list) or not 1 <= len(effects) <= 63:
        raise ValueError("Give a list of one or more effects, with room for two layers per cue")
    names = {layer.name for layer in source.layers}
    for i, effect in enumerate(effects):
        if isinstance(effect, str):
            effect = {"kind": effect}
        if not isinstance(effect, dict):
            raise ValueError("Use VFX names or objects")
        raw = dict(effect)
        start = integer(raw.pop("start_ms", 0), 0, 86400000, label="vfx start_ms")
        name = slug(raw.pop("name")) if "name" in raw else None
        socket = None
        if "socket" in raw:
            socket = slug(raw.pop("socket"))
            if "at" in raw:
                raise ValueError("Use a socket or a fixed position, not both")
            if any(socket not in frame.sockets for frame in source.frames):
                raise ValueError(f"Expected socket {socket} on every cel")
            raw.setdefault("lift", 0)
        raw.setdefault("at", [source.pivot[0] + pad, source.pivot[1] + pad])
        c = cue(raw, size, index=i)
        name = name or c["name"]
        for side in ("-back", "-front"):
            layer = slug(name + side)
            if layer in names:
                raise ValueError(f"Choose a distinct name for {name}. Layer {layer} already exists")
            names.add(layer)
        yield {**c, "start_ms": start, "name": name}, socket


def _timeline(source, mounts, duration):
    cuts = {0, duration}
    starts = [ms for ms, frame in source.timeline()]
    period = source.duration
    if source.count > 1 or source.frames[0].events:
        for base in range(0, duration, period):
            cuts.update(base + ms for ms in starts if base + ms < duration)
            if len(cuts) > 4097:
                raise ValueError("Render a shorter clip with at most 4096 cels")
            if not source.loop:
                break
    for c, socket in mounts:
        for ms in changes(c, 0, duration):
            cuts.add(ms)
            if len(cuts) > 4097:
                raise ValueError("Render a shorter clip with at most 4096 cels")
    boundaries = sorted(cuts)
    for a, b in zip(boundaries, boundaries[1:]):
        age = a % period if source.loop else a
        pose = bisect_right(starts, age) - 1
        yield a, b - a, pose, age == starts[pose]


def _padded(data, pad):
    return {k: (x + pad, y + pad, *rest) for k, (x, y, *rest) in data.items()}


def compose(source, effects, *, padding=0, duration_ms=None):
    """Keep paint, auxiliary maps and registration independent on a merged clock.

    A cue uses the source pivot, a named socket on every cel or an explicit
    padded-canvas position. Effect starts and frame boundaries split holds.
    A split never repeats a source event. Each effect gets its own two layers.
    """
    from .vfx import _index, _position, _sample, _silhouette

    if not isinstance(source, Drawing):
        raise ValueError("Compose on a Wet Pixels drawing")
    source.validate()
    pad = integer(padding, 0, 1024, label="VFX padding")
    size = canvas((source.width + 2 * pad, source.height + 2 * pad))
    mounts = list(_mounts(source, effects, size, pad))
    if duration_ms is None:
        duration_ms = (
            source.duration
            if source.count > 1
            else max(c["start_ms"] + c["duration_ms"] for c, _ in mounts)
        )
    duration = integer(duration_ms, 1, 600000, label="VFX take duration")
    holds = list(_timeline(source, mounts, duration))
    _budget(*size, len(holds), len(source.layers) + 2 * len(mounts))
    still = source.count == 1 and not source.frames[0].events
    repeat = (still or source.loop and duration % source.duration == 0) and all(
        c["loop"] and not c["start_ms"] and duration % c["duration_ms"] == 0 for c, _ in mounts
    )
    pivot = source.pivot[0] + pad, source.pivot[1] + pad
    doc = Drawing(
        *size, count=len(holds), palette=source.palette, pivot=pivot, clip=source.clip, loop=repeat
    )
    doc.layers.clear()
    backs = [doc.add_layer(c["name"] + "-back") for c, _ in mounts]
    art = [doc.add_layer(layer.name, layer.role) for layer in source.layers]
    fronts = [doc.add_layer(c["name"] + "-front") for c, _ in mounts]
    for i, (ms, hold, pose, first) in enumerate(holds):
        ref = source.frames[pose]
        marks = Exposure(
            ms=hold,
            sockets=_padded(ref.sockets, pad),
            contacts=_padded(ref.contacts, pad),
            boxes=_padded(ref.boxes, pad),
            events=list(ref.events) if first else [],
        )
        doc.frames[i] = marks
        for layer, original in zip(art, source.layers):
            layer.images[i].paste(original.images[pose], (pad, pad))
        mask = doc.flatten(i).getchannel("A")
        for (c, socket), back, front in zip(mounts, backs, fronts):
            index = _index(c, ms)
            if index is None:
                continue
            placed = {**c, "at": marks.sockets[socket]} if socket else c
            frame = _sample(placed, size, index, _position(placed), placed["at"][1], flip=c["flip"])
            _silhouette(frame, mask, c["flip"])
            back.images[i] = frame.back.image
            front.images[i] = frame.front.image
    doc.validate()
    return doc
