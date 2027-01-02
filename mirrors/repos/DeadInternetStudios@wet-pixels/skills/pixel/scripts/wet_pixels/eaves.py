"""First hits for rain travelling along signed, integer-grid rays.

Wind w is horizontal travel in pixels over 32 rows. The intercept of a
falling pixel (x,y) is x - drift(w,y). Move forward by evaluating the same
function at the next y. This makes a hit, its streak and the dry region
agree even as the line switches between vertical and diagonal steps.
"""

from __future__ import annotations

from dataclasses import dataclass

from PIL import Image, ImageChops

from .brush import integer, point


def drift(wind, y):
    """Integer nearest with ties to the right, also for negative wind."""
    return (wind * y + 16) // 32


@dataclass(frozen=True)
class Rays:
    wind: int
    left: int
    stops: tuple[int, ...]

    def ceiling(self, intercept):
        """First painted row or 65535 on a clear ray."""
        i = intercept - self.left
        return self.stops[i] if 0 <= i < len(self.stops) else 65535

    def strike(self, landing):
        """Move a planned landing up to the nearest blocker on this ray."""
        x, y = point(landing)
        ray = x - drift(self.wind, y)
        stop = min(y, self.ceiling(ray))
        return ray + drift(self.wind, stop), stop


class Eaves:
    """Compile the leading boundary of one or more binary silhouettes.

    The first hit cannot have ink at all three possible predecessor cells.
    They are just the three cells directly above, since |wind| <= 32.
    Erode a row once, shift down one, and subtract. This retains slits,
    layered awnings and single-pixel catches without tracing every ray.
    """

    def __init__(self, mask: Image.Image):
        if not isinstance(mask, Image.Image) or mask.mode not in ("RGBA", "L"):
            raise ValueError("Provide a binary L mask or hard-edged RGBA drawing")
        if mask.mode == "RGBA":
            mask = mask.getchannel("A")
        width, height = mask.size
        integer(width, 1, 8192, label="width")
        integer(height, 1, 8192, label="height")
        if any(mask.histogram()[1:-1]):
            raise ValueError("Eaves need binary coverage")
        self.size = mask.size
        left = Image.new("L", self.size)
        right = left.copy()
        left.paste(mask, (-1, 0))
        right.paste(mask, (1, 0))
        inward = ImageChops.darker(mask, ImageChops.darker(left, right))
        prior = Image.new("L", self.size)
        prior.paste(inward, (0, 1))
        edge = ImageChops.subtract(mask, prior)
        self._rows = []
        if bounds := edge.getbbox():
            x0, y0, x1, y1 = bounds
            for y in range(y0, y1):
                row = edge.crop((x0, y, x1, y + 1)).tobytes()
                marks = tuple(i for i, ink in enumerate(row, start=x0) if ink)
                if marks:
                    self._rows.append((y, marks))

    def rays(self, wind=0):
        """One lookup per ray, with the exact intercept span of the stage."""
        integer(wind, -32, 32, label="wind")
        w, h = self.size
        shift = drift(wind, h - 1)
        left = -max(0, shift)
        values = [65535] * (w + abs(shift))
        for y, row in self._rows:
            start = left + drift(wind, y)
            for x in row:
                if values[x - start] == 65535:
                    values[x - start] = y
        return Rays(wind, left, tuple(values))

    def texture(self, limit=16):
        """A low-byte-first height texture indexed by wind and ray intercept."""
        integer(limit, 0, 32, label="wind limit")
        width, height = self.size
        pad = (limit * (height - 1) + 16) // 32
        image = Image.new("RGBA", (width + 2 * pad, 2 * limit + 1), (255, 255, 0, 255))
        for w in range(-limit, limit + 1):
            rays = self.rays(w)
            row = Image.new("RGBA", (len(rays.stops), 1))
            row.putdata([(y & 255, y >> 8, 0, 255) for y in rays.stops])
            image.paste(row, (pad + rays.left, w + limit))
        return image
