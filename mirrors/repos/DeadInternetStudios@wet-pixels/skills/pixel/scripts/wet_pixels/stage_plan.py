"""An editable, relative-path recipe for one source. Only inspect the selected pack."""

from __future__ import annotations

import math
import os
from pathlib import Path, PurePosixPath

from . import files, stage
from .pack_index import catalog
from .stage_interaction import MAX_CELLS
from .stage_paint import Atlas, cutout
from .vault import slug, write_json

_TIMING = {".ase", ".aseprite", ".json"}


def _relative(path, folder):
    try:
        return Path(os.path.relpath(Path(path).absolute(), folder)).as_posix()
    except ValueError as error:
        raise ValueError("Put the plan and its sources on the same drive") from error


def _match(name, options):
    target = PurePosixPath(name).with_suffix("")
    matches = [
        f
        for f in options
        if PurePosixPath(f).suffix.lower() in _TIMING and PurePosixPath(f).with_suffix("") == target
    ]
    if len(matches) > 1:
        raise ValueError("Choose --timing explicitly. Found " + ", ".join(sorted(matches)))
    return matches[0] if matches else None


def _input(path, base, member, timing, cell, count, ms, pivot):
    if path.suffix.casefold() == ".json" and path.is_file():
        raise ValueError("A JSON plan is already editable. Use stage to build it.")
    auto = timing is None and cell is None and count is None and ms is None
    pack = (
        member is not None
        or (path.is_dir() and not (path / "drawing.json").is_file())
        or path.suffix.lower() == ".zip"
    )
    if pack:
        index = catalog(path) if auto or member is None else None
        if member is None:
            assets = index["assets"]
            if len(assets) != 1:
                raise ValueError(f"Found {len(assets)} PNGs. Run catalog and choose one with --member.")
            member = assets[0]["id"]
        if auto:
            timing = _match(member, [item["id"] for item in index["sidecars"]])
    elif auto and path.is_file() and path.suffix.lower() == ".png":
        match = _match(
            path.name,
            [
                p.name
                for p in path.parent.iterdir()
                if p.suffix.lower() in _TIMING and p.is_file() and not p.is_symlink()
            ],
        )
        timing = path.with_name(match) if match else None
    if timing is not None and not member:
        timing = _relative(timing, base)
    actor = dict(
        source=_relative(path, base),
        member=member,
        timing=timing,
        cell=cell,
        count=count,
        ms=ms,
        pivot=pivot,
    )
    return {k: v for k, v in actor.items() if v is not None}


def _extent(atlas, actor):
    """Union all visible cells around the fixed pivot. Ignore unused sheet padding."""
    px, py = actor["pivot"]
    dx = up = down = 0
    for _, cel, _, _ in atlas.items[-len(actor["frames"]) :]:
        bounds = cutout(cel).getbbox()
        if bounds:
            left, top, right, bottom = bounds
            dx = max(dx, px - left, right - px)
            up = max(up, py - top)
            down = max(down, bottom - py)
    if not dx:
        raise ValueError("This actor has no visible pixels at the stage alpha threshold (128)")
    return dx, up, down


def _lamps(width, height, foot):
    lamps = stage._lights({}, width, height, foot)
    for light in lamps:
        light["color"] = "#%02x%02x%02x" % tuple(light["color"])
    return lamps


def _cycle(hour):
    return {
        "cycle_ms": 24000,
        "keys": [
            {"ms": 0, "hour": hour, "wet": 0.85},
            {"ms": 4500, "hour": (hour + 4) % 24, "rain": 0.85, "wet": 1, "wind": 0.37, "mist": 0.24},
            {"ms": 9400, "hour": (hour + 9) % 24, "snow": 0.72, "cover": 0.38, "wind": -0.25, "wet": 0.5},
            {"ms": 13600, "hour": (hour + 13) % 24, "snow": 0.2, "cover": 0.76, "wet": 0.18},
            {"ms": 17800, "hour": (hour + 17) % 24, "wet": 0.1},
            {"ms": 21000, "hour": (hour + 21) % 24, "wet": 0.48},
        ],
    }


def draft(
    source,
    output,
    *,
    member=None,
    timing=None,
    cell=None,
    count=None,
    ms=None,
    pivot=None,
    size=None,
    hour=None,
    cycle=False,
    interaction=False,
    name="actor",
):
    """Read the real cels before writing a recipe. A failed draft leaves no partial plan."""
    dest = Path(output)
    if dest.suffix.lower() != ".json":
        raise ValueError("Choose a new .json plan")
    base = dest.absolute().parent
    actor = _input(Path(source), base, member, timing, cell, count, ms, pivot)
    actor["name"] = slug(name)
    # Validate with existing paths even if the new plan's folder does not yet exist.
    selected = {**actor, "source": str(Path(source).absolute())}
    if "timing" in actor and "member" not in actor:
        selected["timing"] = os.path.abspath(base / actor["timing"])
    atlas = Atlas()
    data = stage.prepare({"actors": [selected]}, base, atlas)["surfaces"][-1]
    dx, up, down = _extent(atlas, data)
    del atlas
    # A level floor mirrors the topmost ink about the contact row. Keep
    # foreground beyond it for surface motion, including on the tallest cel.
    reflection = up + max(5, math.ceil(up / 8))
    if size is None:
        w = max(240, 2 * (dx + 12))
        h = max(144, math.ceil((up + 12) * 4 / 3), (down + 8) * 4, min(2160, math.ceil(reflection * 8 / 3)))
        size = [w, h]
    width, height = size
    rim = height * 9 // 16
    x = width // 2
    # Respect a compact requested frame. Keep the actual sprite in view first.
    y = max(rim + 1, up, min(height * 3 // 4, height - reflection, height - down))
    actor.update(at=[x, y], pivot=data["pivot"], material="cloth")
    if min(x - dx, width - x - dx, y - up, height - y - down) < 0:
        raise ValueError(
            "The chosen viewport clips the source. Increase --size or check --cell and --pivot."
        )
    hour = 21 if hour is None else hour
    spec = {
        "size": list(size),
        "horizon": rim,
        "backdrop": {"color": "#293244", "material": "matte"},
        "ground": {"color": "#606574", "material": "stone"},
        "actors": [actor],
        "lights": _lamps(width, height, y),
        "hour": hour,
        "wet": 0.85,
        "bounce": 1,
        "shadows": True,
        "reflections": True,
    }
    if cycle:
        spec.update(_cycle(hour))
    if interaction:
        patch = {"surface": "ground"}
        length = height - spec["horizon"]
        if width * length > MAX_CELLS:
            # Keep the contact in view even with a large source sprite.
            span = min(width, 512)
            rows = min(length, MAX_CELLS // span)
            top = max(spec["horizon"], min(height - rows, y - rows // 2))
            patch["area"] = [x - span // 2, top, span, rows]
        spec["interaction"] = patch
    # Exercise the same parser as a later build, including the resolved output-relative files.
    checked = {**actor, **selected}
    stage.prepare({**spec, "actors": [checked]}, base, Atlas())
    write_json(files.require_new(dest), spec, expected=None)
    return {
        "plan": str(dest),
        "actor": name,
        "size": size,
        "cell": data["cell"],
        "pivot": data["pivot"],
        "frames": len(data["frames"]),
        "duration_ms": sum(f["ms"] for f in data["frames"]),
        "timing": actor.get("timing"),
        "cycle_ms": spec.get("cycle_ms", 0),
    }
