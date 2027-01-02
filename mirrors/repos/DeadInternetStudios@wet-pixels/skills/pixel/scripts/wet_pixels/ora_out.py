"""Write editable, single-cel OpenRaster documents."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZipInfo

from PIL import Image

from .drawing import Drawing
from .files import require_new


def _write_png(archive: ZipFile, member: str, image: Image.Image) -> None:
    with archive.open(ZipInfo(member), "w") as stream:
        image.save(stream, format="PNG", icc_profile=None)


def write_ora(drawing: Drawing, path: str | Path, *, frame: int = 0) -> None:
    """Export one cel's full-canvas layers to a fresh .ora file."""
    frame = drawing.index(frame)
    drawing.validate()
    path = Path(path)
    if path.suffix.lower() != ".ora":
        raise ValueError("Choose an .ora output file")
    path = require_new(path)

    merged = drawing.flatten(frame)
    document = ET.Element("image", version="0.0.3", w=str(drawing.width), h=str(drawing.height))
    stack = ET.SubElement(document, "stack")
    sources = []
    for position, layer in enumerate(reversed(drawing.layers)):
        source = f"data/layer{position:03d}.png"
        ET.SubElement(
            stack,
            "layer",
            name=layer.name,
            src=source,
            x="0",
            y="0",
            opacity="1.0",
            visibility="visible" if layer.role == "paint" else "hidden",
            **{"composite-op": "svg:src-over"},
        )
        sources.append((source, layer.images[frame]))

    with TemporaryDirectory(prefix=".wet-pixels-", dir=path.parent) as work:
        staged = Path(work) / "drawing.ora"
        with ZipFile(staged, "w") as archive:
            archive.writestr(ZipInfo("mimetype"), b"image/openraster")
            archive.writestr(
                ZipInfo("stack.xml"), ET.tostring(document, encoding="UTF-8", xml_declaration=True)
            )
            for source, image in sources:
                _write_png(archive, source, image)
            _write_png(archive, "mergedimage.png", merged)
            merged.thumbnail((256, 256), Image.Resampling.NEAREST)
            _write_png(archive, "Thumbnails/thumbnail.png", merged)

        if os.name == "nt":
            staged.rename(path)
        else:
            path.hardlink_to(staged)
