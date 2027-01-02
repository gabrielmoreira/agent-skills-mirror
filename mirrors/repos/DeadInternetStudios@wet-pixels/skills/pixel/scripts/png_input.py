"""Read PNG inputs without losing source pixel data or transparency metadata."""

from collections.abc import Iterable
from io import SEEK_CUR
from pathlib import Path
from struct import error as StructError

from PIL import Image


_IHDR_PREFIX = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR"
_IEND = b"\x00\x00\x00\x00IEND\xae\x42\x60\x82"


def read_static_png(path: str | Path, *, modes: Iterable[str] | None = None) -> Image.Image:
    """Return a decoded copy of an up-to-8-bit static PNG in its original mode."""
    accepted_modes = None if modes is None else tuple(modes)
    try:
        with Path(path).open("rb") as stream:
            header = stream.read(33)
            if len(header) != 33 or not header.startswith(_IHDR_PREFIX):
                raise ValueError("cannot identify image file as PNG (expected a PNG header with IHDR)")
            # Pillow reports 16-bit RGB and RGBA PNGs as ordinary 8-bit modes.
            bit_depth = header[24]
            if bit_depth > 8:
                raise ValueError(f"uses {bit_depth}-bit samples, expected at most 8 bits per channel")

            with Image.open(stream, formats=["PNG"]) as source:
                if source.is_animated or source.get_format_mimetype() == "image/apng":
                    raise ValueError("animated PNGs are unsupported")
                if accepted_modes is not None and source.mode not in accepted_modes:
                    raise ValueError(f"expected one of {accepted_modes}, found {source.mode}")
                source.verify()

            # Pillow's PNG verification stops after reading the IEND header.
            stream.seek(-8, SEEK_CUR)
            if stream.read(len(_IEND)) != _IEND:
                raise ValueError("invalid or truncated PNG end chunk")

            with Image.open(stream, formats=["PNG"]) as source:
                image = source.copy()
                if bit_depth in (2, 4) and image.mode == "L" and "transparency" in image.info:
                    # Pillow expands grayscale to 0..255 but leaves the transparency key in sample space.
                    sample = image.info["transparency"]
                    maximum = (1 << bit_depth) - 1
                    if type(sample) is not int or not 0 <= sample <= maximum:
                        raise ValueError("invalid grayscale transparency key")
                    image.info["transparency"] = sample * 255 // maximum
                return image
    except (
        OSError,
        ValueError,
        SyntaxError,
        IndexError,
        StructError,
        Image.DecompressionBombError,
    ) as error:
        raise ValueError(f"{path} must be a readable static PNG ({error})") from error
