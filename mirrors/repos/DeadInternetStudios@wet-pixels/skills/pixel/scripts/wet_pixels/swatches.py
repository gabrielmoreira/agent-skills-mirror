"""Audit the raw paint in a drawing against named game swatches."""

from __future__ import annotations

from heapq import nsmallest

from .brush import hex_color, rgba, swatches
from .drawing import Drawing

MAX_DISTINCT = 65_536


def audit(doc: Drawing, allowed: dict, *, limit: int = 32) -> dict:
    """Count RGBs in paint cels, including ink covered by other layers.

    Alpha zero is clear. Other alpha values match by RGB, including in the
    allowed swatches. Aliases count as one colour. First locations follow layer
    order, then frame index, then row-major order, with zero-based coordinates.
    Raise ValueError above 65,536 painted RGBs to bound the colour inventory.
    ``limit`` caps the missing colour sample while totals remain exact.
    """
    if not isinstance(doc, Drawing):
        raise ValueError("Provide a Drawing for the swatch audit")
    if type(limit) is not int or limit < 0:
        raise ValueError("limit must be a nonnegative integer")
    doc.validate()

    allowed_rgb = set()
    for value in swatches(allowed).values():
        r, g, b, alpha = rgba(value)
        if alpha:
            allowed_rgb.add((r, g, b))

    counts = {}
    first = {}
    partial = 0
    for layer in doc.layers:
        if layer.role != "paint":
            continue
        for frame, image in enumerate(layer.images):
            bounds = image.getbbox(alpha_only=True)
            if bounds is None:
                continue
            left, top, right, bottom = bounds
            pixels = image.load()
            for y in range(top, bottom):
                for x in range(left, right):
                    r, g, b, alpha = pixels[x, y]
                    if not alpha:
                        continue
                    rgb = (r, g, b)
                    count = counts.get(rgb, 0)
                    if not count:
                        if len(counts) == MAX_DISTINCT:
                            raise ValueError(f"Swatch audit supports at most {MAX_DISTINCT:,} painted RGBs")
                        if rgb not in allowed_rgb:
                            first[rgb] = (layer.name, frame, x, y)
                    counts[rgb] = count + 1
                    partial += alpha < 255

    missing = []
    for rgb in nsmallest(limit, first, key=lambda rgb: (-counts[rgb], rgb)):
        layer, frame, x, y = first[rgb]
        missing.append(
            {
                "color": hex_color((*rgb, 255)),
                "count": counts[rgb],
                "first": {"layer": layer, "frame": frame, "x": x, "y": y},
            }
        )
    return {
        "painted": sum(counts.values()),
        "distinct": len(counts),
        "partial": partial,
        "off_palette": sum(counts[rgb] for rgb in first),
        "distinct_off_palette": len(first),
        "missing": missing,
        "unused": [hex_color((*rgb, 255)) for rgb in sorted(allowed_rgb - counts.keys())],
    }
