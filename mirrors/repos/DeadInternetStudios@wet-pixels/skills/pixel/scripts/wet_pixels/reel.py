"""One-file offline screening room. Keep every exposure in the original WebP."""

from __future__ import annotations

from base64 import b64encode
from dataclasses import dataclass
from html import escape
from io import BytesIO
import json
from pathlib import Path
import struct
from string import Template

from PIL import Image, ImageOps

from .files import open_art, require_new
from .preview import _webp

SCREEN = Path(__file__).parent / "screen"


@dataclass
class Take:
    title: str
    subtitle: str
    caption: str
    film: bytes
    poster: Image.Image
    # Crop in native coordinates, used for the programme only.
    crop: tuple | None = None
    cues: list | None = None
    godot: str = ""
    action: str = ""
    extra: Path | None = None
    detail: str = ""
    cadence: int = 0
    start: int = 0


def _u24(data, offset):
    return int.from_bytes(data[offset : offset + 3], "little")


def index(data, size):
    """Locate VP8L subchunks. The browser decodes pixels with its native WebP codec.

    This accepts only our lossless, non-disposing animation profile. Validate
    offsets and bounds while packing so playback needs no external parser.
    Each range points to the whole padded subchunk, including its type and size.
    """
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or len(data) != int.from_bytes(data[4:8], "little") + 8:
        raise ValueError("A reel needs an animated lossless WebP")
    i = 12
    frames = []
    t = 0
    while i < len(data):
        if i + 8 > len(data):
            raise ValueError("Incomplete WebP chunk")
        tag, n = struct.unpack_from("<4sI", data, i)
        a = i + 8
        end = a + n
        if end > len(data):
            raise ValueError("Incomplete WebP payload")
        if tag == b"VP8X":
            if n != 10 or (_u24(data, a + 4) + 1, _u24(data, a + 7) + 1) != size:
                raise ValueError("The poster and WebP dimensions differ")
        if tag == b"ANMF":
            if n < 29 or data[a + 16 : a + 20] != b"VP8L" or data[a + 24] != 47:
                raise ValueError("A reel needs VP8L in each frame")
            length = int.from_bytes(data[a + 20 : a + 24], "little")
            if n != 24 + length + length % 2:
                raise ValueError("Invalid WebP payload length")
            x, y, w, h, hold = (_u24(data, a + j) for j in (0, 3, 6, 9, 12))
            x *= 2
            y *= 2
            w += 1
            h += 1
            q = int.from_bytes(data[a + 25 : a + 29], "little")
            flags = data[a + 15]
            if ((q & 16383) + 1, ((q >> 14) & 16383) + 1) != (w, h) or x + w > size[0] or y + h > size[1]:
                raise ValueError("A WebP update is outside its canvas")
            if flags not in (0, 2) or not hold:
                raise ValueError("Reels use timed frames without background disposal")
            # Full, replacing frames give random access at a finite cost.
            key = (x, y, w, h) == (0, 0, *size) and (flags == 2 or not frames)
            if not frames and not key:
                raise ValueError("The first frame must fill the canvas")
            frames.append([t, a + 16, end, x, y, flags, int(key)])
            t += hold
        i = end + n % 2
    if not frames or i != len(data):
        raise ValueError("No complete animation in this WebP")
    return frames, t


def _base(data):
    return b64encode(data).decode("ascii")


def _uri(data, kind="png"):
    return f"data:image/{kind};base64," + _base(data)


def _png(image):
    buf = BytesIO()
    image.save(buf, "PNG")
    return _uri(buf.getvalue())


def _entry(take, number):
    poster = take.poster
    frames, total = index(take.film, poster.size)
    if take.crop is not None:
        thumb = poster.crop(take.crop).resize((96, 60), Image.Resampling.NEAREST)
    else:
        thumb = ImageOps.pad(poster, (96, 60), method=Image.Resampling.NEAREST, color="#252638")
    data = dict(
        name=take.title,
        sub=take.subtitle,
        caption=take.caption,
        w=poster.width,
        h=poster.height,
        frames=frames,
        ms=total,
        thumb=_png(thumb),
        cues=take.cues or [],
        godot=take.godot,
        action=take.action,
        detail=take.detail,
        cadence=take.cadence,
        start=take.start,
    )
    if take.extra:
        kind = take.extra.suffix.lower().lstrip(".")
        if kind not in {"png", "webp", "gif"}:
            raise ValueError("Use a PNG, GIF or WebP detail")
        data["extra"] = _uri(take.extra.read_bytes(), kind)
    if not 0 <= take.start < total:
        raise ValueError(f"Choose a start within {total} ms")
    movie = f'<script type="application/octet-stream" id="film-{number}">{_base(take.film)}</script>'
    return data, movie


def write(path, takes, *, title="Review", instructions=""):
    """Build from trusted art and plain captions. Inert data stays out of scripts."""
    path = Path(path)
    if path.suffix.lower() != ".html":
        raise ValueError("Choose a .html output")
    require_new(path)
    rows = []
    blobs = []
    for i, take in enumerate(takes):
        info, film = _entry(take, i)
        rows.append(info)
        blobs.append(film)
    if not rows:
        raise ValueError("A reel needs at least one drawing")
    payload = json.dumps(
        dict(items=rows, instructions=instructions), separators=(",", ":"), ensure_ascii=True
    ).replace("<", "\\u003c")
    html = Template((SCREEN / "reel.html").read_text(encoding="utf-8")).substitute(
        title=escape(title),
        icon=_uri((SCREEN / "ghost.png").read_bytes()),
        css=(SCREEN / "reel.css").read_text(encoding="utf-8"),
        script=(SCREEN / "reel.js").read_text(encoding="utf-8"),
        films="\n".join(blobs),
        programme=payload,
    )
    with path.open("x", encoding="utf-8", newline="\n") as f:
        f.write(html)
    return path


def review(sources, path, *, title="Review"):
    def takes():
        for source in sources:
            doc = open_art(source)
            frames = (doc.flatten(i) for i in range(doc.count))
            data = BytesIO()
            _webp(data, frames, [f.ms for f in doc.frames], 1, doc.loop, key_interval=16)
            marks = [[t, f.events] for t, f in doc.timeline() if f.events]
            name = Path(source).stem
            sub = f"{doc.width} × {doc.height} · {doc.count} {'cel' if doc.count == 1 else 'cels'}"
            caption = f"{doc.clip}  ·  pivot ({doc.pivot[0]}, {doc.pivot[1]})"
            yield Take(name, sub, caption, data.getvalue(), doc.flatten(), cues=marks)

    return write(path, takes(), title=title)
