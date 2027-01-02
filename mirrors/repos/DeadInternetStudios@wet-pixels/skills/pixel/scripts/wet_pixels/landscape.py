"""Paired colour and relief atlases for large integer-grid landscapes.

Rectangles use paint pixels throughout, including pivots outside a cropped
cel. Every frame keeps the same registration after packing. NumPy is only
needed to derive relief maps.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import IntEnum

from PIL import Image

from .brush import integer, point
from .drawing import Drawing
from .folio import FolioWriter


class Medium(IntEnum):
    WOOD = 1
    FOLIAGE = 2
    GRASS = 3
    BLOOM = 4
    FIGURE = 5
    PLASTER = 6
    STONE = 7
    FLOAT = 8
    ROOF = 9
    METAL = 10
    FLAME = 11
    GLASS = 12
    VAPOUR = 13
    INSIDE = 14
    DISTANT = 15


def relief(
    paint: Image.Image, foot: int, medium: Medium = Medium.WOOD, override: Image.Image | None = None
) -> Image.Image:
    """R height above ground, G two four-bit slope components, B class and response.

    An L override holds material codes 1..15. Zero keeps the default. For
    glass and flames response encodes luminous intensity, otherwise it is
    exposure to settling snow. Unpainted pixels stay fully transparent.
    """
    import numpy as np

    medium = Medium(medium)
    if paint.mode != "RGBA":
        raise ValueError("Relief requires RGBA paint")
    w, h = paint.size
    integer(foot)
    ink = np.asarray(paint)
    a = ink[:, :, 3]
    f = ink.astype(np.float32)
    y = f[:, :, 0] * 0.28 + f[:, :, 1] * 0.6 + f[:, :, 2] * 0.12
    visible = a > 128
    p = np.pad((y * 0.46 + 85) * visible, 2)
    dx = p[2:-2, 1:-3] - p[2:-2, 3:-1]
    dy = p[1:-3, 2:-2] - p[3:-1, 2:-2]
    dx += 0.3 * (p[2:-2, :-4] - p[2:-2, 4:])
    dy += 0.3 * (p[:-4, 2:-2] - p[4:, 2:-2])
    gx, gy = (np.clip(8 + np.rint(c * 0.055), 1, 15).astype(np.uint8) for c in (dx, dy))
    mat = np.full((h, w), medium, dtype=np.uint8)
    if override is not None:
        if override.size != paint.size or override.mode != "L" or override.getextrema()[1] > 15:
            raise ValueError("Expected a matching L override with material codes from 0 to 15")
        ids = np.asarray(override)
        mat[ids > 0] = ids[ids > 0]
    alt = np.clip(foot - np.arange(h), 0, 255)
    exposed = np.pad(visible, ((5, 0), (0, 0)))
    catch = (~exposed[4:-1]) * 8 + (~exposed[2:-3]) * 4 + (~exposed[:-5]) * 3
    lifted = np.clip(np.rint(y * 0.067 - 2 - dy * 0.04), 0, 15)
    leaves = (mat == Medium.FOLIAGE) | (mat == Medium.GRASS)
    catch = np.where(leaves | (mat == Medium.ROOF), np.maximum(catch, lifted), catch)
    emission = (mat == Medium.GLASS) | (mat == Medium.FLAME)
    response = np.where(emission, np.clip(np.rint(y * 0.078), 1, 15), catch).astype(np.uint8)
    out = np.empty_like(ink)
    out[:, :, 0] = alt[:, None]
    out[:, :, 1] = gx * 16 + gy
    out[:, :, 2] = mat * 16 + response
    out[:, :, 3] = a
    out[a == 0] = 0
    return Image.fromarray(out)


@dataclass
class _Cel:
    image: Image.Image
    data: Image.Image
    pivot: tuple[int, int]
    hold: int
    address: Image.Image | None = None


class Landscape:
    """Compile registered drawings and plates to a Wet Pixels folio.

    Add each unique pose once. Instance data belongs to the caller's layout.
    Each atlas page pair contains colour and material pixels at identical
    coordinates. No pixels are sampled across frames during compilation.
    """

    def __init__(self, *, page_size: int = 2048):
        self.page_size = integer(page_size, 16, 4096, label="page size")
        self.clips: dict[str, list[_Cel]] = {}
        self.plates: dict[str, Image.Image] = {}
        self._pigments = None
        self._keyed: list[str] = []

    def add(
        self,
        key: str,
        art: Drawing | Image.Image | list[Image.Image],
        *,
        pivot=None,
        holds=None,
        medium: Medium = Medium.WOOD,
        override: Image.Image | list[Image.Image] | None = None,
        enamel: Image.Image | list[Image.Image] | None = None,
        plaster: Image.Image | list[Image.Image] | None = None,
    ) -> None:
        if not isinstance(key, str) or not key or key in self.clips:
            raise ValueError("Expected a unique nonempty clip name")
        if isinstance(art, Drawing):
            if pivot is None:
                pivot = art.pivot
            if holds is None:
                holds = [e.ms for e in art.frames]
            images = [art.flatten(i) for i in range(art.count)]
        else:
            images = [art] if isinstance(art, Image.Image) else list(art)
        if not images or not all(
            isinstance(im, Image.Image) and im.size == images[0].size for im in images
        ):
            raise ValueError("Provide at least one frame on a common canvas")
        n = len(images)
        if holds is None:
            holds = [100] * n
        elif type(holds) is int:
            holds = [holds] * n
        masks = override if isinstance(override, list) else [override] * n
        glazes = enamel if isinstance(enamel, list) else [enamel] * n
        guides = plaster if isinstance(plaster, list) else [plaster] * n
        if n != len(holds) or n != len(masks) or n != len(glazes) or n != len(guides):
            raise ValueError("Match masks and holds to frame count")
        w, h = images[0].size
        x, y = point((w // 2, h) if pivot is None else pivot)
        saved = []
        for im, ms, mask, film, guide in zip(images, holds, masks, glazes, guides):
            ms = integer(ms, 1, 600000, label="hold")
            image = im.convert("RGBA")
            box = image.getchannel("A").getbbox() or (0, 0, 1, 1)
            part = image.crop(box)
            if max(part.size) > self.page_size - 2:
                raise ValueError(f"{key} does not fit on the atlas")
            pt = x - box[0], y - box[1]
            if mask is not None and mask.size != image.size:
                raise ValueError(f"{key} needs a matching material override")
            data = relief(part, pt[1], medium, mask.crop(box) if mask is not None else None)
            if guide is not None:
                from .plaster import press

                if not isinstance(guide, Image.Image) or guide.size != image.size:
                    raise ValueError(f"{key} needs a matching plaster guide")
                data = press(data, guide.crop(box))
            if film is not None:
                from .enamel import imprint

                if not isinstance(film, Image.Image) or film.size != image.size:
                    raise ValueError(f"{key} needs a matching enamel layer")
                data = imprint(data, film.crop(box))
            saved.append(_Cel(part, data, pt, ms))
        self.clips[key] = saved

    def add_toned(
        self,
        key: str,
        pigments,
        marks,
        *,
        pivot=None,
        holds=None,
        medium: Medium = Medium.WOOD,
        override=None,
        enamel=None,
        plaster=None,
    ) -> None:
        """Register a light-keyed clip alongside painted RGB clips on a relief stage.

        Keep a daylight proof for offline composition. In the runtime atlas, use
        that rectangle for pigment addresses and keep its paired relief unchanged.
        This lets both kinds of sprites receive the same occlusion and reflections.
        """
        from .pigment import Pigments

        if not isinstance(pigments, Pigments):
            raise ValueError("A toned pose needs a pigment table")
        if self._pigments is not None and self._pigments is not pigments:
            raise ValueError("Use a single pigment table per relief stage")
        if "varnish" in self.plates:
            raise ValueError("Plate name varnish is reserved for the pigment table")
        images = [marks] if isinstance(marks, Image.Image) else list(marks)
        proofs = [pigments.decode(im, 2) for im in images]
        self.add(
            key,
            proofs,
            pivot=pivot,
            holds=holds,
            medium=medium,
            override=override,
            enamel=enamel,
            plaster=plaster,
        )
        for im, cel in zip(images, self.clips[key]):
            box = im.getchannel("A").getbbox() or (0, 0, 1, 1)
            cel.address = im.crop(box)
        self._pigments = pigments
        self._keyed.append(key)

    def add_indexed(self, key: str, pigments, marks, *, pivots, holds) -> None:
        """Register indexed poses, keeping a visible proof opposite each index map.

        Each source can have its own canvas and off-page pivot. Leave indices in
        straight, unblended RGBA right through packing, including partial edges.
        """
        from .pigment import Pigments

        if not isinstance(pigments, Pigments):
            raise ValueError("An indexed pose needs a pigment table")
        if not isinstance(key, str) or not key or key in self.clips:
            raise ValueError("Expected a unique nonempty clip name")
        frames = list(marks)
        if not frames or len(pivots) != len(frames) or len(holds) != len(frames):
            raise ValueError("Match each index frame to one pivot and one hold")
        result = []
        for image, pivot, ms in zip(frames, pivots, holds):
            if image.mode != "RGBA":
                raise ValueError("Index frames need straight RGBA")
            x, y = point(pivot)
            ms = integer(ms, 1, 600000, label="hold")
            box = image.getchannel("A").getbbox() or (0, 0, 1, 1)
            part = image.crop(box)
            if max(part.size) > self.page_size - 2:
                raise ValueError(f"{key} does not fit on the atlas")
            pt = x - box[0], y - box[1]
            result.append(_Cel(pigments.decode(part), part, pt, ms))
        self.clips[key] = result

    def add_plate(self, key: str, image: Image.Image) -> None:
        if key == "varnish" and self._pigments is not None:
            raise ValueError("Plate name varnish is reserved for the pigment table")
        if not isinstance(key, str) or not key or key in self.plates:
            raise ValueError("Expected a unique nonempty plate name")
        if image.mode not in ("RGBA", "RGB", "L"):
            raise ValueError("Expected a colour or grayscale plate")
        self.plates[key] = image.copy()

    def write(self, path, layout: dict) -> None:
        """Save the complete bank to a new path, with scene data in the index."""
        if not self.clips or not isinstance(layout, dict):
            raise ValueError("Provide clips and layout data")
        s = self.page_size
        index = {name: [None] * len(cels) for name, cels in self.clips.items()}
        source = [(name, i, cel) for name, cels in self.clips.items() for i, cel in enumerate(cels)]
        source.sort(key=lambda t: (-t[2].image.height, -t[2].image.width))
        with FolioWriter(path) as bank:
            page = 0
            x = y = bottom = 0
            paint = Image.new("RGBA", (s, s))
            maps = Image.new("RGBA", (s, s))

            def submit():
                area = (0, 0, s, bottom)
                bank.add(f"paint/{page}", paint.crop(area), {})
                bank.add(f"map/{page}", maps.crop(area), {})

            for name, i, cel in source:
                w, h = cel.image.size
                if x + w + 2 > s:
                    x = 0
                    y = bottom
                if y + h + 2 > s:
                    submit()
                    paint = Image.new("RGBA", (s, s))
                    maps = Image.new("RGBA", (s, s))
                    page += 1
                    x = y = bottom = 0
                paint.paste(cel.address if cel.address is not None else cel.image, (x + 1, y + 1))
                maps.paste(cel.data, (x + 1, y + 1))
                index[name][i] = [page, x + 1, y + 1, w, h, *cel.pivot, cel.hold]
                x += w + 2
                bottom = max(bottom, y + h + 2)
            submit()
            for k, im in self.plates.items():
                bank.add("plate/" + k, im, {})
            meta = {"version": 1, "clips": index, "scene": layout}
            if self._pigments is not None:
                bank.add("plate/varnish", self._pigments.texture(), {})
                meta["toned"] = self._keyed
            bank.add("layout", Image.new("RGBA", (1, 1)), meta)
