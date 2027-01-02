"""Visual diagnostics. Let the artist decide which version reads best."""

from __future__ import annotations

import math
from PIL import Image, ImageDraw

from .brush import integer, rgba
from .files import anchor
from .retouch import difference

BG = "#131a27"
LIGHT = "#dce8f5"
DIM = "#8b9db6"
MINT = "#70f8c5"
PEACH = "#ff967b"
POINTS = ("#ffd163", "#66eded", "#ff7396", "#c99afe", "#ecf1b1", "#84aaff")


def _board(w, h):
    if w * h > 48_000_000 or max(w, h) > 60000:
        raise ValueError("This proof would be too large. Reduce the scale or select fewer frames.")
    return Image.new("RGB", (w, h), BG)


def _mark(frame, name):
    if name.startswith("contact:"):
        return frame.contacts.get(name[8:])
    return frame.sockets.get(name, frame.contacts.get(name))


def window(doc, frame, region, pin=None, *, layers=None):
    """Crop relative to the selected point. Transparent padding is for viewing only."""
    x, y, w, h = region
    px, py = anchor(doc, frame, pin)
    box = x + px, y + py, x + px + w, y + py + h
    if layers is None:
        return doc.flatten(frame).crop(box)
    if not isinstance(layers, list) or not layers or not all(isinstance(k, str) for k in layers):
        raise ValueError("Provide a nonempty list of layer names")
    if len(set(layers)) != len(layers):
        raise ValueError("Specify each layer once")
    for name in layers:
        doc.layer(name)
    out = Image.new("RGBA", (w, h))
    for layer in doc.layers:
        if layer.name in layers:
            out.alpha_composite(layer.images[frame].crop(box))
    return out


def proof(doc, *, scale=3, columns=4, frames=None, against=None, pin=None, region=None, matte="#698399"):
    """Pose rows show paint and silhouette, or old, new and changed cells."""
    integer(scale, 1, 32, label="scale")
    integer(columns, 1, 32, label="columns")
    picks = list(range(doc.count)) if frames is None else list(frames)
    if not picks:
        raise ValueError("Select at least one drawing")
    if against and (doc.size != against.size or doc.count != against.count):
        raise ValueError("Compare equal-sized drawings with the same cel count")
    default = (-(doc.width // 2), -(doc.height // 2)) if pin is not None else (0, 0)
    x, y, w, h = region or (*default, *doc.size)
    for n in (x, y, w, h):
        integer(n)
    if w < 1 or h < 1:
        raise ValueError("Give the crop a positive width and height")
    columns = min(len(picks), columns)
    tile_w = max(w * scale, 86)
    tile_h = h * scale
    pane = 3 if against else 2
    cell_w, cell_h = tile_w + 6, (tile_h + 3) * pane + 21
    board = _board(columns * cell_w + 6, math.ceil(len(picks) / columns) * cell_h + 32)
    pen = ImageDraw.Draw(board)
    legend = "Before / Candidate / Changed" if against else "Colour / Silhouette"
    pen.text((6, 7), legend, fill=MINT)

    def grab(art, i):
        return window(art, i, (x, y, w, h), pin)

    for j, k in enumerate(picks):
        i = doc.index(k)
        active = grab(doc, i)
        if against:
            old = grab(against, i)
            edits = difference(active, old)
            delta = Image.new("RGBA", old.size, "#111823")
            delta.paste("#344358", (0, 0, w, h), active.getchannel("A"))
            delta.paste(PEACH, (0, 0, w, h), edits)
            layers = [old, active, delta]
        else:
            shadow = Image.new("RGBA", active.size, "#16202d")
            shadow.paste("#fcf4da", (0, 0, w, h), active.getchannel("A"))
            layers = [active, shadow]
        x0 = 6 + (j % columns) * cell_w
        y0 = 27 + (j // columns) * cell_h
        for n, im in enumerate(layers):
            yy = y0 + (tile_h + 3) * n
            board.paste(
                rgba(matte)[:3] if n < pane - 1 else (22, 32, 45), (x0, yy, x0 + tile_w, yy + tile_h)
            )
            big = im.resize((w * scale, h * scale), Image.Resampling.NEAREST)
            board.paste(big, (x0 + (tile_w - w * scale) // 2, yy), big)
        pen.text(
            (x0, y0 + cell_h - 20),
            f"{i}   {doc.frames[i].ms} ms",
            fill=PEACH if doc.frames[i].events else LIGHT,
        )
    return board


def paths(doc, keys=None, *, scale=3):
    """Spatial trails and time-weighted x/y tracks. Contact gaps are left open."""
    integer(scale, 1, 24, label="scale")
    if keys is None:
        keys = list(dict.fromkeys(k for f in doc.frames for k in (*f.sockets, *f.contacts)))[:6]
    if not 1 <= len(keys) <= 12:
        raise ValueError("Pick one to twelve socket or contact names")
    w, h = doc.size
    margin = 14
    left = max(256, margin + w * scale + 24)
    width = left + 608
    height = max(h * scale + 88, 102 + 72 * len(keys))
    im = _board(width, height)
    pen = ImageDraw.Draw(im)
    pen.text((margin, 12), f"{doc.clip[:22]}  /  {doc.count} cels  /  {doc.duration} ms", fill=LIGHT)
    pen.text((left, 8), "Time in ms    /    Per-axis ranges in pixels    /    Y points down", fill=MINT)
    ghost = doc.flatten(0)
    ghost.putalpha(ghost.getchannel("A").point([v // 3 for v in range(256)]))
    im.paste("#242f41", (margin, 41, margin + w * scale, 41 + h * scale))
    big = ghost.resize((w * scale, h * scale), 0)
    im.paste(big, (margin, 41), big)
    pen.text((margin, height - 22), "Ring = start    Square = end    Amber = event", fill=DIM)
    start = left + 145
    end = width - margin - 4
    y0 = 43
    time = 0
    times = []
    for f in doc.frames:
        pos = start + round((end - start) * time / doc.duration)
        times.append(pos)
        time += f.ms
        pen.line([(pos, y0), (pos, y0 + len(keys) * 72 - 10)], fill="#49515b" if f.events else "#222d3c")
        if f.events:
            pen.rectangle((pos - 1, 34, pos + 1, 39), fill=PEACH)
    times.append(end)
    for tick in range(5):
        x = start + round((end - start) * tick / 4)
        pen.text((x, 21), str(round(doc.duration * tick / 4)), anchor="mt", fill=DIM)
    for j, key in enumerate(keys):
        color = POINTS[j % len(POINTS)]
        tr = [_mark(f, key) for f in doc.frames]
        if all(p is None for p in tr):
            raise ValueError(f"Unknown track {key}")
        top = y0 + 72 * j
        pen.text((left, top), key[:22], fill=color)
        extents = []
        for lane, axis in enumerate("xy"):
            values = [p[lane] for p in tr if p is not None]
            lo, hi = min(values), max(values)
            extents.append(((lo + hi) / 2, max(8, hi - lo)))
            label = str(lo) if lo == hi else f"{lo} .. {hi}"
            pen.text((left, top + 18 + lane * 15), f"{axis}   {label}", fill=DIM)
        for y in (top, top + 29, top + 59):
            pen.line([(start, y), (end, y)], fill="#354052")
        prev = None
        last = None
        first = None
        for n, p in enumerate(tr):
            if p is None:
                prev = None
                continue
            x, y = p
            if 0 <= x < w and 0 <= y < h:
                at = (margin + int((x + 0.5) * scale), 41 + int((y + 0.5) * scale))
                if first is None:
                    first = at
                if prev is not None:
                    pen.line((prev, at), fill=color, width=1)
                pen.ellipse((at[0] - 1, at[1] - 1, at[0] + 1, at[1] + 1), fill=color)
                prev = last = at
            else:
                prev = None
            for lane, v in enumerate((x, y)):
                mid, span = extents[lane]
                yy = top + 14 + 30 * lane + round(23 * (v - mid) / span)
                pen.line([(times[n], yy), (max(times[n], times[n + 1] - 1), yy)], fill=color, width=2)
        if first is None:
            continue
        x, y = first
        pen.ellipse((x - 4, y - 4, x + 4, y + 4), outline=color)
        x, y = last
        pen.rectangle((x - 2, y - 2, x + 2, y + 2), outline=color)
    return im
