"""Connected regions of a static alpha mask."""

from __future__ import annotations

from collections import deque

from PIL import Image

from .brush import integer

_PAINTED = 1
_CLEAR = 2
_ADJACENT = ((-1, 0), (1, 0), (0, -1), (0, 1))
_DIAGONAL = _ADJACENT + ((-1, -1), (1, -1), (-1, 1), (1, 1))


def components(image: Image.Image, *, threshold: int = 1, largest: int = 4) -> dict:
    """Count 8-connected painted islands and enclosed 4-connected clear regions.

    Report groups of up to ``largest`` pixels in row-major order of their first
    occupied pixel. Pixels with alpha at or above ``threshold`` count as painted.
    """
    if image.mode != "RGBA":
        raise ValueError("Use an RGBA image to count components")
    integer(threshold, 1, 255, label="alpha threshold")
    if type(largest) is not int or largest < 0:
        raise ValueError("largest must be a nonnegative integer")

    width, height = image.size
    result = {"islands": 0, "holes": 0, "small": []}
    if not width or not height:
        return result

    alpha = image.getchannel("A")
    low, high = alpha.getextrema()
    if high < threshold:
        return result
    if low >= threshold:
        result["islands"] = 1
        size = width * height
        if size <= largest:
            result["small"].append(
                {"kind": "island", "at": [0, 0], "size": size, "bounds": [0, 0, width, height]}
            )
        return result

    # Each pixel occupies one byte in the mask. Traversed pixels are set to zero.
    values = [_CLEAR] * threshold + [_PAINTED] * (256 - threshold)
    mask = bytearray(alpha.point(values).tobytes())
    alpha.close()
    for start in range(len(mask)):
        value = mask[start]
        if not value:
            continue
        y, x = divmod(start, width)
        size, left, right, bottom = _visit(mask, start, width, height)
        if value == _PAINTED:
            kind = "island"
            result["islands"] += 1
        elif left == 0 or y == 0 or right == width - 1 or bottom == height - 1:
            continue
        else:
            kind = "hole"
            result["holes"] += 1
        if size <= largest:
            result["small"].append(
                {
                    "kind": kind,
                    "at": [x, y],
                    "size": size,
                    "bounds": [left, y, right - left + 1, bottom - y + 1],
                }
            )
    return result


def enclosed(image: Image.Image):
    """Yield the exact 4-connected transparent holes in reading order, excluding outside air."""
    width, height = image.size
    clear = bytearray(image.getchannel("A").point([_CLEAR] + [0] * 255).tobytes())
    for start in range(len(clear)):
        if not clear[start]:
            continue
        pixels = []
        _, left, right, bottom = _visit(clear, start, width, height, pixels)
        if left and start >= width and right < width - 1 and bottom < height - 1:
            yield [(p % width, p // width) for p in sorted(pixels)]


def _visit(mask, start, width, height, pixels=None):
    value = mask[start]
    steps = _DIAGONAL if value == _PAINTED else _ADJACENT
    bottom, left = divmod(start, width)
    right = left
    size = 0
    pending = deque([start])
    mask[start] = 0
    while pending:
        current = pending.popleft()
        if pixels is not None:
            pixels.append(current)
        y, x = divmod(current, width)
        size += 1
        left = min(left, x)
        right = max(right, x)
        bottom = max(bottom, y)
        for dx, dy in steps:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                neighbor = ny * width + nx
                if mask[neighbor] == value:
                    mask[neighbor] = 0
                    pending.append(neighbor)
    return size, left, right, bottom
