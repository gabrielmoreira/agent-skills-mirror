"""One sparse retouch layer. Transparent replacements are intentional erasures.

A stamp records the exact colour under the edit. A new basis must still agree
there or the artist gets a conflict sheet. No attempt is made to warp pixels
across a change of pose.
"""

from __future__ import annotations

from copy import deepcopy

from PIL import Image, ImageChops

from .brush import hex_color, rgba, point
from .drawing import Drawing
from .vault import canonical


def _layout(doc):
    return {
        "size": list(doc.size),
        "pivot": list(doc.pivot),
        "clip": doc.clip,
        "frames": [f.ms for f in doc.frames],
        "layers": [[layer.name, layer.role] for layer in doc.layers],
    }


def difference(a, b):
    if a.size != b.size or a.mode != "RGBA" or b.mode != "RGBA":
        raise ValueError("Compare equal-sized RGBA cels")
    r, g, b, alpha = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), ImageChops.lighter(b, alpha)).point(
        [0] + [255] * 255
    )


def make(base: Drawing, done: Drawing):
    if canonical(base.info()) != canonical(done.info()):
        raise ValueError("A retouch changes pixels only. Keep the timeline and layer names aligned.")
    done.validate()
    edits = []
    for src, dst in zip(base.layers, done.layers):
        for i, (before, after) in enumerate(zip(src.images, dst.images)):
            mask = difference(before, after)
            box = mask.getbbox()
            if box is None:
                continue
            pixels = []
            for y in range(box[1], box[3]):
                for x in range(box[0], box[2]):
                    if mask.getpixel((x, y)):
                        pixels.append(
                            [x, y, hex_color(before.getpixel((x, y))), hex_color(after.getpixel((x, y)))]
                        )
            edits.append({"frame": i, "layer": src.name, "pixels": pixels})
    return {"schema": 1, "layout": _layout(base), "source": base.fingerprint(), "edits": edits}


def apply(base: Drawing, record):
    """Return a private candidate and a list of conflicts. Never change base."""
    if (
        not isinstance(record, dict)
        or type(record.get("schema")) is not int
        or record.get("schema") != 1
        or canonical(record.get("layout")) != canonical(_layout(base))
    ):
        raise ValueError("The clip layout or timing changed. Check registration and redraw the edits.")
    edits = record.get("edits")
    if not isinstance(edits, list):
        raise ValueError("Retouch edits must be a list")
    out = deepcopy(base)
    conflicts = []
    seen = set()
    for edit in edits:
        if not isinstance(edit, dict):
            raise ValueError("Expected a retouch edit object")
        name, i = edit.get("layer"), edit.get("frame")
        pixels = edit.get("pixels")
        if not isinstance(pixels, list):
            raise ValueError("Retouch pixels must be a list")
        cel = out.cel(name, i)
        for pixel in pixels:
            if not isinstance(pixel, (list, tuple)) or len(pixel) != 4:
                raise ValueError("Retouch pixels are [x, y, before, after]")
            x, y, was, chosen = pixel
            p = point((x, y))
            location = (name, i, *p)
            if location in seen:
                raise ValueError("Duplicate retouch location")
            seen.add(location)
            current = cel.at(*p)
            if current not in (rgba(was), rgba(chosen)):
                conflicts.append(
                    {
                        "frame": i,
                        "layer": name,
                        "at": list(p),
                        "under": was,
                        "new": hex_color(current),
                        "artist": chosen,
                    }
                )
            cel.dot(chosen, p)
    return out, conflicts


def conflict_sheet(base, candidate, conflicts):
    """One row per affected cel. New source, edited candidate, and disputed sites."""
    groups = {}
    for c in conflicts:
        groups.setdefault((c["frame"], c["layer"]), []).append(tuple(c["at"]))
    groups = list(groups.items())[:24]
    w, h = base.size
    scale = max(1, min(5, 1440 // (3 * w + 8), 2048 // max(1, len(groups) * (h + 2))))
    sheet = Image.new("RGBA", (3 * w + 8, len(groups) * (h + 2)), "#242234")
    for j, ((i, layer), points) in enumerate(groups):
        plain = base.cel(layer, i).image
        retouched = candidate.cel(layer, i).image
        problem = Image.new("RGBA", base.size, "#111627")
        problem.paste("#696477", (0, 0, w, h), plain.getchannel("A"))
        for pos in points:
            problem.putpixel(pos, (255, 115, 74, 255))
        for k, im in enumerate([plain, retouched, problem]):
            sheet.alpha_composite(im, (1 + (w + 3) * k, j * (h + 2) + 1))
    return sheet.resize((sheet.width * scale, sheet.height * scale), Image.Resampling.NEAREST)
