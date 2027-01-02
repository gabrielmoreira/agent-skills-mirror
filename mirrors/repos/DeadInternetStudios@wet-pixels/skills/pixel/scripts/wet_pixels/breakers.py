"""Compile incoming shallow-water fronts and an unassociated ink chart.

Travel time is in seconds, not frames. Source phases are boundary conditions
on an arbitrary grid. A second front can cross the first without a shared
period. Runtime pieces use absolute time so a seek needs no foam history.
"""

from __future__ import annotations

from math import hypot, isfinite


def arrival(speed, starts, *, pitch=(1.0, 1.0), sweeps=12, tolerance=1.0e-7):
    """First arrivals for isotropic positive wave speeds on a rectangular grid.

    Rows are y and columns are x. The pitch pair is (dx,dy). Sources have
    finite nonnegative release times, all other start times are +infinity.
    A later source can be overtaken by an earlier release. Four diagonal
    orderings solve the upwind eikonal equation, including the one-axis
    limit when the front is parallel to an axis. Inputs are never mutated.
    """
    import numpy as np

    velocity = np.asarray(speed, dtype=np.float64)
    boundary = np.asarray(starts, dtype=np.float64)
    if velocity.ndim != 2 or 0 in velocity.shape or velocity.shape != boundary.shape:
        raise ValueError("Supply equal, nonempty grids of speeds and sources")
    if not np.all(np.isfinite(velocity)) or np.any(velocity <= 0):
        raise ValueError("Water speeds must be positive and finite")
    seeds = np.isfinite(boundary)
    if not seeds.any() or np.any(boundary < 0) or np.any(np.isnan(boundary)):
        raise ValueError("Set release times or +infinity, with at least one source")
    dx, dy = pitch
    if not all(isfinite(a) and a > 0 for a in (dx, dy)) or not isfinite(tolerance) or tolerance < 0:
        raise ValueError("Check spatial pitch and time tolerance")
    if type(sweeps) is not int or sweeps < 1:
        raise ValueError("Choose a positive integer sweep count")
    rows, cols = velocity.shape
    slowness = 1.0 / velocity
    far = boundary[seeds].max() + 2.0 * slowness.max() * (rows * dy + cols * dx) + 1.0
    if not isfinite(far):
        raise ValueError("Travel interval must fit in a float")
    time = np.full((rows + 2, cols + 2), far)
    field = time[1:-1, 1:-1]
    field[seeds] = boundary[seeds]
    # The unknowns on each anti-diagonal have no common axial edge.
    runs = []
    for k in range(rows + cols - 1):
        x = np.arange(max(0, k + 1 - rows), min(cols, k + 1))
        y = k - x
        runs.append((y + 1, x + 1))
    # Normalize before squaring to avoid overflow in strongly anisotropic grids.
    diag = hypot(dx, dy)
    fx, fy = dx / diag, dy / diag
    if not isfinite(diag) or slowness.min() * diag == 0.0:
        raise ValueError("Pitch outside the representable range")
    for _ in range(sweeps):
        old = field.copy()
        for flip_y, flip_x in ((True, False), (False, True), (True, True), (False, False)):
            yy = -1 if flip_y else 1
            xx = -1 if flip_x else 1
            t = time[::yy, ::xx]
            cost = slowness[::yy, ::xx]
            for y, x in runs:
                a = np.minimum(t[y, x - 1], t[y, x + 1])
                b = np.minimum(t[y - 1, x], t[y + 1, x])
                s = cost[y - 1, x - 1]
                ax = a + dx * s
                by = b + dy * s
                limit = s * diag
                tilt = np.minimum(np.abs(a - b), limit) / limit
                both = a * fy * fy + b * fx * fx + limit * fx * fy * np.sqrt((1.0 - tilt) * (1.0 + tilt))
                value = np.where(ax <= b, ax, np.where(by <= a, by, both))
                t[y, x] = np.minimum(t[y, x], value)
        if np.max(old - field) <= tolerance:
            return field.copy()
    raise RuntimeError("Front still changing. Increase the sweep limit.")


def chart(primary, secondary, level, energy, mask, bed, grain):
    """Pack a 2 by 2 sheet for the landscape shader, raw RGBA bytes.

    Top left is two 16-bit clocks at 1/512 second per step. Top right
    stores signed reach in sixteenths of a pixel with bias 512, then
    focusing and ink coverage in [0,1]. Bottom tiles are the artist's
    submerged bed and a four-channel turbulence field.
    """
    import numpy as np
    from PIL import Image

    a, b, d, f, m = (np.asarray(g, dtype=np.float64) for g in (primary, secondary, level, energy, mask))
    if (
        a.ndim != 2
        or 0 in a.shape
        or not all(g.shape == a.shape and np.isfinite(g).all() for g in (a, b, d, f, m))
    ):
        raise ValueError("All five finite, nonempty fields need one common grid")
    if any((g.min() < 0 or g.max() > 1) for g in (f, m)):
        raise ValueError("Use unit coverage and focusing")
    h, w = a.shape
    if any(t.size != (w, h) or t.mode != "RGBA" for t in (bed, grain)):
        raise ValueError("Use two RGBA plates at grid resolution")

    def pair(values):
        if values.min() < 0 or values.max() > 65535.0:
            raise ValueError("Field outside the packed range")
        q = np.rint(values).astype(np.uint16)
        return q >> 8, q & 255

    upper = np.stack((*pair(a * 512.0), *pair(b * 512.0)), axis=-1).astype(np.uint8)
    lower = np.stack((*pair((d + 512.0) * 16.0), np.rint(f * 255.0), np.rint(m * 255.0)), axis=-1).astype(
        np.uint8
    )
    sheet = Image.new("RGBA", (w * 2, h * 2))
    sheet.paste(Image.fromarray(upper), (0, 0))
    sheet.paste(Image.fromarray(lower), (w, 0))
    sheet.paste(bed, (0, h))
    sheet.paste(grain, (w, h))
    return sheet
