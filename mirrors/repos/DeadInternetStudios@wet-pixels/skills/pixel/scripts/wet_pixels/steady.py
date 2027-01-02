"""Local paint regression. Subtract intended translation before comparing.

Compare each selected cel with the same model, even across a loop seam.
A named layer checks occluded paint too. Omit layers to check final pixels.
Use separate checks for different views or intended changes of pose.
"""

from __future__ import annotations

from PIL import Image, ImageChops

from .brush import integer
from .drawing import PIXEL_BUDGET
from .files import anchor
from .retouch import difference
from .review import window


def _measure(before, after):
    """Disjoint masks. Treat RGB hidden in fully clear pixels as absent."""
    occupied = [img.getchannel("A").point([0] + [255] * 255) for img in (before, after)]
    first, second = occupied
    lost = ImageChops.subtract(first, second)
    gained = ImageChops.subtract(second, first)
    common = ImageChops.darker(first, second)
    recolor = ImageChops.darker(common, difference(before, after))
    return common, lost, gained, recolor


def _count(mask):
    return mask.histogram()[255]


def _extent(mask, x, y):
    if bounds := mask.getbbox():
        a, b, c, d = bounds
        return [x + a, y + b, c - a, d - b]
    return None


def _proof(first, worst, shape):
    common, lost, gained, recolored = _measure(first, worst)
    w, h = first.size
    panel = Image.new("RGB", (w * 3 + 2, h), "#121624")
    panel.paste(first, (0, 0), first)
    panel.paste(worst, (w + 1, 0), worst)
    base = (2 * w + 2, 0, 3 * w + 2, h)
    for mask, color in [(common, "#4e5368"), (lost, "#ff627c"), (gained, "#66ead8")]:
        panel.paste(color, base, mask)
    if not shape:
        panel.paste("#ffb546", base, recolored)
    return panel


def steady(doc, *, region, pin=None, layers=None, frames=None, budget=0, shape=False, scale=1):
    """Return a three-panel proof and a machine-readable pass or failure.

    The first selected frame is the reference. Offsets and changed bounds
    are native, relative to the named peg. Budget applies to each comparison,
    never to the average. Select a nonempty piece of the model on frame one.
    """
    integer(budget, 0, PIXEL_BUDGET, label="pixel budget")
    integer(scale, 1, 32, label="scale")
    indices = list(range(doc.count)) if frames is None else [doc.index(i) for i in frames]
    if len(indices) < 2 or len(indices) != len(set(indices)):
        raise ValueError("Select a model and at least one other distinct cel")
    if not isinstance(region, (list, tuple)) or len(region) != 4:
        raise ValueError("Give the region as [x, y, width, height]")
    x, y, w, h = region
    integer(x)
    integer(y)
    integer(w, 1)
    integer(h, 1)
    if (
        w * h * len(indices) > PIXEL_BUDGET
        or (3 * w + 2) * h * scale**2 > 16_000_000
        or max(3 * w + 2, h) * scale > 60000
    ):
        raise ValueError("Reduce the crop, frames or proof scale")
    if budget > w * h:
        raise ValueError("Pixel budget exceeds the crop area")
    first = window(doc, indices[0], region, pin, layers=layers)
    visible = first.getchannel("A").point([0] + [255] * 255)
    if not visible.getbbox():
        raise ValueError("No reference paint in this crop. Check the layer, peg and offsets.")
    timeline = list(doc.timeline())
    details = []
    peak = -1
    for i in indices[1:]:
        after = window(doc, i, region, pin, layers=layers)
        _, lost, gained, recolored = _measure(first, after)
        ink = ImageChops.lighter(lost, gained)
        if not shape:
            ink = ImageChops.lighter(ink, recolored)
        delta = _count(ink)
        extent = _extent(ink, x, y)
        bounds = None
        if extent:
            a, b = anchor(doc, i, pin)
            bounds = [extent[0] + a, extent[1] + b, *extent[2:]]
        row = dict(
            frame=i,
            at_ms=timeline[i][0],
            changed=delta,
            lost=_count(lost),
            gained=_count(gained),
            recolored=_count(recolored),
            local_bounds=extent,
            canvas_bounds=bounds,
        )
        details.append(row)
        if delta > peak:
            worst, peak, index = after, delta, i
    result = dict(
        ok=peak <= budget,
        clip=doc.clip,
        model=indices[0],
        pin=pin,
        layers=layers,
        region=list(region),
        model_pixels=_count(visible),
        shape=shape,
        budget=budget,
        peak=peak,
        worst=index,
        failed=[v["frame"] for v in details if v["changed"] > budget],
        comparisons=details,
    )
    proof = _proof(first, worst, shape)
    if scale != 1:
        proof = proof.resize((proof.width * scale, proof.height * scale), Image.Resampling.NEAREST)
    return proof, result
