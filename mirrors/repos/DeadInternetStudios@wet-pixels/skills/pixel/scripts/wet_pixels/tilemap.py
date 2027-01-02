"""One native grid for composing, picking and exporting game terrain.

The diamond basis follows Godot's Diamond Down layout. Ownership is
evaluated at pixel centres so even a point on a seam has exactly one owner.
TileMapLayer data is the format written by Godot 4.8 stable.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import struct

from PIL import Image, ImageChops

from .brush import point
from .drawing import Drawing, PIXEL_BUDGET
from .export import _grid
from .files import publish
from .vault import write_json


@dataclass(frozen=True)
class Grid:
    pitch: tuple[int, int]
    origin: tuple[int, int] = (0, 0)
    grid: str = "diamond"

    def __post_init__(self):
        if self.grid not in ("diamond", "square"):
            raise ValueError("Choose diamond or square cells")
        for v in point(self.pitch):
            if v % 2 or not 2 <= v <= 4096:
                raise ValueError("Use even grid dimensions between 2 and 4096")
        point(self.origin)

    def center(self, cell):
        i, j = point(cell)
        w, h = self.pitch
        x, y = self.origin
        if self.grid == "square":
            return x + i * w, y + j * h
        return x + (i - j) * (w // 2), y + (i + j) * (h // 2)

    def pick(self, pixel):
        """Inverse at the centre of an integer pixel with half-open ties."""
        x, y = point(pixel)
        w, h = self.pitch
        u = 2 * (x - self.origin[0]) + 1
        v = 2 * (y - self.origin[1]) + 1
        if self.grid == "square":
            return (u + w) // (2 * w), (v + h) // (2 * h)
        area = w * h
        return ((u * h + v * w + area) // (2 * area), (v * w - u * h + area) // (2 * area))

    def footprint(self):
        """Return one opaque tile as an L mask centred in the pitch box."""
        w, h = self.pitch
        if self.grid == "square":
            return Image.new("L", self.pitch, 255)
        # Intersect -wh <= +/-u*h+v*w < wh for the odd cell-centre u's.
        # Row rasterisation avoids an area-sized list of Python points.
        mask = Image.new("L", self.pitch)
        for y in range(h):
            v = 2 * y + 1 - h
            lower = max(-w * h - v * w, v * w - w * h + 1)
            upper = min(w * h - 1 - v * w, v * w + w * h)
            x0 = (lower + (w - 1) * h + 2 * h - 1) // (2 * h)
            x1 = (upper + (w - 1) * h) // (2 * h)
            if x1 >= x0:
                mask.paste(255, (x0, y, x1 + 1, y + 1))
        return mask


def _placement(layer):
    i0, j0 = layer["start"]
    for j, row in enumerate(layer["rows"], j0):
        for i, k in enumerate(row, i0):
            if k is not None:
                yield i, j, k


def _coverage(doc, index, image, grid, footprint):
    w, h = grid.pitch
    x, y = doc.pivot
    area = (x - w // 2, y - h // 2, x + w // 2, y + h // 2)
    missing = ImageChops.subtract(footprint, image.getchannel("A").crop(area))
    if box := missing.getbbox():
        u, v, _, _ = box
        # The top-left corner of the bounding box need not itself be missing.
        u = missing.crop((0, v, w, v + 1)).getbbox()[0]
        raise ValueError(f"{doc.clip} cel {index} leaves the grid open at ({u + area[0]}, {v + area[1]})")


class Map:
    """Open a plan and its local drawings. Cels are independent tile designs."""

    def __init__(self, path):
        from .map_plan import read_plan

        self.plan = read_plan(Path(path))
        data = self.plan
        self.size = tuple(data["size"])
        self.grid = Grid(tuple(data["pitch"]), tuple(data["origin"]), data["grid"])
        self.drawings = {}
        self.cells = []
        self.pages = {}
        root = Path(path).parent
        verified = set()
        footprint = self.grid.footprint()
        budget = 0
        for layer in data["layers"]:
            source = layer["art"]
            if source not in self.drawings:
                doc = Drawing.load(root / source)
                if doc.width % 2 or doc.height % 2:
                    raise ValueError(f"Use an even canvas for tile drawing {source}")
                budget += doc.width * doc.height * doc.count * (len(doc.layers) + 1)
                if budget > PIXEL_BUDGET:
                    raise ValueError("Split large tile drawings across smaller maps")
                self.drawings[source] = doc
                self.pages[source] = [doc.flatten(i) for i in range(doc.count)]
            doc = self.drawings[source]
            nodes = []
            for i, j, k in _placement(layer):
                if k >= doc.count:
                    raise ValueError(f"{layer['name']} at ({i}, {j}) needs missing cel {k} in {source}")
                if layer["solid"] and (source, k) not in verified:
                    _coverage(doc, k, self.pages[source][k], self.grid, footprint)
                    verified.add((source, k))
                x, y = self.grid.center((i, j))
                nodes.append((x + layer["offset"][0], y + layer["offset"][1], i, j, k))
            self.cells.append(sorted(nodes, key=lambda c: (c[1], c[0])))

    def paint(self, *, layers=None):
        """Reproduce the configured viewport, clipping only at its outside edge."""
        image = Image.new("RGBA", self.size)
        if layers is not None:
            layers = set(layers)
            if missing := layers - {row["name"] for row in self.plan["layers"]}:
                raise ValueError(f"Unknown layers {sorted(missing)}")
        for layer, cells in zip(self.plan["layers"], self.cells):
            if layers is not None and layer["name"] not in layers:
                continue
            art = layer["art"]
            u, v = self.drawings[art].pivot
            for x, y, i, j, k in cells:
                image.alpha_composite(self.pages[art][k], (x - u, y - v))
        return image

    def write(self, folder, *, godot=True, columns=None):
        """Write standalone PNG atlases and a native editable TileMapLayer per layer."""
        with publish(folder) as out:
            atlas = {}
            for n, (name, doc) in enumerate(self.drawings.items()):
                cols, rows = _grid(doc, columns)
                w, h = doc.size
                sheet = Image.new("RGBA", (w * cols, h * rows))
                for i, tile in enumerate(self.pages[name]):
                    sheet.paste(tile, ((i % cols) * w, (i // cols) * h))
                filename = f"tiles_{n}.png"
                sheet.save(out / filename)
                atlas[name] = dict(
                    source=n,
                    texture=filename,
                    columns=cols,
                    count=doc.count,
                    size=list(doc.size),
                    pivot=list(doc.pivot),
                    fingerprint=doc.fingerprint(),
                )
            self.paint().save(out / "preview.png")
            write_json(out / "map.json", dict(schema=1, **self.plan, atlas=atlas), expected=None)
            if godot:
                (out / "tiles.tres").write_text(self._tiles(atlas), encoding="utf-8")
                (out / "map.tscn").write_text(self._scene(atlas), encoding="utf-8")
        return {
            "size": list(self.size),
            "layers": len(self.cells),
            "cells": sum(map(len, self.cells)),
            "tiles": sum(p["count"] for p in atlas.values()),
        }

    def _tiles(self, atlas):
        files, subs, sources = [], [], []
        for sheet in atlas.values():
            i = sheet["source"]
            name = sheet["texture"]
            w, h = sheet["size"]
            ox, oy = sheet["pivot"]
            ox -= w // 2
            oy -= h // 2
            cols = sheet["columns"]
            files.append(f'[ext_resource type="Texture2D" path="{name}" id="page{i}"]')
            subs.extend(
                [
                    f'[sub_resource type="TileSetAtlasSource" id="Atlas_{i}"]',
                    f'texture = ExtResource("page{i}")',
                    f"texture_region_size = Vector2i({w}, {h})",
                ]
            )
            for k in range(sheet["count"]):
                cell = f"{k % cols}:{k // cols}/0"
                subs.append(f"{cell} = 0")
                if ox or oy:
                    subs.append(f"{cell}/texture_origin = Vector2i({ox}, {oy})")
            subs.append("")
            sources.append(f'sources/{i} = SubResource("Atlas_{i}")')
        w, h = self.grid.pitch
        layout = ["tile_shape = 1", "tile_layout = 5"] if self.grid.grid == "diamond" else []
        return "\n".join(
            [
                f'[gd_resource type="TileSet" load_steps={2 * len(atlas) + 1} format=3]',
                "",
                *files,
                "",
                *subs,
                "[resource]",
                *layout,
                f"tile_size = Vector2i({w}, {h})",
                *sources,
                "",
            ]
        )

    def _scene(self, atlas):
        lines = [
            "[gd_scene load_steps=2 format=3]",
            "",
            '[ext_resource type="TileSet" path="tiles.tres" id="tiles"]',
            "",
            '[node name="Terrain" type="Node2D"]',
            "texture_filter = 1",
            "",
        ]
        w, h = self.grid.pitch
        ox, oy = self.grid.origin
        for layer, cells in zip(self.plan["layers"], self.cells):
            sheet = atlas[layer["art"]]
            cols = sheet["columns"]
            # Format tag followed by x, y, source, atlas x, atlas y and alternative.
            data = bytearray(b"\0\0")
            for x, y, i, j, k in cells:
                data.extend(struct.pack("<hhHHHH", i, j, sheet["source"], k % cols, k // cols, 0))
            px = ox + layer["offset"][0] - w // 2
            py = oy + layer["offset"][1] - h // 2
            lines.extend(
                [
                    f'[node name="{layer["name"]}" type="TileMapLayer" parent="."]',
                    f"position = Vector2({px}, {py})",
                    "y_sort_enabled = true",
                    'tile_set = ExtResource("tiles")',
                    f"tile_map_data = PackedByteArray({', '.join(map(str, data))})",
                    "",
                ]
            )
        return "\n".join(lines)
