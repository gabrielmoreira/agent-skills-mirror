"""Audit gaps exposed by rigid paint layers. Suggestions never modify the source drawing."""

from __future__ import annotations

from collections import Counter
from math import ceil, sqrt

from PIL import Image, ImageDraw

from . import review, stage_parts, wind
from .board import _font
from .brush import hex_color, integer
from .components import enclosed


def _neighbors(x, y):
    return (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)


def _cel(score, arrangement):
    image = Image.new("RGBA", score.cell)
    for part, (dx, dy) in zip(score.parts, score.arrangements[arrangement], strict=True):
        image.paste(part.paint, (part.at[0] + dx, part.at[1] + dy), part.paint)
    return image


def _suggest(layer, x, y):
    if not (0 <= x < layer.width and 0 <= y < layer.height) or layer.getpixel((x, y))[3]:
        return None
    samples = Counter()
    for u, v in _neighbors(x, y):
        if 0 <= u < layer.width and 0 <= v < layer.height:
            color = layer.getpixel((u, v))
            if color[3]:
                samples[color] += 1
    if not samples:
        return None

    def order(color):
        r, g, b, _ = color
        return -samples[color], 2126 * r + 7152 * g + 722 * b, color

    return hex_color(min(samples, key=order))


def _proof(score, groups, report):
    width, height = score.cell
    tile_w, tile_h = max(216, width * 3 + 16), height * 3 + 46
    columns = max(1, min(6, ceil(sqrt(len(groups) * tile_h / tile_w))))
    rows = ceil(len(groups) / columns)
    sheet = review._board(max(560, tile_w * columns + 16), 78 + tile_h * rows)
    pen = ImageDraw.Draw(sheet)
    title, label = _font(20), _font(13)
    accent = "#68ffde"
    pen.text((16, 10), "Reveal audit", font=title, fill=review.LIGHT)
    count = len(report["regions"])
    note = f"{count} gaps marked in green.  {report['affected']} of {report['arrangements']} arrangements "
    note += f"exceed the resting count of {report['rest_small']}."
    pen.text((16, 40), note, font=label, fill=review.DIM)
    for i, (k, holes, extra) in enumerate(groups):
        x, y = 16 + (i % columns) * tile_w, 68 + (i // columns) * tile_h
        line = f"#{k}    {len(holes)} marked    {extra:+d} vs rest"
        pen.text((x, y), line, font=label, fill=review.LIGHT)
        y += 22
        cel = _cel(score, k).resize((width * 3, height * 3), Image.Resampling.NEAREST)
        pen.rectangle((x, y, x + tile_w - 17, y + cel.height - 1), fill="#263346")
        sheet.paste(cel, (x, y), cel)
        for hole in holes:
            for u, v in hole:
                a, b = x + u * 3, y + v * 3
                pen.rectangle((a, b, a + 2, b + 2), fill=accent)
                pen.rectangle((a - 2, b - 2, a + 4, b + 4), outline=accent)
    return sheet


def reveal(doc, tracks, *, levels=3, sockets=None, size=2, budget=None):
    """Count net increases separately from new locations. A moving gap can change only its location."""
    score = stage_parts.compile_score(doc, tracks, levels=levels)
    wind.cluster_sockets(doc, tracks, sockets)
    integer(size, 1, 510**2, label="maximum hole size")
    if budget is not None:
        integer(budget, 0, 2**31 - 1, label="region budget")
    rest = list(enclosed(doc.flatten(0)))
    rest_small = sum(len(hole) <= size for hole in rest)
    touches = {p for hole in rest for x, y in hole for p in ((x, y), *_neighbors(x, y))}
    uses = Counter(score.pose)
    layers = [doc.layer(part.name).images[0] for part in score.parts]
    votes, suggestions = Counter(), {}
    groups, regions, increases = [], [], []
    for k, offsets in enumerate(score.arrangements):
        small = [hole for hole in enclosed(_cel(score, k)) if len(hole) <= size]
        extra = len(small) - rest_small
        if extra > 0:
            increases.append({"arrangement": k, "extra": extra})
        holes = [hole for hole in small if touches.isdisjoint(hole)]
        if holes or extra > 0:
            groups.append((k, holes, extra))
        for hole in holes:
            regions.append({"arrangement": k, "pixels": [list(xy) for xy in hole]})
            for x, y in hole:
                for part, layer, (dx, dy) in zip(score.parts, layers, offsets, strict=True):
                    key = part.name, x - dx, y - dy
                    if key not in suggestions:
                        suggestions[key] = _suggest(layer, x - dx, y - dy)
                    if suggestions[key] is not None:
                        votes[key] += uses[k]
    report = {
        "arrangements": len(score.arrangements),
        "size": size,
        "rest_small": rest_small,
        "affected": len(increases),
        "peak_extra": max((row["extra"] for row in increases), default=0),
        "increases": increases,
        "region_arrangements": sum(bool(holes) for _, holes, _ in groups),
        "regions": regions,
        "votes": [
            {"part": name, "at": [x, y], "votes": n, "ink": suggestions[name, x, y]}
            for (name, x, y), n in votes.most_common()
        ],
        "budget": budget,
        "ok": budget is None or len(regions) <= budget,
    }
    return _proof(score, groups, report), report
