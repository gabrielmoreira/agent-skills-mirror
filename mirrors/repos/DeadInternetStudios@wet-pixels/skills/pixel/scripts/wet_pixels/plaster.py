"""Edit the height and relief of an upright painting independently of its ink.

The red byte of the guide is height in projected pixels above the ground.
Green and blue are screen components of the normal, biased by 128 (positive
right and down). A pair of zeros retains the pen-derived slope. Alpha enables
the guide locally so a later extension can keep its own engraved relief.
"""

from __future__ import annotations

from PIL import Image


def guide(heights, normals=None, *, mask=None):
    """Make an editable RGBA guide. Validate just the enabled samples.

    Heights must fit in 0..255. Supply H x W x 2 or H x W x 3 normals;
    the two projected components are clamped independently to [-1, 1].
    """
    import numpy as np

    h = np.asarray(heights, dtype=float)
    if h.ndim != 2 or not h.size:
        raise ValueError("Expected a nonempty two-dimensional relief")
    active = np.ones(h.shape, bool) if mask is None else np.asarray(mask, dtype=bool)
    if active.shape != h.shape:
        raise ValueError("Mask must match the height field")
    z = h[active]
    if not (np.isfinite(z).all() and (z >= 0).all() and (z <= 255).all()):
        raise ValueError("Enabled heights must be in [0,255]")
    out = np.zeros(h.shape + (4,), np.uint8)
    out[active, 0] = np.rint(z).astype(np.uint8)
    out[active, 3] = 255
    if normals is not None:
        xy = np.asarray(normals, dtype=float)
        if xy.ndim != 3 or xy.shape[:2] != h.shape or xy.shape[2] not in (2, 3):
            raise ValueError("Normals must provide two or three components per pixel")
        here = xy[active, :2]
        if not np.isfinite(here).all():
            raise ValueError("Enabled slopes must be finite")
        out[active, 1:3] = np.rint(128 + 127 * np.clip(here, -1.0, 1.0)).astype(np.uint8)
    return Image.fromarray(out)


def press(data: Image.Image, plaster: Image.Image) -> Image.Image:
    """Apply one guide after base relief and before any surface enamel."""
    import numpy as np

    if not (
        isinstance(data, Image.Image)
        and isinstance(plaster, Image.Image)
        and data.mode == plaster.mode == "RGBA"
        and data.size == plaster.size
    ):
        raise ValueError("Match a relief to its RGBA guide")
    out = np.array(data)
    ink = np.asarray(plaster)
    enabled = (ink[:, :, 3] >= 128) & (out[:, :, 3] > 0)
    out[enabled, 0] = ink[enabled, 0]
    slope = enabled & np.any(ink[:, :, 1:3] != 0, axis=2)
    q = np.clip(8 + np.rint((ink[slope, 1:3].astype(float) - 128) * (7.0 / 127.0)), 1, 15).astype(np.uint8)
    out[slope, 1] = 16 * q[:, 0] + q[:, 1]
    return Image.fromarray(out)
