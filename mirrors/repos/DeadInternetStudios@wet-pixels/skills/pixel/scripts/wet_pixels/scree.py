"""Displaced ground for painted prints, furrows and skidding feet.

Coordinates are world units on a pitched rectangular grid. Excavated material
moves to the lip of an impression. Above the slope of repose, it runs back
downhill across shared cell faces. A weaker diffusion models the slow loss of
crisp edges. Both transfers are conservative with closed boundaries.
"""

from __future__ import annotations

from math import ceil, cos, exp, hypot, isfinite, sin


def _scalar(value, positive=False):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError("Expected a finite number")
    if isinstance(value, int) and value.bit_length() > 1023:
        raise ValueError("Number outside working precision")
    if not isfinite(value) or (positive and value <= 0):
        raise ValueError("Expected a positive finite number" if positive else "Expected a finite number")
    return float(value)


def _pair(values, positive=False):
    if not isinstance(values, (tuple, list)) or len(values) != 2:
        raise ValueError("Expected two coordinates")
    return tuple(_scalar(v, positive) for v in values)


class Bed:
    """Zero is the resting surface. Integer grid sites are cell centres.

    'size' counts (columns, rows). 'pitch' is (dx,dy) in world units. The
    'height' array is indexed [row,column]. Repose is rise per horizontal
    unit. Avalanche and diffusion are transport rates in units² per second.
    """

    def __init__(self, size, *, pitch=(1.0, 1.0), repose=0.63, avalanche=4.5, diffusion=0.16):
        import numpy as np

        if (
            not isinstance(size, (tuple, list))
            or len(size) != 2
            or not all(type(v) is int and v >= 2 for v in size)
        ):
            raise ValueError("Use at least two rows and two columns")
        self.dx, self.dy = _pair(pitch, True)
        self.repose, self.avalanche, self.diffusion = (_scalar(v) for v in (repose, avalanche, diffusion))
        if min(self.repose, self.avalanche, self.diffusion) < 0.0:
            raise ValueError("Use nonnegative slopes and rates")
        self.height = np.zeros((size[1], size[0]), np.float64)

    def press(self, center, radii, depth, *, heading=0.0, shear=(0.0, 0.0), lip=0.85):
        """Press an elliptic sole to an absolute depth. Return displaced volume.

        Centre and radii are in world units. Heading is in radians. A shear
        vector of length at most one sends more of the displaced material in
        that direction. Lip is the width of the bank as a fraction of radius.
        An impression wholly outside the grid or between sites has no effect.
        """
        import numpy as np

        x, y = _pair(center)
        a, b = _pair(radii, True)
        depth = _scalar(depth, True)
        heading = _scalar(heading)
        lip = _scalar(lip, True)
        fx, fy = _pair(shear)
        if hypot(fx, fy) > 1.0 + 1.0e-12:
            raise ValueError("Shear magnitude must not exceed one")
        dx, dy = self.dx, self.dy
        rows, cols = self.height.shape
        # The toe may be finer than a pixel. Include a receiving collar
        # outside its analytic lip, but never make a deeper impression.
        span = max(a, b) * (1.0 + lip) + 2.0 * max(dx, dy)
        if not isfinite(span):
            raise ValueError("The footprint is too large to represent")
        if x < -span or y < -span or x - span > (cols - 1) * dx or y - span > (rows - 1) * dy:
            return 0.0
        x0 = ceil(max(0.0, (x - span) / dx))
        x1 = min(cols, ceil(min(cols, (x + span) / dx)) + 1)
        y0 = ceil(max(0.0, (y - span) / dy))
        y1 = min(rows, ceil(min(rows, (y + span) / dy)) + 1)
        if x1 <= x0 or y1 <= y0:
            return 0.0
        block = self.height[y0:y1, x0:x1]
        u = np.arange(x0, x1) * dx - x
        v = np.arange(y0, y1)[:, None] * dy - y
        c, s = cos(heading), sin(heading)
        r = np.hypot((u * c + v * s) / a, (v * c - u * s) / b)
        cap = 1.0 - np.minimum(r, 1.0) ** 2
        cut = np.where(r < 1.0, np.maximum(0.0, block + depth * cap**0.7), 0.0)
        with np.errstate(over="ignore"):
            displaced = float(cut.sum())
        volume = displaced * dx * dy
        if not isfinite(volume):
            raise ValueError("Displaced volume exceeds working precision")
        if displaced == 0.0:
            return 0.0
        length = np.hypot(u, v)
        tilt = (u * fx + v * fy) / np.maximum(length, 1.0e-12)
        rim = np.maximum(0.0, 1.0 - abs((r - 1.0) * 2.0 / lip - 1.0))
        if not np.any(rim):
            # Put unresolved banks on nearest exterior cells. A closed
            # bed with no available bank cannot accept a full-width stamp.
            edge = np.where(r >= 1.0, r, np.inf)
            low = edge.min()
            if not np.isfinite(low):
                raise ValueError("The footprint needs space for a bank")
            rim = np.maximum(0.0, 1.0 - (edge - low) / max(0.25, lip))
        weight = rim * (1.0 + 0.93 * tilt)
        with np.errstate(over="ignore"):
            result = block + (displaced * (weight / weight.sum()) - cut)
        if not np.isfinite(result).all():
            raise ValueError("Displaced heights exceed working precision")
        block[:] = result
        return volume

    def settle(self, seconds, *, refill=0.0):
        """Relax slopes. Optional wind refill damps all relief at a rate in s⁻¹."""
        import numpy as np

        seconds, refill = _scalar(seconds), _scalar(refill)
        if seconds < 0.0 or refill < 0.0:
            raise ValueError("Use nonnegative seconds and refill")
        if seconds == 0.0:
            return
        h = self.height
        rate = self.avalanche + self.diffusion
        if rate:
            faces = [(h[:, :-1], h[:, 1:], self.dx), (h[:-1, :], h[1:, :], self.dy)]
            # Keep the sum of all outgoing weights below one. Compute
            # opposite fluxes once per face before updating either side.
            ix, iy = 1.0 / self.dx, 1.0 / self.dy
            count = 2.1 * seconds * rate * (ix * ix + iy * iy)
            if not isfinite(count) or count > 1_000_000:
                raise ValueError("Transport interval needs too many substeps")
            steps = max(1, ceil(count))
            for _ in range(steps):
                transfers = []
                for a, b, spacing in faces:
                    dh = b - a
                    steep = dh - np.clip(dh, -self.repose * spacing, self.repose * spacing)
                    flow = (self.diffusion * dh + self.avalanche * steep) * (
                        seconds / steps / (spacing * spacing)
                    )
                    transfers.append((a, b, flow))
                for a, b, flow in transfers:
                    a += flow
                    b -= flow
        if refill:
            h *= exp(-seconds * refill)

    def relief(self, *, scale=1.0):
        """RGBA8 image with signed height in R, signed unit normal x,y in G,B.

        Bytes 1..255 map linearly to -1..1. 128 means zero. Scale is the
        height represented by 255, in the same units as the grid. Alpha is
        always 255. Scaling changes height encoding only, not the normal.
        """
        import numpy as np
        from PIL import Image

        scale = _scalar(scale, True)
        vy, vx = np.gradient(self.height, self.dy, self.dx)
        length = np.hypot(1.0, np.hypot(vx, vy))

        def signed(z):
            return 128.0 + np.rint(np.clip(z, -1.0, 1.0) * 127.0)

        data = np.stack(
            (
                signed(self.height / scale),
                signed(-vx / length),
                signed(-vy / length),
                np.full_like(vx, 255.0),
            ),
            axis=-1,
        )
        return Image.fromarray(data.astype(np.uint8))
