"""Append-only correction history stored as strict JSON."""

from __future__ import annotations

import json
import re
from copy import deepcopy
from pathlib import Path, PureWindowsPath

from . import vault


_SCOPES = ("ink", "overlap", "arrangement", "pose")
_RGB = re.compile(r"#[0-9a-fA-F]{6}")
_GENERATED = {"id", "batch", "op"}


def _check_source(source):
    if (
        not isinstance(source, str)
        or source in ("", ".", "..")
        or "\0" in source
        or PureWindowsPath(source).name != source
    ):
        raise ValueError(f"Expected a drawing basename for source, got {source!r}")


def _ordinal(value, prefix, width):
    if isinstance(value, str) and value.startswith(prefix):
        digits = value[len(prefix) :]
        if digits.isascii() and digits.isdecimal():
            number = int(digits)
            if number > 0 and value == f"{prefix}{number:0{width}d}":
                return number
    raise ValueError(f"Expected a ledger identifier like {prefix}{1:0{width}d}, got {value!r}")


def _pair(value):
    return isinstance(value, list) and len(value) == 2 and all(type(n) is int for n in value)


def _color(value):
    return value is None or (isinstance(value, str) and _RGB.fullmatch(value) is not None)


def location(entry):
    """A source texel and the exact condition under which it is corrected."""
    keys = ("scope", "part", "crop", "at", "under", "delta", "parts", "offsets", "row", "phase")
    return vault.canonical([entry.get(key) for key in keys])


def _check_set(entry, *, require_proposed=False):
    scope = entry.get("scope")
    if scope not in _SCOPES:
        raise ValueError(f"Unknown correction scope {scope!r}")
    if require_proposed or "proposed" in entry:
        if entry.get("proposed") not in _SCOPES:
            raise ValueError("Expected a proposed correction scope")
    vault.slug(entry.get("part"))
    if not _pair(entry.get("at")):
        raise ValueError("Correction at must be a pair of integers")
    if "crop" in entry and (
        scope != "ink"
        or not isinstance(entry["crop"], str)
        or not re.fullmatch(r"[a-f0-9]{64}", entry["crop"])
        or not _pair(entry.get("origin"))
        or type(entry.get("cel")) is not int
        or entry["cel"] < 0
    ):
        raise ValueError("Use an exact crop fingerprint for a hand-drawn ink correction")
    for field in ("before", "after"):
        if field not in entry or not _color(entry[field]):
            raise ValueError(f"Correction {field} must be an opaque RGB color or null")
    ring = entry.get("ring")
    if not isinstance(ring, list) or len(ring) != 8 or not all(_color(color) for color in ring):
        raise ValueError("Correction ring must contain eight opaque RGB colors or nulls")
    if scope == "overlap":
        vault.slug(entry.get("over"))
        vault.slug(entry.get("under"))
        if not _pair(entry.get("delta")):
            raise ValueError("Overlap delta must be a pair of integers")
    if scope == "arrangement":
        offsets = entry.get("offsets")
        if not isinstance(offsets, list) or not offsets or not all(_pair(pair) for pair in offsets):
            raise ValueError("Arrangement offsets must be an array of integer pairs")
    if scope == "pose":
        for field in ("row", "phase"):
            value = entry.get(field)
            if type(value) is not int or value < 0:
                raise ValueError(f"Pose {field} must be a nonnegative integer")


def _history(record):
    if not isinstance(record, dict) or type(record.get("schema")) is not int or record["schema"] != 1:
        raise ValueError("Expected a schema 1 correction ledger")
    _check_source(record.get("source"))
    entries = record.get("entries")
    if not isinstance(entries, list):
        raise ValueError("Expected an array of correction ledger entries")
    seen = set()
    live = {}
    last_id = last_batch = 0
    for index, entry in enumerate(entries, 1):
        try:
            if not isinstance(entry, dict):
                raise ValueError("Expected a ledger entry object")
            identifier = entry.get("id")
            last_id = max(last_id, _ordinal(identifier, "fix-", 4))
            last_batch = max(last_batch, _ordinal(entry.get("batch"), "b-", 2))
            if identifier in seen:
                raise ValueError(f"Duplicate ledger identifier {identifier}")
            seen.add(identifier)
            if not isinstance(entry.get("note", ""), str):
                raise ValueError("Expected a text note")
            operation = entry.get("op")
            if operation == "set":
                _check_set(entry)
                if "replaces" in entry:
                    prior = entry["replaces"]
                    _ordinal(prior, "fix-", 4)
                    if prior not in live or location(live[prior]) != location(entry):
                        raise ValueError(f"No active correction {prior!r} at this location")
                    if live[prior]["after"] != entry["before"]:
                        raise ValueError(f"Expected the ink left by {prior}")
                live[identifier] = entry
            elif operation == "revert":
                target = entry.get("target")
                if not isinstance(target, str) or target not in live:
                    raise ValueError(f"No active correction {target!r} to revert")
                del live[target]
            else:
                raise ValueError(f"Unknown ledger operation {operation!r}")
        except ValueError as error:
            raise ValueError(f"Correction ledger entry {index}. {error}") from error
    return live, last_id, last_batch


def load(path: str | Path) -> dict:
    """Read and validate a correction ledger."""
    record = vault.read_json(Path(path))
    _history(record)
    return record


def active(record: dict) -> list[dict]:
    """Return active set entries in ledger order."""
    live, _, _ = _history(record)
    return list(live.values())


def _with_batch(record, additions, last_id, last_batch):
    batch = f"b-{last_batch + 1:02d}"
    entries = [
        {**entry, "id": f"fix-{number:04d}", "batch": batch}
        for number, entry in enumerate(additions, last_id + 1)
    ]
    return {**record, "entries": [*record["entries"], *entries]}


def prepare(source: str, entries: list[dict], *, expected: dict | None, note="") -> dict:
    """Validate a proposed batch in memory before publishing any history."""
    _check_source(source)
    if not isinstance(note, str):
        raise ValueError("Expected a text note")
    if not isinstance(entries, list) or not entries:
        raise ValueError("Expected a nonempty array of correction entries")
    snapshot = deepcopy(expected)
    record = {"schema": 1, "source": source, "entries": []} if snapshot is None else snapshot
    _, last_id, last_batch = _history(record)
    if record["source"] != source:
        raise ValueError(f"Correction ledger belongs to {record['source']!r}. Expected {source!r}")

    # Detach the accepted JSON data from the caller's proposal before saving it.
    entries = json.loads(vault.canonical(entries))
    additions = []
    for entry in entries:
        if not isinstance(entry, dict) or _GENERATED.intersection(entry):
            raise ValueError("Expected correction entries with no id, batch, or op")
        _check_set(entry, require_proposed=True)
        additions.append({**entry, "note": note, "op": "set"})
    updated = _with_batch(record, additions, last_id, last_batch)
    if any("replaces" in entry for entry in additions):
        _history(updated)
    return updated


def append(path: str | Path, source: str, entries: list[dict], *, expected: dict | None, note="") -> dict:
    """Append a batch if the file still matches expected. Use None for creation."""
    snapshot = deepcopy(expected)
    updated = prepare(source, entries, expected=snapshot, note=note)
    vault.write_json(Path(path), updated, expected=snapshot)
    return updated


def revert(path: str | Path, target: str | None = None, *, batch: str | None = None) -> dict:
    """Append a revert for one active correction or for every active set in a batch."""
    if (target is None) == (batch is None):
        raise ValueError("Choose one correction id or one batch to revert")
    if target is not None:
        _ordinal(target, "fix-", 4)
    else:
        _ordinal(batch, "b-", 2)

    path = Path(path)
    record = vault.read_json(path)
    live, last_id, last_batch = _history(record)
    if target is not None:
        if target not in live:
            raise ValueError(f"No active correction {target!r} to revert")
        targets = [target]
    else:
        targets = [identifier for identifier, entry in live.items() if entry["batch"] == batch]
        if not targets:
            raise ValueError(f"No active corrections in batch {batch!r} to revert")
    additions = [{"op": "revert", "target": identifier} for identifier in targets]
    updated = _with_batch(record, additions, last_id, last_batch)
    vault.write_json(path, updated, expected=record)
    return updated
