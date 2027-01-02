"""One-to-one pixel maps for the small arc of a rigid painted object.

Three integer shears are the established starting point. Here the locations of
the steps depend on the painting and on the preceding angle. Keep the same
map for the artwork, its emissive passes and any sockets on its surface.
"""

from __future__ import annotations

from dataclasses import dataclass
from copy import deepcopy
from math import sin, tan, radians, ceil, isfinite, floor
from statistics import mean, pstdev

from PIL import Image, ImageChops

from .brush import integer, point as coordinates
from .drawing import Drawing

TRANSPOSE = Image.Transpose.TRANSPOSE


def _shift(image, offsets, reverse=False):
    """Paste whole bands without wrapping. The caller budgets a clear border."""
    out = Image.new(image.mode, image.size)
    y = 0
    while y < image.height:
        stop = y + 1
        dx = offsets[y]
        while stop < image.height and offsets[stop] == dx:
            stop += 1
        out.paste(image.crop((0, y, image.width, stop)), (-dx if reverse else dx, y))
        y = stop
    return out


def _contrast(a, b):
    r, g, blue, alpha = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), ImageChops.lighter(blue, alpha))


def _damage(image, direction):
    """Which steps would cut unbroken patches, ink lines or the silhouette?"""
    w, h = image.size
    top = image.crop((0, 0, w, h - 1))
    bottom = image.crop((0, 1, w, h))
    old = _contrast(top, bottom)
    new = _contrast(top, ImageChops.offset(bottom, direction, 0))
    left = ImageChops.subtract(new, old)
    right = ImageChops.subtract(ImageChops.offset(new, -direction, 0), old)

    def totals(plane):
        data = plane.tobytes()
        return [sum(data[i : i + w]) for i in range(0, len(data), w)]

    costs = [4 * (ls + rs) + b - a for ls, rs, a, b in zip(*map(totals, (left, right, old, new)))]
    average = mean(costs)
    scale = max(1.0, pstdev(costs))
    return [(v - average) / scale for v in costs]


def _profile(ink, center, k, bias, previous, protected=None):
    """Minimise step damage subject to a tight bound on the geometric error.

    On each half of a scanline the offset magnitude can hold or rise by one.
    Across the angle sequence, steps already passed cannot jump back.
    """
    sign = 1 if k > 0 else -1
    price = [0.84 * v for v in _damage(ink, sign)]
    limit = 0.86
    if protected is not None:
        from .strokes import seam_costs

        price = [v + penalty for v, penalty in zip(price, seam_costs(protected, sign))]
        limit = 1.05

    def half(side, end):
        candidates = {0: (0.0, ())}
        for row in range(center + side, end, side):
            target = abs(k * (row - center)) + bias
            choices = {}
            boundary = min(row, row - side)
            for prior, (cost, prefix) in candidates.items():
                for move in (0, 1):
                    q = prior + move
                    if q < abs(previous[row]) or abs(q - target) > limit:
                        continue
                    fee = (q - target) ** 2 + move * price[boundary]
                    if q not in choices or cost + fee < choices[q][0]:
                        choices[q] = cost + fee, (*prefix, side * sign * q)
            candidates = choices
        return min(candidates.values())[1]

    return half(-1, -1)[::-1] + (0,) + half(1, ink.height)


@dataclass(frozen=True)
class Tilt:
    first: tuple[int, ...]
    columns: tuple[int, ...]
    last: tuple[int, ...]

    def turn(self, point):
        """Forward path for a particular pixel or socket, in padded coordinates."""
        x, y = coordinates(point)
        if not (0 <= x < len(self.columns) and 0 <= y < len(self.first)):
            raise ValueError("Point outside padded plate")
        x += self.first[y]
        if 0 <= x < len(self.columns):
            y += self.columns[x]
            if 0 <= y < len(self.first):
                x += self.last[y]
                if 0 <= x < len(self.columns):
                    return x, y
        raise ValueError("Point in the outer padding moved off the plate")

    def source(self, point):
        """Inverse lookup. The shader does the same three subtractions."""
        x, y = coordinates(point)
        if not (0 <= x < len(self.columns) and 0 <= y < len(self.first)):
            return None
        x -= self.last[y]
        if not 0 <= x < len(self.columns):
            return None
        y -= self.columns[x]
        if not 0 <= y < len(self.first):
            return None
        x -= self.first[y]
        return (x, y) if 0 <= x < len(self.columns) else None

    def paint(self, image, *, undo=False):
        if image.size != (len(self.columns), len(self.first)):
            raise ValueError("Check the padding of the plate")
        a, b = (self.last, self.first) if undo else (self.first, self.last)
        im = _shift(image, a, undo).transpose(TRANSPOSE)
        im = _shift(im, self.columns, undo).transpose(TRANSPOSE)
        return _shift(im, b, undo)


class Hinge:
    """Plan a small swing once, then apply at virtually no cost to more cels.

    The centre and every point given to a Tilt are in padded pixels.
    The input to this class and to pad() is the unpadded artwork.
    Turns are keyed by degrees. Choose 2, 4 or 8 steps per degree for
    long levers, then use at() to select the closest painted orientation.
    protect accepts a binary L mask of important ink. It steers the steps
    away from fragile diagonals and distinct strokes. Check the result with
    strokes.survey() before approving a particular set of poses.
    """

    def __init__(self, base, center=None, *, degrees=10, margin=None, steps_per_degree=1, protect=None):
        if (
            not isinstance(base, Image.Image)
            or base.mode != "RGBA"
            or not 1 <= min(base.size) <= max(base.size) <= 512
        ):
            raise ValueError("Use an RGBA reference up to 512 × 512 pixels")
        self.degrees = integer(degrees, 1, 30, label="swing in degrees")
        if type(steps_per_degree) is not int or steps_per_degree not in (1, 2, 4, 8):
            raise ValueError("Choose 1, 2, 4 or 8 steps per degree")
        self.steps_per_degree = steps_per_degree
        self.original = base.size
        w, h = base.size
        cx, cy = center = coordinates(center if center is not None else (w // 2, h // 2))
        if not (0 <= cx < w and 0 <= cy < h):
            raise ValueError("Put the hinge on a pixel of the plate")
        # Cover the original rectangle through all three intermediate moves.
        # Protected marks can trade 0.19 pixels of accuracy for connectivity.
        limit = 1.05 if protect is not None else 0.86
        k = tan(radians(degrees) / 2)
        dx, dy = max(cx, w - 1 - cx), max(cy, h - 1 - cy)
        reach = ceil(k * dy + limit + 0.25)
        rise = ceil(sin(radians(degrees)) * (dx + reach) + limit)
        safe = max(rise, reach + ceil(k * (dy + rise) + limit + 0.25))
        if margin is None:
            margin = safe
        self.margin = integer(margin, safe, 1024, label="clear margin")
        self.size = tuple(length + 2 * margin for length in base.size)
        x, y = self.center = center[0] + margin, center[1] + margin
        w, h = self.size
        blank = (0,) * h
        self.turns = {0: Tilt(blank, (0,) * w, blank)}
        ink = self.pad(base)
        protected = None
        if protect is not None:
            from .strokes import labels

            protected = labels(protect, self.original, margin)
        for side in (-1, 1):
            prior = self.turns[0]
            for i in range(1, degrees * steps_per_degree + 1):
                angle = side * i / steps_per_degree if steps_per_degree > 1 else side * i
                k = tan(radians(angle) / 2)
                rows = _profile(ink, y, k, -0.25, prior.first, protected)
                tmp = _shift(ink, rows).transpose(TRANSPOSE)
                marks = None if protected is None else _shift(protected, rows).transpose(TRANSPOSE)
                cols = _profile(tmp, x, -sin(radians(angle)), 0.0, prior.columns, marks)
                tmp = _shift(tmp, cols).transpose(TRANSPOSE)
                if marks is not None:
                    marks = _shift(marks, cols).transpose(TRANSPOSE)
                tail = _profile(tmp, y, k, 0.25, prior.last, marks)
                prior = self.turns[angle] = Tilt(rows, cols, tail)

    def at(self, degrees):
        """Return the closest step. Halfway cases round away from the rest pose."""
        if type(degrees) not in (float, int) or abs(degrees) > self.degrees or not isfinite(degrees):
            raise ValueError(f"Choose a finite angle within ±{self.degrees} degrees")
        distance = floor(abs(degrees) * self.steps_per_degree + 0.5)
        return self.turns[(-distance if degrees < 0 else distance) / self.steps_per_degree]

    def pad(self, image):
        if image.size != self.original:
            raise ValueError(f"Expected a {self.original} cel")
        out = Image.new("RGBA", self.size)
        out.paste(image, (self.margin, self.margin))
        return out

    def plate(self, doc: Drawing):
        """Flatten paint into a padded drawing for the Godot hinge shader.

        Registration marks stay in the local rest pose. Rotate points with
        turn() or Hinge.turn() in Godot. Boxes describe the rest pose only.
        """
        if doc.size != self.original:
            raise ValueError(f"Expected a {self.original} drawing")

        def pad(v):
            return v[0] + self.margin, v[1] + self.margin

        out = Drawing(
            *self.size,
            count=doc.count,
            pivot=pad(doc.pivot),
            palette=doc.palette,
            clip=doc.clip,
            loop=doc.loop,
        )
        out.frames = deepcopy(doc.frames)
        for i, frame in enumerate(out.frames):
            for marks in (frame.sockets, frame.contacts):
                for key in marks:
                    marks[key] = pad(marks[key])
            frame.boxes = {k: (*pad(v), *v[2:]) for k, v in frame.boxes.items()}
            out.cel(i=i).image.paste(doc.flatten(i), (self.margin, self.margin))
        out.validate()
        return out

    def texture(self):
        """A short row per angle. Pass steps_per_degree to the Godot constructor."""
        length = max(self.size)
        for pose in self.turns.values():
            if any(min(row) < -128 or max(row) > 127 for row in (pose.first, pose.columns, pose.last)):
                raise ValueError("Hinge offsets exceed a byte. Use a smaller plate or swing.")
        data = Image.new("RGB", (length, len(self.turns)), (128, 128, 128))
        for y, (_, pose) in enumerate(sorted(self.turns.items())):
            for x in range(length):
                offsets = (pose.first, pose.columns, pose.last)
                data.putpixel((x, y), tuple(128 + (row[x] if x < len(row) else 0) for row in offsets))
        return data
