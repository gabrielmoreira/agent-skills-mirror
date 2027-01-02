"""Modelling relief in the units of the original cel.

A numbered plate is an island of paint. One press adds the supplied lift
to each point and distributes the previous height across its four edges.
Cut edges drain into the board. A fixed height can hold down a crease or
pin a ridge. The footprint grows roughly with the square root of the press
count. No subpixel resampling or new colours are required.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import hypot, isfinite


@dataclass(frozen=True)
class Relief:
    height: object
    normal: object
    labels: object

    def light(self, direction=(-1.0, -1.0, 1.0), *, floor=0.0):
        """Diffuse dot product in drawing coordinates. z points out of the page.

        The ambient floor is applied only inside the silhouette. Use -1 to
        keep both signs when selecting the dark and light ends of a ramp.
        """
        import numpy as np

        d = np.asarray(direction, dtype=np.float64)
        if d.shape != (3,) or not np.isfinite(d).all():
            raise ValueError("Supply a finite direction with three components")
        # Normalize the largest component first. This also keeps full
        # precision for a direction expressed entirely with subnormals.
        scale = np.max(np.abs(d))
        if scale:
            d = d / scale
        length = hypot(*d)
        if not 0 < length < float("inf") or not -1 <= floor <= 1:
            raise ValueError("Use a nonzero light and a floor in [-1,1]")
        response = np.einsum("...i,i->...", self.normal, d / length)
        return np.where(self.labels, response.clip(floor, 1.0), 0.0)


def emboss(plates, *, presses=12, lift=0.35, fixed=None, steepness=1.0) -> Relief:
    """Press one cel or a stack (..., height, width) of integer labels.

    Zero is blank. Every other label denotes a separate sheet of material.
    Only four-connected neighbours with equal labels share height. Each
    pass is simultaneous, with exact Dirichlet conditions at pins. Lift is
    in pixels per pass. It can be signed. Both lift and fixed may broadcast
    to the labels. Use NaN wherever height should be free to change.

    Each nonblank unit normal uses centred differences to adjacent heights.
    The board is level zero on the far side of a cut. Both returned fields
    vanish off the painted shapes. No field can cross a frame boundary.
    """
    import numpy as np

    raw = np.asarray(plates)
    if raw.ndim < 2 or raw.dtype.kind not in "biu" or any(n == 0 for n in raw.shape) or (raw < 0).any():
        raise ValueError("Supply nonempty planes of nonnegative material numbers")
    if type(presses) is not int or not 1 <= presses <= 1024:
        raise ValueError("Use one to 1024 passes")
    if not isfinite(steepness) or not 0 <= steepness <= 1e6:
        raise ValueError("Use a finite nonnegative slope scale up to a million")
    labels = raw.copy()
    shape = labels.shape
    body = labels != 0
    add = np.broadcast_to(np.asarray(lift, dtype=np.float64), shape)
    if not np.isfinite(add).all() or (np.abs(add) > 1.0e9).any():
        raise ValueError("Lift must be finite within a billion pixels per pass")
    add = np.where(body, add, 0.0)
    h = np.zeros(shape, dtype=np.float64)
    pins = None
    if fixed is not None:
        anchors = np.broadcast_to(np.asarray(fixed, dtype=np.float64), shape)
        if (np.abs(anchors) > 1.0e9).any():
            raise ValueError("Use finite pin heights within a billion pixels or NaN")
        pins = body & np.isfinite(anchors)
        h[pins] = anchors[pins]
    pad = [(0, 0)] * (raw.ndim - 2) + [(1, 1), (1, 1)]
    grid = np.pad(labels, pad)
    info = np.zeros(grid.shape, dtype=np.float64)

    def edges(v):
        return (v[..., 1:-1, :-2], v[..., 1:-1, 2:], v[..., :-2, 1:-1], v[..., 2:, 1:-1])

    joins = [(n == labels) & body for n in edges(grid)]
    a, b, c, d = edges(info)
    for _ in range(presses):
        info[..., 1:-1, 1:-1] = h
        h = add + 0.25 * ((a * joins[0] + b * joins[1]) + (c * joins[2] + d * joins[3]))
        if pins is not None:
            h[pins] = anchors[pins]
    info[..., 1:-1, 1:-1] = h
    dx = (a * joins[0] - b * joins[1]) * (steepness * 0.5)
    dy = (c * joins[2] - d * joins[3]) * (steepness * 0.5)
    z = body / np.sqrt(1.0 + dx * dx + dy * dy)
    normal = np.stack((dx * z, dy * z, z), axis=-1)
    for arr in (h, normal, labels):
        arr.setflags(write=False)
    return Relief(h, normal, labels)
