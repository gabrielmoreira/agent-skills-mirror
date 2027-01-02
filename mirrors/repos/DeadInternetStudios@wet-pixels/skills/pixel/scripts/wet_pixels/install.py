"""Install the bundled add-on and compiled assets into local Godot projects."""

import hashlib
import json
import os
import re
import stat
import tempfile
import unicodedata
from contextlib import nullcontext
from pathlib import Path, PurePosixPath

from .vault import _LOCK_FILE, _object, _write_lock, slug


_MANIFEST = ".wet-pixels-install.json"
_ASSET_MANIFEST = ".wet-pixels-asset.json"
_DIGEST = re.compile(r"[0-9a-f]{64}")
_ASSET_NAME_CHARS = re.compile(r'[<>"|?*\x01-\x1f]')
_DEVICE_NAME = re.compile(r"con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]", re.IGNORECASE)
_READ_FLAGS = getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
_REQUIRED = {"plugin.cfg", "plugin.gd"}


def _kind(path: Path) -> str | None:
    try:
        info = path.lstat()
    except FileNotFoundError:
        return None
    reparse = getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
    if stat.S_ISLNK(info.st_mode) or reparse:
        raise ValueError(f"symlink in managed path: {path}")
    if stat.S_ISDIR(info.st_mode):
        return "directory"
    if stat.S_ISREG(info.st_mode):
        return "file"
    raise ValueError(f"expected a regular file or directory: {path}")


def _read(path: Path, *, single_link: bool = False) -> bytes:
    with open(path, "rb", opener=lambda name, flags: os.open(name, flags | _READ_FLAGS)) as file:
        info = os.fstat(file.fileno())
        if not stat.S_ISREG(info.st_mode):
            raise ValueError(f"expected a regular file: {path}")
        if single_link and info.st_nlink != 1:
            raise ValueError(f"hard link in asset source: {path}")
        return file.read()


def _read_existing(path: Path) -> bytes | None:
    kind = _kind(path)
    if kind is None:
        return None
    if kind != "file":
        raise ValueError(f"managed file collides with a directory: {path}")
    return _read(path)


def _entries(root: Path):
    root_kind = _kind(root)
    if root_kind is None:
        return
    if root_kind != "directory":
        raise ValueError(f"expected an add-on directory: {root}")
    directories = [root]
    while directories:
        for path in directories.pop().iterdir():
            kind = _kind(path)
            if kind == "directory":
                directories.append(path)
            yield path, kind


def _relative(name: str) -> PurePosixPath:
    path = PurePosixPath(name)
    if (
        not path.parts
        or path.is_absolute()
        or path.as_posix() != name
        or any(part.endswith((".", " ")) for part in path.parts)
        or any(character in name for character in "\\:\0")
        or path.parts[0].casefold() in {_MANIFEST, _LOCK_FILE}
    ):
        raise ValueError(f"invalid managed path: {name!r}")
    return path


def _portable(name: str) -> str:
    return unicodedata.normalize("NFC", name).casefold()


def _asset_name(name: str) -> None:
    if (
        len(_relative(name).parts) != 1
        or _portable(name) == _ASSET_MANIFEST
        or _ASSET_NAME_CHARS.search(name)
        or _DEVICE_NAME.fullmatch(name.partition(".")[0].rstrip(" "))
    ):
        raise ValueError(f"invalid asset filename: {name!r}")


def _check_names(names) -> None:
    spellings = {}
    for name in names:
        original = spellings.setdefault(_portable(name), name)
        if original != name:
            raise ValueError(f"asset path name conflict: {original!r} and {name!r}")


def _check_spelling(path: Path) -> None:
    if _kind(path.parent) != "directory":
        return
    key = _portable(path.name)
    _check_names(
        [path.name, *(entry.name for entry in path.parent.iterdir() if _portable(entry.name) == key)]
    )


def _bundle(source: Path) -> dict[str, bytes]:
    files = {}
    names = set()
    for path, kind in _entries(source):
        name = path.relative_to(source).as_posix()
        relative = _relative(name)
        if {".godot", ".import"}.intersection(relative.parts) or relative.suffix in {".import", ".uid"}:
            continue
        portable_name = _portable(name)
        if portable_name in names:
            raise ValueError(f"duplicate add-on path: {name}")
        names.add(portable_name)
        if kind == "file":
            files[name] = _read(path)
    if missing := _REQUIRED - files.keys():
        raise ValueError(f"add-on bundle is missing {', '.join(sorted(missing))}: {source}")
    return files


def _asset_files(source: Path) -> dict[str, bytes]:
    files = {}
    for path in source.iterdir():
        if _kind(path) != "file":
            raise ValueError(f"expected a regular asset file: {path}")
        # On Windows, export's JSON writer keeps its cooperative lock file.
        if os.name == "nt" and path.name == _LOCK_FILE:
            continue
        _asset_name(path.name)
        files[path.name] = _read(path, single_link=True)
    _check_names(files)
    if "actor.json" not in files:
        raise ValueError(f"asset source is missing actor.json: {source}")
    return files


def _digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _decode_manifest(payload: bytes | None, manifest_name: str) -> dict[str, list[str]]:
    if payload is None:
        return {}
    try:
        document = json.loads(payload, object_pairs_hook=_object)
        if (
            not isinstance(document, dict)
            or document.keys() != {"version", "files"}
            or type(document["version"]) is not int
            or document["version"] != 1
            or not isinstance(files := document["files"], dict)
        ):
            raise ValueError
        validate_name = _asset_name if manifest_name == _ASSET_MANIFEST else _relative
        for name, digests in files.items():
            validate_name(name)
            if (
                not isinstance(digests, list)
                or not 1 <= len(digests) <= 2
                or not all(isinstance(digest, str) and _DIGEST.fullmatch(digest) for digest in digests)
            ):
                raise ValueError
        if manifest_name == _ASSET_MANIFEST:
            _check_names(files)
    except (ValueError, RecursionError) as error:
        label = "asset" if manifest_name == _ASSET_MANIFEST else "add-on"
        raise ValueError(f"invalid {label} ownership manifest: {manifest_name}") from error
    return files


def _encode_manifest(files: dict[str, list[str]]) -> bytes:
    return (json.dumps({"version": 1, "files": files}, indent=2, sort_keys=True) + "\n").encode("utf-8")


def _write(path: Path, data: bytes, previous: str | None) -> None:
    fd, filename = tempfile.mkstemp(dir=path.parent, prefix=".wet-pixels-", suffix=".tmp")
    temporary = Path(filename)
    try:
        with os.fdopen(fd, "wb") as file:
            file.write(data)
            file.flush()
            os.fsync(file.fileno())
        if previous is None and os.name == "nt":
            os.rename(temporary, path)
        elif previous is None:
            os.link(temporary, path)
        else:
            current = _read_existing(path)
            if current is None or _digest(current) != previous:
                raise ValueError(f"managed file changed during install: {path}")
            os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def _check_parents(path: Path, project: Path) -> None:
    for relative in reversed(path.relative_to(project).parents):
        parent = project / relative
        if _kind(parent) == "file":
            raise ValueError(f"managed directory collides with a file: {parent}")


def _legacy_bundle(source: Path, current: dict[str, bytes]) -> dict[str, bytes]:
    if _kind(source) != "directory":
        raise ValueError(f"expected a legacy add-on directory: {source}")
    manifest = source / "manifest.json"
    released = _decode_manifest(_read_existing(manifest), manifest.name)
    if missing := _REQUIRED - released.keys():
        raise ValueError(f"legacy add-on manifest is missing {', '.join(sorted(missing))}: {manifest}")

    files = {}
    for name, hashes in released.items():
        snapshot = source / name
        _check_parents(snapshot, source)
        data = _read_existing(snapshot)
        if data is None:
            data = current.get(name)
        if data is None or [_digest(data)] != hashes:
            raise ValueError(f"legacy add-on file does not match the release: {name}")
        files[name] = data
    return files


def _install_files(
    project: Path, destination: Path, files: dict[str, bytes], report: dict, manifest_name: str
) -> None:
    manifest_path = destination / manifest_name
    _check_parents(manifest_path, project)
    # Inspect existing entries, including local files that we preserve.
    names = [path.name for path, _ in _entries(destination) if path.parent == destination]
    manifest = _read_existing(manifest_path)
    owned = _decode_manifest(manifest, manifest_name)
    if manifest_name == _ASSET_MANIFEST:
        _check_names([manifest_name, _LOCK_FILE, *files, *owned, *names])
        report["retained"] = sorted(owned.keys() - files.keys())
    pending = owned.copy()
    finished = owned.copy()
    changes = []

    for name in sorted(files):
        target = destination / name
        _check_parents(target, project)
        existing = _read_existing(target)
        previous = None if existing is None else _digest(existing)
        wanted = _digest(files[name])
        if previous is not None and previous not in owned.get(name, []):
            raise ValueError(f"managed file is foreign or locally edited: {target}")
        finished[name] = [wanted]
        if previous == wanted:
            report["unchanged"].append(name)
            continue
        report["created" if previous is None else "updated"].append(name)
        pending[name] = [wanted] if previous is None else [previous, wanted]
        changes.append((target, files[name], previous))

    if report["dry_run"]:
        return
    manifest_hash = None if manifest is None else _digest(manifest)
    # Record both acceptable digests before touching files so a later run can resume.
    if pending != owned:
        _check_parents(manifest_path, project)
        data = _encode_manifest(pending)
        _write(manifest_path, data, manifest_hash)
        manifest_hash = _digest(data)
    for target, data, previous in changes:
        _check_parents(target, project)
        target.parent.mkdir(parents=True, exist_ok=True)
        _check_parents(target, project)
        _write(target, data, previous)
    if finished != pending:
        _check_parents(manifest_path, project)
        _write(manifest_path, _encode_manifest(finished), manifest_hash)


def _project_root(project: Path) -> Path:
    project = Path(project)
    if _kind(project) != "directory" or _kind(project / "project.godot") != "file":
        raise ValueError(f"expected a Godot project directory with project.godot: {project}")
    return project.resolve()


def _sync(
    project: Path, destination: Path, files: dict[str, bytes], dry_run: bool, manifest_name: str
) -> dict:
    report = {
        "project": str(project),
        "destination": str(destination),
        "dry_run": dry_run,
        "created": [],
        "updated": [],
        "unchanged": [],
    }
    if not dry_run:
        destination.mkdir(parents=True, exist_ok=True)
    with nullcontext() if dry_run else _write_lock(destination):
        _install_files(project, destination, files, report, manifest_name)
    return report


def install(
    project: Path, *, source: Path | None = None, dry_run: bool = False, legacy: bool = False
) -> dict:
    """Install local add-on files and report paths relative to the add-on directory."""
    if legacy and source is not None:
        raise ValueError("legacy installs require the bundled add-on")
    project = _project_root(project)
    addons = project / "addons"
    destination = addons / "wet_pixels"
    if _kind(addons) == "file" or _kind(destination) == "file":
        raise ValueError(f"expected an add-on directory: {destination}")

    if source is None:
        bundled = Path(__file__).parent / "addons"
        _kind(bundled)
        source = bundled / "wet_pixels"
    else:
        source = Path(source)
    if _kind(source) != "directory":
        raise ValueError(f"expected an add-on bundle directory: {source}")
    source = source.resolve()
    if source.is_relative_to(destination) or destination.is_relative_to(source):
        raise ValueError("add-on bundle overlaps the installation directory")
    files = _bundle(source)
    if legacy:
        files = _legacy_bundle(Path(__file__).parent / "compat_020", files)
    return _sync(project, destination, files, dry_run, _MANIFEST)


def _unlinked_parents(path: Path) -> Path:
    path = Path(path).absolute()
    for parent in reversed(path.parents):
        if _kind(parent) == "file":
            raise ValueError(f"expected a directory: {parent}")
    return path


def sync_asset(project: Path, name: str, source: Path, *, dry_run: bool = False) -> dict:
    """Publish a flat directory of compiled files and retain obsolete owned outputs."""
    name = slug(name)
    project = _project_root(_unlinked_parents(project))
    destination = project / "wet_pixels" / name
    _check_parents(destination / _ASSET_MANIFEST, project)
    lock = destination / _LOCK_FILE
    for path in (destination.parent, destination, lock):
        _check_spelling(path)
    if _kind(lock) == "directory":
        raise ValueError(f"expected a regular file: {lock}")

    source = _unlinked_parents(source)
    if _kind(source) != "directory":
        raise ValueError(f"expected an asset source directory: {source}")
    source = source.resolve()
    # Include alternate case or normalization on file systems that alias them.
    source_parts = tuple(map(_portable, source.parts))
    destination_parts = tuple(map(_portable, destination.parts))
    length = min(len(source_parts), len(destination_parts))
    if source_parts[:length] == destination_parts[:length]:
        raise ValueError("asset source overlaps the installation directory")
    return _sync(project, destination, _asset_files(source), dry_run, _ASSET_MANIFEST)


def sync_stage_files(project: Path, name: str, compiled: Path, *, dry_run=False) -> dict:
    """Preflight both destinations before writing the add-on and compiled runtime files."""
    from .stage import compiled_files

    project = _project_root(_unlinked_parents(project))
    destination = project / "wet_pixels" / "stages" / slug(name)
    lock = destination / _LOCK_FILE
    _check_parents(lock, project)
    for path in (destination.parent.parent, destination.parent, destination, lock):
        _check_spelling(path)
    if _kind(lock) == "directory":
        raise ValueError(f"expected a regular file: {lock}")
    files = {}
    for filename in compiled_files(compiled):
        path = compiled / filename
        if _kind(path) != "file":
            raise ValueError(f"expected a compiled stage file: {path}")
        files[filename] = _read(path, single_link=True)
    stage = _sync(project, destination, files, True, _ASSET_MANIFEST)
    addon = project / "addons" / "wet_pixels"
    _check_parents(addon / _MANIFEST, project)
    _check_spelling(addon.parent)
    _check_spelling(addon)
    runtime = _bundle(Path(__file__).parent / "addons/wet_pixels")
    # A user may already have copied our add-on ZIP into their game. Leave matching
    # unmanaged code alone. Never take ownership of someone else's files.
    unmanaged = _read_existing(addon / _MANIFEST) is None and _kind(addon) == "directory"
    if unmanaged and all(
        _read_existing(addon / k) == v for k, v in runtime.items() if not k.endswith(".md")
    ):
        info = {
            "destination": str(addon),
            "managed": False,
            "created": [],
            "updated": [],
            "unchanged": sorted(k for k in runtime if not k.endswith(".md")),
            "dry_run": dry_run,
        }
    else:
        info = _sync(project, addon, runtime, True, _MANIFEST)
        if not dry_run:
            info = _sync(project, addon, runtime, False, _MANIFEST)
        info["managed"] = True
    if not dry_run:
        stage = _sync(project, destination, files, False, _ASSET_MANIFEST)
    return {**stage, "addon": info, "scene": f"res://wet_pixels/stages/{name}/stage.tscn"}
