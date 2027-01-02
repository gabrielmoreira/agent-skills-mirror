"""Store named PNG sheets in a single file with an on-demand index.

WPFOLIO1 starts with its eight-byte magic and a little-endian uint64 JSON
index offset. Unique PNGs follow in first-use order. The UTF-8 index ends
at EOF and lists each sheet's key, dimensions, byte range and metadata.
"""

import hashlib
import io
import json
import os
import shutil
import struct
import tempfile
from copy import deepcopy
from pathlib import Path
from typing import BinaryIO

from PIL import Image

_MAGIC = b"WPFOLIO1"
_HEADER = struct.Struct("<8sQ")
_PNG_PREFIX = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR"
_PNG_END = b"\x00\x00\x00\x00IEND\xae\x42\x60\x82"
_PNG_HEADER_SIZE = 33
_MAX_DIMENSION = 8192
_MAX_PNG = 100 * 1024 * 1024
_MAX_INDEX = 64 * 1024 * 1024
# JSON numbers must fit Godot's exact integer range when parsed as doubles.
_MAX_SIZE = 2**53 - 1
_COPY_BLOCK = 1024 * 1024


def _bounded_int(value: object, minimum: int, maximum: int) -> bool:
    return type(value) is int and minimum <= value <= maximum


def _valid_key(value: object) -> bool:
    return isinstance(value, str) and bool(value) and "\0" not in value


def _validate_json_keys(value: object) -> None:
    # The standard encoder coerces numeric keys to strings, which can create duplicate fields.
    if isinstance(value, dict):
        for key, child in value.items():
            if not isinstance(key, str):
                raise TypeError("JSON object keys must be strings")
            _validate_json_keys(child)
    elif isinstance(value, (list, tuple)):
        for child in value:
            _validate_json_keys(child)


def _reject_constant(value: str) -> None:
    raise ValueError(f"invalid JSON number: {value}")


def _read_index(file: BinaryIO) -> list[dict]:
    size = file.seek(0, os.SEEK_END)
    file.seek(0)
    header = file.read(_HEADER.size)
    if len(header) != _HEADER.size:
        raise ValueError("truncated folio header")
    magic, index_offset = _HEADER.unpack(header)
    if magic != _MAGIC:
        raise ValueError("invalid folio signature")
    index_size = size - index_offset
    if size > _MAX_SIZE or index_offset < _HEADER.size or not 2 <= index_size <= _MAX_INDEX:
        raise ValueError("invalid folio index range")

    file.seek(index_offset)
    data = file.read(index_size)
    if len(data) != index_size:
        raise ValueError("truncated folio index")
    try:
        entries = json.loads(data.decode("utf-8"), parse_constant=_reject_constant)
    except (ValueError, RecursionError) as error:
        raise ValueError("invalid folio index JSON") from error
    if not isinstance(entries, list):
        raise ValueError("folio index must be an array")

    keys = set()
    ranges = {}
    next_offset = _HEADER.size
    for entry in entries:
        if not isinstance(entry, dict) or not isinstance(entry.get("meta"), dict):
            raise ValueError("invalid folio index entry")
        key, width, height = (entry.get(field) for field in ("key", "width", "height"))
        offset, length = entry.get("offset"), entry.get("length")
        if not _valid_key(key) or key in keys:
            raise ValueError("invalid or duplicate folio key")
        if not (_bounded_int(width, 1, _MAX_DIMENSION) and _bounded_int(height, 1, _MAX_DIMENSION)):
            raise ValueError(f"invalid PNG dimensions for {key!r}")
        if not (
            _bounded_int(offset, _HEADER.size, index_offset)
            and _bounded_int(length, _PNG_HEADER_SIZE, min(_MAX_PNG, index_offset - offset))
        ):
            raise ValueError(f"invalid PNG range for {key!r}")
        image_range = (length, width, height)
        if offset == next_offset:
            ranges[offset] = image_range
            next_offset += length
        elif ranges.get(offset) != image_range:
            raise ValueError(f"invalid shared PNG range for {key!r}")
        keys.add(key)
    if next_offset != index_offset:
        raise ValueError("folio index does not cover the PNG data")
    return entries


class FolioWriter:
    """Append PNGs inside a context and publish atomically to a new path."""

    def __init__(self, path: str | os.PathLike):
        self.path = Path(path).absolute()
        self._file: BinaryIO | None = None
        self._started = False
        self._write_failed = False
        self._keys: set[str] = set()
        self._images: dict[tuple[bytes, int], int] = {}
        self._rows: list[bytes] = []
        self._index_size = 2

    def __enter__(self) -> "FolioWriter":
        if self._started:
            raise ValueError("folio writer is single-use")
        if os.path.lexists(self.path):
            raise FileExistsError(self.path)
        self._started = True
        file = tempfile.NamedTemporaryFile(
            mode="w+b", dir=self.path.parent, prefix=".wpbank-", delete=False
        )
        try:
            file.write(_HEADER.pack(_MAGIC, 0))
        except BaseException:
            try:
                file.close()
            finally:
                Path(file.name).unlink(missing_ok=True)
            raise
        self._file = file
        return self

    def add(self, key: str, image: Image.Image, metadata: dict) -> None:
        """Write one sheet, sharing a byte-identical encoded PNG when available."""
        file = self._available_file()
        self._validate_entry(key, metadata)
        width, height = image.size
        if not (1 <= width <= _MAX_DIMENSION and 1 <= height <= _MAX_DIMENSION):
            raise ValueError(f"PNG dimensions must be between 1 and {_MAX_DIMENSION}")
        if image.mode == "I":
            low, high = image.getextrema()
            if not 0 <= low <= high <= 65535:
                raise ValueError("grayscale samples exceed PNG's 16-bit range")
            image = image.convert("I;16")

        with tempfile.SpooledTemporaryFile(max_size=8 * _COPY_BLOCK) as png:
            image.save(png, format="PNG")
            self._insert_png(file, png, key, (width, height), metadata)

    def copy_from(
        self,
        reader: "FolioReader",
        index: int,
        *,
        key: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        """Copy a sheet's encoded PNG, preserving its key and metadata by default."""
        file = self._available_file()
        source = reader._entry(index)
        key = source["key"] if key is None else key
        metadata = source["meta"] if metadata is None else metadata
        self._validate_entry(key, metadata)
        size = (source["width"], source["height"])
        with io.BytesIO(reader.read_png(index)) as png:
            try:
                with Image.open(png, formats=("PNG",)) as image:
                    if image.size != size:
                        raise ValueError("PNG dimensions differ from the index")
                    image.verify()
                # Pillow stops at the IEND header without validating the chunk itself.
                png.seek(-8, os.SEEK_CUR)
                if png.read(len(_PNG_END)) != _PNG_END or png.read(1):
                    raise ValueError("invalid PNG end chunk")
                # Valid chunk checksums do not guarantee that the image data decodes.
                png.seek(0)
                with Image.open(png, formats=("PNG",)) as image:
                    for frame in range(image.n_frames):
                        image.seek(frame)
                        image.load()
            except (
                OSError,
                ValueError,
                SyntaxError,
                EOFError,
                IndexError,
                struct.error,
                Image.DecompressionBombError,
            ) as error:
                raise ValueError(f"invalid PNG data for {source['key']!r}") from error
            self._insert_png(file, png, key, size, metadata)

    def _available_file(self) -> BinaryIO:
        file = self._file
        if file is None or self._write_failed:
            raise ValueError("folio writer is unavailable")
        return file

    def _validate_entry(self, key: str, metadata: dict) -> None:
        if not _valid_key(key) or key in self._keys:
            raise ValueError("invalid or duplicate folio key")
        if not isinstance(metadata, dict):
            raise ValueError("folio metadata must be a JSON object")

    def _insert_png(
        self, file: BinaryIO, png: BinaryIO, key: str, size: tuple[int, int], metadata: dict
    ) -> None:
        length = png.seek(0, os.SEEK_END)
        if not _PNG_HEADER_SIZE <= length <= _MAX_PNG:
            raise ValueError(f"PNG size exceeds {_MAX_PNG} bytes")
        png.seek(0)
        digest = hashlib.sha256()
        for block in iter(lambda: png.read(_COPY_BLOCK), b""):
            digest.update(block)
        identity = (digest.digest(), length)
        offset = self._images.get(identity)
        is_new = offset is None
        data_end = file.tell()
        if is_new:
            offset = data_end
            data_end += length
        width, height = size
        entry = {
            "key": key,
            "width": width,
            "height": height,
            "offset": offset,
            "length": length,
            "meta": metadata,
        }
        try:
            _validate_json_keys(metadata)
            row = json.dumps(entry, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode(
                "utf-8"
            )
        except (TypeError, ValueError, RecursionError) as error:
            raise ValueError("folio metadata and keys must be valid UTF-8 JSON") from error
        index_size = self._index_size + bool(self._rows) + len(row)
        if index_size > _MAX_INDEX or data_end + index_size > _MAX_SIZE:
            raise ValueError("folio index or file exceeds size limit")

        if is_new:
            png.seek(0)
            try:
                shutil.copyfileobj(png, file, _COPY_BLOCK)
            except BaseException:
                self._write_failed = True
                raise
            self._images[identity] = offset
        self._keys.add(key)
        self._rows.append(row)
        self._index_size = index_size

    def __exit__(self, exc_type, exc_value, traceback) -> None:
        file = self._file
        self._file = None
        pending = Path(file.name)
        try:
            with file:
                if exc_type is None:
                    if self._write_failed:
                        raise OSError("cannot publish a folio after a failed write")
                    index_offset = file.tell()
                    file.write(b"[")
                    for index, row in enumerate(self._rows):
                        if index:
                            file.write(b",")
                        file.write(row)
                    file.write(b"]")
                    file.seek(0)
                    file.write(_HEADER.pack(_MAGIC, index_offset))
                    file.flush()
                    os.fsync(file.fileno())
            if exc_type is None:
                if os.name == "nt":
                    os.rename(pending, self.path)
                else:
                    os.link(pending, self.path)
        finally:
            pending.unlink(missing_ok=True)


class FolioReader:
    """Read the ordered index and fetch each PNG by its zero-based position."""

    def __init__(self, path: str | os.PathLike):
        self._file = Path(path).open("rb")
        try:
            self._entries = _read_index(self._file)
        except BaseException:
            self._file.close()
            raise

    @property
    def entries(self) -> list[dict]:
        """Return a snapshot of the ordered index, including sheet metadata."""
        return deepcopy(self._entries)

    def read_png(self, index: int) -> bytes:
        """Fetch one encoded PNG and verify its recorded header dimensions."""
        entry = self._entry(index)
        self._file.seek(entry["offset"])
        data = self._file.read(entry["length"])
        if len(data) != entry["length"]:
            raise ValueError(f"truncated PNG for {entry['key']!r}")
        expected_size = (entry["width"], entry["height"])
        if not data.startswith(_PNG_PREFIX) or struct.unpack_from(">II", data, 16) != expected_size:
            raise ValueError(f"invalid PNG header for {entry['key']!r}")
        return data

    def _entry(self, index: int) -> dict:
        if not _bounded_int(index, 0, len(self._entries) - 1):
            raise IndexError("folio entry index out of range")
        return self._entries[index]

    def close(self) -> None:
        self._file.close()

    def __enter__(self) -> "FolioReader":
        return self

    def __exit__(self, exc_type, exc_value, traceback) -> None:
        self.close()
