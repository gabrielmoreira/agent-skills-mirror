"""Resolve normal-blend Aseprite image and embedded tile layers at native pitch."""

from __future__ import annotations

from collections.abc import Iterable
from PIL import Image

from .ase_data import Aseprite, AsepriteError, Cel


def layer_names(data: Aseprite) -> list[str]:
    """Trimmed display paths including groups. Read raw names on each layer."""
    names = []
    for layer in data.layers:
        parent = layer.parent_index
        names.append(("" if parent is None else names[parent] + "/") + layer.name.strip())
    return names


def visible_layers(data: Aseprite) -> list[int]:
    """Ordered paint layer indices after parent visibility is taken into account."""
    on = []
    for layer in data.layers:
        on.append(layer.visible and (layer.parent_index is None or on[layer.parent_index]))
    return [item.index for item in data.layers if on[item.index] and item.kind != "group"]


def _on_canvas(dst: Image.Image, data: Aseprite, cel: Cel) -> None:
    layer = data.layers[cel.layer_index]
    if layer.blend_mode != 0:
        raise AsepriteError("Layer must use normal blending")
    if cel.image is not None:
        source = cel.image
    else:
        grid = cel.tilemap
        i = layer.tileset_index
        # A document can retain gaps after an embedded tileset is removed.
        tiles = next((entry for entry in data.tilesets if entry.id == i), None)
        if grid is None or tiles is None:
            raise AsepriteError("Missing embedded tileset")
        if tiles.image is None or not tiles.flags & 4:
            raise AsepriteError("Expected embedded tiles with zero as empty")
        w, h = tiles.tile_width, tiles.tile_height
        if grid.width * grid.height * w * h > 16_777_216:
            raise AsepriteError("Oversized tile layer")
        source = Image.new("RGBA", (grid.width * w, grid.height * h))
        for y in range(grid.height):
            for x in range(grid.width):
                code = grid.value_at(x, y)
                index = code & grid.id_mask
                if index == 0:
                    continue
                if index >= tiles.tile_count:
                    raise AsepriteError("Tile index outside atlas")
                tile = tiles.image.crop((0, h * index, w, h * (index + 1)))
                if code & grid.diagonal_flip_mask:
                    if w != h:
                        raise AsepriteError("Only square tiles support diagonal flips")
                    tile = tile.transpose(Image.Transpose.TRANSPOSE)
                if code & grid.x_flip_mask:
                    tile = tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                if code & grid.y_flip_mask:
                    tile = tile.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
                source.paste(tile, (x * w, y * h))
    opacity = cel.opacity * layer.opacity
    if opacity < 255 * 255:
        source = source.copy()
        source.putalpha(source.getchannel("A").point(lambda a: a * opacity / 65025))
    dst.alpha_composite(source, (cel.x, cel.y))


def sheet(data: Aseprite, *, layers: Iterable[int] | None = None, columns=None) -> Image.Image:
    """Composite the selected leaves, including hidden variants on explicit request.

    Rows are in exposure order. Unused cells at the end stay transparent.
    Unsupported blend, z and group settings raise instead of silently flattening.
    """
    if any(node.kind == "group" and (node.opacity != 255 or node.blend_mode) for node in data.layers):
        raise AsepriteError("Isolated group blending is unsupported")
    selected = set(visible_layers(data) if layers is None else layers)
    if any(
        type(i) is not int or not 0 <= i < len(data.layers) or data.layers[i].kind == "group"
        for i in selected
    ):
        raise AsepriteError("Select paint layer indices")
    if columns is None:
        columns = min(len(data.frames), max(1, 2048 // data.width))
    if type(columns) is not int or not 1 <= columns <= len(data.frames):
        raise ValueError("Invalid column count")
    w, h = data.size
    rows = (len(data.frames) + columns - 1) // columns
    if w * h * rows * columns > 16_777_216:
        raise AsepriteError("Oversized sheet")
    out = Image.new("RGBA", (w * columns, h * rows))
    for k, frame in enumerate(data.frames):
        canvas = Image.new("RGBA", data.size)
        for cel in sorted(frame.cels, key=lambda cel: cel.layer_index):
            if cel.layer_index in selected:
                if cel.z_index:
                    raise AsepriteError("Custom cel stacking is unsupported")
                _on_canvas(canvas, data, cel)
        out.paste(canvas, (k % columns * w, k // columns * h))
    return out
