"""Proof a handful of pigment edits against a finished relief landscape.

Only the paired atlas pages with changes are re-encoded. The camera, lights,
timelines, and unedited colour addresses are inherited from the master. Work
on a new path so the artist can switch between two proofs at any moment.
"""

from __future__ import annotations

from copy import copy
from dataclasses import dataclass
from io import BytesIO

from PIL import Image

from .drawing import Drawing
from .enamel import imprint
from .folio import FolioReader, FolioWriter
from .landscape import Medium, relief
from .plaster import press
from .overlay import _index, _palette
from .pigment import Pigments
from .vault import canonical


@dataclass(frozen=True)
class Edit:
    """Registered before and after drawings. Medium is for newly painted pixels."""

    before: Drawing
    after: Drawing
    medium: Medium = Medium.FIGURE


def _bounds(image):
    return image.getchannel("A").getbbox() or (0, 0, 1, 1)


def _subset(doc, slots):
    # pick_up reads its argument and creates fresh plates. Avoid copying
    # or indexing hundreds of unaffected exposures for a single stroke.
    subset = copy(doc)
    subset.frames = [doc.frames[i] for i in slots]
    subset.layers = [copy(layer) for layer in doc.layers]
    for layer in subset.layers:
        layer.images = [layer.images[i] for i in slots]
    return subset


def _frames(edits, meta, pigments, page_count):
    seen = set()
    by_page = {}
    for edit in edits:
        if not isinstance(edit, Edit):
            raise ValueError("Provide before and after drawings")
        old, new = edit.before, edit.after
        if not isinstance(old, Drawing) or not isinstance(new, Drawing):
            raise ValueError("Provide before and after drawings")
        old.validate()
        new.validate()
        key = old.clip
        if key in seen or key not in meta.get("toned", ()):
            raise ValueError(f"Expected a single edit for an existing toned clip, got {key!r}")
        seen.add(key)
        if canonical(old.info()) != canonical(new.info()):
            raise ValueError(f"Keep the original registration and timing for {key}")
        rows = meta["clips"][key]
        if len(rows) != old.count:
            raise ValueError(f"Wrong number of cels for {key}")
        medium = Medium(edit.medium)
        layers = {layer.name for layer in old.layers}
        if layers - {"ink", "shadow", "day", "marks", "response", "enamel", "plaster"}:
            raise ValueError("Only keyed paint and its masks can be edited in a proof")
        slots = []
        for i, row in enumerate(rows):
            if (
                not isinstance(row, list)
                or len(row) != 8
                or any(type(v) is not int for v in row)
                or not 0 <= row[0] < page_count
                or row[7] != old.frames[i].ms
            ):
                raise ValueError(f"Invalid atlas record or changed timing at {key}/{i}")
            for old_layer, new_layer in zip(old.layers, new.layers, strict=True):
                old_image, new_image = old_layer.images[i], new_layer.images[i]
                if old_layer.name == "marks":
                    # pick_up regenerates the pigment address and takes coverage from ink.
                    old_image, new_image = old_image.getchannel("B"), new_image.getchannel("B")
                if old_image.tobytes() != new_image.tobytes():
                    slots.append(i)
                    break
        if not slots:
            continue
        references = pigments.pick_up(_subset(old, slots))
        revised = pigments.pick_up(_subset(new, slots))
        for i, a, b in zip(slots, references, revised, strict=True):
            row = rows[i]
            by_page.setdefault(row[0], []).append(
                (
                    key,
                    i,
                    row,
                    old.pivot,
                    medium,
                    a,
                    b,
                    old.layer("enamel").images[i] if "enamel" in layers else None,
                    new.layer("enamel").images[i] if "enamel" in layers else None,
                    old.layer("plaster").images[i] if "plaster" in layers else None,
                    new.layer("plaster").images[i] if "plaster" in layers else None,
                )
            )
    return by_page


def _read(reader, at):
    with Image.open(BytesIO(reader.read_png(at)), formats=("PNG",)) as image:
        if image.mode != "RGBA" or image.n_frames != 1:
            raise ValueError("Expected RGBA atlas pages")
        return image.copy()


def _same_marks(actual, reference):
    import numpy as np

    x = np.asarray(actual)
    y = np.asarray(reference)
    a = x[..., 3]
    live = a > 0
    return np.array_equal(a, y[..., 3]) and np.array_equal(x[live], y[live])


def _change(paint, data, change, pigments, spill):
    import numpy as np

    key, i, row, pivot, medium, before, after, old_film, new_film, old_guide, new_guide = change
    page, x, y, w, h, px, py, hold = row
    location = x, y, x + w, y + h
    if min(x, y) < 0 or min(w, h) < 1 or x + w > paint.width or y + h > paint.height:
        raise ValueError(f"Atlas rectangle out of bounds at {key}/{i}")
    box = _bounds(before)
    ox, oy = pivot
    if box != (ox - px, oy - py, ox - px + w, oy - py + h) or not _same_marks(
        paint.crop(location), before.crop(box)
    ):
        raise ValueError(f"Reference does not match the master at {key}/{i}")
    previous = data.crop(location)
    raw = np.asarray(previous)
    # Recover the material identity of every existing pixel including
    # metal, glass and flame. Enamel can be peeled off to the base coat.
    codes = raw[..., 2] >> 4
    old_metal = False
    if old_film is not None:
        coated = np.asarray(old_film.crop(box))[..., 3] >= 128
        opaque = coated & (raw[..., 3] == 255)
        old_metal = medium == Medium.FIGURE and np.any(opaque) and np.all(codes[opaque] == Medium.METAL)
        codes[coated] = medium
        if not old_metal:
            surface_codes = raw[..., 2] // 16
            codes[opaque & (surface_codes == Medium.FIGURE)] = Medium.FIGURE
            if medium == Medium.FIGURE:
                codes[opaque & (surface_codes == Medium.METAL)] = Medium.METAL
    mask = Image.new("L", before.size)
    mask.paste(Image.fromarray(codes), box)

    def surface(image, rect, film, guide):
        daylight = pigments.decode(image.crop(rect), 2)
        out = relief(daylight, oy - rect[1], medium, mask.crop(rect))
        if guide is not None:
            out = press(out, guide.crop(rect))
        if film is not None:
            out = imprint(out, film.crop(rect), metal_only=old_metal)
        return out

    if surface(before, box, old_film, old_guide).tobytes() != previous.tobytes():
        raise ValueError(f"Relief changed at {key}/{i}")
    rect = _bounds(after)
    im = after.crop(rect)
    coat = surface(after, rect, new_film, new_guide)
    paint.paste((0, 0, 0, 0), location)
    data.paste((0, 0, 0, 0), location)
    row[3:7] = [im.width, im.height, ox - rect[0], oy - rect[1]]
    if im.width <= w and im.height <= h:
        paint.paste(im, (x, y))
        data.paste(coat, (x, y))
    else:
        spill.append((row, im, coat))


def _overflow(spill, page, count, writer):
    # Growing a silhouette should not move the untouched cells on its
    # former page. Allocate any overflow on fresh paired shelves.
    if not spill:
        return
    size = max(page, 2 + max(max(im.size) for _, im, _ in spill))
    if size > 4096:
        raise ValueError("The new silhouette exceeds a landscape page")

    def emit():
        bounds = (0, 0, size, bottom)
        writer.add(f"paint/{count}", ink.crop(bounds), {})
        writer.add(f"map/{count}", data.crop(bounds), {})

    x = y = bottom = 0
    ink = Image.new("RGBA", (size, size))
    data = Image.new("RGBA", (size, size))
    for row, im, coat in sorted(spill, key=lambda item: (-item[1].height, -item[1].width)):
        if x + im.width + 2 > size:
            x, y = 0, bottom
        if y + im.height + 2 > size:
            emit()
            x = y = bottom = 0
            count += 1
            ink = Image.new("RGBA", (size, size))
            data = Image.new("RGBA", (size, size))
        ink.paste(im, (x + 1, y + 1))
        data.paste(coat, (x + 1, y + 1))
        row[:3] = [count, x + 1, y + 1]
        x += im.width + 2
        bottom = max(bottom, y + im.height + 2)
    emit()


def retake(base, target, *edits):
    """Write the selected changes to a new local bank, returning the edited pose count.

    Each edited frame must still match its original colour keys, control,
    registration and surface. The source and destination drawings themselves
    must share all timing, layer names, events, contacts and pivots.
    """
    if not edits:
        raise ValueError("Provide at least one drawing edit")
    with FolioReader(base) as bank, FolioWriter(target) as writer:
        entries = bank.entries
        meta, pages = _index(entries)
        slots = {entry["key"]: i for i, entry in enumerate(entries)}
        if "plate/varnish" not in slots:
            raise ValueError("Edits need a bank with light-keyed paint")
        pigments = Pigments()
        table = slots["plate/varnish"]
        _palette(bank, table, pigments, base=True)
        started = len(pigments)
        changes = _frames(edits, meta, pigments, pages)
        spill = []
        page_size = max(entries[slots[f"paint/{i}"]]["width"] for i in range(pages))
        for j, entry in enumerate(entries[:-1]):
            name = entry["key"]
            if name.startswith(("paint/", "map/")):
                kind, number = name.split("/")
                page = int(number)
                if page in changes:
                    if kind == "map":
                        continue
                    paint = _read(bank, j)
                    map_slot = slots[f"map/{page}"]
                    data = _read(bank, map_slot)
                    for change in changes[page]:
                        _change(paint, data, change, pigments, spill)
                    writer.add(name, paint, entry["meta"])
                    writer.add(f"map/{page}", data, entries[map_slot]["meta"])
                    continue
            if j == table and len(pigments) != started:
                writer.add(name, pigments.texture(), entry["meta"])
            else:
                writer.copy_from(bank, j)
        _overflow(spill, page_size, pages, writer)
        writer.copy_from(bank, len(entries) - 1, metadata=meta)
    return sum(map(len, changes.values()))
