"""Offline moving-body splashes for cel painting.

The optional solver needs NumPy and a local C++17 compiler. Only constructing
a Flume compiles the bundled source. No compiler, native module or simulation
is required where the finished cels play. Export marker snapshots as desired
and use meniscus.surface for wet edge, normal and optical thickness guides.
"""

from __future__ import annotations

import ctypes as ct
import math
import shutil
import subprocess
import sys
import tempfile
import threading
import weakref
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _load():
    if sys.platform == "win32":
        raise RuntimeError("The offline flume currently supports POSIX hosts")
    compiler = shutil.which("c++") or shutil.which("clang++") or shutil.which("g++")
    if not compiler:
        raise RuntimeError("A local C++17 compiler is required to bake water in a flume")
    source = Path(__file__).with_suffix(".cpp").resolve()
    if not source.is_file():
        raise RuntimeError(f"Missing flume source at {source}")
    with tempfile.TemporaryDirectory(prefix="wet-pixels-flume-") as private:
        out = Path(private) / "kernel"
        kind = "-dynamiclib" if sys.platform == "darwin" else "-shared"
        result = subprocess.run(
            [compiler, "-std=c++17", "-O3", "-fPIC", kind, str(source), "-o", str(out)],
            cwd=private,
            capture_output=True,
            text=True,
            timeout=180,
            check=False,
        )
        if result.returncode:
            raise RuntimeError(f"Could not build the offline flume: {result.stderr.strip()}")
        kernel = ct.CDLL(str(out))
    void, i, f, d = ct.c_void_p, ct.c_int, ct.c_float, ct.c_double
    kernel.flume_new.restype = void
    kernel.flume_new.argtypes = [i, i, i]
    kernel.flume_delete.restype = None
    kernel.flume_delete.argtypes = [void]
    kernel.flume_step.restype = i
    kernel.flume_step.argtypes = [void, void, i, void, void, i, f, f, f, f, i, i, d, void]
    return kernel


@dataclass(frozen=True)
class Report:
    iterations: int
    residual: float
    cells: int
    travel: float


class Flume:
    """A closed test tank, z up, with depth still layers below z = origin[2].

    Size is the integer number of cells along x, y, z. The first two origin
    coordinates locate the horizontal centre of the water plane. Spacing is
    in drawing pixels. Each wet cell starts with samples cubed equal-volume
    markers. Leave empty vertical room for spray. Start obstacles outside
    the water. Use a constant marker index to follow a drop through time.

    Markers carry FLIP velocities with a fraction pic of grid velocity to
    damp noise. Pressure is projected on an aperture-weighted staggered grid.
    Friction removes a fraction of tangential slip on contact. Both controls
    range from 0 to 1. This is a one-way coupling to kinematic solids, with
    no entrained air and no change to the prescribed animation.
    """

    def __init__(
        self,
        size,
        spacing,
        depth,
        *,
        origin=(0.0, 0.0, 0.0),
        samples=2,
        gravity=384.0,
        pic=0.052,
        friction=0.06,
        tolerance=0.00004,
        iterations=75,
    ):
        import numpy as np

        size = tuple(size)
        if len(size) != 3 or any(type(v) is not int or v < 2 or v > 4096 for v in size):
            raise ValueError("Give three cell counts, each from 2 to 4096")
        if type(depth) is not int or not 1 <= depth < size[2]:
            raise ValueError("Fill a positive whole number of layers and leave air above")
        if type(samples) is not int or samples not in (1, 2, 3, 4):
            raise ValueError("Choose one to four samples per cell axis")
        parcels = size[0] * size[1] * depth * samples**3
        if math.prod(v + 1 for v in size) > 2**21 or parcels > 2**23:
            raise ValueError("Use a smaller tank, fewer parcels or a coarser spacing")
        spacing = float(spacing)
        if not (
            1.0e-4 <= spacing <= 1.0e5 and 0 <= gravity <= 1.0e6 and 0 <= pic <= 1 and 0 <= friction <= 1
        ):
            raise ValueError("Check spacing, gravity and damping")
        if type(iterations) is not int or not 1 <= iterations <= 1024 or not 0 < tolerance < 1.0:
            raise ValueError("Check the projection iteration limit and tolerance")
        origin = np.asarray(origin, dtype=float)
        if origin.shape != (3,) or not np.isfinite(origin).all() or abs(origin).max() > 1.0e9:
            raise ValueError("Choose a finite origin close to the drawing")
        self._corner = origin - spacing * np.array([0.5 * size[0], 0.5 * size[1], depth])
        self._spacing = spacing
        self._volume = (spacing / samples) ** 3
        self._controls = (
            gravity / spacing,
            float(pic),
            float(friction),
            max(1, samples**3 // 4),
            iterations,
            tolerance,
        )
        self._size = size
        self._lock = threading.Lock()
        self._parcels = parcels
        self._state = np.zeros((parcels, 6), np.float32)
        lattice = self._state.reshape(depth * samples, size[1] * samples, size[0] * samples, 6)
        for i, v in enumerate((size[0], size[1], depth)):
            line = (np.arange(v * samples) + 0.5) / samples
            lattice[..., i] = line.reshape((-1,) + (1,) * i)
        self._lib = _load()
        self._address = self._lib.flume_new(*size)
        if not self._address:
            raise MemoryError("No room for the pressure grid")
        self._release = weakref.finalize(self, self._lib.flume_delete, self._address)

    @property
    def volume(self):
        """Volume of a single marker in cubic drawing pixels."""
        return self._volume

    def snapshot(self):
        """Return a detached (N,6) array of xyz, velocity in pixels and seconds."""
        with self._lock:
            data = self._state.astype(float) * self._spacing
            data[:, :3] += self._corner
            return data

    def _solid(self, points):
        import numpy as np

        a = np.array(points, dtype=float, copy=True)
        if a.shape == (0,):
            a = a.reshape(0, 4)
        if a.ndim != 2 or a.shape[1] != 4 or len(a) > 2**20:
            raise ValueError("Use rows of x, y, z, radius for the moving shape")
        a[:, :3] -= self._corner
        a /= self._spacing
        if not np.isfinite(a).all() or np.any(a[:, 3] <= 0) or np.any(abs(a) > 1.0e6):
            raise ValueError("Use finite nearby spheres with positive radii")
        return np.ascontiguousarray(a, dtype=np.float32)

    def advance(self, seconds, before=(), after=()) -> Report:
        """Advance one short step between corresponding clouds of solid spheres.

        The clouds have shape (N,4), with x, y, z and radius in drawing
        units. Their union displaces water. Choose radii at least one cell
        wide. Subdivide motion to cross at most a cell per step. Report.travel
        measures the maximum fluid advection distance in cells, and residual
        is the relative L2 pressure solve error. Large values of either are
        cues to use shorter intervals or raise the projection iteration limit.
        """
        import numpy as np

        if not 1.0e-8 <= seconds <= 1.0:
            raise ValueError("Choose a positive substep up to one second")
        a, b = self._solid(before), self._solid(after)
        if a.shape != b.shape:
            raise ValueError("Motion needs corresponding spheres at both ends")
        movement = np.linalg.norm(a[:, :3] - b[:, :3], axis=1) + abs(a[:, 3] - b[:, 3])
        if np.any(movement > 1.00001):
            raise ValueError("Split the motion so no solid crosses a full cell per step")
        info = np.zeros(4, dtype=np.float64)
        with self._lock:
            u = self._state.copy()
            if u.shape != (self._parcels, 6) or u.dtype != np.float32 or not np.isfinite(u).all():
                raise ValueError("Invalid marker state")
            if np.any(u[:, :3] < 0) or np.any(u[:, :3] >= self._size):
                raise ValueError("Marker outside the tank")
            status = self._lib.flume_step(
                self._address,
                u.ctypes.data,
                len(u),
                a.ctypes.data,
                b.ctypes.data,
                len(b),
                seconds,
                *self._controls,
                info.ctypes.data,
            )
            if status == 2:
                raise MemoryError("No room for the pressure system")
            if status or not np.isfinite(info).all():
                raise ArithmeticError("Unstable water projection, reduce the time step")
            self._state = u
        return Report(int(info[0]), float(info[1]), int(info[2]), float(info[3]))
