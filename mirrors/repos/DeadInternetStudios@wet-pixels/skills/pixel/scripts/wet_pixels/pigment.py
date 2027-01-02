"""Indexed paint for hand-keyed light. An address always belongs to a whole stroke.

A mark stores a low/high pigment address, one artist's control byte, and coverage.
The table contains three RGB light keys and a response row. The same mark can have
different colour, transmission and specular response from its neighbour even when
both are the exact same colour under the middle light. No colour-key guessing.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, sin, hypot
from typing import Iterable

from PIL import Image

from .brush import Brush, integer, rgba
from .drawing import Drawing


def _rgb(value) -> tuple[int, int, int]:
    if isinstance(value, str) and len(value) == 6 and not value.startswith("#"):
        value = "#" + value
    c = rgba(value)
    if c[3] != 255:
        raise ValueError("Set opacity on the stroke, not on a pigment key")
    return c[:3]


@dataclass(frozen=True)
class Mark:
    address: int
    control: int = 0
    alpha: int = 255

    def bytes(self):
        index = integer(self.address, 1, 65535, label="pigment")
        return (index % 256, index // 256, integer(self.control, 0, 255), integer(self.alpha, 0, 255))

    def vary(self, control=None, *, alpha=None):
        return Mark(
            self.address,
            self.control if control is None else control,
            self.alpha if alpha is None else alpha,
        )


class Pigments:
    """Key colours in shadow, raking light and open daylight, plus response."""

    def __init__(self):
        self._rows = [((0, 0, 0),) * 4]
        self._lookup = {}

    def __len__(self):
        return len(self._rows) - 1

    def mix(self, shadow, low, high, *, light=0, gloss=0, motion=0) -> Mark:
        row = (_rgb(shadow), _rgb(low), _rgb(high), _rgb((light, gloss, motion)))
        index = self._lookup.get(row)
        if index is None:
            index = integer(len(self._rows), 1, 65535, label="pigment")
            self._rows.append(row)
            self._lookup[row] = index
        return Mark(index)

    def ramp(self, a: Mark, b: Mark, n=16):
        """Endpoints included. The fourth row and the stroke control interpolate too."""
        size = integer(n, 2, 65535, label="steps")
        left, right = self.row(a), self.row(b)
        for i in range(size):
            f = i / (size - 1)

            def value(x, y):
                return round(x + (y - x) * f)

            rows = [tuple(value(x, y) for x, y in zip(low, high)) for low, high in zip(left, right)]
            light, gloss, motion = rows.pop()
            yield self.mix(*rows, light=light, gloss=gloss, motion=motion).vary(
                value(a.control, b.control), alpha=value(a.alpha, b.alpha)
            )

    def row(self, mark):
        if (
            not isinstance(mark, Mark)
            or type(mark.address) is not int
            or not 1 <= mark.address <= len(self)
        ):
            raise ValueError("Unregistered pigment")
        return self._rows[mark.address]

    def texture(self) -> Image.Image:
        im = Image.new("RGBA", (1024, (len(self) // 256) + 1))
        p = im.load()
        for i, row in enumerate(self._rows):
            for j, texel in enumerate(row):
                p[(i & 255) + j * 256, i >> 8] = (*texel, 255)
        return im

    def decode(self, page: Image.Image, key=1) -> Image.Image:
        """Proof a marked surface. RGB is always unassociated at alpha edges."""
        import numpy as np

        key = integer(key, 0, 3, label="light key")
        if page.mode != "RGBA":
            raise ValueError("Expected a four-channel index image")
        a = np.asarray(page)
        ix = a[:, :, 0].astype(np.uint16) + a[:, :, 1].astype(np.uint16) * 256
        if ix.max() > len(self) or ((ix == 0) & (a[:, :, 3] != 0)).any():
            raise ValueError("Unregistered pigment in plate")
        out = np.empty_like(a)
        out[:, :, :3] = np.asarray(self._rows, dtype=np.uint8)[ix, key, :]
        out[:, :, 3] = a[:, :, 3]
        return Image.fromarray(out)

    def index(self, image: Image.Image, choose) -> Image.Image:
        """Register an existing sheet by swatch, with straight alpha preserved.

        choose(rgb) supplies one Mark or None per distinct, nonempty RGB swatch.
        """
        import numpy as np

        rgba = np.asarray(image.convert("RGBA"))
        out = np.zeros_like(rgba)
        live = rgba[:, :, 3] != 0
        if not live.any():
            return Image.fromarray(out)
        keys, address = np.unique(rgba[live, :3], return_inverse=True, axis=0)
        data = np.zeros((len(keys), 4), dtype=np.uint8)
        for i, key in enumerate(keys):
            mark = choose(tuple(map(int, key)))
            if mark is not None:
                self.row(mark)
                data[i] = mark.bytes()
        out[live] = data[address.reshape(-1)]
        out[:, :, 3] = (out[:, :, 3].astype(np.uint16) * rgba[:, :, 3] + 127) // 255
        return Image.fromarray(out)

    def glaze(self, plate: Image.Image, target: Mark, amount, *, levels=8):
        """Scumble all three key paintings in the same places, preserving control.

        For each used pair (pigment, stop), create one replacement. This operation
        does not interpolate addresses or fill gaps in the plate. The palette
        response follows the same mix as the paint.
        """
        import numpy as np

        self.row(target)
        n = integer(levels, 1, 255, label="glaze levels")
        f = np.asarray(amount, dtype=float)
        if plate.mode != "RGBA" or not np.isfinite(f).all():
            raise ValueError("Expected RGBA marks and finite glaze weights")
        a = np.asarray(plate).copy()
        ix = a[:, :, 0].astype(np.int32) + a[:, :, 1].astype(np.int32) * 256
        if (ix > len(self)).any() or ((ix == 0) & (a[:, :, 3] != 0)).any():
            raise ValueError("Unregistered pigment in plate")
        f = np.broadcast_to(f, ix.shape)
        level = np.rint(np.clip(f, 0, 1) * n).astype(np.int32)
        mask = (a[:, :, 3] != 0) & (level > 0)
        code = (ix * 256 + level)[mask]
        if not code.size:
            return plate.copy()
        pairs, inverse = np.unique(code, return_inverse=True)
        end = self.row(target)
        pending = []
        for pair in pairs:
            start = self.row(Mark(int(pair) >> 8))
            t = (int(pair) & 255) / n
            cols = [
                tuple(round(x + t * (y - x)) for x, y in zip(first, last))
                for first, last in zip(start, end)
            ]
            pending.append(tuple(cols))
        if len(self) + len(set(pending).difference(self._lookup)) > 65535:
            raise ValueError("Glaze exceeds the pigment table")
        replacements = []
        for row in pending:
            light, gloss, motion = row[3]
            replacements.append(self.mix(*row[:3], light=light, gloss=gloss, motion=motion).address)
        new = np.array(replacements, dtype=np.uint16)[inverse.reshape(-1)]
        a[mask, 0] = new & 255
        a[mask, 1] = new >> 8
        return Image.fromarray(a)

    def proof(self, plate, *, clip="print", pivot=(0, 0)):
        """The three paintings plus editable address and response masks."""
        return self.sequence([plate], holds=[100], clip=clip, pivot=pivot)

    def sequence(self, plates, *, holds, clip="print", pivot=(0, 0), portable=False) -> Drawing:
        """Make a registered drawing with one editable layer per light key.

        In a portable drawing, the red and green mark bytes enumerate only
        the colours on this drawing, in colour order. Unrelated palette edits
        then leave the fingerprint unchanged. Use pick_up to bring the marks
        into a live palette. The coverage and control channels are untouched.
        """
        if type(portable) is not bool:
            raise ValueError("Choose whether the drawing should use local addresses")
        plates = list(plates)
        holds = list(holds)
        if not plates or len(plates) != len(holds):
            raise ValueError("Each pose needs a hold")
        if any(not isinstance(plate, Image.Image) for plate in plates):
            raise ValueError("Expected RGBA poses")
        size = plates[0].size
        if any(plate.size != size or plate.mode != "RGBA" for plate in plates):
            raise ValueError("Register poses on a common RGBA canvas first")
        d = Drawing(*size, count=len(plates), clip=clip, pivot=pivot)
        for exposure, hold in zip(d.frames, holds):
            exposure.ms = integer(hold, 1, 600000, label="hold")
        layers = {"ink": 1, "shadow": 0, "day": 2, "marks": None, "response": 3}
        for name in layers:
            if name != "ink":
                d.add_layer(name, "mask" if name in ("marks", "response") else "guide")
        for i, plate in enumerate(plates):
            for name, key in layers.items():
                target = d.layer(name).images[i]
                target.paste(plate if key is None else self.decode(plate, key))
        if portable:
            self._localize(d.layer("marks").images)
        return d

    def _localize(self, images):
        import numpy as np

        def indices(data):
            return data[:, :, 0].astype(np.uint16) + data[:, :, 1].astype(np.uint16) * 256

        # All indices have already been validated when decoding the keys.
        used = np.zeros(len(self._rows), dtype=bool)
        for im in images:
            used[indices(np.asarray(im))] = True
        used[0] = False
        table = np.zeros(len(used), dtype=np.uint16)
        for local, address in enumerate(sorted(np.flatnonzero(used), key=self._rows.__getitem__), 1):
            table[address] = local
        for i, im in enumerate(images):
            data = np.array(im)
            lookup = table[indices(data)]
            data[:, :, 0] = lookup & 255
            data[:, :, 1] = lookup >> 8
            images[i] = Image.fromarray(data)

    def pick_up(self, drawing: Drawing):
        """Re-index the artist's edits under all three lights in this table.

        The ink layer defines coverage. An absent key at a newly painted pixel
        inherits the ink colour. Unpainted response marks default to matte.
        The B channel in 'marks' is the per-pixel control. R/G are regenerated
        from the keys, so a saved drawing can travel to a different project.
        """
        import numpy as np

        if not isinstance(drawing, Drawing):
            raise ValueError("Expected a Wet Pixels drawing")
        drawing.validate()
        for name in ("ink", "shadow", "day", "marks", "response"):
            drawing.layer(name)
        before = len(self._rows)
        output = []
        try:
            for i in range(drawing.count):
                ink = np.asarray(drawing.layer("ink").images[i])
                live = ink[:, :, 3] != 0
                out = np.zeros_like(ink)
                out[:, :, 2] = np.asarray(drawing.layer("marks").images[i])[:, :, 2]
                out[:, :, 3] = ink[:, :, 3]
                if not live.any():
                    output.append(Image.fromarray(out))
                    continue
                rows = []
                base = ink[live, :3]
                for name in ("shadow", "ink", "day", "response"):
                    source = np.asarray(drawing.layer(name).images[i])[live]
                    fallback = 0 if name == "response" else base
                    rows.append(np.where(source[:, 3:4] != 0, source[:, :3], fallback))
                keys, addresses = np.unique(np.concatenate(rows, axis=1), return_inverse=True, axis=0)
                table = np.empty((len(keys), 2), dtype=np.uint8)
                for j, value in enumerate(keys.tolist()):
                    mark = self.mix(
                        tuple(value[:3]),
                        tuple(value[3:6]),
                        tuple(value[6:9]),
                        light=value[9],
                        gloss=value[10],
                        motion=value[11],
                    )
                    table[j] = mark.bytes()[:2]
                out[live, :2] = table[addresses.reshape(-1)]
                output.append(Image.fromarray(out))
        except Exception:
            for row in self._rows[before:]:
                self._lookup.pop(row)
            del self._rows[before:]
            raise
        return output


def pin(x, y):
    return round(x), round(y)


class Pen(Brush):
    """Integer rasterizer for pigment addresses. Deliberately never blends indices."""

    def __init__(self, plate: Image.Image, pigments: Pigments):
        if plate.mode != "RGBA":
            raise ValueError("Expected RGBA marks")
        super().__init__(plate, {})
        self.pigments = pigments

    def color(self, value):
        if value is None:
            return (0, 0, 0, 0)
        self.pigments.row(value)
        return value.bytes()

    def stroke(self, mark: Mark, points: Iterable, widths=1):
        """Join a pressure path in paint pixels. Each width is a diameter."""
        points = list(points)
        widths = [widths] * len(points) if isinstance(widths, (int, float)) else list(widths)
        if len(points) < 2 or len(points) != len(widths) or any(not 0 <= t <= 2048 for t in widths):
            raise ValueError("Each of at least two points needs a width")
        if max(widths) <= 1:
            self.line(mark, *(pin(*p) for p in points))
            return
        left, right = [], []
        for i, (x, y) in enumerate(points):
            x0, y0 = points[max(0, i - 1)]
            x1, y1 = points[min(i + 1, len(points) - 1)]
            u, v = x1 - x0, y1 - y0
            k = max(0, widths[i] - 1) * 0.5 / max(0.001, hypot(u, v))
            left.append(pin(x - v * k, y + u * k))
            right.append(pin(x + v * k, y - u * k))
        self.poly(mark, *left, *reversed(right))
        self.line(mark, *(pin(*p) for p in points))

    def curve(self, mark, start, handle, end, width=1, tip=1, steps=12):
        """Quadratic pressure stroke, retaining the chosen handle and both end marks."""
        n = integer(steps, 2, 8192, label="steps")
        weights = [i / n for i in range(n + 1)]
        path = [
            tuple((1 - t) ** 2 * x + 2 * t * (1 - t) * h + t * t * y for x, h, y in zip(start, handle, end))
            for t in weights
        ]
        self.stroke(mark, path, [width + t * (tip - width) for t in weights])
        return path


def flex(points, turn: float, *, stiffness=1.5):
    """Bend a joint chain by turning its tangents. Keeps anchor and segment lengths.

    Use one bend per rib, not one offset per pixel. Attach leaflets to the returned
    joints before rasterizing. Angles are in radians, positive clockwise.
    """
    pts = list(points)
    if len(pts) < 2 or not (stiffness > 0):
        raise ValueError("A bend needs a rib and positive stiffness")
    x, y = pts[0]
    out = [(x, y)]
    edges = [(u - a, v - b) for (a, b), (u, v) in zip(pts, pts[1:])]
    total = sum(hypot(a, b) for a, b in edges)
    travel = 0.0
    for a, b in edges:
        travel += hypot(a, b)
        angle = turn * (travel / total) ** stiffness if total else 0
        x += a * cos(angle) - b * sin(angle)
        y += b * cos(angle) + a * sin(angle)
        out.append((x, y))
    return out


class Patch:
    """A four-sided drawing guide. Mark lengths are in the artist's grid.

    Supply corners clockwise from the top left. The optional sag vectors pull
    the middle of each side away from the straight chord. Guide lines share
    their endpoints and the nib is always measured in finished pixels. This is
    useful for tiling a boat, overlapping shingles, nets and patterned cloth.
    """

    def __init__(self, size, corners, *, top=(0, 0), right=(0, 0), bottom=(0, 0), left=(0, 0)):
        from math import isfinite

        self.width, self.height = size
        if not (0 < self.width < float("inf") and 0 < self.height < float("inf")):
            raise ValueError("A patch needs positive dimensions")
        a, b, c, d = corners

        def coordinate(point):
            x, y = point
            if not (isfinite(x) and isfinite(y)):
                raise ValueError("Expected finite coordinates")
            return float(x), float(y)

        self.guide = tuple(coordinate(g) for g in (a, b, c, d, top, right, bottom, left))

    def __call__(self, x, y):
        """Positions outside the grid extend the guide, for overhanging edges."""
        u, v = x / self.width, y / self.height
        r, s = 1 - u, 1 - v
        a, b, c, d, top, right, bottom, left = self.guide
        return tuple(
            (r * a[i] + u * b[i]) * s
            + (r * d[i] + u * c[i]) * v
            + 4 * (r * u * (s * top[i] + v * bottom[i]) + s * v * (r * left[i] + u * right[i]))
            for i in (0, 1)
        )

    def path(self, *points, step=4.0):
        """Sample joined lines in guide coordinates. Keep the precise corners."""
        from math import ceil

        if not points or not (0 < step < float("inf")):
            raise ValueError("A path needs points and a positive step")
        result = [self(*points[0])]
        for (x, y), (x1, y1) in zip(points, points[1:]):
            n = max(1, ceil(hypot(x1 - x, y1 - y) / step))
            if n + len(result) > 65536:
                raise ValueError("Subdivide the guide into shorter lines")
            for j in range(1, n):
                result.append(self(x + j / n * (x1 - x), y + j / n * (y1 - y)))
            result.append(self(x1, y1))
        return result

    def outline(self, x, y, w, h, *, step=4.0):
        return self.path((x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y), step=step)
