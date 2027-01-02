"""Project a ring of unfurling painted blades onto a pixel drawing.

The profile is a strip of fixed length. Rotating its segments opens the flower
without stretching petal tips. Use separate whorls to art direct the overlap.
The same rig works for a seed head, a cone, or a leaf rosette.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from math import cos, hypot, isfinite, pi, sin, sqrt, tau


Point = tuple[float, float]
Axis = tuple[float, float, float]


@dataclass(frozen=True)
class Mount:
    """Transport a painting on a disc to a new axis, without an extra spin.

    x points right, y down, depth toward the painter. The normal need
    not have unit length. The disc starts facing out of the picture.
    Rotate through the smaller angle. For the antipodal pose, where an
    infinity of half turns are possible, leave the x axis fixed.
    """

    normal: Axis
    u: Axis = field(init=False)
    v: Axis = field(init=False)
    n: Axis = field(init=False)

    def __post_init__(self):
        if len(self.normal) != 3 or not all(isfinite(x) for x in self.normal):
            raise ValueError("Give the mount a finite 3D normal")
        scale = max(map(abs, self.normal))
        if not scale:
            raise ValueError("The zero vector has no direction")
        x, y, z = (q / scale for q in self.normal)
        h = hypot(x, y, z)
        x, y, z = x / h, y / h, z / h
        # Resolve azimuth independently to keep a unit basis even when
        # x and y become subnormal next to a much larger negative z.
        a, b = self.normal[:2]
        across = max(abs(a), abs(b))
        if across:
            a, b = a / across, b / across
            r = hypot(a, b)
            a, b = a / r, b / r
        else:
            a, b = 0.0, 1.0
        w = 1.0 - z
        object.__setattr__(self, "u", (1.0 - w * a * a, -w * a * b, -x))
        object.__setattr__(self, "v", (-w * a * b, 1.0 - w * b * b, -y))
        object.__setattr__(self, "n", (x, y, z))

    def at(self, x: float, y: float, h: float = 0.0) -> Axis:
        """Map ring coordinates and axial height to a point relative to the root."""
        a, b, c = self.u, self.v, self.n
        return (
            a[0] * x + b[0] * y + c[0] * h,
            a[1] * x + b[1] * y + c[1] * h,
            a[2] * x + b[2] * y + c[2] * h,
        )


@dataclass(frozen=True)
class Blade:
    index: int
    facing: Point
    depth: float
    left: tuple[Point, ...]
    vein: tuple[Point, ...]
    right: tuple[Point, ...]

    @property
    def border(self) -> tuple[Point, ...]:
        """Clockwise or anticlockwise according to the visible side of the blade."""
        return self.left + self.right[-2:0:-1]

    def pixels(self, part: str = "border") -> list[tuple[int, int]]:
        if part not in {"border", "left", "vein", "right"}:
            raise ValueError(f"No such petal stroke {part!r}")
        return [(round(x), round(y)) for x, y in getattr(self, part)]


@dataclass(frozen=True)
class Whorl:
    """Open from the vertical by the given angle in radians.

    Sight is the apparent ratio of minor to major axis of a level circle.
    Curl adds an angular difference between the root and tip. Use cup to
    lift the margins, or a negative value to turn them down.
    """

    count: int
    length: float
    width: float
    phase: float = 0.0
    curl: float = 0.0
    cup: float = 0.0
    radius: float = 0.0
    sight: float = 0.46

    def __post_init__(self):
        if type(self.count) is not int or self.count < 1:
            raise ValueError("Positive blade count required")
        if not all(
            isfinite(x)
            for x in (self.length, self.width, self.phase, self.curl, self.cup, self.radius, self.sight)
        ):
            raise ValueError("Finite whorl dimensions required")
        if min(self.length, self.width) <= 0 or not 0 <= self.sight <= 1 or self.radius < 0:
            raise ValueError("Check sight and blade dimensions")

    def open(
        self, root: Point, angle: float, *, sway: float = 0.0, steps: int = 6, mount: Mount | None = None
    ) -> tuple[Blade, ...]:
        """Return blades back first, without snapping intermediate points.

        A mount overrides sight. Facing stays in the material plane, so
        details follow the same petal as the entire head turns. Mounted
        depths are actual projected tip depths relative to the root.
        """
        if type(steps) is not int or steps < 2:
            raise ValueError("Use at least two links per petal")
        if not all(isfinite(x) for x in (*root, angle, sway)):
            raise ValueError("Expected a finite opening, position and sway")
        x0, y0 = root
        vertical = sqrt(1 - self.sight**2)
        profile = [(self.radius, 0.0, 0.0, 0.0)]
        r = self.radius
        h = 0.0
        for j in range(1, steps + 1):
            t = j / steps
            a = angle + self.curl * (t - 0.5 / steps - 0.5)
            r += sin(a) * self.length / steps
            h += cos(a) * self.length / steps
            breadth = sin(t * pi) ** 0.77 * (0.78 + 0.45 * t) if j < steps else 0.0
            profile.append((r, h, breadth * self.width * 0.5, sway * t * t))
        result = []
        for i in range(self.count):
            phi = self.phase + i * tau / self.count
            c, s = cos(phi), sin(phi)
            left = []
            vein = []
            right = []
            depth = s * r
            if mount is not None:
                lx, ly, _ = mount.at(s, -c, self.cup)
                rx, ry, _ = mount.at(-s, c, self.cup)
                for rho, height, w, bend in profile:
                    x, y, depth = mount.at(c * rho, s * rho, height)
                    x += x0 + bend
                    y += y0
                    left.append((x + w * lx, y + w * ly))
                    right.append((x + w * rx, y + w * ry))
                    vein.append((x, y))
                result.append(Blade(i, (c, s), depth, tuple(left), tuple(vein), tuple(right)))
                continue
            for rho, height, w, bend in profile:
                x = x0 + c * rho + bend
                y = y0 + s * rho * self.sight - vertical * height
                lip = self.cup * w * vertical
                left.append((x + s * w, y - c * w * self.sight - lip))
                right.append((x - s * w, y + c * w * self.sight - lip))
                vein.append((x, y))
            result.append(Blade(i, (c, s), s * r, tuple(left), tuple(vein), tuple(right)))
        return tuple(sorted(result, key=lambda p: (p.depth, p.index)))
