"""Compile lossless paint, tangent normals and per-ink surface properties in lockstep."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

from . import sheet_input, stage_fabric
from .brush import rgba
from .drawing import Drawing

# RGB are specular strength, self-emission and susceptibility to water.
MATERIALS = {
    "cloth": (32, 0, 130),
    "skin": (43, 0, 150),
    "wood": (58, 0, 191),
    "stone": (72, 0, 237),
    "metal": (214, 0, 150),
    "glass": (243, 0, 213),
    "light": (36, 255, 0),
    "matte": (0, 0, 0),
}
PAINT_KEYS = {
    "source",
    "member",
    "timing",
    "cell",
    "count",
    "ms",
    "pivot",
    "color",
    "material",
    "normal",
    "response",
    "relief",
    "inks",
    "swap",
    "credit",
    "license",
}
MAX_AREA = 4096 * 4096
_CUTOUT = (0,) * 128 + (255,) * 128


def cutout(image):
    """Match the shader's alpha >= 0.5 for geometry, keeping the source RGBA untouched."""
    alpha = image if image.mode == "L" else image.getchannel("A")
    return alpha.point(_CUTOUT)


def number(value, low, high, label):
    if type(value) not in (int, float) or not low <= value <= high:
        raise ValueError(f"{label} must be a number in [{low}, {high}]")
    return float(value)


def opaque(value):
    rgb = rgba(value)
    if rgb[3] != 255:
        raise ValueError("Use #RRGGBB for solid surfaces, lights and palette keys")
    return rgb[:3]


def props(value):
    if isinstance(value, str) and value in MATERIALS:
        return MATERIALS[value]
    if isinstance(value, list) and len(value) == 3:
        return tuple(round(255 * number(c, 0, 1, "material channel")) for c in value)
    raise ValueError(f"Choose a material ({', '.join(MATERIALS)}) or [shine, emission, wet response]")


def _mapping(spec, key, convert):
    table = spec.get(key, {})
    if not isinstance(table, dict):
        raise ValueError(f"{key} must map #RRGGBB to a new value")
    return {opaque(k): convert(v) for k, v in table.items()}


def _slope(src, a, relief, tile):
    """A bevel limited to one contour cell. Keep a flat interior unless texture was requested."""

    # Repeat only the border of an adjacent tile. A sprite sees transparent space, never the next cel.
    def pad(im):
        w, h = im.size
        dst = Image.new("L", (w + 2, h + 2))
        dst.paste(im, (1, 1))
        if tile:
            dst.paste(im.crop((w - 1, 0, w, h)), (0, 1))
            dst.paste(im.crop((0, 0, 1, h)), (w + 1, 1))
            dst.paste(dst.crop((0, h, w + 2, h + 1)), (0, 0))
            dst.paste(dst.crop((0, 1, w + 2, 2)), (0, h + 1))
        return dst

    def gradient(im, horizontal):
        kernel = (-1, 0, 1, -2, 0, 2, -1, 0, 1) if horizontal else (-1, -2, -1, 0, 0, 0, 1, 2, 1)
        # Pillow applies kernels bottom to top. Positive green points towards the top edge.
        field = im.filter(ImageFilter.Kernel((3, 3), kernel, scale=-11, offset=128))
        return field.crop((1, 1, im.width - 1, im.height - 1))

    edge = pad(a)
    shade = pad(ImageChops.multiply(src.convert("L"), a)) if relief else None

    def plane(x):
        n = gradient(edge, x)
        if shade is not None:
            v = gradient(shade, x).point(lambda t: 128 + relief * (t - 128))
            n = ImageChops.add(n, v, offset=-128)
        return n

    return Image.merge("RGB", (plane(True), plane(False), Image.new("L", a.size, 255)))


def _load_map(base, path, doc, role, original):
    if path is None:
        if any(layer.role == role for layer in doc.layers):
            return [doc.flatten(i, role) for i in range(doc.count)]
        return None
    if isinstance(path, dict):
        if set(path) - {"source", "member"} or not path.get("source"):
            raise ValueError(f"Use a local file or a source and member for {role}")
        source, member = base / path["source"], path.get("member")
    else:
        source, member = base / path, None
    image = sheet_input.packed_image(source, member)
    w, h = doc.size
    if image.size == (w, h):
        return [image] * doc.count
    if original.get("timing") and str(original["timing"]).lower().endswith(".json"):
        timing = original["timing"]
        if "member" not in original:
            timing = base / timing
        payload = sheet_input._companion(base / original["source"], original.get("member"), timing)
        return sheet_input._json_atlas(payload, image, "map", doc.pivot).layers[0].images
    if image.width % w or image.height % h or image.width // w * (image.height // h) < doc.count:
        raise ValueError(f"{role} needs a {w} × {h} cell or a matching row-major sheet")
    cols = image.width // w
    return [
        image.crop(((i % cols) * w, (i // cols) * h, (i % cols + 1) * w, (i // cols + 1) * h))
        for i in range(doc.count)
    ]


def _source(base, spec):
    if "source" in spec:
        if "color" in spec:
            raise ValueError("Choose source or color for a surface")
        kwargs = {k: spec[k] for k in ("member", "cell", "count", "pivot", "ms", "timing") if k in spec}
        if "timing" in kwargs and "member" not in kwargs:
            kwargs["timing"] = base / kwargs["timing"]
        return sheet_input.load(base / spec["source"], **kwargs)
    if "color" not in spec or any(k in spec for k in ("member", "cell", "count", "pivot", "ms", "timing")):
        raise ValueError("Choose a PNG, drawing or solid color")
    doc = Drawing(1, 1)
    doc.layers[0].images[0].putpixel((0, 0), (*opaque(spec["color"]), 255))
    return doc


def infer_contact(spec):
    """Only unregistered PNGs and pack members use the last visible row as a baseline."""
    return "pivot" not in spec and (
        "member" in spec or Path(spec.get("source", "")).suffix.lower() == ".png"
    )


def _recolor(cel, field, ink, swap):
    if ink or swap:
        pixels = cel.load()
        data = field.load()
        for y in range(cel.height):
            for x in range(cel.width):
                c = pixels[x, y]
                rgb = c[:3]
                if rgb in ink:
                    data[x, y] = ink[rgb]
                if rgb in swap:
                    pixels[x, y] = (*swap[rgb], c[3])


def registration(hold, tile=False):
    frame = {"ms": hold.ms}
    if not tile:
        # Registration travels with its cel, including any marks outside the ink.
        for key in ("sockets", "contacts", "boxes"):
            marks = getattr(hold, key)
            if marks:
                frame[key] = {k: list(v) for k, v in marks.items()}
        if hold.events:
            frame["events"] = list(hold.events)
    return frame


def alignment(actions, margin=0):
    """Pad every action to the same contact, preserving registration outside the painted area."""
    pivot = [max(a["pivot"][i] for a in actions) for i in range(2)]
    cell = [pivot[i] + max(a["cell"][i] - a["pivot"][i] for a in actions) for i in range(2)]
    pivot[0] += margin
    cell[0] += 2 * margin
    return cell, pivot


def align_marks(action, pivot):
    dx, dy = (p - v for p, v in zip(pivot, action["pivot"]))
    for frame in action["frames"]:
        for key in ("sockets", "contacts", "boxes"):
            for pt in frame.get(key, {}).values():
                pt[0] += dx
                pt[1] += dy
    return dx, dy


class Atlas:
    """Pack every frame at native pitch. Three maps always share the very same rectangle."""

    def __init__(self, *, allow_stale=False):
        self.allow_stale = allow_stale
        self.tone = None
        self.warnings = []
        self.clear()

    def clear(self):
        if self.tone:
            self.tone.clear()
        self.items = []
        self.receipts = []
        self.area = 0
        self.parts = []
        self._shared = {}
        self.composed = False
        self.reasons = {}
        self.corrections = {}
        self.histories = {}
        self.skipped = []

    def add(self, base: Path, spec, *, tile=False, default="cloth", doc=None):
        doc = _source(base, spec) if doc is None else doc
        infer = not tile and infer_contact(spec)
        baseline = 0
        if tile and doc.count != 1:
            raise ValueError("Use one static texture per surface")
        self.area += doc.width * doc.height * doc.count
        if self.area > MAX_AREA or max(doc.size) > 4096:
            raise ValueError("Split this stage into smaller atlases (4096 × 4096 maximum)")
        ink = _mapping(spec, "inks", props)
        swap = _mapping(spec, "swap", opaque)
        kind = props(spec.get("material", default))
        relief = number(spec.get("relief", 0.48 if tile else 0), 0, 1, "relief")
        custom = _load_map(base, spec.get("normal"), doc, "normal", spec)
        response = _load_map(base, spec.get("response"), doc, "specular", spec)
        fabric = None
        fabric_maps = None
        if spec.get("fabric", False) is not False:
            fabric = stage_fabric.Fabric(spec["fabric"], doc)
            if fabric.mask is not None:
                fabric_maps = _load_map(base, fabric.mask, doc, "fabric", spec)
        frames = []
        paint = [layer for layer in doc.layers if layer.role == "paint"]
        for i, hold in enumerate(doc.frames):
            # A flat PNG can store RGB behind zero alpha. Preserve that data too.
            cel = paint[0].images[i].copy() if len(paint) == 1 else doc.flatten(i)
            if fabric:
                cloth = fabric.select(i, cel, fabric_maps)
            field = Image.new("RGB", cel.size, kind)
            if response is not None:
                field.paste(response[i].convert("RGB"), mask=response[i].getchannel("A"))
            _recolor(cel, field, ink, swap)
            mask = cutout(cel)
            if infer and (bounds := mask.getbbox()):
                baseline = max(baseline, bounds[3])
            normal = _slope(cel, mask, relief, tile)
            if custom is not None:
                normal.paste(custom[i].convert("RGB"), mask=custom[i].getchannel("A"))
            if fabric:
                normal = stage_fabric.pack(normal, cloth)
            frame = registration(hold, tile)
            self.items.append((frame, cel, normal, field))
            if self.tone:
                self.tone.add(cel, layers=paint, index=i)
            frames.append(frame)
        if infer:
            # One registration for the entire sheet. Per-cel cropping would cancel jumps.
            doc.pivot = doc.width // 2, baseline or doc.height
        self._receipt(spec, doc)
        result = {"cell": list(doc.size), "pivot": list(doc.pivot), "loop": doc.loop, "frames": frames}
        if fabric:
            result["fabric"] = fabric.settings
        return result

    def _receipt(self, spec, doc):
        if "source" in spec:
            # Paths and rights notes stay separate from the playable resources.
            note = {
                "name": spec["name"],
                "file": Path(spec["source"]).name,
                "fingerprint": doc.fingerprint(),
            }
            for k in ("member", "timing", "credit", "license"):
                if k in spec:
                    if not isinstance(spec[k], str):
                        raise ValueError(f"Expected text for {k}")
                    note[k] = Path(spec[k]).name if k == "timing" and "member" not in spec else spec[k]
            self.receipts.append(note)

    def add_parts(self, spec, doc, score, *, flattened=False):
        """Keep all three maps registered to each tight box. Only covered pixels own an address."""
        ink = _mapping(spec, "inks", props)
        swap = _mapping(spec, "swap", opaque)
        kind = props(spec.get("material", "cloth"))
        self.composed = True
        self._receipt(spec, doc)
        parts = []
        for i, part in enumerate(score.parts + [stamp.part for stamp in score.stamps]):
            cel = part.paint.copy()
            field = Image.new("RGB", cel.size, kind)
            _recolor(cel, field, ink, swap)
            record = {"name": part.name, "at": list(part.at)}
            if part.crop:
                record["crop"] = part.crop
            if i < len(score.parts):
                # Instances share the original layer only when paint and material still agree.
                # Stamps carry private edit provenance and stay separate.
                key = (
                    str(spec.get("source", "")),
                    spec.get("member"),
                    flattened,
                    part.name,
                    part.at,
                    part.crop,
                    cel.size,
                    cel.tobytes(),
                    field.tobytes(),
                )
                if key in self._shared:
                    parts.append(self._shared[key])
                    continue
                self._shared[key] = record
            self.area += cel.width * cel.height
            if self.area > MAX_AREA:
                raise ValueError("Split this stage into smaller atlases (4096 × 4096 maximum)")
            self.items.append((record, cel, Image.new("RGB", cel.size, (128, 128, 0)), field))
            if self.tone:
                if flattened:
                    self.tone.add(cel, layers=doc.layers, origin=part.at)
                else:
                    self.tone.add(cel, name=part.name)
            self.parts.append((record, part))
            parts.append(record)
        if not score.stamps:
            return {"parts": parts}
        stamps = parts[len(score.parts) :]
        for record, stamp in zip(stamps, score.stamps, strict=True):
            record.update(
                after_part=stamp.after_part, relative=stamp.relative, erase=stamp.erase, fix=stamp.fix
            )
        return {
            "parts": parts[: len(score.parts)],
            "stamps": stamps,
            "stamps_of": {str(k): v for k, v in score.stamps_of.items()},
        }

    def drop_stamp(self):
        """One shared two-texel water stamp, with the same addressing as any other part."""
        from .stage_parts import Part

        stamp = {"name": "@drop", "at": [0, 0]}
        paint = Image.new("RGBA", (1, 2), (174, 218, 246, 255))
        normal = Image.new("RGB", paint.size, (128, 128, 0))
        material = Image.new("RGB", paint.size, MATERIALS["glass"])
        self.area += 2
        if self.area > MAX_AREA:
            raise ValueError("No room for drops in the paint atlas")
        self.items.append((stamp, paint, normal, material))
        self.parts.append((stamp, Part("@drop", (0, 0), paint)))
        if self.tone:
            self.tone.add(paint, name="@drop")
        return stamp

    def _write_ident(self, root):
        from .stage_parts import write_ident

        image, rects = write_ident(
            [part for _, part in self.parts], [tuple(record["uv"]) for record, _ in self.parts]
        )
        for (record, _), rect in zip(self.parts, rects, strict=True):
            record["ident"] = list(rect)
        image.save(root / "ident.png")

    def align(self, start, actions, *, margin=0):
        """Pad cels around a shared pivot. Never stretch a pose to fit a different action."""
        cell, pivot = alignment(actions, margin)
        group = self.items[start:]
        area = (
            self.area + len(group) * cell[0] * cell[1] - sum(im.width * im.height for _, im, _, _ in group)
        )
        if area > MAX_AREA or max(cell) > 4096:
            raise ValueError("Aligned actions exceed the 4096 × 4096 atlas. Check their pivots.")
        self.area = area
        index = start
        for action in actions:
            dx, dy = align_marks(action, pivot)
            for frame in action["frames"]:
                if list(action["cell"]) != cell:
                    layers = []
                    for image, blank in zip(
                        self.items[index][1:],
                        [(0, 0, 0, 0), (128, 128, 0 if "fabric" in action else 255), (0, 0, 0)],
                    ):
                        extended = Image.new(image.mode, tuple(cell), blank)
                        extended.paste(image, (dx, dy))
                        layers.append(extended)
                    self.items[index] = (frame, *layers)
                    if self.tone:
                        self.tone.align(index, cell, (dx, dy))
                index += 1
        return cell, pivot

    def _pack(self):
        width = max(max(item[1].width for item in self.items), math.ceil(math.sqrt(self.area)))
        items = sorted(self.items, key=lambda item: (-item[1].height, -item[1].width))
        while True:
            # A zero page entry always decodes to transparent atlas texel (0, 0).
            # A first rectangle as wide as the sheet must wrap below that texel.
            x = row = int(self.composed)
            y = used = 0
            for frame, cel, _, _ in items:
                if x + cel.width > width:
                    y += row
                    x = row = 0
                frame["uv"] = [x, y]
                x += cel.width
                used = max(x, used)
                row = max(row, cel.height)
            if y + row <= 4096:
                break
            if width == 4096:
                raise ValueError("Atlas is too tall. Split the set into smaller parts.")
            width = min(width * 2, 4096)
        return used, y + row

    def write(self, root, *, layout=None):
        if layout is None:
            size = self._pack()
        else:
            from .live import place

            size = place(self, layout, root)
        for pos, (stem, mode) in enumerate((("paint", "RGBA"), ("slope", "RGB"), ("response", "RGB")), 1):
            sheet = Image.new(mode, size)
            for item in self.items:
                sheet.paste(item[pos], tuple(item[0]["uv"]))
            sheet.save(root / (stem + ".png"))
        if self.composed:
            self._write_ident(root)
        if self.tone:
            self.tone.write(root, size, self.items, self.warnings)
        return size
