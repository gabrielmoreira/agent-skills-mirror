"""A steady room palette and fresh pigment for each held sprite drawing."""

from __future__ import annotations

import math
import struct
from io import BytesIO
from itertools import groupby

from PIL import Image, ImageChops

from .files import require_new
from .stage_paint import cutout
from .stage_preview import poses, texture


def _mask(scene, atlas, size, ms):
    result = Image.new("L", size)
    for actor, frame, (left, z, lift, flipped) in poses(scene, ms, actors_only=True):
        image = texture(actor, frame, atlas).getchannel("A")
        if flipped:
            image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        cut = cutout(image.resize(actor["span"], Image.Resampling.NEAREST))
        result.paste(255, (left, z - lift - cut.height), cut)
    return result


def _samples(images):
    # A sublinear mass gives faint hues and thin highlights a share of the palette.
    coarse = images.point([(v // 4) * 4 + 2 for v in range(256)] * 3)
    counts = coarse.getcolors(64**3)
    strip = bytearray()
    for count, rgb in sorted(counts, key=lambda pair: pair[1]):
        strip += bytes(rgb) * round(count**0.64)
    return Image.frombytes("RGB", (len(strip) // 3, 1), bytes(strip))


def _palette(im, n):
    if im.width * im.height > 10000:
        im = _samples(im)
    return im.quantize(colors=n, dither=Image.Dither.NONE, kmeans=1)


def _shared(read, count, size, colors):
    w, h = size
    n = min(count, 48)
    factor = min(1.0, math.sqrt(780000 / (w * h * n)))
    w, h = max(1, int(w * factor)), max(1, int(h * factor))
    tiles = Image.new("RGB", (w, h * n))
    for j in range(n):
        im = read(round(j * (count - 1) / max(1, n - 1)))
        tiles.paste(im.resize((w, h), Image.Resampling.NEAREST), (0, j * h))
    return _palette(tiles, colors)


def _group_palette(read, group, mask, colors):
    # Only pixels actually covered by the actor enter the second fit. Do not spend
    # palette slots on the empty margin of a sheet or on a transparent arc.
    box = mask.getbbox()
    if not box:
        return None
    n = min(len(group), 6)
    data = bytearray()
    crop = mask.crop(box)
    if crop.width * crop.height > 65536:
        scale = math.sqrt(65536 / (crop.width * crop.height))
        crop = crop.resize((max(1, int(crop.width * scale)), max(1, int(crop.height * scale))), 0)
    pixels = [i * 3 for i, a in enumerate(crop.tobytes()) if a]
    for j in range(n):
        im = read(group[round(j * (len(group) - 1) / max(1, n - 1))]).crop(box)
        raw = im.resize(crop.size, 0).tobytes()
        for index in pixels:
            data.extend(raw[index : index + 3])
    return _palette(Image.frombytes("RGB", (len(data) // 3, 1), bytes(data)), colors) if data else None


def _block(stream, tile, rgb, x, y, delay, first):
    # Reuse Pillow's LZW encoder with explicit local palettes. Index 255 means
    # "keep the previous display pixel", even when its palette entry has moved.
    tile.putpalette(rgb)
    buf = BytesIO()
    tile.save(buf, "GIF", optimize=False, interlace=False)
    data = buf.getvalue()
    pos = 13 + len(rgb)
    if data[13:pos] != rgb or data[pos] != 44 or data[pos + 9] != 0 or data[-1] != 59:
        raise ValueError("Unexpected GIF block layout. Use WebP or APNG.")
    if first:
        stream.write(b"GIF89a" + data[6:pos] + b"\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00")
    stream.write(
        struct.pack("<4sHBB", b"\x21\xf9\x04\x04" if first else b"\x21\xf9\x04\x05", delay, 255, 0)
    )
    stream.write(struct.pack("<BHHHHB", 44, x, y, tile.width, tile.height, 0 if first else 135))
    if not first:
        stream.write(rgb)
    stream.write(data[pos + 10 : -1])


def write(path, scene, atlas, read, times, holds, zoom):
    actors = [a for a in scene["surfaces"] if a["kind"] == "actor"]
    size = tuple(scene["size"])
    if max(size) * zoom > 65535:
        raise ValueError("Reduce the scale for GIF")
    fixed = 174 if actors else 255
    shared = _shared(read, len(times), size, fixed)
    # Pillow 10 returns a palette padded to 256 entries. Newer versions may trim it.
    table = bytes(shared.getpalette()[: fixed * 3]).ljust(fixed * 3, b"\0")

    def pose_at(i):
        current = poses(scene, times[i], actors_only=True)
        return tuple((id(frame), placement) for _, frame, placement in current), times[i] // 250

    previous = None
    elapsed = rounded = 0
    with require_new(path).open("xb") as stream:
        try:
            for _, batch in groupby(range(len(times)), key=pose_at):
                group = list(batch)
                mask = _mask(scene, atlas, size, times[group[0]])
                local = _group_palette(read, group, mask, 255 - fixed)
                extra = bytes(local.getpalette()[: (255 - fixed) * 3]) if local else b""
                rgb = (table + extra).ljust(768, b"\0")
                for i in group:
                    image = read(i)
                    index = image.quantize(palette=shared, dither=Image.Dither.NONE)
                    if local:
                        inks = image.quantize(palette=local, dither=Image.Dither.NONE)
                        lut = bytes(min(254, v + fixed) for v in range(256))
                        index.paste(Image.frombytes("P", size, inks.tobytes().translate(lut)), mask=mask)
                    index.putpalette(rgb)
                    mapped = index.convert("RGB")
                    if previous is None:
                        x = y = 0
                        tile = index
                    else:
                        diff = ImageChops.difference(mapped, previous)
                        r, g, b = diff.split()
                        change = ImageChops.lighter(r, ImageChops.lighter(g, b))
                        box = change.getbbox() or (0, 0, 1, 1)
                        x, y = box[:2]
                        tile = index.crop(box)
                        tile.paste(255, mask=change.crop(box).point([255] + [0] * 255))
                    if zoom != 1:
                        tile = tile.resize(
                            (tile.width * zoom, tile.height * zoom), Image.Resampling.NEAREST
                        )
                    elapsed += holds[i]
                    new_total = (elapsed + 5) // 10
                    _block(stream, tile, rgb, x * zoom, y * zoom, new_total - rounded, previous is None)
                    previous = mapped
                    rounded = new_total
            stream.write(b";")
        except BaseException:
            stream.close()
            path.unlink(missing_ok=True)
            raise
    return rounded * 10
