"""Strict JSON files with cooperative, atomic updates."""

import json
import math
import os
import re
import stat
from contextlib import contextmanager, suppress
from pathlib import Path
from uuid import uuid4


_SLUG = re.compile(r"[a-z][a-z0-9_-]{0,62}")
_DEVICE = re.compile(r"con|prn|aux|nul|com[1-9]|lpt[1-9]")
_ANY = object()
_LOCK_FILE = ".wet-pixels-write.lock"
_READ_FLAGS = getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)


class Conflict(ValueError):
    """The file no longer matches the expected data."""


def slug(value: str) -> str:
    if not isinstance(value, str) or not _SLUG.fullmatch(value) or _DEVICE.fullmatch(value):
        raise ValueError(f"invalid slug: {value!r}")
    return value


def _encode(data, **options) -> bytes:
    return json.dumps(data, ensure_ascii=False, sort_keys=True, allow_nan=False, **options).encode("utf-8")


def canonical(data) -> bytes:
    """Encode JSON as compact, sorted UTF-8 bytes."""
    return _encode(data, separators=(",", ":"))


def _object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key!r}")
        result[key] = value
    return result


def _number(value: str) -> float:
    number = float(value)
    if not math.isfinite(number):
        raise ValueError(f"non-finite JSON number: {value}")
    return number


def _file_exists(path, directory=None) -> bool:
    try:
        mode = os.stat(path, dir_fd=directory, follow_symlinks=False).st_mode
    except FileNotFoundError:
        return False
    if not stat.S_ISREG(mode):
        raise ValueError(f"expected a regular file: {path}")
    return True


def _load(path, directory=None):
    _file_exists(path, directory)
    with open(
        path,
        encoding="utf-8",
        opener=lambda name, flags: os.open(name, flags | _READ_FLAGS, dir_fd=directory),
    ) as file:
        return json.load(file, object_pairs_hook=_object, parse_float=_number, parse_constant=_number)


def read_json(path: Path):
    """Read strict UTF-8 JSON from a regular file."""
    return _load(path)


@contextmanager
def _write_lock(parent: Path):
    if os.name == "nt":
        import msvcrt

        lock_path = parent / _LOCK_FILE
        _file_exists(lock_path)
        # Keep the lock file so concurrent writers always lock the same file.
        with lock_path.open("a+b") as lock:
            lock.seek(0)
            msvcrt.locking(lock.fileno(), msvcrt.LK_LOCK, 1)
            try:
                yield None
            finally:
                msvcrt.locking(lock.fileno(), msvcrt.LK_UNLCK, 1)
    else:
        import fcntl

        directory = os.open(parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            fcntl.flock(directory, fcntl.LOCK_EX)
            yield directory
        finally:
            os.close(directory)


def _replace(target, directory, payload: bytes) -> None:
    temp = Path(target).with_name(f".wet-pixels-{uuid4().hex}.tmp")
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600, dir_fd=directory)
    try:
        with os.fdopen(fd, "wb") as file:
            file.write(payload)
            file.flush()
            os.fsync(file.fileno())
        os.replace(temp, target, src_dir_fd=directory, dst_dir_fd=directory)
    finally:
        with suppress(FileNotFoundError):
            os.unlink(temp, dir_fd=directory)


def write_json(path: Path, data, *, expected=_ANY) -> None:
    """Atomically write JSON, optionally requiring absence or matching data."""
    if os.name == "nt" and path.name.casefold() == _LOCK_FILE:
        raise ValueError(f"reserved lock file: {path}")
    payload = _encode(data, indent=2) + b"\n"
    with _write_lock(path.parent) as directory:
        target = path.name if directory is not None else path
        exists = _file_exists(target, directory)
        if expected is None and exists:
            raise Conflict(f"{path} already exists")
        if expected is not _ANY and expected is not None:
            if not exists or canonical(_load(target, directory)) != canonical(expected):
                raise Conflict(f"{path} changed")
        _replace(target, directory, payload)
