"""Compile a layered cel and signed wind tracks into arrangements of atlas addresses."""

from __future__ import annotations

from base64 import b64decode, b64encode
from dataclasses import dataclass, field
from hashlib import sha256
from struct import iter_unpack, pack

from PIL import Image

from . import wind
from .brush import integer
from .drawing import Drawing

Point = tuple[int, int]
Rect = tuple[int, int, int, int]


class Bake(ValueError):
    """This actor needs a baked pose bank. The message explains why."""


@dataclass
class Part:
    name: str
    at: Point  # Top-left of the tight alpha box in the original cell.
    paint: Image.Image
    crop: str = ""  # Hash of the unedited source crop for an authored clip.


@dataclass
class Stamp:
    part: Part
    after_part: int
    relative: bool
    erase: bool
    fix: str
    scope: str
    under: str | None = None


@dataclass
class Score:
    cell: Point
    phases: int
    levels: int
    parts: list[Part]
    arrangements: list[tuple[Point, ...]]  # One offset per active part, back to front.
    pose: list[int]  # Row * phases + phase -> arrangement index.
    stamps: list[Stamp] = field(default_factory=list)
    stamps_of: dict[int, list[int]] = field(default_factory=dict)
    parts_of: list[list[int]] | None = None

    def layers(self, index):
        """Yield the anchor, part, destination, erase bit and rectangle index in paint order."""
        selected = self.stamps_of.get(index, ())
        active = range(len(self.parts)) if self.parts_of is None else self.parts_of[index]
        for i, (dx, dy) in zip(active, self.arrangements[index], strict=True):
            part = self.parts[i]
            yield i, part, (part.at[0] + dx, part.at[1] + dy), False, i
            for j in selected:
                stamp = self.stamps[j]
                if stamp.after_part == i:
                    u, v = stamp.part.at
                    at = (u + dx, v + dy) if stamp.relative else (u, v)
                    yield i, stamp.part, at, stamp.erase, len(self.parts) + j


def compile_clip(source: Drawing) -> Score:
    """Keep authored cels intact. Share only identical tight crops in the same paint layer."""
    if max(source.size) > 510:
        raise Bake("the cell exceeds 510 × 510 pixels")
    parts = []
    uses = [[] for _ in source.frames]
    offsets = [[] for _ in source.frames]
    for layer in source.layers:
        if layer.role != "paint":
            raise Bake(f"layer {layer.name} is a {layer.role} map")
        known = {}
        for i, cel in enumerate(layer.images):
            alpha = cel.getchannel("A")
            if any(alpha.histogram()[1:255]):
                raise Bake(f"layer {layer.name} has soft alpha in cel {i}")
            if len(source.layers) == 1 and alpha.getextrema()[0] == 0:
                # The single-layer baked path preserves RGB underneath zero alpha too.
                visible = Image.new("RGBA", cel.size)
                visible.paste(cel, mask=alpha)
                if cel.tobytes() != visible.tobytes():
                    raise Bake(f"cel {i} stores color behind transparent pixels")
            box = alpha.getbbox()
            if not box:
                continue
            image = cel.crop(box)
            raw = image.tobytes()
            digest = sha256(pack("<II", *image.size) + raw).hexdigest()
            key = image.size, digest, raw
            if key not in known:
                known[key] = len(parts)
                parts.append(Part(layer.name, box[:2], image, digest))
            p = known[key]
            x, y = parts[p].at
            uses[i].append(p)
            offsets[i].append((box[0] - x, box[1] - y))
    return Score(
        source.size, 1, 0, parts, [tuple(row) for row in offsets], list(range(source.count)), parts_of=uses
    )


def compile_score(source: Drawing, tracks: dict, *, levels: int = 3) -> Score:
    """Keep the first occurrence of each arrangement in baked wind-bank order."""
    if source.count != 1:
        raise Bake("the source has more than one cel")
    if max(source.size) > 510:
        raise Bake("the cell exceeds 510 × 510 pixels")
    paths, phases = wind.cluster_tracks(source, tracks, levels)
    parts = []
    for layer in source.layers:
        if layer.role != "paint":
            raise Bake(f"layer {layer.name} is a {layer.role} map")
        cel = layer.images[0]
        alpha = cel.getchannel("A")
        if any(alpha.histogram()[1:255]):
            raise Bake(f"layer {layer.name} has soft alpha")
        box = alpha.getbbox()
        if box:
            parts.append(Part(layer.name, box[:2], cel.crop(box)))

    arrangements = {}
    pose = []
    for row in range(2 * levels + 1):
        force = (row - levels) / levels
        for phase in range(phases):
            offsets = []
            for part in parts:
                dx, dy = paths[part.name][phase] if part.name in paths else (0, 0)
                offsets.append((round(dx * force), round(dy * abs(force))))
            pose.append(arrangements.setdefault(tuple(offsets), len(arrangements)))
    return Score(source.size, phases, levels, parts, list(arrangements), pose)


def pack_offsets(score: Score) -> str:
    """Encode signed little-endian 16-bit pairs in arrangement and part order."""
    values = [n for offsets in score.arrangements for pair in offsets for n in pair]
    return b64encode(pack(f"<{len(values)}h", *values)).decode("ascii")


def write_ident(parts: list[Part], places: list[Point]) -> tuple[Image.Image, list[Rect]]:
    """Pack parts into a strip. Each covered texel points into the separate paint atlas."""
    rects = []
    x = y = row = 0
    width = 1
    for part in parts:
        w, h = part.paint.size
        if x + w > 1024:
            x, y, row = 0, y + row, 0
        rects.append((x, y, w, h))
        x += w
        width = max(width, x)
        row = max(row, h)

    # A fully transparent source still has a valid, empty identity image.
    ident = Image.new("RGBA", (width, max(1, y + row)))
    out = ident.load()
    for part, (left, top), (x, y, w, h) in zip(parts, places, rects, strict=True):
        if (left, top) == (0, 0):
            raise ValueError("Atlas texel (0, 0) is reserved for empty space")
        integer(left, 0, 4096 - w, label="atlas x")
        integer(top, 0, 4096 - h, label="atlas y")
        ink = part.paint.load()
        for v in range(h):
            for u in range(w):
                if ink[u, v][3]:
                    ax, ay = left + u, top + v
                    high = (ax >> 8) | ((ay >> 8) << 4)
                    out[x + u, y + v] = ax & 255, ay & 255, high, 255
    return ident, rects


def _blit(page, ident, rect, at, erase):
    x, y, w, h = rect
    tile = ident.crop((x, y, x + w, y + h))
    page.paste((0, 0, 0, 0) if erase else tile, (*at, at[0] + w, at[1] + h), tile.getchannel("A"))


def compose(score: Score, ident: Image.Image, rects: list[Rect], index: int) -> Image.Image:
    """Build one address page, preserving lower layers through holes in the ink."""
    page = Image.new("RGBA", score.cell)
    if len(rects) != len(score.parts) + len(score.stamps):
        raise ValueError("Expected one identity rectangle per part and stamp")
    for _, _, at, erase, i in score.layers(index):
        _blit(page, ident, rects[i], at, erase)
    return page


def decode(page: Image.Image, paint: Image.Image) -> Image.Image:
    """Resolve the covered addresses of a page to the original RGBA ink."""
    result = Image.new("RGBA", page.size)
    addresses, ink, out = page.load(), paint.load(), result.load()
    for y in range(page.height):
        for x in range(page.width):
            r, g, b, a = addresses[x, y]
            if a:
                out[x, y] = ink[r | ((b & 15) << 8), g | ((b >> 4) << 8)]
    return result


def pages(faces):
    """Allocate bordered cells in stable height/width order, returning the shared array dimensions."""
    actors = [face for face in faces if "score" in face]
    if not actors:
        return None
    actors.sort(key=lambda f: (-f["cell"][1], -f["cell"][0]))
    largest = max(max(face["cell"]) + 2 for face in actors)
    edge = max(256, 1 << (largest - 1).bit_length())
    layer = x = y = row = 0
    for face in actors:
        w, h = (n + 2 for n in face["cell"])
        if x + w > edge:
            x, y, row = 0, y + row, 0
        if y + h > edge:
            layer, x, y, row = layer + 1, 0, 0, 0
        face["score"]["page"] = {"layer": layer, "at": [x + 1, y + 1]}
        x += w
        row = max(row, h)
    return {"size": [edge, edge], "layers": layer + 1}


def page_budget(faces, required):
    """Spend at most eight 1024² layers' worth of storage, regardless of the actual page size."""
    actors = [face for face in faces if "score" in face]
    baked = []
    while layout := pages(actors):
        if layout["size"][0] ** 2 * layout["layers"] <= 8 * 1024**2:
            break
        candidates = [face for face in actors if face["name"] not in required]
        if not candidates:
            raise ValueError("Required actors exceed the page budget")
        victim = min(candidates, key=lambda face: face["cell"][0] * face["cell"][1])
        actors.remove(victim)
        baked.append(victim["name"])
    return layout, baked


def offsets(data, index, *, raw=None):
    """Read one arrangement from a compiled, little-endian offset table."""
    if "parts_of" in data:
        start = data["starts"][index] * 4
        n = len(data["parts_of"][index]) * 4
    else:
        n = len(data["parts"]) * 4
        start = n * index
    if raw is None:
        raw = b64decode(data["offsets"], validate=True)
    return tuple(iter_unpack("<hh", raw[start : start + n]))


def active_parts(data, index):
    if "parts_of" in data:
        return [data["parts"][i] for i in data["parts_of"][index]]
    return data["parts"]


def blits(data, index, *, raw=None):
    """Unpack the compiled paint order used by both the patch sampler and the preview."""
    shifts = offsets(data, index, raw=raw)
    selected = data.get("stamps_of", {}).get(str(index), ())
    for i, (part, (dx, dy)) in enumerate(zip(active_parts(data, index), shifts, strict=True)):
        yield part, (part["at"][0] + dx, part["at"][1] + dy), False
        for j in selected:
            stamp = data["stamps"][j]
            if stamp["after_part"] == i:
                u, v = stamp["at"]
                yield stamp, (u + dx, v + dy) if stamp["relative"] else (u, v), stamp["erase"]


def page(face, index, paint, ident=None, *, drops=()):
    """Rebuild the exact address page, including for callers with only the paint atlas."""
    data = face["score"]
    layers = list(blits(data, index))
    layers.extend((face["drip"]["stamp"], at, False) for at in drops)
    if ident is None:
        parts = []
        places = []
        for item, _, _ in layers:
            x, y = item["uv"]
            _, _, w, h = item["ident"]
            parts.append(Part(item["name"], tuple(item["at"]), paint.crop((x, y, x + w, y + h))))
            places.append((x, y))
        ident, rects = write_ident(parts, places)
    else:
        rects = [item["ident"] for item, _, _ in layers]
    result = Image.new("RGBA", face["cell"])
    for rect, (_, at, erase) in zip(rects, layers, strict=True):
        _blit(result, ident, rect, at, erase)
    return result
