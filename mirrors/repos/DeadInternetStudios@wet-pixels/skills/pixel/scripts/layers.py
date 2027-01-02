#!/usr/bin/env python3
"""Export editable OpenRaster documents and exact indexed PNGs."""

import argparse
import re
from collections import deque
from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from pathlib import Path
from struct import iter_unpack
from tempfile import NamedTemporaryFile
from typing import BinaryIO
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZipInfo

from PIL import Image

from png_input import read_static_png


_INVALID_XML = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]")
_HEX_COLOR = re.compile(r"#[0-9a-fA-F]{6}")


@contextmanager
def _output_file(path: str | Path) -> Iterator[BinaryIO]:
    destination = Path(path)
    temporary = NamedTemporaryFile(dir=destination.parent, delete=False)
    temporary_path = Path(temporary.name)
    try:
        with temporary:
            yield temporary
        temporary_path.replace(destination)
    finally:
        temporary_path.unlink(missing_ok=True)


def _require_static_image(image: Image.Image) -> None:
    if not isinstance(image, Image.Image):
        raise TypeError("Expected a Pillow image.")
    if min(image.size) <= 0:
        raise ValueError("An image must have positive width and height.")
    if getattr(image, "is_animated", False):
        raise ValueError("A static image export requires a single frame.")


def _to_rgba(image: Image.Image) -> Image.Image:
    _require_static_image(image)
    if image.mode not in {"1", "L", "LA", "P", "PA", "RGB", "RGBA"}:
        raise ValueError(f"Pillow mode {image.mode} is unsupported for exact RGBA conversion.")
    if image.mode == "P" and "transparency" in image.info:
        # Pillow applies palette transparency to the image it converts.
        image = image.copy()
    return image.convert("RGBA")


def _archive_png(archive: ZipFile, name: str, image: Image.Image) -> None:
    with archive.open(ZipInfo(name), "w") as stream:
        image.save(stream, format="PNG")


def save_ora(path: str | Path, layers: Sequence[tuple[str, Image.Image]]) -> None:
    """Save full-canvas RGBA layers supplied from bottom to top."""
    merged = None
    for position, (name, image) in enumerate(layers, start=1):
        if not isinstance(name, str) or _INVALID_XML.search(name):
            raise ValueError(f"Layer {position} needs a string name valid in XML.")
        _require_static_image(image)
        if image.mode != "RGBA":
            raise ValueError(f"Layer {position} ({name!r}) must use RGBA mode.")
        if merged is None:
            merged = Image.new("RGBA", image.size)
        if image.size != merged.size:
            raise ValueError(
                f"Layer {position} ({name!r}) has size {image.size}. "
                f"All layers must match the canvas size {merged.size}."
            )
        merged.alpha_composite(image)

    if merged is None:
        raise ValueError("OpenRaster export requires at least one layer.")

    document = ET.Element("image", version="0.0.3", w=str(merged.width), h=str(merged.height))
    stack = ET.SubElement(document, "stack")
    sources = []
    for position, (name, image) in enumerate(reversed(layers)):
        source = f"data/layer{position:03d}.png"
        ET.SubElement(
            stack,
            "layer",
            name=name,
            src=source,
            x="0",
            y="0",
            opacity="1.0",
            visibility="visible",
            **{"composite-op": "svg:src-over"},
        )
        sources.append((source, image))

    thumbnail = merged.copy()
    thumbnail.thumbnail((256, 256), Image.Resampling.NEAREST)
    with _output_file(path) as output, ZipFile(output, "w") as archive:
        archive.writestr(ZipInfo("mimetype"), b"image/openraster")
        archive.writestr(
            ZipInfo("stack.xml"), ET.tostring(document, encoding="UTF-8", xml_declaration=True)
        )
        for source, image in sources:
            _archive_png(archive, source, image)
        _archive_png(archive, "mergedimage.png", merged)
        _archive_png(archive, "Thumbnails/thumbnail.png", thumbnail)


def save_indexed(path: str | Path, image: Image.Image, palette: Sequence[str] | None = None) -> None:
    """Save an indexed PNG with the exact RGBA value of every source pixel."""
    rgba = _to_rgba(image)
    entries = []
    unused_slots = {}
    if palette is not None:
        if not 1 <= len(palette) <= 256:
            raise ValueError("An indexed PNG palette must contain 1 to 256 entries.")
        for index, color in enumerate(palette):
            if not isinstance(color, str) or not _HEX_COLOR.fullmatch(color):
                raise ValueError(f"Palette entry {index + 1} must use #RRGGBB format.")
            rgb = tuple(bytes.fromhex(color[1:]))
            entries.append((*rgb, 255))
            unused_slots.setdefault(rgb, deque()).append(index)

    indices = {}
    pixels = bytearray()
    for sample in iter_unpack("4B", rgba.tobytes()):
        index = indices.get(sample)
        if index is None:
            if palette is None:
                if len(entries) == 256:
                    raise ValueError("The image exceeds the indexed PNG limit of 256 RGBA values.")
                index = len(entries)
                entries.append(sample)
            else:
                rgb = sample[:3]
                slots = unused_slots.get(rgb)
                label = "#" + bytes(rgb).hex().upper()
                if slots is None:
                    raise ValueError(f"Image color {label} is missing from the supplied palette.")
                if not slots:
                    raise ValueError(f"Image color {label} needs one palette entry per alpha value.")
                index = slots.popleft()
                entries[index] = sample
            indices[sample] = index
        pixels.append(index)

    indexed = Image.frombytes("P", rgba.size, bytes(pixels))
    indexed.putpalette(bytes(channel for entry in entries for channel in entry[:3]))
    transparency = bytes(entry[3] for entry in entries).rstrip(b"\xff")
    with _output_file(path) as output:
        indexed.save(output, format="PNG", transparency=transparency or None)


def _read_png(path: Path) -> Image.Image:
    with read_static_png(path) as image:
        return _to_rgba(image)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)

    ora = commands.add_parser("ora", help="Export an editable layer stack from PNGs.")
    ora.add_argument("-o", "--output", type=Path, required=True, help="Output .ora file.")
    ora.add_argument("layers", type=Path, nargs="+", help="Layer PNGs in bottom-to-top order.")

    indexed = commands.add_parser("indexed", help="Export an exact indexed PNG.")
    indexed.add_argument("-o", "--output", type=Path, required=True, help="Output .png file.")
    indexed.add_argument("source", type=Path, help="Source PNG file.")
    indexed.add_argument("--palette", nargs="+", metavar="HEX", help="Ordered #RRGGBB entries.")

    args = parser.parse_args(argv)
    try:
        if args.command == "ora":
            save_ora(args.output, [(path.stem, _read_png(path)) for path in args.layers])
        else:
            save_indexed(args.output, _read_png(args.source), args.palette)
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
