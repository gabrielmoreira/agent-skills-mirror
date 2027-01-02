"""Read explicit artist inks and publish a new refined PNG or drawing."""

from __future__ import annotations

import os
from importlib import import_module
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from . import files
from .brush import rgba
from .drawing import Drawing, read_png
from .refine import RGB, Ramp, drawing as refine_drawing, refine
from .vault import read_json


STOPS = ("shade", "paint", "light")
FLAGS = ("contour", "fixed")


def _rgb(value, label) -> RGB:
    if isinstance(value, str) and len(value) == 7:
        try:
            return rgba(value)[:3]
        except ValueError:
            pass
    raise ValueError(f"{label} must be a #RRGGBB string")


def _read_ramps(path: Path) -> dict[RGB, Ramp]:
    rows = read_json(path)
    if not isinstance(rows, dict):
        raise ValueError("Ramp table must map source #RRGGBB inks to their ramps")

    table = {}
    required_fields = set(STOPS)
    allowed_fields = set(STOPS + FLAGS)
    for source, row in rows.items():
        rgb = _rgb(source, "Source ink")
        if rgb in table:
            raise ValueError(f"Duplicate source ink {source}")
        if not isinstance(row, dict) or not required_fields <= row.keys() or row.keys() - allowed_fields:
            raise ValueError(f"Ramp {source} needs shade, paint and light, with optional contour and fixed")
        stops = {name: _rgb(row[name], f"Ramp {source} {name}") for name in STOPS}
        flags = {name: row.get(name, False) for name in FLAGS}
        for name, value in flags.items():
            if type(value) is not bool:
                raise ValueError(f"Ramp {source} {name} must be a boolean")
        table[rgb] = Ramp(**stops, **flags)
    return table


def _save_png(image: Image.Image, output: Path) -> None:
    output = files.require_new(output)
    with TemporaryDirectory(prefix=".wet-pixels-", dir=output.parent) as work:
        staged = Path(work) / "refined.png"
        image.save(staged, format="PNG")
        if os.name == "nt":
            staged.rename(output)
        else:
            output.hardlink_to(staged)


def write(
    source: Path,
    ramps: Path,
    output: Path,
    *,
    cell=None,
    allow_unlisted=False,
    detail=True,
    thin=True,
    diagonals=True,
) -> Path:
    editable = source.is_dir()
    if editable and cell is not None:
        raise ValueError("Use --cell for PNG sheets. Editable drawings already have individual cels.")
    if not editable:
        if not source.is_file():
            raise ValueError(f"Choose a local static PNG or editable drawing directory at {source}")
        if output.suffix.lower() != ".png":
            raise ValueError("Choose a .png output file for a PNG source")

    table = _read_ramps(ramps)
    try:
        import_module("numpy")
    except ImportError as error:
        raise ValueError(
            "Refine requires NumPy. In the Python environment running pixel, run python -m pip install numpy"
        ) from error

    def ink(rgb: RGB) -> Ramp:
        ramp = table.get(rgb)
        if ramp is not None:
            return ramp
        if allow_unlisted:
            return Ramp(rgb, rgb, rgb, fixed=True)
        missing = "#" + bytes(rgb).hex()
        raise ValueError(f"Missing ramp for {missing}. Add it to the table or use --allow-unlisted.")

    options = dict(detail=detail, thin=thin, diagonals=diagonals)
    if editable:
        result = refine_drawing(Drawing.load(source), ink, **options)
        files.save(result, output)
    else:
        try:
            image = read_png(source)
        except Image.DecompressionBombError as error:
            raise ValueError("Split large sheets before re-inking") from error
        _save_png(refine(image, ink, cell=cell, **options), output)
    return output
