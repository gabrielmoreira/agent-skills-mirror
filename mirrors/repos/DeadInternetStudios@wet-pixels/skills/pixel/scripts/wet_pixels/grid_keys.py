"""Use the same glyphs across a batch of grid readings."""

from copy import deepcopy
from itertools import chain

from .brush import CLEAR, hex_color, rgba
from .stack import _ASCII_SYMBOLS


def shared_keys(grids, palette=None) -> list[dict]:
    """Rekey color grids or paint stacks in batch and row order.

    A palette supplies preferred single-character swatches for color grids.
    Each returned grid keeps its own metadata and only the keys it uses.
    """
    batch = []
    stack = None
    for grid in grids:
        key = grid.get("key")
        if not isinstance(key, dict):
            raise ValueError("Provide a key for each grid")
        used = {}
        for glyph in dict.fromkeys(chain.from_iterable(grid["rows"])):
            if glyph in ". ":
                continue
            if glyph == "~":
                used[glyph] = CLEAR
                continue
            if glyph not in key:
                raise ValueError(f"Define {glyph!r} in the grid key")
            value = key[glyph]
            is_stack = isinstance(value, list) and all(isinstance(layer, str) for layer in value)
            if stack is not None and stack != is_stack:
                raise ValueError("Provide a batch of color grids or a batch of paint stacks")
            stack = is_stack
            used[glyph] = tuple(value) if stack else rgba(value)
        batch.append((grid, used))

    preferred = {}
    if palette is not None and not stack:
        preferred = {rgba(palette[k]): k for k in sorted(palette) if len(k) == 1}
    preferred[CLEAR] = "~"
    occupied = set(preferred.values())
    available = (glyph for glyph in _ASCII_SYMBOLS if glyph not in occupied)
    symbols = {}
    result = []
    for grid, used in batch:
        translation = {}
        key = {}
        for old, value in used.items():
            if value not in symbols:
                glyph = preferred.get(value)
                if glyph is None:
                    glyph = next(available, None)
                if glyph is None:
                    # Brush.grid offsets the fallback by the number of values already seen.
                    index = 0x3400 + len(symbols)
                    while index < 0xA000 and chr(index) in occupied:
                        index += 1
                    if index >= 0xA000:
                        raise ValueError("Too many grid keys. Read a smaller batch.")
                    glyph = chr(index)
                symbols[value] = glyph
                occupied.add(glyph)
            glyph = symbols[value]
            translation[ord(old)] = glyph
            if glyph != "~":
                key[glyph] = list(value) if stack else hex_color(value)
        rows = [row.translate(translation) for row in grid["rows"]]
        result.append(deepcopy({**grid, "rows": rows, "key": key}))
    return result
