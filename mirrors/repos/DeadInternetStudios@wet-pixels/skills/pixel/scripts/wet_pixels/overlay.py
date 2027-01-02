"""Add new drawings to a painted landscape without baking its art again.

Use for alternate proofs. Leave the master bank and its packed addresses
alone. Only the new exposures can need a change of pigment numbers.
"""

from __future__ import annotations

from io import BytesIO

from PIL import Image

from .folio import FolioReader, FolioWriter
from .pigment import Pigments


def _palette(bank, i, paints, *, base=False):
    with Image.open(BytesIO(bank.read_png(i)), formats=("PNG",)) as table:
        if table.mode != "RGBA" or table.width != 1024 or not 1 <= table.height <= 256:
            raise ValueError("Invalid varnish table shape")
        pixels = table.load()
        indices = [0]
        for j in range(256 * table.height):
            group = tuple(pixels[(j & 255) + 256 * k, j >> 8] for k in range(4))
            if all(px == (0, 0, 0, 0) for px in group) and j > 0:
                continue
            if any(px[3] != 255 for px in group):
                raise ValueError("Incomplete varnish row")
            if j == 0:
                if any(px[:3] != (0, 0, 0) for px in group):
                    raise ValueError("Expected the blank pigment first")
                continue
            if j != len(indices):
                raise ValueError("Gap in varnish table")
            shadow, low, day, response = [px[:3] for px in group]
            target = paints.mix(shadow, low, day, light=response[0], gloss=response[1], motion=response[2])
            if base and target.address != j:
                raise ValueError("Nonunique master pigment address")
            indices.append(target.address)
        return indices


def _index(rows):
    if not rows or rows[-1]["key"] != "layout":
        raise ValueError("The last entry must be a landscape layout")
    manifest = rows[-1]["meta"]
    clips = manifest.get("clips")
    if manifest.get("version") != 1 or not clips or not isinstance(clips, dict):
        raise ValueError("Unrecognized landscape")
    paired = {}
    counts = {"paint": 0, "map": 0}
    for i, rec in enumerate(rows[:-1]):
        name = rec["key"]
        if name.startswith("plate/"):
            continue
        side, _, number = name.partition("/")
        if side not in ("paint", "map") or not number.isdigit() or number != str(int(number)):
            raise ValueError("Malformed atlas page name")
        page = int(number)
        if page != counts[side]:
            raise ValueError("Atlas pages must be in order")
        counts[side] += 1
        linked = paired.setdefault(page, {})
        linked[side] = (rec["width"], rec["height"])
    count = len(paired)
    if not count or set(paired) != set(range(count)):
        raise ValueError("Nonconsecutive atlas pages")
    if any(v.get("paint") != v.get("map") for v in paired.values()):
        raise ValueError("Need one equal-sized relief map per paint page")
    toned = manifest.get("toned", [])
    if not isinstance(toned, list) or not set(toned) <= clips.keys() or len(set(toned)) != len(toned):
        raise ValueError("Check toned clip names")
    if toned and not any(r["key"] == "plate/varnish" for r in rows):
        raise ValueError("Missing varnish table")
    return manifest, count


def _translated(bank, index, boxes, indices):
    import numpy as np

    with Image.open(BytesIO(bank.read_png(index)), formats=("PNG",)) as image:
        if image.mode != "RGBA":
            raise ValueError("Paint pages must be RGBA")
        page = np.array(image)
    table = np.asarray(indices, dtype=np.uint16)
    occupied = np.zeros(page.shape[:2], dtype=bool)
    for x, y, w, h, keyed in boxes:
        used = occupied[y : y + h, x : x + w]
        if x < 0 or y < 0 or w < 1 or h < 1 or used.shape != (h, w) or used.any():
            raise ValueError("Invalid or overlapping pigment boxes")
        used[:] = True
        if not keyed:
            continue
        rect = page[y : y + h, x : x + w]
        pos = rect[:, :, 0].astype(np.uint16) + 256 * rect[:, :, 1].astype(np.uint16)
        if pos.max() >= len(table) or ((pos == 0) & (rect[:, :, 3] != 0)).any():
            raise ValueError("Unregistered pigment in addition")
        selected = table[pos]
        rect[:, :, 0] = selected & 255
        rect[:, :, 1] = selected >> 8
    return Image.fromarray(page)


def combine(base, extra, target, *, layout):
    """Join two distinct relief banks, with a caller-provided full scene.

    Paths for base and extra are opened read-only. Target must be a new
    path. Clip keys and plate names other than varnish must be disjoint.
    Preserves cell pivots, timing, material, control and partial coverage.
    The caller owns scene semantics such as lights, effects and z order.
    """
    if not isinstance(layout, dict):
        raise ValueError("Provide the complete destination scene")
    with FolioReader(base) as original, FolioReader(extra) as added:
        rows, more = original.entries, added.entries
        main, n = _index(rows)
        delta, m = _index(more)
        clips = main["clips"]
        if set(clips).intersection(delta["clips"]):
            raise ValueError("Duplicate clip key")
        tables = Pigments()
        lookup = None
        original_table = None
        base_count = None
        for reader, entries, master in ((original, rows, True), (added, more, False)):
            for i, entry in enumerate(entries):
                if entry["key"] == "plate/varnish":
                    lookup = _palette(reader, i, tables, base=master)
                    if master:
                        original_table = i
                        base_count = len(tables)
        boxes = {}
        keyed_pages = set()
        toned = set(delta.get("toned", []))
        for name, frames in delta["clips"].items():
            if not isinstance(frames, list) or not frames:
                raise ValueError("Empty clip")
            for row in frames:
                if not isinstance(row, list) or len(row) != 8 or not all(type(v) is int for v in row):
                    raise ValueError("Malformed atlas cell")
                page, x, y, w, h, _, _, _ = row
                if not 0 <= page < m:
                    raise ValueError("Unknown paint page")
                row[0] += n
                boxes.setdefault(page, []).append((x, y, w, h, name in toned))
                if name in toned:
                    keyed_pages.add(page)
            clips[name] = frames
        active = main.get("toned", []) + delta.get("toned", [])
        if active:
            main["toned"] = active
        main["scene"] = layout
        with FolioWriter(target) as out:
            for i, entry in enumerate(rows[:-1]):
                if entry["key"] != "plate/varnish":
                    out.copy_from(original, i)
            for i, entry in enumerate(more[:-1]):
                name = entry["key"]
                if name == "plate/varnish":
                    continue
                if not name.startswith("plate/"):
                    kind, number = name.split("/")
                    page = int(number)
                    name = f"{kind}/{page + n}"
                    if kind == "paint" and page in keyed_pages:
                        out.add(name, _translated(added, i, boxes[page], lookup), entry["meta"])
                        continue
                out.copy_from(added, i, key=name)
            if original_table is not None and len(tables) == base_count:
                out.copy_from(original, original_table)
            elif lookup is not None:
                out.add("plate/varnish", tables.texture(), {})
            out.copy_from(original, len(rows) - 1, metadata=main)
