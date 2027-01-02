"""Read named swatches from JSON, plain HEX lists, and GIMP palettes."""

import os
import re
import stat
from itertools import count
from pathlib import Path

from .brush import swatches
from .vault import read_json

MAX_TEXT_BYTES = 1024 * 1024
_READ_FLAGS = getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
_HEX = re.compile(r"#?([0-9a-fA-F]{6})")
_DECIMAL = re.compile(r"[0-9]+")


def _read_text(path: Path) -> str:
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError(f"Expected a regular palette file at {path}")
    with open(path, "rb", opener=lambda name, flags: os.open(name, flags | _READ_FLAGS)) as file:
        if not stat.S_ISREG(os.fstat(file.fileno()).st_mode):
            raise ValueError(f"Expected a regular palette file at {path}")
        data = file.read(MAX_TEXT_BYTES + 1)
    if len(data) > MAX_TEXT_BYTES:
        raise ValueError(f"Text palette {path} exceeds {MAX_TEXT_BYTES:,} bytes")
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        prefix = error.object[: error.start].replace(b"\r\n", b"\n")
        line = prefix.count(b"\n") + prefix.count(b"\r") + 1
        raise ValueError(f"Invalid UTF-8 at line {line} in {path}") from error


def _hex_entries(path: Path, text: str):
    for number, line in enumerate(text.splitlines(), 1):
        line = line.partition(";")[0].strip()
        if line:
            match = _HEX.fullmatch(line)
            if match is None:
                raise ValueError(f"Expected six hexadecimal RGB digits at line {number} in {path}")
            yield "", "#" + match[1]


def _gpl_entries(path: Path, text: str):
    stripped = ((number, line.strip()) for number, line in enumerate(text.splitlines(), 1))
    lines = ((number, line) for number, line in stripped if line and not line.startswith("#"))
    number, header = next(lines, (1, ""))
    if header != "GIMP Palette":
        raise ValueError(f"Expected a GIMP Palette header at line {number} in {path}")

    reading_metadata = True
    for number, line in lines:
        if reading_metadata and line.startswith("Name:"):
            continue
        if reading_metadata and line.startswith("Columns:"):
            if not _DECIMAL.fullmatch(line.removeprefix("Columns:").strip()):
                raise ValueError(f"Expected a Columns count at line {number} in {path}")
            continue

        reading_metadata = False
        fields = line.split(maxsplit=3)
        rgb = []
        for channel in fields[:3]:
            digits = channel.lstrip("0") or "0"
            if len(digits) > 3 or not _DECIMAL.fullmatch(channel):
                break
            rgb.append(int(digits))
        if len(rgb) != 3 or max(rgb) > 255:
            raise ValueError(f"Expected three RGB integers from 0 to 255 at line {number} in {path}")
        name = fields[3] if len(fields) == 4 else ""
        yield name, "#" + bytes(rgb).hex()


def load_swatches(path: str | Path) -> dict[str, str]:
    """Return brush-ready swatches, retaining text palette entry order."""
    path = Path(path)
    suffix = path.suffix.lower()
    if suffix == ".json":
        return swatches(read_json(path))
    readers = {".hex": _hex_entries, ".gpl": _gpl_entries}
    if suffix not in readers:
        raise ValueError(f"Unsupported swatch palette format for {path}. Use .hex, .gpl, or .json.")

    entries = list(readers[suffix](path, _read_text(path)))
    # Reserve names from later rows before generating any fallback names.
    names = {name for name, _ in entries if name not in ("", ".", "~") and not name.startswith("#")}
    generated = (f"color_{index:03d}" for index in count(1))
    available = (name for name in generated if name not in names)
    colors = {}
    for name, color in entries:
        if name not in names or name in colors:
            name = next(available)
        colors[name] = color
    return swatches(colors)
