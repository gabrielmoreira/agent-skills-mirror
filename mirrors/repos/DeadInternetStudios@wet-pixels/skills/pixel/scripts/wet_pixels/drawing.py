"""Layered, editable cels with native coordinates and explicit timing.

A small drawing.json accompanies either single-pose PNGs or native sheets.
Repeated cels may share a single-pose file. Each pose remains independently
editable in memory, and also on disk when saved as sheets.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field, asdict
from pathlib import Path

from PIL import Image

from .brush import Brush, integer, point, swatches
from .cel_pages import Pages
from .vault import canonical, read_json, write_json, slug

ROLES = ("paint", "guide", "mask", "normal", "specular")
PIXEL_BUDGET = 96 * 1024 * 1024


def _budget(w, h, count, layers):
    integer(w, 1, 8192, label="width")
    integer(h, 1, 8192, label="height")
    integer(count, 1, 4096, label="cel count")
    integer(layers, 1, 128, label="layer count")
    if w * h * count * layers > PIXEL_BUDGET:
        raise ValueError("Split this drawing into smaller assets or clips")


def read_png(path, size=None, *, max_side=None):
    if path.is_symlink():
        raise ValueError(f"Expected a local PNG at {path}")
    with Image.open(path) as source:
        if source.format != "PNG" or getattr(source, "n_frames", 1) != 1:
            raise ValueError(f"Use a static PNG for {path.name}")
        if size and source.size != tuple(size):
            raise ValueError(f"Wrong size for {path.name}, expected {size}")
        if max_side is not None and max(source.size) > max_side:
            raise ValueError(f"Choose a PNG at most {max_side} × {max_side} for {path.name}")
        _budget(*source.size, 1, 1)
        return source.convert("RGBA")


@dataclass
class Exposure:
    ms: int = 100
    sockets: dict = field(default_factory=dict)
    contacts: dict = field(default_factory=dict)
    boxes: dict = field(default_factory=dict)
    events: list = field(default_factory=list)

    def validate(self):
        integer(self.ms, 1, 600000, label="hold (ms)")
        for points in (self.sockets, self.contacts, self.boxes):
            if not isinstance(points, dict):
                raise ValueError("Expected named registration data")
            for key, coords in points.items():
                slug(key)
                if points is self.boxes:
                    if not isinstance(coords, (list, tuple)) or len(coords) != 4:
                        raise ValueError("Boxes are [left, top, width, height]")
                    point(coords[:2])
                    integer(coords[2], 1)
                    integer(coords[3], 1)
                else:
                    point(coords)
        if not isinstance(self.events, list):
            raise ValueError("Events are a list of names")
        for name in self.events:
            slug(name)


@dataclass
class Layer:
    name: str
    role: str
    images: list[Image.Image]


class Drawing:
    def __init__(self, width, height, *, count=1, ms=100, pivot=None, palette=None, clip="idle", loop=True):
        _budget(width, height, count, 1)
        self.width = width
        self.height = height
        self.pivot = point(pivot if pivot is not None else (width // 2, height))
        self.palette = swatches({} if palette is None else palette)
        self.clip = slug(clip)
        self.loop = loop
        self.frames = [Exposure(integer(ms, 1, 600000, label="hold (ms)")) for _ in range(count)]
        self.layers = []
        self.add_layer("ink")

    @property
    def size(self):
        return self.width, self.height

    @property
    def count(self):
        return len(self.frames)

    @property
    def duration(self):
        return sum(f.ms for f in self.frames)

    def add_layer(self, name, role="paint", *, before=None):
        slug(name)
        if role not in ROLES:
            raise ValueError(f"Choose a layer role in {ROLES}")
        if self.has(name):
            raise ValueError(f"Layer {name} already exists")
        if role in ("normal", "specular") and any(a.role == role for a in self.layers):
            raise ValueError(f"Use one {role} layer")
        pos = len(self.layers) if before is None else self.layers.index(self.layer(before))
        _budget(*self.size, self.count, len(self.layers) + 1)
        layer = Layer(name, role, [Image.new("RGBA", self.size) for _ in self.frames])
        self.layers.insert(pos, layer)
        return layer

    def has(self, name):
        return any(a.name == name for a in self.layers)

    def layer(self, name):
        for layer in self.layers:
            if layer.name == name:
                return layer
        raise ValueError(
            f"Unknown layer {name!r}. Available layers: {', '.join(a.name for a in self.layers)}"
        )

    def index(self, i):
        return integer(i, 0, self.count - 1, label="frame index")

    def cel(self, name="ink", i=0):
        """Return a live brush. Use its .image for arbitrary Pillow operations."""
        return Brush(self.layer(name).images[self.index(i)], self.palette)

    def timeline(self):
        """Iterate (start_ms, exposure) in one pass, independent of looping."""
        ms = 0
        for frame in self.frames:
            yield ms, frame
            ms += frame.ms

    def event_ms(self, name, occurrence=0):
        """Time a second clip or effect to a named event on this drawing."""
        slug(name)
        integer(occurrence, 0, 4095, label="event occurrence")
        for ms, frame in self.timeline():
            if name in frame.events:
                if occurrence == 0:
                    return ms
                occurrence -= 1
        raise ValueError(f"{self.clip} has no matching {name!r} event")

    def at(self, ms):
        ms = integer(ms, 0, 2**53 - 1, label="playback time")
        if self.loop:
            ms %= self.duration
        for i, frame in enumerate(self.frames):
            if ms < frame.ms:
                return i
            ms -= frame.ms
        return self.count - 1

    def insert(self, i, ms=100, *, copy_from=None):
        """Insert a blank or independent copy. Events belong to the source cel."""
        from copy import deepcopy

        integer(i, 0, self.count, label="insert position")
        _budget(*self.size, self.count + 1, len(self.layers))
        frame = Exposure() if copy_from is None else deepcopy(self.frames[self.index(copy_from)])
        frame.ms = integer(ms, 1, 600000, label="hold (ms)")
        frame.events = []
        self.frames.insert(i, frame)
        for layer in self.layers:
            layer.images.insert(
                i, Image.new("RGBA", self.size) if copy_from is None else layer.images[copy_from].copy()
            )

    def remove(self, i):
        if self.count == 1:
            raise ValueError("Keep at least one drawing")
        self.frames.pop(self.index(i))
        for layer in self.layers:
            layer.images.pop(i)

    def flatten(self, i=0, role="paint"):
        self.index(i)
        if role not in ROLES:
            raise ValueError("Unknown drawing role")
        bg = {"normal": (128, 128, 255, 255), "specular": (0, 0, 0, 255)}.get(role, (0, 0, 0, 0))
        result = Image.new("RGBA", self.size, bg)
        for layer in self.layers:
            if layer.role == role:
                result.alpha_composite(layer.images[i])
        return result

    def validate(self):
        _budget(*self.size, self.count, len(self.layers))
        slug(self.clip)
        point(self.pivot)
        swatches(self.palette)
        if type(self.loop) is not bool:
            raise ValueError("loop must be a boolean")
        if len(set(a.name for a in self.layers)) != len(self.layers):
            raise ValueError("Duplicate layer name")
        if not any(a.role == "paint" for a in self.layers):
            raise ValueError("Provide at least one paint layer")
        for role in ("normal", "specular"):
            if sum(a.role == role for a in self.layers) > 1:
                raise ValueError(f"Keep a single {role} layer")
        for frame in self.frames:
            frame.validate()
        for layer in self.layers:
            slug(layer.name)
            if layer.role not in ROLES or len(layer.images) != self.count:
                raise ValueError(f"Check role and cel count for {layer.name}")
            if any(
                not isinstance(im, Image.Image) or im.size != self.size or im.mode != "RGBA"
                for im in layer.images
            ):
                raise ValueError(f"All cels in {layer.name} need {self.size} RGBA pixels")

    def info(self):
        return {
            "schema": 1,
            "size": list(self.size),
            "pivot": list(self.pivot),
            "palette": swatches(self.palette),
            "clip": self.clip,
            "loop": self.loop,
            "frames": [asdict(f) for f in self.frames],
            "layers": [{"name": a.name, "role": a.role} for a in self.layers],
        }

    def fingerprint(self):
        """Hash decoded cells, timing, metadata and layer order, independent of zlib."""
        self.validate()
        digest = hashlib.sha256(canonical(self.info()))
        for layer in self.layers:
            for image in layer.images:
                digest.update(image.tobytes())
        return digest.hexdigest()

    def save(self, path, *, sheets=False):
        """Write a new directory. Opt in to layer sheets with True or (columns, rows).

        Each page is at most 2048 pixels wide or high unless an individual
        cel exceeds that dimension. Pose order, holds, pivots, untouched RGB
        under transparency, and the drawing fingerprint survive either form.
        """
        self.validate()
        pages = None if sheets is False else Pages.layout(self.size, self.count, sheets)
        path = Path(path)
        path.mkdir(parents=True, exist_ok=True)
        if path.is_symlink() or any(path.iterdir()):
            raise ValueError("Save the drawing in a new directory")
        info = self.info()
        if pages is not None:
            info.update(schema=2, grid=[pages.columns, pages.rows])
        for layer, record in zip(self.layers, info["layers"]):
            folder = path / "layers" / layer.name
            folder.mkdir(parents=True)
            if pages is not None:
                record["cels"] = list(range(self.count))
                pages.save(folder, layer.images)
                continue
            indices = {}
            record["cels"] = []
            for i, im in enumerate(layer.images):
                key = hashlib.sha256(im.tobytes()).digest()
                if key not in indices:
                    im.save(folder / f"{i:04d}.png")
                    indices[key] = i
                record["cels"].append(indices[key])
        write_json(path / "drawing.json", info, expected=None)

    @classmethod
    def load(cls, path):
        path = Path(path)
        if path.is_symlink() or (path / "layers").is_symlink():
            raise ValueError("Use a local drawing")
        data = read_json(path / "drawing.json")
        try:
            if (
                not isinstance(data, dict)
                or type(data.get("schema")) is not int
                or data.get("schema") not in (1, 2)
            ):
                raise ValueError("Unknown drawing schema")
            layers = data["layers"]
            frames = data["frames"]
            palette = data["palette"]
            w, h = data["size"]
            if not isinstance(layers, list) or not isinstance(frames, list):
                raise ValueError("Malformed drawing")
            if not isinstance(palette, dict):
                raise ValueError("The palette maps names to colours")
            _budget(w, h, len(frames), len(layers))
            pages = Pages.read(data) if data["schema"] == 2 else None
            doc = cls(
                w,
                h,
                count=len(frames),
                pivot=point(data["pivot"]),
                palette=palette,
                clip=data["clip"],
                loop=data["loop"],
            )
            doc.frames = [Exposure(**row) for row in frames]
            doc.layers.clear()
            for item in layers:
                name = slug(item["name"])
                layer = doc.add_layer(name, item["role"])
                directory = path / "layers" / name
                if directory.is_symlink():
                    raise ValueError(f"Use a local layer {name}")
                ids = item["cels"]
                if pages is not None:
                    pages.verify_slots(ids)
                    layer.images[:] = pages.load(directory, read_png)
                    continue
                if not isinstance(ids, list) or len(ids) != doc.count:
                    raise ValueError(f"Wrong cel count in {name}")
                for i, j in enumerate(ids):
                    integer(j, 0, i, label="cel source")
                    if ids[j] != j:
                        raise ValueError("Expected a direct cel reference")
                    layer.images[i] = (
                        read_png(directory / f"{j:04d}.png", doc.size) if j == i else layer.images[j].copy()
                    )
            doc.validate()
            return doc
        except (KeyError, TypeError, AttributeError) as error:
            raise ValueError(f"Malformed drawing at {path}: {error}") from error
