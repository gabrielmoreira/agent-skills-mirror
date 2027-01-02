"""Re-ink pixel clusters on a double grid. NumPy is needed for this optional pass.

A Ramp describes a single artist ink in the new drawing. Neighbours are read
inside each cell. There is no interpolation across frames, no time-dependent
noise and no partial coverage added by the re-inking pass.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

from PIL import Image

from .brush import rgba
from .drawing import Drawing

RGB = tuple[int, int, int]


@dataclass(frozen=True)
class Ramp:
    shade: RGB
    paint: RGB
    light: RGB
    contour: bool = False
    fixed: bool = False


def refine(
    image: Image.Image, ink: Callable[[RGB], Ramp], *, cell=None, detail=True, thin=True, diagonals=True
) -> Image.Image:
    """Resolve each quadrant using the original neighbours and an artist palette.

    A protected ink always occupies the original 2×2 block. Set thin to
    False for individual parts that need exact contact with other layers.
    The cell is the original (width, height) of one cel, or the whole drawing.
    """
    import numpy as np

    if image.mode != "RGBA":
        image = image.convert("RGBA")
    w, h = image.size
    cw, ch = (w, h) if cell is None else cell
    if not all(type(v) is int and v > 0 for v in (w, h, cw, ch)) or w % cw or h % ch:
        raise ValueError("Cell dimensions must divide the source image")
    if w * h > 8_388_608 or w > 4096 or h > 4096:
        raise ValueError("Split large sheets before re-inking")
    raw = np.asarray(image).view("<u4").reshape(h, w)
    values, ids = np.unique(np.where(raw >> 24, raw, 0), return_inverse=True)
    table = np.zeros((len(values) + 1, 3, 4), dtype=np.uint8)
    line = np.zeros(len(table), dtype=bool)
    fixed = np.zeros_like(line)
    value = np.zeros(len(table), dtype=np.int16)
    for i, pixel in enumerate(values, 1):
        alpha = int(pixel >> 24)
        if not alpha:
            continue
        rgb = tuple((int(pixel) >> shift) & 255 for shift in (0, 8, 16))
        ramp = ink(rgb)
        table[i, :, :3] = ramp.shade, ramp.paint, ramp.light
        table[i, :, 3] = alpha
        line[i] = ramp.contour
        fixed[i] = ramp.fixed or alpha < 224
        r, g, b = ramp.paint
        value[i] = (2 * r + 5 * g + b) // 8
    # Vectorise across films, including rows of tightly packed cels.
    cells = (ids.reshape(h // ch, ch, w // cw, cw).transpose(0, 2, 1, 3) + 1).astype(np.int32)
    cells[table[cells, 1, 3] == 0] = 0
    pad = np.pad(cells, ((0, 0), (0, 0), (1, 1), (1, 1)))
    n = pad[:, :, :-2, 1:-1]
    s = pad[:, :, 2:, 1:-1]
    a = pad[:, :, 1:-1, :-2]
    b = pad[:, :, 1:-1, 2:]
    out = np.empty((*cells.shape[:2], 2 * ch, 2 * cw, 4), dtype=np.uint8)
    cardinal = (n, b, s, a)
    v = value[cells]
    solid = table[:, 1, 3] >= 224
    mutable = ~fixed[cells]
    contour = line[cells] & mutable
    inside = solid[cells] & mutable & ~line[cells]
    turn = (n != s) & (a != b) & mutable
    # A corner must have adjacent support. A floating grain, line tip, or
    # 1-pixel eye never disappears just because the two neighbours are empty.
    for index, (y, x) in enumerate(((0, 1), (1, 1), (1, 0), (0, 0))):
        u, t = cardinal[index], cardinal[(index + 1) % 4]
        back, other = cardinal[(index + 2) % 4], cardinal[(index + 3) % 4]
        new = cells
        tone = np.ones_like(cells, dtype=np.int8)
        if detail:
            if y == 0:
                tone[inside & (v > value[n] + 23)] = 2
            if x == 0:
                tone[inside & (v > value[a] + 32)] = 2
            if y == 1:
                tone[inside & (v > value[s] + 18) & (v >= value[n] - 12)] = 0
            if x == 1:
                tone[inside & (v > value[b] + 30) & (v >= value[a] - 12) & (tone != 2)] = 0
        if thin:
            # Inset one new pixel on the inside of a dark border. Preserve
            # both ends of a stroke and the actual contact of a flat foot.
            horiz = b if x else a
            vert = s if y else n
            away_h = a if x else b
            away_v = n if y else s
            hx = contour & solid[horiz] & ~line[horiz] & ~solid[away_h] & ~fixed[horiz]
            vy = contour & solid[vert] & ~line[vert] & ~solid[away_v] & ~fixed[vert]
            inset = (hx | vy) & (solid[u] | solid[t]) & (solid[back] | solid[other])
            new = np.where(inset, np.where(hx, horiz, vert), cells)
            tone[inset] = 0
        if diagonals:
            cut = turn & (u == t) & ~fixed[u]
            cut &= (cells != 0) | (solid[u] & ~solid[back] & ~solid[other])
            cut &= (u != 0) | (solid[back] & solid[other])
            cut &= (
                (cells == u)
                | (cells == back)
                | (cells == other)
                | (line[cells] == line[u])
                | (cells == 0)
                | (u == 0)
            )
            cut &= cells != u
            cut &= (cells != back) | (cells != other) | (u != 0) | line[cells]
            new = np.where(cut, u, new)
            tone[cut] = 1
        out[:, :, y::2, x::2, :] = table[new, tone]
    return Image.fromarray(out.transpose(0, 2, 1, 3, 4).reshape(2 * h, 2 * w, 4))


def drawing(source: Drawing, ink: Callable[[RGB], Ramp], **options) -> Drawing:
    """Double the editable grid with holds, roles, tags and landmarks intact."""
    from copy import deepcopy

    source.validate()
    palette = {}
    for name, color in source.palette.items():
        red, green, blue, alpha = rgba(color)
        palette[name] = (*ink((red, green, blue)).paint, alpha)
    result = Drawing(
        source.width * 2,
        source.height * 2,
        count=source.count,
        pivot=[v * 2 for v in source.pivot],
        clip=source.clip,
        loop=source.loop,
        palette=palette,
    )
    result.frames = deepcopy(source.frames)
    for frame in result.frames:
        for attr in ("sockets", "contacts", "boxes"):
            marks = getattr(frame, attr)
            for name in marks:
                marks[name] = tuple(v * 2 for v in marks[name])
    result.layers = []
    for layer in source.layers:
        target = result.add_layer(layer.name, layer.role)
        for i, img in enumerate(layer.images):
            if layer.role == "paint":
                target.images[i] = refine(img, ink, **options)
            else:
                target.images[i] = img.resize(result.size, Image.Resampling.NEAREST)
    result.validate()
    return result
