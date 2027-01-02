"""Where is there actual paint for the whole gesture?

Work in canvas coordinates, or register each cel to a socket. This complements
a landmark plot. A marked shoe can stay planted even when its pixels don't.
"""

from array import array

from PIL import Image, ImageChops

from .brush import integer, rgba
from .drawing import PIXEL_BUDGET
from .retouch import difference
from .review import window


def _runs(strip, start):
    """Inclusive runs, in the coordinates of the caller's crop."""
    runs = []
    left = None
    for i, pixel in enumerate(strip):
        if pixel and left is None:
            left = i
        elif not pixel and left is not None:
            runs.append([left + start, i - 1 + start])
            left = None
    if left is not None:
        runs.append([left + start, len(strip) - 1 + start])
    return runs


def exposure(doc, *, frames=None, pin=None, region=None, threshold=1, row=None, column=None, scale=1):
    """Return a duration-weighted image and an exact paint coverage report.

    Threshold applies to flattened alpha. Time determines the blue intensity.
    Orange marks uninterrupted coverage with changing paint, cream marks
    unchanged paint. A scanline is evaluated before scaling.
    """
    integer(scale, 1, 32, label="scale")
    integer(threshold, 1, 255, label="alpha threshold")
    picks = list(range(doc.count)) if frames is None else [doc.index(i) for i in frames]
    if not picks or len(picks) != len(set(picks)):
        raise ValueError("Select one or more distinct cels")
    origin = (0, 0) if pin is None else (-(doc.width // 2), -(doc.height // 2))
    x, y, w, h = region if region is not None else (*origin, *doc.size)
    integer(x)
    integer(y)
    integer(w, 1)
    integer(h, 1)
    if w * h * len(picks) > PIXEL_BUDGET or w * h * scale**2 > 16_000_000 or max(w, h) * scale > 60000:
        raise ValueError("Use a smaller crop or reduce the scale for this exposure")
    if row is not None and column is not None:
        raise ValueError("Choose one row or column to inspect")
    axis, offset, box = None, 0, None
    if row is not None:
        j = integer(row, y, y + h - 1, label="row") - y
        axis, offset, box = "row", x, (0, j, w, j + 1)
    if column is not None:
        i = integer(column, x, x + w - 1, label="column") - x
        axis, offset, box = "column", y, (i, 0, i + 1, h)

    def intervals(mask):
        return _runs(mask.crop(box).tobytes(), offset)

    # The longest valid timeline is 4,096 × 600,000 ms. Keep integer
    # comparisons exact even when a single millisecond breaks contact.
    counts = array("I", [0]) * (w * h)
    changed = Image.new("L", (w, h))
    first = None
    total = 0
    scan = []
    lut = [0] * threshold + [255] * (256 - threshold)
    for i in picks:
        im = window(doc, i, (x, y, w, h), pin)
        if first is None:
            first = im
        else:
            changed = ImageChops.lighter(changed, difference(first, im))
        above = im.getchannel("A").point(lut)
        ms = doc.frames[i].ms
        if box:
            scan.append({"frame": i, "ms": ms, "runs": intervals(above)})
        total += ms
        for j, active in enumerate(above.tobytes()):
            if active:
                counts[j] += ms

    indices = bytearray(w * h)
    for j, (count, edited) in enumerate(zip(counts, changed.tobytes())):
        if count == total:
            indices[j] = 254 if edited else 255
        elif count:
            indices[j] = 1 + count * 253 // total
    chart = Image.frombytes("P", (w, h), bytes(indices))
    stats = chart.histogram()
    report = {
        "clip": doc.clip,
        "cels": len(picks),
        "ms": total,
        "region": [x, y, w, h],
        "pin": pin,
        "threshold": threshold,
        "ever": w * h - stats[0],
        "always": stats[254] + stats[255],
        "identical": stats[255],
    }
    if box:
        continuous = chart.point([0] * 254 + [255, 255])
        report["scan"] = {
            axis: row if axis == "row" else column,
            "always": intervals(continuous),
            "frames": scan,
        }

    palette = list(rgba("#111523")[:3])
    for i in range(253):
        palette.extend((40 + 58 * i // 252, 67 + 154 * i // 252, 114 + 132 * i // 252))
    palette.extend(rgba("#ff854b")[:3])
    palette.extend(rgba("#fff1bc")[:3])
    chart.putpalette(palette)
    if scale > 1:
        chart = chart.resize((w * scale, h * scale), Image.Resampling.NEAREST)
    return chart.convert("RGB"), report
