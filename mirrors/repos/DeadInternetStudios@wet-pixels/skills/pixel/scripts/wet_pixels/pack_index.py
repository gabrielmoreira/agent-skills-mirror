"""Inventory local art packs and read individual members without extracting them."""

import hashlib
import io
import os
import re
import stat
import struct
import zipfile
import zlib
from contextlib import ExitStack, contextmanager
from dataclasses import dataclass
from itertools import groupby
from operator import attrgetter
from pathlib import Path, PurePosixPath

from PIL import Image

_MIB = 1024 * 1024
_BLOCK = 64 * 1024
_MAX_MEMBER = 64 * _MIB
_MAX_PIXELS = 32 * _MIB
_MAX_ZIP_INDEX = 4 * _MIB
_MAX_ZIP_ENTRIES = 20_000
_MAX_ZIP_PNG_BYTES = 512 * _MIB
_MAX_ZIP_RATIO = 1000
_MAX_DEPTH = 64
_READ = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
_READ |= getattr(os, "O_BINARY", 0)
_DESCRIPTORS = hasattr(os, "O_NOFOLLOW") and os.open in os.supports_dir_fd and os.scandir in os.supports_fd
_PNG_END = b"\x00\x00\x00\x00IEND\xaeB\x60\x82"
_SIDECARS = {".ase": "aseprite", ".aseprite": "aseprite", ".json": "json"}
_DOC_SUFFIXES = {"", ".txt", ".md", ".markdown", ".rst", ".rtf", ".pdf", ".doc", ".docx", ".htm", ".html"}
_DOC_NAMES = {
    "license": r"(?:licen[cs]e|copying)",
    "readme": r"read[ _-]?me",
    "credits": r"(?:credits?|attribution)",
}
_DEVICE = re.compile(r"con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]", re.IGNORECASE)
_ZIP_ERRORS = (zipfile.BadZipFile, zipfile.LargeZipFile, RuntimeError, EOFError, struct.error, zlib.error)


def _parts(member: str) -> list[str]:
    parts = member.split("/")
    if len(parts) > _MAX_DEPTH:
        raise ValueError(f"member path exceeds {_MAX_DEPTH} components")
    if any(c in member for c in ("\\", ":", "\0")) or any(
        not part or part.endswith((".", " ")) or _DEVICE.fullmatch(part.partition(".")[0].rstrip(" "))
        for part in parts
    ):
        raise ValueError("unsafe member path")
    return parts


def _disk_id(path: str) -> str:
    # Reserve the archive separator while keeping ordinary POSIX paths readable.
    return path.replace("%", "%25").replace("!", "%21")


def _disk_path(member_id: str) -> str:
    path = member_id.replace("%21", "!").replace("%25", "%")
    if _disk_id(path) != member_id:
        raise ValueError("invalid filesystem member ID")
    return path


def _suffix(name: str) -> str:
    return PurePosixPath(name).suffix.lower()


@dataclass(frozen=True)
class _Disk:
    path: Path
    parent: int | None = None

    @property
    def target(self):
        return self.path if self.parent is None else self.path.name

    def info(self) -> os.stat_result:
        info = os.stat(self.target, dir_fd=self.parent, follow_symlinks=False)
        reparse = getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
        if stat.S_ISLNK(info.st_mode) or reparse:
            raise ValueError("symlink or reparse point")
        return info

    @contextmanager
    def directory(self):
        if not stat.S_ISDIR(self.info().st_mode):
            raise ValueError("expected a directory")
        if not _DESCRIPTORS:
            yield None
            return
        fd = os.open(self.target, _READ | os.O_DIRECTORY, dir_fd=self.parent)
        try:
            yield fd
        finally:
            os.close(fd)

    @contextmanager
    def file(self, *, raw=False):
        before = self.info()
        if not stat.S_ISREG(before.st_mode):
            raise ValueError("expected a regular file")
        fd = os.open(self.target, _READ, dir_fd=self.parent)
        with os.fdopen(fd, "rb", buffering=0 if raw else -1) as stream:
            opened = os.fstat(fd)
            if not stat.S_ISREG(opened.st_mode) or not os.path.samestat(before, opened):
                raise ValueError("source changed while opening")
            yield stream, opened.st_size


@contextmanager
def _walk_to(start: _Disk, parts):
    with ExitStack() as parents:
        current = start
        for part in parts:
            parent = parents.enter_context(current.directory())
            current = _Disk(current.path / part, parent)
        yield current


@contextmanager
def _source(path: Path):
    path = Path(path).absolute()
    with _walk_to(_Disk(Path(path.anchor)), path.parts[1:]) as source:
        mode = source.info().st_mode
        if stat.S_ISDIR(mode):
            yield source, "directory"
        elif stat.S_ISREG(mode) and _suffix(path.name) in (".zip", ".png"):
            yield source, _suffix(path.name)[1:]
        else:
            raise ValueError("source must be a directory, ZIP or PNG")


class _ZipInput(io.BufferedReader):
    """Bound the eager central-directory read before ZipFile constructs member records."""

    def __init__(self, raw, size):
        super().__init__(raw)
        self.size = size
        self.index_ready = False

    def read(self, size=-1):
        if not self.index_ready:
            if size < 0:
                size = max(0, self.size - self.tell())
            if size > _MAX_ZIP_INDEX:
                raise ValueError(f"ZIP directory exceeds {_MAX_ZIP_INDEX} bytes")
        return super().read(size)


@contextmanager
def _archive(source):
    with source.file(raw=True) as (raw, size), _ZipInput(raw, size) as stream:
        with zipfile.ZipFile(stream) as archive:
            stream.index_ready = True
            if len(archive.infolist()) > _MAX_ZIP_ENTRIES:
                raise ValueError(f"ZIP exceeds {_MAX_ZIP_ENTRIES} entries")
            yield archive


def _zip_kind(info):
    mode = stat.S_IFMT(info.external_attr >> 16) if info.create_system == 3 else 0
    if mode == stat.S_IFLNK:
        raise ValueError("ZIP symlink")
    if mode not in (0, stat.S_IFDIR, stat.S_IFREG):
        raise ValueError("ZIP member is not a regular file")
    directory = mode == stat.S_IFDIR or info.is_dir() or info.external_attr & 0x10
    name = info.orig_filename.removesuffix("/") if directory else info.orig_filename
    _parts(name)
    return "directory" if directory else _suffix(name)


def _member_limit(size):
    if size > _MAX_MEMBER:
        raise ValueError(f"member exceeds {_MAX_MEMBER} bytes")


def _zip_limit(info):
    if info.flag_bits & 1:
        raise ValueError("encrypted ZIP member")
    # Stored and deflated members support bounded reads of uncompressed data.
    if info.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
        raise ValueError("unsupported ZIP compression")
    _member_limit(max(info.file_size, info.compress_size))
    if info.file_size > max(1, info.compress_size) * _MAX_ZIP_RATIO:
        raise ValueError(f"ZIP member exceeds {_MAX_ZIP_RATIO}:1 compression ratio")


def _blocks(stream, size):
    while size:
        block = stream.read(min(_BLOCK, size))
        if not block:
            raise ValueError("member data ended early")
        size -= len(block)
        yield block
    if stream.read(1):
        raise ValueError("member size changed")


def _png_size(stream):
    header = stream.read(24)
    if len(header) != 24 or header[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR":
        raise ValueError("invalid PNG header")
    width, height = struct.unpack(">II", header[16:])
    if not width or not height or width * height > _MAX_PIXELS:
        raise ValueError(f"invalid PNG dimensions or more than {_MAX_PIXELS} pixels")
    stream.seek(0)
    try:
        with Image.open(stream, formats=("PNG",)) as image:
            image.verify()
    except (
        OSError,
        ValueError,
        SyntaxError,
        EOFError,
        struct.error,
        Image.DecompressionBombError,
    ) as error:
        raise ValueError("corrupt PNG") from error
    return width, height


def _add_png(report, member_id, stream, size):
    _member_limit(size)
    width, height = _png_size(stream)
    stream.seek(0)
    digest = hashlib.sha256()
    tail = b""
    for block in _blocks(stream, size):
        digest.update(block)
        tail = (tail + block)[-len(_PNG_END) :] if len(block) < len(_PNG_END) else block[-len(_PNG_END) :]
    if tail != _PNG_END:
        raise ValueError("invalid PNG trailer")
    report["assets"].append(
        {
            "id": member_id,
            "size": size,
            "width": width,
            "height": height,
            "sha256": digest.hexdigest(),
            "duplicate_of": None,
        }
    )


def _add_metadata(report, member_id, name, suffix):
    if suffix in _SIDECARS:
        report["sidecars"].append({"id": member_id, "kind": _SIDECARS[suffix]})
    elif suffix in _DOC_SUFFIXES:
        basename = PurePosixPath(name).stem
        for kind, prefix in _DOC_NAMES.items():
            if re.match(prefix + r"(?=$|[\W_])", basename, re.IGNORECASE):
                report["documents"].append({"id": member_id, "kind": kind})
                break


def _skip(report, member_id, error):
    reason = getattr(error, "strerror", None) or str(error)
    report["skipped"].append({"id": member_id, "reason": reason})


def _catalog_zip(report, source, prefix=""):
    try:
        with _archive(source) as archive:
            name_of = attrgetter("orig_filename")
            entries = sorted(archive.infolist(), key=name_of)
            remaining = _MAX_ZIP_PNG_BYTES
            for name, group in groupby(entries, key=name_of):
                member_id = prefix + name
                try:
                    info = next(group)
                    if next(group, None) is not None:
                        raise ValueError("duplicate ZIP member name")
                    suffix = _zip_kind(info)
                    if suffix == ".png":
                        _zip_limit(info)
                        cost = max(info.file_size, info.compress_size)
                        if cost > remaining:
                            raise ValueError("ZIP PNG scan budget exceeded")
                        remaining -= cost
                        with archive.open(info) as stream:
                            _add_png(report, member_id, stream, info.file_size)
                    elif suffix == ".zip":
                        _skip(report, member_id, "nested ZIP archive")
                    elif suffix != "directory":
                        if suffix in _SIDECARS:
                            _zip_limit(info)
                        _add_metadata(report, member_id, name, suffix)
                except (OSError, ValueError, *_ZIP_ERRORS) as error:
                    _skip(report, member_id, error)
    except (OSError, ValueError, *_ZIP_ERRORS) as error:
        _skip(report, prefix.removesuffix("!") or ".", error)


def _catalog_png(report, source, member_id):
    try:
        with source.file() as (stream, size):
            _add_png(report, member_id, stream, size)
    except (OSError, ValueError) as error:
        _skip(report, member_id, error)


def _catalog_directory(report, source, prefix="", depth=0):
    try:
        with source.directory() as directory:
            with os.scandir(source.path if directory is None else directory) as entries:
                for entry in entries:
                    member_id = prefix + _disk_id(entry.name)
                    child = _Disk(source.path / entry.name, directory)
                    try:
                        _parts(entry.name)
                        suffix = _suffix(entry.name)
                        mode = child.info().st_mode
                        if depth >= _MAX_DEPTH:
                            raise ValueError(f"member path exceeds {_MAX_DEPTH} components")
                        if stat.S_ISDIR(mode):
                            _catalog_directory(report, child, member_id + "/", depth + 1)
                        elif not stat.S_ISREG(mode):
                            raise ValueError("expected a regular file")
                        elif suffix == ".zip":
                            _catalog_zip(report, child, member_id + "!")
                        elif suffix == ".png":
                            _catalog_png(report, child, member_id)
                        else:
                            _add_metadata(report, member_id, entry.name, suffix)
                    except (OSError, ValueError) as error:
                        _skip(report, member_id, error)
    except (OSError, ValueError) as error:
        _skip(report, prefix.removesuffix("/") or ".", error)


def catalog(source: Path) -> dict:
    """List PNGs and nearby documentation or editable files in stable ID order."""
    with _source(source) as (disk, kind):
        report = {"source_kind": kind, "assets": [], "documents": [], "sidecars": [], "skipped": []}
        if kind == "directory":
            _catalog_directory(report, disk)
        elif kind == "zip":
            _catalog_zip(report, disk)
        else:
            _catalog_png(report, disk, disk.path.name)

    for group in ("assets", "documents", "sidecars", "skipped"):
        report[group].sort(key=lambda row: row["id"])
    first = {}
    for asset in report["assets"]:
        original = first.setdefault(asset["sha256"], asset["id"])
        if original != asset["id"]:
            asset["duplicate_of"] = original
    return report


def _read_disk(source):
    with source.file() as (stream, size):
        _member_limit(size)
        return b"".join(_blocks(stream, size))


def _read_zip(source, member, suffixes):
    _parts(member)
    try:
        with _archive(source) as archive:
            matches = [info for info in archive.infolist() if info.orig_filename == member]
            if len(matches) > 1:
                raise ValueError("duplicate ZIP member name")
            if not matches or _zip_kind(matches[0]) not in suffixes:
                raise ValueError(f"no file with member ID {member!r}")
            info = matches[0]
            _zip_limit(info)
            with archive.open(info) as stream:
                return b"".join(_blocks(stream, info.file_size))
    except _ZIP_ERRORS as error:
        raise ValueError(f"could not read ZIP member {member!r}: {error}") from error


def _read(source, member, suffixes):
    if not isinstance(member, str) or _suffix(member) not in suffixes:
        raise ValueError("choose a member ID for " + ", ".join(sorted(suffixes)))
    with _source(source) as (disk, kind):
        if kind == "png":
            if member != disk.path.name:
                raise ValueError(f"no file with member ID {member!r}")
            return _read_disk(disk)
        if kind == "zip":
            return _read_zip(disk, member, suffixes)
        local, separator, archived = member.partition("!")
        local = _disk_path(local)
        with _walk_to(disk, _parts(local)) as child:
            if not separator:
                return _read_disk(child)
            if _suffix(local) != ".zip":
                raise ValueError("archive member ID must start with a relative ZIP path")
            return _read_zip(child, archived, suffixes)


def read_png(source: Path, member: str) -> bytes:
    """Return a selected PNG's original bytes after checking its structure."""
    data = _read(source, member, (".png",))
    _png_size(io.BytesIO(data))
    if not data.endswith(_PNG_END):
        raise ValueError("invalid PNG trailer")
    return data


def read_sidecar(source: Path, member: str) -> bytes:
    """Return the unchanged bytes of a selected JSON or Aseprite file."""
    return _read(source, member, _SIDECARS)
