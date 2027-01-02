"""Reflect painted cels on one native pixel grid.

Wave numbers and travel are in cycles. Use integer travel in each component to
loop exactly. The leading edge of each reflection stays fixed to its own bank.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, tau
from numbers import Real

from PIL import Image


def _finite(v):
    return isinstance(v, Real) and not isinstance(v, bool) and isfinite(v)


@dataclass(frozen=True)
class Swell:
    """A plane wave's two spatial frequencies and travel per unit time.

    shake and fold are the x/y deflections in reflected pixels for a distant
    subject. phase is a fraction of a turn. Negative frequencies are allowed.
    """

    across: float
    down: float
    travel: float
    shake: float
    fold: float
    phase: float = 0

    def __post_init__(self):
        if not all(map(_finite, (self.across, self.down, self.travel, self.shake, self.fold, self.phase))):
            raise ValueError("Use finite frequencies, deflections, phase and travel")


@dataclass(frozen=True)
class Mirror:
    """One surface, shared by every subject and by overlapping crops."""

    waves: tuple[Swell, ...]
    reach: float = 13

    def __post_init__(self):
        if not _finite(self.reach) or self.reach <= 0:
            raise ValueError("Use a positive reach in pixels")
        waves = tuple(self.waves)
        if not all(isinstance(w, Swell) for w in waves):
            raise ValueError("A mirror needs Swell components")
        object.__setattr__(self, "waves", waves)

    def coordinates(self, size, edge, time=0, *, origin=(0, 0), stretch=1, slide=None):
        """Return floating-point source addresses and a mask for the water side.

        edge is the first water pixel, in local coordinates. It can be a
        single integer row or one row per column. origin offsets the wave
        phases in world space. stretch is reflected height / subject height.
        slide adds a pair of finite displacement fields, such as a local wake.
        """
        import numpy as np

        if (
            not isinstance(size, (tuple, list))
            or len(size) != 2
            or any(type(n) is not int or n < 1 for n in size)
            or not isinstance(origin, (tuple, list))
            or len(origin) != 2
            or not all(map(_finite, origin))
            or not _finite(time)
            or not _finite(stretch)
            or stretch <= 0
        ):
            raise ValueError("Check canvas dimensions, origin, time and stretch")
        w, h = size
        e = np.asarray(edge)
        if e.dtype.kind not in "iu" or e.shape not in ((), (w,)):
            raise ValueError("Expected a water row or one integer row per column")
        e = np.broadcast_to(e.astype(float), (w,))
        y, x = np.ogrid[:h, :w]
        d = y - e
        gain = np.maximum(0, d) / (np.maximum(0, d) + self.reach)
        sx = np.zeros((h, w), dtype=float)
        sy = np.zeros_like(sx)
        for wave in self.waves:
            offset = (wave.phase - wave.travel * time) % 1
            q = np.sin(tau * ((x + origin[0]) * wave.across + (y + origin[1]) * wave.down + offset))
            sx += q * wave.shake
            sy += q * wave.fold
        if slide is not None:
            v = np.asarray(slide)
            if v.shape != (2, h, w) or v.dtype.kind not in "fiu" or not np.isfinite(v).all():
                raise ValueError("Use two finite offset fields matching the drawing")
            sx += v[0]
            sy += v[1]
        u = x + gain * sx
        # The first contact samples exactly the last land pixel for every
        # stretch. A strong wave can fold the sky over, never the land.
        v = e - 1 - np.maximum(0, d / stretch - sy * gain)
        return u, v, d >= 0

    def reflect(self, cel, edge, time=0, *, origin=(0, 0), stretch=1, slide=None):
        """A new RGBA cel with no paint above water. Never interpolate inks."""
        import numpy as np

        if not isinstance(cel, Image.Image) or cel.mode != "RGBA":
            raise ValueError("Use an RGBA drawing")
        x, y, ok = self.coordinates(cel.size, edge, time, origin=origin, stretch=stretch, slide=slide)
        u, v = np.floor(x + 0.5), np.floor(y + 0.5)
        ok &= (u >= 0) & (u < cel.width) & (v >= 0) & (v < cel.height)
        # Reject light leaks from underwater portions of a sloping silhouette.
        e = np.broadcast_to(np.asarray(edge), (cel.width,))
        xi = u[ok].astype(np.intp)
        yi = v[ok].astype(np.intp)
        pick = yi < e[xi]
        out = np.zeros((cel.height, cel.width, 4), dtype=np.uint8)
        out[ok] = np.asarray(cel)[yi, xi] * pick[:, None]
        return Image.fromarray(out)
