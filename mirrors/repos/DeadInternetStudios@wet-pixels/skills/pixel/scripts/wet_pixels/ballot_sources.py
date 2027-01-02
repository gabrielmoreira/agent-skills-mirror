"""Read blind-review pairs and locate the local artwork they reference."""

import os
import re
import stat
from pathlib import Path, PureWindowsPath

from .ballot import _trials
from .vault import read_json

_IMAGE_SUFFIXES = {".png", ".ora", ".webp"}
_DEVICE_NAME = re.compile(r"con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]", re.IGNORECASE)


def _relative(name: str) -> Path:
    relative = Path(name)
    windows = PureWindowsPath(name)
    if (
        not relative.parts
        or relative.anchor
        or windows.anchor
        or "\0" in name
        or any(not part.rstrip(" .") for part in windows.parts)
    ):
        raise ValueError("use a relative path inside the pair plan directory")
    for part in windows.parts:
        if ":" in part or _DEVICE_NAME.fullmatch(part.partition(".")[0].rstrip(" ")):
            raise ValueError("device names and alternate data streams are forbidden")
    return relative


def _source_stat(path: Path) -> os.stat_result:
    info = path.lstat()
    reparse = getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
    if stat.S_ISLNK(info.st_mode) or reparse:
        raise ValueError(f"symlink in source path: {path}")
    return info


def _source(root: Path, name: str) -> tuple[Path, os.stat_result]:
    relative = _relative(name)
    directory = root
    for part in relative.parts[:-1]:
        directory /= part
        if not stat.S_ISDIR(_source_stat(directory).st_mode):
            raise ValueError(f"expected a directory: {directory}")

    path = directory / relative.name
    info = _source_stat(path)
    if stat.S_ISDIR(info.st_mode):
        if not stat.S_ISREG(_source_stat(path / "drawing.json").st_mode):
            raise ValueError("drawing directory needs a regular drawing.json")
    elif not stat.S_ISREG(info.st_mode) or path.suffix.lower() not in _IMAGE_SUFFIXES:
        raise ValueError("expected a regular .png, .ora or .webp file or a drawing directory")
    return path, info


def read_pairs(path: Path) -> tuple[list[dict], dict[str, Path]]:
    """Return validated pair records and an absolute path for each source label."""
    path = Path(path)
    try:
        data = read_json(path)
        root = path.parent.resolve(strict=True)
    except (OSError, ValueError, RuntimeError) as error:
        raise ValueError(f"could not read pair plan {path}: {error}") from error

    pairs = _trials(data)
    sources = {}
    for pair in pairs:
        for side in ("a", "b"):
            name = pair[side]
            if name not in sources:
                try:
                    sources[name] = _source(root, name)
                except (OSError, ValueError) as error:
                    raise ValueError(f"pair {pair['id']!r} source {side!r} ({name!r}): {error}") from error
        if os.path.samestat(sources[pair["a"]][1], sources[pair["b"]][1]):
            raise ValueError(f"pair {pair['id']!r} requires two distinct sources")
    return pairs, {name: source for name, (source, _) in sources.items()}
