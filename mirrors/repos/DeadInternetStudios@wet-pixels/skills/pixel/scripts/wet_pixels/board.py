"""Rebuild a character sheet from a small local list of poses and crops.

Cells name drawings relative to the plan file. A row can align gestures
from unrelated clips on the same anatomical landmark, at native pitch.
"""

from __future__ import annotations

from pathlib import Path
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFont

from .brush import integer, rgba
from .files import open_art
from .review import window, _board, LIGHT, MINT, DIM
from .vault import read_json


def _font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:  # Pillow 10.0
        return ImageFont.load_default()


def _label(pen, at, value, font, shade, space):
    if not isinstance(value, str) or not value.strip() or "\n" in value or len(value) > 512:
        raise ValueError("Use a short one-line label")
    if pen.textlength(value, font=font) > space:
        raise ValueError(f"Shorten the label {value!r} to fit the row")
    pen.text(at, value, font=font, fill=shade)


def model_sheet(plan_path):
    """Render an ordered sheet. No imports, scripts, project scan or generated metadata."""
    path = Path(plan_path)
    root = path.parent.resolve()
    data = read_json(path)
    if (
        not isinstance(data, dict)
        or not isinstance(data.get("rows"), list)
        or not 1 <= len(data["rows"]) <= 64
    ):
        raise ValueError("A model sheet needs a title and 1 to 64 rows")
    small, medium, big = _font(12), _font(15), _font(21)

    @lru_cache(maxsize=3)
    def drawing(name):
        if not isinstance(name, str) or not name or Path(name).is_absolute():
            raise ValueError("Name a drawing relative to the sheet")
        source = root / name
        if not source.resolve().is_relative_to(root):
            raise ValueError("Keep the drawing beside the plan or in a subfolder")
        return open_art(source)

    rows = []
    width, height = 480, 62
    for row in data["rows"]:
        if (
            not isinstance(row, dict)
            or not isinstance(row.get("cells"), list)
            or not 1 <= len(row["cells"]) <= 64
        ):
            raise ValueError("Provide 1 to 64 [source, frame] pairs on each row")
        x, y, w, h = row["region"]
        integer(x)
        integer(y)
        integer(w, 1, 8192)
        integer(h, 1, 8192)
        scale = integer(row.get("scale", 3), 1, 32, label="scale")
        count = len(row["cells"])
        tile = max(104, w * scale)
        width = max(width, 32 + count * (tile + 8))
        rows.append((row, height, scale))
        height += h * scale + 82
    canvas = _board(width, height)
    pen = ImageDraw.Draw(canvas)
    _label(pen, (20, 16), data["title"], big, LIGHT, width - 40)
    pen.line((20, 50, width - 21, 50), fill="#3c4656")
    for row, top, scale in rows:
        x, y, w, h = row["region"]
        pin = row.get("pin")
        caption = f"{scale}x    /    {w} x {h} px    /    {pin or 'origin'}"
        length = pen.textlength(caption, font=small)
        _label(pen, (20, top), row["label"], medium, MINT, width - 60 - length)
        _label(pen, (width - 20 - length, top + 2), caption, small, DIM, width - 40)
        matte = rgba(row.get("matte", data.get("matte", "#87b8c2")))
        if matte[3] != 255:
            raise ValueError("Use an opaque matte for a sheet")
        n = len(row["cells"])
        for j, cell in enumerate(row["cells"]):
            if not isinstance(cell, list) or len(cell) != 2:
                raise ValueError("Cells are [source, frame] pairs")
            name, i = cell
            doc = drawing(name)
            image = window(doc, i, row["region"], pin, layers=row.get("layers"))
            left = 20 + (width - 32) * j // n
            col = (width - 32) * (j + 1) // n - (width - 32) * j // n - 8
            y0 = top + 26
            rect = Image.new("RGBA", (col, h * scale), matte)
            rect.alpha_composite(image.resize((w * scale, h * scale), 0), ((col - w * scale) // 2, 0))
            canvas.paste(rect, (left, y0))
            text = f"{Path(name).name}    {i}"
            _label(pen, (left, y0 + h * scale + 5), text, small, LIGHT, col)
        if "note" in row:
            _label(pen, (20, top + 51 + h * scale), row["note"], small, DIM, width - 40)
    return canvas
