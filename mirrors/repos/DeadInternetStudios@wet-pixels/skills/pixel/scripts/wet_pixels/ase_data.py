"""Read Aseprite sprite data from local files or bytes without compositing layers."""

from __future__ import annotations

import os
import stat
import struct
import zlib
from dataclasses import dataclass, field
from operator import index as integer_index
from pathlib import Path

from PIL import Image

_MAX_FILE_BYTES = 128 * 1024 * 1024
_MAX_IMAGE_PIXELS = 16 * 1024 * 1024
_MAX_PIXEL_BYTES = 128 * 1024 * 1024
_MAX_CHUNKS = 250_000
_MAX_LAYERS = 65_536
_MAX_TAGS = 65_536
_MAX_PALETTE_SLOTS = 1_000_000
_DIRECTIONS = ("forward", "reverse", "ping_pong", "ping_pong_reverse")
_LAYER_TYPES = ("image", "group", "tilemap")


class AsepriteError(ValueError):
    """The Aseprite file is malformed, unsupported, or exceeds a decode limit."""


@dataclass(frozen=True, slots=True)
class PaletteColor:
    """A stored palette color with its optional name."""

    rgba: tuple[int, int, int, int]
    name: str | None = None


Palette = tuple[PaletteColor | None, ...]


@dataclass(frozen=True, slots=True)
class Layer:
    """A layer in file order. Its optional UUID contains the 16 bytes stored in the file."""

    index: int
    name: str
    kind: str
    child_level: int
    parent_index: int | None
    opacity: int
    blend_mode: int
    flags: int
    tileset_index: int | None
    uuid: bytes | None = None

    @property
    def visible(self) -> bool:
        """The layer's visibility flag, independent of its ancestors."""
        return bool(self.flags & 1)


@dataclass(frozen=True, slots=True)
class Tag:
    """An inclusive zero-based frame range. A repeat value of zero means infinite."""

    name: str
    from_frame: int
    to_frame: int
    direction: str
    repeat: int


@dataclass(frozen=True, slots=True)
class Tilemap:
    """A row-major tile grid. Its masks describe IDs and flips in the little-endian entries."""

    width: int
    height: int
    bits_per_tile: int
    id_mask: int
    x_flip_mask: int
    y_flip_mask: int
    diagonal_flip_mask: int
    data: bytes = field(repr=False)

    def value_at(self, x: int, y: int) -> int:
        """Return the packed ID and flags at a zero-based tile coordinate."""
        x, y = integer_index(x), integer_index(y)
        if not (0 <= x < self.width and 0 <= y < self.height):
            raise IndexError("Tile coordinate outside cel")
        stride = self.bits_per_tile // 8
        offset = (y * self.width + x) * stride
        return int.from_bytes(self.data[offset : offset + stride], "little")


@dataclass(frozen=True, slots=True)
class Tileset:
    """Tileset metadata and the embedded RGBA sheet, with tiles stacked vertically."""

    id: int
    name: str
    tile_width: int
    tile_height: int
    tile_count: int
    base_index: int
    flags: int
    external_file_id: int | None
    external_tileset_id: int | None
    image: Image.Image | None = field(repr=False)


@dataclass(frozen=True, slots=True)
class Cel:
    """Cel pixels or tile entries with signed canvas placement and independent opacity.

    Linked cels can share an image. Copy it before making edits. Precise bounds,
    when present, are (x, y, width, height) in canvas pixels.
    """

    layer_index: int
    x: int
    y: int
    opacity: int
    z_index: int
    linked_frame: int | None
    precise_bounds: tuple[float, float, float, float] | None
    image: Image.Image | None = field(repr=False)
    tilemap: Tilemap | None = None


@dataclass(frozen=True, slots=True)
class Frame:
    """Frame hold in milliseconds, cels in file order, and its active palette if present."""

    duration_ms: int
    cels: tuple[Cel, ...]
    palette: Palette | None = field(repr=False)


@dataclass(frozen=True, slots=True)
class Aseprite:
    """The canvas dimensions and uncomposited sprite data in file order."""

    width: int
    height: int
    color_depth: int
    transparent_index: int
    header_flags: int
    frames: tuple[Frame, ...]
    layers: tuple[Layer, ...]
    tags: tuple[Tag, ...]
    tilesets: tuple[Tileset, ...]

    @property
    def size(self) -> tuple[int, int]:
        """The common canvas size for all frames."""
        return self.width, self.height

    @property
    def palette(self) -> Palette | None:
        """The first available frame palette. Use each frame's palette for later changes."""
        return next((frame.palette for frame in self.frames if frame.palette is not None), None)


class _Reader:
    def __init__(self, data: memoryview, label: str):
        self.data = data
        self.label = label
        self.offset = 0

    @property
    def remaining(self) -> int:
        return len(self.data) - self.offset

    def take(self, count: int) -> memoryview:
        end = self.offset + count
        if end > len(self.data):
            raise AsepriteError(f"Truncated Aseprite {self.label}")
        data = self.data[self.offset : end]
        self.offset = end
        return data

    def unpack(self, layout: str) -> tuple:
        layout = "<" + layout
        return struct.unpack(layout, self.take(struct.calcsize(layout)))

    def string(self) -> str:
        (size,) = self.unpack("H")
        try:
            return bytes(self.take(size)).decode("utf-8")
        except UnicodeDecodeError as error:
            raise AsepriteError("Invalid UTF-8 in Aseprite string") from error

    def finish(self) -> None:
        if self.remaining:
            raise AsepriteError(f"Trailing bytes in Aseprite {self.label}")


@dataclass(slots=True)
class _CelRecord:
    layer_index: int
    x: int
    y: int
    opacity: int
    kind: int
    z_index: int
    payload: memoryview
    linked_frame: int | None
    precise_bounds: tuple[float, float, float, float] | None = None


@dataclass(slots=True)
class _FrameRecord:
    duration_ms: int
    cels: dict[int, _CelRecord]
    palette: Palette | None


@dataclass(slots=True)
class _Budget:
    pixel_bytes: int = 0
    palette_slots: int = 0

    def pixels(self, width: int, height: int, stride: int = 4) -> int:
        area = width * height
        if not width or not height or area > _MAX_IMAGE_PIXELS:
            raise AsepriteError("Invalid or oversized Aseprite pixel dimensions")
        self.pixel_bytes += area * max(4, stride)
        if self.pixel_bytes > _MAX_PIXEL_BYTES:
            raise AsepriteError("Aseprite decoded pixel data exceeds 128 MiB")
        return area * stride

    def palette(self, size: int) -> None:
        self.palette_slots += size
        if self.palette_slots > _MAX_PALETTE_SLOTS:
            raise AsepriteError("Aseprite palette data exceeds the decode limit")


def _layer(reader: _Reader, layers: list[Layer], path: list[int], header_flags: int) -> Layer:
    index = len(layers)
    if index >= _MAX_LAYERS:
        raise AsepriteError("Aseprite layer data exceeds the decode limit")
    flags, kind, level, blend, opacity = reader.unpack("HHH4xHB3x")
    name = reader.string()
    (tileset,) = reader.unpack("I") if kind == 2 else (None,)
    uuid = bytes(reader.take(16)) if header_flags & 4 else None
    reader.finish()
    if kind >= len(_LAYER_TYPES) or level > len(path):
        raise AsepriteError("Invalid Aseprite layer type or depth")
    del path[level:]
    parent = path[-1] if path else None
    if parent is not None and layers[parent].kind != "group":
        raise AsepriteError("An Aseprite layer parent must be a group")
    if kind == 1:
        if not header_flags & 2:
            blend, opacity = 0, 255
    elif not header_flags & 1:
        opacity = 255
    path.append(index)
    return Layer(index, name, _LAYER_TYPES[kind], level, parent, opacity, blend, flags, tileset, uuid)


def _tags(reader: _Reader, frame_count: int, tags: list[Tag]) -> None:
    (count,) = reader.unpack("H8x")
    if len(tags) + count > _MAX_TAGS:
        raise AsepriteError("Aseprite tag data exceeds the decode limit")
    for _ in range(count):
        first, last, direction, repeat = reader.unpack("HHBH10x")
        if first > last or last >= frame_count or direction >= len(_DIRECTIONS):
            raise AsepriteError("Invalid Aseprite tag range or direction")
        tags.append(Tag(reader.string(), first, last, _DIRECTIONS[direction], repeat))
    reader.finish()


def _palette(
    reader: _Reader, kind: int, colors: list[PaletteColor | None], old_size: int, budget: _Budget
) -> None:
    if kind == 0x2019:
        size, first, last = reader.unpack("III8x")
        if not first <= last < size <= 65_536:
            raise AsepriteError("Invalid Aseprite palette range")
        if size > len(colors):
            budget.palette(size - len(colors))
            colors.extend([None] * (size - len(colors)))
        del colors[size:]
        budget.palette(last - first + 1)
        for index in range(first, last + 1):
            flags, red, green, blue, alpha = reader.unpack("HBBBB")
            colors[index] = PaletteColor((red, green, blue, alpha), reader.string() if flags & 1 else None)
    else:
        (packets,) = reader.unpack("H")
        index = 0
        for _ in range(packets):
            skip, count = reader.unpack("BB")
            index += skip
            end = index + (count or 256)
            if end > 256:
                raise AsepriteError("Invalid Aseprite legacy palette range")
            budget.palette(end - index)
            size = max(old_size, end)
            if size > len(colors):
                budget.palette(size - len(colors))
                colors.extend([None] * (size - len(colors)))
            for entry in range(index, end):
                red, green, blue = reader.unpack("BBB")
                if kind == 0x0011:
                    if max(red, green, blue) > 63:
                        raise AsepriteError("Invalid Aseprite six-bit palette color")
                    red, green, blue = ((channel << 2) | (channel >> 4) for channel in (red, green, blue))
                colors[entry] = PaletteColor((red, green, blue, 255))
            index = end
    reader.finish()


def _cel(reader: _Reader) -> _CelRecord:
    layer, x, y, opacity, kind, z_index = reader.unpack("HhhBHh5x")
    if kind > 3:
        raise AsepriteError("Unsupported Aseprite cel type")
    linked = None
    if kind == 1:
        (linked,) = reader.unpack("H")
        reader.finish()
    return _CelRecord(layer, x, y, opacity, kind, z_index, reader.take(reader.remaining), linked)


def _cel_extra(reader: _Reader, cel: _CelRecord | None) -> None:
    flags, x, y, width, height = reader.unpack("Iiiii16x")
    reader.finish()
    if cel is None:
        raise AsepriteError("Aseprite cel extra data has no preceding cel")
    if flags & 1:
        if cel.precise_bounds is not None:
            raise AsepriteError("Duplicate Aseprite cel bounds")
        cel.precise_bounds = (x / 65536, y / 65536, width / 65536, height / 65536)


def _inflate(data: memoryview, length: int) -> bytes:
    stream = zlib.decompressobj()
    try:
        out = stream.decompress(data, length + 1)
    except zlib.error as error:
        raise AsepriteError("Invalid Aseprite compressed pixel data") from error
    if len(out) != length or not stream.eof or stream.unused_data:
        raise AsepriteError("Aseprite compressed pixel length does not match dimensions")
    return out


def _rgba(
    data: bytes, size: tuple[int, int], depth: int, palette: Palette | None, transparent: int | None
) -> Image.Image:
    if depth == 32:
        return Image.frombytes("RGBA", size, data)
    if depth == 16:
        return Image.frombytes("LA", size, data).convert("RGBA")
    indexed = Image.frombytes("P", size, data)
    table = bytearray(256 * 4)
    for _, index in indexed.getcolors():
        color = palette[index] if palette is not None and index < len(palette) else None
        if index == transparent:
            rgba = (*color.rgba[:3], 0) if color is not None else (0, 0, 0, 0)
        elif color is not None:
            rgba = color.rgba
        else:
            raise AsepriteError("Aseprite indexed pixel references an undefined palette color")
        table[index * 4 : index * 4 + 4] = bytes(rgba)
    indexed.putpalette(bytes(table), "RGBA")
    return indexed.convert("RGBA")


def _tileset(
    reader: _Reader, depth: int, palette: Palette | None, transparent: int, budget: _Budget
) -> Tileset:
    id_, flags, count, width, height, base = reader.unpack("IIIHHh14x")
    name = reader.string()
    ext_file, ext_set = reader.unpack("II") if flags & 1 else (None, None)
    image = None
    if flags & 2:
        (length,) = reader.unpack("I")
        size = width, height * count
        data = _inflate(reader.take(length), budget.pixels(*size, depth // 8))
        image = _rgba(data, size, depth, palette, transparent)
    reader.finish()
    return Tileset(id_, name, width, height, count, base, flags, ext_file, ext_set, image)


def _pixel_data(
    cel: _CelRecord, depth: int, palette: Palette | None, transparent: int | None, budget: _Budget
) -> tuple[Image.Image | None, Tilemap | None]:
    reader = _Reader(cel.payload, "cel pixels")
    width, height = reader.unpack("HH")
    if cel.kind == 3:
        bits, ids, xf, yf, df = reader.unpack("HIIII10x")
        if bits not in (8, 16, 32):
            raise AsepriteError("Unsupported Aseprite tile entry size")
        flips = xf | yf | df
        if not ids or (ids | flips).bit_length() > bits or ids & flips or xf & yf or xf & df or yf & df:
            raise AsepriteError("Invalid Aseprite tile entry masks")
        length = budget.pixels(width, height, bits // 8)
        data = _inflate(reader.take(reader.remaining), length)
        return None, Tilemap(width, height, bits, ids, xf, yf, df, data)
    length = budget.pixels(width, height, depth // 8)
    if cel.kind == 0:
        data = bytes(reader.take(length))
        reader.finish()
    else:
        data = _inflate(reader.take(reader.remaining), length)
    return _rgba(data, (width, height), depth, palette, transparent), None


def _source_cel(
    frames: list[_FrameRecord], key: tuple[int, int], sources: dict[tuple[int, int], _CelRecord]
) -> _CelRecord:
    seen = set()
    while key not in sources:
        if key in seen:
            raise AsepriteError("Aseprite cel links contain a cycle")
        seen.add(key)
        frame, layer = key
        cel = frames[frame].cels.get(layer) if frame < len(frames) else None
        if cel is None:
            raise AsepriteError("Aseprite linked cel is missing its source")
        if cel.linked_frame is None:
            sources[key] = cel
            break
        key = cel.linked_frame, layer
    source = sources[key]
    for ref in seen:
        sources[ref] = source
    return source


def _decode_frames(
    frames: list[_FrameRecord], layers: list[Layer], depth: int, transparent: int, budget: _Budget
) -> tuple[Frame, ...]:
    sources = {}
    decoded = {}
    output = []
    for frame_index, frame in enumerate(frames):
        cels = []
        for index, cel in frame.cels.items():
            if index >= len(layers) or layers[index].kind == "group":
                raise AsepriteError("Invalid layer index for Aseprite cel")
            layer = layers[index]
            source = cel if cel.linked_frame is None else _source_cel(frames, (frame_index, index), sources)
            if (source.kind == 3) != (layer.kind == "tilemap"):
                raise AsepriteError("Aseprite cel type does not match its layer")
            palette = frame.palette if depth == 8 and source.kind != 3 else None
            key = id(source), id(palette)
            if key not in decoded:
                index_mask = None if layer.flags & 8 else transparent
                decoded[key] = _pixel_data(source, depth, palette, index_mask, budget)
            image, tilemap = decoded[key]
            cels.append(
                Cel(
                    index,
                    cel.x,
                    cel.y,
                    cel.opacity,
                    cel.z_index,
                    cel.linked_frame,
                    cel.precise_bounds,
                    image,
                    tilemap,
                )
            )
        output.append(Frame(frame.duration_ms, tuple(cels), frame.palette))
    return tuple(output)


def decode_aseprite(data: bytes | bytearray | memoryview) -> Aseprite:
    """Decode an Aseprite document. Embedded images are RGBA Pillow images.

    Palette changes apply to indexed cels in their destination frame. The frame hold
    uses the legacy header speed when the frame omits its own duration. Tilemaps
    keep their original grid and tileset metadata. Unknown chunks are skipped.
    """
    try:
        buffer = memoryview(data)
    except (TypeError, ValueError) as error:
        raise AsepriteError("Expected Aseprite bytes") from error
    if buffer.nbytes > _MAX_FILE_BYTES:
        raise AsepriteError("Aseprite files are limited to 128 MiB")
    if not isinstance(data, bytes):
        buffer = memoryview(buffer.tobytes())
    document = _Reader(buffer, "document")
    header = _Reader(document.take(128), "header")
    size, magic, count, width, height, depth, flags, speed, transparent, pal_size = header.unpack(
        "IHHHHHIH8xB3xH"
    )
    if magic != 0xA5E0 or size != buffer.nbytes or not count:
        raise AsepriteError("Invalid Aseprite document header")
    if depth not in (8, 16, 32) or not width or not height or width * height > _MAX_IMAGE_PIXELS:
        raise AsepriteError("Invalid Aseprite canvas dimensions or color depth")

    layers: list[Layer] = []
    tags: list[Tag] = []
    tilesets: dict[int, Tileset] = {}
    layer_path: list[int] = []
    colors: list[PaletteColor | None] = []
    palette: Palette | None = None
    frames: list[_FrameRecord] = []
    budget = _Budget()
    chunk_total = 0
    for _ in range(count):
        frame_size, magic, old_count, duration, new_count = document.unpack("IHHH2xI")
        if magic != 0xF1FA or frame_size < 16:
            raise AsepriteError("Invalid Aseprite frame header")
        reader = _Reader(document.take(frame_size - 16), "frame")
        chunk_count = new_count or old_count
        if old_count not in (0, 0xFFFF, chunk_count):
            raise AsepriteError("Conflicting Aseprite chunk counts")
        chunk_total += chunk_count
        if chunk_total > _MAX_CHUNKS or chunk_count > reader.remaining // 6:
            raise AsepriteError("Invalid or excessive Aseprite chunk count")
        cels: dict[int, _CelRecord] = {}
        last_cel = None
        palette_chunks = []
        tileset_chunks = []
        for _ in range(chunk_count):
            chunk_size, kind = reader.unpack("IH")
            if chunk_size < 6:
                raise AsepriteError("Invalid Aseprite chunk size")
            chunk = _Reader(reader.take(chunk_size - 6), f"chunk 0x{kind:04x}")
            if kind == 0x2004:
                layers.append(_layer(chunk, layers, layer_path, flags))
            elif kind == 0x2005:
                last_cel = _cel(chunk)
                if last_cel.layer_index in cels:
                    raise AsepriteError("Duplicate Aseprite cel for a layer and frame")
                cels[last_cel.layer_index] = last_cel
            elif kind == 0x2006:
                _cel_extra(chunk, last_cel)
            elif kind == 0x2018:
                _tags(chunk, count, tags)
            elif kind in (0x4, 0x11, 0x2019):
                palette_chunks.append((kind, chunk))
            elif kind == 0x2023:
                tileset_chunks.append(chunk)
        reader.finish()
        if palette_chunks:
            modern = any(kind == 0x2019 for kind, _ in palette_chunks)
            for kind, chunk in palette_chunks:
                if kind == 0x2019 or not modern:
                    _palette(chunk, kind, colors, pal_size or 256, budget)
            budget.palette(len(colors))
            palette = tuple(colors)
        for chunk in tileset_chunks:
            tileset = _tileset(chunk, depth, palette, transparent, budget)
            if tileset.id in tilesets:
                raise AsepriteError("Duplicate Aseprite tileset ID")
            tilesets[tileset.id] = tileset
        frames.append(_FrameRecord(duration or speed, cels, palette))
    document.finish()

    if any(layer.kind == "tilemap" and layer.tileset_index not in tilesets for layer in layers):
        raise AsepriteError("Aseprite tilemap layer references a missing tileset")
    output = _decode_frames(frames, layers, depth, transparent, budget)
    return Aseprite(
        width,
        height,
        depth,
        transparent,
        flags,
        output,
        tuple(layers),
        tuple(tags),
        tuple(tilesets.values()),
    )


def read_aseprite(path: str | Path) -> Aseprite:
    """Read and decode an Aseprite file at a local path."""
    path = Path(path)
    if not path.is_file():
        raise AsepriteError("Choose a local Aseprite file")
    # Check the open descriptor as well in case the path was replaced after is_file().
    nonblocking = getattr(os, "O_NONBLOCK", 0)
    with open(path, "rb", opener=lambda name, flags: os.open(name, flags | nonblocking)) as file:
        info = os.fstat(file.fileno())
        if not stat.S_ISREG(info.st_mode):
            raise AsepriteError("Choose a local Aseprite file")
        if info.st_size > _MAX_FILE_BYTES:
            raise AsepriteError("Aseprite files are limited to 128 MiB")
        data = file.read(info.st_size + 1)
    if len(data) != info.st_size:
        raise AsepriteError("Aseprite file changed size during read")
    return decode_aseprite(data)
