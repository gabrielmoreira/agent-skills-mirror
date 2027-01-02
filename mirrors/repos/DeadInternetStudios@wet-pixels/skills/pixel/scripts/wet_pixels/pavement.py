"""Register reflected pixels to the ground contacts of independent stage planes.

The input images are straight RGBA with hard coverage. Each contact describes
the first pixel *below* a resting object. The surface map stores reflection
strength in red and signed pixel displacement (+128) in green and blue.
A transparent ripple overlay may change all three by signed amounts.

This is a stage illusion. It can reflect a train behind the actor, because its
plate exists separately. It cannot infer an unseen underside from a single cel.
"""

from __future__ import annotations

from collections.abc import Mapping
from PIL import Image

from .brush import integer, point, rgba


def baseline(width, contacts):
    """Integer piecewise-linear ground line, constant past the first/last pin."""
    integer(width, 1, 8192, label="width")
    pins = contacts.values() if isinstance(contacts, Mapping) else contacts
    pins = sorted(point(p) for p in pins)
    if not pins:
        raise ValueError("Provide at least one foot, tyre or other ground contact")
    if len({x for x, _ in pins}) != len(pins):
        raise ValueError("Use one ground height per column on each plane")
    line = []
    i = 0
    for x in range(width):
        while i < len(pins) and pins[i][0] <= x:
            i += 1
        if not i or i == len(pins):
            line.append(pins[0 if not i else -1][1])
        else:
            x0, y0 = pins[i - 1]
            x1, y1 = pins[i]
            n = y0 * (x1 - x) + y1 * (x - x0)
            line.append((2 * n + x1 - x0) // (2 * (x1 - x0)))
    return tuple(line)


def _image(image, size, what, *, opaque=False):
    if not isinstance(image, Image.Image) or image.mode != "RGBA" or image.size != size:
        raise ValueError(f"{what} must be a {size[0]} × {size[1]} RGBA image")
    alpha = image.getchannel("A")
    if opaque:
        if alpha.getextrema() != (255, 255):
            raise ValueError(f"Paint every pixel of {what} opaque")
    elif any(alpha.histogram()[1:-1]):
        raise ValueError(f"{what} must have binary coverage")
    return alpha


class Pavement:
    """One contact line per plane, in back-to-front order.

    All coordinates, including pins, are in stage pixels. The three-plane
    limit matches the included Compatibility shader. Pass the edited contacts
    of a moving prop to replace() before rendering the next pose.
    """

    def __init__(self, surface: Image.Image, pins, *, sky="#17324a"):
        self.size = surface.size
        self.sky = rgba(sky)
        if self.sky[3] != 255:
            raise ValueError("Choose an opaque sky colour")
        _image(surface, self.size, "surface", opaque=True)
        self.surface = surface.copy()
        self._lines = [baseline(surface.width, line) for line in pins]
        integer(len(self._lines), 1, 3, label="plane count")

    def replace(self, plane, contacts):
        """Re-register one plane. Re-export contacts() for the GPU."""
        integer(plane, 0, len(self._lines) - 1, label="plane index")
        self._lines[plane] = baseline(self.size[0], contacts)

    def contacts(self):
        """Lossless 16-bit biased heights, low byte first, one row per plane."""
        out = Image.new("RGBA", (self.size[0], len(self._lines)))
        out.putdata([(y & 255, (y + 32768) >> 8, 0, 255) for row in self._lines for y in row])
        return out

    def draw(self, ground, planes, *, wet=256, ripples=None):
        """Resolve faces first, then sample each reflection from its own plate."""
        integer(wet, 0, 256, label="wetness")
        if len(planes) != len(self._lines):
            raise ValueError("Provide one image per registered plane, back to front")
        _image(ground, self.size, "ground", opaque=True)
        if ripples is not None:
            _image(ripples, self.size, "ripples")
            rings = ripples.load()
        else:
            rings = None
        w, h = self.size
        front = Image.new("RGBA", self.size)
        for plate in planes:
            front.paste(plate, (0, 0), _image(plate, self.size, "plane"))
        out = ground.copy()
        cover = front.getchannel("A")
        out.paste(front, (0, 0), cover)
        if not wet:
            return out
        sources = list(zip(self._lines, (p.load() for p in planes)))[::-1]
        pixels, mask, grain = out.load(), cover.load(), self.surface.load()
        sky = self.sky
        for y in range(h):
            for x in range(w):
                if mask[x, y]:
                    continue
                a, dx, dy, _ = grain[x, y]
                u, v = x + dx - 128, y + dy - 128
                if rings is not None:
                    da, du, dv, active = rings[x, y]
                    if active:
                        a = max(0, min(255, a + da - 128))
                        u += du - 128
                        v += dv - 128
                weight = (a * wet + 128) >> 8
                if not weight:
                    continue
                u = max(0, min(w - 1, u))
                reflected = sky
                for line, source in sources:
                    foot = line[u]
                    if y < foot:
                        continue
                    sample = source[u, max(0, min(h - 1, 2 * foot - 1 - v))]
                    if sample[3]:
                        reflected = sample
                        break
                r, g, b, _ = pixels[x, y]
                dr, dg, db, _ = reflected
                pixels[x, y] = (
                    r + (((dr - r) * weight + 128) >> 8),
                    g + (((dg - g) * weight + 128) >> 8),
                    b + (((db - b) * weight + 128) >> 8),
                    255,
                )
        return out
