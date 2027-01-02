#!/usr/bin/env python3
"""Build a 47-tile top-down terrain sheet from five painted sources."""

import argparse
import json
from collections.abc import Collection, Mapping, Sequence
from pathlib import Path

from PIL import Image

from png_input import read_static_png


SOURCE_NAMES = ("island", "horizontal", "vertical", "notch", "fill")
N, E, S, W, NE, SE, SW, NW = 1, 2, 4, 8, 16, 32, 64, 128
BITS = dict(N=N, E=E, S=S, W=W, NE=NE, SE=SE, SW=SW, NW=NW)

_CARDINALS = N | E | S | W
_NEIGHBORS = (
    (0, -1, N),
    (1, 0, E),
    (0, 1, S),
    (-1, 0, W),
    (1, -1, NE),
    (1, 1, SE),
    (-1, 1, SW),
    (-1, -1, NW),
)
# The horizontal, vertical and diagonal bits for the NW, NE, SW and SE crops.
_QUADRANTS = ((W, N, NW), (E, N, NE), (W, S, SW), (E, S, SE))


def normalize_mask(mask: int) -> int:
    """Keep a diagonal bit only when both of its adjacent cardinals are set."""
    if not 0 <= mask <= 255:
        raise ValueError("A neighbor mask must be in 0..255")

    normalized = mask & _CARDINALS
    for horizontal, vertical, diagonal in _QUADRANTS:
        adjacent = horizontal | vertical
        if mask & adjacent == adjacent:
            normalized |= mask & diagonal
    return normalized


_RAW_TO_NORMALIZED = tuple(normalize_mask(raw) for raw in range(256))
_MASKS = tuple(sorted(set(_RAW_TO_NORMALIZED)))


def _tile_size(tiles: Collection[Image.Image]) -> tuple[int, int]:
    if not tiles:
        raise ValueError("Provide at least one tile")
    size = next(iter(tiles)).size
    if min(size) <= 0 or any(tile.mode != "RGBA" or tile.size != size for tile in tiles):
        raise ValueError("Tiles must be RGBA images with the same positive dimensions")
    return size


def _quadrant_source(mask: int, horizontal: int, vertical: int, diagonal: int) -> str:
    if mask & horizontal and mask & vertical:
        return "fill" if mask & diagonal else "notch"
    if mask & horizontal:
        return "horizontal"
    if mask & vertical:
        return "vertical"
    return "island"


def assemble(sources: Mapping[str, Image.Image]) -> dict[int, Image.Image]:
    """Copy source quadrants at their original coordinates for all 47 masks."""
    if sources.keys() != set(SOURCE_NAMES):
        raise ValueError("Provide the five sources " + ", ".join(SOURCE_NAMES))

    width, height = _tile_size(sources.values())
    if width % 2 or height % 2:
        raise ValueError("Source tile width and height must both be even")

    mid_x, mid_y = width // 2, height // 2
    boxes = (
        (0, 0, mid_x, mid_y),
        (mid_x, 0, width, mid_y),
        (0, mid_y, mid_x, height),
        (mid_x, mid_y, width, height),
    )
    variants = {}
    for mask in _MASKS:
        tile = Image.new("RGBA", (width, height))
        for box, directions in zip(boxes, _QUADRANTS):
            name = _quadrant_source(mask, *directions)
            tile.paste(sources[name].crop(box), box[:2])
        variants[mask] = tile
    return variants


def layout(variants: Mapping[int, Image.Image], rows: Sequence[str]) -> Image.Image:
    """Render a rectangular grid of terrain (#) and transparent space (.)."""
    if not rows or not rows[0]:
        raise ValueError("Provide a nonempty map")
    columns = len(rows[0])
    if any(len(row) != columns or set(row) - {"#", "."} for row in rows):
        raise ValueError("Map rows must have the same length and contain only # and .")

    width, height = _tile_size(variants.values())
    sample = Image.new("RGBA", (columns * width, len(rows) * height))
    for y, row in enumerate(rows):
        for x, cell in enumerate(row):
            if cell == ".":
                continue
            raw = 0
            for dx, dy, bit in _NEIGHBORS:
                nx, ny = x + dx, y + dy
                if 0 <= nx < columns and 0 <= ny < len(rows) and rows[ny][nx] == "#":
                    raw |= bit
            mask = _RAW_TO_NORMALIZED[raw]
            if mask not in variants:
                raise ValueError(f"Map needs a tile for mask {mask}")
            sample.paste(variants[mask], (x * width, y * height))
    return sample


def export(directory: str | Path, variants: Mapping[int, Image.Image]) -> dict:
    """Write tiles.png and tiles.json and return the metadata."""
    if variants.keys() != set(_MASKS):
        raise ValueError("Export requires a tile for each of the 47 normalized masks")

    width, height = _tile_size(variants.values())
    columns = 8
    rows = (len(_MASKS) + columns - 1) // columns
    sheet = Image.new("RGBA", (columns * width, rows * height))
    tiles = {}
    for index, mask in enumerate(_MASKS):
        x, y = index % columns * width, index // columns * height
        sheet.paste(variants[mask], (x, y))
        tiles[str(mask)] = {"rect": [x, y, width, height]}

    metadata = {
        "version": 1,
        "image": "tiles.png",
        "cell": [width, height],
        "columns": columns,
        "bits": BITS.copy(),
        "tiles": tiles,
        "raw_to_normalized": {str(raw): mask for raw, mask in enumerate(_RAW_TO_NORMALIZED)},
    }
    destination = Path(directory)
    destination.mkdir(parents=True, exist_ok=True)
    sheet.save(destination / metadata["image"])
    (destination / "tiles.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    return metadata


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in SOURCE_NAMES:
        parser.add_argument(name, type=Path, help=f"Static RGBA PNG for the {name} tile")
    parser.add_argument("-o", "--output", type=Path, required=True, metavar="DIRECTORY")
    parser.add_argument("--map", type=Path, metavar="FILE", help="Render a text map as sample.png")
    args = parser.parse_args(argv)

    try:
        sources = {name: read_static_png(getattr(args, name), modes=("RGBA",)) for name in SOURCE_NAMES}

        variants = assemble(sources)
        sample = None
        if args.map is not None:
            sample = layout(variants, args.map.read_text(encoding="utf-8").splitlines())
        export(args.output, variants)
        if sample is not None:
            sample.save(args.output / "sample.png")
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
