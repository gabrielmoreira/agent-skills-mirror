"""Package two visible performances without source labels or author metadata."""

from __future__ import annotations

import hashlib
from io import BytesIO
import json
from pathlib import Path
import secrets
from string import Template
import struct

from PIL import Image, features

from . import ballot
from .ballot_sources import read_pairs
from .brush import integer
from .drawing import PIXEL_BUDGET
from .files import open_art, publish
from .reel import SCREEN, _uri
from .vault import write_json


def _frames(path):
    if path.suffix.casefold() == ".webp" and path.is_file():
        with Image.open(path) as src:
            if src.format != "WEBP" or src.width * src.height > PIXEL_BUDGET:
                raise ValueError(f"Expected a game-sized WebP at {path}")
            for i in range(src.n_frames):
                src.seek(i)
                im = src.convert("RGBA")
                hold = src.info.get("duration") if src.n_frames > 1 else 100
                yield im, integer(hold, 1, 16_777_215, label="WebP frame duration")
        return
    doc = open_art(path)
    for i, frame in enumerate(doc.frames):
        yield doc.flatten(i), frame.ms


def _sheet(image):
    file = BytesIO()
    if features.check("webp"):
        image.save(file, "WEBP", lossless=True, quality=80, method=3, exact=True)
        return _uri(file.getvalue(), "webp")
    image.save(file, "PNG")
    return _uri(file.getvalue())


def _pack(path):
    """Short independent sheets allow native jumps in either direction.

    Compute identity from decoded visible RGBA and timing, before compression.
    New canvases keep file metadata, guide layers and events out of the ballot.
    """
    starts, pages = [], []
    digest = hashlib.sha256()
    ms = 0
    for i, (frame, hold) in enumerate(_frames(path)):
        if not i:
            w, h = frame.size
            if max(w, h) > 8192:
                raise ValueError("Use a study up to 8192 pixels on each side")
            limit = max(1, min(16, 2_097_152 // (w * h)))
            cols = min(4, limit, max(1, 4096 // w))
            rows = max(1, min(4096 // h, limit // cols))
            count = cols * rows
            digest.update(struct.pack("<II", w, h))
        if i % count == 0:
            page = Image.new("RGBA", (w * cols, h * rows))
        # An invisible RGB payload may still reveal a deleted mark or watermark.
        frame.paste((0, 0, 0, 0), mask=frame.getchannel("A").point([255] + [0] * 255))
        digest.update(struct.pack("<I", hold))
        digest.update(frame.tobytes())
        starts.append(ms)
        ms += hold
        at = i % count
        page.paste(frame, ((at % cols) * w, (at // cols) * h))
        if at == count - 1:
            pages.append(_sheet(page))
    tail = len(starts) % count
    if tail:
        pages.append(_sheet(page.crop((0, 0, min(tail, cols) * w, ((tail + cols - 1) // cols) * h))))
    return dict(w=w, h=h, ms=ms, starts=starts, cols=cols, capacity=count, pages=pages), digest.hexdigest()


def _screen(public, frames, sources):
    data = json.dumps(
        dict(**public, pairs=frames, sources=sources), separators=(",", ":"), ensure_ascii=True
    ).replace("<", "\\u003c")
    return Template((SCREEN / "ballot.html").read_text(encoding="utf-8")).substitute(
        icon=_uri((SCREEN / "ghost.png").read_bytes()),
        css=(SCREEN / "ballot.css").read_text(encoding="utf-8"),
        script=(SCREEN / "ballot.js").read_text(encoding="utf-8"),
        ballot=data,
    )


def write(plan, folder, *, seed=None, plates=False):
    """Share only index.html. The sibling key retains the trial-to-source mapping."""
    pairs, paths = read_pairs(Path(plan))
    with publish(folder) as out:
        sources, ids = {}, {}
        for label, path in paths.items():
            sources[label], ids[label] = _pack(path)
        key = ballot.plan(pairs, seed=secrets.randbits(64) if seed is None else seed, fingerprints=ids)
        # Number the media by first public appearance, never by input order.
        numbers, ordered = {}, []
        for trial in key["trials"]:
            order = ("a", "b") if trial["left"] == "a" else ("b", "a")
            ordered.append([numbers.setdefault(trial[side], len(numbers)) for side in order])
        public, media = ballot.public(key), [sources[name] for name in numbers]
        if plates:
            from .plates import plates as contact_sheets

            contact_sheets(out / "plates", public, ordered, media)
        html = _screen(public, ordered, media)
        (out / "index.html").write_text(html, encoding="utf-8", newline="\n")
        write_json(out / "key.json", key, expected=None)
    return dict(
        ballot=str(Path(folder) / "index.html"),
        private_key=str(Path(folder) / "key.json"),
        trials=len(pairs),
        token=key["token"],
        **({"plates": str(Path(folder) / "plates")} if plates else {}),
    )
