"""Match two drawings at named pixels and check a second contact.

Coordinates are integer offsets from the top left. A placement is a view
onto the source, so make a new one if you insert or move source frames.
"""

from __future__ import annotations

from dataclasses import dataclass

from PIL import Image

from .brush import point
from .drawing import Drawing
from .files import anchor


@dataclass(frozen=True)
class Placement:
    drawing: Drawing
    frame: int
    origin: tuple[int, int]

    def point(self, name):
        """Where does a local landmark land on the canvas?"""
        x, y = anchor(self.drawing, self.frame, name)
        return x + self.origin[0], y + self.origin[1]

    def require(self, name, at):
        """Catch contact drift. Report the exact drawing and signed miss."""
        x, y = self.point(name)
        u, v = point(at)
        if (x, y) != (u, v):
            raise ValueError(
                f"{self.drawing.clip} cel {self.frame} {name} landed at {(x, y)}, "
                f"expected {(u, v)}. Drift ({x - u:+d}, {y - v:+d}) px"
            )
        return self

    def stamp(self, image: Image.Image, *, layer=None, clip=False):
        """Paint onto RGBA. Overhanging transparent margins are always fine."""
        if image.mode != "RGBA":
            raise ValueError("Stamp onto an RGBA canvas")
        doc = self.drawing
        src = doc.flatten(self.frame) if layer is None else doc.layer(layer).images[self.frame]
        x, y = self.origin
        if not clip and (bounds := src.getchannel("A").getbbox()):
            a, b, c, d = bounds
            if a + x < 0 or b + y < 0 or c + x > image.width or d + y > image.height:
                raise ValueError(f"{doc.clip} cel {self.frame} would clip paint at origin {(x, y)}")
        image.alpha_composite(src, (x, y))


def place(drawing, frame=0, *, at, pin="@pivot"):
    """Register a cel by its pivot, a socket, contact:name or None (top left)."""
    x, y = point(at)
    u, v = anchor(drawing, frame, pin)
    return Placement(drawing, frame, (x - u, y - v))
