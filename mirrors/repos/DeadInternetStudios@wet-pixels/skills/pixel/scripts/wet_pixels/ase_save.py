"""Write editable RGBA Aseprite documents from isolated layer sheets."""

from __future__ import annotations

import struct
import zlib
from collections.abc import Mapping

from PIL import Image

from . import ase_data
from .ase_data import Aseprite, AsepriteError, Palette


class _Writer:
    def __init__(self, frame_count: int):
        self.size = 128 + 16 * frame_count
        if self.size > ase_data._MAX_FILE_BYTES:
            raise AsepriteError("Aseprite output exceeds the file size limit")
        self.chunks: list[list[bytes]] = [[] for _ in range(frame_count)]
        self.chunk_count = 0
        self.budget = ase_data._Budget()

    def add(self, frame: int, kind: int, payload: bytes | bytearray) -> None:
        size = len(payload) + 6
        self.size += size
        self.chunk_count += 1
        if self.size > ase_data._MAX_FILE_BYTES:
            raise AsepriteError("Aseprite output exceeds the file size limit")
        if self.chunk_count > ase_data._MAX_CHUNKS:
            raise AsepriteError("Aseprite output exceeds the chunk count limit")
        self.chunks[frame].append(struct.pack("<IH", size, kind) + payload)

    def finish(self, doc: Aseprite, size: tuple[int, int], grid: tuple[int, int, int, int]) -> bytes:
        palette_size = len(doc.palette or ())
        header = struct.pack(
            "<IHHHHHIH8xB3xHBBhhHH84x",
            self.size,
            0xA5E0,
            len(doc.frames),
            *size,
            32,
            doc.header_flags,
            0,
            doc.transparent_index,
            palette_size if palette_size <= 65535 else 0,
            1,
            1,
            *grid,
        )
        blocks = [header]
        for frame, chunks in zip(doc.frames, self.chunks):
            count = len(chunks)
            size = 16 + sum(map(len, chunks))
            old_count, new_count = (count, 0) if count < 0xFFFF else (0xFFFF, count)
            blocks.append(struct.pack("<IHHH2xI", size, 0xF1FA, old_count, frame.duration_ms, new_count))
            blocks.extend(chunks)
        return b"".join(blocks)


def _integer(value: int, minimum: int, maximum: int, label: str) -> None:
    if type(value) is not int or not minimum <= value <= maximum:
        raise AsepriteError(f"Invalid Aseprite {label}")


def _string(value: str) -> bytes:
    if not isinstance(value, str):
        raise AsepriteError("Expected an Aseprite string")
    try:
        data = value.encode("utf-8")
    except UnicodeEncodeError as error:
        raise AsepriteError("Invalid Unicode in Aseprite string") from error
    if len(data) > 65535:
        raise AsepriteError("Aseprite string exceeds the length limit")
    return struct.pack("<H", len(data)) + data


def _write_layers(writer: _Writer, doc: Aseprite) -> dict[int, str]:
    if len(doc.layers) > ase_data._MAX_LAYERS:
        raise AsepriteError("Aseprite layer data exceeds the limit")
    leaves = {}
    path: list[int] = []
    for index, layer in enumerate(doc.layers):
        _integer(layer.index, index, index, "layer index")
        _integer(layer.child_level, 0, min(len(path), 65535), "layer depth")
        _integer(layer.flags, 0, 65535, "layer flags")
        _integer(layer.opacity, 0, 255, "layer opacity")
        _integer(layer.blend_mode, 0, 18, "layer blend mode")
        del path[layer.child_level :]
        parent = path[-1] if path else None
        if layer.parent_index != parent or (parent is not None and doc.layers[parent].kind != "group"):
            raise AsepriteError("An Aseprite layer parent must be its enclosing group")
        path.append(index)
        group = layer.kind == "group"
        if group:
            if layer.opacity != 255 or layer.blend_mode:
                raise AsepriteError("Isolated group blending is unsupported")
        elif layer.kind in ("image", "tilemap"):
            leaves[index] = layer.name
        else:
            raise AsepriteError("Unsupported Aseprite layer type")
        if doc.header_flags & 4:
            if not isinstance(layer.uuid, bytes) or len(layer.uuid) != 16:
                raise AsepriteError("Expected a 16-byte Aseprite layer UUID")
        elif layer.uuid is not None:
            raise AsepriteError("Aseprite layer UUID requires the header flag")
        payload = struct.pack(
            "<HHH4xHB3x", layer.flags, int(group), layer.child_level, layer.blend_mode, 255
        )
        writer.add(0, 0x2004, payload + _string(layer.name) + (layer.uuid or b""))
    return leaves


def _write_tags(writer: _Writer, doc: Aseprite) -> None:
    if len(doc.tags) > ase_data._MAX_TAGS:
        raise AsepriteError("Aseprite tag data exceeds the limit")
    for first in range(0, len(doc.tags), 65535):
        tags = doc.tags[first : first + 65535]
        payload = bytearray(struct.pack("<H8x", len(tags)))
        for tag in tags:
            _integer(tag.from_frame, 0, len(doc.frames) - 1, "tag range")
            _integer(tag.to_frame, tag.from_frame, len(doc.frames) - 1, "tag range")
            _integer(tag.repeat, 0, 65535, "tag repeat count")
            if tag.direction not in ase_data._DIRECTIONS:
                raise AsepriteError("Invalid Aseprite tag direction")
            direction = ase_data._DIRECTIONS.index(tag.direction)
            payload.extend(struct.pack("<HHBH10x", tag.from_frame, tag.to_frame, direction, tag.repeat))
            payload.extend(_string(tag.name))
            if len(payload) + writer.size + 6 > ase_data._MAX_FILE_BYTES:
                raise AsepriteError("Aseprite output exceeds the file size limit")
        writer.add(0, 0x2018, payload)


def _palette_range(writer: _Writer, frame: int, size: int, first: int, colors: Palette) -> None:
    writer.budget.palette(len(colors))
    payload = bytearray(struct.pack("<III8x", size, first, first + len(colors) - 1))
    for color in colors:
        if not isinstance(color, ase_data.PaletteColor) or len(color.rgba) != 4:
            raise AsepriteError("Invalid Aseprite palette color")
        for channel in color.rgba:
            _integer(channel, 0, 255, "palette channel")
        payload.extend(struct.pack("<HBBBB", color.name is not None, *color.rgba))
        if color.name is not None:
            payload.extend(_string(color.name))
        if len(payload) + writer.size + 6 > ase_data._MAX_FILE_BYTES:
            raise AsepriteError("Aseprite output exceeds the file size limit")
    writer.add(frame, 0x2019, payload)


def _write_palette(writer: _Writer, frame: int, palette: Palette | None, old: Palette | None) -> None:
    if palette == old:
        return
    if palette is None or (not palette and old):
        raise AsepriteError("Aseprite palette cannot be removed")
    if not palette:
        writer.add(frame, 0x0004, b"\x00\x00")
        return
    _integer(len(palette), 1, 65536, "palette size")
    keep = next((i for i, color in enumerate(palette) if color is not None), None)
    if keep is None:
        raise AsepriteError("Aseprite palette must contain a defined color")

    previous = old or ()
    # Shrink and expand when a palette update clears a previously populated slot.
    cleared = next(
        (i for i, (new, before) in enumerate(zip(palette, previous)) if new is None and before is not None),
        None,
    )
    if cleared is not None:
        if keep >= cleared:
            raise AsepriteError("Invalid Aseprite palette reset")
        _palette_range(writer, frame, cleared, keep, palette[keep : keep + 1])
        previous = previous[:cleared]
    writer.budget.palette(len(palette) + max(0, len(palette) - len(previous)))
    first = None
    wrote_range = False
    for i in range(len(palette) + 1):
        if (
            i < len(palette)
            and palette[i] is not None
            and (i >= len(previous) or palette[i] != previous[i])
        ):
            if first is None:
                first = i
        elif first is not None:
            _palette_range(writer, frame, len(palette), first, palette[first:i])
            first = None
            wrote_range = True
    if not wrote_range:
        _palette_range(writer, frame, len(palette), keep, palette[keep : keep + 1])


def _write_frame_metadata(writer: _Writer, doc: Aseprite) -> dict[int, dict[int, int | None]]:
    links: dict[int, dict[int, int | None]] = {}
    palette = None
    for index, frame in enumerate(doc.frames):
        _integer(frame.duration_ms, 0, 65535, "frame duration")
        _write_palette(writer, index, frame.palette, palette)
        palette = frame.palette
        for cel in frame.cels:
            _integer(cel.layer_index, 0, len(doc.layers) - 1, "cel layer index")
            layer = doc.layers[cel.layer_index]
            if layer.kind == "group":
                raise AsepriteError("A group cannot contain an Aseprite cel")
            if layer.blend_mode:
                raise AsepriteError("Layer must use normal blending")
            if cel.z_index:
                raise AsepriteError("Custom cel stacking is unsupported")
            frames = links.setdefault(cel.layer_index, {})
            if index in frames:
                raise AsepriteError("Duplicate Aseprite cel for a layer and frame")
            if cel.linked_frame is not None:
                _integer(cel.linked_frame, 0, len(doc.frames) - 1, "linked frame")
            frames[index] = cel.linked_frame
    return links


def _link_roots(links: dict[int, int | None]) -> dict[int, int]:
    roots: dict[int, int] = {}
    for frame, source in links.items():
        if source is None or frame in roots:
            continue
        visited: set[int] = set()
        current = frame
        while current not in roots:
            if current in visited or current not in links:
                raise AsepriteError("Invalid Aseprite cel link")
            visited.add(current)
            target = links[current]
            if target is None:
                break
            current = target
        root = roots.get(current, current)
        for member in visited:
            roots[member] = root
    return roots


def _write_cels(
    writer: _Writer,
    doc: Aseprite,
    layer: int,
    sheet: Image.Image,
    size: tuple[int, int],
    columns: int,
    links: dict[int, int | None],
) -> None:
    width, height = size
    roots = _link_roots(links)
    first_matching: dict[tuple[int, int, int, bytes], int] = {}
    matches: dict[int, int] = {}
    for frame in range(len(doc.frames)):
        left, top = frame % columns * width, frame // columns * height
        canvas = sheet.crop((left, top, left + width, top + height))
        bbox = canvas.getbbox()
        if bbox is None:
            continue
        if doc.layers[layer].blend_mode:
            raise AsepriteError("Layer must use normal blending")
        # Cel offsets are signed words. Extend the crop if a mark starts beyond that range.
        x, y = min(bbox[0], 32767), min(bbox[1], 32767)
        crop = canvas.crop((x, y, bbox[2], bbox[3]))
        pixels = Image.new("RGBA", crop.size)
        pixels.alpha_composite(crop)
        compressed = zlib.compress(pixels.tobytes())
        if frame in roots:
            key = (roots[frame], *pixels.size, compressed)
            previous = first_matching.setdefault(key, frame)
            matches[frame] = previous
            if previous != frame:
                direct = links[frame]
                target = direct if direct is not None and matches.get(direct) == previous else previous
                payload = struct.pack("<HhhBHh5xH", layer, x, y, 255, 1, 0, target)
                writer.add(frame, 0x2005, payload)
                continue
        writer.budget.pixels(*pixels.size)
        payload = struct.pack("<HhhBHh5xHH", layer, x, y, 255, 2, 0, *pixels.size) + compressed
        writer.add(frame, 0x2005, payload)


def encode_aseprite(
    doc: Aseprite,
    sheets: Mapping[int, Image.Image],
    *,
    scale: int = 2,
    columns: int | None = None,
    grid: tuple[int, int, int, int] | None = None,
) -> bytes:
    """Encode edited RGBA sheets from explicit leaves at scaled canvas pitch.

    Pass one sheet per image or tilemap layer, including hidden layers. The default
    columns use the source width, as in ``ase_layers.sheet``. Output cels use the
    sheet's baked alpha. Blank frames have no cel for that layer. Tilemaps become
    image layers. If supplied, grid is ``(x, y, width, height)`` in output pixels.
    """
    if not isinstance(doc, Aseprite):
        raise AsepriteError("Expected a decoded Aseprite document")
    _integer(doc.header_flags, 0, 7, "header flags")
    _integer(doc.transparent_index, 0, 255, "transparent index")
    _integer(doc.width, 1, 65535, "source canvas width")
    _integer(doc.height, 1, 65535, "source canvas height")
    frame_count = len(doc.frames)
    _integer(frame_count, 1, 65535, "frame count")
    _integer(scale, 1, 65535, "output scale")
    if columns is None:
        columns = min(frame_count, max(1, 2048 // doc.width))
    _integer(columns, 1, frame_count, "column count")
    width, height = doc.width * scale, doc.height * scale
    _integer(width, 1, 65535, "output canvas width")
    _integer(height, 1, 65535, "output canvas height")
    rows = (frame_count + columns - 1) // columns
    sheet_size = width * columns, height * rows
    if sheet_size[0] * sheet_size[1] > ase_data._MAX_IMAGE_PIXELS:
        raise AsepriteError("Oversized output sheet")
    if grid is None:
        grid = (0, 0, 0, 0)
    else:
        if not isinstance(grid, tuple) or len(grid) != 4:
            raise AsepriteError("Expected an Aseprite grid with four integers")
        _integer(grid[0], -32768, 32767, "grid x")
        _integer(grid[1], -32768, 32767, "grid y")
        _integer(grid[2], 1, 65535, "grid width")
        _integer(grid[3], 1, 65535, "grid height")

    writer = _Writer(frame_count)
    layers = _write_layers(writer, doc)
    if (
        not isinstance(sheets, Mapping)
        or any(type(index) is not int for index in sheets)
        or set(sheets) != layers.keys()
    ):
        raise AsepriteError("Expected exactly one sheet per Aseprite paint layer")
    remainder = frame_count % columns
    for index, name in layers.items():
        image = sheets[index]
        if not isinstance(image, Image.Image) or image.mode != "RGBA" or image.size != sheet_size:
            raise AsepriteError(f"Expected a {sheet_size[0]}×{sheet_size[1]} RGBA sheet for layer {name!r}")
        if remainder and image.crop((remainder * width, (rows - 1) * height, *sheet_size)).getbbox():
            raise AsepriteError(f"Nontransparent unused sheet cells for layer {name!r}")
    _write_tags(writer, doc)
    source_links = _write_frame_metadata(writer, doc)
    for index in layers:
        _write_cels(
            writer, doc, index, sheets[index], (width, height), columns, source_links.get(index, {})
        )
    return writer.finish(doc, (width, height), grid)
