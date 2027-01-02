"""Mask single pieces of a flat-colour drawing for register printing.

Find four-connected, equal-colour islands without joining adjacent cels.
A print can vary with its location inside a cel. Duplicate exposures and a
repacked sheet keep their marks. There is no global random or noise state.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any
from PIL import Image


@dataclass(frozen=True)
class Piece:
    rgb: tuple[int, int, int]
    alpha: int
    # Position on the entire source sheet and relative to the owning cel.
    left: int
    top: int
    x: int
    y: int
    width: int
    height: int
    area: int
    _mask: Any = field(repr=False, compare=False)

    def cutout(self, scale=1):
        """Return the exact binary L mask at a whole-number scale."""
        import numpy as np

        if type(scale) is not int or scale < 1:
            raise ValueError("Expected a positive integer scale")
        result = Image.fromarray(np.where(self._mask, 255, 0).astype("uint8"))
        if scale != 1:
            result = result.resize((self.width * scale, self.height * scale), Image.Resampling.NEAREST)
        return result

    @property
    def seed(self):
        """Deterministic print variation, independent of sheet layout and colour."""
        z = (
            self.x * 1597334677
            + self.y * 3812015801
            + self.width * 2246822519
            + self.height * 3266489917
            + self.area * 374761393
        ) & 0xFFFFFFFF
        z ^= z >> 16
        z = (z * 0x7FEB352D) & 0xFFFFFFFF
        z ^= z >> 15
        return z


def _labels(raw, cw, ch):
    import numpy as np

    h, w = raw.shape
    ix = np.arange(w * h, dtype=np.int32).reshape(h, w)
    across = (raw[:, 1:] == raw[:, :-1]) & (raw[:, 1:] >> 24 != 0)
    down = (raw[1:, :] == raw[:-1, :]) & (raw[1:, :] >> 24 != 0)
    across[:, cw - 1 :: cw] = False
    down[ch - 1 :: ch, :] = False
    horizontal = ix[:, 1:][across]
    vertical = ix[1:, :][down]
    a = np.concatenate((horizontal, vertical))
    b = np.concatenate((horizontal - 1, vertical - w))
    parent = ix.ravel().copy()
    while a.size:
        aa, bb = parent[a], parent[b]
        changed = aa != bb
        a, b = aa[changed], bb[changed]
        if not a.size:
            break
        np.minimum.at(parent, np.maximum(a, b), np.minimum(a, b))
        while True:
            p = parent[parent]
            if np.array_equal(parent, p):
                break
            parent = p
    return parent.reshape(h, w)


def pieces(image, *, cell=None, minimum=1, opaque=True):
    """Yield pieces in topmost source pixel order. Minimum measures source area.

    The default skips antialiased or partially transparent colours.
    """
    import numpy as np

    if type(minimum) is not int or minimum < 1:
        raise ValueError("Minimum area must be a positive integer")
    if cell is not None and (not isinstance(cell, (tuple, list)) or len(cell) != 2):
        raise ValueError("Expected a pair for cell dimensions")
    cw, ch = image.size if cell is None else cell
    w, h = image.size
    if not all(type(v) is int and v > 0 for v in (w, h, cw, ch)) or w % cw or h % ch:
        raise ValueError("Cell dimensions must divide the source")
    raw = np.asarray(image.convert("RGBA")).view("<u4").reshape(h, w)
    if opaque:
        raw = np.where(raw >> 24 == 255, raw, 0)
    # Work in complete rows of cels, bounding temporary storage for ordinary sheets.
    stride = max(1, 768000 // (ch * w)) * ch
    for start in range(0, h, stride):
        chunk = raw[start : start + stride]
        ys, xs = np.nonzero(chunk >> 24)
        if not len(xs):
            continue
        labels = _labels(chunk, cw, ch)
        idx = labels[ys, xs]
        areas = np.bincount(idx)
        roots = np.flatnonzero(areas >= minimum)
        if not len(roots):
            continue
        left = np.full(len(areas), w, np.int32)
        top = np.full(len(areas), h, np.int32)
        right = np.zeros(len(areas), np.int32)
        bottom = np.zeros(len(areas), np.int32)
        for floor, ceil, values in ((left, right, xs), (top, bottom, ys)):
            np.minimum.at(floor, idx, values)
            np.maximum.at(ceil, idx, values)
        for r in roots:
            x, y = int(left[r]), int(top[r])
            endx, endy = int(right[r]) + 1, int(bottom[r]) + 1
            color = int(chunk.flat[r]).to_bytes(4, "little")
            yield Piece(
                tuple(color[:3]),
                color[3],
                x,
                start + y,
                x % cw,
                y % ch,
                endx - x,
                endy - y,
                int(areas[r]),
                labels[y:endy, x:endx] == r,
            )


def register(source, painted, make_print, *, cell=None, minimum=1):
    """Overlay RGBA prints through original islands, keeping painted coverage.

    The callback receives (piece, scale). Return a piece-sized stamp in
    drawing pixels or None to leave it untouched. A transparent stamp pixel
    leaves the current paint visible. Opacity controls paint mixing only.
    """
    from PIL import ImageChops

    if painted.mode != "RGBA" or source.width < 1:
        raise ValueError("Expected RGBA for the painting and a nonempty source")
    scale = painted.width // source.width
    if not scale or (scale * source.width, scale * source.height) != painted.size:
        raise ValueError("Expected an equal integer scale on both axes")
    out = painted.copy()
    for piece in pieces(source, cell=cell, minimum=minimum):
        stamp = make_print(piece, scale)
        if stamp is None:
            continue
        if stamp.mode != "RGBA" or stamp.size != (piece.width * scale, piece.height * scale):
            raise ValueError("Expected an RGBA print exactly the size of the enlarged piece")
        origin = (piece.left * scale, piece.top * scale)
        mask = ImageChops.multiply(piece.cutout(scale), stamp.getchannel("A"))
        out.paste(stamp, origin, mask)
    out.putalpha(painted.getchannel("A"))
    return out
