"""Lift a colour or lighting pass into a separate normal Aseprite layer."""

import numpy as np
from PIL import Image


def _rgb(picture):
    if not isinstance(picture, Image.Image) or picture.mode not in ("RGB", "RGBA"):
        raise ValueError("An RGB or RGBA painting is required")
    if picture.mode == "RGBA" and picture.getchannel("A").getextrema() != (255, 255):
        raise ValueError("Use an opaque ground")
    if picture.mode == "RGB" and "transparency" in picture.info:
        return _rgb(picture.convert("RGBA"))
    return np.asarray(picture, dtype=np.int32)[:, :, :3]


def lift(before: Image.Image, after: Image.Image) -> Image.Image:
    """Find the most transparent overlay that reproduces an opaque painting.

    Uses 8-bit source-over arithmetic. Place the result directly over before
    with normal blending at full opacity. Both source paintings must use the
    same colour space. The glaze is fitted to this particular ground.
    """
    ground, result = _rgb(before), _rgb(after)
    if ground.shape != result.shape:
        raise ValueError("Both paintings need the same extent")
    delta = result - ground
    # To move one channel by d, the extremal paint (0 or 255) must move it
    # by at least d - 127/255. The most demanding channel sets coverage.
    span = np.maximum(1, np.where(delta > 0, 255 - ground, ground))
    move = 255 * np.abs(delta)
    needed = (move - 127 + span - 1) // span
    alpha = np.maximum(0, needed.max(axis=2, keepdims=True))
    # At any such coverage consecutive 8-bit paints differ by at most
    # one displayed level. Nearest paint therefore reaches the target.
    distance = (move + alpha // 2) // np.maximum(1, alpha)
    rgb = np.clip(ground + np.sign(delta) * distance, 0, 255)
    pixels = np.concatenate((np.where(alpha, rgb, 0), alpha), axis=2)
    return Image.fromarray(pixels.astype(np.uint8))
