"""Propose editable shade progressions from neighboring inks in a drawing."""

from collections import Counter
from math import atan2, hypot, pi

from PIL import Image, ImageDraw

from . import files, tone
from .vault import write_json


def _lab(rgb):
    def linear(channel):
        c = channel / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = map(linear, rgb)
    l_ = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m_ = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s_ = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    light = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return light, atan2(b, a) if hypot(a, b) > 1e-6 else None


def _neighbors(doc):
    colors = set()
    counts = Counter()
    for layer in doc.layers:
        if layer.role != "paint":
            continue
        for image in layer.images:
            data = image.load()
            for y in range(image.height):
                for x in range(image.width):
                    pixel = data[x, y]
                    if pixel[3] < 128:
                        continue
                    rgb = pixel[:3]
                    colors.add(rgb)
                    if len(colors) > 255 * 15:
                        raise ValueError("Select a smaller palette for a 255-row ramp table")
                    for u, v in ((x - 1, y), (x, y - 1)):
                        if u < 0 or v < 0:
                            continue
                        other = data[u, v]
                        if other[3] >= 128 and other[:3] != rgb:
                            counts[rgb, other[:3]] += 1
                            counts[other[:3], rgb] += 1
    return sorted(colors, key=lambda ink: (tone._brightness(ink), ink)), counts


def propose(doc):
    colors, counts = _neighbors(doc)
    lab = {rgb: _lab(rgb) for rgb in colors}
    links = {}
    for i, rgb in enumerate(colors):
        light, hue = lab[rgb]
        best = -float("inf")
        for other in colors[i + 1 :]:
            if tone._brightness(other) == tone._brightness(rgb):
                continue
            value, angle = lab[other]
            delta = value - light
            dh = abs((hue - angle + pi) % (2 * pi) - pi) if None not in (hue, angle) else 0
            if delta < 0.02 or dh > 1.2:
                continue
            score = counts[rgb, other] / (1 + 8 * delta) - 60 * max(0, delta - 0.16) - 2 * dh
            if score > best:
                best = score
                links[rgb] = other

    # Preserve converging branches and split long chains with a common end ink.
    targets = set(links.values())
    ramps = []
    for first in colors:
        if first not in links or first in targets:
            continue
        while first in links:
            chain = [first]
            while chain[-1] in links and len(chain) < 15:
                chain.append(links[chain[-1]])
            inks = ["#" + bytes(color).hex() for color in chain]
            ramps.append({"name": f"ramp-{len(ramps) + 1}", "inks": inks, "lift": 2, "drop": 2})
            first = chain[-1]
    if not ramps:
        raise ValueError("No compatible pair of darker and lighter inks. Supply an authored ramp.")
    data = {"schema": 1, "ramps": ramps, "layers": {}}
    tone.Table(data)
    return data


def proof(data):
    rows = data["ramps"]
    width = max(len(row["inks"]) for row in rows)
    image = Image.new("RGB", (94 + 64 * width, 16 + 54 * len(rows)), "#202026")
    pen = ImageDraw.Draw(image)
    for i, ramp in enumerate(rows):
        top = 12 + i * 54
        pen.text((10, top + 8), ramp["name"], "#faf8f3")
        for j, ink in enumerate(ramp["inks"]):
            x = 82 + 64 * j
            pen.rectangle((x, top, x + 63, top + 27), ink)
            pen.text((x, top + 30), ink, "#dedee6")
    return image


def write(source, output, preview=None):
    if output.suffix.lower() != ".json":
        raise ValueError("Give ramps a new .json file")
    files.require_new(output)
    if preview is not None:
        if preview.suffix.lower() != ".png":
            raise ValueError("Choose a .png output for the ramp proof")
        files.require_new(preview)
    data = propose(files.open_art(source))
    if preview is not None:
        image = proof(data)
        with preview.open("xb") as stream:
            image.save(stream, "PNG")
    write_json(output, data, expected=None)
    return {"file": str(output), "ramps": len(data["ramps"]), "proof": str(preview) if preview else None}
