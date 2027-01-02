"""Lossless PNG, APNG and WebP proofs. A GIF uses one palette across the action."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
import math
import struct
import zlib

from PIL import Image

from .brush import integer, rgba
from .files import require_new
from .retouch import difference


def _enlarge(image, scale):
    if scale == 1:
        return image
    return image.resize((image.width * scale, image.height * scale), Image.Resampling.NEAREST)


def _chunk(stream, kind, data=b""):
    stream.write(struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data)))


def _compressed(image):
    block = BytesIO()
    image.save(block, "PNG", compress_level=6)
    raw = block.getvalue()
    offset = 8
    while offset < len(raw):
        length, tag = struct.unpack_from(">I4s", raw, offset)
        if tag == b"IDAT":
            yield raw[offset + 8 : offset + 8 + length]
        offset += length + 12


def apng(stream, frames, holds, *, size, loop=True, scale=1):
    """Stream RGBA cels without merging repeated holds or rounding millisecond cues."""
    integer(scale, 1, 32, label="scale")
    holds = [integer(ms, 1, 600000, label="hold") for ms in holds]
    if not holds:
        raise ValueError("Provide at least one exposure")
    w, h = size
    stream.write(b"\x89PNG\r\n\x1a\n")
    _chunk(stream, b"IHDR", struct.pack(">IIBBBBB", w * scale, h * scale, 8, 6, 0, 0, 0))
    count = sum(math.ceil(ms / 60000) for ms in holds)
    _chunk(stream, b"acTL", struct.pack(">II", count, 0 if loop else 1))
    seq, prev = 0, None
    for im, ms in zip(frames, holds, strict=True):
        if im.mode != "RGBA" or im.size != tuple(size):
            raise ValueError("APNG frames need identical RGBA canvases")
        while ms:
            box = (0, 0, w, h) if prev is None else difference(prev, im).getbbox() or (0, 0, 1, 1)
            tile = _enlarge(im.crop(box), scale)
            hold = min(ms, 60000)
            # SOURCE blend replaces erased cells. Keep even a repeated cel as a one-pixel update.
            _chunk(
                stream,
                b"fcTL",
                struct.pack(
                    ">IIIIIHHBB",
                    seq,
                    tile.width,
                    tile.height,
                    box[0] * scale,
                    box[1] * scale,
                    hold,
                    1000,
                    0,
                    0,
                ),
            )
            seq += 1
            for payload in _compressed(tile):
                if prev is None:
                    _chunk(stream, b"IDAT", payload)
                else:
                    _chunk(stream, b"fdAT", struct.pack(">I", seq) + payload)
                    seq += 1
            prev = im.copy()
            ms -= hold
    _chunk(stream, b"IEND")


def _indexed(frames):
    # For 256 colours or fewer, exact indices avoid quantizer collisions between close shades.
    colors = {}
    for im in frames:
        entries = im.getcolors(maxcolors=256)
        if entries is None:
            break
        for _, c in entries:
            colors.setdefault(c, len(colors))
        if len(colors) > 256:
            break
    else:
        palette = bytes(v for color in colors for v in color)
        for im in frames:
            own = im.quantize(colors=256, dither=Image.Dither.NONE)
            table = own.getpalette()
            lut = [colors.get(tuple(table[i : i + 3]), 0) for i in range(0, len(table), 3)]
            result = Image.frombytes("P", im.size, own.tobytes().translate(bytes(lut).ljust(256, b"\0")))
            result.putpalette(palette)
            yield result
        return
    # Fit one common palette from equally spaced samples. Never change it between cels.
    n = min(64, len(frames))
    w, h = frames[0].size
    factor = min(1.0, math.sqrt(1500000 / (w * h * n)))
    tw, th = max(1, int(w * factor)), max(1, int(h * factor))
    sample = Image.new("RGB", (tw, th * n))
    for j in range(n):
        im = frames[round(j * (len(frames) - 1) / max(1, n - 1))]
        sample.paste(im.resize((tw, th), Image.Resampling.NEAREST), (0, th * j))
    palette = sample.quantize(colors=256, dither=Image.Dither.NONE)
    for im in frames:
        yield im.quantize(palette=palette, dither=Image.Dither.NONE)


class _NativeFrames:
    """One-pass input for the two-pass GIF palette. Never retain scaled frames."""

    def __init__(self, spool, size):
        self.spool, self.size = spool, size
        self.length = 0
        self.stride = size[0] * size[1] * 3

    def append(self, image):
        self.spool.write(image.convert("RGB").tobytes())
        self.length += 1

    def __len__(self):
        return self.length

    def __getitem__(self, index):
        if not 0 <= index < self.length:
            raise IndexError(index)
        self.spool.seek(index * self.stride)
        return Image.frombytes("RGB", self.size, self.spool.read(self.stride))


def _gif_tile(stream, image, palette, x, y, delay):
    # Pillow writes a single non-interlaced image. Reuse its LZW blocks,
    # sharing the file's global palette and positioning just this update.
    image.putpalette(palette)
    buf = BytesIO()
    image.save(buf, "GIF", optimize=False, interlace=False)
    data = buf.getvalue()
    pos = 13 + len(palette)
    if data[13:pos] != palette or data[pos] != 0x2C or data[pos + 9] != 0 or data[-1] != 0x3B:
        raise ValueError("This GIF encoder changed the shared colour table or layout. Use APNG.")
    stream.write(struct.pack("<4sHBB", b"\x21\xf9\x04\x04", delay, 0, 0))
    stream.write(struct.pack("<BHH", 0x2C, x, y))
    stream.write(data[pos + 5 : -1])


def _gif(stream, images, holds, scale, loop, size):
    from tempfile import SpooledTemporaryFile
    from PIL import ImageChops

    elapsed = rounded = 0
    delays = []
    with SpooledTemporaryFile(max_size=16 * 1024 * 1024) as spool:
        frames = _NativeFrames(spool, size)
        for im, ms in zip(images, holds, strict=True):
            if ms < 10:
                raise ValueError("A GIF cannot hold a cel for under 10 ms. Use APNG.")
            elapsed += ms
            new_total = (elapsed + 5) // 10
            delays.append(new_total - rounded)
            rounded = new_total
            frames.append(im)

        previous = None
        for image, delay in zip(_indexed(frames), delays, strict=True):
            if previous is None:
                palette = bytes(image.getpalette()).ljust(768, b"\0")
                stream.write(b"GIF89a")
                stream.write(struct.pack("<HHBBB", size[0] * scale, size[1] * scale, 0xF7, 0, 0))
                stream.write(palette)
                if loop:
                    stream.write(b"\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00")
                box = (0, 0, *size)
            else:
                changed = ImageChops.difference(image, previous)
                box = changed.getbbox() or (0, 0, 1, 1)
            tile = _enlarge(image.crop(box), scale)
            _gif_tile(stream, tile, palette, box[0] * scale, box[1] * scale, delay)
            previous = image
    return rounded * 10


def _lossless_tile(tile):
    """Use Pillow for pixels, keep only the self-contained VP8L subchunk."""
    buf = BytesIO()
    tile.save(
        buf, "WEBP", lossless=True, quality=80, method=3, exact=True, exif=b"", icc_profile=b"", xmp=b""
    )
    data = buf.getvalue()
    if data[8:16] == b"WEBPVP8L":
        n = struct.unpack_from("<I", data, 16)[0]
        if len(data) == 20 + n + n % 2:
            return data[12:]
    raise ValueError("This WebP encoder changed the lossless tile layout. Use APNG.")


def _webp(stream, images, holds, scale, loop, *, key_interval=None):
    """Stream native deltas. Only the current tile is enlarged.

    https://developers.google.com/speed/webp/docs/riff_container
    Store the frame rectangle at even display coordinates. Overwrite it
    for erasures and partial alpha. For opaque scenes with sparse changes,
    send transparent skips and opaque replacements over the prior canvas.
    """
    from PIL import features

    if not features.check("webp"):
        raise ValueError("This Pillow build lacks WebP support. Use an APNG.")

    def u24(n):
        return n.to_bytes(3, "little")

    prev = None
    alpha = False
    for index, (im, ms) in enumerate(zip(images, holds, strict=True)):
        flags = 2
        if prev is None:
            stream.write(b"RIFF" + bytes(4) + b"WEBP")
            stream.write(struct.pack("<4sII", b"VP8X", 10, 2))
            stream.write(u24(im.width * scale - 1) + u24(im.height * scale - 1))
            stream.write(struct.pack("<4sIIH", b"ANIM", 6, 0, 0 if loop else 1))
        if prev is None or (key_interval and index % key_interval == 0):
            x = y = 0
            tile = im.copy()
        else:
            changed = difference(prev, im)
            x, y, r, b = changed.getbbox() or (0, 0, 1, 1)
            x -= (x * scale) % 2
            y -= (y * scale) % 2
            box = (x, y, r, b)
            tile = im.crop(box)
            if tile.getchannel("A").getextrema()[0] == 255:
                marks = changed.crop(box)
                if marks.histogram()[0] * 2 > marks.width * marks.height:
                    tile = Image.new("RGBA", marks.size)
                    tile.paste(im.crop(box), (0, 0), marks)
                    flags = 0
        alpha |= tile.getchannel("A").getextrema()[0] != 255
        data = _lossless_tile(_enlarge(tile, scale))
        frame = u24(x * scale // 2) + u24(y * scale // 2)
        frame += u24(tile.width * scale - 1) + u24(tile.height * scale - 1)
        frame += u24(ms) + bytes([flags])
        stream.write(struct.pack("<4sI", b"ANMF", len(data) + 16))
        stream.write(frame)
        stream.write(data)
        if stream.tell() > 0xFFFFFFFE:
            raise ValueError("The WebP exceeds the RIFF size limit. Split the clip.")
        prev = im.copy()
    end = stream.tell()
    stream.seek(4)
    stream.write(struct.pack("<I", end - 8))
    if alpha:
        stream.seek(20)
        stream.write(bytes([0x12]))
    stream.seek(end)


def movie(path, frames, holds, *, size, loop=True, scale=1, matte=None):
    """Write an iterable of native RGBA frames to a fresh file. Return duration in ms.

    APNG and WebP stream the cels and preserve repeated holds.
    GIF rounds cumulative time to 10 ms
    and fits a single palette for the whole clip over an opaque background.
    """
    integer(scale, 1, 32, label="scale")
    holds = [integer(ms, 1, 600000, label="hold") for ms in holds]
    if not holds:
        raise ValueError("Provide at least one exposure")
    path = Path(path)
    ext = path.suffix.lower()
    if ext not in (".png", ".apng", ".webp", ".gif"):
        raise ValueError("Use .png for a still or .apng, .webp, .gif for motion")
    if ext == ".png" and len(holds) != 1:
        raise ValueError("For animated PNG choose .apng")
    if ext == ".gif" and matte is None:
        matte = "#87b8c2"
    color = rgba(matte) if matte is not None else None
    if color and color[3] != 255:
        raise ValueError("Choose an opaque background")
    w, h = size
    pixels = w * h
    if pixels * scale * scale > 48_000_000:
        raise ValueError("Reduce the scale for this canvas")
    if ext == ".gif" and (max(w, h) * scale > 65535 or pixels * len(holds) > 384_000_000):
        raise ValueError("Use a smaller native clip or a streaming APNG")
    if ext == ".webp" and max(w, h) * scale > 16383:
        raise ValueError("Reduce the WebP scale or use a streaming APNG")

    def cels():
        for im, _ in zip(frames, holds, strict=True):
            if im.mode != "RGBA" or im.size != (w, h):
                raise ValueError(f"Expected RGBA frames at {w} × {h}")
            if color:
                bg = Image.new("RGBA", (w, h), color)
                bg.alpha_composite(im)
                yield bg
            else:
                yield im

    duration = sum(holds)
    with require_new(path).open("xb") as stream:
        try:
            if ext == ".png":
                (im,) = cels()
                _enlarge(im, scale).save(stream, "PNG")
            elif ext == ".apng":
                apng(stream, cels(), holds, size=(w, h), loop=loop, scale=scale)
            elif ext == ".webp":
                _webp(stream, cels(), holds, scale, loop)
            else:
                duration = _gif(stream, cels(), holds, scale, loop, (w, h))
        except BaseException:
            stream.close()
            path.unlink(missing_ok=True)
            raise
    return duration


def preview(doc, path, *, frame=None, scale=1, matte=None):
    """Write a still .png or a full .apng/.webp/.gif."""
    doc.validate()
    if Path(path).suffix.lower() == ".png":
        indices = [doc.index(0 if frame is None else frame)]
    elif frame is not None:
        raise ValueError("Choose a .png output for a single frame")
    else:
        indices = range(doc.count)
    return movie(
        path,
        (doc.flatten(i) for i in indices),
        [doc.frames[i].ms for i in indices],
        size=doc.size,
        loop=doc.loop,
        scale=scale,
        matte=matte,
    )
