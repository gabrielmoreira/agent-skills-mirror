"""Publish editable asset files with a separate ownership receipt."""

import hashlib
import json
import os
import re
import shutil
import stat
import tempfile
import unicodedata
from collections.abc import Iterable
from contextlib import ExitStack, contextmanager
from pathlib import Path, PureWindowsPath

from .vault import _object, _write_lock


_DIGEST = re.compile(r"[0-9a-f]{64}")
_READ_FLAGS = getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)


class PublishError(ValueError):
    """The edition or ownership receipt conflicts with the destination."""


class _RollbackError(PublishError):
    """A failed publish needs manual recovery from its staging directories."""


def _portable(name: str) -> str:
    return unicodedata.normalize("NFD", unicodedata.normalize("NFD", name).casefold())


def _relative(name: str, seen: dict) -> Path:
    if not isinstance(name, str) or "\0" in name:
        raise PublishError(f"invalid edition path: {name!r}")
    parts = name.split("/")
    if any(part in {"", ".", ".."} for part in parts):
        raise PublishError(f"invalid edition path: {name!r}")
    try:
        name.encode("utf-8")
    except UnicodeEncodeError as error:
        raise PublishError(f"invalid edition path: {name!r}") from error
    if os.name == "nt" and any(
        re.search(r'[<>:"\\|?*\x01-\x1f]', part)
        or part.endswith((".", " "))
        or PureWindowsPath(part).is_reserved()
        for part in parts
    ):
        raise PublishError(f"invalid edition path on Windows: {name!r}")

    key = ()
    for index, part in enumerate(parts):
        key += (_portable(part),)
        is_directory = index < len(parts) - 1
        previous = seen.get(key)
        if previous is not None and (not is_directory or previous != (part, True)):
            raise PublishError(f"duplicate or conflicting edition path: {name!r}")
        seen[key] = (part, is_directory)
    return Path(*parts)


def _entry(path: Path, *, directory: bool = False) -> os.stat_result | None:
    try:
        info = path.lstat()
    except FileNotFoundError:
        return None
    reparse = getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
    if stat.S_ISLNK(info.st_mode) or reparse:
        raise PublishError(f"symlink in edition path: {path}")
    valid = stat.S_ISDIR(info.st_mode) if directory else stat.S_ISREG(info.st_mode)
    if not valid:
        kind = "directory" if directory else "regular file"
        raise PublishError(f"expected a {kind} in edition path: {path}")
    return info


def _location(path: Path) -> Path:
    path = Path(path).absolute()
    if not path.name or ".." in path.parts:
        raise PublishError(f"invalid edition location: {path}")
    for parent in reversed(path.parents):
        if _entry(parent, directory=True) is None:
            raise PublishError(f"missing edition parent directory: {parent}")
    return path.parent.resolve(strict=True) / path.name


def _inspect(path: Path, listings: dict, *, directory: bool = False) -> os.stat_result | None:
    if path.parent not in listings:
        names = {}
        with os.scandir(path.parent) as entries:
            for entry in entries:
                names.setdefault(_portable(entry.name), set()).add(entry.name)
        listings[path.parent] = names
    aliases = listings[path.parent].get(_portable(path.name))
    if aliases is not None and aliases != {path.name}:
        raise PublishError(f"case or Unicode spelling conflict for edition path: {path}")
    return _entry(path, directory=directory)


def _inspect_target(root: Path, relative: Path, listings: dict) -> os.stat_result | None:
    for parent in reversed(relative.parents):
        if _inspect(root / parent, listings, directory=True) is None:
            return None
    return _inspect(root / relative, listings)


def _identity(info: os.stat_result) -> tuple:
    return info.st_dev, info.st_ino, info.st_mode, info.st_size, info.st_mtime_ns


def _expect(current: os.stat_result | None, expected: os.stat_result | None, path: Path) -> None:
    if current is None and expected is None:
        return
    if (
        current is None
        or expected is None
        or _identity(current) != _identity(expected)
        or current.st_ctime_ns != expected.st_ctime_ns
    ):
        raise PublishError(f"edition path changed during publish: {path}")


@contextmanager
def _read(path: Path, expected: os.stat_result):
    with open(path, "rb", opener=lambda name, flags: os.open(name, flags | _READ_FLAGS)) as file:
        _expect(os.fstat(file.fileno()), expected, path)
        yield file
        _expect(_entry(path), expected, path)


def _digest(path: Path, info: os.stat_result) -> str:
    digest = hashlib.sha256()
    with _read(path, info) as file:
        while chunk := file.read(1024 * 1024):
            digest.update(chunk)
    return digest.hexdigest()


def _read_receipt(receipt: Path, root: Path, info: os.stat_result | None) -> dict[str, str]:
    if info is None:
        return {}
    with _read(receipt, info) as file:
        payload = file.read()
    try:
        document = json.loads(payload.decode("utf-8"), object_pairs_hook=_object)
        if not isinstance(document, dict) or document.keys() != {"version", "root", "files"}:
            raise ValueError
        if type(document["version"]) is not int or document["version"] != 1:
            raise ValueError
        files = document["files"]
        if not isinstance(files, dict):
            raise ValueError
        seen = {}
        for name, digest in files.items():
            _relative(name, seen)
            if not isinstance(digest, str) or not _DIGEST.fullmatch(digest):
                raise ValueError
    except (ValueError, RecursionError) as error:
        raise PublishError(f"invalid edition receipt: {receipt}") from error
    if document["root"] != str(root):
        raise PublishError(f"edition receipt belongs to a different root: {receipt}")
    return files


@contextmanager
def _scratch(parent: Path):
    directory = Path(tempfile.mkdtemp(prefix=".wet-pixels-edition-", dir=parent))
    retain = False
    try:
        yield directory
    except _RollbackError:
        retain = True
        raise
    finally:
        if not retain:
            shutil.rmtree(directory, ignore_errors=True)


def _stage(path: Path, data: bytes, previous: os.stat_result | None = None) -> None:
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with open(path, "xb", opener=lambda name, flags: os.open(name, flags, 0o600)) as file:
        file.write(data)
    if previous is not None:
        path.chmod(previous.st_mode & 0o777)


class _Changes:
    def __init__(self) -> None:
        self.files = []
        self.directories = []

    def prepare_parents(self, root: Path, relative: Path) -> None:
        if _entry(root, directory=True) is None:
            raise PublishError(f"edition root disappeared during publish: {root}")
        for parent in reversed(relative.parents):
            if parent == Path("."):
                continue
            directory = root / parent
            if _entry(directory, directory=True) is None:
                directory.mkdir(mode=0o700)
                self.directories.append(directory)

    def install(
        self, path: Path, staged: Path, expected: os.stat_result | None, backup: Path, digest: str
    ) -> None:
        _expect(_entry(path), expected, path)
        ready = staged.lstat()
        if expected is None:
            os.link(staged, path)
        else:
            backup.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            os.link(path, backup, follow_symlinks=False)
            saved = backup.lstat()
            if _identity(saved) != _identity(expected):
                raise PublishError(f"edition path changed during publish: {path}")
            _expect(_entry(path), saved, path)
            os.replace(staged, path)
        self.files.append((path, ready, backup if expected is not None else None, digest))

    def undo(self) -> list[str]:
        failures = []
        for path, ready, backup, digest in reversed(self.files):
            try:
                _location(path)
                current = _entry(path)
                if current is None and backup is None:
                    continue
                if (
                    current is None
                    or _identity(current) != _identity(ready)
                    or _digest(path, current) != digest
                ):
                    raise PublishError(f"edition path changed before rollback: {path}")
                if backup is None:
                    path.unlink()
                else:
                    os.replace(backup, path)
            except (OSError, PublishError) as error:
                saved = f" (original in {backup})" if backup is not None else ""
                failures.append(f"{path}{saved}: {error}")
        for directory in reversed(self.directories):
            try:
                _location(directory)
                directory.rmdir()
            except (OSError, PublishError) as error:
                failures.append(str(error))
        return failures


def publish(root: Path, files: Iterable[tuple[str, bytes]], *, receipt: Path) -> dict:
    """Publish a complete file list, consuming each payload once.

    Root and receipt parents must exist. The receipt binds exact relative names
    and SHA-256 digests to the absolute root. A missing owned file can be
    recreated. An omitted owned file, local edit, or destination collision
    aborts the publish. Counts describe added, updated, and unchanged files.
    Rollback covers failures caught while applying a publish.
    """
    root = _location(root)
    receipt = _location(receipt)
    root_key = tuple(map(_portable, root.parts))
    receipt_key = tuple(map(_portable, receipt.parts))
    shared = min(len(root_key), len(receipt_key))
    if root_key[:shared] == receipt_key[:shared]:
        raise PublishError("the edition root and receipt must be separate paths")

    report = {"added": 0, "updated": 0, "unchanged": 0}
    with ExitStack() as stack:
        parents = {}
        for parent in (root.parent, receipt.parent):
            info = parent.stat()
            parents[info.st_dev, info.st_ino] = parent
        for _, parent in sorted(parents.items()):
            stack.enter_context(_write_lock(parent))

        listings = {}
        root_info = _inspect(root, listings, directory=True)
        receipt_info = _inspect(receipt, listings)
        owned = _read_receipt(receipt, root, receipt_info)
        work = stack.enter_context(_scratch(root.parent))
        tree = work / "tree"
        tree.mkdir(mode=0o700)
        desired = {}
        checks = []
        updates = []
        names = {}
        for name, data in files:
            relative = _relative(name, names)
            if not isinstance(data, bytes):
                raise PublishError(f"edition payload must be bytes: {name!r}")
            info = _inspect_target(root, relative, listings)
            checks.append((relative, info))
            previous = owned.get(name)
            if info is not None and (previous is None or _digest(root / relative, info) != previous):
                raise PublishError(f"unowned or locally edited edition file: {root / relative}")
            digest = hashlib.sha256(data).hexdigest()
            desired[name] = digest
            if info is not None and digest == previous:
                report["unchanged"] += 1
                continue
            _stage(tree / relative, data, info)
            updates.append((relative, info, digest))
            report["added" if info is None else "updated"] += 1

        if omitted := owned.keys() - desired.keys():
            raise PublishError(f"edition omits {len(omitted)} owned file(s), including {min(omitted)!r}")

        next_receipt = None
        receipt_work = work
        if receipt_info is None or desired != owned:
            if root.parent != receipt.parent:
                receipt_work = stack.enter_context(_scratch(receipt.parent))
            next_receipt = receipt_work / "receipt.json"
            document = {"version": 1, "root": str(root), "files": desired}
            payload = (json.dumps(document, ensure_ascii=False, sort_keys=True, indent=2) + "\n").encode()
            _stage(next_receipt, payload)

        changes = _Changes()
        try:
            _location(root)
            _location(receipt)
            listings = {}
            current_root = _inspect(root, listings, directory=True)
            if root_info is None or current_root is None:
                _expect(current_root, root_info, root)
            elif (current_root.st_dev, current_root.st_ino) != (root_info.st_dev, root_info.st_ino):
                raise PublishError(f"edition root changed during publish: {root}")
            _expect(_inspect(receipt, listings), receipt_info, receipt)
            for relative, info in checks:
                _expect(_inspect_target(root, relative, listings), info, root / relative)
            if root_info is not None:
                for relative, info, digest in updates:
                    changes.prepare_parents(root, relative)
                    changes.install(
                        root / relative, tree / relative, info, work / "backups" / relative, digest
                    )
            if next_receipt is not None:
                changes.install(
                    receipt,
                    next_receipt,
                    receipt_info,
                    receipt_work / "backup-receipt",
                    hashlib.sha256(payload).hexdigest(),
                )
            if root_info is None:
                _expect(_entry(root, directory=True), None, root)
                os.rename(tree, root)
        except BaseException as error:
            if failures := changes.undo():
                locations = ", ".join(sorted({str(work), str(receipt_work)}))
                raise _RollbackError(
                    f"edition rollback was incomplete. Recovery files are in {locations}. "
                    + " | ".join(failures)
                ) from error
            raise
    return report
