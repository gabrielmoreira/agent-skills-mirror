"""Dispersive rings for small, localized painted water effects.

Coordinates are world pixels on the surface, before camera projection.
A kick is a localized vertical velocity, not a displacement or a pre-shaped
ring. The zero mode is suppressed so multiple impacts cannot raise the sea.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, tau
from numbers import Real


def _finite(v):
    return isinstance(v, Real) and not isinstance(v, bool) and isfinite(v)


@dataclass(frozen=True)
class Drop:
    time: float
    center: tuple[float, float]
    velocity: float
    sigma: float = 1.5

    def __post_init__(self):
        if (
            not isinstance(self.center, (tuple, list))
            or len(self.center) != 2
            or not all(_finite(v) for v in (self.time, *self.center, self.velocity, self.sigma))
            or self.sigma < 0.5
        ):
            raise ValueError("Check impact time, center, velocity and Gaussian radius")
        object.__setattr__(self, "center", tuple(self.center))


class Basin:
    """A periodic patch with capillary-gravity dispersion in finite depth.

    Lengths are in drawing pixels and time in seconds. Capillary length is
    the square root of surface tension divided by density times gravity.
    Choose a border wider than the travel of visible waves before cropping.
    """

    def __init__(self, size, *, gravity=740.0, depth=40.0, capillary=0.45, viscosity=0.8):
        import numpy as np

        if (
            not isinstance(size, (tuple, list))
            or len(size) != 2
            or not all(type(v) is int and 4 <= v <= 2048 for v in size)
        ):
            raise ValueError("Pass a patch of 4 to 2048 pixels per side")
        if (
            not all(_finite(v) for v in (gravity, depth, capillary, viscosity))
            or gravity <= 0.0
            or depth <= 0.0
            or capillary < 0.0
            or viscosity < 0.0
        ):
            raise ValueError("Use positive gravity and depth, nonnegative capillary length and viscosity")
        self.width, self.height = size
        self.depth = float(depth)
        self.kx = tau * np.fft.fftfreq(self.width)[None, :]
        self.ky = tau * np.fft.fftfreq(self.height)[:, None]
        self.squared = self.kx**2 + self.ky**2
        k = np.sqrt(self.squared)
        omega = np.sqrt(gravity * k * (1.0 + capillary**2 * self.squared) * np.tanh(k * depth))
        self._rate = -2.0 * viscosity * self.squared - 1j * omega
        self._response = 1j / np.where(omega > 0.0, omega, 1.0)
        self._response[0, 0] = 0j
        # A subpixel centre cannot assign the Nyquist mode a unique phase.
        if self.width % 2 == 0:
            self._response[:, self.width // 2] = 0j
        if self.height % 2 == 0:
            self._response[self.height // 2] = 0j

    def frames(self, events, times):
        """Yield height fields in chronological order, hitting between frames.

        Each complex wave stores two real fields, in and out of phase. Advance
        modes analytically from one exposure to the next. Rendering directly
        at a later time gives the same answer up to numerical roundoff.
        """
        import numpy as np

        queue = list(events)
        if not all(isinstance(e, Drop) for e in queue):
            raise ValueError("Pass a collection of Drop records")
        queue.sort(key=lambda e: e.time)
        grid = np.zeros_like(self._rate)
        index = 0
        last = None
        stride = None
        prop = None
        for now in times:
            if not _finite(now) or (last is not None and now < last):
                raise ValueError("Times must be finite and nondecreasing")
            if last is not None and last != now and index:
                delta = now - last
                if delta != stride:
                    prop = np.exp(self._rate * delta)
                    stride = delta
                grid *= prop
            while index < len(queue) and queue[index].time <= now:
                drop = queue[index]
                index += 1
                x, y = drop.center
                phase = -1j * (self.kx * (x % self.width) + self.ky * (y % self.height))
                r2 = drop.sigma * drop.sigma
                z = phase - self.squared * (0.5 * r2) + self._rate * (now - drop.time)
                grid += (tau * r2 * drop.velocity) * self._response * np.exp(z)
            last = now
            yield np.fft.ifft2(grid).real.copy()

    def pressure(self, sections, *, levels=None):
        """Project submerged volume samples to equivalent surface maps.

        Supply successive N-by-4 arrays of x, y, depth below the surface
        and signed volume. The first two coordinates wrap like the basin.
        Interpolate each parcel between two depth planes and four adjacent
        pixels. A plane at depth d reaches the surface with spectral weight
        cosh(k*(H-d))/cosh(k*H) for a flat impermeable bed at H. Long waves
        still feel deep shapes while small ripples stay near the interface.
        The constant mode preserves the signed volume at every depth.

        levels lists optional intermediate depths, strictly inside the
        basin. The endpoints 0 and H are automatic. Feed these maps directly
        to displaced() to evolve a continuous wake.
        """
        import numpy as np

        if levels is None:
            levels = self.depth * np.array([1.0, 2.0, 4.0, 8.0, 16.0, 32.0, 64.0]) / 128.0
        interior = np.asarray(levels, dtype=float)
        if interior.ndim != 1 or not np.isfinite(interior).all():
            raise ValueError("Provide a vector of finite depth levels")
        planes = np.r_[0.0, interior, self.depth]
        if np.any(np.diff(planes) <= 0.0):
            raise ValueError("Use increasing depth levels inside the basin")
        w, h = self.width, self.height
        k = np.sqrt(self.squared[:, : w // 2 + 1])
        bed = np.exp(-2.0 * self.depth * k)
        memory = {}

        def transfer(i):
            if i in memory:
                return memory[i]
            depth = planes[i]
            weight = (np.exp(-depth * k) + np.exp(-(2.0 * self.depth - depth) * k)) / (1.0 + bed)
            if (len(memory) + 1) * weight.nbytes <= 64 * 1024 * 1024:
                memory[i] = weight
            return weight

        for parcels in sections:
            q = np.asarray(parcels)
            if (
                q.ndim != 2
                or q.shape[1] != 4
                or q.dtype.kind not in "iuf"
                or not np.isfinite(q).all()
                or np.any(q[:, 2] < 0.0)
                or np.any(q[:, 2] > self.depth)
            ):
                raise ValueError("Use finite x, y, depth and volume within the basin")
            x, y, d, volume = q.astype(float, copy=False).T
            x = x % w
            y = y % h
            ix = x.astype(np.int64)
            iy = y.astype(np.int64)
            dx = x - ix
            dy = y - iy
            lo = np.clip(np.searchsorted(planes, d, side="right") - 1, 0, len(planes) - 2)
            below = (d - planes[lo]) / (planes[lo + 1] - planes[lo])
            at = np.stack(
                [((iy + a) % h) * w + (ix + b) % w for a, b in ((0, 0), (1, 0), (0, 1), (1, 1))], axis=1
            )
            part = volume[:, None] * np.column_stack(
                ((1.0 - dx) * (1.0 - dy), (1.0 - dx) * dy, dx * (1.0 - dy), dx * dy)
            )
            total = np.zeros_like(k, dtype=complex)
            for i in np.union1d(lo, lo + 1):
                ids = np.flatnonzero((lo == i) | (lo + 1 == i))
                weight = np.where(lo[ids] == i, 1.0 - below[ids], below[ids])
                if not np.any(weight):
                    continue
                sheet = np.bincount(at[ids].ravel(), (weight[:, None] * part[ids]).ravel(), minlength=w * h)
                total += transfer(i) * np.fft.rfft2(sheet.reshape(h, w))
            result = np.fft.irfft2(total, s=(h, w), axes=(-2, -1))
            if not np.isfinite(result).all():
                raise ValueError("Pressure exceeds floating-point range")
            yield result

    def displaced(self, sections, dt, *, blur=0.0, submergence=0.0):
        """Evolve a wake from successive maps of displaced volume per cell.

        The first map sets the undisturbed equilibrium. Each following pair
        is joined by a continuous linear ramp of *volume*, i.e. a constant
        source of vertical flux over this exposure. Negative increments
        admit water into a rising cavity, and the zero spatial mode tracks
        the net addition or removal from the whole basin. Samples are one
        drawing unit apart. `submergence` is the effective distance from a
        buried disturbance to the free surface. A Gaussian blur can spread
        the momentum of each source, without changing its integral.
        """
        import numpy as np

        if not all(_finite(v) for v in (dt, blur, submergence)) or dt <= 0 or blur < 0 or submergence < 0:
            raise ValueError("Positive exposure, nonnegative radius and depth required")
        # A forced harmonic mode is integrated in closed form. The transfer
        # at k=0 is exactly 1 even as the interval tends to zero.
        step = self._rate * dt
        propagator = np.exp(step)
        kernel = np.divide(np.expm1(step), step, out=np.ones_like(step), where=step != 0)
        kernel *= np.exp(-0.5 * blur * blur * self.squared - submergence * np.sqrt(self.squared))
        wave = np.zeros_like(step)
        previous = None
        for volume in sections:
            a = np.asarray(volume)
            if a.shape != step.shape or a.dtype.kind not in "iuf" or not np.isfinite(a).all():
                raise ValueError("Provide a finite volume map at each exposure")
            if previous is not None:
                wave *= propagator
                wave += kernel * np.fft.fft2(a - previous)
            previous = a.astype(float, copy=True)
            z = np.fft.ifft2(wave).real.copy()
            if not np.isfinite(z).all():
                raise ValueError("Wake exceeds floating-point range")
            yield z
