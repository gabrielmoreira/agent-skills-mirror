"""Paired contact sheets. Resolve only the same anonymous pixels seen by the browser."""

from base64 import b64decode
from bisect import bisect_right
from io import BytesIO

from PIL import Image, ImageDraw

from .board import _font
from .review import _board
from .vault import write_json


class _Reader:
    """Decode at most one small packed sheet per side while stepping forward."""

    def __init__(self, track):
        self.track = track
        self.number = -1

    def frame(self, t):
        info = self.track
        i = bisect_right(info["starts"], t) - 1
        page, n = divmod(i, info["capacity"])
        if self.number != page:
            raw = b64decode(info["pages"][page].split(",", 1)[1], validate=True)
            with Image.open(BytesIO(raw)) as src:
                self.page = src.convert("RGBA")
            self.number = page
        w, h = info["w"], info["h"]
        row, col = divmod(n, info["cols"])
        return self.page.crop((col * w, row * h, (col + 1) * w, (row + 1) * h))


def _spreads(folder, n, pair):
    # A shorter action holds at the end. A one-cel take has no clock.
    times = sorted({t for side in pair for t in side["starts"]})
    end = max((side["ms"] for side in pair if len(side["starts"]) > 1), default=0)
    holds = [b - a for a, b in zip(times, times[1:] + [end])]
    w, h = (max(side[dim] for side in pair) for dim in ("w", "h"))
    scale = max(1, min(10, 480 // w, (480 if len(times) == 1 else 225) // h))
    width, height = max(128, w * scale), max(64, h * scale)
    across = (128, 128 + width + 12)
    stride = height + 12
    size = min(12, max(1, 1440 // stride))
    readers = [_Reader(side) for side in pair]
    font, small = _font(16), _font(13)
    for k, i in enumerate(range(0, len(times), size), 1):
        stops = times[i : i + size]
        img = _board(across[1] + width + 16, 46 + stride * len(stops) + 4)
        img.paste("#111116", (0, 0, *img.size))
        pen = ImageDraw.Draw(img)
        pen.text((16, 14), f"PAIR  {n:02}", fill="#ffcb70", font=font)
        for x, label in zip(across, ("FIRST", "SECOND")):
            pen.text((x, 14), label, fill="#f8f2e7", font=font)
        for j, t in enumerate(stops):
            y = 46 + j * stride
            middle = y + height // 2
            if end:
                pen.text((16, middle - 20), f"{t} ms", fill="#f8f2e7", font=small)
                pen.text((16, middle + 1), f"+{holds[i + j]} ms", fill="#aaa9b4", font=small)
            else:
                pen.text((16, middle - 8), "STILL", fill="#aaa9b4", font=small)
            for x, reader in zip(across, readers):
                art = reader.frame(t)
                if scale > 1:
                    art = art.resize((art.width * scale, art.height * scale), Image.Resampling.NEAREST)
                img.paste("#151a27", (x, y, x + width, y + height))
                img.paste(art, (x + (width - art.width) // 2, y + (height - art.height) // 2), art)
        name = f"{n:02}.{k:03}.png"
        img.save(folder / name, compress_level=4)
        yield {"file": name, "scale": scale, "starts_ms": stops, "holds_ms": holds[i : i + size]}


def plates(folder, public, pairs, sources):
    """Keep author names, project paths, IDs and hidden checks out of the review."""
    folder.mkdir()
    tag = {k: public[k] for k in ("version", "token")}
    trials = []
    for i, (question, choices) in enumerate(zip(public["questions"], pairs, strict=True), 1):
        pair = [sources[j] for j in choices]
        trials.append(
            {
                "number": i,
                "question": question or "Which version would you keep?",
                "sheets": list(_spreads(folder, i, pair)),
            }
        )
    instructions = {
        "columns": ["left", "right"],
        "choices": ["left", "right", "tie", "skip"],
        "timing": "Each row starts when either drawing changes. + is the hold in ms. A still has zero duration.",
        "trials": trials,
    }
    write_json(folder / "questions.json", {**tag, **instructions}, expected=None)
    write_json(
        folder / "response.json",
        {**tag, "answers": [{"choice": None, "note": ""} for _ in pairs]},
        expected=None,
    )
