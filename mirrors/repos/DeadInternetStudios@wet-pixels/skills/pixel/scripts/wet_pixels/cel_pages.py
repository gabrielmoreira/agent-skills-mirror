"""Address consecutive drawing exposures as native-size, editable PNG pages."""

from __future__ import annotations

from dataclasses import dataclass

from PIL import Image

from .brush import integer


def _ceil(n, divisor):
    return (n + divisor - 1) // divisor


@dataclass(frozen=True)
class Pages:
    width: int
    height: int
    count: int
    columns: int
    rows: int

    def __post_init__(self):
        integer(self.width, 1, 8192, label="cel width")
        integer(self.height, 1, 8192, label="cel height")
        integer(self.count, 1, 4096, label="cel count")
        integer(self.columns, 1, max(1, 2048 // self.width), label="page columns")
        integer(self.rows, 1, max(1, 2048 // self.height), label="page rows")

    @classmethod
    def layout(cls, size, count, grid):
        w, h = size
        if grid is True:
            # Fit a pleasant working rectangle for a short clip. On a
            # long clip use all the rows before opening another page.
            x, y = max(1, 2048 // w), max(1, 2048 // h)
            n = min(count, x * y)

            def cost(u):
                v = _ceil(n, u)
                # Penalize empty slots as well as very thin sheets.
                return (u * w + v * h + abs(u * w - 1.42 * v * h) * 0.34) * (1.0 + (u * v - n) / n)

            columns = min(range(_ceil(n, y), min(x, n) + 1), key=cost)
            return cls(w, h, count, columns, _ceil(n, columns))
        if not isinstance(grid, (list, tuple)) or len(grid) != 2:
            raise ValueError("Choose a column and row count for each sheet")
        return cls(w, h, count, *grid)

    @classmethod
    def read(cls, info):
        size = info.get("size")
        grid = info.get("grid")
        frames = info.get("frames")
        if (
            not isinstance(size, list)
            or len(size) != 2
            or not isinstance(grid, list)
            or not isinstance(frames, list)
        ):
            raise ValueError("Missing or invalid drawing sheet grid")
        return cls.layout(size, len(frames), grid)

    def verify_slots(self, slots):
        if not isinstance(slots, list) or len(slots) != self.count:
            raise ValueError("Wrong length for sheet cel indices")
        if any(type(slot) is not int or slot != i for i, slot in enumerate(slots)):
            raise ValueError("Sheet cels must appear in order without references")

    @property
    def stride(self):
        return self.columns * self.rows

    def pages(self):
        return range(_ceil(self.count, self.stride))

    def name(self, index):
        integer(index, 0, len(self.pages()) - 1, label="page")
        return f"sheet-{index:04d}.png"

    def address(self, slot):
        """Return the editable filename and the upper left of this pose."""
        integer(slot, 0, self.count - 1, label="sheet cel")
        page, local = divmod(slot, self.stride)
        row, col = divmod(local, self.columns)
        return self.name(page), col * self.width, row * self.height

    def sheet(self, page):
        start = page * self.stride
        slots = range(start, min(self.count, start + self.stride))
        w = self.width * min(len(slots), self.columns)
        h = self.height * _ceil(len(slots), self.columns)
        return slots, (w, h)

    def save(self, directory, images):
        for page in self.pages():
            slots, size = self.sheet(page)
            src = Image.new("RGBA", size)
            for slot in slots:
                _, x, y = self.address(slot)
                src.paste(images[slot], (x, y))
            src.save(directory / self.name(page), compress_level=4)

    def load(self, directory, read_png):
        for page in self.pages():
            slots, size = self.sheet(page)
            src = read_png(directory / self.name(page), size)
            for slot in slots:
                _, x, y = self.address(slot)
                yield src.crop((x, y, x + self.width, y + self.height))
            # A stray stroke on an unused cell would otherwise silently
            # vanish when the layer is split back into individual poses.
            right = x + self.width
            if right < src.width and src.getchannel("A").crop((right, y, src.width, src.height)).getbbox():
                raise ValueError(f"Paint outside the final sheet cel in {self.name(page)}")
