"""Layer coverage in a native rectangle."""

from collections.abc import Sequence
from itertools import chain
from string import ascii_lowercase, ascii_uppercase, digits

from PIL import Image

from .brush import integer

_ASCII_SYMBOLS = ascii_uppercase + ascii_lowercase + digits + "!@$%&*+/?^=;:"


def paint_stack(layers: Sequence[tuple[str, Image.Image]], region: Sequence[int]) -> dict:
    """Read back-to-front RGBA paint layers as front-to-back stacks.

    Symbols are assigned in order of first use, scanning rows from the top left.
    Any nonzero alpha counts, including paint covered by a layer above it.
    """
    if not isinstance(layers, Sequence) or not layers:
        raise ValueError("Provide at least one paint layer")
    names = set()
    size = None
    for layer in layers:
        if not isinstance(layer, (tuple, list)) or len(layer) != 2:
            raise ValueError("Each paint layer needs a name and an RGBA image")
        name, image = layer
        if not isinstance(name, str) or not name.strip():
            raise ValueError("Each paint layer needs a nonempty name")
        if name in names:
            raise ValueError(f"Duplicate paint layer name {name!r}")
        if not isinstance(image, Image.Image) or image.mode != "RGBA":
            raise ValueError(f"Paint layer {name!r} needs an RGBA image")
        if size is not None and image.size != size:
            raise ValueError("All paint layers must have the same size")
        size = image.size
        names.add(name)

    if not isinstance(region, Sequence) or len(region) != 4:
        raise ValueError("Provide an [x, y, width, height] region")
    x, y, width, height = region
    canvas_width, canvas_height = size
    integer(x, 0, canvas_width - 1, label="x")
    integer(y, 0, canvas_height - 1, label="y")
    integer(width, 1, canvas_width - x, label="width")
    integer(height, 1, canvas_height - y, label="height")

    front_to_back = [(name, image.load()) for name, image in reversed(layers)]
    # Use printable characters from the CJK block range after exhausting ASCII.
    unicode_symbols = filter(str.isprintable, map(chr, range(0x3400, 0xA000)))
    available = chain(_ASCII_SYMBOLS, unicode_symbols)
    symbols = {(): "~"}
    key = {}
    rows = []
    for j in range(y, y + height):
        row = []
        for i in range(x, x + width):
            stack = tuple(name for name, pixels in front_to_back if pixels[i, j][3])
            if stack not in symbols:
                symbol = next(available, None)
                if symbol is None:
                    raise ValueError("Too many paint stacks. Read a smaller region.")
                symbols[stack] = symbol
                key[symbol] = list(stack)
            row.append(symbols[stack])
        rows.append("".join(row))
    return {"at": [x, y], "size": [width, height], "rows": rows, "key": key}
