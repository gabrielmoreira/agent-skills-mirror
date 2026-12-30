#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Compute the version 1 identity of an artifact held as a folder or a ZIP archive."""

import argparse
import errno
import hashlib
import json
import ntpath
import os
import stat
import struct
import sys
import unicodedata
import zipfile
import zlib

DOMAIN = b"degardis-artifact-identity-v1\x00"
PREFIX = "degardis-artifact-v1:sha256:"
MAX_LENGTH = 2**64 - 1
CHUNK = 1 << 20
# ZIP "version made by" hosts whose file names cannot contain a backslash:
# MS-DOS (FAT), Windows NTFS and VFAT.
BACKSLASH_SEPARATES = (0, 10, 14)
UNICODE_PATH = 0x7075

EXIT_OK = 0
EXIT_USAGE = 2
EXIT_UNAVAILABLE = 3
EXIT_UNREADABLE = 4

EPILOG = """\
output:
  On success, standard output is one JSON object:
    {"identity": "degardis-artifact-v1:sha256:<hex>", "store": "folder" or "zip",
     "entries": <count>, "bytes": <total content bytes>}
  --entries adds "names": [{"name": <canonical name>, "size": <bytes>}, ...] in identity order.
  When no identity is computed (exit 3 or 4), standard output is
    {"identity": null, "reason": <code>, "detail": <text>}
  and standard error says what was wrong, what was expected, and what to try.
  Invalid arguments (exit 2) are reported on standard error only.

exit status:
  0  identity computed
  2  invalid arguments
  3  no identity exists under the algorithm: an invalid or duplicate canonical name,
     an entry that is a link or not stable content, or a length beyond eight bytes
  4  the artifact could not be read or held stable: missing path, unreadable file,
     damaged, encrypted or unsupported archive, a --root that is not there, or
     content that changed while it was read

examples:
  artifact-identity.py ./artifact
  artifact-identity.py artifact.zip
  artifact-identity.py artifact.zip --root top --entries
"""


class Failure(Exception):
    def __init__(self, status, reason, detail, expected, attempt):
        super().__init__(detail)
        self.status = status
        self.reason = reason
        self.detail = detail
        self.expected = expected
        self.attempt = attempt


def unavailable(reason, detail, expected, attempt):
    return Failure(EXIT_UNAVAILABLE, reason, detail, expected, attempt)


def unreadable(reason, detail, expected, attempt):
    return Failure(EXIT_UNREADABLE, reason, detail, expected, attempt)


def unsupported(error):
    return unreadable(
        "unreadable",
        f"cannot read the archive, which uses a ZIP feature this Python does not support: {error}",
        "an archive that uses only features this Python supports",
        "run with a Python that supports the feature, or extract the archive with a tool "
        "that does and pass the folder, if such a copy is authorized",
    )


def composed(name):
    return unicodedata.normalize("NFC", name)


def canonical_name(components):
    joined = composed("/".join(components))
    for part in joined.split("/"):
        if part in ("", ".", ".."):
            raise unavailable(
                "invalid-name",
                f"entry name {joined!r} has an empty, '.' or '..' component",
                "relative entry names made of non-empty components",
                "report the identity as unavailable; the store holds a name the algorithm rejects",
            )
    try:
        encoded = joined.encode("utf-8")
    except UnicodeEncodeError:
        raise unavailable(
            "invalid-name",
            f"entry name {joined!r} cannot be encoded as UTF-8",
            "entry names that are valid Unicode text",
            "report the identity as unavailable; the store holds an undecodable name",
        ) from None
    return joined, encoded


class FolderEntry:
    def __init__(self, components, path, status):
        self.components = components
        self.path = path
        self.size = status.st_size
        self.mark = (status.st_size, status.st_mtime_ns)

    def read(self):
        with open(self.path, "rb") as stream:
            while chunk := stream.read(CHUNK):
                yield chunk
        status = os.stat(self.path, follow_symlinks=False)
        if (status.st_size, status.st_mtime_ns) != self.mark:
            raise changed("/".join(self.components))


class ZipEntry:
    def __init__(self, components, archive, info):
        self.components = components
        self.archive = archive
        self.info = info
        self.size = info.file_size

    def read(self):
        count = 0
        try:
            with self.archive.open(self.info) as stream:
                while chunk := stream.read(CHUNK):
                    count += len(chunk)
                    yield chunk
        except RuntimeError as error:
            raise unsupported(error) from None
        except Exception as error:
            raise self.damaged(error) from None
        if count != self.size:
            raise self.damaged(f"it holds {count} bytes where {self.size} are recorded")

    def damaged(self, error):
        return unreadable(
            "damaged",
            f"{self.info.orig_filename} cannot be extracted: {error}",
            "entries whose stored data decompresses to their recorded content",
            "obtain an undamaged copy of the archive",
        )


class ArchiveFile:
    """An archive's file that keeps an error the system raised, which zipfile can report as bad data."""

    def __init__(self, stream):
        self.stream = stream
        self.error = None

    def read(self, size=-1):
        try:
            return self.stream.read(size)
        except OSError as error:
            self.error = error
            raise

    def seek(self, offset, whence=os.SEEK_SET):
        try:
            return self.stream.seek(offset, whence)
        except OSError as error:
            # An impossible position is an invalid argument, and it comes from the archive's data.
            if error.errno != errno.EINVAL:
                self.error = error
            raise

    def tell(self):
        return self.stream.tell()

    def seekable(self):
        return True


def changed(name):
    return unreadable(
        "unstable",
        f"{name} changed while it was read",
        "an artifact that stays unchanged while its identity is computed",
        "stop whatever is writing to the artifact, or compute the identity of a stable copy",
    )


MOUNT_POINT_TAG = getattr(stat, "IO_REPARSE_TAG_MOUNT_POINT", 0xA0000003)


def is_link_status(status):
    return (stat.S_ISLNK(status.st_mode)
            or getattr(status, "st_reparse_tag", 0) == MOUNT_POINT_TAG)


def is_link(entry):
    return is_link_status(entry.stat(follow_symlinks=False))


def shared_root(root):
    return unavailable(
        "duplicate-name",
        f"two directories share the canonical name {composed(root)!r}",
        "a --root that names one directory",
        "report the identity as unavailable; do not choose between the directories",
    )


def stored_component(directory, component, root):
    """The name a directory stores for a --root component, which it can hold in another Unicode form."""
    wanted = composed(component)
    try:
        with os.scandir(directory) as listing:
            held = [item.name for item in listing if composed(item.name) == wanted and item.is_dir()]
    except OSError:
        return component
    if len(held) > 1:
        raise shared_root(root)
    return held[0] if held else component


def folder_root(path, root):
    top = os.path.abspath(path)
    base = top
    for component in root.split("/") if root else []:
        base = os.path.join(base, stored_component(base, component, root))
        try:
            status = os.stat(base, follow_symlinks=False)
        except (FileNotFoundError, NotADirectoryError):
            status = None
        if status is not None and is_link_status(status):
            raise unavailable(
                "link-entry",
                f"{base} is a link to content held elsewhere",
                "a --root whose directories below the artifact are not links",
                "report the identity as unavailable, or use an authorized copy without links",
            )
        if status is None or not stat.S_ISDIR(status.st_mode):
            raise unreadable(
                "root-not-found",
                f"{root} is not a directory inside {path}",
                "a --root naming a directory inside the folder",
                "check the path given to --root",
            )
    resolved_top = os.path.normcase(os.path.realpath(top))
    resolved_base = os.path.normcase(os.path.realpath(base))
    try:
        contained = os.path.commonpath([resolved_top, resolved_base]) == resolved_top
    except ValueError:
        contained = False
    if not contained:
        raise unavailable(
            "root-outside",
            f"{root} resolves outside {path}",
            "a --root contained inside the artifact",
            "report the identity as unavailable; do not follow an external root",
        )
    return base


def walk_folder(root):
    found = []

    def visit(directory, components):
        try:
            with os.scandir(directory) as listing:
                items = list(listing)
        except OSError as error:
            raise unreadable(
                "unreadable",
                f"cannot list {directory}: {error.strerror or error}",
                "a readable directory",
                "check the path and read permission",
            ) from None
        for item in items:
            names = components + [item.name]
            shown = "/".join(names)
            if is_link(item):
                raise unavailable(
                    "link-entry",
                    f"{shown} is a link to content held elsewhere",
                    "entries holding their own content",
                    "report the identity as unavailable, or compute it for a copy without links if one is authorized",
                )
            if item.is_dir(follow_symlinks=False):
                visit(item.path, names)
            elif item.is_file(follow_symlinks=False):
                try:
                    # On Windows a directory listing can hold a stale size and time,
                    # as for a hard link whose content changed through another name.
                    status = os.stat(item.path, follow_symlinks=False)
                except OSError as error:
                    raise unreadable(
                        "unreadable",
                        f"cannot stat {shown}: {error.strerror or error}",
                        "readable entries",
                        "check read permission",
                    ) from None
                found.append(FolderEntry(names, item.path, status))
            else:
                raise unavailable(
                    "not-content",
                    f"{shown} is neither a regular file nor a directory",
                    "regular files and directories only",
                    "report the identity as unavailable",
                )

    visit(root, [])
    return found


def folder_marks(entries):
    return sorted(("/".join(e.components), e.mark) for e in entries)


def unicode_path(info):
    """The name in an entry's Unicode Path extra field, if its checksum matches the stored name."""
    stored = info.orig_filename.encode("utf-8" if info.flag_bits & 0x800 else "cp437")
    extra = info.extra
    while len(extra) >= 4:
        kind, size = struct.unpack("<HH", extra[:4])
        data, extra = extra[4:4 + size], extra[4 + size:]
        if (kind == UNICODE_PATH and len(data) > 5 and data[0] == 1
                and int.from_bytes(data[1:5], "little") == zlib.crc32(stored)):
            return data[5:].decode("utf-8")
    return None


def zip_name(info):
    name = unicode_path(info) or info.orig_filename
    return name.replace("\\", "/") if info.create_system in BACKSLASH_SEPARATES else name


def zip_entries(archive, root):
    found = []
    wanted = composed(root)
    depth = root.count("/") + 1
    matched = None
    for info in archive.infolist():
        name = zip_name(info)
        if root:
            components = name.split("/")
            top = "/".join(components[:depth])
            if len(components) <= depth or composed(top) != wanted:
                continue
            if matched not in (None, top):
                raise shared_root(root)
            matched = top
            name = "/".join(components[depth:])
            if not name:
                continue
        if name.endswith("/") and info.file_size == 0:
            continue
        if info.create_system == 3 and stat.S_ISLNK(info.external_attr >> 16):
            raise unavailable(
                "link-entry",
                f"{info.orig_filename} is a link to content held elsewhere",
                "entries holding their own content",
                "report the identity as unavailable",
            )
        if info.flag_bits & 0x1:
            raise unreadable(
                "encrypted",
                f"{info.orig_filename} is encrypted",
                "unencrypted entries",
                "obtain an unencrypted archive",
            )
        found.append(ZipEntry(name.split("/"), archive, info))
    if root and matched is None:
        raise unreadable(
            "root-not-found",
            f"no entry lies under {root}/ in the archive",
            "a --root naming a directory inside the archive",
            "run with --entries and no --root to see the archive's names",
        )
    return found


def canonical_entries(entries):
    named = []
    for entry in entries:
        text, encoded = canonical_name(entry.components)
        named.append((text, encoded, entry))
    named.sort(key=lambda item: item[0])
    for previous, current in zip(named, named[1:]):
        if previous[0] == current[0]:
            raise unavailable(
                "duplicate-name",
                f"two entries share the canonical name {current[0]!r}",
                "one entry per canonical name",
                "report the identity as unavailable; do not discard or choose between the entries",
            )
    return named


def encode_length(length, name):
    if not 0 <= length <= MAX_LENGTH:
        raise unavailable(
            "length",
            f"{name} has a length that does not fit in eight bytes",
            "names and contents shorter than 2**64 bytes",
            "report the identity as unavailable",
        )
    return length.to_bytes(8, byteorder="big", signed=False)


def compute(entries, list_names):
    named = canonical_entries(entries)
    digest = hashlib.sha256(DOMAIN)
    total = 0
    names = []
    for text, encoded, entry in named:
        name_length = encode_length(len(encoded), text)
        content_length = encode_length(entry.size, text)
        digest.update(name_length)
        digest.update(encoded)
        digest.update(content_length)
        count = 0
        for chunk in entry.read():
            count += len(chunk)
            digest.update(chunk)
        if count != entry.size:
            raise changed(text)
        total += count
        if list_names:
            names.append({"name": text, "size": count})
    result = {"identity": PREFIX + digest.hexdigest(), "entries": len(named), "bytes": total}
    if list_names:
        result["names"] = names
    return result


def while_unchanged(path, before, mark, attempt):
    """The attempt's result or failure, unless the artifact changed, which can cause any failure."""
    result = failure = None
    try:
        result = attempt()
    except (Failure, OSError) as error:
        failure = error
    if getattr(failure, "reason", None) == "unstable":
        raise failure  # It names the entry that changed.
    if mark() != before:
        raise changed(path)
    if failure is not None:
        raise failure
    return result


def identify_folder(path, root, list_names):
    base = folder_root(path, root)
    entries = walk_folder(base)
    result = while_unchanged(
        path,
        folder_marks(entries),
        lambda: folder_marks(walk_folder(base)),
        lambda: compute(entries, list_names),
    )
    result["store"] = "folder"
    return result


def file_mark(path):
    status = os.stat(path)
    return status.st_size, status.st_mtime_ns


def read_zip(path, root, list_names):
    with open(path, "rb") as stream:
        file = ArchiveFile(stream)
        try:
            result = extract_zip(file, path, root, list_names)
        except Failure:
            if file.error is None:
                raise
        if file.error is not None:
            raise file.error
        return result


def extract_zip(file, path, root, list_names):
    try:
        with zipfile.ZipFile(file) as archive:
            return compute(zip_entries(archive, root), list_names)
    except NotImplementedError as error:
        raise unsupported(error) from None
    except (zipfile.BadZipFile, UnicodeDecodeError, OSError) as error:
        raise unreadable(
            "not-an-archive",
            f"{path} is not a readable ZIP archive: {error}",
            "a folder or a ZIP archive",
            "pass the artifact's folder, or a ZIP archive of it",
        ) from None


def identify_zip(path, root, list_names):
    result = while_unchanged(
        path,
        file_mark(path),
        lambda: file_mark(path),
        lambda: read_zip(path, root, list_names),
    )
    result["store"] = "zip"
    return result


def identify(path, root, list_names):
    if os.path.isdir(path):
        return identify_folder(path, root, list_names)
    if os.path.isfile(path):
        return identify_zip(path, root, list_names)
    raise unreadable(
        "not-found",
        f"{path} does not exist or is neither a folder nor a file",
        "a folder or a ZIP archive",
        "check the path",
    )


def parse(argv):
    parser = argparse.ArgumentParser(
        prog="artifact-identity.py",
        description=(
            "Compute the degardis-artifact-v1 identity of an artifact held as a folder or a\n"
            "ZIP archive from its entry names and contents. Equal identities mean equal\n"
            "content, so comparing them shows whether two copies match or whether one\n"
            "artifact changed. Reads the artifact and writes nothing."
        ),
        epilog=EPILOG,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("path", help="the artifact: a folder or a ZIP archive")
    parser.add_argument(
        "--root",
        metavar="DIR",
        help="treat this relative directory inside the artifact, with '/' separators "
        "and no links among its directories, as its top level "
        "(default: the folder itself or the archive's root)",
    )
    parser.add_argument(
        "--entries",
        action="store_true",
        help="also list every entry's canonical name and size",
    )
    return parser.parse_args(argv)


def relative_root(value):
    supplied_root = value or ""
    root = supplied_root.rstrip("/")
    if (supplied_root.startswith("/") or "\\" in supplied_root
            or (root and any(part in ("", ".", "..") or ntpath.splitdrive(part)[0]
                             for part in root.split("/")))):
        return None
    return root


def report(failure):
    print(json.dumps({"identity": None, "reason": failure.reason, "detail": failure.detail}))
    print(
        f"artifact-identity.py: {failure.detail}. Expected {failure.expected}. Try: {failure.attempt}.",
        file=sys.stderr,
    )
    return failure.status


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="backslashreplace", newline="\n")
    arguments = parse(argv)
    root = relative_root(arguments.root)
    if root is None:
        print(f"artifact-identity.py: --root {arguments.root!r} must name a relative directory "
              "with '/' separators, without drive names or empty, '.' or '..' parts", file=sys.stderr)
        return EXIT_USAGE
    try:
        result = identify(arguments.path, root, arguments.entries)
    except Failure as failure:
        return report(failure)
    except OSError as error:
        return report(unreadable(
            "unreadable",
            f"cannot read the artifact: {error.strerror or error}",
            "an artifact whose files can all be read",
            "check the path and read permission",
        ))
    except RuntimeError as error:
        return report(unreadable(
            "unreadable",
            f"cannot read the artifact: {error}",
            "an undamaged folder or an undamaged, unencrypted ZIP archive",
            "obtain an undamaged, unencrypted copy of the artifact",
        ))
    print(json.dumps(result))
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
