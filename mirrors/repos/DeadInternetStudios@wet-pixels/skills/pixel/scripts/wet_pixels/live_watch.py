"""Poll only the files that contribute to a stage build."""

from __future__ import annotations

import hashlib
import os
import stat
import time
from dataclasses import dataclass
from pathlib import Path

from .cel_pages import Pages
from .pack_index import _disk_path, _parts
from .vault import read_json, slug

_DIRECTORY = "directory"
# Coarse filesystem clocks (up to two seconds on FAT) can hide another write.
_RECHECK_NS = 2_000_000_000
_READ = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
_READ |= getattr(os, "O_BINARY", 0)


@dataclass(frozen=True)
class _File:
    metadata: tuple[int, ...] | None = None
    content: bytes | str | None = None
    recheck_until_ns: int | None = None


def _file(path, previous):
    try:
        info = path.lstat()
        if stat.S_ISDIR(info.st_mode):
            return _File(content=_DIRECTORY)
        if not stat.S_ISREG(info.st_mode):
            return _File()
        metadata = (
            info.st_dev,
            info.st_ino,
            info.st_mode,
            info.st_size,
            info.st_mtime_ns,
            info.st_ctime_ns,
        )
        if previous is not None and previous.metadata == metadata:
            deadline = previous.recheck_until_ns
            if deadline is None:
                return previous
            # Old inputs can skip intermediate polls. Always verify once at
            # expiry in case the filesystem clock is behind the watcher.
            if time.monotonic_ns() >= deadline:
                deadline = None
            else:
                # On Windows, ctime can be the creation time.
                latest = max(info.st_ctime_ns, info.st_mtime_ns) if os.name == "nt" else info.st_ctime_ns
                if time.time_ns() - latest > _RECHECK_NS:
                    return previous
        else:
            # Start the window once per metadata change, even for future dates.
            deadline = time.monotonic_ns() + _RECHECK_NS
        digest = hashlib.sha256()
        with os.fdopen(os.open(path, _READ), "rb") as stream:
            if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
                return _File()
            for block in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(block)
        return _File(metadata, digest.digest(), deadline)
    except (OSError, ValueError):
        return _File()


def _paint_entries(plan):
    if not isinstance(plan, dict):
        raise ValueError("A stage plan must be a JSON object")
    tone = plan.get("tone")
    if isinstance(tone, dict) and isinstance(tone.get("ramps"), str):
        yield {"ramps": tone["ramps"]}
    for name in ("backdrop", "day_backdrop", "ground"):
        entry = plan.get(name)
        if isinstance(entry, (str, dict)):
            yield entry
    platforms = plan.get("platforms")
    if isinstance(platforms, list):
        for platform in platforms:
            if isinstance(platform, dict):
                for name in ("top", "front"):
                    entry = platform.get(name)
                    if isinstance(entry, (str, dict)):
                        yield entry
    effects = plan.get("vfx")
    if isinstance(effects, list):
        for cue in effects:
            if isinstance(cue, dict) and isinstance(cue.get("sprite"), str):
                yield {"source": cue["sprite"]}
    actors = plan.get("actors")
    if isinstance(actors, list):
        for actor in actors:
            if not isinstance(actor, dict):
                continue
            clips = actor.get("clips")
            if isinstance(clips, dict):
                for clip in clips.values():
                    if isinstance(clip, dict):
                        yield {**actor, **clip}
            else:
                yield actor


def _references(entry):
    """Yield the path, optional pack member, and whether a directory can be a drawing."""
    if isinstance(entry, str):
        entry = {"source": entry}
    source, member, timing = (entry.get(key) for key in ("source", "member", "timing"))
    if isinstance(source, str):
        drawing = member is None and timing is None and not isinstance(entry.get("ms"), list)
        yield source, member, drawing
        if isinstance(timing, str):
            yield (source, timing, False) if member is not None else (timing, None, False)
    fabric = entry.get("fabric")
    mask = fabric.get("mask") if isinstance(fabric, dict) else None
    for value in (entry.get("normal"), entry.get("response"), mask):
        if isinstance(value, dict) and isinstance(value.get("source"), str):
            yield value["source"], value.get("member"), False
        elif isinstance(value, str):
            yield value, None, False
    for key in ("motion", "fixes", "ramps"):
        if isinstance(entry.get(key), str):
            yield entry[key], None, False


def _drawing_cels(data):
    if not isinstance(data, dict) or not isinstance(data.get("layers"), list):
        raise ValueError("Malformed drawing")
    frames = data.get("frames")
    if not isinstance(frames, list):
        raise ValueError("Malformed drawing frames")
    sheets = Pages.read(data) if data.get("schema") == 2 else None
    for layer in data["layers"]:
        if not isinstance(layer, dict):
            raise ValueError("Malformed drawing layer")
        name, cels = slug(layer.get("name")), layer.get("cels")
        if not isinstance(cels, list) or len(cels) != len(frames):
            raise ValueError("Malformed drawing cels")
        if sheets is not None:
            sheets.verify_slots(cels)
            for page in sheets.pages():
                yield Path("layers", name, sheets.name(page))
            continue
        for i, index in enumerate(cels):
            if type(index) is not int or not 0 <= index <= i or cels[index] != index:
                raise ValueError("Invalid drawing cel reference")
            if index == i:
                yield Path("layers", name, f"{i:04d}.png")


def _library_file(source, member):
    local, separator, _ = member.partition("!")
    try:
        path = source.joinpath(*_parts(_disk_path(local)))
    except ValueError:
        return None
    if not separator or path.suffix.lower() == ".zip":
        return path
    return None


class Watch:
    """Return whether the stage's inputs differ from the previous poll."""

    def __init__(self, plan_path):
        self.plan = Path(plan_path).absolute()
        self._files = {}
        self._manifests = {}

    def changed(self) -> bool:
        files = {}
        manifests = {}

        def track(path):
            if path not in files:
                files[path] = _file(path, self._files.get(path))
            return files[path].content

        def manifest(path, collect):
            key = path, collect
            content = track(path)
            before, entries = self._manifests.get(key, (None, ()))
            if isinstance(content, bytes) and content != before:
                try:
                    entries = tuple(collect(read_json(path)))
                except OSError:
                    # The manifest became unreadable after hashing. Retry it on the next poll.
                    files[path] = _File()
                    content = None
                except (ValueError, RecursionError):
                    # Keep tracking the last known references during an incomplete save.
                    pass
            manifests[key] = content, entries
            return entries

        for entry in manifest(self.plan, _paint_entries):
            for name, member, drawing in _references(entry):
                path = self.plan.parent / name
                if track(path) != _DIRECTORY:
                    continue
                if drawing:
                    for cel in manifest(path / "drawing.json", _drawing_cels):
                        track(path / cel)
                elif isinstance(member, str) and (local := _library_file(path, member)) is not None:
                    track(local)
        changed = files.keys() != self._files.keys() or any(
            item.content != self._files[path].content for path, item in files.items()
        )
        self._files, self._manifests = files, manifests
        return changed
