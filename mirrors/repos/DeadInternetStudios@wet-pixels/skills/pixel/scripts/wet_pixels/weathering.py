"""Paint a weather response into the control channel of an indexed Wet Pixels cel.

The upper nibble names one of the drawing's sixteen materials. The lower nibble
is the amount that can collect at this point. It is stable in the coordinates
of the cel, so snow sticks to a roof and to each pose of a moving leaf.
"""

from __future__ import annotations

from PIL import Image

from .brush import integer


def shelter(coverage: Image.Image, *, thickness=4, height=26, rake=0.25):
    """Estimate the exposed lip and the shelter of an overhang from coverage.

    Probe vertically and to either side. An open sky above the image is assumed.
    Returns a single channel mask, white where most exposed. An illustrator can
    paint over this mask or replace it entirely, for example on a tiled roof.
    """
    import numpy as np

    if coverage.mode != "L":
        raise ValueError("Provide the coverage as a single channel")
    thickness = integer(thickness, 1, 128, label="thickness")
    height = integer(height, 1, 4096, label="height")
    if not 0 <= rake <= 4:
        raise ValueError("Rake is horizontal reach per pixel of fall, from 0 to 4")
    mask = np.asarray(coverage)
    h, w = mask.shape
    inside = mask > 32
    # Distance travelled within this run. Empty rows break the run.
    y = np.arange(1, h + 1, dtype=np.int32)[:, None]
    run = y - np.maximum.accumulate(np.where(inside, 0, y), axis=0)
    coat = np.clip(1.0 - (run.astype(np.float32) - 1) / thickness, 0.0, 1.0)
    coat[~inside] = 0
    alpha = mask.astype(np.float32) / 255.0
    # Probe just the exposed bands. Sample more densely at the lip, then step
    # geometrically towards the canopy. Rays start at the top of the opaque run.
    yy, xx = np.nonzero(coat)
    origin = yy + 1 - run[yy, xx]
    weight = np.ones_like(origin, dtype=np.float32)
    rays = ((-rake, 0.25), (0.0, 0.5), (rake, 0.25)) if rake else ((0.0, 1.0),)
    for slope, share in rays:
        hidden = np.zeros_like(weight)
        distance = 1
        limit = min(height, h)
        while True:
            u = xx + round(slope * distance)
            v = origin - distance
            hit = (v >= 0) & (u >= 0) & (u < w)
            probe = alpha[np.maximum(v, 0), u.clip(0, w - 1)]
            np.maximum(hidden, probe * hit, out=hidden)
            if distance == limit:
                break
            distance = min(limit, round(distance * 1.62))
        weight -= hidden * share
    coat[yy, xx] *= np.clip(weight, 0, 1)
    return Image.fromarray(np.rint(coat * 255).astype(np.uint8))


def dress(page: Image.Image, medium, catch=0, *, preserve=True):
    """Encode an L material mask (0..15) and L exposure (0..255) into a copy.

    Both arguments also accept integer constants. Original colour addresses and
    opacity always survive. By default an existing nonzero control is retained.
    """
    import numpy as np

    if page.mode != "RGBA":
        raise ValueError("Expected a four-channel index image")

    def scalar_or_field(value, label, maximum):
        if isinstance(value, Image.Image):
            if value.mode != "L" or value.size != page.size:
                raise ValueError(f"{label} must be a registered L image")
            item = np.asarray(value)
            if np.any(item > maximum):
                raise ValueError(f"{label} must be in 0..{maximum}")
            return item.astype(np.uint16)
        return integer(value, 0, maximum, label=label)

    role = scalar_or_field(medium, "material", 15)
    shelf = scalar_or_field(catch, "exposure", 255)
    source = np.array(page)
    write = source[:, :, 3] != 0
    if preserve:
        write &= source[:, :, 2] == 0
    value = role * 16 + (shelf + 8) // 17
    source[:, :, 2] = np.where(write, value, source[:, :, 2])
    return Image.fromarray(source)


def separate(page: Image.Image) -> tuple[Image.Image, Image.Image]:
    """Recover the registered material and exposure masks for retouching."""
    if page.mode != "RGBA":
        raise ValueError("Expected a four-channel index image")
    channel = page.getchannel("B")
    return channel.point([i // 16 for i in range(256)]), channel.point([17 * (i % 16) for i in range(256)])


def ledges(page: Image.Image, *, origin=(0, 0), spacing=6, minimum=8, seed=0, limit=1024):
    """Sample exposed points on a dressed cel and return registered coordinates.

    Distinct points are separated by at least spacing pixels in the horizontal
    or vertical direction. The third number is the local horizontal component
    of a normal pointing out of the paint. Useful for bouncing beads off lips.
    """
    import numpy as np

    if page.mode != "RGBA":
        raise ValueError("Expected a four-channel index image")
    spacing = integer(spacing, 1, 128, label="spacing")
    minimum = integer(minimum, 1, 15, label="exposure")
    limit = integer(limit, 1, 65535, label="limit")
    raster = np.asarray(page)
    alpha = raster[:, :, 3].astype(np.float32) / 255
    h, w = alpha.shape
    live = (raster[:, :, 2] % 16 >= minimum) & (alpha > 0.125)
    y, x = np.nonzero(live)
    rng = np.random.default_rng(seed)
    busy = np.zeros_like(live)
    points = []
    kernel = np.array([3, 2, 1], dtype=np.float32)
    padded = np.pad(alpha, 3)
    xs = np.asarray(origin)
    if xs.shape != (2,) or xs.dtype.kind not in "iu":
        raise ValueError("Expected an integer pair for the page origin")
    for i in rng.permutation(x.size):
        u, v = int(x[i]), int(y[i])
        if busy[v, u]:
            continue
        band = padded[v + 1 : v + 6, u : u + 7]
        across = float((band[:, :3].sum(axis=0)[::-1] - band[:, 4:].sum(axis=0)) @ kernel)
        points.append([u + int(origin[0]), v + int(origin[1]), round(across / 30, 2)])
        if len(points) == limit:
            break
        busy[
            max(0, v + 1 - spacing) : min(h, v + spacing), max(0, u + 1 - spacing) : min(w, u + spacing)
        ] = True
    return points
