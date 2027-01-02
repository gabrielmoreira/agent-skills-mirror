"""Read a flat, static OpenRaster stack as native RGBA layers."""

from __future__ import annotations

import re
import stat
import struct
import zlib
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from io import SEEK_CUR, BufferedReader
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZIP_STORED, BadZipFile, ZipFile, ZipInfo

from PIL import Image

from .drawing import PIXEL_BUDGET, _budget

_MIMETYPE = b"image/openraster"
_XML_LIMIT = 256 * 1024
_PNG_OVERHEAD = 2 * 1024 * 1024
_ARCHIVE_LIMIT = 1024 * 1024 * 1024
_UNSUPPORTED_ZIP_FLAGS = 0x61  # Encryption, patched data, and strong encryption.
_IHDR = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR"
_IEND = b"\x00\x00\x00\x00IEND\xae\x42\x60\x82"


class _ArchiveReader(BufferedReader):
    """Bound the central directory that ZipFile reads during construction."""

    reading_directory = True

    def read(self, size: int = -1) -> bytes:
        if self.reading_directory and size > 1024 * 1024:
            raise ValueError("OpenRaster ZIP directory is too large")
        return super().read(size)


@dataclass(frozen=True)
class _Layer:
    name: str
    visible: bool
    offset: tuple[int, int]
    member: ZipInfo
    size: tuple[int, int]


def _safe_name(name: str) -> bool:
    return not re.search(r"[\\:\x00-\x1f\x7f]", name) and all(
        part not in {"", ".", ".."} for part in name.split("/")
    )


def _members(archive: ZipFile) -> dict[str, ZipInfo]:
    members = archive.infolist()
    if len(members) > 512:
        raise ValueError("Too many OpenRaster archive members")
    files = {}
    seen = set()
    for member in members:
        name = member.filename
        directory = member.is_dir()
        kind = stat.S_IFMT(member.external_attr >> 16)
        if (
            name != member.orig_filename
            or not _safe_name(name.removesuffix("/") if directory else name)
            or kind not in {0, stat.S_IFDIR if directory else stat.S_IFREG}
        ):
            raise ValueError(f"Unsafe OpenRaster archive member {name!r}")
        if name in seen:
            raise ValueError(f"Duplicate OpenRaster archive member {name!r}")
        seen.add(name)
        if not directory:
            files[name] = member

    mime = files.get("mimetype")
    if (
        mime is None
        or mime.header_offset != 0
        or mime.compress_type != ZIP_STORED
        or mime.file_size != len(_MIMETYPE)
        or mime.compress_size != len(_MIMETYPE)
        or mime.flag_bits & _UNSUPPORTED_ZIP_FLAGS
        or archive.read(mime) != _MIMETYPE
    ):
        raise ValueError("OpenRaster requires a first, uncompressed image/openraster mimetype member")
    return files


def _check_member(member: ZipInfo, limit: int) -> None:
    if member.flag_bits & _UNSUPPORTED_ZIP_FLAGS or member.compress_type not in {ZIP_STORED, ZIP_DEFLATED}:
        raise ValueError(f"Unsupported OpenRaster ZIP encoding for {member.filename!r}")
    if member.file_size > limit or member.compress_size > limit + 4096:
        raise ValueError(f"OpenRaster member {member.filename!r} is too large")


def _xml(archive: ZipFile, member: ZipInfo) -> ET.Element:
    _check_member(member, _XML_LIMIT)
    try:
        xml = archive.read(member).decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise ValueError("OpenRaster stack.xml must use UTF-8") from error
    encoding = re.match(r"""<\?xml\s[^?]*?\bencoding\s*=\s*['"]([^'"]+)['"]""", xml)
    if encoding and encoding[1].lower() != "utf-8":
        raise ValueError("OpenRaster stack.xml must use UTF-8")
    if "<!DOCTYPE" in xml or "<!ENTITY" in xml:
        raise ValueError("OpenRaster stack.xml cannot contain a doctype or entity declarations")
    try:
        image = ET.fromstring(xml)
    except ET.ParseError as error:
        raise ValueError(f"Invalid OpenRaster stack.xml ({error})") from error
    if any((node.text or "").strip() or (node.tail or "").strip() for node in image.iter()):
        raise ValueError("Unexpected text in OpenRaster stack.xml")
    return image


def _attributes(node: ET.Element, allowed: set[str]) -> None:
    unsupported = node.attrib.keys() - allowed
    if unsupported:
        raise ValueError(f"Unsupported OpenRaster {node.tag} attributes: {', '.join(sorted(unsupported))}")


def _integer(value: str, label: str) -> int:
    if not re.fullmatch(r"[+-]?[0-9]{1,10}", value) or not -(2**31) <= int(value) < 2**31:
        raise ValueError(f"OpenRaster {label} must be a signed 32-bit integer")
    return int(value)


def _visibility(node: ET.Element) -> bool:
    if node.get("composite-op", "svg:src-over") != "svg:src-over":
        raise ValueError("OpenRaster only supports the svg:src-over blend mode")
    opacity = node.get("opacity", "1")
    try:
        full_opacity = len(opacity) <= 64 and Decimal(opacity) == 1
    except InvalidOperation:
        full_opacity = False
    if not full_opacity:
        raise ValueError("OpenRaster opacity must be 1")
    visibility = node.get("visibility", "visible")
    if visibility not in {"visible", "hidden"}:
        raise ValueError("OpenRaster visibility must be visible or hidden")
    return visibility == "visible"


def _png_size(archive: ZipFile, member: ZipInfo) -> tuple[int, int]:
    _check_member(member, 5 * PIXEL_BUDGET + _PNG_OVERHEAD)
    with archive.open(member) as stream:
        header = stream.read(33)
    if len(header) != 33 or not header.startswith(_IHDR):
        raise ValueError(f"OpenRaster layer {member.filename!r} must be a PNG")
    width, height, depth, colour = struct.unpack_from(">IIBB", header, 16)
    _budget(width, height, 1, 1)
    if not (colour in {2, 6} and depth == 8 or colour == 3 and depth in {1, 2, 4, 8}):
        raise ValueError(f"OpenRaster layer {member.filename!r} must use 8-bit RGB, RGBA or indexed PNG")
    _check_member(member, 4 * width * height + 8 * height + _PNG_OVERHEAD)
    return width, height


def _stack(archive: ZipFile, files: dict[str, ZipInfo]) -> tuple[tuple[int, int], list[_Layer]]:
    if "stack.xml" not in files:
        raise ValueError("OpenRaster requires stack.xml")
    image = _xml(archive, files["stack.xml"])
    if image.tag != "image" or len(image) != 1 or image[0].tag != "stack":
        raise ValueError("OpenRaster requires an image with one layer stack")
    _attributes(image, {"version", "name", "w", "h", "xres", "yres"})
    stack = image[0]
    _attributes(stack, {"name", "opacity", "visibility", "composite-op", "isolation", "x", "y"})
    if (
        not _visibility(stack)
        or stack.get("isolation", "auto") not in {"auto", "isolate"}
        or any(_integer(stack.get(axis, "0"), f"stack {axis}") for axis in ("x", "y"))
    ):
        raise ValueError("Unsupported OpenRaster root stack settings")

    canvas = (_integer(image.get("w", ""), "width"), _integer(image.get("h", ""), "height"))
    _budget(*canvas, 1, len(stack))
    layers = []
    source_pixels = 0
    for node in reversed(stack):
        if node.tag != "layer" or len(node):
            raise ValueError("OpenRaster requires a flat stack of PNG layers")
        _attributes(node, {"name", "src", "x", "y", "opacity", "visibility", "composite-op", "selected"})
        name = node.get("name", "")
        visible = _visibility(node)
        offset = (_integer(node.get("x", "0"), "layer x"), _integer(node.get("y", "0"), "layer y"))
        src = node.get("src", "")
        if not _safe_name(src) or not src.lower().endswith(".png"):
            raise ValueError(f"OpenRaster layer {name!r} requires a local PNG source, got {src!r}")
        if src not in files:
            raise ValueError(f"OpenRaster is missing layer PNG {src!r}")
        size = _png_size(archive, files[src])
        source_pixels += size[0] * size[1]
        if source_pixels > PIXEL_BUDGET:
            raise ValueError("Split OpenRaster into smaller layer stacks")
        layers.append(_Layer(name, visible, offset, files[src], size))
    return canvas, layers


def _read_layer(archive: ZipFile, canvas: tuple[int, int], layer: _Layer) -> Image.Image:
    try:
        with archive.open(layer.member) as stream:
            with Image.open(stream, formats=["PNG"]) as source:
                if source.is_animated or source.get_format_mimetype() == "image/apng":
                    raise ValueError("Animated PNGs are unsupported")
                if source.mode == "P" and source.palette is None:
                    raise ValueError("Indexed PNGs require a palette")
                source.verify()
            stream.seek(-8, SEEK_CUR)
            if stream.read(len(_IEND)) != _IEND or stream.read(1):
                raise ValueError("Invalid PNG end chunk")
            with Image.open(stream, formats=["PNG"]) as source:
                rgba = source.convert("RGBA")
    except (
        OSError,
        ValueError,
        SyntaxError,
        IndexError,
        struct.error,
        Image.DecompressionBombError,
    ) as error:
        raise ValueError(
            f"OpenRaster layer {layer.member.filename!r} needs a readable static PNG ({error})"
        ) from error

    if layer.size == canvas and layer.offset == (0, 0):
        rgba.info.clear()
        return rgba
    result = Image.new("RGBA", canvas)
    x, y = layer.offset
    if -rgba.width < x < result.width and -rgba.height < y < result.height:
        result.paste(rgba, layer.offset)
    return result


def read_ora(path: str | Path) -> list[tuple[str, bool, Image.Image]]:
    """Return original names, visibility, and full-size RGBA layers, bottom first."""
    path = Path(path)
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"Use a local OpenRaster file at {path}")
    if path.stat().st_size > _ARCHIVE_LIMIT:
        raise ValueError("OpenRaster archive is too large")
    try:
        with _ArchiveReader(path.open("rb", buffering=0)) as stream, ZipFile(stream) as archive:
            stream.reading_directory = False
            canvas, layers = _stack(archive, _members(archive))
            return [(layer.name, layer.visible, _read_layer(archive, canvas, layer)) for layer in layers]
    except (BadZipFile, OSError, zlib.error) as error:
        raise ValueError(f"Unreadable OpenRaster archive {path} ({error})") from error
