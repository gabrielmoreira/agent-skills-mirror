"""Read a local tile map plan and validate its drawing references."""

import stat
from pathlib import Path, PureWindowsPath

from .brush import integer, point
from .vault import read_json, slug

_MAX_CELLS = 65536


def _fields(value, required, optional, label):
    if not isinstance(value, dict):
        raise ValueError(f"{label} must be a JSON object")
    unknown = value.keys() - required - optional
    if unknown:
        raise ValueError(f"{label} has unknown fields: {', '.join(sorted(unknown))}")
    missing = required - value.keys()
    if missing:
        raise ValueError(f"{label} is missing: {', '.join(sorted(missing))}")


def _dimensions(value, low, high, label):
    if not isinstance(value, list) or len(value) != 2:
        raise ValueError(f"{label} must be a [width, height] pair")
    return [
        integer(value[0], low, high, label=f"{label} width"),
        integer(value[1], low, high, label=f"{label} height"),
    ]


def _position(value, label):
    try:
        return list(point(value))
    except ValueError as error:
        raise ValueError(f"{label}: {error}") from error


def _check_art(root, value, label):
    if not isinstance(value, str) or not value or "\x00" in value:
        raise ValueError(f"{label} must be a nonempty relative path")
    relative = Path(value)
    windows = PureWindowsPath(value)
    if not relative.parts or relative.anchor or windows.anchor or ".." in (*relative.parts, *windows.parts):
        raise ValueError(f"{label} must stay inside the plan directory: {value!r}")

    directory = root
    try:
        for part in relative.parts:
            directory /= part
            if not stat.S_ISDIR(directory.lstat().st_mode):
                raise ValueError(f"{label} must use real directories without symlinks: {value!r}")
        if root not in directory.resolve(strict=True).parents:
            raise ValueError(f"{label} must stay inside the plan directory: {value!r}")
        if not stat.S_ISREG((directory / "drawing.json").lstat().st_mode):
            raise ValueError(f"{label} needs a regular drawing.json in {value!r}")
    except (OSError, UnicodeError) as error:
        raise ValueError(f"{label} cannot use {value!r}: {error}") from error


def _check_rows(rows, start, cells_left, label):
    if not isinstance(rows, list) or not rows or not isinstance(rows[0], list) or not rows[0]:
        raise ValueError(f"{label} must contain nonempty rows")
    width, height = len(rows[0]), len(rows)
    count = width * height
    if count > cells_left:
        raise ValueError(f"The map can contain at most {_MAX_CELLS} matrix cells across all layers")
    integer(start[0] + width, label=f"{label} start column plus width")
    integer(start[1] + height, label=f"{label} start row plus height")
    has_tile = False
    for j, row in enumerate(rows):
        if not isinstance(row, list) or len(row) != width:
            raise ValueError(f"{label}[{j}] must be a row of {width} cells")
        for i, cell in enumerate(row):
            if cell is not None:
                integer(cell, 0, 4095, label=f"{label}[{j}][{i}] cel")
                has_tile = True
    if not has_tile:
        raise ValueError(f"{label} must contain at least one tile")
    return count


def read_plan(path: str | Path) -> dict:
    """Return a validated map with defaults and relative drawing paths."""
    path = Path(path)
    try:
        data = read_json(path)
        root = path.parent.resolve(strict=True)
    except (OSError, ValueError, RuntimeError) as error:
        raise ValueError(f"Could not read map plan {path}: {error}") from error
    _fields(data, {"size", "pitch", "origin", "layers"}, {"grid"}, "Map plan")
    size = _dimensions(data["size"], 1, 8192, "size")
    pitch = _dimensions(data["pitch"], 2, 4096, "pitch")
    if pitch[0] % 2 or pitch[1] % 2:
        raise ValueError("pitch width and height must be even")
    origin = _position(data["origin"], "origin")
    grid = data.get("grid", "diamond")
    if grid not in ("diamond", "square"):
        raise ValueError("grid must be 'diamond' or 'square'")
    if not isinstance(data["layers"], list) or not 1 <= len(data["layers"]) <= 32:
        raise ValueError("The map needs 1 to 32 layers")

    layers = []
    names = set()
    cells_left = _MAX_CELLS
    for i, layer in enumerate(data["layers"]):
        label = f"layers[{i}]"
        _fields(layer, {"name", "art", "rows"}, {"start", "offset", "solid"}, label)
        try:
            name = slug(layer["name"])
        except ValueError as error:
            raise ValueError(f"{label}.name: {error}") from error
        if name in names:
            raise ValueError(f"{label}.name duplicates layer {name!r}")
        names.add(name)
        start = _position(layer.get("start", [0, 0]), f"{label}.start")
        offset = _position(layer.get("offset", [0, 0]), f"{label}.offset")
        solid = layer.get("solid", False)
        if not isinstance(solid, bool):
            raise ValueError(f"{label}.solid must be a boolean")
        cells_left -= _check_rows(layer["rows"], start, cells_left, f"{label}.rows")
        _check_art(root, layer["art"], f"{label}.art")
        layers.append({**layer, "start": start, "offset": offset, "solid": solid})
    return {"size": size, "pitch": pitch, "origin": origin, "grid": grid, "layers": layers}
