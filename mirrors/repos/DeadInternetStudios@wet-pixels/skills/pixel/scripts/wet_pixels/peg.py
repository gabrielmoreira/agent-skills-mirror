"""Draw around a registered point on a cel, including nested and mirrored parts."""

from __future__ import annotations

from dataclasses import dataclass

from .brush import Brush, point


@dataclass(frozen=True)
class Peg:
    """An integer local coordinate system on a Wet Pixels brush.

    Origins name actual pixels. A child shares the brush and palette of its
    parent. Positive quarter turns are clockwise in screen coordinates.
    Shapes use the brush's normal clipping rules. Stamps check their bounds
    before painting, even when rotated or reflected.
    """

    brush: Brush
    origin: tuple[int, int]
    turns: int = 0
    mirror: bool = False

    def __post_init__(self):
        if not isinstance(self.brush, Brush):
            raise TypeError("Attach a peg to a cel brush")
        object.__setattr__(self, "origin", point(self.origin))
        if type(self.turns) is not int or type(self.mirror) is not bool:
            raise ValueError("Use integer quarter turns and a Boolean reflection")
        object.__setattr__(self, "turns", self.turns % 4)

    def xy(self, x, y):
        """Map a local pixel to the parent cel. Reflection precedes rotation."""
        x, y = point((x, y))
        if self.mirror:
            x = -x
        if self.turns == 1:
            x, y = -y, x
        elif self.turns == 2:
            x, y = -x, -y
        elif self.turns == 3:
            x, y = y, -x
        return (self.origin[0] + x, self.origin[1] + y)

    def at(self, x, y):
        return self.brush.at(*self.xy(x, y))

    def child(self, x, y, *, turns=0, mirror=False):
        if type(turns) is not int or type(mirror) is not bool:
            raise ValueError("Use integer quarter turns and a Boolean reflection")
        return Peg(
            self.brush, self.xy(x, y), self.turns + (-turns if self.mirror else turns), self.mirror ^ mirror
        )

    def dot(self, color, *points):
        self.brush.dot(color, *(self.xy(*p) for p in points))

    def line(self, color, *points, width=1):
        self.brush.line(color, *(self.xy(*p) for p in points), width=width)

    def poly(self, color, *points):
        self.brush.poly(color, *(self.xy(*p) for p in points))

    def _box(self, x0, y0, x1, y1):
        a, b = self.xy(x0, y0)
        c, d = self.xy(x1, y1)
        return min(a, c), min(b, d), max(a, c), max(b, d)

    def rect(self, color, x0, y0, x1, y1):
        self.brush.rect(color, *self._box(x0, y0, x1, y1))

    def ellipse(self, color, x0, y0, x1, y1):
        self.brush.ellipse(color, *self._box(x0, y0, x1, y1))

    def rows(self, x, y, pattern, *, key=None):
        """Apply a text stamp in local axes. Short rows keep their left edge."""
        lines = pattern.strip("\n").splitlines() if isinstance(pattern, str) else pattern
        if not isinstance(lines, (list, tuple)) or not lines or not all(isinstance(s, str) for s in lines):
            raise ValueError("Supply nonempty pixel rows")
        cols = max(map(len, lines))
        if cols == 0:
            raise ValueError("A stamp needs at least one column")
        x, y = point((x, y))
        a, b, c, d = self._box(x, y, x + cols - 1, y + len(lines) - 1)
        if a < 0 or b < 0 or c >= self.brush.image.width or d >= self.brush.image.height:
            raise ValueError("The stamp would clip. Check its width, height or origin")
        data = [list(s.ljust(cols)) for s in lines]
        if self.mirror:
            data = [row[::-1] for row in data]
        for _ in range(self.turns):
            data = list(zip(*data[::-1]))
        self.brush.rows(a, b, ["".join(row) for row in data], key=key)
